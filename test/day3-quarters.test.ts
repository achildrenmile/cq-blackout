// The five quarters of day three on the real map: every house and every lamp hangs on exactly one of them, and the picture the shaders ask says the same as the borders.
import test from 'node:test';
import assert from 'node:assert/strict';
import { city } from './real-map.ts';
import { AREAS, OUTLINES, QUARTERS, areaAt, areaIn, areaOfHouse, leuchtturmOf, middle, paintAreas, streetsOf, STREETS, areaOfLamp, type Area } from '../src/world/day3-quarters.ts';
import { CROSSINGS } from '../src/world/day3-signals.ts';
import { lampsAlong } from '../src/world/lamp-line.ts';
import { GATE_LAMP } from '../src/world/day3-lamps.ts';
import { westHouses } from '../src/world/day2-places.ts';

const map = paintAreas(city), own = leuchtturmOf(city), streets = streetsOf(city), chunks = [...city.chunks.values()].map((c) => city.read(c));
const count = (list: Area[]) => Object.fromEntries(AREAS.map((a) => [a, list.filter((b) => b === a).length])) as Record<Area, number>;
test('no border runs through a house: all its corners lie in the area of its middle', () => {
  const cut: string[] = []; for (const { buildings } of chunks) for (const b of buildings) { const a = areaOfHouse(b, own); if (b.pts.some((p) => areaIn(map, ...p) !== (streets.get(b.id)?.street ?? a) || (a !== 'house' && areaAt(...p) !== a))) cut.push(`${a} ${middle(b).map(Math.round)}`); }
  assert.deepEqual(cut, []);
});
test('every quarter has its houses and its lamps, and the Leuchtturm is a house of its own', () => {
  const houses = count(chunks.flatMap((d) => d.buildings.map((b) => areaOfHouse(b, own)))), lamps = count(chunks.flatMap((d) => d.roads.flatMap(lampsAlong)).filter((l) => !city.buildingAt(l.x, l.z)).map((l) => areaAt(l.x, l.z)));
  assert.equal(own?.pts.length, 14); assert.equal(houses.house, 1); for (const q of QUARTERS) { assert.ok(houses[q] > 400, `${q} ${houses[q]}`); assert.ok(lamps[q] > 50, `${q} ${lamps[q]}`); } assert.ok(houses.upper >= 10 && houses.upper < 60);
});
test('the places of the story lie where the story says', () => {
  const at: [string, number, number, Area][] = [['large house in the north, for the hospital', -150, -1078, 'spital'], ['dispatch centre', -1581, -3419, 'spital'], ['roundabout with the fish', 758, 319, 'linden'], ['Sonnwendhof', -1447, 58, 'sonnwend'], ['corner of Schulstrasse and Stollenweg', -1799, -242, 'west'], ['Leuchtturm', -1338, -62, 'mitte'], ['main square', 0, 0, 'mitte']];
  for (const [n, x, z, a] of at) assert.equal(areaAt(x, z), a, n);
  const west = westHouses(city); assert.equal(west.filter((h) => h.street === 'zirbengasse' && areaAt(h.x, h.z) !== 'west').length, 0); assert.ok(west.filter((h) => h.street === 'stollenweg' && areaAt(h.x, h.z) === 'upper').length >= 5);
});
test('the three streets of the west have houses and lamps of their own', () => {
  const lamps = chunks.flatMap((d) => d.roads.flatMap(lampsAlong)).map((l) => areaOfLamp(l.x, l.z)); for (const s of STREETS) { assert.ok([...streets.values()].filter((h) => h.street === s).length >= 8, s); assert.ok(lamps.filter((a) => a === `${s} lamps`).length >= 3, s); }
  const wrong = westHouses(city).filter((h) => areaAt(h.x, h.z) === 'west' && streets.get(h.id)?.street !== h.street); assert.ok(wrong.length <= 8, wrong.map((h) => `${h.street} ${Math.round(h.x)},${Math.round(h.z)}`).join(' | '));
});
test('there is a lamp at the gate', () => { assert.ok(chunks.some((d) => d.roads.some((r) => lampsAlong(r).some((l) => Math.hypot(l.x - GATE_LAMP.x, l.z - GATE_LAMP.z) < .2)))); });
test('the borders are closed lines on the map, and no traffic light stands in a house', () => {
  for (const [a, l] of OUTLINES) { assert.ok(l.length > 8, a); assert.ok(l.every((p) => p.every(Number.isFinite))); }
  for (const c of CROSSINGS) for (const [x, z] of c.posts) assert.equal(city.buildingAt(x, z), null, `${c.quarter} ${x} ${z}`);
});
