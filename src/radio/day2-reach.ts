// Which houses in the west two mesh nodes reach. A stand-in: the numbers are those of docs/day2/afternoon-script.md, the houses are drawn, not taken from the town.
// The calculated one comes from src/radio/coverage.ts (branch day2-radio) and has to offer the same `Reach`; then only `createReach` in day2-afternoon-stage.ts changes.
import type { Quality } from '../story/day2-memory.ts';

export type HomeOf = { id: string; street: string; x: number; z: number };
export type NodeSpot = { id: string };
export type Reach = {
  /** Size of the map, and what is on it, in the same units. */ size: [w: number, h: number];
  streets: { name: string; line: [x: number, z: number][] }[]; houses: HomeOf[]; places: Record<string, { x: number; z: number }>;
  /** The house of the boy at the upper end of the Stollenweg. */ home: string;
  /** Ids of the houses that hear one of these nodes or the one on the hill. */ reachedHouses(nodes: NodeSpot[]): string[];
  qualityOf(nodes: NodeSpot[]): Quality;
};
/** From this share of all houses on. */
export const SHARE = { good: 0.9, medium: 0.65 };
export const qualityFor = (reached: number, all: number): Quality => (reached >= all * SHARE.good ? 'good' : reached >= all * SHARE.medium ? 'medium' : 'poor');

const STREETS: { name: string; line: [number, number][]; houses: number }[] = [
  { name: 'Stollenweg', line: [[190, 62], [40, 108]], houses: 35 }, { name: 'Zirbengasse', line: [[205, 196], [25, 190]], houses: 43 }, { name: 'Schulstraße', line: [[408, 50], [205, 50]], houses: 49 },
];
const PLACES = { schuldach: { x: 300, z: 116 }, sonnwendhof: { x: 372, z: 212 }, bruecke: { x: 112, z: 248 }, hochstand: { x: 30, z: 26 }, laterne: { x: 106, z: 88 } };
/** Reached houses by street, in the order of STREETS. */
const HILL = [17, 7, 38], TABLE: Record<string, number[]> = {
  'hochstand+schuldach': [22, 8, 41], 'hochstand+sonnwendhof': [29, 18, 46], 'bruecke+hochstand': [29, 30, 47],
  'laterne+schuldach': [35, 37, 47], 'laterne+sonnwendhof': [35, 37, 49], 'bruecke+laterne': [34, 41, 49],
};
/** Four rows of houses along a street, the last ones at its far end. */
function row({ name, line: [a, b], houses }: (typeof STREETS)[number]): HomeOf[] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], per = Math.ceil(houses / 4), step = l / per;
  return Array.from({ length: houses }, (_, i) => { const along = (Math.floor(i / 4) + 0.5) * step, off = [16, -16, 28, -28][i % 4]; return { id: `${name.toLowerCase()}-${i + 1}`, street: name, x: Math.round(a[0] + u[0] * along - u[1] * off), z: Math.round(a[1] + u[1] * along + u[0] * off) }; });
}
export function createReach(): Reach {
  const rows = STREETS.map(row), home = rows[0].at(-2)!.id; // last but one
  const ranked = rows.map((r) => r.map((_, i) => r[(r.length - 2 + i * 17) % r.length].id)); // scattered, so that there are holes and not one dark end; the boy's house comes first
  const reachedHouses = (nodes: NodeSpot[]) => (TABLE[nodes.map((n) => n.id).sort().join('+')] ?? HILL).flatMap((n, i) => { const on = new Set(ranked[i].slice(0, n)); return rows[i].filter((h) => on.has(h.id)).map((h) => h.id); });
  const houses = rows.flat();
  return { size: [420, 270], streets: STREETS.map(({ name, line }) => ({ name, line })), houses, places: PLACES, home, reachedHouses, qualityOf: (nodes) => qualityFor(reachedHouses(nodes).length, houses.length) };
}
