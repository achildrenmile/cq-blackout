// Day-1 mission: state machine without DOM and three.js. Texts live in day1-content.ts.
//
// api = {
//   bus,                      story subscribes itself on creation; do not forward bus events to handle()
//   route(mode, [from, to]),  -> { ok, path, weakest }
//   playerPos(),              -> { x, z, yaw? }
//   now(),                    optional: 'HH:MM' or minutes since midnight; default is an own clock
//   spot(id),                 optional: { x, z } of 'moser', 'generator' or 'node' (the box in the house, or the door as long as the player is outside; without it he has the box at once)
//   sees(),                   optional: the player looks at the lit house, a good moment for the light to go out
//   busy(),                   optional: true while something else is open on screen
//   places,                   optional: [{ id, name, x, z }] for objective targets
//   draw(),                   optional: { cases: ids of the emergencies of a new game in order, vary: { id: version }, again: not the first evening, Gerti explains less }, see draw.ts (default: CASES as written)
//   speaks(id),               optional: the player can say the message of this case himself, see src/speech
//   signal, clearer, survey, bestSpot, light, blocked: see suspense.ts
// }
import { HANDHELD, KIT, operatorOf } from '../radio/operators.ts';
import { ANSWER, CALLS } from '../radio/callsigns.ts';
import { toLocal } from '../core/geo.ts';
import { CASES, CHOICES, FIELDS, GREETING, NAMES, REQUESTS, SUMMARY } from './day1-content.ts';
import { tell } from './draw.ts';
import { createExchange } from './exchange.ts';
import { createSuspense } from './suspense.ts';
import { createWindows } from './windows.ts';
import type { Bus } from '../core/bus.ts';
import type { BatteryUse, BuildStep, EventName, Events, FormValues, OperatorId, Point, Stand, StoryState } from '../core/events.ts';
import type { ModeId } from '../radio/propagation.ts';
import type { DeviceId } from '../radio/operators.ts';
import type { Draw } from './draw.ts';
import type { CaseState, LogEntry, Modal, Tx } from './exchange.ts';
import type { PersonCase, PickKind, Talk } from './types.ts';

/** What the story asks of the world. The header says what each one is for. */
export type DayApi = {
  bus: Bus;
  route(mode: ModeId, between: [from: string, to: string]): { ok?: boolean; weakest?: number | { quality?: number } | null } | null | undefined;
  playerPos?(): Stand | null; now?(): string | number; spot?(id: 'moser' | 'generator' | 'node'): Point | null /* the node always is somewhere */; sees?(): boolean; busy?(): boolean; blocked?(): boolean; hasFocus?(): boolean;
  places?: (Point & { id: string })[] | Record<string, Point>; draw?(): { cases: string[]; vary?: Draw['vary']; again?: boolean }; speaks?(id: string | null): boolean; operator?(): string | null | undefined;
  signal?(id: string, late: boolean): number; clearer?(id: string, late: boolean): Point | null; survey?(): number; bestSpot?(): Point | null; light?(): boolean; stormy?(): boolean;
};

/** Everything that a choice (`do` in DIALOGS) or a timer can set off. Timers stand in saves: a name that goes away is dropped by restore(). */
export type ActionName = 'close' | 'introDone' | 'greet' | 'adviceWhy' | 'goClimb' | 'goCall' | 'goReturn' | 'goDispatch' | 'loseCall' | 'darken' | 'power' | 'powerRadio' | 'powerLamp' | 'free' | 'found' | 'hailed' | 'relayOn' | 'dispatchNext' | 'told' | 'closing'
  | 'advice' | 'text' | 'placeCheck' | 'placed' | 'txCall' | 'txMessage' | 'comeBack' | 'unheard' | 'txReadback' | 'txAck';
export type { CaseState, LogEntry };
/** Work on the node. k: how far this step is, 0..1. at: where it stands, null when the place is not known. */
export type Build = { step: BuildStep; k: number; at: Stand | null };
/** The stranger on the radio: heard in pieces, met, lost again, found; over once his message is written. t: seconds, good: seconds in which he was clear enough. */
export type Calling = { id: string; phase: 'first' | 'met' | 'lost' | 'talk' | 'over'; t: number; good: number };

/** One evening. This is also what is saved, see snapshot() and restore(): plain JSON, so ids and numbers, no sentences. */
export type State = {
  v: 1; state: StoryState; operator: OperatorId; forAll: boolean; contacts: string[]; beds: boolean; started: boolean; elapsed: number; mode: ModeId; text: string; battery: number; cells: Partial<Record<DeviceId, number>>;
  modal: Modal | null; queue: Modal[]; timers: { t: number; action: ActionName }[];
  cases: string[]; vary: Record<string, number>; pick: { first: string; second: string; kind: PickKind } | null; hold: 'wait' | 'over' | null; found: boolean; power: BatteryUse | null; beats: string[]; heard: string[]; build: Build | null; call: Calling | null; dark: 'none' | 'on' | 'done' | null;
  req: Record<string, CaseState>; tx: Tx;
  node: Stand | null; raise: Stand | null; box: boolean; missed: boolean; again: boolean; knows: boolean; linked: boolean; relay: boolean; fails: number; placeFails: number; at: string | null;
  told: boolean; used: ModeId[]; log: LogEntry[]; stats: { questions: number; corrections: number; missed: number; returned: number; noPath: number };
  /** Only there once it has happened. */
  exact?: boolean; retried?: boolean; waited?: number; siren?: boolean; placing?: boolean;
};
/** A save, perhaps of an older version: anything can be missing, so restore() looks before it takes something. */
export type SavedState = Partial<State>;
export type Day = ReturnType<typeof createDay1>;

export const STATES: StoryState[] = ['intro', 'request', 'compose', 'send1', 'advice', 'climb', 'place', 'return', 'send2', 'dispatch', 'arrival', 'done'];
export const HANDLED = ['dialog:choice', 'form:submit', 'radio:mode', 'radio:send', 'radio:readback', 'player:near', 'player:interact', 'input:action', 'closing:done', 'input:release', 'radio:call', 'light:on', 'node:taken', 'speech:on', 'speech:heard', 'speech:state'] as const satisfies EventName[];
type Handled = (typeof HANDLED)[number];
/** An event of the bus with its name inside. */
type Incoming = { [K in Handled]: { type: K } & (Events[K] extends void | Record<string, never> ? unknown : Events[K]) }[Handled];

const FALLBACK_PLACES: Record<string, Point> = { leuchtturm: { x: 0, z: 0 }, kogel: toLocal(46.631, 14.291) };
const CLOCK_SPEED = 6; // game seconds per real second
const NEAR = 35;
const NEAR_HILL = 10; // the lookout; the node closes the gap up to 30 m around it (test/world.test.ts)
const T = { transmit: 1.6, noise: 2.2, listen: 1.9, retry: 3.6, dark: 7, proud: 2.6, text: 14, back: 15, comes: 2.2, patience: 5, again: 11, closing: 90, free: 10, found: 3, power: 12, speech: 45, think: 25 };
const FAILS_UNTIL_RELAY = 3;
const LEFT = [28, 50]; // metres from the Leuchtturm without the node: Gerti's box is missed, Jakob brings it

const GERTI = 'Gerti, über Funk';
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

function fresh(cases = CASES, vary: Draw['vary'] = {}): State {
  return {
    v: 1, state: 'intro', operator: 'free', forAll: false, contacts: [], beds: false, started: false, elapsed: 0, mode: 'pmr', text: '', battery: 100, cells: {},
    modal: null, queue: [], timers: [],
    cases: [...cases], vary: { ...vary }, pick: null, hold: null, found: false, power: null, beats: [], heard: [], build: null, call: null, dark: null,
    req: Object.fromEntries(cases.map((id) => [id, { status: 'new', values: {}, asked: [], slipped: false }])),
    tx: { id: null, phase: 'idle', busy: false, heard: null, hint: null },
    node: null, raise: null, box: false, missed: false, again: false, knows: false, linked: false, relay: false, fails: 0, placeFails: 0, at: null,
    told: false, used: [], log: [], stats: { questions: 0, corrections: 0, missed: 0, returned: 0, noPath: 0 },
  };
}

export function createDay1(api: DayApi) {
  const { bus } = api;
  let s = fresh();
  let script = tell(); // the texts of this game, with its names and numbers
  let called = 0;
  let poll = 0;
  let lastClock = '';
  let goal = '';
  let coming = 0; // seconds since everybody listens for the ambulance
  let closing = 0; // seconds since the closing scene has begun, not saved: a reload shows it again

  // ---- helpers ----------------------------------------------------------
  /** The case of the person in front of the Leuchtturm: it is the first, and what the way up the hill is for. */
  const first = () => s.cases[0];
  const place = (id: string) => {
    const list = api.places;
    const p = Array.isArray(list) ? list.find((e) => e.id === id) : list?.[id];
    return p ?? FALLBACK_PLACES[id];
  };
  const distanceTo = (id: string) => {
    const p = api.playerPos?.();
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return null;
    const q = place(id);
    return Math.hypot(p.x - q.x, p.z - q.z);
  };
  const isNear = (id: string, radius = id === 'kogel' ? NEAR_HILL : NEAR) => {
    const d = distanceTo(id);
    return d === null ? s.at === id : d <= radius;
  };
  const after = (t: number, action: ActionName) => { if (!s.timers.some((e) => e.action === action)) s.timers.push({ t, action }); };
  const toast = (text: string) => bus.emit('toast', { text });
  const goal1 = () => (script.REQUESTS[first()] as PersonCase).goal;
  /** With a case whose good news comes later: it has come. */
  const known = () => !script.REQUESTS[first()].later || s.found;
  const exchange = createExchange({
    bus, api, toast, open: (m, front) => open(m, front), say: (id) => say(id),
    words: { passes: (text) => `Gerti gibt weiter: „${text}“`, readsBack: 'Gerti sagt dir, was die Leitstelle verstanden hat. Stimmt alles?', listens: 'Gerti hört dir zu …' },
    intro: () => s.state === 'intro', invites: () => (s.mode !== 'pmr' ? wrongRadio() : greeting() ? 'Jemand ruft. Halt die Sprechtaste, warte auf „Sprich jetzt“ und antworte mit deinen Worten.' : 'Jemand ruft. Halt die Sprechtaste, dann hört man dich.'),
    slow: (id) => id === first(), locked: () => s.state === 'send1' && s.timers.some((t) => t.action === 'advice'), occupied: () => occupied(), order: () => (s.pick ? 'So hast du entschieden' : 'Dringendes geht vor'), callable: () => callable(), ears: () => suspense.ears(),
    needed: () => s.state === 'intro' || ['send1', 'send2', 'dispatch'].includes(s.state) && (s.tx.phase !== 'idle' || ready().length > 0) && !occupied() && !(s.state === 'send1' && s.timers.some((t) => t.action === 'advice')),
    sending() { if (s.state === 'return') enter('send2'); },
    silence() {
      if (s.state === 'send1') after(T.noise, 'advice');
      else if (['send2', 'return', 'dispatch'].includes(s.state) && s.fails >= FAILS_UNTIL_RELAY) say('relay');
      if (s.state === 'dispatch') objective();
    },
    delivered(id, back, written) {
      if (back) { after(id === first() || s.cases.every((k) => ['done', 'checking'].includes(s.req[k].status)) ? 5 : T.back, 'comeBack'); objective(); return; }
      if (written && !s.exact) { s.exact = true; bus.emit('aside:say', { lines: [{ speaker: 'Gerti, über Funk', text: script.ASIDES['mesh-exact'], states: ['dispatch', 'arrival'], keep: true, calm: true }] }); }
      suspense.relief(); bus.emit('help:dispatched', { requestId: id, vehicle: script.REQUESTS[id].vehicle });
      // Got through without the hill: the node still goes up, for everybody else.
      s.forAll ||= id === first() && ['send1', 'climb', 'place'].includes(s.state) && !s.linked;
      if (id === first() && s.state !== 'dispatch' && !s.forAll) enter('dispatch');
      say(script.REQUESTS[id].dialogs.sent);
      if (id === first() && s.forAll) objective();
      if (id === first() && s.forAll && s.state === 'send1') { say(s.mode === 'vhf' ? 'nodeForAll' : 'nodeForSure'); }
    },
  });
  const { clock, modes, talking, heardBy, centre, log, written, route, ready, labelOf, missing, wrong, questionText, radio, lastWords, drain, greeting } = exchange;


  // ---- messages ---------------------------------------------------------
  /** While a stranger calls, whoever sends does not hear him; and after a message somebody else has the channel for a moment. */
  const occupied = () => (s.tx.phase !== 'idle' ? null : s.state !== 'dispatch' ? (['send2', 'return'].includes(s.state) && s.req[first()].status === 'checking' && route().ok ? 'check' : null) : s.call && ['first', 'lost'].includes(s.call.phase) ? 'call' : s.hold === 'wait' ? 'hold' : null);

  // ---- output -----------------------------------------------------------
  function target(id: string, label: string) { const p = place(id); return { id, x: p.x, z: p.z, label }; }
  /** Speaking does not get through here, but the node stands. */
  const onlyMesh = () => s.linked && !s.relay && talking() && !route().ok;
  let muted = false;
  function objective() {
    muted = onlyMesh();
    const send = (id: string) => ({ text: `${muted || s.linked && talking() && id === s.cases[1] /* came as a text, and this is what the node is for */ ? 'Nimm das Mesh-Gerät und sende' : talking() ? 'Ruf die Leitstelle' : 'Sende an die Leitstelle'}: ${script.REQUESTS[id].title}` });
    const next = ready()[0];
    const table: Record<StoryState, () => Events['objective']> = {
      intro: () => ({ text: s.mode === 'pmr' ? GREETING.goal : GREETING.tune }),
      request: () => ({ text: goal1().talk, target: { ...target('leuchtturm', goal1().who), ...api.spot?.('moser') } }),
      compose: () => ({ text: 'Schreib die Meldung' }),
      send1: () => ({ text: !next && s.req[first()].status === 'checking' ? 'Bleib am Funk' : s.forAll ? 'Hör zu, was sie am Funk sagen' : 'Ruf die Leitstelle' }),
      advice: () => ({ text: 'Hör zu, was Gerti rät' }),
      climb: () => (s.box ? { text: 'Bring den Node auf den Föhrenkogel', target: target('kogel', 'Föhrenkogel') } : { text: 'Hol den Node im Leuchtturm', target: { ...target('leuchtturm', 'Node beim Funktisch'), ...api.spot!('node') } }),
      place: () => (s.build ? { text: 'Stell den Node auf', ...(s.build.at ? { target: { ...s.build.at, label: 'Node' } } : {}) } : { text: 'Such den besten Platz für den Node', target: suspense.spot ? { ...suspense.spot, label: 'Guter Platz' } : target('kogel', 'Föhrenkogel') }),
      return: () => ({ text: 'Geh zurück zum Leuchtturm oder sende von unterwegs', target: target('leuchtturm', 'Leuchtturm Mitte') }),
      send2: () => (s.req[first()].status === 'checking' ? { text: 'Bleib am Funk' } : send(first())),
      dispatch: () => {
        if (s.call && ['first', 'lost'].includes(s.call.phase)) { const [he, him] = script.REQUESTS[s.call.id].call!.she ? ['Sie', 'sie'] : ['Er', 'ihn']; return { text: s.call.phase === 'lost' ? `${he} ist weg! Such die Stelle, wo du ${him} wieder hörst` : `Da ruft jemand. Such die Stelle, wo du ${him} verstehst`, ...(suspense.spot ? { target: { ...suspense.spot, label: `Hier hörst du ${him} besser` } } : {}) }; }
        if (s.hold === 'wait') return { text: CHOICES.wait };
        if (!next) return { text: 'Bleib am Funk' };
        return s.fails && !s.linked && !s.relay ? { ...send(next), target: target('kogel', 'Föhrenkogel') } : send(next);
      },
      arrival: () => (s.dark === 'on' ? { text: 'Im Leuchtturm ist das Licht aus. Schau nach dem Aggregat', target: { ...target('leuchtturm', 'Aggregat'), ...api.spot?.('generator') } } : !known() ? { text: 'Geh zum Leuchtturm und bleib am Funk', target: target('leuchtturm', 'Leuchtturm Mitte') } : !s.told ? { text: goal1().tell, target: { ...target('leuchtturm', goal1().who), ...api.spot?.('moser') } } : isNear('leuchtturm') ? { text: goal1().comes } : { text: 'Geh zum Leuchtturm, die Hilfe kommt', target: target('leuchtturm', 'Leuchtturm Mitte') }),
      done: () => ({ text: 'Für heute ist es geschafft' }),
    };
    bus.emit('objective', table[s.state]());
  }

  // ---- windows ----------------------------------------------------------
  const hasNews = (id: string) => s.cases.some((k) => script.REQUESTS[k].dialogs.sent === id) && s.contacts.includes('dmr') && !s.beds;
  /** Which of the two messages first: one choice for each, in the order they came in. */
  const pickChoices = () => { const [a, b] = ready(), one = (x: string, y: string) => ({ id: `pick:${x}`, label: fill(CHOICES.first, { first: script.REQUESTS[x].order!, hold: script.REQUESTS[y].hold! }) }); return [one(a, b), one(b, a)]; };
  const fill = (text: string, words: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, k) => words[k]);
  const windows = createWindows({
    bus, exchange, passes: 'Gerti gibt weiter', picks: () => pickChoices(), more: (id) => (hasNews(id) ? [{ id: 'beds', label: 'Verstanden. Und Hochau hat zehn Feldbetten frei.' }] : []),
    told: (d, lines) => (s.again && d.again ? lines.filter((_, i) => d.again!.includes(i)) : d.later ? lines.filter((_, i) => !d.later!.includes(i)) /* told on the way up instead */ : lines),
  });
  const { show, open, say, closeModal, pump } = windows;


  // ---- states -----------------------------------------------------------
  function enter(state: StoryState) {
    // A direct path can deliver the insulin early: never fall back behind `dispatch` after that.
    if (s.req[first()].status === 'done' && STATES.indexOf(state) < STATES.indexOf('dispatch') && !(s.forAll && ['climb', 'place'].includes(state))) state = 'dispatch';
    s.state = state;
    if (state === 'climb' && !api.spot?.('node') || state === 'place') pack();
    objective();
    if (state === 'climb') { if (isNear('kogel')) enter('place'); }
    if (state === 'place') toast('Du bist oben! Schau zurück: Das helle Licht da unten ist der Leuchtturm.');
    if (state === 'done') {
      const { questions, corrections, noPath } = s.stats, helped = s.cases.reduce((n, id) => n + script.REQUESTS[id].helped, 0);
      const taught = s.cases.map((id) => script.REQUESTS[id].learned).find(Boolean), learned = taught ? [...SUMMARY.learned.slice(0, 2), taught] : [...SUMMARY.learned];
      bus.emit('end', { summary: { ...clone(SUMMARY), learned, decisions: decisions(), cases: [...s.cases], vary: { ...s.vary }, lines: s.cases.map((id) => script.REQUESTS[id].result), time: clock(), operator: s.operator, stats: { delivered: s.cases.length, helped, freed: helped - script.REQUESTS[first()].helped, questions, corrections, missed: s.stats.missed, returned: s.stats.returned, noPath, contacts: s.contacts.length, modes: s.used.map((m) => HANDHELD[m].name) } } });
    }
    radio();
  }
  /** The node is on the player's back. */
  function pack() { if (s.box) return; s.box = true; bus.emit('node:packed', {}); }
  /** What the player has decided, for the end page and the card. */
  const decisions = () => [
    ...(s.pick ? [fill(CHOICES.pick[s.pick.kind].end, { first: script.REQUESTS[s.pick.first].order!, second: script.REQUESTS[s.pick.second].order! })] : []),
    ...(s.power ? [CHOICES.power[s.power].end] : []),
  ];
  function compose(id: string) {
    const r = s.req[id], { answer, questions = [], prefilled } = script.REQUESTS[id];
    if (prefilled && r.status === 'new') for (const f of FIELDS) { const q = questions.find((e) => e.id === f.id); if (!q || r.asked.includes(q.id)) r.values[f.id] = answer[f.id]; } // the text is there already
    if (s.call?.id === id) s.call.phase = 'over';
    r.status = 'compose'; open({ kind: 'form', id }, true);
  }

  // Next thing to do once the first message has been acknowledged: one case after the other, as they come in.
  function dispatchNext() {
    if (s.state !== 'dispatch' || s.modal || s.queue.length) return;
    const open = s.cases.find((id) => s.req[id].status !== 'done'), waiting = ready(), caller = s.cases.find((id) => s.req[id].status === 'new' && script.REQUESTS[id].arrives.how === 'call');
    if (!open) enter('arrival');
    // The second message is written, and somebody calls: now there are two, and the player says which goes first.
    else if (!s.pick && caller && waiting.length === 1 && waiting[0] === open && s.tx.phase === 'idle' && !s.tx.busy) { if (!s.call) { suspense.startCall(caller); radio(); } else objective(); }
    else if (!s.pick && waiting.length === 2 && s.tx.phase === 'idle' && !s.tx.busy) say('pick');
    else if (s.pick && !s.hold && s.req[s.pick.first].status === 'done' && s.req[s.pick.second].status === 'ready') {
      const { patience, dialogs } = script.REQUESTS[s.pick.second], { speaker } = script.DIALOGS[dialogs.ask]; s.hold = 'wait'; after(T.free, 'free');
      bus.emit('aside:say', { lines: [{ speaker: `${speaker.split(',')[0]}, über Funk`, text: patience!, states: ['dispatch'], keep: true }] }); objective(); radio();
    }
    else if (s.req[open].status !== 'new') objective();
    else if (script.REQUESTS[open].arrives.how === 'call') { if (!s.call || s.call.id !== open) { suspense.startCall(open); radio(); } }
    else if (!s.timers.some((t) => t.action === 'text') || s.cases.indexOf(open) > 1) say(script.REQUESTS[open].dialogs.ask);
  }

  const actions: Record<ActionName, () => void> = {
    close() {},
    introDone() {
      enter('request');
      const lines = [script.ASIDES['intro-yes'], ...(s.knows ? [] : [script.DIALOGS.intro.lines[1]]), script.ASIDES['introTask-0'], script.REQUESTS[first()].meet || script.ASIDES['introTask-1']];
      bus.emit('aside:say', { lines: lines.map((text, i) => ({ speaker: GERTI, text, states: ['request'], keep: i > 0, signal: true })) });
    },
    /** Gerti calls into the dark until somebody presses the talk key: the first thing the player does is to answer her. */
    greet() {
      if (s.state !== 'intro') return; const text = GREETING.call[called++ % GREETING.call.length];
      if (!s.tx.busy) bus.emit('aside:say', { lines: [{ speaker: GERTI, text, states: ['intro'], when: () => !s.tx.busy, signal: true }] }); after(T.again, 'greet');
    },
    adviceWhy() { say('adviceWhy', true); },
    goClimb() { enter('climb'); },
    /** From the hill the dispatch centre hears a voice, so the first message is spoken and read back. */
    goCall() { if (!talking()) s.mode = 'pmr'; enter('send2'); },
    goReturn() { enter('return'); },
    goDispatch() { enter('dispatch'); },
    /** The stranger says where he is, and is gone. */
    loseCall() { suspense.lose(); radio(); },
    darken() { if (s.state !== 'arrival') return; if (!s.told && api.sees && !api.sees() && (s.waited = (s.waited ?? 0) + 1) < 25) { after(1, 'darken'); return; } suspense.darken(); if (s.dark === 'on') after(T.power, 'power'); },
    /** While it is dark: one battery, two places for it. Not if the generator runs again already. */
    power() { if (s.state !== 'arrival' || s.dark !== 'on' || s.power) return; if (s.modal || api.busy?.()) after(2, 'power'); else say('power'); },
    powerRadio() { suspense.power('radio'); }, powerLamp() { suspense.power('lamp'); },
    /** The channel is free for the second message. */
    free() { s.hold = 'over'; if (s.state !== 'dispatch') return; toast(CHOICES.free); objective(); radio(); },
    /** The good news about the first case, when it takes longer. */
    found() { if (s.state !== 'arrival' || s.found) return; s.found = true; bus.emit('aside:say', { lines: [{ speaker: 'Gerti, über Funk', text: script.REQUESTS[first()].later!, states: ['arrival'], keep: true, signal: true }] }); objective(); },
    hailed() {
      s.tx.busy = false; s.tx.listening = false; if (s.state === 'intro' && s.mode === 'pmr') { s.text = 'Gerti hat dich gehört.'; bus.emit('radio:contact', { time: clock(), place: 'gerti', name: script.DIALOGS.intro.speaker, who: 'intro', mode: 'pmr' }); actions.introDone(); return; }
      const r = s.mode !== 'pmr' ? route() : null; if (r) exchange.quality = r.quality;
      if (s.state === 'intro') { if (s.mode === 'cb') suspense.answer(false); radio(wrongRadio()); return; } // the lorry driver may answer on CB, Gerti cannot
      radio(suspense.answer(!!r?.ok) ?? (r?.ok ? centre(heardBy() === 'ham' ? ANSWER.report(r.quality) : r.quality >= 0.45 ? 'Wir hören Sie gut, kommen.' : 'Wir hören Sie nur schwach, kommen.') : 'Nur Rauschen. Auf dieser Frequenz hört dich hier niemand.'));
    },
    relayOn() { s.relay = true; s.fails = 0; if (['climb', 'place', 'return'].includes(s.state)) enter('send2'); radio('Gerti hört mit und gibt weiter.'); },
    dispatchNext() {},
    /** Frau Moser knows: from here on the closing scene may begin. */
    told() { s.told = true; for (const t of s.timers) if (t.action === 'darken') t.t = Math.min(t.t, 1.5); if (s.state === 'arrival') objective(); },
    closing() {
      if (s.state !== 'arrival' || !s.told || s.dark === 'on' || !s.dark || s.modal || closing || (api.blocked ?? api.busy)?.() || !isNear('leuchtturm')) return;
      closing = 0.01;
      bus.emit('closing:start', { time: clock(), cases: [...s.cases], vary: { ...s.vary }, power: s.power });
    },

    // timers
    advice() { if (s.state === 'send1' && s.req[first()].status !== 'done') { enter('advice'); say(s.operator === 'ham' ? 'adviceHam' : 'advice'); } },
    /** The second case may already come in on the way back, if it is a text. */
    text() {
      const id = s.cases[1]; if (!id || script.REQUESTS[id].arrives.how !== 'text' || s.req[id].status !== 'new' || !['place', 'return', 'send2', 'dispatch'].includes(s.state)) return;
      // Jakob writes, so not while the player stands next to him, and not into the view from the top.
      if (s.state === 'place' || s.tx.phase !== 'idle' || s.tx.busy || s.modal || s.placing || api.busy?.() || (s.state !== 'dispatch' && isNear('leuchtturm')) || (s.state === 'send2' && isNear('kogel', 60)) /* first the call from up here */) after(3, 'text'); else say(script.REQUESTS[id].dialogs.ask);
    },
    placeCheck() {
      s.placing = false;
      const p: Stand = s.raise ?? api.playerPos?.() ?? place('kogel');
      s.node = { x: p.x, z: p.z, ...(Number.isFinite(p.yaw) ? { yaw: p.yaw } : {}) };
      bus.emit('node:placed', { ...s.node });
      let ok = false;
      try { ok = !!api.route('mesh', ['leuchtturm', 'leitstelle'])?.ok; } catch { /* no path */ }
      if (ok) {
        s.linked = true;
        s.fails = 0;
        suspense.relief(); after(T.text, 'text'); // the first text over the new node, on the way back
        log('player', 'mentor', 'node', [], 'linked');
        s.text = 'Bereit.';
        exchange.refresh();
        if (s.state === 'place' || s.state === 'climb') after(T.proud, 'placed'); else { toast('Der Node läuft.'); objective(); }
      } else if (++s.placeFails >= FAILS_UNTIL_RELAY) say('relay');
      else say('placeFail');
    },
    placed() { if (['place', 'climb'].includes(s.state)) say(s.forAll ? 'placedAll' : 'placed'); }, // first the lamp and the view, then Gerti
    ...exchange.actions,
    /** The dispatch centre has looked into a message with a wrong value: it comes back, and nobody has come to harm. */
    comeBack() {
      const id = s.cases.find((k) => s.req[k].status === 'checking'); if (!id) return;
      if (s.state === 'send1' && !route().ok && !s.modal && s.tx.phase === 'idle' && !s.tx.busy) { s.req[id].status = 'ready'; after(T.noise, 'advice'); objective(); return; } // the path was only there for a moment: over the hill it is asked again
      if (s.modal || s.queue.length || s.tx.phase !== 'idle' || s.tx.busy || !route().ok) { after(3, 'comeBack'); return; }
      const bad = wrong(id);
      s.req[id].status = 'ready'; s.stats.returned += 1; if (script.REQUESTS[id].questions) s.req[id].asked = script.REQUESTS[id].questions.map((q) => q.id);
      s.tx = { id, phase: 'question', busy: true, heard: null, hint: null }; if (heardBy() !== 'mesh') radio(''); s.tx.busy = false; // a call comes in: noise first, then the voice
      toast(`Die Leitstelle hat nachgeschaut: „${labelOf(id, bad[0], s.req[id].values[bad[0]])}“ stimmt nicht.`);
      log('leitstelle', 'player', 'unclear', [bad], 'question'); radio(centre(questionText('unclear', bad, id))); open({ kind: 'form', id, ask: 'unclear', problems: bad });
      after(T.back, 'comeBack'); // in case there is another one
    },
  };

  const wrongRadio = () => `Gerti ruft auf PMR. Auf ${HANDHELD[s.mode].label} hört sie dich nicht. Stell auf PMR.`;

  // ---- world ------------------------------------------------------------
  const placeable = () => !s.linked && !s.relay && !s.placing && ['climb', 'place', 'dispatch', 'send2', 'return'].includes(s.state);
  /** Somebody presses the talk key and has no message: he calls whoever may be there. */
  const callable = () => s.state !== 'done' && s.tx.phase === 'idle' && (!ready().length || !!occupied() || (['climb', 'place'].includes(s.state) && !route().ok)); // on the way up a message waits for a path, so the key calls Gerti
  function hail() {
    const { tx } = s;
    if (s.modal || tx.busy || !callable()) return;
    tx.busy = true; if (!s.used.includes(s.mode)) s.used.push(s.mode); drain(HANDHELD[s.mode].device, 0.5); after(T.transmit, 'hailed');
    radio((s.state === 'intro' && s.mode === 'pmr' ? GREETING.answer : null) ?? suspense.calling() ?? `„${CALLS.leitstelle} von ${CALLS.player}, kommen.“`);
  }
  function interact(id: string) {
    if (s.modal) return;
    if (id === 'kogel') { if (s.build || (placeable() && !s.tx.busy)) suspense.press(); return; }
    if (id !== 'moser' && id !== 'leuchtturm') return;
    const { dialogs } = script.REQUESTS[first()] as PersonCase;
    if (s.state === 'request') say(s.req[first()].asked.length ? dialogs.again : dialogs.ask);
    else if (id === 'moser' && !['intro', 'done'].includes(s.state) && !(s.state === 'arrival' && s.told)) say(s.req[first()].status === 'done' && known() ? dialogs.soon : dialogs.wait);
  }
  /** The closing scene is over or was skipped: everybody has got what they needed. */
  function finish() {
    if (s.state !== 'arrival' || !closing) return;
    closing = 0;
    for (const id of s.cases) {
      s.req[id].status = 'arrived';
      bus.emit('help:arrived', { requestId: id });
      log('leitstelle', 'player', 'title', [id], 'here');
    }
    enter('done');
  }

  // ---- input events -----------------------------------------------------
  /** Somebody has called, and the player has answered: a line in the radio log. was: the name he had there before he said who he is. */
  const answered = (d: Talk, who: string, mode: ModeId, was?: string) => { if (d.air) bus.emit('radio:contact', { time: clock(), place: d.air, name: d.speaker, who, mode, ...(was ? { was } : {}) }); };
  function choose(id: string) {
    const m = s.modal;
    if (m?.kind !== 'dialog') return;
    const d = script.DIALOGS[m.id];
    if (d.hub) {
      const r = s.req[d.hub];
      if (id === 'write') { closeModal(); answered(d, m.id, script.REQUESTS[d.hub].arrives.how === 'text' && s.linked ? 'mesh' : 'pmr', script.REQUESTS[d.hub].call?.stranger); if (d.hub === first()) { s.state = 'compose'; objective(); } compose(d.hub); return; }
      const q = script.REQUESTS[d.hub].questions.find((e) => `ask:${e.id}` === id);
      if (!q || r.asked.includes(q.id)) return;
      r.asked.push(q.id);
      m.answer = q.id;
      show();
      return;
    }
    if (d.pick) {
      const [a, b] = ready(), chosen = id === `pick:${a}` ? a : id === `pick:${b}` ? b : null; if (!chosen) return;
      const other = chosen === a ? b : a, k = script.REQUESTS[chosen].priority - script.REQUESTS[other].priority, kind = k > 0 ? 'urgent' : k < 0 ? 'later' : 'equal';
      s.pick = { first: chosen, second: other, kind }; s.cases = [first(), chosen, other]; closeModal();
      bus.emit('aside:say', { lines: [{ speaker: 'Gerti, über Funk', text: CHOICES.pick[kind].say, states: ['dispatch'], keep: true, signal: true }] });
      objective(); radio(); return;
    }
    if (id === 'beds' && hasNews(m.id)) { s.beds = true; closeModal(); log('player', 'leitstelle', 'beds', [], 'confirmed'); say('beds', true); return; }
    const c = d.choices!.find((e) => e.id === id);
    if (!c) return;
    closeModal();
    answered(d, m.id, 'pmr');
    actions[c.do]();
  }
  const told = (d: Talk) => (s.again && d.again ? d.lines.filter((_, i) => d.again!.includes(i)) : d.lines);
  function submit(requestId: string, values: FormValues) {
    const m = s.modal;
    if (m?.kind !== 'form' || m.id !== requestId) return;
    const r = s.req[requestId];
    r.values = Object.fromEntries(FIELDS.map((f) => [f.id, String(values?.[f.id] ?? '').trim().slice(0, 60)]));
    r.status = 'ready';
    closeModal();
    if (exchange.amended(requestId)) return;
    if (s.state === 'compose') { enter('send1'); radio('Meldung ist bereit.'); // Gerti explains while the key already works; the first call ends the lesson
      bus.emit('aside:say', { lines: told(script.DIALOGS[s.operator === 'ham' ? 'composedHam' : 'composed']).map((text) => ({ speaker: GERTI, text, states: ['send1'], keep: true, signal: true, when: () => s.tx.phase === 'idle' && !s.tx.busy && !s.timers.some((t) => t.action === 'advice') })) }); }
    else { toast('Meldung ist notiert.'); objective(); radio(); }
  }

  function handle(event: Incoming) {
    if (!event || !s.started) return; let cut: boolean | null;
    switch (event.type) {
      case 'dialog:choice': choose(event.id); break;
      case 'form:submit': submit(event.requestId, event.values); break;
      case 'radio:mode':
        cut = exchange.tune(event.mode); if (cut === null) break;
        if (['intro', 'send2', 'dispatch'].includes(s.state)) objective();
        radio(s.state === 'intro' ? lastWords() : (cut ? 'Der Kontakt ist zu Ende. ' : '') + HANDHELD[event.mode].about); // another radio, another contact
        break;
      case 'radio:send': exchange.send(event.messageId); break;
      case 'radio:readback': exchange.answerReadback(!!event.ok); break;
      case 'player:near':
        s.at = event.id;
        if (event.id === 'kogel' && s.state === 'climb' && isNear('kogel')) enter('place');
        if (event.id === 'leuchtturm' && s.state === 'return') enter('send2');
        break;
      case 'player:interact': interact(event.id); break;
      case 'input:release': suspense.release(); break;
      case 'radio:call': hail(); break;
      case 'speech:on': exchange.speaking(!!event.on); break;
      case 'speech:heard': exchange.spoken(event.heard, event.short); break;
      case 'speech:state': if (event.state !== 'loading' && ['idle', 'message'].includes(s.tx.phase) && !s.tx.busy) radio(s.state === 'intro' ? lastWords() : undefined); break; // turned on or off in the middle of a call
      case 'light:on': suspense.lit(); break;
      case 'node:taken': if (s.state === 'climb' && !s.box) { pack(); objective(); } break;
      case 'closing:done': finish(); break;
      case 'input:action':
        // Fallback in case the world has no interaction point there.
        if (api.spot || api.hasFocus?.()) break;
        if (['climb', 'place'].includes(s.state) && isNear('kogel')) interact('kogel');
        else if (s.state === 'request' && isNear('leuchtturm', 12)) interact('leuchtturm');
        break;
      default: return;
    }
    settle();
  }
  function settle() { pump(); dispatchNext(); }

  function update(dt: number) {
    if (!s.started || !(dt > 0)) return;
    s.elapsed += dt;
    drain('pmr', dt * 0.02); if (HANDHELD[s.mode].device !== 'pmr') drain(HANDHELD[s.mode].device, dt * 0.02); // PMR always listens
    const c = clock();
    if (c !== lastClock) { lastClock = c; bus.emit('clock', { text: c }); }
    if (s.state === 'done') return;
    if (closing) { if ((closing += dt) > T.closing) finish(); return; } // the scene belongs to the world; never wait for it forever
    suspense.update(dt);
    for (const t of s.timers) t.t -= dt;
    const due = s.timers.filter((t) => t.t <= 0);
    if (due.length) {
      s.timers = s.timers.filter((t) => t.t > 0);
      for (const t of due) actions[t.action]();
      settle();
    }
    poll -= dt;
    if (poll > 0) return;
    poll = 0.5;
    exchange.refresh();
    if (s.state === 'climb' && isNear('kogel')) enter('place');
    if (['send2', 'dispatch'].includes(s.state) && onlyMesh() !== muted) objective();
    if (s.state === 'climb' && !s.box) {
      const p = api.spot!('node')!, key = `node ${Math.round(p.x)} ${Math.round(p.z)}`, gone = distanceTo('leuchtturm') ?? 0; if (key !== goal) { goal = key; objective(); }
      if (gone > LEFT[1]) { pack(); toast('Jakob läuft dir nach und gibt dir den Node. Jetzt kann es losgehen.'); objective(); }
      else if (gone > LEFT[0] && !s.missed) { s.missed = true; toast('Halt, der Node! Er steht noch im Leuchtturm, gleich beim Funktisch.'); }
    }
    if (s.state === 'return' && isNear('leuchtturm')) enter('send2');
    if (s.state === 'arrival') {
      const p = s.told ? null : api.spot?.('moser'), key = s.told ? `told ${isNear('leuchtturm')}` : p ? `${Math.round(p.x)} ${Math.round(p.z)}` : ''; // she comes out to the yard
      if (key !== goal) { goal = key; objective(); }
      if (!known()) after(T.found, 'found');
      if (!s.dark) after(T.dark, 'darken');
      if (s.told && s.dark && s.dark !== 'on' && !s.modal && isNear('leuchtturm')) {
        if (!s.siren) { s.siren = true; bus.emit('siren', {}); bus.emit('aside:say', { lines: [{ text: 'Horch! Weit weg ein Folgetonhorn.', quiet: true, states: ['arrival'] }] }); }
        if ((coming += 0.5) >= T.comes && (!api.busy?.() || coming >= T.patience)) actions.closing(); // a voice may finish its sentence, but nobody stands around
      } else coming = 0;
    }
  }

  /** knows: the player has just seen the opening. */
  function start({ knows = false }: { knows?: boolean } = {}) {
    const drawn = api.draw ? api.draw() : { cases: CASES } as ReturnType<NonNullable<DayApi['draw']>>; // no silent way back to the known evening: a draw that gives nothing is an error
    s = fresh(drawn.cases, drawn.vary); s.knows = knows; s.again = !!drawn.again; suspense.reset(); cast();
    closing = 0;
    s.operator = operatorOf(api.operator?.());
    s.started = true;
    lastClock = '';
    bus.emit('log:reset', {});
    enter('intro'); radio(lastWords());
    called = 0; if (knows) after(T.patience, 'greet'); else actions.greet(); // after the opening her call is still in the air
  }
  /** The clock moves on without the player waiting, for example on a shortened walk. */
  function pass(minutes: number) { s.elapsed += (minutes * 60) / CLOCK_SPEED; }
  /** A contact over the amateur radio station is in the log once. */
  function contact(id: string) { if (!s.started || s.contacts.includes(id)) return; s.contacts.push(id); bus.emit('contact', { id }); log(id, 'mitte', 'contact', [id], 'contact'); }
  /** The texts of this game are chosen, and the world learns who waits in front of the Leuchtturm. */
  function cast(restored = false) { script = tell(s.cases, s.vary); exchange.use(s, script); windows.use(s, script); bus.emit('story:cast', { cases: [...s.cases], vary: { ...s.vary }, first: script.REQUESTS[first()], restored }); }
  /** Plain JSON, safe for localStorage: ids and values, no sentences. */
  const snapshot = () => { const c: Omit<State, 'text'> & { text?: string } = clone(s); delete c.text; if (c.tx.heard) c.tx.heard = true; return c; };
  /** The name in the radio log, from what the save knows: the dialog somebody spoke in, or nothing for the dispatch centre. */
  const nameFor = (who: string | null | undefined) => script.DIALOGS[who!]?.speaker ?? NAMES.leitstelle;
  /** Replays the visible situation on the bus; events carry restored: true for the world. */
  function restore(data?: SavedState | null) {
    if (data?.v !== 1 || !STATES.includes(data.state!) || !data.req || !data.tx) return false;
    const cases = data.cases ?? CASES; if (!Array.isArray(cases) || !cases.every((id) => Object.hasOwn(REQUESTS, id))) return false;
    s = { ...fresh(cases), ...clone(data), started: true }; if (!s.vary || typeof s.vary !== 'object') s.vary = {}; suspense.reset(); cast(true);
    s.operator = operatorOf(s.operator); if (!Array.isArray(s.contacts)) s.contacts = [];
    if (!modes().includes(s.mode)) s.mode = 'pmr';
    if (!('box' in data)) s.box = !['intro', 'request', 'compose', 'send1', 'advice'].includes(s.state); // in older saves nobody had to fetch it
    if (!data.cells) s.cells = Object.fromEntries(Object.keys(KIT).map((id) => [id, s.battery]));
    closing = coming = 0; goal = ''; s.stats = { ...fresh().stats, ...s.stats };
    // Saves from before the closing scene: there the help came one by one, in dialogs that no longer exist.
    if (!Array.isArray(s.used)) s.used = [];
    if (s.state === 'arrival' && s.req.insulin?.status === 'arrived') s.told = true;
    if (s.state === 'arrival') for (const q of Object.values(s.req)) if (q.status === 'arrived') q.status = 'done';
    const there = (m: Modal | null) => m && (m.kind !== 'dialog' || !!(script.DIALOGS[m.id]?.hub || script.DIALOGS[m.id]?.pick || script.DIALOGS[m.id]?.choices)); // the rest is only said
    s.queue = s.queue.filter(there); if (!there(s.modal)) s.modal = s.queue.shift() ?? null;
    s.timers = s.timers.filter((t) => Object.hasOwn(actions, t.action));
    for (const m of [s.modal, ...s.queue]) if (m?.question && !m.ask) { m.ask = !m.problems?.length ? 'own' : m.problems.every((f) => missing(m.id).includes(f)) ? 'missing' : 'unclear'; delete m.question; } // once the sentence itself was saved
    lastClock = '';
    bus.emit('log:reset', {});
    for (const e of s.log) { const w = written(e); if (w) bus.emit('log:add', w); }
    if (s.placing && !s.build && !s.timers.some((t) => t.action === 'placeCheck')) s.placing = false; // a save from before the node was put up by hand
    if (s.node) bus.emit('node:placed', { ...s.node, restored: true });
    for (const [requestId, r] of Object.entries(s.req)) {
      if (r.status === 'done' || r.status === 'arrived') bus.emit('help:dispatched', { requestId, vehicle: script.REQUESTS[requestId]?.vehicle, restored: true });
      if (r.status === 'arrived') bus.emit('help:arrived', { requestId, restored: true });
    }
    bus.emit('dialog:close', {}); suspense.replay();
    exchange.replay();
    if (s.state === 'done') enter('done'); else { objective(); radio(); }
    if (s.state === 'intro') { s.modal = null; s.queue = []; after(1, 'greet'); } else show();
    return true;
  }

  const suspense = createSuspense({
    bus, api, s: () => s, after, dialog: say, objective, enter, distanceTo, first, script: () => script,
    free: () => !s.modal && !s.queue.length && !api.blocked?.(), placed: () => actions.placeCheck(),
  });

  const offs = HANDLED.map((type) => {
    const fn = (data: Events[Handled]) => handle({ ...data, type } as Incoming);
    bus.on(type, fn);
    return () => bus.off(type, fn);
  });

  return { get state() { return s.state; }, get operator() { return s.operator; }, get told() { return s.told; }, /** The good news for whoever waits is there. */ get known() { return known(); }, /** The first case: who waits, and the words for it. */ get goal() { return goal1(); }, /** Texts, names and numbers of this game. */ get script() { return script; }, get cases() { return s.cases; }, /** How tense it is, 0..1; the title of the action at the hill, null for none; the hands are busy with the node. */ get tension() { return s.modal ? Math.min(0.3, suspense.level()) : suspense.level(); }, get work() { return placeable() || s.build ? suspense.label() : null; }, get building() { return suspense.building; }, get searching() { return suspense.searching; }, get lost() { return suspense.lost; }, start, handle, update, pass, contact, nameFor, snapshot, restore, dispose() { offs.forEach((f) => f()); } };
}
