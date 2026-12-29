// Which houses a few mesh nodes reach: day two, afternoon. Pure: no DOM, no three.js, no clock, no chance. Nothing of day one asks this file.
//
// It takes the link of propagation.ts (ground, hills, houses in the way) and adds the two things that decide in the west of the town:
//  - Trees. ITU-R P.833-9, 2.1, equation (1): Aev = Am (1 - exp(-d g / Am)), d = metres of the way below the tree tops.
//    https://www.itu.int/dms_pubrec/itu-r/rec/p/R-REC-P.833-9-201609-S!!PDF-E.pdf
//  - Walls. ITU-R P.2109-1, median loss into a house: 12 dB for traditional ones, 28 dB with coated windows and foil in the walls.
//    https://www.itu.int/dms_pubrec/itu-r/rec/p/R-REC-P.2109-1-201908-S!!PDF-E.pdf
// The recommendations speak of averages over many places. What is chosen for the game is marked GAME.
import { link } from './propagation.ts';
import type { Antenna, Surroundings } from './propagation.ts';

export type Season = 'winter' | 'summer';
/** woodAt: do trees stand there? */
export type Land = Surroundings & { woodAt: (x: number, z: number) => boolean };
/** A house seen from the radio. insulated: coated windows and foil in the walls. own: is a point inside this very house? */
export type House = { id: number; street: string; x: number; z: number; insulated: boolean; own?: (x: number, z: number) => boolean };
/** A node: the first one of a list is the one that already has the way to the dispatch centre (the hill). */
export type Spot = Antenna & { id: string };

/** Mixed wood, trees of 16 m: P.833-9 table 1, between its rows for 466 and 949 MHz. deep: dB per metre at first, most: dB it can take at the very most.
 * Trees in leaf take about 20 % more per metre than bare ones, and at 900 MHz the seasons differ by 2 dB (same page). That the table was measured in leaf is an assumption. */
export const WOOD: Record<Season, { deep: number; most: number }> = { summer: { deep: 0.16, most: 25.4 }, winter: { deep: 0.16 / 1.2, most: 23.4 } };
export const TREE = 14; // m, tree tops above the ground: the trees of the game are 11 to 16 m tall
/** Loss into a house at 869 MHz and level waves, dB: median and spread from room to room and house to house (P.2109-1, equations 7 and 9, table 1). */
export const WALLS = { traditional: { median: 12.4, spread: 9.5 }, insulated: { median: 28.4, spread: 13.3 } };
const SHADE = 8.7; // dB, how far measured values lie around the formula for trees (P.833-9, near Mulhouse, 900 to 2200 MHz)
const NINE = 1.2816; // "works in nine of ten places": so many spreads above the median
const SET = 5; // dB, the small antenna of a set on the table or in the hand; the same as for the handhelds in propagation.ts. GAME
/** dB that must be left outside a house so that a set works in nine of ten places inside: 34 for a traditional one, 54 for an insulated one. */
export const need = ({ insulated }: Pick<House, 'insulated'>) => { const { median, spread } = WALLS[insulated ? 'insulated' : 'traditional']; return median + NINE * Math.hypot(spread, SHADE) + SET; };
/** dB that must be left between two nodes in the open, so that the way holds nine times out of ten. */
export const NODE_NEED = NINE * SHADE;
const STEP = 5; // m between two looks for trees; the land cover has squares of 5 m

/** Metres of the straight way between two antennas that lie below the tops of trees. */
export function woodPath(a: Antenna, b: Antenna, land: Land): number {
  if (a.x > b.x || (a.x === b.x && a.z > b.z)) [a, b] = [b, a]; // the same in both directions
  const flat = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(flat / STEP)), ya = land.groundAt(a.x, a.z) + a.h, yb = land.groundAt(b.x, b.z) + b.h; let hits = 0;
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k; if (land.woodAt(x, z) && ya + (yb - ya) * k < land.groundAt(x, z) + TREE) hits++; }
  return (hits / n) * Math.hypot(flat, yb - ya);
}
/** dB that so many metres of wood take. */
export const woodLoss = (metres: number, season: Season) => { const { deep, most } = WOOD[season]; return most * (1 - Math.exp((-metres * deep) / most)); };

/** dB above the limit between two nodes in the open, with hills, houses and trees. */
export const nodeMargin = (a: Antenna, b: Antenna, land: Land, season: Season) => link(a, b, land, { mode: 'mesh' }).margin - woodLoss(woodPath(a, b, land), season);

const INSIDE = 2; // m, a set on a table on the ground floor. GAME
/** dB that a set in this house has to spare, 0 = just reached. The house itself is left out of the ground plan: its walls are counted once, by `need`. */
export function houseMargin(node: Antenna, house: House, land: Land, season: Season): number {
  const { own, x, z } = house, { clutterAt } = land, open: Land = own && clutterAt ? { ...land, clutterAt: (px, pz) => (own(px, pz) ? 0 : clutterAt(px, pz)) } : land;
  return nodeMargin(node, { x, z, h: INSIDE }, open, season) - need(house);
}

/** dB that two sets have to spare from table to table: the walls of both houses, and both small antennas. 0 = works in nine of ten rooms. */
export function neighbourMargin(a: House, b: House, land: Land, season: Season): number {
  const { clutterAt } = land, open: Land = clutterAt ? { ...land, clutterAt: (px, pz) => (a.own?.(px, pz) || b.own?.(px, pz) ? 0 : clutterAt(px, pz)) } : land, wall = (h: House) => WALLS[h.insulated ? 'insulated' : 'traditional'];
  return nodeMargin({ x: a.x, z: a.z, h: INSIDE }, { x: b.x, z: b.z, h: INSIDE }, open, season) - wall(a).median - wall(b).median - NINE * Math.hypot(wall(a).spread, wall(b).spread, SHADE) - 2 * SET;
}
/** The way of a message from a house that hears no node, from box to box, to one that does: ids of the houses, the first is `from`. Fewest boxes. null: there is none. */
export function boxToBox(from: number, reached: ReadonlySet<number>, { houses, land, season }: District): number[] | null {
  const ways = [[from]], seen = new Set([from]), at = (id: number) => houses.find((h) => h.id === id)!;
  for (const way of ways) { const last = way.at(-1)!; if (reached.has(last)) return way; for (const h of houses) if (!seen.has(h.id) && neighbourMargin(at(last), h, land, season) >= 0) { seen.add(h.id); ways.push([...way, h.id]); } }
  return null;
}

export type Quality = 'good' | 'medium' | 'poor';
/** From this share of the houses on the net counts as good or medium. GAME */
export const SHARE = { good: 0.87, medium: 0.72 };
export const netQuality = (share: number): Quality => (share >= SHARE.good ? 'good' : share >= SHARE.medium ? 'medium' : 'poor');

export type Reached = {
  /** The houses reached, in the order of the district. by: the node that is heard best there. */
  houses: { id: number; by: string }[];
  /** Nodes that find no way to the first one: they stand there and help nobody. */
  alone: string[];
  /** 0..1, all houses and those of each street. */
  share: number; streets: Record<string, number>; quality: Quality;
};
export type District = { houses: readonly House[]; land: Land; season: Season };
/** Which houses of a district are reached by these nodes. The first node is the one with the way to the dispatch centre; the others count only if they reach it, over one another if need be. */
export function reachedHouses(nodes: readonly Spot[], { houses, land, season }: District): Reached {
  const linked = nodes.slice(0, 1), rest = nodes.slice(1);
  for (let i = 0; i < linked.length; i++) for (let k = rest.length - 1; k >= 0; k--) if (nodeMargin(linked[i], rest[k], land, season) >= NODE_NEED) linked.push(...rest.splice(k, 1));
  const out: Reached['houses'] = [], count: Record<string, [reached: number, all: number]> = {};
  for (const h of houses) {
    let by: string | null = null, best = 0; for (const n of linked) { const m = houseMargin(n, h, land, season); if (m >= best) { best = m; by = n.id; } }
    const c = (count[h.street] ??= [0, 0]); c[1]++; if (by !== null) { c[0]++; out.push({ id: h.id, by }); }
  }
  const share = houses.length ? out.length / houses.length : 0;
  return { houses: out, alone: rest.map((n) => n.id), share, streets: Object.fromEntries(Object.entries(count).map(([s, [n, all]]) => [s, n / all])), quality: netQuality(share) };
}
