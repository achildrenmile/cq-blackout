// The west of the town for the afternoon of day two: Vera's map of the three streets, and which houses two nodes reach there. Calculated by radio/coverage.ts on the real map, docs/day2/radio.md.
import { climate } from '../core/climate.ts';
import { boxToBox, reachedHouses, type Spot } from '../radio/coverage.ts';
import { HILL, spotAt, WEST, westHouses, woodland, type SpotId } from './day2-places.ts';
import type { HeightAt } from '../core/context.ts';
import type { PlaceId, Reach, Reached } from '../story/day2-afternoon.ts';
import type { CityData } from './city-data.ts';

const SPOT: Record<PlaceId, SpotId> = { schuldach: 'school', sonnwendhof: 'sonnwendhof', bruecke: 'bridge', hochstand: 'stand', laterne: 'lamp' };
const X0 = -2195, Z0 = -405, SCALE = 0.62, W = 430, H = 312; // the sheet: its corner in the world, units per metre, size
const EDGE = 30, TREES = 34; // units: how near to the edge a place outside is drawn, metres between two drawn trees
export function createWest(town: { data: Pick<CityData, 'near'>; heightAt: HeightAt; coverAt: HeightAt; buildingHeightAt: HeightAt }): Reach {
  const land = woodland(town), houses = westHouses(town.data), at = (x: number, z: number): [number, number] => [Math.round((x - X0) * SCALE * 10) / 10, Math.round((z - Z0) * SCALE * 10) / 10];
  const upper = houses.filter((h) => h.street === 'stollenweg').sort((a, b) => a.x - b.x), known = new Map<string, Reached>(), trees: [number, number][] = [];
  for (let z = Z0 + 14; z < Z0 + H / SCALE; z += TREES) for (let x = X0 + 12 + (trees.length % 2) * 9; x < X0 + W / SCALE; x += TREES) if (land.woodAt(x, z)) trees.push(at(x, z));
  const places = Object.fromEntries(Object.entries(SPOT).map(([id, spot]) => {
    const s = spotAt(spot, land), [x, z] = at(s.x, s.z); return [id, { x: Math.min(W - EDGE, Math.max(EDGE, x)), z: Math.min(H - EDGE, Math.max(EDGE, z)), ...(x > W ? { edge: 'right' as const } : z < 0 ? { edge: 'top' as const } : {}) }];
  })) as Reach['places'];
  return {
    size: [W, H], trees, places, streets: Object.entries(WEST).map(([id, line]) => ({ id, line: line.map(([x, z]) => at(x, z)) })),
    houses: houses.map((h) => { const [x, z] = at(h.x, h.z); return { id: h.id, street: h.street, x, z }; }), home: upper[1].id, // the last but one
    reached(ids) {
      const season = climate.season === 'winter' ? 'winter' : 'summer', key = [season, ...[...ids].sort()].join(), was = known.get(key); if (was) return was;
      const spots: Spot[] = ids.map((id) => spotAt(SPOT[id], land)), { houses: list, streets, quality } = reachedHouses([HILL, ...spots], { houses, land, season }), heard = list.map((h) => h.id), now = { houses: heard, streets, quality, way: boxToBox(upper[1].id, new Set(heard), { houses, land, season }) ?? [] }; known.set(key, now); return now;
    },
  };
}
