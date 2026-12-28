// The mission on the real map: radio paths, the walk up the hill and the road to the Leuchtturm.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseCity, collideCity, inside } from '../src/world/city-data.ts';
import { parseTerrain } from '../src/world/terrain-data.ts';
import { createGuide, createRoomGuide, cityEnv } from '../src/core/guide.ts';
import { pushBox } from '../src/core/push.ts';
import { approach } from '../src/world/routes.ts';
import { GLADE, PLACES, WAYSIDE, fireAt } from '../src/world/places.ts';
import { createNetwork } from '../src/radio/network.ts';
import { MODES, type ModeId } from '../src/radio/propagation.ts';
const load = (f: string) => { const b = fs.readFileSync(new URL('../public/data/' + f, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const city = parseCity(load('city.bin')), terrain = parseTerrain(load('terrain.bin')), K = PLACES.kogel, Z = PLACES.leitstelle;
const net = () => {
  const n = createNetwork({ groundAt: terrain.heightAt, clutterAt: city.heightAt });
  n.addNode({ id: 'leuchtturm', x: -1348, z: -48, h: 2, modes: ['mesh'] }); // box beside the door
  n.addNode({ id: 'leitstelle', x: Z.x, z: Z.z, h: city.heightAt(Z.x, Z.z) + 8, modes: Object.keys(MODES) as ModeId[] }); return n;
};
const yard = [[-1354, -34], [-1349, -42], [-1360, -30], [-1342, -34]];
test('no radio path from the yard without the relay', () => {
  const n = net(); for (const [x, z] of yard) for (const mode of ['pmr', 'mesh', 'cb', 'uhf'] as const) { n.addNode({ id: 'player', x, z, h: 1.6, modes: [mode] }); const r = n.route('player', 'leitstelle', mode); assert.ok(r.weakest, mode); assert.equal(r.ok, false, `${mode} ${x},${z} margin ${r.weakest?.margin}`); }
});

test('day two, before the repair: who reaches whom from the yard, the street and the hill', () => {
  const n = net(); n.addNode({ id: 'jakob', x: -1348, z: -48, h: 1.8, modes: ['pmr'], relay: false }); const from = (x: number, z: number, h = 1.6) => { n.addNode({ id: 'player', x, z, h, modes: Object.keys(MODES) as ModeId[] }); return (mode: ModeId, to = 'leitstelle') => n.route('player', to, mode).ok; };
  for (const [x, z] of yard) { const ok = from(x, z); assert.ok(ok('vhf'), `2 m from ${x},${z}`); for (const mode of ['pmr', 'mesh', 'cb', 'uhf'] as const) assert.equal(ok(mode), false, mode); assert.ok(ok('pmr', 'jakob')); }
  for (const { x, z } of WAYSIDE.street) { const ok = from(x, z); for (const mode of ['pmr', 'mesh', 'cb', 'uhf'] as const) assert.equal(ok(mode), false, `${mode} from the street`); assert.ok(ok('pmr', 'jakob')); }
  // Somebody who passes the words on needs a roof: one near the Leuchtturm hears the yard and the dispatch centre on PMR. (The car park of the story has no place on the map.)
  const roofs = []; for (let x = -1500; x <= -1200; x += 10) for (let z = -200; z <= 100; z += 10) { const h = city.heightAt(x, z); if (h > 9) roofs.push({ x, z, h: h + 1.6 }); }
  const good = roofs.filter((r) => from(r.x, r.z, r.h)('pmr') && (n.addNode({ id: 'vera', ...r, modes: ['pmr'], relay: false }), yard.every(([x, z]) => from(x, z)('pmr', 'vera')))); assert.ok(good.length, `none of ${roofs.length} roofs`); n.removeNode('vera');
  const top = from(K.x + 1, K.z); for (const mode of ['pmr', 'vhf', 'uhf'] as const) assert.ok(top(mode), `${mode} from the hill`); assert.ok(top('pmr', 'jakob'));
  n.addNode({ id: 'kogel', x: K.x, z: K.z, h: 3, modes: ['mesh'] }); assert.ok(from(K.x + 1, K.z)('mesh')); for (const [x, z] of yard) assert.ok(from(x, z)('mesh'));
});
test('a node anywhere in the target area on the hill closes the gap', () => {
  const n = net(), bad = []; for (let r = 0; r <= 30; r += 6) for (let k = 0; k < 12; k++) { n.addNode({ id: 'kogel', x: K.x + r * Math.cos(k * 0.5236), z: K.z + r * Math.sin(k * 0.5236), h: 3, modes: ['mesh'] }); const q = n.route('leuchtturm', 'leitstelle', 'mesh'); if (!q.ok) bad.push([r, k, q.weakest!.margin.toFixed(1)]); }
  assert.deepEqual(bad, []);
  n.addNode({ id: 'kogel', x: K.x, z: K.z, h: 3, modes: ['mesh'] }); for (const [x, z] of yard) { n.addNode({ id: 'player', x, z, h: 1.6 }); assert.ok(n.route('player', 'leitstelle', 'mesh').ok); }
});
test('the hill can be reached on foot without getting stuck', () => {
  let p = { x: -1354, z: -34 }, side = 1, t = 0; const seen = [];
  while (Math.hypot(p.x - K.x, p.z - K.z) > 10 && t < 400) { // walk towards the hill, slide along walls like a person would
    const a = Math.atan2(K.z - p.z, K.x - p.x); let q = p;
    for (const turn of [0, 0.6, 1.2, 1.7, 2.3]) { q = collideCity(city, { x: p.x + Math.cos(a + turn * side) * 0.5, z: p.z + Math.sin(a + turn * side) * 0.5 }, 0.38); if (Math.hypot(q.x - p.x, q.z - p.z) > 0.3) break; }
    p = q; t += 0.5 / 2.9; seen.push(p); const old = seen[seen.length - 90]; if (old && Math.hypot(old.x - p.x, old.z - p.z) < 5) { side = -side; seen.length = 0; }
  }
  assert.ok(Math.hypot(p.x - K.x, p.z - K.z) <= 10, `stuck at ${p.x.toFixed(0)},${p.z.toFixed(0)}`); console.log('walk', t.toFixed(0), 's at walking pace');
});
test('help has a road to the Leuchtturm', () => {
  const r = approach(city, -1351, -43, 330), e = r.at(-1)!; assert.ok(r.length > 5); assert.ok(Math.hypot(e.x + 1351, e.z + 43) < 40);
  for (let i = 1; i < r.length; i++) assert.ok(Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z) < 80);
});
test('the arrow leads to the hill and back without running into a house', () => {
  const yard = { x: -1351, z: -43 }, env = cityEnv(city, inside, terrain);
  for (const [from, to] of [[yard, K], [K, yard]]) {
    const way = createGuide(env, from, to); let p = { ...from }, d = 0;
    while (d < 1000 && Math.hypot(p.x - to.x, p.z - to.z) > 3) { // walks straight at the arrow, no cleverness
      const q = way.next(p)!, l = Math.hypot(q.x - p.x, q.z - p.z) || 1, n = collideCity(city, { x: p.x + ((q.x - p.x) / l) * 0.3, z: p.z + ((q.z - p.z) / l) * 0.3 }, 0.38); d += 0.3; p = n;
    }
    assert.ok(d < 800, `did not arrive, at ${p.x.toFixed(0)},${p.z.toFixed(0)}`);
    const near = way.before(from, 34), left = way.next(near!)!.length; assert.ok(left > 20 && left < 45, `shortcut ends ${left} m before`);
  }
});
test('boxes push out on the nearest side, also from inside', () => {
  const o = { x: 10, z: 5 }, out = (x: number, z: number) => pushBox({ x, z }, 0.4, o, 0, 1, 3, 1); // long side along z
  assert.deepEqual(out(12, 5), { x: 12, z: 5 });
  assert.ok(Math.abs(Math.abs(out(11.2, 5).x - 10) - 1.4) < 1e-9);
  assert.ok(Math.abs(Math.abs(out(10.6, 5.5).x - 10) - 1.4) < 1e-9);
  assert.ok(Math.abs(out(10, 8.2).z - 8.4) < 1e-9);
});
test('the way out of a room goes around a table', () => {
  const free = (x: number, z: number) => x > 0 && x < 6 && z > 0 && z < 6 && !(x > 1 && x < 6 && z > 2 && z < 3), g = createRoomGuide(free, [0, 0, 6, 6], { x: 3, z: 0.6 }), p = { x: 4, z: 5 };
  for (let i = 0; i < 400 && Math.hypot(p.x - 3, p.z - 0.6) > 0.4; i++) { const n = g.next(p)!, d = Math.hypot(n.x - p.x, n.z - p.z) || 1, s = Math.min(0.1, d); p.x += (n.x - p.x) / d * s; p.z += (n.z - p.z) / d * s; assert.ok(!(p.x > 1.2 && p.z > 2.2 && p.z < 2.8), `${p.x} ${p.z}`); }
  assert.ok(Math.hypot(p.x - 3, p.z - 0.6) <= 0.4);
});

test('nobody makes a fire near the fuel, and the Kogelhof stands on flat, empty ground', () => {
  const [x, z] = fireAt('winter'); for (const [a, b, what] of [[7.8, 5.9, 'canisters'], [9.5, 5, 'generator'], [-4.75, 3.15, 'canister of the small generator'], [-5.5, 3.3, 'small generator'], [-9, 6.5, 'tent']] as const) assert.ok(Math.hypot(x - a, z - b) > (what === 'tent' ? 8 : 10), `${what} is too near`);
  const farm = fs.readFileSync(new URL('../src/world/farm.ts', import.meta.url), 'utf8').match(/FARM = \{ x: (-?\d+), z: (-?\d+)/)!.slice(1).map(Number); let low = 1e9, high = -1e9;
  for (let i = -14; i <= 14; i += 2) for (let j = -14; j <= 16; j += 2) { const h = terrain.heightAt(farm[0] + i, farm[1] + j); low = Math.min(low, h); high = Math.max(high, h); assert.equal(city.buildingAt(farm[0] + i, farm[1] + j), null); }
  assert.ok(high - low < 1.2, `the yard of the farm leans by ${high - low} m`);
  for (const [a, b] of [[-8.4, 0], [8.4, 0], [-8.4, -9], [8.4, -9], [-1.6, 15.6], [-9.6, 5.4]]) assert.ok(Math.hypot(farm[0] + a - GLADE[0], farm[1] + b - GLADE[1]) < GLADE[2] - 4, `a tree may stand at ${a}, ${b} of the farm`); // stable, camera, fire engine
});
