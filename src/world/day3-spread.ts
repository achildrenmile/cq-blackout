// How the request goes through the west: which of the 77 houses it reaches when, from the nodes of day two and from box to box. Calculated on the real map by radio/coverage.ts, as Vera's map of day two.
import { areaAt } from './day3-quarters.ts';
import { createWest } from './day2-west.ts';
import { westHouses } from './day2-places.ts';
import type { PlaceId } from '../story/day2-afternoon.ts';
import type { Spread } from '../ui/day3-needle.ts';

/** Two places that give this quality on Vera's map. Day three only knows how good they were. */
const NODES: Record<'good' | 'medium' | 'poor', PlaceId[]> = { good: ['sonnwendhof', 'laterne'], medium: ['sonnwendhof', 'hochstand'], poor: ['schuldach', 'hochstand'] };
const HOP = 26, NIKO = 7, FROM = 0.62; // units of the sheet from box to box; houses where nobody looks at the box; from when on Niko runs
export function createSpread(town: Parameters<typeof createWest>[0], quality: 'good' | 'medium' | 'poor'): Spread {
  const west = createWest(town), away = new Set(westHouses(town.data).filter((h) => areaAt(h.x, h.z) !== 'west').map((h) => h.id)), all = west.houses.filter((h) => !away.has(h.id)), at = NODES[quality].map((id) => west.places[id]);
  const first = new Set(west.reached(NODES[quality]).houses), far = (h: { x: number; z: number }) => Math.min(...at.map((p) => Math.hypot(h.x - p.x, h.z - p.z))), hop = new Map(all.filter((h) => first.has(h.id)).map((h) => [h.id, 0]));
  for (let n = 1, open = all.filter((h) => !hop.has(h.id)); open.length && n < 40; n++) { const next = open.filter((h) => all.some((o) => hop.has(o.id) && Math.hypot(o.x - h.x, o.z - h.z) < HOP)); if (!next.length) next.push([...open].sort((a, b) => far(a) - far(b))[0]); for (const h of next) hop.set(h.id, n); open = open.filter((h) => !hop.has(h.id)); }
  const order = [...all].sort((a, b) => hop.get(a.id)! - hop.get(b.id)! || far(a) - far(b)), last = quality === 'good' ? [] : order.slice(-NIKO).sort((a, b) => b.x - a.x), most = Math.max(1, ...hop.values());
  return {
    size: west.size, streets: west.streets.map((s) => s.line), runs: last.map(({ x, z }) => ({ x, z })), from: FROM,
    houses: order.map((h, i) => { const run = last.indexOf(h); return { x: h.x, z: h.z, at: run >= 0 ? FROM + (1 - FROM) * ((run + 0.5) / NIKO) : quality === 'good' ? 0.05 + 0.85 * (i / order.length) : 0.06 + (FROM - 0.1) * (hop.get(h.id)! / most) }; }),
  };
}
