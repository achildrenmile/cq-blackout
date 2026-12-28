// Every roof of the city: no inner outline may turn over or cross itself, or the roof shows as torn spikes.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseCity, type Pt } from '../src/world/city-data.ts';
import { hipRoof, crosses, area, clean, square } from '../src/world/roof.ts';
const b = fs.readFileSync(new URL('../public/data/city.bin', import.meta.url)), city = parseCity(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
test('no roof of the city has a reversed or crossing outline', () => {
  let hips = 0, flat = 0, small = 0; const bad = [];
  for (const c of city.chunks.values()) for (const h of city.read(c).buildings) {
    if (!h.roof || (h.roof === 1 && square(h.pts))) continue; const r = hipRoof(h.pts); if (!r) { flat++; continue; } hips++; if (r.inset < 1.5) small++;
    const s = Math.sign(area(h.pts)); let last = area(r.eave) * s;
    for (const g of r.rings) {
      const a = area(g.high) * s, where = `${h.pts[0]} inset ${g.h1.toFixed(2)}`; if (a < -0.05 || a > last + 0.05 || crosses(g.high) || g.low.length !== g.high.length || g.high.flat().some((v) => !Number.isFinite(v))) bad.push(where); last = a;
      g.low.forEach((p, i) => { const j = (i + 1) % g.low.length, q = g.low[j], u = g.high[i], v = g.high[j]; if ((q[0] - p[0]) * (v[0] - u[0]) + (q[1] - p[1]) * (v[1] - u[1]) < -0.02) bad.push('reversed ' + where); });
      for (const p of g.high) if (p[0] < h.box[0] - 1.6 || p[0] > h.box[2] + 1.6 || p[1] < h.box[1] - 1.6 || p[1] > h.box[3] + 1.6) bad.push('outside ' + where);
    }
  }
  console.log(`roofs: ${hips} hipped, ${flat} left flat, ${small} low`); assert.deepEqual(bad.slice(0, 5), []); assert.ok(hips > 5000); assert.ok(flat < hips * 0.03, `${flat} flat`);
});
test('a rectangle gets a ridge, an L keeps its corner, small steps vanish', () => {
  const box = hipRoof(([[0, 0], [0, 8], [20, 8], [20, 0]] as Pt[]).reverse())!; assert.equal(box.top, null); assert.ok(Math.abs(box.inset - 4) < 0.01);
  const L = hipRoof([[0, 0], [20, 0], [20, 8], [8, 8], [8, 20], [0, 20]])!; assert.ok(L.inset > 3.5 && L.eave.length === 6);
  for (const k of [0.7, -0.7]) { const p = clean([[0, 0], [10, 0], [10, k], [20, k], [20, 10], [0, 10]]); assert.equal(p.length, 4); assert.ok(Math.abs(area(p) - (k > 0 ? 200 : 214)) < 0.1, String(area(p))); } // the outer line stays
});
