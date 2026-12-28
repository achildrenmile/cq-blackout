// Midday of day two: state machine without DOM and three.js, beside day2.ts. Texts live in day2-midday-content.ts, the driver's way in guide.ts, windows in windows.ts.
// It begins where the morning ends: start() takes the last state of the morning and carries it along, so a save knows everything the player has decided so far.
// Nobody can lose here and no clock runs down: a wrong sentence is put right, the driver waits, and the light comes back in every game.
import { climate } from '../core/climate.ts';
import { HANDHELD, operatorOf } from '../radio/operators.ts';
import { garble } from '../radio/band.ts';
import { DIALOGS as MORNING, REQUESTS } from './day2-content.ts';
import { ASKS, BLAST, DIALOGS, GOALS, LOG, MAP_TEXT, MESH, NOON, RADIO, SAY, SCENE, THANKS, WORK, YARD } from './day2-midday-content.ts';
import { barsOf, drive, madeUpStation, placeOf, roll, setOut, stop, STEPS, type Moving, type Ride, type Step } from './guide.ts';
import { createExchange, type RadioAction, type Shared } from './exchange.ts';
import { createWindows } from './windows.ts';
import type { Bus } from '../core/bus.ts';
import type { AsideLine, EventName, Events, MiddayState, OperatorId, Point, RadioState, Stand } from '../core/events.ts';
import type { ModeId } from '../radio/propagation.ts';
import type { SavedDay2 } from './day2.ts';

/** What the story asks of the world. route, onward, busy: as in day2.ts. spot: where somebody is met or something is done. driver: the station of the tank truck at a place on its route, see guide.ts; without it a made up one. */
export type MiddayApi = {
  bus: Bus; route(mode: ModeId, between: [from: string, to: string]): { ok?: boolean; weakest?: number | { quality?: number } | null } | null | undefined;
  playerPos(): Stand | null; spot(id: Spot): Point; driver?(at: () => number): Moving; onward?(): boolean; busy?(): boolean;
};
/** yard: Jakob at the generator. desk: the radio desk. tent: the plugs. rudi: the truck, and the generator that gets its diesel. */
export type Spot = 'yard' | 'desk' | 'tent' | 'rudi';
export type MiddayAction = 'close' | 'skipWay' | 'generatorFirst' | 'rumourFirst' | 'unplug' | 'question' | 'written' | 'answer' | 'truth' | 'air' | 'tellShort' | 'tellShop' | 'tellWrong' | 'wrong' | 'sorry' | 'eyes' | 'nikoCalls' | 'nikoWhere' | 'callNiko' | 'shop' | 'shopHurt' | 'shopMine' | 'cut' | 'news'
  | 'assign' | 'cb' | 'callRudi' | 'go' | 'dark' | 'darkSay' | 'gerti' | 'resume' | 'vera' | 'waveKind' | 'waveStern' | 'landing' | 'blast' | 'horn' | 'landed' | 'hose' | 'lit' | 'milkEnd' | 'milkDone' | 'kofler' | 'trust' | 'honest' | 'evasive' | 'noon' | 'end' | 'over' | 'menu' | RadioAction;
/** When the generator stops: by how much diesel was saved. */
export type DarkAt = 'fish' | 'lost' | 'horn';
/** What later parts of the day may ask for. */
export type Remembered = { rumour: 'quick' | 'slow'; leak: boolean; kofler: 'trusts' | 'honest' | 'evasive'; light: DarkAt; niko: 'kind' | 'stern'; first: 'water' | 'node' };

/** Midday as it is saved: plain JSON, ids and numbers, no sentences. morning: the state in which the morning has ended. */
export type StateNoon = Omit<Shared, 'timers'> & {
  v: 1; day: 2; part: 'midday'; state: MiddayState; started: boolean; timers: { t: number; action: MiddayAction }[]; morning: SavedDay2; first: 'water' | 'node'; niko: 'kind' | 'stern';
  /** The clock is moved by so many minutes since the time cut; from: where it stood when midday began. */ shift: number; from: number; cut: boolean;
  /** The talk key has something to do here. */ key: boolean; work: 'generator' | 'rumour' | null; plugs: number; k: number; denied: boolean; leak: boolean | null;
  ride: Ride | null; map: 'first' | 'fixed'; light: 'on' | 'off' | 'back'; kofler: Remembered['kofler'] | null; notes: { time: string; id: keyof typeof LOG }[]; told: string[];
  /** Said in passing and not read to the end yet, see lineOf. */ due: string[];
};
export type SavedMidday = Partial<StateNoon>;
export type Midday = ReturnType<typeof createMidday>;

export const NOON_STATES: MiddayState[] = ['down', 'unplug', 'question', 'truth', 'air', 'eyes', 'cut', 'cb', 'drive', 'milk', 'hose', 'noon', 'over'];
const HANDLED = ['dialog:choice', 'radio:mode', 'radio:send', 'radio:call', 'player:interact', 'input:release'] as const satisfies EventName[];
type Handled = (typeof HANDLED)[number];
type Incoming = { [K in Handled]: { type: K } & Events[K] }[Handled];

const CLOCK_SPEED = 6, BEFORE_TEN = 9 * 60 + 40; // game seconds per real second; until the time cut the clock never says that it is ten already
const T = { transmit: 1.6, answer: 2.6, wrong: 2, sorry: 3.6, niko: 2.4, euro: 6, cut: 1.2, black: 2.6, look: 4, silence: 2.4, horn: 1.6, engine: 2.6, kofler: 2.2, end: 4 }; // seconds
const NEAR = 4.5, DESK = 6, YARD_WIDE = 16, GLOW = 25, PLUG = 1.1, HOSE = 2.6, WEAK = 150; // metres to somebody; from the radio desk; the yard; seconds until the map helps; seconds of holding; how much of his words is missing far away, see garble()
/** The windows in which the driver asks, by step, and what follows the right answer. */
const OK: Partial<Record<string, string>> = { fish: 'fishOk', bridge: 'bridgeOk', tower: 'towerOk', lost: 'lostOk', towers: 'towersOk' };
const THANKED = ['shopQuick', 'shopHurt', 'shopMine'];
const clone = <X>(v: X): X => JSON.parse(JSON.stringify(v));
const fill = (text: string, value: string) => text.replace('{0}', value);

function fresh(): StateNoon {
  return {
    v: 1, day: 2, part: 'midday', state: 'down', started: false, morning: {}, first: 'node', niko: 'kind', operator: 'free', contacts: [], beds: false, elapsed: 0, mode: 'pmr', text: '', battery: 100, cells: {}, modal: null, queue: [], timers: [], cases: [], req: {},
    tx: { id: null, phase: 'idle', busy: false, heard: null, hint: null }, linked: true, relay: false, fails: 0, used: [], log: [], stats: { questions: 0, corrections: 0, missed: 0, returned: 0, noPath: 0 },
    shift: 0, from: 0, cut: false, key: false, work: null, plugs: 0, k: 0, denied: false, leak: null, ride: null, map: 'first', light: 'on', kofler: null, notes: [], told: [], due: [],
  };
}

export function createMidday(api: MiddayApi) {
  const { bus } = api, script = { REQUESTS, DIALOGS }; let s = fresh(), lastClock = '', poll = 0, held = false, idle = 0, shown = '';
  const station = (api.driver ?? madeUpStation)(() => (s.ride ? placeOf(s.ride) : 0));

  // ---- helpers ----------------------------------------------------------
  const after = (t: number, action: MiddayAction) => { if (!s.timers.some((e) => e.action === action)) s.timers.push({ t, action }); };
  const toast = (text: string) => bus.emit('toast', { text });
  const away = (id: Spot) => { const p = api.playerPos(), q = api.spot(id); return p ? Math.hypot(p.x - q.x, p.z - q.z) : 999; };
  /** Not into a window, a transmission or somebody's words. */
  const busy = () => !!s.modal || !!s.queue.length || s.tx.busy || !!api.busy?.();
  /** Tries again until it fits, for what must not come at the wrong moment or place. */
  const when = (fits: boolean, action: MiddayAction, does: () => void) => { if (fits && !busy()) does(); else after(1, action); };
  const minutes = () => climate.start + (s.elapsed * CLOCK_SPEED) / 60 + s.shift;
  const now = () => (s.cut ? minutes() : Math.min(minutes(), Math.max(s.from, BEFORE_TEN)));
  /** 0 to 2: tankers of the first round, and plugs pulled in time. Each point keeps the light on longer. */
  const darkAt = (): DarkAt => (['fish', 'lost', 'horn'] as const)[+(s.first === 'node') + +(s.work === 'generator')];
  const rumour = () => (s.work === 'generator' || s.denied ? 'slow' : 'quick'), strength = () => (s.state === 'drive' && s.ride ? station.strength() : 0);
  const note = (id: keyof typeof LOG) => { const time = exchange.clock(); s.notes.push({ time, id }); bus.emit('log:add', { time, ...LOG[id] }); };
  const met = (who: string, place = '') => bus.emit('radio:contact', { time: exchange.clock(), place, name: DIALOGS[who].speaker, who, mode: s.mode });

  // Seen or read in passing. Whoever closes the game before he has read it finds it again.
  const lineOf = (name: string): AsideLine | null => { const scene = SCENE[name as 'cut']?.[climate.season]; return name === 'euro' ? { speaker: MESH.everybody, text: MESH.euro, quiet: true, keep: true, tone: 'message' } : scene ? { text: scene, quiet: true, keep: true } : null; };
  function call(name: string) { const l = lineOf(name); if (!l || s.told.includes(name)) return; s.told.push(name); s.due.push(name); bus.emit('aside:say', { lines: [l] }); }
  let reading: string | null = null;
  function aside({ text }: { text?: string | null }) { if (reading) s.due = s.due.filter((n) => n !== reading); reading = (text && s.due.find((n) => lineOf(n)?.text === text)) || null; }

  // ---- radio and windows ------------------------------------------------
  /** The question to the dispatch centre stands on the radio panel like a message that is ready. */
  const panel: Bus = { ...bus, emit(type, ...data) {
    if (type !== 'radio:state' || s.state !== 'question' || !s.key) { bus.emit(type, ...data); return; }
    bus.emit('radio:state', { ...(data[0] as RadioState), current: 'question', messages: [{ id: 'question', title: MESH.title, urgent: false, status: 'ready' }] });
  } };
  const exchange = createExchange({
    bus: panel, api: { route: api.route, now }, toast, open: (m, front) => windows.open(m, front), say: (id) => say(id), words: { passes: (text) => text, readsBack: '', listens: '' },
    intro: () => false, invites: () => '', slow: () => false, locked: () => false, occupied: () => null, order: () => '', sending() {}, silence() {}, delivered() {},
    /** Who answers the key. */ get helper() { return s.state === 'eyes' ? 'Niko' : 'Jakob'; }, callable: () => s.key && s.state !== 'question', needed: () => s.key,
    ears: () => (s.mode === 'cb' && s.state === 'drive' ? [{ name: MAP_TEXT.name, quality: strength() }] : []),
  });
  const { clock, radio, drain } = exchange;
  const windows = createWindows({
    bus, exchange, passes: '', more: () => [], picks: (id) => (THANKED.includes(id) ? [...(s.niko === 'kind' ? [{ id: 'adler', label: THANKS.adler }] : []), { id: 'niko', label: THANKS.niko }] : left(id)),
    told(_, lines) { const m = s.modal, reply = m?.answer && ASKS[m.id as Step]?.answers.find((a) => a.id === m.answer)?.says; return (reply ? [reply] : lines).map((n) => (n === 'blast' ? BLAST[darkAt() === 'horn' ? 'dark' : 'light'] : SAY[n]?.weak ? garble(SAY[n].text, WEAK) : SAY[n]?.text ?? n)); },
  });
  const { say, closeModal, pump } = windows;
  const left = (id: string) => (ASKS[id as Step]?.answers ?? []).filter((a) => !s.ride?.tried.includes(a.id)).map(({ id: a, label }) => ({ id: a, label }));

  // ---- output -----------------------------------------------------------
  function objective() {
    const at = (id: Spot, label: string) => ({ target: { ...api.spot(id), label } }), table = GOALS.table;
    const goals: Record<MiddayState, () => Events['objective']> = {
      down: () => ({ text: GOALS.down, ...at('yard', GOALS.jakob) }), unplug: () => ({ text: fill(GOALS.unplug, String(s.plugs)), ...at('tent', GOALS.tent) }), question: () => ({ text: s.key ? GOALS.question : GOALS.listen, ...at('desk', table) }), truth: () => ({ text: GOALS.truth, ...at('desk', GOALS.jakob) }),
      air: () => ({ text: s.key ? GOALS.air : GOALS.listen }), eyes: () => ({ text: s.key ? GOALS.niko : GOALS.listen }), cut: () => ({ text: GOALS.cut }), cb: () => ({ text: s.key ? GOALS.cb : GOALS.listen, ...(away('desk') > DESK ? at('desk', table) : {}) }),
      drive: () => (away('desk') > DESK ? { text: GOALS.desk, ...at('desk', table) } : { text: s.light === 'off' && s.timers.some((t) => t.action === 'darkSay') ? GOALS.dark : GOALS.drive }),
      milk: () => ({ text: GOALS.milk, ...at('rudi', GOALS.rudi) }), hose: () => ({ text: s.light === 'back' ? GOALS.noon : GOALS.hose, ...at('rudi', GOALS.rudi) }), noon: () => ({ text: GOALS.noon, ...(away('rudi') > YARD_WIDE ? at('rudi', GOALS.rudi) : {}) }), over: () => ({ text: GOALS.over }),
    };
    bus.emit('objective', goals[s.state]());
  }
  /** Who is where, and the light. restored: at once, without the scene. */
  function world(restored = false) {
    const late = ['milk', 'hose', 'noon', 'over'].includes(s.state), step = s.ride?.to ?? s.ride?.step;
    bus.emit('midday:cast', { jakob: ['down', 'unplug'].includes(s.state) ? 'yard' : 'desk', niko: late ? 'yard' : s.state === 'drive' && s.niko === 'kind' && step === 'corner' ? 'door' : 'gone', gerti: s.light === 'off' && !late, rudi: late, kofler: s.state === 'noon' || s.state === 'over' || (s.state === 'hose' && s.light === 'back') });
    bus.emit('midday:light', { on: s.light !== 'off', restored });
  }
  /** The map, only when something on it has changed. */
  function map() {
    const open = s.state === 'drive' || (s.state === 'cb' && (s.key || s.modal?.id === 'cb')), id = s.modal?.id as Step, ask = !!s.modal && ASKS[id], bars = barsOf(strength()), state = s.state !== 'drive' ? MAP_TEXT.waits : s.ride!.to ? MAP_TEXT.drives : MAP_TEXT.stands;
    const next: Events['guide'] = open ? { map: s.map, bars, glow: ask && idle > GLOW ? ask.map : null, text: state } : null, key = JSON.stringify(next); if (key === shown) return; shown = key; bus.emit('guide', next);
  }
  function enter(state: MiddayState, key = false) { s.state = state; s.key = key; idle = 0; objective(); world(); radio(); map(); }
  const working = (d: Events['work']) => bus.emit('work', d);

  // ---- work with the hands ----------------------------------------------
  const job = () => (s.state === 'unplug' && s.plugs < WORK.plugs.length ? WORK.plugs[s.plugs] : s.state === 'hose' && s.light === 'off' ? WORK.hose : null);
  function hands(dt: number) {
    const text = !s.modal && job(); if (!text) return;
    if (held) s.k = Math.min(1, s.k + dt / (s.state === 'hose' ? HOSE : PLUG)); if (s.k < 1) { working({ text, k: s.k, held, urgent: false }); return; }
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
    tellWrong() { s.denied = true; note('wrong'); radio(RADIO.said); after(T.wrong, 'wrong'); }, wrong() { say('wrong'); }, sorry() { say('sorry'); },
    eyes() { enter('eyes'); after(T.niko, s.niko === 'kind' ? 'nikoCalls' : 'nikoWhere'); },
    nikoCalls() { when(true, 'nikoCalls', () => { met('nikoBack'); say('nikoBack'); }); }, nikoWhere() { when(true, 'nikoWhere', () => say('nikoWhere')); },
    callNiko() { s.mode = 'pmr'; enter('eyes', true); },
    shop() { say(rumour() === 'quick' ? 'shopQuick' : 'shopSlow'); }, shopHurt() { say('shopHurt'); }, shopMine() { say('shopMine'); },
    cut() { // black, and the clock goes on
      when(true, 'cut', () => { const { clock: at, text } = NOON[s.first], t = now(), late = t > at; s.shift += (late ? t + 10 : at) - minutes(); s.cut = true; enter('cut'); bus.emit('midday:cut', { text: late ? NOON.later : text }); after(T.black, 'news'); });
    },
    news() { call('cut'); after(T.look, 'assign'); },
    assign() { when(true, 'assign', () => { s.mode = 'mesh'; note('assign'); enter('cb'); say('assign'); }); },
    cb() { say('cb'); map(); }, callRudi() { s.mode = 'cb'; enter('cb', true); },
    go() { // from the window of the right answer, or from Niko
      if (s.ride!.step === 'fish' && darkAt() === 'fish' && s.light === 'on') { actions.dark(); return; }
      if (s.ride!.step === 'lost') s.map = 'fixed'; onward();
    },
    dark() { s.light = 'off'; world(); after(T.silence, 'darkSay'); objective(); map(); },
    darkSay() { when(true, 'darkSay', () => { say('dark'); objective(); }); }, gerti() { say(darkAt() === 'horn' ? 'gertiLate' : 'gerti'); },
    resume() { const at = darkAt(); if (at === 'fish') onward(); else if (at === 'lost') ask(); else enter('milk'); },
    vera() { say('vera'); }, waveKind() { say('waveKind'); }, waveStern() { say('waveStern'); },
    landing() { after(T.horn, 'blast'); },
    blast() { when(true, 'blast', () => { bus.emit('midday:horn', {}); if (darkAt() === 'horn' && s.light === 'on') { s.light = 'off'; world(); } say('blast'); }); },
    horn() { say('horn'); }, landed() { note('there'); if (darkAt() === 'horn') { after(T.silence, 'darkSay'); objective(); } else enter('milk'); },
    hose() { enter('hose'); }, lit() { when(away('rudi') < YARD_WIDE, 'lit', () => say('lit')); }, milkEnd() { say('milkEnd'); },
    milkDone() { after(T.kofler, 'kofler'); }, kofler() { when(away('rudi') < YARD_WIDE, 'kofler', () => say(s.leak ? 'koflerShop' : 'koflerFine')); },
    trust() { s.kofler = 'trusts'; actions.noon(); }, honest() { s.kofler = 'honest'; say('koflerHonest'); }, evasive() { s.kofler = 'evasive'; say('koflerEvade'); },
    noon() { enter('noon'); call('end'); after(T.end, 'end'); }, end() { when(away('rudi') < YARD_WIDE, 'end', () => say('end')); },
    over() { enter('over'); say('card'); }, menu() { bus.emit('midday:end', {}); },
    hailed,
  };
  /** The driver has stopped and asks. */
  function ask() {
    const { step } = s.ride!; idle = 0;
    if (step === 'corner') say(s.niko === 'kind' ? 'cornerKind' : 'cornerStern'); else if (step === 'lost' && darkAt() === 'lost' && s.light === 'on') say('lostDark'); else say(step);
    objective(); map();
  }

  // ---- input ------------------------------------------------------------
  function press() {
    if (s.modal || s.tx.busy || !s.key) return; const { state, mode } = s;
    exchange.transmit('hailed', state === 'question' ? (mode === 'mesh' ? fill(RADIO.asking, MESH.question) : exchange.calling()) : state === 'air' ? RADIO.toAll : state === 'eyes' ? RADIO.nikoCall : RADIO.rudiCall);
  }
  /** The key was let go: who has heard it? */
  function hailed() {
    s.tx.busy = false; const { state, mode } = s, used = () => { s.key = false; }; if (!s.key) { radio(); return; }
    if (state === 'question') {
      const { ok, quality } = exchange.route(); exchange.quality = quality; if (!ok) { radio(mode === 'mesh' ? RADIO.lostText : ['vhf', 'uhf'].includes(mode) ? RADIO.noise : RADIO.notHere); return; }
      used(); note('question'); bus.emit('radio:contact', { time: clock(), place: 'leitstelle', name: LOG.answer.from, mode }); if (mode === 'mesh') { radio(RADIO.written); after(T.answer, 'answer'); } else { radio(exchange.lastWords()); say('askHam'); } objective(); return;
    }
    const wants: ModeId = state === 'cb' ? 'cb' : 'pmr'; if (mode !== wants) { radio(state === 'cb' ? RADIO.rudiCb : state === 'eyes' ? RADIO.nikoPmr : RADIO.onPmr); return; }
    used(); if (state === 'air') { radio(RADIO.toAll); say('tell'); } else if (state === 'eyes') { met('nikoShy'); radio(exchange.lastWords()); say('nikoShy'); } else { met('fish'); note('rudi'); s.ride = setOut(); enter('drive'); radio(RADIO.on); ask(); }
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
      case 'radio:mode': if (exchange.tune(e.mode) !== null) { objective(); radio(HANDHELD[e.mode].about); } break;
      case 'radio:send': case 'radio:call': press(); break;
      case 'player:interact': if (!s.modal && job() && e.id === `d2m:${s.state}`) held = true; break;
      case 'input:release': held = false; break;
    }
    pump(); map();
  }

  /** What happens because of where the player is. */
  function places() {
    if (busy()) return;
    if (s.state === 'down') { if (away('yard') < NEAR) { say('cough'); return; } if (!s.told.includes('path') && api.onward?.()) { s.told.push('path'); say('path'); } return; }
    if (s.state === 'truth' && away('desk') < NEAR) say('truth');
    if (s.state === 'drive' && s.ride!.to && s.ride!.k >= 1 && away('desk') < DESK) { stop(s.ride!); ask(); }
    if (s.state === 'milk' && away('rudi') < DESK) say('milk');
  }
  let far = false;
  function update(dt: number) {
    if (!s.started || !(dt > 0)) return; s.elapsed += dt; drain('pmr', dt * 0.02); if (HANDHELD[s.mode].device !== 'pmr') drain(HANDHELD[s.mode].device, dt * 0.02);
    const c = clock(); if (c !== lastClock) { lastClock = c; bus.emit('clock', { text: c }); } if (s.state === 'over') return;
    for (const t of s.timers) t.t -= dt; const due = s.timers.filter((t) => t.t <= 0); hands(dt); if (s.ride) roll(s.ride, dt); if (s.modal && ASKS[s.modal.id as Step]) idle += dt;
    if (due.length) { s.timers = s.timers.filter((t) => t.t > 0); for (const t of due) actions[t.action](); pump(); }
    if ((poll -= dt) > 0) return; poll = 0.4; exchange.refresh(); places(); map();
    const f = away(s.state === 'noon' ? 'rudi' : 'desk') > (s.state === 'noon' ? YARD_WIDE : DESK); if (f !== far) { far = f; if (['cb', 'drive', 'noon'].includes(s.state)) objective(); }
  }

  // ---- start and saves --------------------------------------------------
  function begin() { exchange.use(s, script); windows.use(s, script); lastClock = shown = ''; held = false; idle = 0; reading = null; working(null); bus.emit('guide', null); }
  /** from: how the morning has ended. */
  function start(from: SavedDay2) {
    s = fresh(); const { first, niko, operator, elapsed, battery, cells, used } = from; Object.assign(s, clone({ first: first ?? 'node', niko: niko ?? 'kind', elapsed: elapsed ?? 0, battery: battery ?? 100, cells: cells ?? {}, used: used ?? [] }));
    s.operator = operatorOf(operator); s.morning = clone(from); s.started = true; s.from = minutes(); begin(); enter('down'); radio(exchange.lastWords());
  }
  const snapshot = (): SavedMidday => { const c: SavedMidday = clone(s); delete c.text; return c; };
  /** false: this is no save of midday, or it cannot be read. The world has to stand as after the morning, see `morning` in the save. */
  function restore(data?: SavedMidday | null) {
    if (data?.v !== 1 || data.day !== 2 || data.part !== 'midday' || !NOON_STATES.includes(data.state!) || !data.tx || !data.morning || !Array.isArray(data.timers) || !Array.isArray(data.notes) || (data.state === 'drive' && !STEPS.includes(data.ride?.step as Step))) return false;
    const known = (m: StateNoon['modal']) => m?.kind === 'dialog' && Object.hasOwn(DIALOGS, m.id);
    s = { ...fresh(), ...clone(data), started: true } as StateNoon; s.operator = operatorOf(s.operator); s.queue = (s.queue ?? []).filter(known); if (s.modal && !known(s.modal)) s.modal = s.queue.shift() ?? null; s.timers = s.timers.filter((t) => Object.hasOwn(actions, t.action)); s.due = s.due.filter(lineOf);
    begin(); if (!exchange.modes().includes(s.mode)) s.mode = 'pmr'; for (const { time, id } of s.notes) if (LOG[id]) bus.emit('log:add', { time, ...LOG[id] });
    bus.emit('dialog:close', {}); exchange.replay(); objective(); world(true); radio(); windows.show(); map(); const lines = s.due.map(lineOf).filter((l) => !!l); if (lines.length) bus.emit('aside:say', { lines }); return true;
  }

  const offs = HANDLED.map((type) => { const fn = (data: Events[Handled]) => handle({ ...data, type } as Incoming); bus.on(type, fn); return () => bus.off(type, fn); }); bus.on('aside', aside); offs.push(() => bus.off('aside', aside));
  const LEVEL: Record<MiddayState, number> = { down: 0.2, unplug: 0.3, question: 0.24, truth: 0.18, air: 0.3, eyes: 0.24, cut: 0, cb: 0.15, drive: 0.3, milk: 0.1, hose: 0.2, noon: 0.15, over: 0 };
  return {
    get state() { return s.state; }, get operator(): OperatorId { return s.operator; }, get script() { return script; }, get cases() { return s.cases; }, get season() { return climate.season; },
    get tension() { return Math.min(s.modal ? 0.3 : 1, LEVEL[s.state] + (s.state === 'drive' && s.ride?.step === 'lost' ? 0.2 : 0)); },
    /** What the action key does at the tent or at the truck, null: nothing. */ get work() { return job(); },
    /** Midday has ended, or is so far that all of this is decided. */
    get remembered(): Remembered | null { return s.kofler ? { rumour: rumour(), leak: !!s.leak, kofler: s.kofler, light: darkAt(), niko: s.niko, first: s.first } : null; },
    /** What somebody in the yard says, as long as the rumour runs. */
    yard: (id: string) => (['down', 'unplug', 'question'].includes(s.state) && Object.hasOwn(YARD, id) ? YARD[id] : null),
    start, handle, update, snapshot, restore, pass(min: number) { s.elapsed += (min * 60) / CLOCK_SPEED; }, nameFor: (who?: string | null) => (DIALOGS[who!] ?? MORNING[who!])?.speaker ?? LOG.answer.from, dispose() { offs.forEach((f) => f()); },
  };
}
