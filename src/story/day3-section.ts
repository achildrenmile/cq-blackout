// What the four sections of day three have in common, without DOM and three.js: clock, batteries, windows, radio, work with the hands, save and reload. A section brings its texts and says in story() what happens; the rules learned on day two are kept here, once:
// - Who speaks in person (`person`) waits until the player stands in front of him, on the same side of the wall. Until then the goal says where to go.
// - Windows wait for each other and for whoever is speaking (`say`). The answer to a choice comes at once.
// - The talk key always gets an answer, in every state and on every device.
// - The clock in a save counts from the morning of its season (`begun`), and the season itself is never saved: it comes from the settings.
// How a section is built: docs/day3/technical-plan.md.
import { bySeason, climate, type BySeason } from '../core/climate.ts';
import { nightReason } from './night-reason.ts';
import { HANDHELD } from '../radio/operators.ts';
import { NAMES } from './day1-content.ts';
import { RADIO as DESK } from './day2-evening-content.ts';
import { RADIO } from './day2-midday-content.ts';
import { handOver, sameClock, takeOver, type Handed } from './day2-memory.ts';
import { memory3Of, type Day3Memory, type Part3 } from './day3-memory.ts';
import { createExchange, type Exchange, type LogEntry, type RadioAction, type Shared } from './exchange.ts';
import type { Saying } from './saying.ts';
import { createWindows } from './windows.ts';
import type { Bus } from '../core/bus.ts';
import type { AsideLine, EventName, Events, OperatorId, Point, Stand, StoryState } from '../core/events.ts';
import type { ModeId } from '../radio/propagation.ts';
import type { Line, When } from './day2-content.ts';
import type { StateOf } from './day3-states.ts';
import type { Result } from './day2-whole.ts';
import type { PlainCase, Talk } from './types.ts';

/** A line of day three. slope, road: what the night has left, see night-reason.ts. */
export type Line3 = Omit<Line, 'when'> & { when?: When | 'slope' | 'road' };
/** Words that differ only by what hangs on the plugs: heaters, or in summer the air conditioning. Clocks and lights go by the season itself. */
export type ByHeating<T> = Record<'winter' | 'summer', T>;
export const heating = () => (climate.season === 'summer' ? 'summer' : 'winter');
/** What a section asks of the world. day3-stage.ts answers for all four. */
export type SectionApi<Spot extends string> = {
  bus: Bus; route(mode: ModeId, between: [from: string, to: string]): { ok?: boolean; weakest?: number | { quality?: number } | null } | null | undefined;
  playerPos(): Stand | null; /** The player is in the house. */ inside(): boolean; spot(id: Spot): Point;
  /** Where the arrow points instead, as long as a wall is in between. */ door?(id: Spot): (Point & { label: string }) | null;
  /** A window, a black picture, or somebody speaks. */ busy?(): boolean; /** Only the first two, or the map: nobody can see what happens now. */ covered?(): boolean; /** Everybody stands where he belongs. */ ready?(): boolean; /** How well Jakob is heard on PMR, 0..1. */ signal?(): number; /** The player may say it himself, with 'gerti' in any words (speech/speech.ts). */ speaks?(id: string | null): boolean; /** No clouds and no fog at this moment. Left out: what was chosen in the menu. */ clearSky?(): boolean;
};
/** A place of the section. name: on the pin, go: the goal while somebody waits there. */
export type Place = { indoors: boolean; name: string; go: string };
/** Something that is done by holding the action key. at: only there; whoever walks away lets go. */
export type Job<Spot extends string> = { text: string; at: Spot; seconds: number; done(): void };
/** The next step is on the radio. hint: what the panel says; says: what the player says when he presses the key. */
export type Key = { hint: string; says: string; /** Section 4: somebody has called and waits, whoever it is; the key says so and names nobody. */ answer?: boolean; /** It is a call for Jakob, and the key says so. */ jakob?: true; /** He may say it himself, in any words: set it only on the device this call is for. */ free?: true; /** Whatever he does is an answer, also a short tap: no key button beside the call, and no notice when the microphone fails. */ still?: true; /** Who hears him while he speaks, default: Jakob. A whole sentence: 'Sie hört dir zu …'. */ listens?: string; /** On PMR he may say it himself, and this has to be in it. */ say?: Saying };

/** The section as it is saved: plain JSON, ids and numbers, no sentences. own: what only this section needs. */
export type SectionState<P extends Part3, St extends string, Act extends string, Dlg extends string, Own extends object> = Omit<Shared, 'timers'> & {
  v: 1; day: 3; part: P; state: St; started: boolean; over: boolean; memory: Day3Memory; timers: { t: number; action: Act | RadioAction }[];
  /** Windows that wait for their moment. */ waits: Dlg[]; /** Said in passing: once each, and what was not read to its end. */ told: string[]; due: string[]; /** How far the work in the hands is, 0..1. */ k: number; own: Own;
};
/** What story() works with. s is the state of now, also after a reload: never keep a part of it. */
export type Kit<P extends Part3, St extends string, Act extends string, Spot extends string, Dlg extends string, Own extends object> = {
  readonly s: SectionState<P, St, Act, Dlg, Own>; api: SectionApi<Spot>; exchange: Exchange;
  /** Opens a window as soon as it fits. */ say(id: Dlg): void; enter(state: St): void; after(seconds: number, action: Act): void; /** Minutes that go by unseen. */ pass(minutes: number): void;
  /** Said or seen in passing, once; name of `asides`. */ aside(name: string): void; toast(text: string): void; radio(text?: string): void; near(spot: Spot, metres?: number): boolean;
  /** Another event of the game, only while this section is played. */ on<K extends EventName>(type: K, does: (data: Events[K]) => void): void;
  /** The section is over. Its answers have to stand in s.memory before. */ end(): void;
};
export type Story<St extends string, Act extends string, Spot extends string> = {
  /** The first moment. The picture is still dark: begin with enter() and say(), the window comes by itself. */ begin(): void;
  /** What choices and timers set off. */ actions: Record<Act, () => void>;
  goals: Record<St, () => { text: string; at?: Spot }>;
  /** null: nothing to do on the radio, somebody answers all the same. */ key?(): Key | null;
  /** The key was let go. true: this was the call the story waits for, on the right device. */ hailed?(mode: ModeId): boolean;
  /** Where the player is, 0.4 s apart, only when nothing else goes on. */ places?(): void;
  /** Where somebody waits to say something without a window, or where the way goes on by itself: the goal and the pin lead there. */ awaits?(): Spot | null;
  job?(): Job<Spot> | null;
  /** The message to the dispatch centre has arrived. */ delivered?(id: string): void;
  /** Choices of a window with `pick`, and what they do. */ picks?(id: string): { id: string; label: string }[]; picked?(dialog: string, id: string): void;
  /** Lines that depend on what has happened, by the name in the dialog. */ told?: Record<string, () => string>;
};
export type SectionPlan<P extends Part3, St extends StateOf<P> & StoryState, Act extends string, Spot extends string, Dlg extends string, Own extends object> = {
  part: P; states: readonly St[]; /** The clock at the earliest, in minutes. */ begins: BySeason<number>; tension: Record<St, number>;
  dialogs: Record<Dlg, Talk<Act>>; /** Every spoken line under the name of its recording. */ say: Record<string, Line3>; asides?: Record<string, () => AsideLine>;
  requests?: Record<string, PlainCase>; /** Which of them belong to this game. */ cases?(memory: Day3Memory): string[];
  places: Record<Spot, Place>; /** Whoever speaks in this window stands there. Radio, texts and notices are left out. */ person: Partial<Record<Dlg, Spot>>;
  own(memory: Day3Memory): Own; /** false: this part of a save cannot be used, the section begins again. */ fits?(own: Own, state: St): boolean;
  story(kit: Kit<P, St, Act, Spot, Dlg, Own>): Story<St, Act, Spot>;
};

const CLOCK_SPEED = 6, NEAR = 4.5, REACH = 3.4, POLL = 0.4, FAILS_UNTIL_RELAY = 3; // game seconds per real second; metres to somebody, to what is held; seconds; messages without an answer
const clone = <X>(v: X): X => JSON.parse(JSON.stringify(v));

export function createSection<P extends Part3, St extends StateOf<P> & StoryState, Act extends string, Spot extends string, Dlg extends string, Own extends object>(plan: SectionPlan<P, St, Act, Spot, Dlg, Own>, api: SectionApi<Spot>) {
  type State = SectionState<P, St, Act, Dlg, Own>; type Saved = Partial<State> & { begun?: number };
  const { bus } = api, requests = plan.requests ?? {}, dialogs: Record<string, Talk<Act>> = plan.dialogs, script = { REQUESTS: requests, DIALOGS: dialogs };
  function fresh(memory: Day3Memory = memory3Of()): State {
    const cases = plan.cases?.(memory) ?? [];
    return {
      v: 1, day: 3, part: plan.part, state: plan.states[0], started: false, over: false, memory, operator: memory.operator, contacts: [], beds: false, elapsed: 0, mode: 'pmr', text: '', battery: 100, cells: {}, modal: null, queue: [], timers: [], cases,
      req: Object.fromEntries(cases.map((id) => [id, { status: 'new' as const, values: Object.fromEntries(Object.entries(requests[id].answer).map(([k, v]) => [k, String(v)])), asked: [], slipped: false }])), tx: { id: null, phase: 'idle', busy: false, heard: null, hint: null },
      linked: true, relay: false, fails: 0, used: [], log: [], stats: { questions: 0, corrections: 0, missed: 0, returned: 0, noPath: 0 }, waits: [], told: [], due: [], k: 0, own: plan.own(memory),
    };
  }
  const offs: (() => void)[] = []; // before story(), which may listen too
  let s = fresh(), lastClock = '', goal = '', poll = 0, held = false, reading: string | null = null;

  // ---- places -----------------------------------------------------------
  const near = (id: Spot, metres = NEAR) => { const p = api.playerPos(), q = api.spot(id); return !!p && Math.hypot(p.x - q.x, p.z - q.z) < metres && api.inside() === plan.places[id].indoors; }; // not through a wall
  const personAt = (id: Dlg): Spot | undefined => plan.person[id];

  // ---- radio and windows ------------------------------------------------
  const exchange = createExchange({
    bus, api, toast: (text) => bus.emit('toast', { text }), open: (m, front) => windows.open(m, front), say: (id) => windows.say(id), words: { passes: (text) => `Vera gibt weiter: „${text}“`, readsBack: 'Vera sagt dir, was die Leitstelle verstanden hat. Stimmt alles?', listens: 'Jakob hört dir zu …' },
    intro: () => s.mode === 'pmr' && !!story.key?.()?.free && !!api.speaks?.('gerti'), free: () => !s.modal && !!story.key?.()?.free, still: () => !!story.key?.()?.still, listens: () => story.key?.()?.listens, invites: () => story.key?.()?.hint ?? '', saying: () => (s.mode === 'pmr' && !s.modal ? story.key?.()?.say ?? null : null), helper: 'Jakob', answers: () => !s.modal && !!story.key?.()?.answer, steps: () => { const k = s.modal ? null : story.key?.(); return !!k && !k.answer && !k.jakob; }, slow: () => false, locked: () => false, occupied: () => null, order: () => 'Eins nach dem andern', callable: () => callable(), needed: () => !s.modal && (!!story.key?.() || ready().length > 0),
    ears: () => (s.mode === 'pmr' ? [{ name: 'Jakob', quality: api.signal?.() ?? 1 }] : []), sending() {},
    silence() { if (s.fails >= FAILS_UNTIL_RELAY) { s.relay = true; s.fails = 0; bus.emit('toast', { text: DESK.vera }); } objective(); }, delivered(id) { story.delivered?.(id); objective(); },
  });
  const { clock, ready, drain } = exchange, callable = () => !s.over && s.tx.phase === 'idle' && !ready().length;
  const windows = createWindows({ bus, exchange, passes: 'Vera gibt weiter', more: () => [], picks: (id) => story.picks?.(id) ?? [], told: (_, lines) => lines.filter(fitsNow).map((n) => story.told?.[n]?.() ?? plan.say[n]?.text ?? n) });
  /** Lines for heaters or air conditioning, for a slope that came down in the night or a road that was blocked, with or without the exam, or for whoever has played day two. */
  function fitsNow(name: string) { const w = plan.say[name]?.when; return !w || w === heating() || w === (['avalanche', 'mud'].includes(nightReason()) ? 'slope' : 'road') || w === s.operator || w === (s.memory.played.two ? 'played' : 'new'); }
  /** What the panel says when nothing else is going on. */
  const words = () => (s.tx.phase === 'idle' && !ready().length ? story.key?.()?.hint : undefined) ?? exchange.lastWords(), radio = (text?: string) => exchange.radio(text);
  function say(id: Dlg) { if (s.over || s.waits.includes(id) || (s.modal?.kind === 'dialog' && s.modal.id === id)) return; s.waits.push(id); }
  /** The next window, if it fits now. asked: the player has just answered, so it follows at once. */
  function next(asked = false) {
    windows.pump(); const id = s.waits[0]; if (!id || s.modal || s.queue.length || s.tx.busy) return; const at = personAt(id);
    if (at ? !near(at) || !(api.ready?.() ?? true) : false) return; if (!asked && api.busy?.()) return; s.waits.shift(); windows.say(id);
  }

  // ---- said in passing --------------------------------------------------
  const lineOf = (name: string): AsideLine | undefined => plan.asides?.[name]?.();
  function aside(name: string) { const l = lineOf(name); if (!l || s.told.includes(name)) return; s.told.push(name); s.due.push(name); bus.emit('aside:say', { lines: [l] }); }
  /** Whoever closes the game before it was over hears it again. A window or the map only hides it. */
  function passing({ text }: { text?: string | null }) { if (reading && !s.modal && !api.covered?.()) s.due = s.due.filter((n) => n !== reading); reading = (text && s.due.find((n) => lineOf(n)?.text === text)) || null; }

  // ---- output -----------------------------------------------------------
  const pin = (id: Spot) => ({ target: api.door?.(id) ?? { ...api.spot(id), label: plan.places[id].name } });
  function objective(anew = false) {
    const to = (s.waits[0] && personAt(s.waits[0])) || story.awaits?.(), { text, at } = story.goals[s.state](), now: Events['objective'] = to && !near(to) ? { text: plan.places[to].go, ...pin(to) } : { text, ...(at ? pin(at) : {}) };
    const key = JSON.stringify(now); if (key === goal && !anew) return; goal = key; bus.emit('objective', now);
  }
  function enter(state: St) { s.state = state; s.k = 0; held = false; bus.emit('work', null); objective(true); radio(words()); }
  function end() { if (s.over) return; s.over = true; s.waits = []; s.timers = []; bus.emit('work', null); bus.emit('day3:end', { part: plan.part }); }
  const after = (t: number, action: Act | RadioAction) => { if (!s.timers.some((e) => e.action === action)) s.timers.push({ t, action }); };
  const pass = (minutes: number) => { s.elapsed += (minutes * 60) / CLOCK_SPEED; };
  const on: Kit<P, St, Act, Spot, Dlg, Own>['on'] = (type, does) => listen(type, (data) => { does(data); });

  const story: Story<St, Act, Spot> = plan.story({ get s() { return s; }, api, exchange, say, enter, after, pass, aside, toast: (text) => bus.emit('toast', { text }), radio, near, on, end });

  // ---- the talk key -----------------------------------------------------
  const press = () => { if (!s.modal && !s.tx.busy && callable()) exchange.transmit('hailed', story.key?.()?.says ?? (s.mode === 'pmr' ? '„Jakob von Funkbrücke 7, kommen.“' : s.mode === 'mesh' ? DESK.write : exchange.calling())); };
  function hailed() {
    s.tx.busy = false; if (story.hailed?.(s.mode)) { radio(words()); return; }
    const hint = story.key?.()?.hint, answer = s.mode === 'pmr' ? ((api.signal?.() ?? 1) < 0.1 ? RADIO.far : RADIO.alive) : s.mode === 'mesh' && exchange.route().ok ? DESK.heard : RADIO.nobody; radio(hint ? `${answer} ${hint}` : answer);
  }
  const radioActions: Record<RadioAction, () => void> = { ...exchange.actions, hailed }, isRadio = (a: string): a is RadioAction => Object.hasOwn(radioActions, a);
  const does = (a: Act | RadioAction) => { if (isRadio(a)) radioActions[a](); else story.actions[a](); };

  // ---- input ------------------------------------------------------------
  function choose(id: string) {
    const m = s.modal; if (m?.kind !== 'dialog') return; const d = dialogs[m.id];
    if (d.pick) { if (!story.picks?.(m.id).some((c) => c.id === id)) return; windows.closeModal(); story.picked?.(m.id, id); }
    else { const c = d.choices?.find((e) => e.id === id); if (!c) return; windows.closeModal(); does(c.do); } radio();
  }
  function listen<K extends EventName>(type: K, fn: (data: Events[K]) => void, asked = false) { const heard = (data: Events[K]) => { if (!s.started || s.over) return; fn(data); next(asked); objective(); }; bus.on(type, heard); offs.push(() => bus.off(type, heard)); }
  listen('dialog:choice', (e) => choose(e.id), true);
  listen('radio:mode', (e) => { if (exchange.tune(e.mode) !== null) radio([HANDHELD[e.mode].about, story.key?.()?.hint].filter(Boolean).join(' ')); });
  listen('radio:send', (e) => exchange.send(e.messageId)); listen('radio:readback', (e) => exchange.answerReadback(!!e.ok)); listen('radio:call', press);
  listen('speech:on', (e) => exchange.speaking(!!e.on)); listen('speech:heard', (e) => exchange.spoken(e.heard, e.short, e.said)); listen('speech:state', (e) => { if (e.state !== 'loading' && s.tx.phase === 'idle' && !s.tx.busy) radio(words()); });
  listen('player:interact', (e) => { const j = story.job?.(); if (e.id === WORK_ID && j && !s.modal && near(j.at, REACH)) held = true; }); listen('input:release', () => { held = false; });
  { const fn = (e: Events['aside']) => passing(e); bus.on('aside', fn); offs.push(() => bus.off('aside', fn)); }

  function hands(dt: number) {
    const j = !s.modal && !s.tx.busy && story.job?.(); if (!j || !(held || s.k)) return; if (held && !near(j.at, REACH)) held = false;
    if (held) s.k = Math.min(1, s.k + dt / j.seconds); if (s.k < 1) { bus.emit('work', { text: j.text, k: s.k, held, urgent: false }); return; }
    s.k = 0; held = false; bus.emit('work', null); j.done();
  }
  function update(dt: number) {
    if (!s.started || s.over || !(dt > 0)) return; s.elapsed += dt; drain('pmr', dt * 0.02); if (HANDHELD[s.mode].device !== 'pmr') drain(HANDHELD[s.mode].device, dt * 0.02);
    const c = clock(); if (c !== lastClock) { lastClock = c; bus.emit('clock', { text: c }); }
    hands(dt); for (const t of s.timers) t.t -= dt; const due = s.timers.filter((t) => t.t <= 0); if (due.length) { s.timers = s.timers.filter((t) => t.t > 0); for (const t of due) if (!s.over) does(t.action); }
    if ((poll -= dt) > 0 || s.over) return; poll = POLL; exchange.refresh(); if (!s.modal && !s.waits.length && !s.tx.busy && !api.busy?.()) story.places?.(); if (!s.over) { next(); objective(); }
  }

  // ---- start and saves --------------------------------------------------
  function begin() { exchange.use(s, script); windows.use(s, script); lastClock = goal = ''; poll = POLL; held = false; reading = null; bus.emit('work', null); bus.emit('seek', null); }
  exchange.use(s, script); windows.use(s, script);
  function start(memory?: Day3Memory | null, handed?: Handed | null) { s = fresh(memory3Of(memory)); Object.assign(s, takeOver(handed, bySeason(plan.begins))); s.started = true; begin(); story.begin(); objective(true); radio(words()); }
  const snapshot = (): Saved => { const c: Saved = { ...clone(s), begun: climate.start }; delete c.text; return c; };
  /** false: this is no save of this section, or it cannot be read; then it begins again. */
  function restore(data?: Saved | null) {
    if (data?.v !== 1 || data.day !== 3 || data.part !== plan.part || !plan.states.includes(data.state as St) || !data.tx || !data.memory || !data.req || typeof data.elapsed !== 'number' || !Array.isArray(data.timers) || !Array.isArray(data.cases) || !data.cases.every((id) => Object.hasOwn(requests, id) && data.req![id])) return false;
    const memory = memory3Of(data.memory), base = fresh(memory), d = clone(data), known = (m: State['modal']) => !!m && m.kind === 'dialog' && Object.hasOwn(dialogs, m.id), own = { ...base.own, ...d.own }; if (plan.fits && !plan.fits(own, d.state as St)) return false;
    s = { ...base, ...d, memory, own, operator: memory.operator, started: true } as State; sameClock(s, data.begun); delete (s as Saved).begun;
    s.queue = s.queue.filter(known); if (!known(s.modal)) s.modal = s.queue.shift() ?? null; s.waits = s.waits.filter((id) => Object.hasOwn(dialogs, id)); s.timers = s.timers.filter((t) => isRadio(t.action) || Object.hasOwn(story.actions, t.action)); s.due = s.due.filter(lineOf);
    begin(); if (!exchange.modes().includes(s.mode)) s.mode = 'pmr'; bus.emit('dialog:close', {}); for (const row of exchange.rows(s.log)) bus.emit('log:add', row);
    exchange.replay(); objective(true); radio(s.tx.busy ? exchange.lastWords() : words()); windows.show(); if (s.due.length) bus.emit('aside:say', { lines: s.due.map((n) => lineOf(n)!) }); return true;
  }
  return {
    get state(): St { return s.state; }, /** Played to its end. */ get over() { return s.over; }, get operator(): OperatorId { return s.operator; }, get script() { return script; }, get cases() { return s.cases; }, get tension() { return s.modal ? Math.min(0.3, plan.tension[s.state]) : plan.tension[s.state]; },
    /** For the next section. */ get result(): Result<Day3Memory> { return { memory: clone(s.memory), handed: handOver(s) }; }, get log() { return clone(s.log); }, rows: (log: LogEntry[]) => exchange.rows(log),
    /** What the action key does, and where. */ get job() { return (!s.over && !s.modal && story.job?.()) || null; }, /** For the tests. */ places: plan.places as Record<string, Place>, person: plan.person as Partial<Record<string, string>>, /** Where the next window waits for the player. */ get waitsAt(): Spot | null { return (s.waits[0] && personAt(s.waits[0])) || null; }, /** Where a line without a window waits for him. */ get awaits(): Spot | null { return story.awaits?.() ?? null; }, /** The next step is on the radio. */ get key() { return story.key?.() ?? null; },
    start, update, snapshot, restore, pass, nameFor: (who?: string | null) => dialogs[who ?? '']?.speaker ?? NAMES.leitstelle, dispose() { offs.forEach((f) => f()); },
  };
}
/** What the action key takes hold of, in all four sections. */
export const WORK_ID = 'd3:work';
