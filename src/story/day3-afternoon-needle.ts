// The needle of day three: how high it stands, and whether it is still. Pure: it only knows how it was pushed and how many seconds are left until it is still, so a save, another season, a pause or a skipped way cannot confuse it. The rules (who may say "jetzt", what happens too soon) are in day3-afternoon.ts, the picture is ui/day3-needle.ts.

/** Three streets get their fridges back, then the first one its heating, in summer its boilers. */
export type StepId = 'school' | 'pine' | 'tunnel' | 'heat';
export const FRIDGES: StepId[] = ['school', 'pine', 'tunnel'];
/** still: nothing moves. up: pushed to the right, sinks again. gone: too much, everything is off for a moment, then the lamps come on. red: too much for the plants that are left, it stays there and trembles. */
export type Push = 'still' | 'up' | 'gone' | 'red';
export type Mood = 'high' | 'sinks' | 'still';
export type Reading = { /** 0 left, 1 right. */ at: number; mood: Mood; /** How much it trembles, 0..1. */ shake: number };

/** Seconds until it is still again. The heating takes longest. */
export const SETTLES = { step: 10, heat: 13, start: 9, again: 9, gone: 12, red: 5 };
/** Seconds without any power after the second time too soon. */
export const DARK = 3;
export const RED = 0.86; // from here on it is too much, on the dial too
const RISE = 0.9; // seconds until it is up
/** Where it lies when all is quiet: every street that has its fridges back needs a little more. */
export const restOf = (done: number, early: boolean) => 0.16 + 0.1 * done + (early ? 0.1 : 0);
const ease = (k: number) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };

/** left, all: seconds until it is still, and how many there were. rest: where it will lie. */
export function read(push: Push, left: number, all: number, rest: number): Reading {
  if (push === 'red') { const k = left > 0 ? 1 - ease((all - left) / all) : 1; return { at: rest + (RED + 0.03 - rest) * k, mood: k > 0.97 ? 'high' : 'sinks', shake: k }; }
  if (push === 'still' || left <= 0) return { at: rest, mood: 'still', shake: 0 };
  const age = all - left - (push === 'gone' ? DARK : 0); if (age < 0) return { at: 0, mood: 'high', shake: 0 }; // everything is off
  const peak = Math.min(0.96, rest + 0.52), from = push === 'gone' ? 0 : Math.max(0, rest - 0.1); if (age < RISE) return { at: from + (peak - from) * ease(age / RISE), mood: 'high', shake: 0.6 };
  const k = (age - RISE) / (all - (push === 'gone' ? DARK : 0) - RISE), high = (1 - k) ** 1.8; return { at: rest + (peak - rest) * high, mood: high > 0.72 ? 'high' : 'sinks', shake: 0.5 * high };
}
