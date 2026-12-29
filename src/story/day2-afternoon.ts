// The afternoon of day two: state machine without DOM and three.js, beside day2.ts. Texts live in day2-afternoon-content.ts, the one message to the dispatch centre goes through exchange.ts, windows are in windows.ts.
// It begins with what the sections before have left behind (day2-memory.ts) and gives it back with its own answers for the evening. Nobody can lose, and no clock runs down.
import { climate } from '../core/climate.ts';
import { HANDHELD } from '../radio/operators.ts';
import { NAMES } from './day1-content.ts';
import { AFTERNOON, AIR, CHART, COVER, CUTS, DIALOGS, GOALS, JOBS, MOVE, NEAR_JAKOB, NIKOS, NODE_LINK, OWN, PLACES, REPEAT, REQUESTS, SAY, STREETS, TASK, THUMP, VERA, WAIT, WORD } from './day2-afternoon-content.ts';
import { freshMemory, handOver, leaked, memoryOf, sameClock, takeOver, type Day2Memory, type Handed } from './day2-memory.ts';
import type { Result } from './day2-whole.ts';
import { createExchange, type LogEntry, type RadioAction, type Shared } from './exchange.ts';
import { createWindows } from './windows.ts';
import type { Bus } from '../core/bus.ts';
import type { AfternoonState, AsideLine, CoverView, EventName, Events, OperatorId, Point, Stand } from '../core/events.ts';
import type { Quality } from '../radio/coverage.ts';
import type { ModeId } from '../radio/propagation.ts';

export type OwnPlace = 'schuldach' | 'sonnwendhof' | 'bruecke';
export type NikoPlace = 'hochstand' | 'laterne';
export type PlaceId = OwnPlace | NikoPlace;
/** The three who press the key at the same moment. */
export type Teller = 'kofler' | 'boss' | 'toni';
/** houses: ids. streets: share of the houses of each street, 0..1. */
export type Reached = { houses: number[]; streets: Record<string, number>; quality: Quality; /** How the boy's words get out: his house, and the houses whose boxes pass them on until one is reached. */ way: number[] };
/** The west of the town as Vera has drawn it, world/day2-west.ts. home: where the boy lives. */
export type Reach = Pick<CoverView, 'size' | 'houses' | 'trees'> & { streets: { id: string; line: [x: number, z: number][] }[]; places: Record<PlaceId, { x: number; z: number; edge?: 'right' | 'top' }>; home: number; reached(ids: PlaceId[]): Reached };
/** What the story asks of the world. spot: where Jakob is, and the places where the player can set up a node. The rest is as in day2.ts. */
export type AfternoonApi = {
  bus: Bus; reach: Reach; route(mode: ModeId, between: [from: string, to: string]): { ok?: boolean; weakest?: number | { quality?: number } | null } | null | undefined;
  playerPos(): Stand | null; spot(id: 'jakob' | OwnPlace): Point; speaks?(id: string | null): boolean; now?(): string | number;
  onward?(): boolean; signal?(): number; busy?(talk?: boolean): boolean;
};
export type AfternoonAction = 'close' | 'boss' | 'volunteers' | 'sets' | 'bossHam' | 'map' | 'map1' | 'map3' | 'mine' | 'carry' | 'skipWay' | 'mount' | 'waited' | 'ready' | 'lit' | 'judge' | 'move' | 'toDesk' | 'net' | 'nextWord' | 'push' | 'netDone' | 'empty' | 'careful' | 'leaked' | 'west' | 'repeat' | 'again' | 'pass' | 'fox' | 'hat'
  | 'toYard' | 'listens' | 'finger' | 'pause' | 'arrived' | RadioAction;

/** The afternoon as it is saved: plain JSON, ids and numbers, no sentences. */
export type AfternoonSave = Omit<Shared, 'timers'> & {
  v: 1; day: 2; part: 'afternoon'; state: AfternoonState; started: boolean; timers: { t: number; action: AfternoonAction }[]; memory: Day2Memory;
  /** Where the two nodes stand or will stand. */ mine: OwnPlace | null; niko: NikoPlace | null; moved: boolean;
  /** Which step of setting up, and how far it is, 0..1. */ job: number; k: number;
  /** Who has had the word. */ word: Teller[]; /** The black picture is on, and where it leads. */ going: 'desk' | 'yard' | null;
  told: string[]; due: string[]; hails: number;
};
/** begun: where the clock of the day has started. */
export type SavedAfternoon = Partial<AfternoonSave> & { begun?: number };
export type Afternoon = ReturnType<typeof createAfternoon>;

export const AFTERNOON_STATES: AfternoonState[] = ['crew', 'chart', 'carry', 'mount', 'cover', 'net', 'hat', 'thump', 'dusk'];
const HANDLED = ['dialog:choice', 'radio:mode', 'radio:send', 'radio:readback', 'radio:call', 'player:interact', 'input:release', 'scene:there'] as const satisfies EventName[];
type Handled = (typeof HANDLED)[number];
type Incoming = { [K in Handled]: { type: K } & Events[K] }[Handled];

const CLOCK_SPEED = 6, FAILS_UNTIL_RELAY = 3;
const T = { transmit: 1.6, link: 3, repeat: 2.5, cut: 6 }; // seconds. cut: if the world does not answer, the story goes on without it
const THERE = 7, HANDS = 4, BESIDE = 12; // metres to the place: it is reached, the node can be worked on; to Jakob: no radio is needed
const PASSED = { move: 15, desk: 12, yard: 25, near: 6, far: 12 }; // minutes that go by unseen
const TELLERS: Teller[] = ['kofler', 'boss', 'toni'], SPEAKS: Record<Teller, string> = { kofler: 'wordKofler', boss: 'wordBoss', toni: 'wordToni' };
/** Windows in which the map lies on the table. */
const WITH_MAP = ['map0', 'map1', 'map3', 'mine', 'nikos', 'sure', 'fill', 'good', 'medium', 'poor', 'move', 'finger'];
const clone = <X>(v: X): X => JSON.parse(JSON.stringify(v));
const fill = (text: string, ...values: (string | number)[]) => values.reduce<string>((t, v, i) => t.replace(`{${i}}`, String(v)), text);
const isOwn = (id: string): id is OwnPlace => (OWN as string[]).includes(id), isNikos = (id: string): id is NikoPlace => (NIKOS as string[]).includes(id);

function fresh(memory: Day2Memory = freshMemory()): AfternoonSave {
  return {
    v: 1, day: 2, part: 'afternoon', state: 'crew', started: false, memory, operator: memory.operator, contacts: [], beds: false, elapsed: 0, mode: 'pmr', text: '', battery: 100, cells: {}, modal: null, queue: [], timers: [], cases: ['tablets'],
    req: { tablets: { status: 'new', values: Object.fromEntries(Object.entries(REQUESTS.tablets.answer).map(([k, v]) => [k, String(v)])), asked: [], slipped: false } }, tx: { id: null, phase: 'idle', busy: false, heard: null, hint: null },
    linked: true, relay: false, fails: 0, used: [], log: [], stats: { questions: 0, corrections: 0, missed: 0, returned: 0, noPath: 0 },
    mine: null, niko: null, moved: false, job: 0, k: 0, word: [], going: null, told: [], due: [], hails: 0,
  };
}

export function createAfternoon(api: AfternoonApi) {
  const { bus } = api, script = { REQUESTS, DIALOGS }; let s = fresh(), lastClock = '', poll = 0, held = false, shown = '';

  // ---- helpers ----------------------------------------------------------
  const after = (t: number, action: AfternoonAction) => { if (!s.timers.some((e) => e.action === action)) s.timers.push({ t, action }); };
  const toast = (text: string) => bus.emit('toast', { text });
  const away = (id: 'jakob' | OwnPlace) => { const p = api.playerPos(), q = api.spot(id); return p ? Math.hypot(p.x - q.x, p.z - q.z) : 999; };
  const pass = (minutes: number) => { s.elapsed += (minutes * 60) / CLOCK_SPEED; };
  const winter = () => climate.season === 'winter', nodes = () => [s.mine, s.niko].filter((id) => id !== null);
  /** Lines that depend on what has happened: the name in a dialog, and which sentence it is today. */
  const TODAY: Record<string, () => string> = {
    'd2a-kofler': () => SAY[{ trusts: 'd2a-kofler-good', honest: 'd2a-kofler-honest', evasive: 'd2a-kofler-cool' }[s.memory.kofler]].text,
    'd2a-petek': () => SAY[s.memory.first === 'water' ? 'd2a-petek-glad' : 'd2a-petek-gruff'].text,
    'd2a-end': () => SAY[winter() ? 'd2a-end-winter' : 'd2a-end-summer'].text, thump: () => THUMP[winter() ? 'winter' : 'summer'],
    'd2a-cover': () => { const { quality: q, streets } = api.reach.reached(nodes()); return SAY[q !== 'medium' ? COVER[q] : streets.schulstrasse < streets.zirbengasse ? COVER.school : COVER.medium].text; }, // the street that has the most holes
    plan: () => [fill(CHART.yours, PLACES[s.mine ?? 'schuldach'].name), fill(CHART.nikos, PLACES[s.niko ?? 'hochstand'].name)].join('\n'),
  };
  const lineOf = (name: string): AsideLine => ({ speaker: AIR.niko, text: SAY[name].text, signal: true, keep: true, states: ['mount'] });
  /** Said while the player works. Once; but whoever closes the game before it is over hears it again. */
  function call(name: string) { if (s.told.includes(name)) return; s.told.push(name); s.due.push(name); bus.emit('aside:say', { lines: [lineOf(name)] }); }
  let saying: string | null = null;
  function aside({ text, cut }: { text?: string | null; /** only hidden: still to be said */ cut?: boolean }) { if (saying && !cut) s.due = s.due.filter((n) => n !== saying); saying = (text && s.due.find((n) => SAY[n].text === text)) || null; }

  // ---- radio and windows ------------------------------------------------
  const exchange = createExchange({
    bus, api, toast, open: (m, front) => windows.open(m, front), say: (id) => say(id), words: { passes: (text) => `Vera gibt weiter: „${text}“`, readsBack: 'Vera sagt dir, was die Leitstelle verstanden hat. Stimmt alles?', listens: 'Jakob hört dir zu …' },
    intro: () => false, invites: () => '', helper: 'Jakob', slow: () => false, locked: () => false, occupied: () => null, order: () => 'Eins nach dem andern', callable: () => callable(), needed: () => s.state === 'hat' && !s.modal && ready().length > 0,
    fits: () => s.mode === 'mesh', /* it holds a name, an age and an address: only written */ ears: () => (s.mode === 'pmr' ? [{ name: 'Jakob', quality: api.signal?.() ?? 1 }] : []), sending() {},
    silence() { if (s.fails >= FAILS_UNTIL_RELAY) { s.relay = true; s.fails = 0; toast(VERA); } objective(); },
    delivered() { bus.emit('help:dispatched', { requestId: 'tablets', vehicle: 'ambulance' }); say('reschSent'); objective(); },
  });
  const { clock, route, ready, radio, lastWords, drain } = exchange;
  const windows = createWindows({ bus, exchange, passes: 'Vera gibt weiter', more: () => [], picks: (id) => picks(id), told: (_, lines) => lines.map((l) => TODAY[l]?.() ?? SAY[l]?.text ?? l) });
  const { say, closeModal, pump } = windows; exchange.use(s, script);
  /** The key calls Jakob, unless a message waits on the device in the hand. */
  const callable = () => !['crew', 'dusk'].includes(s.state) && !s.going && s.tx.phase === 'idle' && !ready().length;

  // ---- the map ----------------------------------------------------------
  const quality = (): Quality => api.reach.reached(nodes()).quality;
  const offer = (ids: PlaceId[]) => ids.map((id) => ({ id: `place:${id}`, label: fill(CHART.choice, PLACES[id].name, PLACES[id].note) }));
  /** The places a node could still go to, once. */
  const others = (): PlaceId[] => [...OWN.filter((id) => id !== s.mine), ...NIKOS.filter((id) => id !== s.niko)];
  function picks(id: string): { id: string; label: string }[] {
    if (id === 'volunteers') return [{ id: 'mesh', label: TASK.mesh }, ...(s.operator === 'ham' ? [{ id: 'ham', label: TASK.ham }] : [])];
    if (id === 'mine') return offer(OWN);
    if (id === 'nikos') return offer(NIKOS);
    if (id === 'medium' || id === 'poor') return [...(s.moved ? [] : [{ id: 'move', label: MOVE.move }]), { id: 'keep', label: CHART.keep }];
    if (id === 'move') return [...others().map((p) => ({ id: `place:${p}`, label: fill(isOwn(p) ? CHART.yours : CHART.nikos, PLACES[p].name) })), { id: 'keep', label: CHART.keep }];
    if (id === 'net') return [{ id: 'give', label: MOVE.give }];
    if (id === 'word') return TELLERS.filter((t) => !s.word.includes(t)).map((t) => ({ id: `word:${t}`, label: WORD[t] }));
    return [];
  }
  function view(): CoverView | null {
    const m = s.modal; if (m?.kind !== 'dialog' || !WITH_MAP.includes(m.id)) return null; const lit = s.state === 'cover' || m.id === 'finger', open = m.id === 'mine' || m.id === 'nikos' || m.id === 'move' ? picks(m.id).map((c) => c.id) : [];
    const reached = lit ? api.reach.reached(nodes()).houses : null, on = new Set(reached);
    return {
      size: api.reach.size, trees: api.reach.trees, streets: api.reach.streets.map(({ id, line }) => ({ name: STREETS[id], line })), houses: api.reach.houses, reached, fill: m.id === 'fill', home: m.id === 'finger' ? api.reach.home : null, via: m.id === 'finger' ? api.reach.reached(nodes()).way.slice(1) : [],
      places: [...OWN, ...NIKOS].map((id) => ({ id, name: PLACES[id].name, who: isOwn(id) ? 'you' as const : 'niko' as const, ...api.reach.places[id], n: open.indexOf(`place:${id}`) + 1 || null, chosen: id === s.mine || id === s.niko })),
      counts: reached ? api.reach.streets.map(({ id }) => { const all = api.reach.houses.filter((h) => h.street === id); return fill(CHART.count, STREETS[id], all.filter((h) => on.has(h.id)).length, all.length); }) : [],
    };
  }
  /** Tells the interface what lies on the table, when it has changed. */
  function table(anew = false) { const v = view(), key = v ? JSON.stringify([v.places, v.reached, v.fill, v.home]) : ''; if (key === shown && !anew) return; shown = key; bus.emit('cover', v); }

  // ---- output -----------------------------------------------------------
  function objective() {
    const place = s.mine ?? 'schuldach', { way = '', label = '' } = PLACES[place];
    const goals: Record<AfternoonState, () => Events['objective']> = {
      crew: () => ({ text: GOALS.crew }), chart: () => (s.told.includes('map') ? { text: GOALS.chart } : { text: GOALS.desk, target: { ...api.spot('jakob'), label: GOALS.jakob } }), carry: () => ({ text: way, target: { ...api.spot(place), label } }),
      mount: () => ({ text: s.job < JOBS.length ? fill(GOALS.job, JOBS[s.job].label) : GOALS.link, target: { ...api.spot(place), label } }), cover: () => ({ text: GOALS.cover }), net: () => ({ text: GOALS.net }),
      hat: () => ({ text: s.req.tablets.status === 'ready' ? GOALS.mesh : GOALS.stay }), thump: () => ({ text: GOALS.thump }), dusk: () => ({ text: GOALS.dusk }),
    };
    bus.emit('objective', goals[s.state]());
  }
  function enter(state: AfternoonState) { s.state = state; s.due = state === 'mount' ? s.due : []; objective(); radio(); }
  const working = (d: Events['work']) => bus.emit('work', d);
  function go(to: 'desk' | 'yard') { s.going = to; after(T.cut, 'arrived'); bus.emit('scene:go', { to, text: CUTS[to] }); }

  // ---- setting up -------------------------------------------------------
  function hands(dt: number) {
    if (s.state !== 'mount' || s.modal || s.job >= JOBS.length || !(s.job || s.k || held)) return; const job = JOBS[s.job];
    if (held && away(s.mine!) < HANDS) s.k = Math.min(1, s.k + dt / job.time);
    if (s.k < 1) { working({ text: job.label, k: s.k, held, urgent: false }); return; }
    s.job++; s.k = 0; held = false; bus.emit('node:step', { step: job.step }); objective(); if (job.step === 'stand') call(s.niko === 'laterne' ? 'd2a-niko-street' : 'd2a-niko-wood');
    if (s.job < JOBS.length) { working({ text: JOBS[s.job].label, k: 0, held, urgent: false }); return; } working(null); after(T.link, 'lit'); toast(NODE_LINK);
  }

  // ---- what choices and timers set off ----------------------------------
  const actions: Record<AfternoonAction, () => void> = {
    ...exchange.actions,
    close() {},
    boss() { say('boss'); }, volunteers() { say('volunteers'); }, bossHam() { say('bossHam'); }, sets() { say('sets'); },
    map() { enter('chart'); },
    map1() { say('map1'); }, map3() { say('map3'); }, mine() { s.mine = s.niko = null; say('mine'); },
    carry() { enter('carry'); },
    skipWay() { bus.emit('travel:skip', {}); },
    /** Niko has the longer way: to the hunting stand always, to the lamp only while the player has hardly walked. */
    mount() { if (s.niko === 'hochstand' || s.mine === 'sonnwendhof') say('wait'); else actions.ready(); },
    waited() { pass(s.niko === 'hochstand' ? PASSED.far : PASSED.near); actions.ready(); },
    ready() { s.job = s.k = 0; enter('mount'); },
    lit() { if (s.modal || s.tx.busy || api.busy?.()) { after(1, 'lit'); return; } enter('cover'); say('fill'); }, // Niko speaks to the end first
    judge() { s.memory.nodes = quality(); say(quality()); },
    move() { say('move'); },
    toDesk() { s.memory.nodes = quality(); pass(PASSED.desk); enter('net'); go('desk'); },
    toYard() { pass(PASSED.yard); enter('thump'); go('yard'); },
    /** The picture is there again. */
    arrived() { const to = s.going; if (!to) return; s.going = null; s.timers = s.timers.filter((t) => t.action !== 'arrived'); objective(); radio(); say(to === 'desk' ? 'babble' : 'thump'); },
    net() { say('net'); },
    nextWord() { say(s.word.length < TELLERS.length ? 'word' : 'whoHelps'); },
    push() { say('push'); }, netDone() { bus.emit('sound:play', { name: 'winch', level: 0.5 }); say('netDone'); }, empty() { say('empty'); },
    careful() { s.memory.leak2 = false; say(leaked(s.memory) ? 'learned' : 'gscheit'); },
    leaked() { s.memory.leak2 = true; say(leaked(s.memory) ? 'leakAgain' : 'leakNew'); },
    west() { enter('hat'); say(s.memory.nodes === 'poor' ? 'holes' : 'resch'); },
    repeat() { toast(REPEAT); after(T.repeat, 'again'); }, again() { if (s.modal || s.tx.busy) after(1, 'again'); else say('resch'); },
    pass() { s.req.tablets.status = 'ready'; if (!s.tx.busy) s.mode = 'mesh'; objective(); radio(lastWords()); },
    fox() { say('fox'); }, hat() { say('hat'); },
    listens() { say('listens'); }, finger() { say('finger'); },
    /** The end of the afternoon. */
    pause() { enter('dusk'); bus.emit('afternoon:end', {}); },
    /** The key was pressed without a message. */
    hailed() {
      s.tx.busy = false;
      if (s.mode === 'pmr') { if ((api.signal?.() ?? 1) < 0.1) { radio('Nur Rauschen. Hier hört dich Jakob nicht. Geh ein paar Schritte.'); return; } if (away('jakob') < BESIDE) { radio(NEAR_JAKOB); return; } const id = `d2a-hail-${Math.min(1, s.hails++)}`; bus.emit('aside:say', { lines: [{ speaker: AIR.jakob, text: SAY[id].text, signal: true, now: true }] }); radio('Jakob antwortet.'); return; }
      const r = route(); exchange.quality = r.quality;
      radio(s.mode === 'cb' ? 'Nur Krachen. Jakob hört auf PMR.' : s.mode === 'mesh' ? r.ok ? 'Der Node hat dich gehört. Die Leitstelle schreibt: „Wir lesen mit.“' : 'Kein anderer Node in Reichweite. Niemand hat es gelesen.' : r.ok ? exchange.centre('Wir hören Sie gut, kommen.') : 'Nur Rauschen. Auf dieser Frequenz hört dich hier niemand.');
    },
  };

  // ---- input ------------------------------------------------------------
  function hail() {
    if (s.modal || s.tx.busy || !callable()) return;
    s.tx.busy = true; if (!s.used.includes(s.mode)) s.used.push(s.mode); drain(HANDHELD[s.mode].device, 0.5); after(T.transmit, 'hailed');
    radio(s.mode === 'pmr' ? '„Jakob von Funkbrücke 7, kommen.“' : s.mode === 'mesh' ? 'Du schreibst an alle: „Ist da wer?“' : exchange.calling());
  }
  /** Choices that are not written in the dialog. */
  function picked(dialog: string, id: string) {
    const place = id.startsWith('place:') ? id.slice(6) : ''; closeModal();
    if (dialog === 'volunteers') { say(id === 'ham' ? 'bossHam' : 'sets'); return; }
    if (dialog === 'net') { say('word'); return; }
    if (dialog === 'word') { const t = id.slice(5) as Teller; s.word.push(t); if (s.word.length < TELLERS.length) toast(WAIT); say(SPEAKS[t]); return; }
    if (id === 'keep') { actions.toDesk(); return; } if (id === 'move') { actions.move(); return; }
    if (isOwn(place)) s.mine = place; else if (isNikos(place)) s.niko = place;
    if (dialog === 'move') { s.moved = true; pass(PASSED.move); say('fill'); return; }
    say(dialog === 'mine' ? 'nikos' : 'sure');
  }
  function choose(id: string) {
    const m = s.modal; if (m?.kind !== 'dialog') return; const d = DIALOGS[m.id];
    if (d.pick) { if (picks(m.id).some((c) => c.id === id)) picked(m.id, id); return; }
    const c = d.choices!.find((e) => e.id === id); if (!c) return; closeModal(); actions[c.do]();
  }
  function interact(id: string) {
    if (s.modal || s.going) return;
    if (id === 'd2:jakob' && s.state === 'chart') { if (!s.told.includes('map')) s.told.push('map'); objective(); say('map0'); }
    if (id === 'd2a:node' && s.state === 'mount') held = s.job < JOBS.length;
  }
  function handle(e: Incoming) {
    if (!s.started) return; let cut: boolean | null;
    switch (e.type) {
      case 'dialog:choice': choose(e.id); break;
      case 'radio:mode': cut = exchange.tune(e.mode); if (cut === null) break; objective(); radio((cut ? 'Der Kontakt ist zu Ende. ' : '') + HANDHELD[e.mode].about); break;
      case 'radio:send': exchange.send(e.messageId); break;
      case 'radio:readback': exchange.answerReadback(!!e.ok); break;
      case 'radio:call': hail(); break;
      case 'player:interact': interact(e.id); break;
      case 'input:release': held = false; break;
      case 'scene:there': actions.arrived(); break;
    }
    pump(); table();
  }

  /** What happens because of where the player is. */
  function places() {
    if (s.state !== 'carry' || s.modal || s.queue.length || !s.mine || api.busy?.(true)) return;
    if (away(s.mine) < THERE) { if (s.mine === 'sonnwendhof') s.memory.petekSeen = true; say(s.mine); return; }
    if (!s.told.includes('path') && api.onward?.()) { s.told.push('path'); say('path'); }
  }
  function update(dt: number) {
    if (!s.started || !(dt > 0)) return; s.elapsed += dt; drain('pmr', dt * 0.02); if (HANDHELD[s.mode].device !== 'pmr') drain(HANDHELD[s.mode].device, dt * 0.02);
    const c = clock(); if (c !== lastClock) { lastClock = c; bus.emit('clock', { text: c }); } if (s.state === 'dusk') return;
    for (const t of s.timers) t.t -= dt; const due = s.timers.filter((t) => t.t <= 0); hands(dt);
    if (due.length) { s.timers = s.timers.filter((t) => t.t > 0); for (const t of due) actions[t.action](); pump(); table(); }
    if ((poll -= dt) > 0) return; poll = 0.4; exchange.refresh(); places(); table();
  }

  // ---- start and saves --------------------------------------------------
  function begin() { exchange.use(s, script); windows.use(s, script); lastClock = ''; held = false; saying = null; working(null); bus.emit('seek', null); }
  /** memory: what the sections before have left behind; nothing at all is fine too. */
  function start(memory?: Partial<Day2Memory> | null, handed?: Handed | null) {
    s = fresh(memoryOf({ ...memory, nodes: null, leak2: false, petekSeen: false })); Object.assign(s, takeOver(handed, AFTERNOON[winter() ? 'winter' : 'summer']!)); s.started = true; begin(); bus.emit('log:reset', {}); enter('crew'); radio('Bereit.'); say('kofler'); table(true);
  }
  const snapshot = (): SavedAfternoon => { const c: SavedAfternoon = { ...clone(s), begun: climate.start }; delete c.text; return c; };
  /** false: this is no save of this section, or it cannot be read; then it begins again. */
  function restore(data?: SavedAfternoon | null) {
    if (data?.v !== 1 || data.day !== 2 || data.part !== 'afternoon' || !AFTERNOON_STATES.includes(data.state!) || !data.req?.tablets || !data.tx || !data.memory) return false;
    const known = (m: AfternoonSave['modal']) => !!m && m.kind === 'dialog' && Object.hasOwn(DIALOGS, m.id);
    const d = clone(data); s = { ...fresh(), ...d, memory: memoryOf(d.memory), started: true } as AfternoonSave; sameClock(s, data.begun); delete (s as SavedAfternoon).begun; s.operator = s.memory.operator; s.mine = s.mine && isOwn(s.mine) ? s.mine : null; s.niko = s.niko && isNikos(s.niko) ? s.niko : null;
    if (!['crew', 'chart'].includes(s.state) && !(s.mine && s.niko)) return false;
    s.queue = s.queue.filter(known); if (!known(s.modal)) s.modal = s.queue.shift() ?? null; s.timers = s.timers.filter((t) => Object.hasOwn(actions, t.action)); s.due = s.state === 'mount' ? s.due.filter((n) => Object.hasOwn(SAY, n)) : [];
    begin(); if (!exchange.modes().includes(s.mode)) s.mode = 'pmr'; bus.emit('log:reset', {}); for (const e of s.log) { const w = exchange.written(e); if (w) bus.emit('log:add', w); }
    bus.emit('dialog:close', {}); exchange.replay(); objective(); radio(); windows.show(); table(true); if (s.due.length) bus.emit('aside:say', { lines: s.due.map(lineOf) }); if (s.going) go(s.going); return true;
  }

  const offs = HANDLED.map((type) => { const fn = (data: Events[Handled]) => handle({ ...data, type } as Incoming); bus.on(type, fn); return () => bus.off(type, fn); }); bus.on('aside', aside); offs.push(() => bus.off('aside', aside));
  const LEVEL: Record<AfternoonState, number> = { crew: 0.1, chart: 0.1, carry: 0.15, mount: 0.25, cover: 0.1, net: 0.3, hat: 0.12, thump: 0.55, dusk: 0.4 };
  return {
    get state() { return s.state; }, get operator(): OperatorId { return s.operator; }, get script() { return script; }, get cases() { return s.cases; }, get tension() { return s.modal ? Math.min(0.3, LEVEL[s.state]) : LEVEL[s.state]; },
    /** For the evening: what was known before, and what this section has added. */ get result(): Result { return { memory: clone(s.memory), handed: handOver(s) }; }, get log() { return clone(s.log); }, rows: (log: LogEntry[]) => exchange.rows(log),
    /** Where the player's node stands or will stand. */ get place() { return s.mine; },
    /** What the action key does at the node, null: nothing. */ get work() { return s.state === 'mount' && s.job < JOBS.length ? JOBS[s.job].label : null; },
    /** Jakob waits with the map. */ get waits() { return s.state === 'chart' && !s.modal; },
    start, handle, update, snapshot, restore, pass, nameFor: (who?: string | null) => DIALOGS[who!]?.speaker ?? NAMES.leitstelle, dispose() { offs.forEach((f) => f()); },
  };
}
