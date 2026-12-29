// The evening of day two: state machine without DOM and three.js, beside day2.ts. Texts live in day2-evening-content.ts, the list of the fourteen in day2-list.ts, the message to the dispatch centre goes through exchange.ts, windows are in windows.ts.
// It begins with what the sections before have left behind (day2-memory.ts). Nobody can lose, no clock runs down: the slope comes only when everybody has arrived, whenever that is.
import { climate } from '../core/climate.ts';
import { CALLS, phonetic } from '../radio/callsigns.ts';
import { HANDHELD } from '../radio/operators.ts';
import { NAMES } from './day1-content.ts';
import { DIALOGS, EVENING, GOALS, LATER, LIST, PAGE, RADIO, REQUESTS, SAY, SEEN, SEEWALDEN, STEP, TOLD, WHO } from './day2-evening-content.ts';
import { freshMemory, handOver, memoryOf, sameClock, takeOver, type Day2Memory, type Handed } from './day2-memory.ts';
import type { Result } from './day2-whole.ts';
import { COLUMNS, freshSheet, HOUSES, isColumn, isHouse, PEOPLE, sheetOf, sums, told as written, wrongAt, type Column, type House, type Sheet } from './day2-list.ts';
import { createExchange, type LogEntry, type RadioAction, type Shared } from './exchange.ts';
import type { Saying } from './saying.ts';
import { createWindows } from './windows.ts';
import type { Bus } from '../core/bus.ts';
import type { EveningState, EventName, Events, OperatorId, Point, SheetView, Stand } from '../core/events.ts';
import type { ModeId } from '../radio/propagation.ts';

/** What the story asks of the world. */
export type EveningApi = { bus: Bus; route(mode: ModeId, between: [from: string, to: string]): { ok?: boolean; weakest?: number | { quality?: number } | null } | null | undefined; playerPos(): Stand | null; /** The radio desk: there the others sit and stand. */ desk(): Point; busy?(): boolean; /** The player can say this himself, see src/speech. */ speaks?(id: string | null): boolean; /** What stands on the button that goes straight on to day three; without it there is none. */ onward?: string };
export type EveningAction = 'desk' | 'pass' | 'order' | 'boss' | 'kofler' | 'gerti' | 'sheet' | 'first' | 'again11' | 'm11' | 'plonerPetek' | 'plonerCake' | 'm5' | 'nine' | 'm9' | 'door' | 'in1' | 'whichHouse' | 'who' | 'fourteen' | 'home' | 'resch'
  | 'tea' | 'rumble' | 'last' | 'silence' | 'paul' | 'night' | 'kofler1' | 'gerti1' | 'gerti2' | 'page' | 'toni' | 'tomorrow' | 'menu' | RadioAction;
type Missing = keyof typeof WHO;
/** Who is to be called with the talk key. */
type Callee = 'seewalden' | 'rudi';

/** The evening as it is saved: plain JSON, ids and numbers, no sentences. */
export type EveningSave = Omit<Shared, 'timers'> & {
  v: 1; day: 2; part: 'evening'; state: EveningState; started: boolean; timers: { t: number; action: EveningAction }[]; memory: Day2Memory;
  /** Somebody at the desk wants to speak and waits until the player is there: name of a dialog. */ waits: string | null;
  sheet: Sheet; /** How often the list was handed in wrong for this message. */ misses: number; call: Callee | null;
  /** What was tried when one was missing. */ tried: Missing[]; ploner: 'petek' | 'cake' | null; /** When Paul's node was heard last. */ silent: string | null;
};
/** begun: where the clock of the day has started. */
export type SavedEvening = Partial<EveningSave> & { begun?: number };
export type Evening = ReturnType<typeof createEvening>;

export const EVENING_STATES: EveningState[] = ['storm', 'order', 'list', 'door', 'count', 'quiet', 'late', 'finish'];
const HANDLED = ['dialog:choice', 'sheet:put', 'radio:mode', 'radio:send', 'radio:readback', 'radio:call', 'speech:on', 'speech:heard', 'speech:state'] as const satisfies EventName[];
type Handled = (typeof HANDLED)[number];
type Incoming = { [K in Handled]: { type: K } & Events[K] }[Handled];

const CLOCK_SPEED = 6, FAILS_UNTIL_RELAY = 3, HINT = 25; // game seconds per real second; messages without an answer; seconds until Gerti points
const T = { transmit: 1.6, look: 5 }; // look: to read how the evening looks
const DESK = 6; // metres from the radio desk
/** Heard or read over a device, wherever the player is. All the others stand in the hall. */
const BY_RADIO = ['radio-call', 'mesh', 'dispatch'];
/** Windows in which the list lies on the desk and is only looked at. */
const LOOK = ['sheet', 'whichHouse', 'who', 'nine', 'notPloner'];
const MISSING: Missing[] = ['nine', 'ploner', 'rudi'], CASES = ['snow', 'mud'] as const;
const clone = <X>(v: X): X => JSON.parse(JSON.stringify(v));
const fill = (text: string, ...values: (string | number)[]) => values.reduce<string>((t, v, i) => t.replace(`{${i}}`, String(v)), text);
const season = () => (climate.season === 'winter' ? 'winter' : 'summer');

const freshId = () => (season() === 'winter' ? 'snow' : 'mud');
function fresh(memory: Day2Memory = freshMemory()): EveningSave {
  const id = freshId(), ham = memory.operator === 'ham';
  return {
    v: 1, day: 2, part: 'evening', state: 'storm', started: false, memory, operator: memory.operator, contacts: [], beds: false, elapsed: 0, mode: 'pmr', text: '', battery: 100, cells: {}, modal: null, queue: [], timers: [], cases: [id],
    req: { [id]: { status: 'new', values: Object.fromEntries(Object.entries(REQUESTS[id].answer).map(([k, v]) => [k, String(v)])), asked: [], slipped: false } }, tx: { id: null, phase: 'idle', busy: false, heard: null, hint: null },
    linked: true, relay: false, fails: 0, used: [], log: [], stats: { questions: 0, corrections: 0, missed: 0, returned: 0, noPath: 0 },
    waits: null, sheet: { ...freshSheet(), ...(ham ? { h3: 'way' } : {}) }, misses: 0, call: null, tried: [], ploner: null, silent: null,
  };
}
/** The last page: one line for each choice of the day. */
export function dayPage(m: Day2Memory, ploner: EveningSave['ploner']): string[] {
  return [
    PAGE.first[m.first], PAGE.rumour[m.rumour], PAGE.shop[m.kofler], PAGE.niko[m.niko], PAGE.light[m.light === 'horn' ? 'horn' : 'lantern'],
    ...(m.nodes ? [PAGE.nodes[m.nodes === 'good' ? 'good' : 'gaps']] : []), ...(m.leak2 ? [PAGE.leak2] : []), ...(ploner ? [PAGE.ploner[ploner]] : []), PAGE.all,
  ];
}

export function createEvening(api: EveningApi) {
  const { bus } = api, script = { REQUESTS, DIALOGS }; let s = fresh(), lastClock = '', poll = 0, idle = 0, hint: { house: House; more: boolean } | null = null, shown = '';

  // ---- helpers ----------------------------------------------------------
  const after = (t: number, action: EveningAction) => { if (!s.timers.some((e) => e.action === action)) s.timers.push({ t, action }); };
  const pass = (minutes: number) => { s.elapsed += (minutes * 60) / CLOCK_SPEED; };
  const minutes = () => climate.start + (s.elapsed * CLOCK_SPEED) / 60;
  /** Time goes by unseen, but never backwards. */
  const later = (scene: keyof typeof LATER['winter']) => pass(Math.max(0, LATER[season()][scene] - minutes()));
  const step = () => (s.modal?.kind === 'dialog' && Object.hasOwn(STEP, s.modal.id) ? STEP[s.modal.id] : null);
  /** Lines that depend on what has happened. */
  const TODAY: Record<string, () => string> = {
    sheet: () => TOLD[s.operator === 'ham' ? 'sheetHam' : 'sheetFree'], count: () => fill(TOLD.count, sums(s.sheet).here), last: () => fill(TOLD.last, s.silent ?? clock()),
    night: () => TOLD.night, petek: () => TOLD[s.memory.petekSeen ? 'petekSeen' : 'petekNew'], ...Object.fromEntries(['news', 'order', 'door', 'tea'].map((id) => [id, () => SEEN[id][season()]])),
  };
  const told = (names: string[]) => names.filter((n) => { const w = SAY[n]?.when; return !w || w === season(); }).map((n) => TODAY[n]?.() ?? SAY[n]?.text ?? n);

  // ---- radio and windows ------------------------------------------------
  const exchange = createExchange({
    bus, api, toast: (text) => bus.emit('toast', { text }), open: (m, front) => windows.open(m, front), say: (id) => say(id), words: { passes: (text) => `Vera gibt weiter: „${text}“`, readsBack: '', listens: RADIO.listens },
    intro: () => false, invites: () => words(), saying: () => (s.modal ? null : calls()), free: () => !s.modal && abroad(), helper: 'Jakob', slow: () => false, locked: () => false, occupied: () => null, order: () => '', callable: () => callable(), needed: () => !s.modal && (!!s.call || ready().length > 0),
    fits: () => s.mode === 'mesh', ears: () => [], sending() {},
    silence() { if (s.fails >= FAILS_UNTIL_RELAY) { s.relay = true; s.fails = 0; bus.emit('toast', { text: RADIO.vera }); } objective(); },
    delivered() { write('sent'); objective(); },
  });
  const { clock, route, ready, radio, lastWords, drain } = exchange;
  const windows = createWindows({ bus, exchange, passes: 'Vera gibt weiter', more: (id) => (id === 'tomorrow' && api.onward ? [{ id: 'onward', label: api.onward }] : []), picks: (id) => picks(id), told: (_, lines) => told(lines) });
  const { closeModal, pump } = windows; exchange.use(s, script);
  const far = () => { const p = api.playerPos(), d = api.desk(); return !!p && Math.hypot(p.x - d.x, p.z - d.z) > DESK; };
  /** Opens a window. Whoever stands in the hall waits until the player has come back to the desk. */
  function say(id: string) { if (!BY_RADIO.includes(DIALOGS[id].role ?? '') && far()) { s.waits = id; objective(); } else windows.say(id); }
  /** The dispatch centre writes. */
  const write = (id: string) => { s.mode = 'mesh'; radio(lastWords()); say(id); };
  /** The warning is written and goes out as a text only. */
  const unsent = () => s.cases.some((id) => s.req[id].status === 'ready');
  const callable = () => (!!s.call || unsent()) && s.tx.phase === 'idle' && !ready().length;
  const picks = (id: string) => (id === 'who' ? MISSING.filter((m) => !s.tried.includes(m)).map((m) => ({ id: m as string, label: WHO[m] })) : [{ id: 'done', label: LIST.done }]);

  /** Whoever is to be called also hears the player's own voice, on his own device. Seewalden in any words ('gerti' in speech.ts), nobody shall fail because of the alphabet; Rudi by his name. */
  const abroad = () => s.call === 'seewalden' && s.mode === 'vhf';
  function calls(): Saying | null {
    return s.call === 'rudi' && s.mode === 'cb' ? { id: 'd2e-call-rudi', parts: [{ id: 'who', label: RADIO.sheet, text: RADIO.callRudi, ask: RADIO.again }], lost: RADIO.again } : null;
  }

  // ---- the list ---------------------------------------------------------
  const count = (n: number) => (n === 1 ? LIST.person : fill(LIST.people, n));
  function view(): SheetView | null {
    const m = s.modal; if (m?.kind !== 'dialog') return null;
    if (m.id === 'page') return { kind: 'page', lines: dayPage(s.memory, s.ploner) };
    const open = !!step(); if (!open && !LOOK.includes(m.id)) return null; const n = sums(s.sheet);
    return {
      kind: 'list', open, title: LIST.title, all: LIST.all, note: hint ? fill(hint.more ? LIST.hint2 : LIST.hint, LIST.houses[hint.house].name, LIST.columns[right(hint.house)]) : open ? LIST.how : '',
      columns: COLUMNS.map((id) => ({ id, name: LIST.columns[id], sum: n[id] })),
      rows: HOUSES.map((id) => { const { name, who, note } = LIST.houses[id]; return { id, name, who, note, n: PEOPLE[id], at: s.sheet[id], pointed: hint?.house === id, labels: COLUMNS.map((c) => fill(LIST.cell, name, who, count(PEOPLE[id]), LIST.columns[c])) }; }),
    };
  }
  /** Where a house belongs now. */
  const right = (house: House): Column => { const at = step(); return at ? written(at)[house] : s.sheet[house]; };
  /** Tells the interface what lies on the desk, when it has changed. */
  function table(anew = false) { const v = view(), key = JSON.stringify(v); if (key === shown && !anew) return; shown = key; bus.emit('sheet', v); }
  function put(house: string, column: string) { if (!step() || !isHouse(house) || !isColumn(column)) return; s.sheet[house] = column; idle = 0; hint = null; }
  function done() {
    const at = step(); if (!at) return; const wrong = wrongAt(s.sheet, at); idle = 0;
    if (wrong) { hint = { house: wrong, more: ++s.misses > 1 }; return; }
    s.misses = 0; hint = null; closeModal(); NEXT[at]();
  }
  /** What comes after a message has been written down. */
  const NEXT: Record<NonNullable<ReturnType<typeof step>>, () => void> = {
    m3() { eleven(); }, m11() { say('ploner'); }, m5() { say('fox'); }, m9() { say('rudi'); }, in1() { say('in2'); }, in2() { enter('count'); say('thirteen'); },
  };
  const eleven = () => say(s.memory.nodes === 'medium' || s.memory.nodes === 'poor' ? 'hole11' : 'm11');

  // ---- output -----------------------------------------------------------
  const objective = () => bus.emit('objective', { text: s.call === 'seewalden' ? GOALS.fetch : s.call === 'rudi' ? GOALS.rudi : s.waits ? GOALS.desk : unsent() ? GOALS.pass : GOALS[s.state], ...(s.waits ? { target: { ...api.desk(), label: GOALS.table } } : {}) });
  function enter(state: EveningState) { s.state = state; objective(); radio(); }
  const words = () => (s.call === 'seewalden' ? abroad() && api.speaks?.('gerti') ? `${RADIO.fetch} ${fill(RADIO.spell, phonetic(CALLS.seewalden))}` : RADIO.fetch : s.call === 'rudi' ? RADIO.rudi : unsent() ? RADIO.asText : lastWords());

  // ---- what choices and timers set off ----------------------------------
  const opens = (id: string) => () => { say(id); };
  const actions: Record<EveningAction, () => void> = {
    ...exchange.actions,
    desk() { if (s.tx.busy) { after(1, 'desk'); return; } if (s.operator !== 'ham') { write('news'); return; } s.call = 'seewalden'; objective(); radio(words()); },
    pass() { for (const id of s.cases) if (s.req[id].status === 'new') s.req[id].status = 'ready'; s.mode = 'mesh'; objective(); radio(lastWords()); },
    order() { enter('order'); write('order'); },
    boss: opens('boss'), kofler: opens('kofler'), gerti: opens('gerti'), sheet: opens('sheet'),
    /** Whoever has fetched the warning himself finds the first house already on its way. */
    first() { enter('list'); if (s.operator === 'ham') eleven(); else say('m3'); },
    again11() { say(s.memory.nodes === 'poor' ? 'weak' : 'm11'); }, m11: opens('m11'),
    plonerPetek() { s.ploner = 'petek'; say('plonerPetek'); }, plonerCake() { s.ploner = 'cake'; say('plonerCake'); }, m5: opens('m5'), nine() { say(s.memory.nodes === 'poor' ? 'hole9' : 'm9'); }, m9: opens('m9'),
    door() { later('door'); enter('door'); say('door'); }, in1: opens('in1'),
    whichHouse: opens('whichHouse'), who: opens('who'), fourteen: opens('fourteen'), home: opens('home'),
    resch() { s.sheet = { h3: 'here', h5: 'here', h9: 'here', h11: 'here' }; say('resch'); },
    tea() { later('quiet'); enter('quiet'); say('tea'); }, rumble: opens('rumble'), last() { s.silent = clock(); say('last'); }, silence: opens('silence'), paul: opens('paul'),
    night() { later('late'); enter('late'); say('night'); }, kofler1: opens('kofler1'), gerti1: opens('gerti1'), gerti2: opens('gerti2'),
    page() { enter('finish'); say('page'); }, toni: opens('toni'), tomorrow: opens('tomorrow'),
    menu() { bus.emit('evening:end', {}); },
    /** The key was pressed without a message: on the right device somebody answers. */
    hailed() {
      s.tx.busy = false; const who = s.call;
      if (who === 'seewalden' && s.mode === 'vhf') { contact('seewalden', SEEWALDEN, 'warn'); s.call = null; radio(lastWords()); say('warn'); objective(); return; }
      if (who === 'rudi' && s.mode === 'cb') { contact('rudi', DIALOGS.rudi.speaker, 'rudi'); s.call = null; radio(lastWords()); say('rudiHere'); objective(); return; }
      radio(`${s.mode === 'mesh' ? RADIO.heard : RADIO.notHere} ${words()}`);
    },
  };
  const contact = (place: string, name: string, who: string) => bus.emit('radio:contact', { time: clock(), place, name, who, mode: s.mode });

  // ---- input ------------------------------------------------------------
  function hail() {
    if (s.modal || s.tx.busy || !callable()) return;
    s.tx.busy = true; if (!s.used.includes(s.mode)) s.used.push(s.mode); drain(HANDHELD[s.mode].device, 0.5); after(T.transmit, 'hailed');
    radio(s.call === 'seewalden' && s.mode === 'vhf' ? RADIO.callSeewalden : s.call === 'rudi' && s.mode === 'cb' ? RADIO.callRudi : s.mode === 'mesh' ? RADIO.write : RADIO.callOther);
  }
  /** One is missing: whichever house is named, nobody goes up in vain. */
  function missing(id: Missing) {
    s.tried.push(id); closeModal(); if (id === 'nine') { say('nine'); return; } if (id === 'ploner') { say('notPloner'); return; }
    s.call = 'rudi'; objective(); radio(RADIO.rudi);
  }
  function choose(id: string) {
    const m = s.modal; if (m?.kind !== 'dialog') return; const d = DIALOGS[m.id];
    if (d.pick) { if (!picks(m.id).some((c) => c.id === id)) return; if (m.id === 'who') missing(id as Missing); else done(); return; }
    if (id === 'onward' && m.id === 'tomorrow' && api.onward) { closeModal(); bus.emit('evening:end', { onward: true }); return; }
    const c = d.choices!.find((e) => e.id === id); if (!c) return; closeModal(); actions[c.do]();
  }
  function handle(e: Incoming) {
    if (!s.started) return; let cut: boolean | null;
    switch (e.type) {
      case 'dialog:choice': choose(e.id); break;
      case 'sheet:put': put(e.house, e.column); break;
      case 'radio:mode': cut = exchange.tune(e.mode); if (cut === null) break; objective(); radio(s.call ? words() : HANDHELD[e.mode].about); break;
      case 'radio:send': exchange.send(e.messageId); break;
      case 'radio:readback': exchange.answerReadback(!!e.ok); break;
      case 'radio:call': hail(); break;
      case 'speech:on': exchange.speaking(!!e.on); break;
      case 'speech:heard': exchange.spoken(e.heard, e.short, e.said); break;
      case 'speech:state': if (e.state !== 'loading' && s.tx.phase === 'idle' && !s.tx.busy) radio(s.call ? words() : undefined); break;
    }
    pump(); table();
  }
  function update(dt: number) {
    if (!s.started || !(dt > 0)) return; if (s.state !== 'finish') s.elapsed += dt; drain('pmr', dt * 0.02); if (HANDHELD[s.mode].device !== 'pmr') drain(HANDHELD[s.mode].device, dt * 0.02);
    const c = clock(); if (c !== lastClock) { lastClock = c; bus.emit('clock', { text: c }); }
    for (const t of s.timers) t.t -= dt; const due = s.timers.filter((t) => t.t <= 0);
    if (due.length) { s.timers = s.timers.filter((t) => t.t > 0); for (const t of due) actions[t.action](); pump(); table(); }
    const at = step(); if (at && (idle += dt) > HINT) { idle = 0; const house = wrongAt(s.sheet, at); if (house && !hint) { hint = { house, more: false }; table(); } } // whoever has everything right only has to say so
    if ((poll -= dt) > 0) return; poll = 0.4; exchange.refresh();
    if (s.waits && !s.modal && !s.tx.busy && !far() && !api.busy?.()) { const id = s.waits; s.waits = null; objective(); windows.say(id); table(); }
  }

  // ---- start and saves --------------------------------------------------
  function begin() { exchange.use(s, script); windows.use(s, script); lastClock = ''; idle = 0; hint = null; bus.emit('work', null); bus.emit('seek', null); }
  /** How the evening looks, while the player finds his place. */
  const looks = () => bus.emit('aside:say', { lines: [{ text: SEEN.cut[season()], quiet: true, keep: true }] });
  /** memory, handed: what the sections before have left behind; nothing at all is fine too. */
  function start(memory?: Partial<Day2Memory> | null, handed?: Handed | null) { s = fresh(memoryOf(memory)); Object.assign(s, takeOver(handed, EVENING[season()][s.operator === 'ham' ? 'ham' : 'free'])); s.started = true; begin(); bus.emit('log:reset', {}); enter('storm'); radio(lastWords()); looks(); after(T.look, 'desk'); table(true); }
  const snapshot = (): SavedEvening => { const c: SavedEvening = { ...clone(s), begun: climate.start }; delete c.text; return c; };
  /** false: this is no save of this section, or it cannot be read; then it begins again. */
  function restore(data?: SavedEvening | null) {
    if (data?.v !== 1 || data.day !== 2 || data.part !== 'evening' || !EVENING_STATES.includes(data.state!) || !data.tx || !data.memory || !data.req) return false;
    const id = CASES.find((k) => data.req![k]); if (!id) return false;
    const known = (m: EveningSave['modal']) => !!m && m.kind === 'dialog' && Object.hasOwn(DIALOGS, m.id), d = clone(data);
    s = { ...fresh(), ...d, memory: memoryOf(d.memory), sheet: sheetOf(d.sheet), cases: [id], started: true } as EveningSave; sameClock(s, data.begun); delete (s as SavedEvening).begun; s.operator = s.memory.operator; s.call = s.call === 'seewalden' || s.call === 'rudi' ? s.call : null; s.tried = MISSING.filter((m) => s.tried.includes(m));
    if (s.req[id].status !== 'done' && id !== freshId()) { const now = fresh(s.memory), was = s.req[id]; s.cases = now.cases; s.req = { [now.cases[0]]: { ...now.req[now.cases[0]], status: was.status } }; if (s.tx.id) { s.tx = now.tx; s.timers = s.timers.filter((t) => t.action === 'desk'); } } // begun in winter, continued in summer
    s.waits = s.waits && Object.hasOwn(DIALOGS, s.waits) ? s.waits : null; s.queue = s.queue.filter(known); if (!known(s.modal)) s.modal = s.queue.shift() ?? null; s.timers = s.timers.filter((t) => Object.hasOwn(actions, t.action));
    begin(); if (!exchange.modes().includes(s.mode)) s.mode = 'pmr'; bus.emit('log:reset', {}); for (const e of s.log) { const w = exchange.written(e); if (w) bus.emit('log:add', w); }
    bus.emit('dialog:close', {}); exchange.replay(); objective(); radio(s.tx.busy ? lastWords() : words()); windows.show(); table(true); if (s.timers.some((t) => t.action === 'desk')) looks(); return true;
  }

  const offs = HANDLED.map((type) => { const fn = (data: Events[Handled]) => handle({ ...data, type } as Incoming); bus.on(type, fn); return () => bus.off(type, fn); });
  const LEVEL: Record<EveningState, number> = { storm: 0.25, order: 0.2, list: 0.3, door: 0.25, count: 0.5, quiet: 0.3, late: 0.05, finish: 0 };
  return {
    get state() { return s.state; }, get operator(): OperatorId { return s.operator; }, get script() { return script; }, get cases() { return s.cases; }, get tension() { return s.modal ? Math.min(0.3, LEVEL[s.state]) : LEVEL[s.state]; }, get result(): Result { return { memory: { ...clone(s.memory), ploner: s.ploner ?? s.memory.ploner }, handed: handOver(s) }; }, get log() { return clone(s.log); }, rows: (log: LogEntry[]) => exchange.rows(log),
    start, handle, update, snapshot, restore, pass, nameFor: (who?: string | null) => DIALOGS[who!]?.speaker ?? NAMES.leitstelle, dispose() { offs.forEach((f) => f()); },
  };
}
