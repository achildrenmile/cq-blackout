// Midday of day two: state machine without DOM and three.js, beside day2.ts. Texts live in day2-midday-content.ts, the driver's way in guide.ts, windows in windows.ts.
// It begins where the morning ends: start() takes what is remembered and the clock, and `result` gives both on to the afternoon.
// Nobody can lose here and no clock runs down: a wrong sentence is put right, the driver waits, and the light comes back in every game.
import { bySeason, climate } from '../core/climate.ts';
import { kind } from '../core/weather.ts';
import { HANDHELD, operatorOf } from '../radio/operators.ts';
import { garble } from '../radio/band.ts';
import { DIALOGS as MORNING, REQUESTS, SAY as MORNING_SAY, JAKOB_AIR } from './day2-content.ts';
import { ASKING, ASKS, BLAST, DIALOGS, GOALS, LOG, MAP_TEXT, MESH, NOON, RADIO, SAY, SCENE, STILL_THERE, THANKS, WEAK, WORK, YARD } from './day2-midday-content.ts';
import { barsOf } from '../radio/moving.ts';
import { drive, heardAt, roll, setOut, stop, STEPS, type Moving, type Ride, type Step } from './guide.ts';
import { createExchange, type RadioAction, type Shared } from './exchange.ts';
import { createWindows } from './windows.ts';
import type { Bus } from '../core/bus.ts';
import type { AsideLine, EventName, Events, MiddayState, OperatorId, Point, RadioState, Stand } from '../core/events.ts';
import type { ModeId } from '../radio/propagation.ts';
import type { Saying } from './saying.ts';
import { LATEST } from './day2.ts';
import { freshMemory, handOver, memoryOf, takeOver, type Day2Memory, type Handed } from './day2-memory.ts';

/** What the story asks of the world. route, onward, busy: as in day2.ts. spot: where somebody is met or something is done. driver: the tank truck, heard at the radio desk. */
export type MiddayApi = {
  bus: Bus; route(mode: ModeId, between: [from: string, to: string]): { ok?: boolean; weakest?: number | { quality?: number } | null } | null | undefined;
  /** The player may say it himself, with 'gerti' in any words (speech/speech.ts). */ speaks?(id: string | null): boolean;
  playerPos(): Stand | null; spot(id: Spot): Point; driver: Moving; onward?(): boolean; busy?(): boolean;
  /** Where the arrow points instead of the spot itself: to the door as long as a wall is in between. */ door?(id: Spot): (Point & { label: string; through: boolean }) | null;
  /** The player is in the house. */ inside(): boolean; /** Everybody stands where he belongs, nobody is still to come or go. */ ready?(): boolean; /** How well Jakob is heard, 0..1. */ signal?(): number; /** A window, the map or the diary covers the picture. */ blocked?(): boolean;
};
/** yard: Jakob at the generator. desk: the radio desk. tent: the plugs. rudi: the truck, and the generator that gets its diesel. Only the desk is indoors. */
export type Spot = 'yard' | 'desk' | 'tent' | 'rudi' | 'kofler';
export type MiddayAction = 'close' | 'skipWay' | 'generatorFirst' | 'rumourFirst' | 'unplug' | 'question' | 'askHam' | 'tell' | 'nikoShy' | 'written' | 'answer' | 'truth' | 'air' | 'tellShort' | 'tellShop' | 'tellWrong' | 'wrong' | 'sorry' | 'eyes' | 'nikoCalls' | 'nikoWhere' | 'callNiko' | 'shop' | 'shopHurt' | 'shopMine' | 'cut' | 'news'
  | 'assign' | 'cb' | 'callRudi' | 'go' | 'dark' | 'darkSay' | 'gerti' | 'resume' | 'vera' | 'waveKind' | 'waveStern' | 'landing' | 'blast' | 'horn' | 'landed' | 'hose' | 'lit' | 'milkEnd' | 'milkDone' | 'kofler' | 'trust' | 'honest' | 'evasive' | 'noon' | 'end' | 'over' | RadioAction;
/** When the generator stops: by how much diesel was saved. */
export type DarkAt = 'fish' | 'lost' | 'horn';

/** Midday as it is saved: plain JSON, ids and numbers, no sentences. memory: what the morning has left behind. */
export type StateNoon = Omit<Shared, 'timers'> & {
  v: 1; day: 2; part: 'midday'; state: MiddayState; started: boolean; timers: { t: number; action: MiddayAction }[]; memory: Day2Memory;
  /** The clock stood at `base` minutes when `at` seconds had been played. Not counted from the beginning of the day: the season may be changed in between. */ base: number; at: number; cut: boolean;
  /** The talk key has something to do here. */ key: boolean; work: 'generator' | 'rumour' | null; plugs: number; k: number; denied: boolean; leak: boolean | null;
  ride: Ride | null; /** The driver stands and has not said yet what he sees. */ asks: boolean; /** Niko has gone out to the corner. */ waved: boolean; map: 'first' | 'fixed'; light: 'on' | 'off' | 'back'; kofler: Day2Memory['kofler'] | null; notes: { time: string; id: keyof typeof LOG }[]; told: string[]; hails: number;
  /** Said in passing and not read to the end yet, see lineOf. */ due: string[];
};
export type SavedMidday = Partial<StateNoon>;
export type Midday = ReturnType<typeof createMidday>;

export const NOON_STATES: MiddayState[] = ['down', 'unplug', 'question', 'truth', 'air', 'eyes', 'cut', 'cb', 'drive', 'milk', 'hose', 'noon', 'over'];
const HANDLED = ['dialog:choice', 'radio:mode', 'radio:send', 'radio:call', 'player:interact', 'input:release', 'speech:on', 'speech:heard', 'speech:state'] as const satisfies EventName[];
type Handled = (typeof HANDLED)[number];
type Incoming = { [K in Handled]: { type: K } & Events[K] }[Handled];

const CLOCK_SPEED = 6, BEFORE_TEN = 9 * 60 + 55; // game seconds per real second; until the time cut it is never ten, because people wait for ten
const T = { transmit: 1.6, answer: 2.6, wrong: 2, sorry: 3.6, niko: 2.4, euro: 6, cut: 1.2, black: 2.6, look: 4, silence: 2.4, horn: 1.6, engine: 2.6, kofler: 2.2, end: 4 }; // seconds
const NEAR = 4.5, DESK = 6, REACH = 3.4, YARD_WIDE = 16, GLOW = 25, PLUG = 1.1, HOSE = 2.6; // metres to somebody; from the radio desk; to what is held; the yard; seconds until the map helps; seconds of holding; how much of his words is missing far away, see garble()
/** The windows in which the driver asks, by step, and what follows the right answer. */
const OK: Partial<Record<string, string>> = { fish: 'fishOk', bridge: 'bridgeOk', tower: 'towerOk', lost: 'lostOk', towers: 'towersOk' };
/** Who speaks in person here, and where: he waits until the player stands in front of him. */
const PERSON: Partial<Record<MiddayAction, Spot>> = { nikoWhere: 'desk', cb: 'desk', vera: 'desk', blast: 'desk', darkSay: 'desk', milkEnd: 'rudi', kofler: 'kofler', end: 'kofler' };
/** Nothing to do on the radio, but the key is alive. */
const IDLE: MiddayState[] = ['down', 'unplug', 'truth', 'milk', 'hose', 'noon'];
const THANKED = ['shopQuick', 'shopHurt', 'shopMine'];
/** The question to the dispatch centre on 2 m. On mesh it is typed. */
const QUESTION: Saying = { id: 'd2m-question', lost: ASKING.lost, parts: [{ id: 'shop', ...ASKING.shop }, { id: 'free', ...ASKING.free, want: 'free' }] };
const clone = <X>(v: X): X => JSON.parse(JSON.stringify(v));
const fill = (text: string, value: string) => text.replace('{0}', value);

function fresh(): StateNoon {
  return {
    v: 1, day: 2, part: 'midday', state: 'down', started: false, memory: freshMemory(), operator: 'free', contacts: [], beds: false, elapsed: 0, mode: 'pmr', text: '', battery: 100, cells: {}, modal: null, queue: [], timers: [], cases: [], req: {},
    tx: { id: null, phase: 'idle', busy: false, heard: null, hint: null }, linked: true, relay: false, fails: 0, used: [], log: [], stats: { questions: 0, corrections: 0, missed: 0, returned: 0, noPath: 0 },
    base: 0, at: 0, cut: false, key: false, work: null, plugs: 0, k: 0, denied: false, leak: null, ride: null, asks: false, waved: false, map: 'first', light: 'on', kofler: null, notes: [], told: [], hails: 0, due: [],
  };
}

export function createMidday(api: MiddayApi) {
  const { bus } = api, script = { REQUESTS, DIALOGS }; let s = fresh(), lastClock = '', poll = 0, held = false, idle = 0, shown = '', goal = '';

  // ---- helpers ----------------------------------------------------------
  const after = (t: number, action: MiddayAction) => { if (!s.timers.some((e) => e.action === action)) s.timers.push({ t, action }); };
  const toast = (text: string) => bus.emit('toast', { text });
  const away = (id: Spot) => { const p = api.playerPos(), q = api.spot(id); return p ? Math.hypot(p.x - q.x, p.z - q.z) : 999; };
  /** Not into a window, a transmission or somebody's words. */
  const busy = () => !!s.modal || !!s.queue.length || s.tx.busy || !!api.busy?.();
  const settled = () => api.ready?.() ?? true, near = (id: Spot, reach = NEAR) => away(id) < reach && api.inside() === (id === 'desk'), here = (id: Spot, reach = NEAR) => near(id, reach) && settled(); // not through a wall
  /** Tries again until it fits, for what must not come at the wrong moment or place. */
  const when = (fits: boolean, action: MiddayAction, does: () => void) => { if (fits && !busy()) does(); else after(1, action); };
  const person = (action: MiddayAction, does: () => void) => when(here(PERSON[action]!), action, does);
  /** A call comes in on this device, so the player has it in his hand. */
  const calls = (mode: ModeId, does: () => void) => () => { if (s.mode !== mode) { s.mode = mode; radio(HANDHELD[mode].about); } does(); };
  const now = () => { const m = s.base + ((s.elapsed - s.at) * CLOCK_SPEED) / 60; return s.cut ? m : Math.min(m, BEFORE_TEN); }, setClock = (m: number) => { s.base = m; s.at = s.elapsed; };
  /** 0 to 2: tankers of the first round, and plugs pulled in time. Each point keeps the light on longer. */
  const darkAt = (): DarkAt => (['fish', 'lost', 'horn'] as const)[+(s.memory.first === 'node') + +(s.work === 'generator')];
  const rumour = () => (s.work === 'generator' || s.denied ? 'slow' : 'quick'), strength = () => (s.state === 'drive' && s.ride ? heardAt(s.ride, api.driver) : null);
  const note = (id: keyof typeof LOG) => { const time = exchange.clock(); s.notes.push({ time, id }); bus.emit('log:add', { time, ...LOG[id] }); };
  const met = (who: string, place = '') => bus.emit('radio:contact', { time: exchange.clock(), place, name: DIALOGS[who].speaker, who, mode: s.mode });

  // Seen or read in passing. Whoever closes the game before he has read it finds it again.
  const lineOf = (name: string): AsideLine | null => { const [part, of] = name.split(':'), scene = (SCENE[part as 'cut'] as Record<string, string> | undefined)?.[of]; return name === 'euro' ? { speaker: MESH.everybody, text: MESH.euro, quiet: true, keep: true, tone: 'message' } : scene ? { text: scene, quiet: true, keep: true } : null; };
  /** The names of the two scenes for this season and the weather outside, like 'cut:rain'. Kept in `due`, so the text stays the same when the weather changes. */
  const scene: Record<keyof typeof SCENE, () => string> = {
    cut() { const now = kind(), is: keyof typeof SCENE.cut = now === 'snow' ? 'snowfall' : now === 'rain' ? 'rain' : bySeason({ winter: 'snow', spring: 'cool', summer: 'hot', autumn: 'cool' } as const); return `cut:${is}`; },
    end: () => `end:${climate.season === 'summer' && kind() === 'rain' ? 'spring' : climate.season}`,
  };
  function call(name: 'euro' | keyof typeof SCENE) { if (s.told.includes(name)) return; const line = name === 'euro' ? name : scene[name](), l = lineOf(line)!; s.told.push(name); s.due.push(line); bus.emit('aside:say', { lines: [l] }); }
  let reading: string | null = null;
  function aside({ text }: { text?: string | null }) { if (reading && !s.modal && !api.blocked?.()) s.due = s.due.filter((n) => n !== reading); /* a window only hides it, then it comes again */ reading = (text && s.due.find((n) => lineOf(n)?.text === text)) || null; }

  // ---- radio and windows ------------------------------------------------
  /** What he may say himself now, and what the panel tells him. The call to everybody stays on the key: what he has to tell is said in the window that opens with it. */
  function own(): { /** null: a call in any words, whoever calls is answered. */ say: Saying | null; hint: string } | null {
    if (!s.key || s.modal) return null;
    if (s.state === 'question') return ['vhf', 'uhf'].includes(s.mode) && exchange.route().ok ? { say: QUESTION, hint: RADIO.sayQuestion } : null;
    return s.state === 'eyes' && s.mode === 'pmr' ? { say: null, hint: RADIO.sayNiko } : s.state === 'cb' && s.mode === 'cb' ? { say: null, hint: RADIO.sayDriver } : null;
  }
  const speaks = () => { const o = own(); return !!o && !!api.speaks?.(o.say?.id ?? 'gerti'); }, about = () => (speaks() ? own()!.hint : HANDHELD[s.mode].about);
  /** The question to the dispatch centre stands on the radio panel like a message that is ready. */
  const panel: Bus = { ...bus, emit(type, ...data) {
    if (type !== 'radio:state' || s.state !== 'question' || !s.key) { bus.emit(type, ...data); return; }
    bus.emit('radio:state', { ...(data[0] as RadioState), current: 'question', messages: [{ id: 'question', title: MESH.title, urgent: false, status: 'ready' }] });
  } };
  const exchange = createExchange({
    bus: panel, api: { route: api.route, now, speaks: api.speaks }, toast, open: (m, front) => windows.open(m, front), say: (id) => say(id), words: { passes: (text) => text, readsBack: '', listens: RADIO.listens },
    intro: () => false, invites: about, saying: () => own()?.say ?? null, free: () => own()?.say === null, slow: () => false, locked: () => false, occupied: () => null, order: () => '', sending() {}, silence() {}, delivered() {},
    /** Who answers the key. */ get helper() { return s.state === 'eyes' ? 'Niko' : s.state === 'air' ? RADIO.all : 'Jakob'; }, callable: () => (s.key ? s.state !== 'question' || speaks() : IDLE.includes(s.state)), needed: () => s.key,
    ears: () => { const quality = s.mode === 'cb' ? strength() : null; return quality === null ? [] : [{ name: MAP_TEXT.name, quality }]; },
  });
  const { clock, radio, drain } = exchange;
  const windows = createWindows({
    bus, exchange, passes: '', more: () => [], picks: (id) => (THANKED.includes(id) ? [...(s.memory.niko === 'kind' ? [{ id: 'adler', label: THANKS.adler }] : []), { id: 'niko', label: THANKS.niko }] : left(id)),
    told(_, lines) { const m = s.modal, reply = m?.answer && ASKS[m.id as Step]?.answers.find((a) => a.id === m.answer)?.says; return (reply ? [reply] : m?.id === 'lost' && s.light === 'off' && darkAt() === 'lost' ? [STILL_THERE] : lines).map((n) => (n === 'blast' ? BLAST[darkAt() === 'horn' ? 'dark' : 'light'] : SAY[n]?.weak ? garble(SAY[n].text, WEAK) : SAY[n]?.text ?? n)); },
  });
  const { say, closeModal, pump } = windows;
  const left = (id: string) => (ASKS[id as Step]?.answers ?? []).filter((a) => !s.ride?.tried.includes(a.id)).map(({ id: a, label }) => ({ id: a, label }));

  // ---- output -----------------------------------------------------------
  function objective(anew = false) {
    const waits = s.timers.map((t) => PERSON[t.action]).find((id) => id && !near(id)), to = waits === 'desk' ? { text: GOALS.toJakob, name: GOALS.jakob } : waits === 'kofler' ? { text: GOALS.toKofler, name: GOALS.kofler } : { text: GOALS.toRudi, name: GOALS.rudi };
    const at = (id: Spot, label: string) => ({ target: api.door?.(id) ?? { ...api.spot(id), label } }), table = GOALS.table;
    const goals: Record<MiddayState, () => Events['objective']> = {
      down: () => ({ text: GOALS.down, ...at('yard', GOALS.jakob) }), unplug: () => ({ text: fill(GOALS.unplug, String(s.plugs)), ...at('tent', GOALS.tent) }), question: () => ({ text: s.key ? GOALS.question : GOALS.listen, ...at('desk', table) }), truth: () => ({ text: GOALS.truth, ...at('desk', GOALS.jakob) }),
      air: () => ({ text: s.key ? GOALS.air : GOALS.listen }), eyes: () => ({ text: s.key ? GOALS.niko : GOALS.listen }), cut: () => ({ text: GOALS.cut }), cb: () => ({ text: s.key ? GOALS.cb : GOALS.listen, ...(!near('desk', DESK) ? at('desk', table) : {}) }),
      drive: () => (!near('desk', DESK) ? { text: GOALS.desk, ...at('desk', table) } : { text: s.light === 'off' && s.timers.some((t) => t.action === 'darkSay') ? GOALS.dark : GOALS.drive }),
      milk: () => ({ text: GOALS.milk, ...at('rudi', GOALS.rudi) }), hose: () => ({ text: s.light === 'back' ? GOALS.noon : GOALS.hose, ...at('rudi', GOALS.rudi) }), noon: () => ({ text: GOALS.noon, ...(away('rudi') > YARD_WIDE ? at('rudi', GOALS.rudi) : {}) }), over: () => ({ text: GOALS.noon }),
    };
    const next = waits ? { text: to.text, ...at(waits, to.name) } : goals[s.state](), key = JSON.stringify(next); if (key === goal && !anew) return; goal = key; bus.emit('objective', next);
  }
  /** Who is where, and the light. restored: at once, without the scene. */
  function world(restored = false) {
    const late = ['milk', 'hose', 'noon', 'over'].includes(s.state), step = s.ride?.to ?? s.ride?.step;
    bus.emit('midday:cast', { jakob: ['down', 'unplug'].includes(s.state) ? 'yard' : s.state === 'question' && s.work === 'rumour' ? 'tent' : 'desk', vera: !['cut', 'cb', 'drive'].includes(s.state) || s.told.includes('vera'), niko: late ? 'yard' : s.state === 'drive' && s.memory.niko === 'kind' && (step === 'corner' || step === 'gate') && !s.waved ? 'door' : 'gone', gerti: s.light === 'off', rudi: late, kofler: late });
    bus.emit('midday:light', { on: s.light !== 'off', restored });
  }
  /** The map, only when something on it has changed. */
  function map() {
    const open = s.state === 'drive' || (s.state === 'cb' && (s.key || s.modal?.id === 'cb')), id = s.modal?.id as Step, ask = !!s.modal && ASKS[id], heard = strength(), bars = heard === null ? null : barsOf(heard), state = s.state !== 'drive' ? MAP_TEXT.waits : s.ride!.to ? MAP_TEXT.drives : MAP_TEXT.stands;
    const next: Events['guide'] = open ? { map: s.map, bars, glow: ask && idle > GLOW ? ask.map : null, text: state } : null, key = JSON.stringify(next); if (key === shown) return; shown = key; bus.emit('guide', next);
  }
  function enter(state: MiddayState, key = false) { s.state = state; s.key = key; idle = 0; objective(); world(); radio(about()); map(); }
  const working = (d: Events['work']) => bus.emit('work', d);

  // ---- work with the hands ----------------------------------------------
  const job = () => (s.state === 'unplug' && s.plugs < WORK.plugs.length ? WORK.plugs[s.plugs] : s.state === 'hose' && s.light === 'off' ? WORK.hose : null);
  function hands(dt: number) {
    const text = !s.modal && !s.tx.busy && job(); if (!text) return;
    if (held && !near(s.state === 'hose' ? 'rudi' : 'tent', REACH)) held = false; if (held) s.k = Math.min(1, s.k + dt / (s.state === 'hose' ? HOSE : PLUG)); if (s.k < 1) { working({ text, k: s.k, held, urgent: false }); return; }
    s.k = 0; held = false; working(null);
    if (s.state === 'hose') { s.light = 'back'; world(); objective(); after(T.engine, 'lit'); return; }
    toast(WORK.calmer[s.plugs]); s.plugs++; objective(); if (s.plugs >= WORK.plugs.length) actions.question();
  }

  // ---- what choices and timers set off -----------------------------------
  /** The driver goes on. If the generator stops here, that comes first. */
  function onward() { drive(s.ride!); world(); objective(); map(); }
  function tell(leak: boolean) { s.leak = leak; note(leak ? 'shop' : 'short'); radio(RADIO.said); after(T.sorry, 'sorry'); objective(); }
  const actions: Record<MiddayAction, () => void> = {
    ...exchange.actions,
    close() {}, skipWay() { bus.emit('travel:skip', {}); },
    generatorFirst() { s.work = 'generator'; say('genSave'); }, rumourFirst() { s.work = 'rumour'; say('genAsk'); }, unplug() { enter('unplug'); },
    question() { s.mode = 'mesh'; enter('question', true); },
    written() { after(T.answer, 'answer'); objective(); },
    answer() { when(true, 'answer', () => { s.mode = 'mesh'; note('answer'); radio(); say('answer'); }); }, // the text comes in on the other device
    truth() { enter('truth'); }, air() { s.mode = 'pmr'; enter('air', true); },
    tellShort() { tell(false); }, tellShop() { tell(true); },
    tellWrong() { s.denied = true; note('wrong'); radio(RADIO.said); after(T.wrong, 'wrong'); }, wrong() { when(true, 'wrong', calls('pmr', () => say('wrong'))); }, sorry() { when(true, 'sorry', calls('pmr', () => say('sorry'))); },
    askHam() { when(true, 'askHam', () => say('askHam')); }, tell() { when(true, 'tell', () => say('tell')); }, nikoShy() { when(true, 'nikoShy', calls('pmr', () => { met('nikoShy'); say('nikoShy'); })); },
    eyes() { enter('eyes'); after(T.niko, s.memory.niko === 'kind' ? 'nikoCalls' : 'nikoWhere'); },
    nikoCalls() { when(true, 'nikoCalls', calls('pmr', () => { met('nikoBack'); say('nikoBack'); })); }, nikoWhere() { person('nikoWhere', () => say('nikoWhere')); },
    callNiko() { s.mode = 'pmr'; enter('eyes', true); },
    shop() { say(rumour() === 'quick' ? 'shopQuick' : 'shopSlow'); }, shopHurt() { say('shopHurt'); }, shopMine() { say('shopMine'); },
    cut() { // black, and the clock goes on
      when(true, 'cut', () => { const { clock: noon, text } = NOON[s.memory.first]; setClock(noon); s.cut = true; enter('cut'); bus.emit('midday:cut', { text }); after(T.black, 'news'); });
    },
    news() { call('cut'); after(T.look, 'assign'); },
    assign() { when(true, 'assign', () => { s.mode = 'mesh'; note('assign'); enter('cb'); say('assign'); }); },
    cb() { person('cb', () => { say('cb'); map(); }); objective(); }, callRudi() { s.mode = 'cb'; enter('cb', true); },
    go() { // from the window of the right answer, or from Niko
      if (s.ride!.step === 'fish' && darkAt() === 'fish' && s.light === 'on') { actions.dark(); return; }
      if (s.ride!.step === 'lost') s.map = 'fixed'; if (s.ride!.step === 'corner') s.waved = true; onward();
    },
    dark() { s.light = 'off'; world(); after(T.silence, 'darkSay'); objective(); map(); },
    darkSay() { person('darkSay', () => { say('dark'); objective(); }); }, gerti() { say(darkAt() === 'horn' ? 'gertiLate' : 'gerti'); },
    resume() { const at = darkAt(); if (at === 'fish') onward(); else if (at === 'lost') s.asks = true; else enter('milk'); },
    vera() { if (!s.told.includes('vera')) { s.told.push('vera'); world(); } person('vera', () => say('vera')); }, waveKind() { say('waveKind'); }, waveStern() { say('waveStern'); },
    landing() { after(T.horn, 'blast'); objective(); },
    blast() { person('blast', () => { bus.emit('midday:horn', {}); if (darkAt() === 'horn' && s.light === 'on') { s.light = 'off'; world(); } say('blast'); }); },
    horn() { say('horn'); }, landed() { note('there'); if (darkAt() === 'horn') { after(T.silence, 'darkSay'); objective(); } else enter('milk'); },
    hose() { bus.emit('sound:play', { name: 'truck-reverse' }); enter('hose'); }, lit() { when(near('rudi', YARD_WIDE), 'lit', calls('pmr', () => say('lit'))); }, milkEnd() { person('milkEnd', () => say('milkEnd')); objective(); },
    milkDone() { after(T.kofler, 'kofler'); }, kofler() { person('kofler', () => say(s.leak ? 'koflerShop' : 'koflerFine')); },
    trust() { s.kofler = 'trusts'; actions.noon(); }, honest() { s.kofler = 'honest'; say('koflerHonest'); }, evasive() { s.kofler = 'evasive'; say('koflerEvade'); },
    noon() { enter('noon'); call('end'); after(T.end, 'end'); }, end() { person('end', () => say('end')); },
    over() { enter('over'); bus.emit('midday:end', {}); },
    hailed,
  };
  /** The driver has stopped and asks. */
  function ask() {
    const { step } = s.ride!; idle = 0; s.asks = false; if (s.mode !== 'cb') { s.mode = 'cb'; radio(RADIO.on); }
    if (step === 'corner') say(s.memory.niko === 'kind' ? 'cornerKind' : 'cornerStern'); else if (step === 'lost' && darkAt() === 'lost' && s.light === 'on') say('lostDark'); else say(step);
    objective(); map();
  }

  // ---- input ------------------------------------------------------------
  function press() {
    if (s.modal || s.tx.busy || !(s.key || IDLE.includes(s.state))) return; const { state, mode } = s;
    exchange.transmit('hailed', !s.key ? exchange.calling() : state === 'question' ? (mode === 'mesh' ? fill(RADIO.asking, MESH.question) : exchange.calling()) : state === 'air' ? RADIO.toAll : state === 'eyes' ? RADIO.nikoCall : RADIO.rudiCall);
  }
  /** The key was let go: who has heard it? */
  function hailed() {
    s.tx.busy = false; const { state, mode } = s, used = () => { s.key = false; }; if (!s.key) { // only to hear whether somebody is there
      if (mode !== 'pmr') radio(RADIO.nobody); else if ((api.signal?.() ?? 1) < 0.1) radio(RADIO.far); else if (state === 'down') { bus.emit('aside:say', { lines: [{ speaker: JAKOB_AIR, text: MORNING_SAY[`d2-hail-${s.hails++ ? 1 : 0}`].text, now: true }] }); radio(RADIO.answers); } else radio(RADIO.alive); return;
    }
    if (state === 'question') {
      const { ok, quality } = exchange.route(); exchange.quality = quality; if (!ok) { radio(mode === 'mesh' ? RADIO.lostText : ['vhf', 'uhf'].includes(mode) ? RADIO.noise : RADIO.notHere); return; }
      used(); note('question'); bus.emit('radio:contact', { time: clock(), place: 'leitstelle', name: LOG.answer.from, mode }); if (mode === 'mesh') { radio(RADIO.written); after(T.answer, 'answer'); } else { radio(exchange.lastWords()); actions.askHam(); } objective(); return;
    }
    const wants: ModeId = state === 'cb' ? 'cb' : 'pmr'; if (mode === 'cb' && state === 'cb' && !near('desk', DESK)) { radio(RADIO.noRoof); return; } if (mode !== wants) { radio(state === 'cb' ? RADIO.rudiCb : state === 'eyes' ? RADIO.nikoPmr : RADIO.onPmr); return; }
    used(); if (state === 'air') { radio(RADIO.toAll); actions.tell(); } else if (state === 'eyes') { radio(exchange.lastWords()); actions.nikoShy(); } else { met('fish'); note('rudi'); s.ride = setOut(); s.asks = true; enter('drive'); radio(RADIO.on); }
    objective();
  }
  function choose(id: string) {
    const m = s.modal; if (m?.kind !== 'dialog') return; const d = DIALOGS[m.id];
    if (THANKED.includes(m.id)) { if (!['adler', 'niko'].includes(id)) return; closeModal(); if (rumour() === 'quick') call('euro'); after(rumour() === 'quick' ? T.euro : T.cut, 'cut'); return; }
    const asks = ASKS[m.id as Step];
    if (asks) {
      const a = asks.answers.find((e) => e.id === id); if (!a || s.ride!.tried.includes(id)) return; idle = 0;
      if (a.right) { closeModal(); say(OK[m.id]!); } else { s.ride!.tried.push(id); m.answer = id; windows.show(); } map(); return;
    }
    const c = d.choices!.find((e) => e.id === id); if (!c) return; closeModal(); actions[c.do]();
  }
  function handle(e: Incoming) {
    if (!s.started) return;
    switch (e.type) {
      case 'dialog:choice': choose(e.id); break;
      case 'radio:mode': if (exchange.tune(e.mode) !== null) { objective(); radio(about()); } break;
      case 'radio:send': case 'radio:call': press(); break;
      case 'player:interact': if (!s.modal && job() && e.id === `d2m:${s.state}` && near(s.state === 'hose' ? 'rudi' : 'tent', REACH)) held = true; break;
      case 'input:release': held = false; break;
      case 'speech:on': exchange.speaking(!!e.on); break;
      case 'speech:heard': exchange.spoken(e.heard, e.short, e.said); break;
      case 'speech:state': if (e.state !== 'loading' && !s.tx.busy) radio(own() ? about() : undefined); break;
    }
    pump(); map();
  }

  /** What happens because of where the player is. */
  function places() {
    if (s.state === 'drive' && s.ride!.to && s.ride!.k >= 1) { stop(s.ride!); s.asks = true; world(); } if (busy()) return;
    if (s.state === 'down') { if (here('yard')) { say('cough'); return; } if (!s.told.includes('path') && api.onward?.()) { s.told.push('path'); say('path'); } return; }
    if (s.state === 'truth' && here('desk')) say('truth');
    if (s.state === 'drive' && s.asks && near('desk', DESK) && settled()) ask();
    if (s.state === 'milk' && here('rudi')) say('milk');
  }
  function update(dt: number) {
    if (!s.started || !(dt > 0)) return; s.elapsed += dt; drain('pmr', dt * 0.02); if (HANDHELD[s.mode].device !== 'pmr') drain(HANDHELD[s.mode].device, dt * 0.02);
    const c = clock(); if (c !== lastClock) { lastClock = c; bus.emit('clock', { text: c }); } if (s.state === 'over') return;
    for (const t of s.timers) t.t -= dt; const due = s.timers.filter((t) => t.t <= 0); hands(dt); if (s.ride) roll(s.ride, dt); if (s.modal && ASKS[s.modal.id as Step]) idle += dt;
    if (due.length) { s.timers = s.timers.filter((t) => t.t > 0); for (const t of due) actions[t.action](); pump(); }
    if ((poll -= dt) > 0) return; poll = 0.4; exchange.refresh(); places(); map();
    objective();
  }

  // ---- start and saves --------------------------------------------------
  function begin() { exchange.use(s, script); windows.use(s, script); lastClock = shown = goal = ''; held = false; idle = 0; reading = null; working(null); bus.emit('guide', null); }
  function start(memory?: Partial<Day2Memory> | null, handed?: Handed | null) {
    s = fresh(); s.memory = memoryOf(memory); s.operator = operatorOf(s.memory.operator); Object.assign(s, takeOver(handed, climate.start)); s.started = true; s.base = Math.min(climate.start + (s.elapsed * CLOCK_SPEED) / 60, LATEST); s.at = s.elapsed; begin(); enter('down'); radio(exchange.lastWords());
  }
  const snapshot = (): SavedMidday => { const c: SavedMidday = clone(s); delete c.text; return c; };
  /** false: this is no save of midday, or it cannot be read. */
  function restore(data?: SavedMidday | null) {
    if (data?.v !== 1 || data.day !== 2 || data.part !== 'midday' || !NOON_STATES.includes(data.state!) || !data.tx || typeof data.memory !== 'object' || typeof data.base !== 'number' || typeof data.at !== 'number' || !Array.isArray(data.timers) || !Array.isArray(data.notes) || (data.state === 'drive' && !STEPS.includes(data.ride?.step as Step))) return false;
    const known = (m: StateNoon['modal']) => m?.kind === 'dialog' && Object.hasOwn(DIALOGS, m.id);
    s = { ...fresh(), ...clone(data), started: true } as StateNoon; s.memory = memoryOf(s.memory); s.operator = operatorOf(s.operator); s.queue = (s.queue ?? []).filter(known); if (s.modal && !known(s.modal)) s.modal = s.queue.shift() ?? null; s.timers = s.timers.filter((t) => Object.hasOwn(actions, t.action)); s.due = s.due.map((n) => { const part = n.split(':')[0]; return Object.hasOwn(scene, part) ? scene[part as 'cut']() : n; }).filter(lineOf); /* the page may be opened again under another sky or in another season; older saves only have the name of the scene */
    begin(); if (!exchange.modes().includes(s.mode)) s.mode = 'pmr'; for (const row of rows(s.notes)) bus.emit('log:add', row);
    bus.emit('dialog:close', {}); exchange.replay(); objective(); world(true); radio(); windows.show(); map(); const lines = s.due.map(lineOf).filter((l) => !!l); if (lines.length) bus.emit('aside:say', { lines }); return true;
  }

  const rows = (notes: StateNoon['notes']) => notes.filter((n) => Object.hasOwn(LOG, n.id)).map(({ time, id }) => ({ time, ...LOG[id] }));
  const offs = HANDLED.map((type) => { const fn = (data: Events[Handled]) => handle({ ...data, type } as Incoming); bus.on(type, fn); return () => bus.off(type, fn); }); bus.on('aside', aside); offs.push(() => bus.off('aside', aside));
  const LEVEL: Record<MiddayState, number> = { down: 0.2, unplug: 0.3, question: 0.24, truth: 0.18, air: 0.3, eyes: 0.24, cut: 0, cb: 0.15, drive: 0.3, milk: 0.1, hose: 0.2, noon: 0.15, over: 0 };
  return {
    get state() { return s.state; }, get operator(): OperatorId { return s.operator; }, get script() { return script; }, get cases() { return s.cases; }, get season() { return climate.season; },
    get tension() { return Math.min(s.modal ? 0.3 : 1, LEVEL[s.state] + (s.state === 'drive' && s.ride?.step === 'lost' ? 0.2 : 0)); },
    /** What the action key does at the tent or at the truck, null: nothing. */ get work() { return job(); },
    /** For the sections after this one: what is decided, and the clock and the batteries. */
    get result() { return { memory: { ...s.memory, operator: s.operator, rumour: rumour(), light: darkAt(), kofler: s.kofler ?? 'trusts' } satisfies Day2Memory, handed: { ...handOver(s), clock: now() } }; }, get log() { return clone(s.notes); }, rows,
    /** What somebody in the yard says, as long as the rumour runs. */
    yard: (id: string) => (['down', 'unplug', 'question'].includes(s.state) && Object.hasOwn(YARD, id) ? YARD[id] : null),
    start, handle, update, snapshot, restore, pass(min: number) { s.elapsed += (min * 60) / CLOCK_SPEED; }, nameFor: (who?: string | null) => (DIALOGS[who!] ?? MORNING[who!])?.speaker ?? LOG.answer.from, dispose() { offs.forEach((f) => f()); },
  };
}
