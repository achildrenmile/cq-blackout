// The morning of day two: state machine without DOM and three.js, beside day1.ts. Texts live in day2-content.ts, talking with the dispatch centre in exchange.ts, windows in windows.ts, the node in repair.ts.
// Nobody can lose here and no clock runs down: whoever waits gets help, it only takes longer.
import { climate } from '../core/climate.ts';
import { kind } from '../core/weather.ts';
import { HANDHELD, operatorOf } from '../radio/operators.ts';
import { NAMES } from './day1-content.ts';
import { BOX, DIALOGS, DIESEL, GOALS, JAKOB_AIR, LIGHT, MESH, NOTE, PETEK_AIR, REQUESTS, SAY, WRITTEN, YARD, YESTERDAY, type When } from './day2-content.ts';
import { broken, look, next, work, type Found, type Part, type Repair } from './repair.ts';
import { freshMemory, handOver } from './day2-memory.ts';
import { createExchange, type LogEntry, type RadioAction, type Shared } from './exchange.ts';
import type { Result } from './day2-whole.ts';
import { createWindows } from './windows.ts';
import type { Bus } from '../core/bus.ts';
import type { AsideLine, Day2State, EventName, Events, FormValues, OperatorId, Point, Stand } from '../core/events.ts';
import type { ModeId } from '../radio/propagation.ts';
import type { Talk } from './types.ts';

/** What is known about day one: played on this device, and with whom. */
export type Yesterday = { played: boolean; first: string | null; lift: boolean };
/**
 * What the story asks of the world. route: like in day1.ts. spot: where Jakob or the node is. onward: the way is long enough to be shortened, and the player is outdoors.
 * signal: how well Jakob is heard, 0..1.
 */
export type Day2Api = {
  bus: Bus; route(mode: ModeId, between: [from: string, to: string]): { ok?: boolean; weakest?: number | { quality?: number } | null } | null | undefined;
  playerPos(): Stand | null; spot(id: 'jakob' | 'node'): Point; yesterday(): Yesterday; operator?(): string | null | undefined; speaks?(id: string | null): boolean; now?(): string | number;
  onward?(): boolean; signal?(): number; busy?(talk?: boolean): boolean;
};
export type Day2Action = 'close' | 'wakeAlone' | 'wakeOk' | 'note' | 'awake' | 'practise' | 'more' | 'learned' | 'petek' | 'pickWater' | 'pickNode' | 'report' | 'tellPetek' | 'relayOn' | 'pack' | 'leave' | 'skipWay' | 'waterDone' | 'stern' | 'kind' | 'advice' | 'repair'
  | 'dieselDone' | 'rumour' | 'run' | 'gone' | 'jakobCalls' | 'pause'
  | RadioAction | 'vera' | 'comeBack' | 'linked' | 'town' | 'mama' | 'sky';

/** The morning as it is saved: plain JSON, ids and numbers, no sentences. pick: what the player decided. first: which message really went out first. */
export type State2 = Omit<Shared, 'timers'> & {
  v: 1; day: 2; state: Day2State; started: boolean; timers: { t: number; action: Day2Action }[]; yesterday: Yesterday;
  press: boolean; pick: 'water' | 'node' | null; first: 'water' | 'node' | null; petek: 'waiting' | 'upset' | 'thankful' | 'reconciled'; niko: 'stern' | 'kind' | null; ran: boolean;
  /** Said over the radio while the player goes on, and not heard to the end yet: names of lines, see lineOf. */ due: string[];
  /** How often the dispatch centre has tried in vain to come back. */ waits: number;
  repair: Repair; found: Found | null; told: string[]; hails: number; missed: boolean; mama: boolean;
};
export type SavedDay2 = Partial<State2>;
export type Day2 = ReturnType<typeof createDay2>;

export const STATES2: Day2State[] = ['wake', 'lesson', 'desk', 'pick', 'report', 'way', 'light', 'repair', 'live', 'sunrise', 'pause'];
const HANDLED = ['dialog:choice', 'form:submit', 'radio:mode', 'radio:send', 'radio:readback', 'radio:call', 'player:interact', 'input:release', 'speech:on', 'speech:heard', 'speech:state'] as const satisfies EventName[];
type Handled = (typeof HANDLED)[number];
type Incoming = { [K in Handled]: { type: K } & Events[K] }[Handled];

/** After a long morning the clock waits at twenty past nine: midday speaks of ten as something to come. */
export const LATEST = 9 * 60 + 20;
const CLOCK_SPEED = 6, FAILS_UNTIL_RELAY = 3; // game seconds per real second; calls without an answer
const T = { transmit: 1.6, vera: 2.5, back: 6, link: 3.4, town: 3, mama: 4, sky: 3.5 }; // seconds
const NEWS = 'd2-way-window'; // must be heard, see waits()
const WEATHER = ['d2-way-winter', 'd2-way-summer', 'd2-way-warn']; // Jakob on the weather: one of them, once
const FAR = 9, GLOW = 85, SEEN = 62, TOP = 9, BUCKET = 240, NIKO = 15, HINT = 25; // metres to the node: a light is seen, at the latest, somebody is met, Herr Petek calls; somebody can be talked to; seconds without an idea
const clone = <X>(v: X): X => JSON.parse(JSON.stringify(v));
const fill = (text: string, value: string) => text.replace('{0}', value);

function fresh(): State2 {
  const blank = { asked: [], slipped: false };
  return {
    v: 1, day: 2, state: 'wake', started: false, operator: 'free', contacts: [], beds: false, elapsed: 0, mode: 'pmr', text: '', battery: 100, cells: {}, modal: null, queue: [], timers: [], cases: ['water', 'diesel'],
    req: { water: { status: 'new', values: {}, ...clone(blank) }, diesel: { status: 'new', values: { ...WRITTEN }, ...clone(blank) } }, tx: { id: null, phase: 'idle', busy: false, heard: null, hint: null },
    linked: false, relay: false, fails: 0, used: [], log: [], stats: { questions: 0, corrections: 0, missed: 0, returned: 0, noPath: 0 }, yesterday: { played: false, first: null, lift: false },
    press: false, pick: null, first: null, petek: 'waiting', niko: null, ran: false, repair: broken(climate.snow), found: null, told: [], due: [], waits: 0, hails: 0, missed: false, mama: false,
  };
}

export function createDay2(api: Day2Api) {
  const { bus } = api, script = { REQUESTS, DIALOGS }; let s = fresh(), lastClock = '', poll = 0, held = false, idle = 0, apart = false;

  // ---- helpers ----------------------------------------------------------
  const after = (t: number, action: Day2Action) => { if (!s.timers.some((e) => e.action === action)) s.timers.push({ t, action }); };
  const toast = (text: string) => bus.emit('toast', { text });
  const away = (id: 'jakob' | 'node') => { const p = api.playerPos(), q = api.spot(id); return p ? Math.hypot(p.x - q.x, p.z - q.z) : 999; };
  const APPLIES: Record<When, () => boolean> = {
    played: () => s.yesterday.played, new: () => !s.yesterday.played, lift: () => s.yesterday.lift, nolift: () => !s.yesterday.lift,
    winter: () => climate.season === 'winter', summer: () => climate.season === 'summer', cold: () => climate.season !== 'summer',
    beforeSnow: () => climate.season === 'winter' && kind() !== 'snow', sultry: () => climate.season === 'summer' && kind() === 'dry', worse: () => !APPLIES.beforeSnow() && !APPLIES.sultry(), free: () => s.operator !== 'ham', ham: () => s.operator === 'ham',
  };
  /** The sentences of these names that fit this game; whatever is no name is only read. */
  const told = (names: string[]) => names.filter((n) => { const w = SAY[n]?.when; return !w || APPLIES[w](); }).map((n) => SAY[n]?.text ?? n);
  /** The states in which a line that is said on the way still makes sense, by the beginning of its name. */
  const FITS: [name: string, states: Day2State[]][] = [[NEWS, ['way', 'live']], ['d2-way', ['way']], ['d2-water-bucket', ['way']], ['light', ['light']], ['d2-light', ['light']], ['d2-live', ['live']], ['town', ['live']], ['mama', ['live']]];
  const statesOf = (name: string) => FITS.find(([n]) => name.startsWith(n))?.[1];
  /** Does this line still have to be said, now or later? The news of the shop window waits for the node if it did not come through on the way. */
  const waits = (name: string, state: Day2State) => (statesOf(name)?.includes(state) ?? true) || (name === NEWS && (state === 'light' || state === 'repair'));
  const OWN: Record<string, AsideLine> = {
    light: { speaker: LIGHT.speaker, text: LIGHT.text, quiet: true, now: true, keep: true }, mama: { speaker: MESH.hospital, text: MESH.mama, quiet: true, keep: true, tone: 'message' },
    town0: { speaker: MESH.everybody, text: MESH.town[0], quiet: true, tone: 'message' }, town1: { speaker: MESH.everybody, text: MESH.town[1], quiet: true, tone: 'message' },
  };
  const lineOf = (name: string): AsideLine => ({ ...(OWN[name] ?? { speaker: name.startsWith('d2-water') ? PETEK_AIR : JAKOB_AIR, text: SAY[name].text, signal: true, keep: true }), states: statesOf(name) });
  /** Said while the player goes on. Once; but whoever closes the game before a line is over hears it again. */
  function call(names: string[]) {
    const list = names.filter((n) => !s.told.includes(n) && (!SAY[n]?.when || APPLIES[SAY[n].when!]())); if (!list.length) return;
    s.told.push(...list); s.due.push(...list); bus.emit('aside:say', { lines: list.map(lineOf) });
  }
  /** Niko on the sky. The name of the window keeps in a save what he said. */
  const sky = () => (kind() === 'dry' ? 'sky' : 'skyDark');
  /** A save goes on under another sky, perhaps in another season: what is still to be said about it is said anew. */
  function newSky() {
    const now = WEATHER.find((n) => APPLIES[SAY[n].when!]())!, fits = (n: string) => (WEATHER.includes(n) ? now : n);
    if (s.due.some((n) => WEATHER.includes(n))) for (const k of ['told', 'due'] as const) s[k] = s[k].map(fits);
    for (const m of [s.modal, ...s.queue]) if (m?.kind === 'dialog' && (m.id === 'sky' || m.id === 'skyDark')) m.id = sky();
  }
  let saying: string | null = null;
  /** A line begins, or the last one is over. cut: it was only hidden, so it is still to be said. */
  function aside({ text, cut }: { text?: string | null; cut?: boolean }) { if (saying && !cut) s.due = s.due.filter((n) => n !== saying); saying = (text && s.due.find((n) => lineOf(n).text === text)) || null; }
  const open = (id: string) => s.req[id].status !== 'done';

  // ---- radio and windows ------------------------------------------------
  const exchange = createExchange({
    bus, api: { ...api, now: api.now ?? (() => Math.min(climate.start + (s.elapsed * CLOCK_SPEED) / 60, LATEST)) }, toast, open: (m, front) => windows.open(m, front), say: (id) => say(id),
    words: { passes: (text) => `Vera gibt weiter: „${text}“`, readsBack: 'Vera sagt dir, was die Leitstelle verstanden hat. Stimmt alles?', listens: 'Jakob hört dir zu …' },
    intro: () => s.press, /** Whoever calls Jakob may do it in any words. */ free: () => s.mode === 'pmr' && (s.press || callable()), invites: () => (s.mode === 'pmr' ? 'Halt die Sprechtaste, sag etwas und lass sie wieder los.' : 'Jakob hört auf PMR. Stell auf PMR.'),
    helper: 'Jakob', slow: (id) => id === 'water', locked: () => false, occupied: () => null, order: () => 'Eins nach dem andern', callable: () => callable(), needed: () => needed(),
    /** Numbers of the Leuchtturm do not go over open radio. And water is said, so that it is read back. */
    fits: (id) => (id === 'diesel' ? s.mode === 'mesh' && s.linked : s.mode !== 'mesh'),
    ears: () => (s.mode === 'pmr' ? [{ name: 'Jakob', quality: api.signal?.() ?? 1 }] : []), sending() {},
    silence() { if (s.state === 'report' && s.fails >= FAILS_UNTIL_RELAY) say('relay'); objective(); },
    delivered(id, back) {
      if (back) { after(T.back, 'comeBack'); objective(); return; }
      s.first ??= id === 'water' ? 'water' : 'node'; if (id === 'water') bus.emit('help:dispatched', { requestId: id, vehicle: 'car' });
      say(id === 'water' ? 'waterSent' : 'dieselSent'); objective();
    },
  });
  const { clock, route, ready, radio, lastWords, drain, talking } = exchange; exchange.use(s, script);
  const windows = createWindows({
    bus, exchange, passes: 'Vera gibt weiter', more: () => [], picks: () => boxChoices(),
    told: (d, lines) => (d === DIALOGS.note as Talk ? [Object.values(NOTE).join('\n')] : d === DIALOGS.box as Talk ? [boxText()] : d === DIALOGS.dieselSent as Talk ? [DIESEL[s.first ?? 'node']] : told(lines)),
  });
  const { say, closeModal, pump } = windows;
  /** The key calls Jakob: when there is nothing to send, or it does not get through from here. */
  const callable = () => !['wake', 'desk', 'pick', 'pause'].includes(s.state) && (s.state !== 'lesson' || s.press) && s.tx.phase === 'idle' && (!ready().length || (['way', 'light', 'repair'].includes(s.state) && !route().ok));
  const needed = () => s.press || (['report', 'live'].includes(s.state) && (s.tx.phase !== 'idle' || (['water', 'diesel'] as const).some((id) => s.req[id].status === 'ready' && (id === 'water' || s.linked))));

  // ---- output -----------------------------------------------------------
  const far = () => away('node') > NIKO, lost = () => s.waits >= FAILS_UNTIL_RELAY && s.cases.some((id) => s.req[id].status === 'checking') && !route().ok;
  function objective() {
    if (lost()) { bus.emit('objective', { text: GOALS.back }); return; }
    const title = REQUESTS.water.title, at = (id: 'jakob' | 'node') => ({ ...api.spot(id), label: id === 'node' ? GOALS.target : GOALS.jakob });
    const table: Record<Day2State, () => Events['objective']> = {
      wake: () => ({ text: GOALS.wake }), lesson: () => ({ text: s.press ? GOALS.press : GOALS.lesson }), desk: () => (s.req.water.status === 'compose' ? { text: GOALS.write } : { text: GOALS.desk, target: at('jakob') }), pick: () => ({ text: GOALS.pick }),
      report: () => ({ text: s.req.water.status !== 'ready' ? GOALS.stay : s.operator === 'ham' && !s.relay && s.mode !== 'vhf' ? fill(GOALS.ham, title) : fill(GOALS.call, title) }),
      way: () => ({ text: GOALS.way, target: at('node') }), light: () => ({ text: GOALS.light, target: at('node') }),
      repair: () => ({ text: s.repair.on ? GOALS.link : s.repair.job ? fill(GOALS.job, BOX.jobs[s.repair.job]) : GOALS.repair, target: at('node') }),
      live: () => ({ text: open('diesel') ? s.req.diesel.status === 'ready' ? GOALS.diesel : GOALS.stay : s.req.water.status === 'ready' ? fill(s.mode === 'mesh' ? GOALS.voice : GOALS.call, title) : open('water') ? GOALS.stay : GOALS.live, ...(!open('diesel') && !open('water') && far() ? { target: at('node') } : {}) }),
      sunrise: () => (far() ? { text: GOALS.live, target: at('node') } : { text: GOALS.sunrise }), pause: () => ({ text: GOALS.pause }),
    };
    bus.emit('objective', table[s.state]());
  }
  function world() {
    bus.emit('node:morning', { antenna: s.repair.antenna, snow: s.repair.snow, on: s.repair.on, works: s.linked });
    bus.emit('morning:cast', { gerti: ['wake', 'lesson', 'desk', 'pick', 'report'].includes(s.state), niko: !s.ran, vera: !s.relay });
  }
  function enter(state: Day2State) { s.state = state; s.due = s.due.filter((n) => waits(n, state)); idle = 0; objective(); world(); radio(); }
  const working = (d: Events['work']) => bus.emit('work', d);

  // ---- the node ---------------------------------------------------------
  /** What is seen, and under it Gerti's note with ticks. */
  const boxText = () => [s.found && s.found !== 'loose' ? BOX.found[s.found] : BOX.ask, ...(['antenna', 'battery', 'on'] as const).map((k) => `${s.repair[k] ? '✓' : '○'} ${NOTE[k]}`)].join('\n');
  function boxChoices() {
    const { repair: r } = s, part = (id: Part, done: boolean) => ({ id: `part:${id}`, label: done ? `${BOX.parts[id]} (${BOX.done})` : BOX.parts[id] });
    return [...(r.job ? [{ id: 'work', label: BOX.jobs[r.job] }] : []), ...(r.job ? [] : [part('antenna', r.antenna), part('battery', r.battery), part('switch', r.on)]), { id: 'leave', label: BOX.leave }];
  }
  function box(id: string) {
    idle = 0;
    if (id === 'work') { closeModal(); objective(); return; }
    if (!id.startsWith('part:')) { if (id === 'leave') { s.repair.job = s.found = null; closeModal(); objective(); } return; }
    s.found = look(s.repair, id.slice(5) as Part);
    if (s.found === 'loose') { closeModal(); s.found = null; bus.emit('aside:say', { lines: [{ speaker: JAKOB_AIR, text: SAY['d2-fix-antenna'].text, signal: true, now: true, keep: true }] }); objective(); return; }
    windows.show();
  }
  function hands(dt: number) {
    const { repair: r } = s; if (s.state !== 'repair' || r.on || s.modal) return;
    if (!r.job) { if ((idle += dt) > HINT) { idle = 0; toast(BOX.hint[next(r)]); } return; }
    const text = BOX.jobs[r.job], done = held ? work(r, dt) : null; working(done && !r.job ? null : { text: r.job ? BOX.jobs[r.job] : text, k: r.k, held, urgent: false }); if (!done) return;
    world(); objective(); if (done === 'snow') return; held = false; s.found = null; bus.emit('node:step', { step: done === 'on' ? 'on' : 'mast' });
    if (done === 'on') { after(T.link, 'linked'); toast(BOX.link); } else say('box');
  }

  // ---- what choices and timers set off -----------------------------------
  const actions: Record<Day2Action, () => void> = {
    ...exchange.actions,
    close() {},
    wakeAlone() { say('wakeAlone'); }, wakeOk() { say('wakeOk'); }, note() { say('note'); },
    awake() { if (s.yesterday.played) enter('desk'); else { enter('lesson'); say('learn'); } },
    practise() { s.press = true; s.mode = 'pmr'; objective(); radio(lastWords()); },
    more() { say('learnMore'); },
    learned() { s.press = false; enter('desk'); },
    petek() { say('water'); },
    pickWater() { s.pick = 'water'; say('pickWater'); }, pickNode() { s.pick = 'node'; say('pickNode'); },
    report() { if (s.operator === 'ham') s.mode = 'vhf'; enter('report'); radio(lastWords()); if (s.operator !== 'ham') after(T.vera, 'vera'); },
    vera() { if (s.state === 'report' && !s.relay && s.req.water.status !== 'done') say('relay'); },
    relayOn() { s.relay = true; s.fails = 0; world(); objective(); radio('Vera hört mit und gibt weiter.'); },
    tellPetek() { s.petek = 'upset'; say('waterWait'); },
    pack() { if (s.state === 'report' || s.state === 'pick') say('pack'); },
    leave() { enter('way'); },
    skipWay() { bus.emit('travel:skip', {}); },
    waterDone() { s.relay = false; const upset = s.petek === 'upset', late = upset && (s.told.includes('d2-water-bucket') || !['report', 'way'].includes(s.state)); s.petek = upset ? 'reconciled' : 'thankful'; world(); // he has carried buckets only if there was time for it
      say(late ? 'waterLate' : 'waterThanks'); },
    stern() { s.niko = 'stern'; say('nikoSorry'); }, kind() { s.niko = 'kind'; say('nikoHelp'); },
    advice() { say('fix'); }, repair() { enter('repair'); },
    linked() {
      if (s.modal || s.tx.phase !== 'idle' || s.tx.busy) { after(1, 'linked'); return; } // not into a contact on the other device
      s.linked = true; exchange.log('player', 'mentor', 'node', [], 'linked'); s.mode = 'mesh'; enter('live'); radio(lastWords()); if (s.due.includes(NEWS)) for (const k of ['told', 'due'] as const) s[k] = s[k].filter((n) => n !== NEWS); call(['d2-live-0', NEWS]); after(T.town, 'town');
    },
    town() { call(['town0', 'town1']); },
    dieselDone() { after(T.mama, 'mama'); call(['mama']); },
    mama() { if (far() || s.modal || s.tx.phase !== 'idle' || s.tx.busy || api.busy?.()) after(1, 'mama'); else { s.mama = true; say('mama'); } },
    sky() { if (far() || s.modal || api.busy?.()) after(1, 'sky'); else say(sky()); },
    rumour() { say('rumour'); }, run() { say('run'); }, gone() { say('gone'); },
    jakobCalls() { s.ran = true; world(); say('end'); },
    /** The end of the morning. */
    pause() { enter('pause'); bus.emit('morning:end', {}); },
    /** The key was pressed without a message: Jakob answers, or it says why not. */
    hailed() {
      s.tx.busy = false; s.tx.listening = false;
      if (s.press) { if (s.mode !== 'pmr') { radio(lastWords()); return; } s.press = false; radio('Jakob hat dich gehört.'); say('heard'); objective(); return; }
      if (s.mode === 'pmr') { if ((api.signal?.() ?? 1) < 0.1) { radio('Nur Rauschen. Hier hört dich Jakob nicht. Geh ein paar Schritte.'); return; } const id = `d2-hail-${Math.min(1, s.hails++)}`; bus.emit('aside:say', { lines: [{ speaker: JAKOB_AIR, text: SAY[id].text, signal: true, now: true }] }); radio('Jakob antwortet.'); return; }
      const r = route(); exchange.quality = r.quality;
      radio(s.mode === 'cb' ? 'Nur Krachen. Jakob hört auf PMR.' : s.mode === 'mesh' ? s.linked ? 'Der Node hat dich gehört. Die Leitstelle schreibt: „Wir lesen mit.“' : 'Kein anderer Node in Reichweite. Niemand hat es gelesen.' : r.ok ? exchange.centre('Wir hören Sie gut, kommen.') : 'Nur Rauschen. Auf dieser Frequenz hört dich hier niemand.');
    },
    comeBack() {
      const id = s.cases.find((k) => s.req[k].status === 'checking'); if (!id) return;
      if (s.modal || s.queue.length || s.tx.phase !== 'idle' || s.tx.busy) { after(3, 'comeBack'); return; }
      if (route().ok) { s.waits = 0; exchange.returned(id); objective(); return; }
      after(3, 'comeBack'); if (++s.waits < FAILS_UNTIL_RELAY) return; // out of reach by now: another device, or Vera
      if (exchange.modes().some((m) => m !== 'mesh' && route(m).ok)) objective(); else { s.waits = 0; say('relayAir'); }
    },
  };
  /** The morning ends when both messages are out and Niko knows how his mother is. */
  function onward() { if (s.state === 'live' && s.mama && !s.modal && !s.queue.length && !open('water') && !open('diesel') && s.tx.phase === 'idle') { enter('sunrise'); after(T.sky, 'sky'); } }

  // ---- input ------------------------------------------------------------
  function hail() {
    if (s.modal || s.tx.busy || !callable()) return;
    s.tx.busy = true; if (!s.used.includes(s.mode)) s.used.push(s.mode); drain(HANDHELD[s.mode].device, 0.5); after(T.transmit, 'hailed');
    radio(s.press ? '„Jakob, hörst du mich?“' : s.mode === 'pmr' ? '„Jakob von Funkbrücke 7, kommen.“' : s.mode === 'mesh' ? 'Du schreibst an alle: „Ist da wer?“' : exchange.calling());
  }
  function choose(id: string) {
    const m = s.modal; if (m?.kind !== 'dialog') return; const d = DIALOGS[m.id]; if (d.pick) { box(id); return; }
    if (d.hub) {
      const r = s.req[d.hub], q = REQUESTS[d.hub as 'water'].questions.find((e) => `ask:${e.id}` === id);
      if (id === 'write') { closeModal(); bus.emit('radio:contact', { time: clock(), place: d.air, name: d.speaker, who: m.id, mode: 'pmr' }); r.status = 'compose'; windows.open({ kind: 'form', id: d.hub }, true); objective(); return; }
      if (!q || r.asked.includes(q.id)) return; r.asked.push(q.id); m.answer = q.id; windows.show(); return;
    }
    const c = d.choices!.find((e) => e.id === id); if (!c) return; closeModal(); actions[c.do]();
  }
  function submit(id: string, values: FormValues) {
    const m = s.modal; if (m?.kind !== 'form' || m.id !== id) return;
    s.req[id].values = Object.fromEntries((['who', 'what', 'where', 'count', 'urgency'] as const).map((f) => [f, String(values?.[f] ?? '').trim().slice(0, 60)])); s.req[id].status = 'ready'; closeModal();
    if (exchange.amended(id)) return; if (s.state === 'desk') { s.req.diesel.status = 'ready'; enter('pick'); say('pick'); } else { objective(); radio(); }
  }
  function interact(id: string) {
    if (s.modal) return;
    if (id === 'd2:jakob' && s.state === 'desk') say('desk');
    if (id === 'd2:node' && s.state === 'repair' && !s.repair.on) { idle = 0; if (s.repair.job) held = true; else { s.found = null; say('box'); } }
  }
  function handle(e: Incoming) {
    if (!s.started) return; let cut: boolean | null;
    switch (e.type) {
      case 'dialog:choice': choose(e.id); break;
      case 'form:submit': submit(e.requestId, e.values); break;
      case 'radio:mode': cut = exchange.tune(e.mode); if (cut === null) break; objective(); radio(s.press ? lastWords() : (cut ? 'Der Kontakt ist zu Ende. ' : '') + HANDHELD[e.mode].about); break;
      case 'radio:send': exchange.send(e.messageId); break;
      case 'radio:readback': exchange.answerReadback(!!e.ok); break;
      case 'radio:call': hail(); break;
      case 'player:interact': interact(e.id); break;
      case 'input:release': held = false; break;
      case 'speech:on': exchange.speaking(!!e.on); break;
      case 'speech:heard': exchange.spoken(e.heard, e.short); break;
      case 'speech:state': if (e.state !== 'loading' && s.tx.phase === 'idle' && !s.tx.busy) radio(s.press ? lastWords() : undefined); break;
    }
    pump(); onward();
  }

  /** What happens because of where the player is. */
  function places() {
    if (s.modal || s.queue.length) return; const d = away('node'), near = s.state === 'way' && d < SEEN; // so near, the light goes before the news
    if (api.busy?.(near)) return;
    if (s.state === 'way') {
      const news = [...(s.told.some((n) => WEATHER.includes(n)) ? [] : WEATHER), NEWS].filter((n) => (!SAY[n].when || APPLIES[SAY[n].when!]()) && !s.told.includes(n)); if (!near && news.length && away('jakob') > FAR) { call(news); return; } // over the radio, so not while he stands in front of the player
      if (!s.told.includes('path') && api.onward?.()) { s.told.push('path'); say('path'); return; }
      if (d < GLOW) { enter('light'); call(['light', 'd2-light-0', 'd2-light-1']); }
      else if (d < BUCKET && s.petek === 'upset' && s.req.water.status === 'ready') call(['d2-water-bucket']);
    }
    if (s.state === 'light' && !s.niko && d < TOP) say('niko');
  }
  function update(dt: number) {
    if (!s.started || !(dt > 0)) return; s.elapsed += dt; drain('pmr', dt * 0.02); if (HANDHELD[s.mode].device !== 'pmr') drain(HANDHELD[s.mode].device, dt * 0.02);
    const c = clock(); if (c !== lastClock) { lastClock = c; bus.emit('clock', { text: c }); } if (s.state === 'pause') return;
    for (const t of s.timers) t.t -= dt; const due = s.timers.filter((t) => t.t <= 0); hands(dt);
    if (due.length) { s.timers = s.timers.filter((t) => t.t > 0); for (const t of due) actions[t.action](); pump(); onward(); }
    if ((poll -= dt) > 0) return; poll = 0.4; exchange.refresh(); places(); const f = far(); if (f !== apart) { apart = f; if (['live', 'sunrise'].includes(s.state)) objective(); }
  }

  // ---- start and saves --------------------------------------------------
  function begin() { exchange.use(s, script); windows.use(s, script); lastClock = ''; held = false; idle = 0; saying = null; working(null); bus.emit('seek', null); }
  function start() {
    s = fresh(); s.yesterday = clone(api.yesterday()); s.operator = operatorOf(api.operator?.()); s.started = true; begin(); bus.emit('log:reset', {}); enter('wake'); radio('Bereit.'); say('wake');
  }
  const snapshot = (): SavedDay2 => { const c: SavedDay2 = clone(s); delete c.text; if (c.tx?.heard) c.tx.heard = true; return c; };
  /** false: this is no save of this day, or it cannot be read; then the day begins again. */
  function restore(data?: SavedDay2 | null) {
    if (data?.v !== 1 || data.day !== 2 || !STATES2.includes(data.state!) || !data.req?.water || !data.req.diesel || !data.tx || !data.repair || !data.yesterday) return false;
    const known = (m: State2['modal']) => !!m && (m.kind === 'form' ? Object.hasOwn(REQUESTS, m.id) : Object.hasOwn(DIALOGS, m.id));
    s = { ...fresh(), ...clone(data), started: true } as State2; s.operator = operatorOf(s.operator); s.queue = s.queue.filter(known); if (!known(s.modal)) s.modal = s.queue.shift() ?? null; s.timers = s.timers.filter((t) => Object.hasOwn(actions, t.action));
    if (!climate.snow) { s.repair.snow = false; if (s.repair.job === 'snow') s.repair.job = null; } // begun in winter, continued in summer
    s.due = s.due.filter((n) => (Object.hasOwn(OWN, n) || Object.hasOwn(SAY, n)) && waits(n, s.state)); newSky();
    begin(); if (!exchange.modes().includes(s.mode)) s.mode = 'pmr'; bus.emit('log:reset', {}); for (const e of s.log) { const w = exchange.written(e); if (w) bus.emit('log:add', w); }
    bus.emit('dialog:close', {}); exchange.replay(); objective(); world(); radio(); windows.show(); const lines = s.due.map(lineOf).filter((l) => l.states?.includes(s.state) ?? true); if (lines.length) bus.emit('aside:say', { lines }); return true;
  }

  const offs = HANDLED.map((type) => { const fn = (data: Events[Handled]) => handle({ ...data, type } as Incoming); bus.on(type, fn); return () => bus.off(type, fn); }); bus.on('aside', aside); offs.push(() => bus.off('aside', aside));
  const LEVEL: Record<Day2State, number> = { wake: 0.05, lesson: 0.05, desk: 0.12, pick: 0.2, report: 0.3, way: 0.28, light: 0.62, repair: 0.3, live: 0.08, sunrise: 0.12, pause: 0 };
  return {
    get state() { return s.state; }, get operator(): OperatorId { return s.operator; }, get yesterday() { return s.yesterday; }, /** What the morning hands on. */ get result(): Result { return { memory: { ...freshMemory(), operator: s.operator, first: s.first ?? 'node', niko: s.niko ?? 'kind' }, handed: handOver(s) }; }, get log() { return clone(s.log); }, rows: (log: LogEntry[]) => exchange.rows(log), get script() { return script; }, get cases() { return s.cases; }, get tension() { return s.modal ? Math.min(0.3, LEVEL[s.state]) : s.repair.on && !s.linked ? 0.75 : LEVEL[s.state]; },
    /** What the action key does at the node, null: nothing. */ get work() { return s.state === 'repair' && !s.repair.on ? s.repair.job ? BOX.jobs[s.repair.job] : BOX.look : null; },
    /** What somebody in the yard says. moser: whoever stood there yesterday. */
    yard(id: string): { name: string; text: string; again?: string } | null { if (id !== 'moser') return id === 'q2' && s.pick !== 'water' ? null : YARD[id] ?? null; const { played, first } = s.yesterday; return !played ? YESTERDAY.new : first === 'insulin' ? YESTERDAY.insulin : { name: '', ...YESTERDAY.anybody }; },
    start, handle, update, snapshot, restore, pass(minutes: number) { s.elapsed += (minutes * 60) / CLOCK_SPEED; }, nameFor: (who?: string | null) => DIALOGS[who!]?.speaker ?? NAMES.leitstelle, dispose() { offs.forEach((f) => f()); },
  };
}
