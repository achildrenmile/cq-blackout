// The mission on the real map: radio paths, the walk up the hill and the road to the Leuchtturm.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseCity, collideCity } from '../src/world/city-data.js';
import { parseTerrain } from '../src/world/terrain-data.js';
import { approach } from '../src/world/routes.js';
import { PLACES } from '../src/world/places.js';
import { createNetwork } from '../src/radio/network.js';
const load = (f) => { const b = fs.readFileSync(new URL('../public/data/' + f, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const city = parseCity(load('city.bin')), terrain = parseTerrain(load('terrain.bin')), K = PLACES.kreuzbergl, Z = PLACES.leitstelle;
const net = () => {
  const n = createNetwork({ groundAt: terrain.heightAt, clutterAt: city.heightAt });
  n.addNode({ id: 'leuchtturm', x: -1348, z: -48, h: 2, modes: ['mesh'] }); // box beside the door
  n.addNode({ id: 'leitstelle', x: Z.x, z: Z.z, h: city.heightAt(Z.x, Z.z) + 8 }); return n;
};
const yard = [[-1354, -34], [-1349, -42], [-1360, -30], [-1342, -34]];
test('no radio path from the yard without the relay', () => {
  const n = net(); for (const [x, z] of yard) for (const mode of ['pmr', 'mesh']) { n.addNode({ id: 'player', x, z, h: 1.6 }); const r = n.route('player', 'leitstelle', mode); assert.equal(r.ok, false, `${mode} ${x},${z} margin ${r.weakest?.margin}`); }
});
test('a node anywhere in the target area on the hill closes the gap', () => {
  const n = net(), bad = []; for (let r = 0; r <= 30; r += 6) for (let k = 0; k < 12; k++) { n.addNode({ id: 'kreuzbergl', x: K.x + r * Math.cos(k * 0.5236), z: K.z + r * Math.sin(k * 0.5236), h: 3, modes: ['mesh'] }); const q = n.route('leuchtturm', 'leitstelle', 'mesh'); if (!q.ok) bad.push([r, k, q.weakest.margin.toFixed(1)]); }
  assert.deepEqual(bad, []);
  n.addNode({ id: 'kreuzbergl', x: K.x, z: K.z, h: 3, modes: ['mesh'] }); for (const [x, z] of yard) { n.addNode({ id: 'player', x, z, h: 1.6 }); assert.ok(n.route('player', 'leitstelle', 'mesh').ok); }
});
test('the hill can be reached on foot without getting stuck', () => {
  let p = { x: -1354, z: -34 }, side = 1, t = 0; const seen = [];
  while (Math.hypot(p.x - K.x, p.z - K.z) > 10 && t < 400) { // walk towards the hill, slide along walls like a person would
    const a = Math.atan2(K.z - p.z, K.x - p.x); let q;
    for (const turn of [0, 0.6, 1.2, 1.7, 2.3]) { q = collideCity(city, { x: p.x + Math.cos(a + turn * side) * 0.5, z: p.z + Math.sin(a + turn * side) * 0.5 }, 0.38); if (Math.hypot(q.x - p.x, q.z - p.z) > 0.3) break; }
    p = q; t += 0.5 / 2.9; seen.push(p); const old = seen[seen.length - 90]; if (old && Math.hypot(old.x - p.x, old.z - p.z) < 5) { side = -side; seen.length = 0; }
  }
  assert.ok(Math.hypot(p.x - K.x, p.z - K.z) <= 10, `stuck at ${p.x.toFixed(0)},${p.z.toFixed(0)}`); console.log('walk', t.toFixed(0), 's at walking pace');
});
test('help has a road to the Leuchtturm', () => {
  const r = approach(city, -1351, -43, 330), e = r.at(-1); assert.ok(r.length > 5); assert.ok(Math.hypot(e.x + 1351, e.z + 43) < 40);
  for (let i = 1; i < r.length; i++) assert.ok(Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z) < 80);
});
