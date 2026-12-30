import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import type { Look } from '../src/people/looks.ts';
import { createGuide, cityEnv } from '../src/core/guide.ts'; import { inside } from '../src/world/city-data.ts'; import { NODE_SPOTS, TRUCK_WAY, WEST } from '../src/world/day2-places.ts'; import { STANDS } from '../src/day2-afternoon-stage.ts';
import { BRIDGE, BROOK, SLOPE, STORM, brookBlocks } from '../src/world/day2-ground.ts'; import { CAST } from '../src/people/day2-cast.ts'; import { HORN, tank } from '../src/people/day2-truck.ts'; import { city, terrain } from './real-map.ts';

test('nobody of day two has the head of somebody else', () => {
  const looks = fs.readFileSync(new URL('../src/people/looks.ts', import.meta.url), 'utf8'), part = (r: RegExp) => looks.match(r)![0], heads = new Function(`${part(/const BROWN = .*;/)} ${part(/const GREEN = .*;/)} return ${part(/(?<=const VARIANTS.*= )\{[^]*?\n\}/)}`)() as Record<string, Look[]>; // looks.ts itself brings workers along
  const head = (l: Look = {}) => JSON.stringify([l.hair, l.beard, l.tache, l.beardCol, l.glasses]), own = Object.entries(CAST).filter(([, c]) => c.model && c.look?.face === undefined); assert.equal(own.length, 3); // Herr Petek has the face he has had since the first day
  for (const [id, c] of own) { assert.ok(heads[c.model!].length > 3); heads[c.model!].forEach((l, n) => assert.notEqual(head(c.look!), head(l), `${id} looks like number ${n}`)); }
});
test('the brook lies beside every place that is used, outside all houses, and falls all the way', () => {
  const line = BROOK.flat(); for (const p of [...Object.values(NODE_SPOTS), ...Object.values(STANDS)]) { const q = brookBlocks({ x: p.x, z: p.z }, .35); assert.deepEqual([q.x, q.z], [p.x, p.z]); }
  for (const part of BROOK) for (let i = 1; i < part.length; i++) for (let k = 0; k <= 20; k++) for (const s of [-1.1, 0, 1.1]) { const x = part[i - 1][0] + (part[i][0] - part[i - 1][0]) * k / 20, z = part[i - 1][1] + (part[i][1] - part[i - 1][1]) * k / 20 + s; assert.ok(!city.buildingAt(x, z), `house at ${x},${z}`); }
  const h = line.map(([x, z]) => terrain.heightAt(x, z)); assert.ok(h.every((v, i) => !i || v < h[i - 1] + .02), h.map((v) => v.toFixed(2)).join(' '));
});
test('nobody walks through the water, but the street over the bridge is free', () => {
  for (let k = -3; k <= 3; k++) { const p = { x: BRIDGE.x + k * .1, z: BRIDGE.z + k }; assert.deepEqual(brookBlocks({ ...p }, .35), p); } const q = brookBlocks({ x: -1930, z: 10 }, .35); assert.ok(Math.abs(q.z - 10.2) > 1.3);
  const env = cityEnv(city, inside, terrain), YARD = { x: -1353, z: -45 }, blocked: string[] = []; for (const [id, to] of Object.entries(STANDS)) for (const [a, b] of [[YARD, to], [STANDS.bruecke, to]]) { const way = createGuide(env, a, b).path(a, 1); assert.ok(way.length > 1); for (const p of way) { const o = brookBlocks({ ...p }, .35); if (Math.hypot(o.x - p.x, o.z - p.z) > .05) blocked.push(`${id} ${p.x},${p.z}`); } } assert.deepEqual(blocked, []);
});
test('the tank truck has wheels on the road and its horn on the roof of the cab, and ends in the yard', () => {
  const m = tank(), p = m.body.p; let lo = 9, hi = 0, front = -9, back = 9; for (let i = 0; i < p.length; i += 3) { assert.ok(Number.isFinite(p[i] + p[i + 1] + p[i + 2])); lo = Math.min(lo, p[i + 1]); hi = Math.max(hi, p[i + 1]); front = Math.max(front, p[i + 2]); back = Math.min(back, p[i + 2]); }
  assert.ok(lo > .1 && hi < 3.8 && front < 3.6 && back > -3.9, [lo, hi, front, back].join()); assert.ok(Math.abs(m.wheels.y - m.wheels.r) < .01); assert.ok(HORN.y > 2.6 && HORN.z > 1.4 && HORN.z < m.noseZ); assert.equal(TRUCK_WAY.at(-1)!.stop, 'yard');
});
test('the storm grows step by step, and its deep sound comes from behind the last houses of the Stollenweg', () => {
  for (const s of ['winter', 'spring', 'summer', 'autumn'] as const) { const [a, b, c, d, e] = (['still', 'first', 'strong', 'heavy', 'after'] as const).map((n) => STORM[s][n].air); assert.ok(a.fall! < b.fall! && b.fall! < c.fall! && c.fall! < d.fall! && e.fall! < d.fall!); assert.ok(a.wind! < b.wind! && b.wind! < c.wind! && c.wind! < d.wind! && e.wind! < c.wind!); assert.equal(a.thunder, 0); if (s === 'winter' || s === 'autumn') assert.ok([b, c, d].every((o) => !o.thunder)); }
  const last = WEST.stollenweg.at(-1)!; assert.ok(SLOPE.x < last[0] && SLOPE.z < last[1]);
});
