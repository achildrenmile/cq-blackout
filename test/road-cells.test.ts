import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseCity } from '../src/world/city-data.ts';
import { createRoadCells } from '../src/world/road-cells.ts';
const b = fs.readFileSync(new URL('../public/data/city.bin', import.meta.url)), city = parseCity(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));

test('road squares and the way to the kerb agree with a plain search', () => {
  const near = [...city.chunks.values()].sort((a, c) => Math.hypot(a.ox, a.oz) - Math.hypot(c.ox, c.oz)).slice(0, 6), cells = createRoadCells(), plain = new Set(), all: number[][] = []; let asked = 0;
  const key = (x: number, z: number) => ((x + 9000) / 4 | 0) * 65536 + ((z + 9000) / 4 | 0), check = () => { for (let i = 0; i < 6000; i++) { const x = near[0].ox - 200 + (i * 37.31) % 900, z = near[0].oz - 200 + (i * 91.77) % 900; assert.equal(cells.has(x, z), plain.has(key(x, z)));
    let best = 9; for (const [ax, az, bx, bz, half] of all) { const ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); best = Math.min(best, Math.hypot(x - ax - ex * t, z - az - ez * t) - half); } const g = cells.gap(x, z); if (best < .9) { assert.ok(Math.abs(g - best) < 1e-6, `${x} ${z}: ${g} ${best}`); asked++; } else assert.ok(g >= .9 - 1e-6); } };
  for (const c of near) { // chunks come one after the other, and somebody asks in between
    for (const r of city.read(c).roads) for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az); if (l < .1) continue; const ux = (bx - ax) / l, uz = (bz - az) / l; cells.add(ax, az, bx, bz, l, r.width, 1, r.width / 2); all.push([ax, az, bx, bz, r.width / 2]); for (let s = 0; s <= l; s += 2) for (let w = -r.width / 2 - 1; w <= r.width / 2 + 1; w += 2) plain.add(key(ax + ux * s - uz * w, az + uz * s + ux * w)); }
    check();
  }
  assert.ok(asked > 500); assert.equal(cells.has(1e5, 0), false);
});
test('the whole town lies inside the squares', () => { for (const c of city.chunks.values()) for (const v of [c.ox, c.oz, c.ox + city.size, c.oz + city.size]) assert.ok(Math.abs(v) < 8900); });
