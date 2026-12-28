// Day three: which quarter has power, and what that looks like second by second. Pure: city, lamps and signs read the numbers in `supply`, a save reads snapshot(). Only day three may import this.
import { AREAS, QUARTERS, type Area, type Quarter } from './day3-quarters.ts';

/** tooMuch: comes on, the lamps go brown and flicker, then the protection cuts out and it is dark again. */
export type Supply = 'on' | 'off' | 'tooMuch';
/** What the Leuchtturm hangs on. none: the moment at zero. */
export type House = 'generator' | 'none' | 'mains';
/** The numbers for the shaders. front: share of the houses whose turn has come; level: voltage 0..1, lamps get brown below 1; shake: how much they flicker; band: how long a house takes to come on, as a share of all. */
export type Look = { front: number; level: number; shake: number; band: number };
export type PowerSave = { quarters: Record<Quarter, 'on' | 'off'>; house: House };
type State = { want: Supply; t: number; span: number; from: number; look: Look };
export type Grid = ReturnType<typeof createGrid>;

const STRIKE = 0.9; // seconds from the first flash of a house to steady light
const SURGE = 0.3, SAG = 0.8; // of the time of tooMuch: everybody switches on, then the voltage goes down, then it flickers until it is gone
const step = (a: number, b: number, k: number) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); };
const fixed = (on: boolean): Look => ({ front: +on, level: 1, shake: 0, band: 0 });

export function createGrid() {
  const state = Object.fromEntries(QUARTERS.map((q) => [q, { want: 'off', t: 1, span: 0, from: 0, look: fixed(false) }])) as Record<Quarter, State>;
  let house: House = 'generator';
  /** The numbers t seconds after set(). */
  function lookAt({ want, t, span, from }: State): Look {
    if (t >= span) return fixed(want === 'on'); const k = t / span;
    if (want === 'on') return { front: from + (1 - from) * k, level: 1, shake: 0, band: Math.min(0.5, STRIKE / span) };
    if (want === 'off') return { front: from * (1 - k), level: 1, shake: 0, band: 0 };
    return { front: from + (1 - from) * step(0, SURGE, k), level: 1 - 0.62 * step(SURGE * 0.8, SAG, k) - 0.2 * step(SAG, 1, k), shake: step(SURGE, SAG, k), band: Math.min(0.5, STRIKE / (span * SURGE)) };
  }
  return {
    /** seconds: until the last house has light, or until everything is dark again; 0 at once. Asking again for the same one does nothing, so a story may ask in every frame. */
    set(quarter: Quarter, want: Supply, seconds = want === 'off' ? 0 : 8) {
      const s = state[quarter]; if (want === s.want && (want !== 'tooMuch' || s.t < s.span)) { if (!seconds) { s.t = s.span; s.look = lookAt(s); } return; }
      Object.assign(s, { want, t: 0, span: seconds, from: s.look.front }); s.look = lookAt(s);
    },
    /** What the quarter is at now. tooMuch only until it has cut out. */
    now: (quarter: Quarter): Supply => { const s = state[quarter]; return s.want === 'tooMuch' && s.t >= s.span ? 'off' : s.want; },
    /** Nothing changes there any more. */
    steady: (quarter: Quarter) => state[quarter].t >= state[quarter].span,
    /** Share of the houses with light, 0..1. */
    lit: (quarter: Quarter) => { const l = state[quarter].look; return l.front * l.level * (1 - 0.4 * l.shake); },
    get house() { return house; }, set house(h) { house = h; },
    /** For the shaders, in the order of AREAS. */
    look(area: Area): Look { return area === 'upper' ? fixed(false) : area === 'house' ? fixed(house === 'mains') : state[area].look; },
    looks() { return AREAS.map((a) => this.look(a)); },
    update(dt: number) { for (const q of QUARTERS) { const s = state[q]; if (s.t >= s.span) { if (s.look.band) s.look = lookAt(s); continue; } s.t += dt; s.look = lookAt(s); } },
    /** A quarter that is just falling dark is saved as dark. */
    snapshot(): PowerSave { return { quarters: Object.fromEntries(QUARTERS.map((q) => [q, state[q].want === 'on' ? 'on' : 'off'])) as PowerSave['quarters'], house }; },
    /** At once, without coming on again. A save may be old or changed by somebody: what is not known is dark. */
    restore(save: Partial<PowerSave> | null | undefined) { for (const q of QUARTERS) { const on = save?.quarters?.[q] === 'on'; Object.assign(state[q], { want: on ? 'on' : 'off', t: 1, span: 0, from: 0, look: fixed(on) }); } house = save?.house === 'mains' || save?.house === 'none' ? save.house : 'generator'; },
  };
}
