// Day three, section 3, afternoon, "Der Zeiger": what happens, without DOM and three.js. Texts: day3-afternoon-content.ts. The needle: day3-afternoon-needle.ts. Clock, radio, windows, save: day3-section.ts.
// The needle has no clock of its own: the seconds until it is still are the timer `still`, so a save holds them, and a menu or a skipped way changes nothing.
import { bySeason, climate } from '../core/climate.ts';
import { BEGINS, DIALOGS, GLASS, GOALS, LATER, NEEDLE, NOTES, PLACES, RADIO, SAY, STEPS, VOICES } from './day3-afternoon-content.ts';
import { DARK, FRIDGES, read, restOf, SETTLES, type Push, type Reading, type StepId } from './day3-afternoon-needle.ts';
import { createSection, heating, type SectionApi } from './day3-section.ts';
import type { AsideLine } from '../core/events.ts';
import type { Day3Memory } from './day3-memory.ts';
import type { Talk } from './types.ts';

/** One name for each scene; it begins with the name of the section. order: at the desk. way, hut: to the transformer. needle: four times "jetzt". drop: the request goes out. hold: the windows go dark. tremble: two people ask. back: the shop. */
export type AfternoonState3 = 'afternoon-order' | 'afternoon-way' | 'afternoon-hut' | 'afternoon-needle' | 'afternoon-drop' | 'afternoon-hold' | 'afternoon-tremble' | 'afternoon-back' | 'afternoon-hall' | 'afternoon-bars';
export type AfternoonAction3 = 'why' | 'because' | 'linden' | 'holds' | 'rudi' | 'lift' | 'liftSent' | 'west' | 'on' | 'lamps' | 'candle' | 'needle' | 'still' | 'drop' | 'mesh' | 'few' | 'calls' | 'tremble' | 'ask' | 'sink' | 'later' | 'back' | 'cash' | 'home' | 'boss' | 'beds' | 'resch' | 'paul' | 'bars' | 'ping' | 'bar' | 'phones' | 'quiet' | 'glow' | 'dark';
export type AfternoonSpot = keyof typeof PLACES;
/** What only this section needs in its save. */
export type AfternoonOwn = {
  /** The Linden and the Sonnwend quarter have power; the west has. */ lit: boolean; west: boolean; /** Somebody in the Zirbengasse has switched on a lamp. */ candle: boolean;
  /** Who has got his "jetzt", and who is next. */ done: StepId[]; pick: StepId; push: Push; /** How many seconds this push takes. */ all: number; /** The lamps went brown with it. */ brown: boolean;
  /** Too soon so far, all of them; pressed while the needle trembled, 2 at most. */ fast: number; pressed: number; /** The talk key glows, for a moment, at the very end. */ glow: boolean;
};
/** A quarter with power or without. seconds: until it is so. */
export type Wish = { on: boolean; seconds: number };
/** What the town should look like. Asked in every frame. */
export type Lights = {
  quarters: Record<'spital' | 'linden' | 'sonnwend' | 'west' | 'mitte', Wish>;
  /** Too little for everybody: how brown the lamps of the whole town are, 0..1, and those of the west alone. */ town: number; west: number;
  /** Share of the houses in the west that are down to one lamp: now, where it goes, and seconds until then. */ saving: { now: number; to: number; seconds: number };
  /** The Zirbengasse has power and sits by candlelight. */ candles: boolean;
};
/** What is on the screen while the needle matters. */
export type NeedleView = { reading: Reading; steps: { id: StepId; label: string; done: boolean; picked: boolean }[]; /** How far the request has come, 0..1, null: it is not on its way. */ spread: number | null };

/** The action key and the buttons of ui/day3-needle.ts: the next street, or a certain one. */
export const STREET_ID = 'd3:street';
/** Seconds until all houses are down to one lamp, by the nodes of day two: in one breath, or from box to box. */
export const SPREAD = { good: 9, medium: 15, poor: 19 };
const STATES: AfternoonState3[] = ['afternoon-order', 'afternoon-way', 'afternoon-hut', 'afternoon-needle', 'afternoon-drop', 'afternoon-hold', 'afternoon-tremble', 'afternoon-back', 'afternoon-hall', 'afternoon-bars'];
const BROWN = 3.4, ALMOST = 0.6, SHADE = 0.35, DEEP = 0.6; // seconds the lamps are brown; so near to still is still; how brown: the power station has failed, and too soon
const LONGER = 4, TWICE = 2, AT_HER = 9; // seconds more for whoever pressed the key, and how often; metres in which she is heard without a radio
export const nodesOf = (m: Day3Memory) => m.before.nodes ?? 'good';

const line = (id: string, speaker: string, more: Partial<AsideLine> = {}) => (): AsideLine => ({ text: SAY[id].text, speaker, voice: SAY[id].who, keep: true, ...(SAY[id].radio ? { signal: true } : {}), ...more });
/** She stands beside the player, or he has walked off and hears her on the radio. */
const both = (name: string, id: string, now = false) => ({ [name]: line(id, VOICES.strom, { now }), [`${name}Air`]: line(id, VOICES.stromAir, { now, signal: true }) });

export function createAfternoon3(api: SectionApi<AfternoonSpot>) {
  let needle!: () => NeedleView | null, lights!: () => Lights; // set by story() below
  const section = createSection({
    part: 'afternoon', states: STATES, begins: BEGINS, dialogs: DIALOGS as Record<keyof typeof DIALOGS, Talk<AfternoonAction3>>, say: SAY, places: PLACES,
    tension: { 'afternoon-order': 0.1, 'afternoon-way': 0.15, 'afternoon-hut': 0.2, 'afternoon-needle': 0.35, 'afternoon-drop': 0.8, 'afternoon-hold': 0.7, 'afternoon-tremble': 0.9, 'afternoon-back': 0.1, 'afternoon-hall': 0.1, 'afternoon-bars': 0.05 },
    person: { why: 'desk', because: 'desk', hut: 'hut', hutThumb: 'hut', cat: 'hut', heat: 'hut', stands: 'hut', drop: 'hut', polite: 'hut', shop: 'shop', cash: 'shop', map: 'desk', boss: 'boss', bar: 'desk' },
    asides: {
      wait0: line('d3a-wait-0', VOICES.school), wait1: line('d3a-wait-1', VOICES.kofler), ...both('calm', 'd3a-calm'), ...both('fast0', 'd3a-fast-0', true), ...both('fast1', 'd3a-fast-1', true),
      node: () => ({ text: NOTES.node, quiet: true, keep: true }), drop2: line('d3a-drop-2', VOICES.kofler), niko: line('d3a-drop-niko', VOICES.niko), ask0: line('d3a-drop-ask-0', VOICES.school), ask1: line('d3a-drop-ask-1', VOICES.pine),
      pressed: () => ({ text: NOTES.pressed, quiet: true, keep: true, now: true }), ...both('drop3', 'd3a-drop-3'), end1: line('d3a-end-1', VOICES.stromAir),
    },
    own: (): AfternoonOwn => ({ lit: false, west: false, candle: false, done: [], pick: 'school', push: 'still', all: 0, brown: false, fast: 0, pressed: 0, glow: false }),
    fits: (own) => Array.isArray(own.done) && own.done.every((id) => id in STEPS) && own.pick in STEPS && ['still', 'up', 'gone', 'red'].includes(own.push) && [own.all, own.fast, own.pressed].every((n) => typeof n === 'number'),
    story(kit) {
      const { say, enter, after, exchange } = kit, own = () => kit.s.own, was = () => kit.s.memory, at = (...states: AfternoonState3[]) => states.includes(kit.s.state);
      const left = (action: AfternoonAction3) => kit.s.timers.find((t) => t.action === action)?.t ?? 0;
      const again = (seconds: number, action: AfternoonAction3) => { kit.s.timers = kit.s.timers.filter((t) => t.action !== action); after(seconds, action); };
      const rest = () => restOf(own().done.length, !was().forenoon.heat && !own().done.length), reading = () => read(own().push, left('still'), own().all, rest());
      function push(kind: Push, seconds: number, brown = false) { Object.assign(own(), { push: kind, all: seconds, brown }); if (seconds) again(seconds, 'still'); }
      /** Streets that still wait for their "jetzt"; the heating only when all fridges run. */
      const open = (): StepId[] => { const fridges = FRIDGES.filter((id) => !own().done.includes(id)); return fridges.length ? fridges : own().done.includes('heat') ? [] : ['heat']; };
      const her = (name: 'calm' | 'fast0' | 'fast1' | 'drop3') => (kit.near('hut', AT_HER) ? name : `${name}Air`);
      /** She has said it once already; the third time it is only the reminder. */
      const repeat = () => api.bus.emit('aside:say', { lines: [line('d3a-fast-0', kit.near('hut', AT_HER) ? VOICES.strom : VOICES.stromAir, { now: true })()] });
      function now() {
        const o = own();
        if (o.push !== 'still' && left('still') > ALMOST) { // too soon
          o.fast++; if (o.fast === 2) { o.done = []; o.pick = 'school'; push('gone', SETTLES.gone); kit.aside(her('fast1')); api.bus.emit('sound:play', { name: 'clack', at: api.spot('hut') }); return; }
          push('up', SETTLES.again, true); if (o.fast === 1) kit.aside(her('fast0')); else repeat(); return;
        }
        if (!open().length) return; o.done.push(o.pick); push('up', o.pick === 'heat' ? SETTLES.heat : SETTLES.step); api.bus.emit('sound:play', { name: 'fridges', at: api.spot('hut') });
        if (open().length) o.pick = open()[0]; if (o.done.length === 1) kit.aside('wait0'); if (o.done.length === 3) kit.aside('wait1');
      }
      const lift = () => !was().forenoon.lift, thumb = () => nodesOf(was()) === 'poor';
      const pmr = () => kit.s.mode === 'pmr' || exchange.tune('pmr') !== null; // false: the player is just sending, the call waits
      needle = () => {
        if (!own().west || at('afternoon-back', 'afternoon-hall', 'afternoon-bars') || kit.s.over) return null; const o = own(), steps: StepId[] = [...FRIDGES, 'heat'];
        return { reading: reading(), steps: at('afternoon-needle') ? steps.map((id) => ({ id, label: STEPS[id][heating()], done: o.done.includes(id), picked: o.pick === id && open().includes(id) })) : [], spread: at('afternoon-hold') ? 1 - left('tremble') / SPREAD[nodesOf(was())] : at('afternoon-tremble') ? 1 : null };
      };
      lights = () => {
        const o = own(), on = (seconds = 8): Wish => ({ on: true, seconds }), off: Wish = { on: false, seconds: 0 }, age = o.all - left('still'), hold = at('afternoon-hold'), tremble = at('afternoon-tremble'), wait = left('tremble');
        const short = at('afternoon-drop') || hold || (tremble && !o.all), one = 1 - 0.08 * o.pressed; // until the needle sinks; whoever hears an answer switches a second lamp on
        return {
          quarters: { spital: on(), linden: o.lit ? on() : off, sonnwend: o.lit ? on(14) : off, west: !o.west || (o.push === 'gone' && age < DARK) ? off : on(), mitte: off },
          town: short ? SHADE : 0, west: at('afternoon-needle') && o.brown && o.push === 'up' && age < BROWN ? DEEP : 0,
          saving: hold ? { now: Math.max(0, 1 - wait / SPREAD[nodesOf(was())]), to: 1, seconds: wait } : tremble ? { now: one, to: one, seconds: 1.5 } : { now: 0, to: 0, seconds: 15 },
          candles: o.west && !was().forenoon.lamp && !o.candle,
        };
      };
      const step = () => { const o = own(), list = open(); if (list.length > 1) o.pick = list[(list.indexOf(o.pick) + 1) % list.length]; };
      kit.on('player:interact', ({ id }) => { if (!at('afternoon-needle')) return; if (id === STREET_ID) step(); else { const to = open().find((e) => id === `${STREET_ID}:${e}`); if (!to) return; own().pick = to; } kit.radio(NEEDLE.hint); });
      return {
        begin() { enter('afternoon-order'); say('order'); },
        goals: {
          'afternoon-order': () => ({ text: GOALS.order, at: 'desk' }), 'afternoon-way': () => ({ text: GOALS.way, at: 'hut' }), 'afternoon-hut': () => ({ text: GOALS.hut, at: 'hut' }),
          'afternoon-needle': () => ({ text: reading().mood === 'still' ? GOALS.now : GOALS.wait, at: 'hut' }), 'afternoon-drop': () => ({ text: GOALS.drop, at: 'hut' }), 'afternoon-hold': () => ({ text: GOALS.hold, at: 'hut' }), 'afternoon-tremble': () => ({ text: GOALS.wait, at: 'hut' }),
          'afternoon-back': () => ({ text: GOALS.back, at: 'shop' }), 'afternoon-hall': () => ({ text: GOALS.hall, at: 'desk' }), 'afternoon-bars': () => ({ text: GOALS.order, at: 'desk' }),
        },
        key() {
          const o = own(); if (at('afternoon-needle') && open().length) return { hint: NEEDLE.hint, says: `„${STEPS[o.pick][heating()]}“` };
          if (at('afternoon-drop') && !kit.s.waits.length) return { hint: RADIO.ask, says: `${RADIO.ask} …` };
          if (at('afternoon-tremble') && left('sink') > 0) return { hint: o.pressed < TWICE ? RADIO.want : RADIO.crackle, says: RADIO.here };
          return at('afternoon-bars') && o.glow ? { hint: RADIO.crackle, says: RADIO.here } : null;
        },
        hailed(mode) {
          if (at('afternoon-needle') && mode === 'pmr' && (open().length || own().push !== 'still')) { now(); return true; }
          if (at('afternoon-drop') && mode === 'mesh' && !kit.s.waits.length) { enter('afternoon-hold'); after(SPREAD[nodesOf(was())], 'tremble'); after(3, 'calls'); return true; }
          if (at('afternoon-tremble') && mode === 'pmr' && left('sink') > 0) { const o = own(); if (o.pressed < TWICE) { o.pressed++; again(left('sink') + LONGER, 'sink'); if (o.pressed === 1) kit.aside('pressed'); } return true; }
          return false;
        },
        /** She speaks while the needle sinks for the second time. */
        places() { if (at('afternoon-needle') && own().done.length === 2 && own().push === 'up' && !kit.s.told.includes('calm') && !kit.s.told.includes('calmAir')) kit.aside(her('calm')); },
        told: { glass: () => GLASS[was().before.first] },
        actions: {
          why() { say('why'); }, because() { say('because'); }, linden() { say(was().forenoon.walked === 'toni' ? 'lindenToni' : 'lindenKofler'); },
          holds() { own().lit = true; say('holds'); }, rudi() { say(lift() ? 'rudiLift' : 'rudi'); }, lift() { say('lift'); }, liftSent() { say('liftSent'); },
          west() { enter('afternoon-way'); say(thumb() ? 'hutThumb' : 'hut'); },
          on() { const early = !was().forenoon.heat; own().west = true; enter('afternoon-hut'); api.bus.emit('sound:play', { name: 'clack', at: api.spot('hut') }); if (early) push('up', SETTLES.start); say(early ? 'heat' : 'cat'); },
          lamps() { if (was().forenoon.lamp) this.needle(); else say('lamp'); }, candle() { own().candle = true; say('candle'); },
          needle() { pmr(); enter('afternoon-needle'); },
          still() { const o = own(); if (o.push === 'red') { o.push = 'still'; say('polite'); return; } o.push = 'still'; o.brown = false; if (at('afternoon-needle') && !open().length) { was().afternoon.hasty = o.fast > 1 ? 2 : o.fast > 0 ? 1 : 0; say('stands'); } },
          drop() { push('red', 0); enter('afternoon-drop'); say('drop'); }, few() { say('few'); }, mesh() { exchange.tune('mesh'); kit.radio(RADIO.ask); kit.aside('node'); },
          calls() { if (!pmr()) { after(0.5, 'calls'); return; } kit.aside('drop2'); if (nodesOf(was()) !== 'good') kit.aside('niko'); },
          tremble() { if (kit.s.tx.busy || left('calls') > 0) { after(0.5, 'tremble'); return; } pmr(); enter('afternoon-tremble'); after(1, 'ask'); after(9, 'sink'); },
          ask() { kit.aside('ask0'); kit.aside('ask1'); },
          /** Not before both have been heard, and not while he answers them. */ sink() { if (kit.s.tx.busy || api.busy?.()) { after(0.5, 'sink'); return; } was().afternoon.rescue = own().pressed ? 'pressed' : 'waited'; push('red', SETTLES.red); kit.aside(her('drop3')); },
          later() { enter('afternoon-back'); kit.pass(Math.max(0, bySeason(LATER) - climate.start - (kit.s.elapsed * 6) / 60)); say('later'); }, back() { say('shop'); }, cash() { say('cash'); },
          home() { enter('afternoon-hall'); say('map'); }, boss() { say('boss'); }, beds() { pmr(); say('beds'); }, resch() { say('resch'); }, paul() { say('paul'); },
          bars() { enter('afternoon-bars'); after(1.5, 'ping'); }, ping() { api.bus.emit('sound:play', { name: 'pings', at: api.spot('desk') }); after(2.6, 'bar'); }, /** The first ping is heard alone. */ bar() { say('bar'); }, phones() { say('phones'); },
          quiet() { pmr(); kit.aside('end1'); after(2, 'glow'); }, /** The line was heard to its end; the hand goes up, and it is dark. */ glow() { if (api.busy?.()) { after(0.3, 'glow'); return; } own().glow = true; kit.radio(RADIO.crackle); after(1.2, 'dark'); }, dark() { kit.end(); },
        },
      };
    },
  }, api);
  return Object.assign(section, { needle: () => needle(), lights: () => lights() });
}
