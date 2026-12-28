// Places of the second day: the way of the tank truck, the west of the town, and where nodes can stand. Pure data on the real map, no words for the player. Only day two may import this.
import { inside, type Building, type CityData, type Pt } from './city-data.ts';
import { CLEARINGS, GLADE, PLACES } from './places.ts';
import type { HeightAt } from '../core/context.ts';
import type { House, Land, Spot } from '../radio/coverage.ts';
import type { Waypoint } from '../radio/moving.ts';

/** The tank truck: real streets of the map. fish, underpass and golf exist only in the story; the towers stand there. `white` comes twice, before and after the wrong turn. */
export const TRUCK_WAY: Waypoint[] = ([[758, 319, 'fish'], [748, 319], [747, 268], [395, 271, 'underpass'], [97, 274], [81, 267], [81, 213, 'white'], [81, 267], [115, 276], [240, 274], [392, 707], [487, 672], [477, 645, 'golf'], [487, 672], [392, 707], [240, 274], [115, 276], [81, 267], [81, 213, 'white-again'],
  [80, 100], [-146, 97], [-157, -58], [-180, -148], [-144, -167], [-48, -165], [-44, -208, 'yellow'], [-36, -247], [-39, -281], [-224, -265], [-249, -298], [-293, -296], [-411, -327], [-446, -331], [-743, -253], [-1389, -124, 'corner'], [-1367, -24, 'yard']] as [number, number, string?][]).map(([x, z, stop]) => (stop ? { x, z, stop } : { x, z }));
/** The CB antenna on the roof of the Leuchtturm. */
export const ROOF = { x: -1340, z: -60 };

/** The three streets of the map in the west, as lines. A house belongs to the nearest one. Zirbengasse and Stollenweg are short on the street signs; here they go on to the edge of the slope. */
export const WEST: Record<'schulstrasse' | 'zirbengasse' | 'stollenweg', Pt[]> = {
  schulstrasse: [[-1576, -328], [-1628, -305], [-1691, -283], [-1752, -251], [-1799, -242], [-1807, -189], [-1829, -81], [-1827, -67]],
  zirbengasse: [[-1801, -22], [-1905, -2], [-1913, -60], [-2048, -45], [-2091, -31]],
  stollenweg: [[-1799, -242], [-1902, -235], [-1938, -246], [-1997, -224], [-2034, -184], [-2087, -187], [-2168, -233]],
};
const NEAR = 70; // m from a street
const INSULATED = 0.4; // share of the houses with coated windows and foil in the walls. GAME
export function gap(line: Pt[], x: number, z: number) {
  let best = Infinity; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], ex = line[i][0] - ax, ez = line[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))); best = Math.min(best, Math.hypot(x - ax - ex * t, z - az - ez * t)); }
  return best;
}
const area = (p: Pt[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const lived = (b: Building) => (b.cls === 1 || b.cls === 3) && b.height >= 5 && area(b.pts) >= 60; // no sheds, garages or halls
/** The houses of the three streets, always in the same order. id: Building.id */
export function westHouses(city: Pick<CityData, 'near'>): House[] {
  const out: House[] = [];
  for (const b of city.near(-1870, -165, 340)) {
    if (!lived(b)) continue; const x = b.pts.reduce((s, p) => s + p[0], 0) / b.pts.length, z = b.pts.reduce((s, p) => s + p[1], 0) / b.pts.length; let street = '', best = NEAR;
    for (const [name, line] of Object.entries(WEST)) { const d = gap(line, x, z); if (d < best) { best = d; street = name; } }
    if (street) out.push({ id: b.id, street, x, z, insulated: b.seed < INSULATED, own: (px, pz) => inside(b.pts, px, pz) });
  }
  return out;
}
/** The ground for coverage.ts. coverAt: land cover of the terrain, 3 is wood. The clearings of the game have no trees. */
export function woodland({ heightAt, coverAt, buildingHeightAt }: { heightAt: HeightAt; coverAt: HeightAt; buildingHeightAt: HeightAt }): Land {
  const bare = [...CLEARINGS, GLADE]; return { groundAt: heightAt, clutterAt: buildingHeightAt, woodAt: (x, z) => coverAt(x, z) === 3 && !bare.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r) };
}

/** Where nodes can stand. onRoof: h counts from the roof there. The first five are those of the script. */
export const NODE_SPOTS = {
  school: { x: -1765, z: -155, h: 2, onRoof: true }, // the long house between Birkenstraße and Schulstraße
  sonnwendhof: { x: -1459, z: 66, h: 9 }, // outside the open window on the third floor, west side
  bridge: { x: -1908, z: 2, h: 3 }, // low end of the Zirbengasse. The map has no brook there
  stand: { x: -2080, z: -560, h: 5 }, // the hunting stand: higher than the node on the Föhrenkogel, trees all around
  lamp: { x: -1900, z: -238, h: 5 }, // street lamp half way up the Stollenweg
  edge: { x: -1990, z: -330, h: 5 }, // where the wood ends above the houses
  crossing: { x: -1786, z: 6, h: 4 }, // Kirschenstraße and Weidenweg
  church: { x: -2130, z: -23, h: 2, onRoof: true }, // the low church in the far west
} satisfies Record<string, { x: number; z: number; h: number; onRoof?: boolean }>;
export type SpotId = keyof typeof NODE_SPOTS;
/** The node on the hill, repaired in the morning. */
export const HILL: Spot = { id: 'kogel', x: PLACES.kogel.x, z: PLACES.kogel.z, h: 3 };
export function spotAt(id: SpotId, land: Pick<Land, 'clutterAt'>): Spot { const s: { x: number; z: number; h: number; onRoof?: boolean } = NODE_SPOTS[id]; return { id, x: s.x, z: s.z, h: s.h + (s.onRoof ? land.clutterAt?.(s.x, s.z) ?? 0 : 0) }; }
