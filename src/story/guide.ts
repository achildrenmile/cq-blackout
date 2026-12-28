// The new task of midday: leading a driver through the town over CB, by what he sees and by how well he is heard. Pure logic, without texts.
// Nothing can go wrong for good: an answer that does not help disappears from the list, the driver waits, and no clock runs.
/** Where the driver stands and asks, in the order of the way. lost: the minigolf course, away from us. towers: back again, now there are two of them. */
export type Step = 'fish' | 'bridge' | 'tower' | 'lost' | 'towers' | 'corner' | 'gate';
export const STEPS: Step[] = ['fish', 'bridge', 'tower', 'lost', 'towers', 'corner', 'gate'];
/** A station that moves along a route. strength: how well it is heard, 0 to 1. The real one is movingStation() in src/radio, made for the way of the tank truck. */
export type Moving = { strength(): number };
/** step: where he stands, or stood last. to: where he drives, k: how far, 0..1. tried: answers of this step that did not help. This is saved. */
export type Ride = { step: Step; to: Step | null; k: number; tried: string[] };
export const LEG = 4.5; // seconds from one place to the next

export const setOut = (): Ride => ({ step: 'fish', to: null, k: 0, tried: [] });
/** He drives on. After the gate there is nothing more. */
export function drive(r: Ride) { const to = STEPS[STEPS.indexOf(r.step) + 1]; if (to && !r.to) { r.to = to; r.k = 0; r.tried = []; } }
/** -> true: he has arrived and waits to be asked for. */
export function roll(r: Ride, dt: number) { if (r.to) r.k = Math.min(1, r.k + dt / LEG); return !!r.to && r.k >= 1; }
export function stop(r: Ride) { if (r.to) { r.step = r.to; r.to = null; r.k = 0; } return r.step; }
/** Place on the route: 0 at the fish, 6 in front of the house. */
export const placeOf = (r: Ride) => STEPS.indexOf(r.step) + r.k;
/** The three bars on the map. */
export const barsOf = (strength: number) => (strength < 0.05 ? 0 : strength < 0.4 ? 1 : strength < 0.75 ? 2 : 3);

/** How well he is heard at each step, until the calculated station is there: nearer is louder, and at the minigolf course he is far away again. */
const HEARD: Record<Step, number> = { fish: 0.5, bridge: 0.62, tower: 0.86, lost: 0.2, towers: 0.82, corner: 0.95, gate: 1 };
/** at: the place on the route, see placeOf. */
export function madeUpStation(at: () => number): Moving {
  return { strength() { const p = Math.max(0, Math.min(STEPS.length - 1, at())), i = Math.min(STEPS.length - 2, Math.floor(p)), a = HEARD[STEPS[i]], b = HEARD[STEPS[i + 1]]; return a + (b - a) * (p - i); } };
}
