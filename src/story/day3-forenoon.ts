// Day three, section 2, late morning, "Noch einmal": what happens, without DOM and three.js. Texts: day3-forenoon-content.ts. Clock, radio, windows, save: day3-section.ts.
// Every scene is a list of beats, one after the other: a line in passing, a window, or something that happens. A beat waits until the player is where it takes place, until everybody stands there and nobody else speaks. `own.done` says which are over, so a reload goes on in the middle of a list.
import { AIR, BEGINS, CALL, CHOOSE, DIALOGS, GOALS, KEYS, NAMES, NOTE, PLACES, REPORT, SAY, SENTENCES, TELL, TEXTS, WEAK, WORK } from './day3-forenoon-content.ts';
import type { SayingPart } from './saying.ts';
import { createSection, heating, type Kit, type SectionApi } from './day3-section.ts';
import type { AsideLine } from '../core/events.ts';
import type { AnswersOf, Day3Memory } from './day3-memory.ts';

/** One name for each scene; it begins with the name of the section. */
export const FORENOON_STATES = ['forenoon-low', 'forenoon-why', 'forenoon-note', 'forenoon-tell', 'forenoon-cooker', 'forenoon-call', 'forenoon-again', 'forenoon-early', 'forenoon-light', 'forenoon-send', 'forenoon-way', 'forenoon-door', 'forenoon-back', 'forenoon-cloths'] as const;
export type ForenoonState = (typeof FORENOON_STATES)[number];
export type ForenoonAction3 = 'seen' | 'liftSent' | 'passOn' | 'plan' | 'lent' | 'trusted' | 'tooEasy' | 'asked' | 'askedAgain' | 'westDone' | 'reported' | 'honest' | 'guess' | 'toni' | 'kofler' | 'along' | 'sauna' | 'early';
export type ForenoonSpot = keyof typeof PLACES;
export type ForenoonDialog = keyof typeof DIALOGS;
export type Sentence = keyof typeof SENTENCES;
export const ALL_SENTENCES: readonly Sentence[] = ['heat', 'lamp', 'lift', 'water'];
/** What only this section needs in its save. done: beats that are over. chosen: sentences beside the fixed one. four: a fourth was tried. easy: "Passt schon" was taken for a yes. grips: at the cooker, 0 to 2. report: he passes on himself who is stuck in the lift. */
export type ForenoonOwn = { done: string[]; chosen: Sentence[]; settled: boolean; four: boolean; easy: boolean; grips: number; knocked: boolean; report?: boolean };
type OwnKit = Kit<'forenoon', ForenoonState, ForenoonAction3, ForenoonSpot, ForenoonDialog, ForenoonOwn>;

/** at: who speaks stands there. air: it comes through the radio, wherever the player can hear it. */
type Beat = { say: string; at: ForenoonSpot | 'air' } | { ask: ForenoonDialog; at: ForenoonSpot | 'air' } | { on: string };
const nameOf = (b: Beat) => ('say' in b ? b.say : 'ask' in b ? b.ask : b.on);
const say = (at: ForenoonSpot | 'air', ...names: string[]): Beat[] => names.map((n) => ({ say: n, at }));
const ask = (at: ForenoonSpot | 'air', id: ForenoonDialog): Beat => ({ ask: id, at });

/** What happens in each scene, in order. It may depend on what has been decided, but never on the season: a save can go on in another one. */
export function beatsOf(state: ForenoonState, own: ForenoonOwn, memory: Day3Memory): Beat[] {
  const { linden, walked } = memory.forenoon, poor = memory.before.nodes === 'poor';
  switch (state) {
    case 'forenoon-low': return [...say('hall', 'girl', 'd3m-low-0', 'd3m-low-1'), ask('hall', 'talk'), ask('air', 'lift'), ...(own.report ? [{ on: 'report' }] : []), ...say('air', 'noted')];
    case 'forenoon-why': return [...say('hall', 'd3m-kofler-in', 'd3-strom-0', 'd3-boss-0'), ask('hall', memory.dawn.plugs ? 'minePlug' : 'mine'), ...say('hall', 'd3m-why-1', 'd3m-kofler-why'), ask('hall', 'when')];
    case 'forenoon-note': return [...say('desk', 'flat', 'note-fixed', 'note-last', 'd3-say-1', 'd3m-cloth'), ...(own.chosen.length < 2 ? [ask('desk', 'choose')] : own.settled ? [] : [ask('desk', 'enough')]), ...(own.four ? say('desk', 'd3-say-four') : [])];
    case 'forenoon-cooker': return [...(memory.before.rumour === 'slow' ? [ask('air', 'doubt')] : []), ...say('kitchen', 'd3-mitzi-0', 'bowl')];
    case 'forenoon-call': return [...say('air', 'freed', 'd3m-spital-0'), ask('air', 'fine'), ...(own.easy ? [ask('desk', 'noYes')] : []), ...say('air', 'd3m-petek-1', 'd3m-petek-2'), ask('air', poor ? 'westPoor' : 'west'), ...say('air', 'static')];
    case 'forenoon-early': return [ask('air', poor ? 'early' : 'earlyWest'), ask('air', 'linden'), ...say('air', 'd3m-strom-2')];
    case 'forenoon-light': return [{ on: 'spital-lit' }, ...say('air', 'd3m-spital-1', 'mains'), ...(linden === 'guess' ? [{ on: 'linden-tries' }, ...say('air', 'd3m-linden-g2')] : say('air', 'd3m-linden-h2')), ...say('air', 'd3m-hold')];
    case 'forenoon-send': return [ask('desk', 'who'), ...(own.done.includes('who') ? walked === 'toni' ? say('hall', 'd3m-toni-0') : [...say('air', 'd3m-kofler-1'), ...say('hall', 'd3m-toni-cross', 'ladle')] : []), ask('desk', 'along')];
    case 'forenoon-way': return [{ on: 'arrived' }];
    case 'forenoon-door': return own.knocked ? [ask('door', 'sauna'), ...say('door', 'd3m-door-1'), { on: 'cloth-door' }, ...say('door', walked === 'toni' ? 'd3m-walk-toni' : 'd3m-walk-kofler')] : [];
    case 'forenoon-back': return [{ on: 'home' }];
    case 'forenoon-cloths': return [{ on: 'cloths' }, ...say('yard', 'd3m-gerti-0'), ...say('air', 'd3m-end-0'), ...say('yard', 'd3m-end-1')];
    default: return []; // the talk key is the next step
  }
}
/** Where a beat that only happens has to happen. `report` is none: it waits for the talk key. */
const PLACE_OF: Partial<Record<string, ForenoonSpot | 'air'>> = { arrived: 'door', home: 'yard', report: 'air' };
/** The scene after the last beat. The others go on by themselves: talk key, hands, the end. */
const THEN: Partial<Record<ForenoonState, ForenoonState>> = { 'forenoon-low': 'forenoon-why', 'forenoon-why': 'forenoon-note', 'forenoon-note': 'forenoon-tell', 'forenoon-call': 'forenoon-again', 'forenoon-early': 'forenoon-light', 'forenoon-light': 'forenoon-send', 'forenoon-send': 'forenoon-way', 'forenoon-way': 'forenoon-door', 'forenoon-back': 'forenoon-cloths' };
const WALK = 12 /* minutes there or back */, EARLY = 14 /* seconds until she calls, if the player does not */, HEARD = 0.15 /* quality on PMR */;

/** The announcement, as the player says it. */
export const announcement = (chosen: readonly Sentence[]) => [CALL.begin, NOTE.fixed, ...ALL_SENTENCES.filter((k) => chosen.includes(k)).map((k) => SENTENCES[k][heating()]), CALL.cloth].join(' ');

/** What has to be in it when the player says it himself: the fixed sentence, the two that were chosen, and the white cloth. Jakob asks once for the first one that is missing. */
export const toSay = (chosen: readonly Sentence[]): SayingPart[] => [
  { id: 'cooker', ...TELL.cooker, text: NOTE.fixed, want: 'off' }, ...ALL_SENTENCES.filter((k) => chosen.includes(k)).map((k) => ({ id: k, label: TELL[k].label, ask: k === 'heat' ? TELL.heat.ask[heating()] : TELL[k].ask, text: SENTENCES[k][heating()], ...(k === 'heat' ? { want: 'off' } : k === 'lamp' ? { want: 'on' } : {}) })),
  { id: 'cloth', ...TELL.cloth, want: 'white' },
];

/** Who is stuck in the lift, when the player passes it on himself. */
export const toReport = (): SayingPart[] => [{ id: 'count', ...REPORT.count, want: 'two' }, { id: 'lift', ...REPORT.lift, want: 'stuck' }, { id: 'where', ...REPORT.where, want: 'right' }];

export type Field = 'spital' | 'linden' | 'sonnwend' | 'west' | 'mitte';
export type FieldSays = 'open' | 'ready' | 'fine' | 'notYet' | 'silent' | 'power' | 'cloths' | 'last';
const PLAN_FROM = FORENOON_STATES.indexOf('forenoon-call');
/** Vera's plan with the five fields, null as long as nobody has reported. */
export function planOf(state: ForenoonState, own: ForenoonOwn): Record<Field, FieldSays> | null {
  if (FORENOON_STATES.indexOf(state) < PLAN_FROM) return null; const done = (n: string) => own.done.includes(n);
  return {
    spital: done('spital-lit') ? 'power' : done('d3m-spital-0') ? 'ready' : 'open', linden: done('cloths') ? 'cloths' : done('static') ? 'silent' : 'open',
    sonnwend: done('d3m-petek-2') ? 'ready' : done('fine') ? 'fine' : 'open', west: done('west') ? 'ready' : done('westPoor') ? 'notYet' : 'open', mitte: 'last',
  };
}

/** Everything that is said in passing, by its name. A line stays on the list until it was heard, also when a map or a menu comes in between. */
function asides(): Record<string, () => AsideLine> {
  const spoken = Object.entries(SAY).map(([id, l]): [string, () => AsideLine] => [id, () => ({ speaker: (l.radio ? AIR : NAMES)[l.who], text: l.text, keep: true, ...(l.radio ? { signal: true } : {}) })]);
  const read = Object.entries(TEXTS).map(([id, l]): [string, () => AsideLine] => [id, () => ({ text: l.text, ...(l.speaker ? { speaker: l.speaker } : {}), quiet: true, keep: true, ...(l.mesh ? { tone: 'message' as const } : {}) })]);
  return { ...Object.fromEntries(spoken), ...Object.fromEntries(read), 'note-fixed': () => ({ speaker: NOTE.head, text: NOTE.fixed, quiet: true, keep: true }), 'note-last': () => ({ speaker: NOTE.head, text: NOTE.last, quiet: true, keep: true }) };
}

export function createForenoon(api: SectionApi<ForenoonSpot>) {
  let kit!: OwnKit; const own = () => kit.s.own, done = (...names: string[]) => { for (const n of names) if (!own().done.includes(n)) own().done.push(n); };
  const beat = () => beatsOf(kit.s.state, own(), kit.s.memory).find((b) => !own().done.includes(nameOf(b))), heard = () => (api.signal?.() ?? 1) >= HEARD;
  const whereOf = (b: Beat): ForenoonSpot | 'air' | null => ('on' in b ? PLACE_OF[b.on] ?? null : b.at);
  /** What the announcement leaves out has consequences later, so all four are written down. */
  function remember() { const m: AnswersOf<'forenoon'> = kit.s.memory.forenoon; for (const k of ALL_SENTENCES) m[k] = own().chosen.includes(k); }
  /** The next step is to pass on what Petek has said. */
  const reporting = () => { const b = beat(); return !!b && 'on' in b && b.on === 'report'; }, reportHint = () => (kit.s.mode === 'pmr' ? REPORT.hint : `${REPORT.wrong} ${REPORT.hint}`);
  /** Something happens without words. The stage sees it in `done`. */
  const happens: Record<string, () => void> = { arrived: () => kit.pass(WALK), home: () => kit.pass(WALK) };
  function goOn() {
    const { state } = kit.s, b = beat();
    if (!b) { const next = THEN[state]; if (next) { kit.enter(next); if (next === 'forenoon-again') kit.after(EARLY, 'early'); } else if (state === 'forenoon-cooker' && own().grips > 1) kit.enter('forenoon-call'); else if (state === 'forenoon-door' && own().knocked) kit.enter('forenoon-back'); else if (state === 'forenoon-cloths') kit.end(); return; }
    if (reporting()) return; const at = whereOf(b); if (at === 'air') { if (!heard()) return; if (kit.s.mode !== 'pmr') { kit.exchange.tune('pmr'); kit.radio(); } } else if (at && !('ask' in b) && (!kit.near(at) || !(api.ready?.() ?? true))) return;
    if ('ask' in b) { kit.say(b.ask === 'lift' && api.speaks?.('d3m-lift') ? 'liftSay' : b.ask); return; } done(nameOf(b)); if ('say' in b) kit.aside(b.say); else happens[b.on]?.();
  }
  const answered = (id: ForenoonDialog, more?: () => void) => () => { done(id); more?.(); };
  const section = createSection({
    part: 'forenoon', states: FORENOON_STATES, begins: BEGINS, dialogs: DIALOGS, say: SAY, places: PLACES, asides: asides(),
    tension: { 'forenoon-low': 0.15, 'forenoon-why': 0.1, 'forenoon-note': 0.1, 'forenoon-tell': 0.2, 'forenoon-cooker': 0.1, 'forenoon-call': 0.25, 'forenoon-again': 0.35, 'forenoon-early': 0.6, 'forenoon-light': 0.45, 'forenoon-send': 0.15, 'forenoon-way': 0.1, 'forenoon-door': 0.1, 'forenoon-back': 0.1, 'forenoon-cloths': 0.1 },
    person: { talk: 'hall', mine: 'hall', minePlug: 'hall', when: 'hall', choose: 'desk', enough: 'desk', noYes: 'desk', who: 'desk', along: 'desk', sauna: 'door' },
    own: (): ForenoonOwn => ({ done: [], chosen: [], settled: false, four: false, easy: false, grips: 0, knocked: false }),
    fits: (o) => Array.isArray(o.done) && Array.isArray(o.chosen) && o.chosen.length < 3 && o.chosen.every((k) => ALL_SENTENCES.includes(k)) && typeof o.grips === 'number',
    story: (k: OwnKit) => {
      kit = k; const goal = (state: ForenoonState, at?: ForenoonSpot) => () => { const b = beat(), air = b ? whereOf(b) === 'air' : state === 'forenoon-tell' || state === 'forenoon-again'; /* what comes next comes by radio, or goes out */ if (air && !heard()) return { text: WEAK, at: 'desk' as const }; return { text: reporting() ? REPORT.goal : GOALS[state], ...(at ? { at } : {}) }; };
      return {
        begin() { kit.enter('forenoon-low'); },
        goals: {
          'forenoon-low': goal('forenoon-low'), 'forenoon-why': goal('forenoon-why'), 'forenoon-note': goal('forenoon-note', 'desk'), 'forenoon-tell': goal('forenoon-tell'), 'forenoon-cooker': goal('forenoon-cooker', 'kitchen'), 'forenoon-call': goal('forenoon-call'), 'forenoon-again': goal('forenoon-again'), 'forenoon-early': goal('forenoon-early'),
          'forenoon-light': goal('forenoon-light'), 'forenoon-send': goal('forenoon-send'), 'forenoon-way': goal('forenoon-way', 'door'), 'forenoon-door': goal('forenoon-door', 'door'), 'forenoon-back': goal('forenoon-back', 'yard'), 'forenoon-cloths': goal('forenoon-cloths'),
        },
        places: goOn,
        /** Lines and ways lead the player there; windows do it by themselves (person). */
        awaits() { const b = beat(), at = b && !('ask' in b) ? whereOf(b) : null; return at && at !== 'air' && !kit.near(at) ? at : null; },
        key() { const { state } = kit.s; if (reporting()) return { hint: reportHint(), says: REPORT.says, say: { id: 'd3m-lift', lost: REPORT.lost, parts: toReport() } }; return state === 'forenoon-tell' ? { hint: kit.s.mode === 'pmr' ? KEYS.tell : `${KEYS.wrong} ${KEYS.tell}`, says: announcement(own().chosen), say: { id: 'd3m-announce', lost: TELL.lost, parts: toSay(own().chosen) } } : state === 'forenoon-again' ? api.speaks?.('gerti') ? { hint: `${KEYS.again} ${KEYS.like} ${KEYS.linden}`, says: KEYS.linden, listens: KEYS.silence, ...(kit.s.mode === 'pmr' ? { free: true as const } : {}) } : { hint: KEYS.again, says: KEYS.linden } : null; },
        hailed(mode) {
          const { state } = kit.s; if (mode !== 'pmr' || !heard()) return false; if (reporting()) { done('report'); return true; }
          if (state === 'forenoon-tell') { remember(); kit.enter('forenoon-cooker'); return true; }
          if (state === 'forenoon-again') { kit.enter('forenoon-early'); return true; } return false;
        },
        job() {
          const { state } = kit.s; if (state === 'forenoon-door' && !own().knocked) return { text: WORK.knock, at: 'door', seconds: 0.5, done() { own().knocked = true; api.bus.emit('door:knock', { ...api.spot('door') }); } };
          if (state !== 'forenoon-cooker' || beat() || own().grips > 1) return null; return { text: own().grips ? WORK.knob : WORK.bowl, at: 'kitchen', seconds: 0.9, done() { own().grips++; } };
        },
        picks(id) {
          const rest = ALL_SENTENCES.filter((e) => !own().chosen.includes(e)).map((e) => ({ id: e as string, label: SENTENCES[e][heating()] })); return id === 'enough' ? [{ id: 'enough', label: CHOOSE.enough }, ...rest] : rest;
        },
        picked(dialog, id) { const o = own(); if (dialog === 'choose') { const k = ALL_SENTENCES.find((e) => e === id); if (k) o.chosen.push(k); return; } o.settled = true; o.four = id !== 'enough'; done('enough'); },
        told: { how: () => (own().chosen.length ? CHOOSE.second : CHOOSE.first), chosen: () => [NOTE.fixed, ...ALL_SENTENCES.filter((e) => own().chosen.includes(e)).map((e) => SENTENCES[e][heating()])].join(' ') },
        actions: {
          seen: answered('talk'), liftSent: answered('lift'), passOn: answered('lift', () => { own().report = true; kit.radio(reportHint()); }), plan: () => done(kit.s.memory.dawn.plugs ? 'minePlug' : 'mine'), lent: answered('when'), trusted: answered('doubt'),
          tooEasy: answered('fine', () => { own().easy = true; }), asked: answered('fine'), askedAgain: answered('noYes'), westDone: () => done(kit.s.memory.before.nodes === 'poor' ? 'westPoor' : 'west'),
          reported: () => done(kit.s.memory.before.nodes === 'poor' ? 'early' : 'earlyWest'), honest: answered('linden', () => { kit.s.memory.forenoon.linden = 'honest'; }), guess: answered('linden', () => { kit.s.memory.forenoon.linden = 'guess'; }),
          toni: answered('who', () => { kit.s.memory.forenoon.walked = 'toni'; }), kofler: answered('who', () => { kit.s.memory.forenoon.walked = 'kofler'; }), along: answered('along'), sauna: answered('sauna'),
          early() { if (kit.s.state !== 'forenoon-again') return; if (kit.s.tx.busy) kit.after(3, 'early'); /* he is calling or speaking, and nobody cuts him off: that ends in the same way */ else kit.enter('forenoon-early'); },
        },
      };
    },
  }, api);
  /** For the stage: the state of now, also after a reload. */
  return Object.defineProperty(section, 'now', { get: () => kit.s }) as typeof section & { readonly now: OwnKit['s'] };
}
