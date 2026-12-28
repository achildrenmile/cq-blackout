// The squares behind near() and buildingAt() must give what a walk over all chunks gives, in the same order.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseCity, inside } from '../src/world/city-data.ts';
import { smoothUp, around } from '../src/world/lists.ts';
const b = fs.readFileSync(new URL('../public/data/city.bin', import.meta.url)), city = parseCity(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), { size, x0, z0 } = city;
function slow(x: number, z: number, r: number) { const m = r + 60, out = []; for (let cz = Math.floor((z - m - z0) / size); cz <= Math.floor((z + m - z0) / size); cz++) for (let cx = Math.floor((x - m - x0) / size); cx <= Math.floor((x + m - x0) / size); cx++) { const c = cx >= 0 && cz >= 0 && city.at(cx, cz); if (c) for (const h of city.read(c).buildings) if (x > h.box[0] - r && x < h.box[2] + r && z > h.box[1] - r && z < h.box[3] + r) out.push(h); } return out; }
test('houses near a point are the same as in a walk over all chunks', () => {
  const halls = [...city.chunks.values()].flatMap((c) => city.read(c).buildings.filter((h) => h.box[2] - h.box[0] > 120)); let s = 5, found = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; assert.ok(halls.length > 10);
  for (let i = 0; i < 6000; i++) { const h = halls[i % halls.length], big = i % 3 === 0, x = big ? h.box[0] + rnd() * (h.box[2] - h.box[0]) : -4200 + rnd() * 8600, z = big ? h.box[1] + rnd() * (h.box[3] - h.box[1]) : -4200 + rnd() * 7600, r = [0.38, 8, 19, 60, 110][i % 5];
    const a = slow(x, z, r), q = city.near(x, z, r); assert.ok(a.length === q.length && a.every((e, k) => e === q[k]), `${x} ${z} ${r}`); const at = slow(x, z, 0).find((e) => inside(e.pts, x, z)) ?? null; assert.equal(city.buildingAt(x, z), at); if (at) found++; }
  assert.ok(found > 500);
});
test('normals of a mesh point up and its sphere holds every point', () => {
  const P = new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1]), N = new Float32Array(12); smoothUp(P, N, [0, 1, 2, 1, 3, 2], 0, 6, 0, 4); for (let i = 0; i < 4; i++) { assert.ok(N[i * 3 + 1] > 0); assert.ok(Math.abs(Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) - 1) < 1e-6); }
  const c = {} as { x: number; y: number; z: number }, s = around(P, { center: { set: (x, y, z) => Object.assign(c, { x, y, z }) }, radius: 0 }); for (let i = 0; i < 12; i += 3) assert.ok(Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z) <= s.radius + 1e-6);
});
