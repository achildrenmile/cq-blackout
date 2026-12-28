// Day three: which quarter has power, and what that looks like second by second. Pure: city, lamps and signs read the numbers in `supply`, a save reads snapshot(). Only day three may import this.
import { AREAS, QUARTERS, STREETS, type Area, type Quarter, type Street } from './day3-quarters.ts';

/** tooMuch: comes on, the lamps go brown and flicker, then the protection cuts out and it is dark again. */
export type Supply = 'on' | 'off' | 'tooMuch';
/** What the Leuchtturm hangs on. none: the moment at zero. */
export type House = 'generator' | 'none' | 'mains';
/** One quarter or the whole town. */
export type Where = Quarter | 'all';
/** The numbers for the shaders. front: share of the houses whose turn has come; level: voltage 0..1, lamps get brown below 1; shake: how much they flicker; band: how long a house takes to come on, as a share of all; saving: share of the houses that are down to one lamp. */
export type Look = { front: number; level: number; shake: number; band: number; saving: number };
export type PowerSave = { quarters: Record<Quarter, 'on' | 'off'>; saving: Record<Quarter, number>; streets: Record<Street, boolean>; candles: boolean; house: House; engine: boolean };
type State = { want: Supply; t: number; span: number; from: number; look: Look; sag: Glide; saving: Glide };
/** A number on its way to another one. */
type Glide = { now: number; from: number; to: number; t: number; span: number };
export type Grid = ReturnType<typeof createGrid>;

const STRIKE = 0.9; // seconds from the first flash of a house to steady light
const SURGE = 0.3, SAG = 0.8; // of the time of tooMuch: everybody switches on, then the voltage goes down, then it flickers until it is gone
const DEEP = 0.62; // how much voltage is missing when the lamps are as brown as they get
const step = (a: number, b: number, k: number) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); };
const fixed = (on: boolean): Look => ({ front: +on, level: 1, shake: 0, band: 0, saving: 0 });
const still = (now: number): Glide => ({ now, from: now, to: now, t: 1, span: 0 });
/** The same wish again changes nothing, so a story may ask in every frame. */
function send(g: Glide, to: number, seconds: number) { const k = Math.min(1, Math.max(0, to)); if (k !== g.to) Object.assign(g, { from: g.now, to: k, t: 0, span: seconds }); if (!seconds) Object.assign(g, still(k)); }
function glide(g: Glide, dt: number) { if (g.t >= g.span) { g.now = g.to; return; } g.t += dt; g.now = g.t >= g.span ? g.to : g.from + (g.to - g.from) * (g.t / g.span); }
const share = (v: unknown) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : 0);

export function createGrid() {
  const state = Object.fromEntries(QUARTERS.map((q) => [q, { want: 'off', t: 1, span: 0, from: 0, look: fixed(false), sag: still(0), saving: still(0) }])) as unknown as Record<Quarter, State>;
  const lamps = still(1), open = Object.fromEntries(STREETS.map((s) => [s, still(1)])) as Record<Street, Glide>; let house: House = 'generator', engine = true; // lamps: share of the houses of the Zirbengasse that have one switched on
  const each = (w: Where) => (w === 'all' ? QUARTERS : [w]);
  /** The numbers t seconds after set(). */
  function lookAt({ want, t, span, from, sag, saving }: State): Look {
    const low = 1 - DEEP * sag.now, base = { shake: 0, band: 0, saving: saving.now };
    if (t >= span) return { ...base, front: +(want === 'on'), level: low }; const k = t / span;
    if (want === 'on') return { ...base, front: from + (1 - from) * k, level: low, band: Math.min(0.5, STRIKE / span) };
    if (want === 'off') return { ...base, front: from * (1 - k), level: low };
    return { ...base, front: from + (1 - from) * step(0, SURGE, k), level: Math.min(low, 1 - DEEP * step(SURGE * 0.8, SAG, k) - 0.2 * step(SAG, 1, k)), shake: step(SURGE, SAG, k), band: Math.min(0.5, STRIKE / (span * SURGE)) };
  }
  const show = (s: State) => { s.look = lookAt(s); if (!s.look.front && s.want !== 'on' && s.t >= s.span) s.sag = still(0); }; // where it is dark nothing is brown, and the next light starts bright
  return {
    /** seconds: until the last house has light, or until everything is dark again; 0 at once. Asking again for the same one does nothing. */
    set(where: Where, want: Supply, seconds = want === 'off' ? 0 : 8) {
      for (const q of each(where)) { const s = state[q]; if (want === s.want && (want !== 'tooMuch' || s.t < s.span)) { if (!seconds) { s.t = s.span; show(s); } continue; } Object.assign(s, { want, t: 0, span: seconds, from: s.look.front }); show(s); }
    },
    /** Too little voltage as long as it lasts. depth 0 none .. 1 as brown as it gets; seconds until it is there. Dark ends it. */
    sag(where: Where, depth: number, seconds = 1.5) { for (const q of each(where)) { send(state[q].sag, depth, seconds); show(state[q]); } },
    /** The people switch off themselves: share of the houses, 0..1, that keep one lamp only, one after the other; back to 0 the windows come on again the same way. Street lamps stay. */
    saving(where: Where, k: number, seconds = 20) { for (const q of each(where)) { send(state[q].saving, k, seconds); show(state[q]); } },
    /** Holds a street of the west back, or lets it come on, house by house and lamp by lamp. What is switched on here has light as soon as the west has power. */
    street(name: Street, on: boolean, seconds = on ? 5 : 0) { send(open[name], +on, seconds); },
    /** The Zirbengasse has power but no lamp switched on; false: they switch one on, house by house. */
    candles(on: boolean, seconds = on ? 0 : 5) { send(lamps, on ? 0 : 1, seconds); },
    /** What the quarter is at now. tooMuch only until it has cut out. */
    now: (quarter: Quarter): Supply => { const s = state[quarter]; return s.want === 'tooMuch' && s.t >= s.span ? 'off' : s.want; },
    /** Nothing changes there any more. */
    steady: (quarter: Quarter) => { const s = state[quarter]; return [s, s.sag, s.saving].every((g) => g.t >= g.span); },
    /** Share of the light that burns there, 0..1. */
    lit: (quarter: Quarter) => { const l = state[quarter].look; return l.front * l.level * (1 - 0.4 * l.shake) * (1 - 0.35 * l.saving); },
    get house() { return house; }, set house(h) { house = h; }, get engine() { return engine; }, set engine(on) { engine = on; },
    /** What really feeds the house: a switch on the generator is no use when that stands still. */
    get feed(): House { return house === 'generator' && !engine ? 'none' : house; },
    /** For the shaders. */
    look(area: Area): Look { const street = STREETS.find((s) => area === s || area === `${s} lamps`); if (street) { const l = state.west.look, k = Math.min(open[street].now, area === 'zirbengasse' ? lamps.now : 1); return k >= 1 ? l : { ...l, front: Math.min(l.front, k), band: Math.max(l.band, 0.1) }; }
      return area === 'upper' ? fixed(false) : area === 'house' ? fixed(house === 'mains') : state[area as Quarter].look; },
    /** In the order of AREAS. */
    looks() { return AREAS.map((a) => this.look(a)); },
    update(dt: number) { glide(lamps, dt); for (const s of STREETS) glide(open[s], dt); for (const q of QUARTERS) { const s = state[q]; glide(s.sag, dt); glide(s.saving, dt); if (s.t < s.span) s.t += dt; show(s); } },
    /** A quarter that is just falling dark is saved as dark, one that is saving as far as it was asked to; brown lamps are a moment and not saved. */
    snapshot(): PowerSave { return { quarters: Object.fromEntries(QUARTERS.map((q) => [q, state[q].want === 'on' ? 'on' : 'off'])) as PowerSave['quarters'], saving: Object.fromEntries(QUARTERS.map((q) => [q, state[q].saving.to])) as PowerSave['saving'], streets: Object.fromEntries(STREETS.map((s) => [s, open[s].to === 1])) as PowerSave['streets'], candles: lamps.to === 0, house, engine }; },
    /** At once, without coming on again. A save may be old or changed by somebody: what is not known is dark. */
    restore(save: Partial<PowerSave> | null | undefined) {
      for (const q of QUARTERS) { const s = state[q]; Object.assign(s, { want: save?.quarters?.[q] === 'on' ? 'on' : 'off', t: 1, span: 0, from: 0, sag: still(0), saving: still(share(save?.saving?.[q])) }); show(s); }
      for (const s of STREETS) Object.assign(open[s], still(save?.streets?.[s] === false ? 0 : 1));
      Object.assign(lamps, still(save?.candles === true ? 0 : 1)); house = save?.house === 'mains' || save?.house === 'none' ? save.house : 'generator'; engine = typeof save?.engine === 'boolean' ? save.engine : house === 'generator';
    },
  };
}
