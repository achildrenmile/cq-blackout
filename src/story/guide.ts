// The new task of midday: leading a driver through the town over CB, by what he sees and by how well he is heard. Pure logic, without texts.
// Nothing can go wrong for good: an answer that does not help disappears from the list, the driver waits, and no clock runs.
/** Where the driver stands and asks, in the order of the way. lost: the minigolf course, away from us. towers: back again, now there are two of them. */
export type Step = 'fish' | 'bridge' | 'tower' | 'lost' | 'towers' | 'corner' | 'gate';
export const STEPS: Step[] = ['fish', 'bridge', 'tower', 'lost', 'towers', 'corner', 'gate'];
/** What is needed of movingStation() in radio/moving.ts. strength: 0 to 1 where he is. */
export type Moving = { to(stop: string): unknown; strength(): number };
/** step: where he stands, or stood last. to: where he drives, k: how far, 0..1. tried: answers of this step that did not help. This is saved. */
export type Ride = { step: Step; to: Step | null; k: number; tried: string[] };
export const LEG = 4.5; // seconds from one place to the next

export const setOut = (): Ride => ({ step: 'fish', to: null, k: 0, tried: [] });
/** He drives on. After the gate there is nothing more. */
export function drive(r: Ride) { const to = STEPS[STEPS.indexOf(r.step) + 1]; if (to && !r.to) { r.to = to; r.k = 0; r.tried = []; } }
/** -> true: he has arrived and waits to be asked for. */
export function roll(r: Ride, dt: number) { if (r.to) r.k = Math.min(1, r.k + dt / LEG); return !!r.to && r.k >= 1; }
export function stop(r: Ride) { if (r.to) { r.step = r.to; r.to = null; r.k = 0; } return r.step; }
/** The stop of TRUCK_WAY in world/day2-places.ts that belongs to a step. At `towers` he is back at the white tower and sees the yellow one further on. */
export const STOPS: Record<Step, string> = { fish: 'fish', bridge: 'underpass', tower: 'white', lost: 'golf', towers: 'white-again', corner: 'corner', gate: 'yard' };
/** How well he is heard, only where he stands: on the way the houses make it jump. null: he drives. */
export function heardAt(r: Ride, truck: Moving) { if (r.to) return null; truck.to(STOPS[r.step]); return truck.strength(); }
