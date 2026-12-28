// Where on the hill the node has a clear view to both sides. Trees and the edge of the hill decide within a few steps, more than the radio model of the game shows.
import type { Point } from '../core/events.ts';
import { PLACES } from './places.ts';
const { x: X, z: Z } = PLACES.kogel;
const SPOTS = [[-6, -4], [3, -8], [-5, 4], [5.5, 1.5]]; // metres from the middle, none in the last steps of the way up
const BLUR = 5.4, FLOOR = 0.12;
export function createLookout(random = Math.random) {
  let spot: Point = null!; const pick = () => { const [a, b] = SPOTS[Math.floor(random() * SPOTS.length)]; spot = { x: X + a, z: Z + b }; };
  pick(); // so there is always a spot
  return { reset: pick, spot: () => ({ ...spot }), survey: (p: Point) => FLOOR + (1 - FLOOR) * Math.exp(-((Math.hypot(p.x - spot.x, p.z - spot.z) / BLUR) ** 2)) };
}
