// Bakes the light of the Leuchtturm rooms: node tools/bake-interior.ts [samples]  ->  public/data/interior.bin
// Small path tracer over the vertices of src/world/interior-geo.ts: lamps with soft shadows plus two bounces.
// Run it after every change of the geometry. 3 bytes per vertex, sqrt(light / 4).
import fs from 'node:fs'; import os from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { buildInterior, LAMPS, K } from '../src/world/interior-geo.ts';
const N = Number((isMainThread ? process.argv[2] : workerData.n) ?? 96), { solid, paper } = buildInterior(), nS = solid.p.length / 3, nP = paper.p.length / 3, total = nS + nP;
if (isMainThread) {
  const jobs = Math.max(1, os.cpus().length - 1), out = new Float32Array(total * 3), t0 = Date.now();
  await Promise.all(Array.from({ length: jobs }, (_, j) => new Promise<void>((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { j, jobs, n: N } }); w.on('error', no); w.on('message', (r) => { for (let i = j, k = 0; i < total; i += jobs, k += 3) out.set(r.subarray(k, k + 3), i * 3); ok(); }); })));
  // Take the noise out: average with neighbours on the same plane, only on finely divided surfaces
  const near = Array.from({ length: nS }, (): number[] => []); for (let i = 0; i < solid.i.length; i += 3) for (let a = 0; a < 3; a++) { const x = solid.i[i + a], y = solid.i[i + (a + 1) % 3]; near[x].push(y); near[y].push(x); }
  const src = out.slice(); for (let i = 0; i < nS; i++) { const l = near[i].filter((j) => solid.n[i * 3] * solid.n[j * 3] + solid.n[i * 3 + 1] * solid.n[j * 3 + 1] + solid.n[i * 3 + 2] * solid.n[j * 3 + 2] > 0.95); if (l.length < 4) continue; for (let k = 0; k < 3; k++) { let s = src[i * 3 + k] * 2; for (const j of l) s += src[j * 3 + k]; out[i * 3 + k] = s / (l.length + 2); } }
  const bytes = new Uint8Array(total * 3); let sum = 0; for (let i = 0; i < bytes.length; i++) { sum += out[i]; bytes[i] = Math.round(Math.sqrt(Math.min(1, out[i] / 4)) * 255); }
  fs.writeFileSync(new URL('../public/data/interior.bin', import.meta.url), bytes); console.log(`${nS} + ${nP} vertices, ${solid.i.length / 3} triangles, mean light ${(sum / bytes.length).toFixed(3)}, ${bytes.length} bytes, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
} else {
  // Triangles without the glowing parts (the lamps are points inside them)
  const T: number[] = []; for (let i = 0; i < solid.i.length; i += 3) if (solid.c[solid.i[i] * 4 + 3] !== K.glow) T.push(solid.i[i], solid.i[i + 1], solid.i[i + 2]);
  const n = T.length / 3, P = solid.p, cx = new Float32Array(n * 3), idx = Array.from({ length: n }, (_, i) => i); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) cx[i * 3 + k] = (P[T[i * 3] * 3 + k] + P[T[i * 3 + 1] * 3 + k] + P[T[i * 3 + 2] * 3 + k]) / 3;
  const nodes: { b: number[]; l: number; r: number; t: number[] | null }[] = []; // [min, max, left/start, right, count]
  (function build(list: number[]): number { const me = nodes.length, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const t of list) for (let v = 0; v < 3; v++) for (let k = 0; k < 3; k++) { const q = P[T[t * 3 + v] * 3 + k]; if (q < b[k]) b[k] = q; if (q > b[k + 3]) b[k + 3] = q; } const node: (typeof nodes)[number] = { b, l: -1, r: -1, t: null }; nodes.push(node); if (list.length <= 4) { node.t = list; return me; } const ax = [0, 1, 2].sort((p, q) => b[q + 3] - b[q] - (b[p + 3] - b[p]))[0]; list.sort((p, q) => cx[p * 3 + ax] - cx[q * 3 + ax]); const h = list.length >> 1; node.l = build(list.slice(0, h)); node.r = build(list.slice(h)); return me; })(idx);
  const st = new Int32Array(64); let hitT = 0, hitI = -1;
  function trace(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, any: boolean) {
    hitI = -1; hitT = max; const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let sp = 0; st[sp++] = 0;
    while (sp) {
      const q = nodes[st[--sp]], b = q.b; let a = (b[0] - ox) * ix, c = (b[3] - ox) * ix, lo = Math.min(a, c), hi = Math.max(a, c); a = (b[1] - oy) * iy; c = (b[4] - oy) * iy; lo = Math.max(lo, Math.min(a, c)); hi = Math.min(hi, Math.max(a, c)); a = (b[2] - oz) * iz; c = (b[5] - oz) * iz; lo = Math.max(lo, Math.min(a, c)); hi = Math.min(hi, Math.max(a, c)); if (hi < Math.max(lo, 0) || lo > hitT) continue;
      if (!q.t) { st[sp++] = q.l; st[sp++] = q.r; continue; }
      for (const t of q.t) {
        const A = T[t * 3] * 3, B = T[t * 3 + 1] * 3, C = T[t * 3 + 2] * 3, ax = P[A], ay = P[A + 1], az = P[A + 2], e1x = P[B] - ax, e1y = P[B + 1] - ay, e1z = P[B + 2] - az, e2x = P[C] - ax, e2y = P[C + 1] - ay, e2z = P[C + 2] - az;
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-10) continue; const f = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * f; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * f; if (v < 0 || u + v > 1) continue; const d = (e2x * qx + e2y * qy + e2z * qz) * f; if (d > 1e-4 && d < hitT) { hitT = d; hitI = t; if (any) return true; }
      }
    }
    return hitI >= 0;
  }
  let s = 12345 + workerData.j * 7919; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  function direct(x: number, y: number, z: number, nx: number, ny: number, nz: number, out: number[], m: number) { // light of all lamps, m shadow rays each
    for (const l of LAMPS) {
      const [lx, ly, lz] = l.p, ex = lx - x, ey = ly - y, ez = lz - z, dd = ex * ex + ey * ey + ez * ez; if (dd > 120 || l.i / dd < 0.004) continue; let sum = 0;
      for (let i = 0; i < m; i++) { const j = 0.09, dx = ex + (rnd() - 0.5) * 2 * j * (ly > 2.7 ? 4 : 1), dy = ey + (rnd() - 0.5) * j * (ly > 2.7 ? 0.1 : 1), dz = ez + (rnd() - 0.5) * 2 * j, d = Math.hypot(dx, dy, dz), c = (dx * nx + dy * ny + dz * nz) / d; const down = ly > 2.7 ? Math.max(0, dy / d) * 1.5 : 1; if (c <= 0 || !down) continue; if (!trace(x, y, z, dx / d, dy / d, dz / d, d - 0.07, true)) sum += down * c / Math.max(d * d, 0.05); }
      if (sum) for (let k = 0; k < 3; k++) out[k] += l.c[k] * l.i * sum / m;
    }
  }
  const dir = (nx: number, ny: number, nz: number): [number, number, number] => { for (;;) { let x = rnd() * 2 - 1, y = rnd() * 2 - 1, z = rnd() * 2 - 1; const l = x * x + y * y + z * z; if (l > 1 || l < 1e-4) continue; const q = 1 / Math.sqrt(l); x = x * q + nx; y = y * q + ny; z = z * q + nz; const m = Math.hypot(x, y, z); if (m > 1e-3) return [x / m, y / m, z / m]; } };
  const res = [];
  for (let i = workerData.j; i < total; i += workerData.jobs) {
    const S = i < nS ? solid : paper, k = (i < nS ? i : i - nS) * 3; let nx = S.n[k], ny = S.n[k + 1], nz = S.n[k + 2]; const x = S.p[k] + nx * 0.02, y = Math.max(0.012, S.p[k + 1] + ny * 0.02), z = S.p[k + 2] + nz * 0.02, L = [0, 0, 0];
    direct(x, y, z, nx, ny, nz, L, 10);
    const ind = [0, 0, 0]; for (let r = 0; r < N; r++) {
      let ox = x, oy = y, oz = z, d = dir(nx, ny, nz), w = [1, 1, 1];
      for (let b = 0; b < 3; b++) {
        if (!trace(ox, oy, oz, ...d, 40, false)) break; const t = hitI, h = hitT, A = T[t * 3], B = T[t * 3 + 1] * 3, C = T[t * 3 + 2] * 3, a = A * 3; let gx = (P[B + 1] - P[a + 1]) * (P[C + 2] - P[a + 2]) - (P[B + 2] - P[a + 2]) * (P[C + 1] - P[a + 1]), gy = (P[B + 2] - P[a + 2]) * (P[C] - P[a]) - (P[B] - P[a]) * (P[C + 2] - P[a + 2]), gz = (P[B] - P[a]) * (P[C + 1] - P[a + 1]) - (P[B + 1] - P[a + 1]) * (P[C] - P[a]); const g = Math.hypot(gx, gy, gz) || 1; gx /= g; gy /= g; gz /= g; if (gx * d[0] + gy * d[1] + gz * d[2] > 0) { gx = -gx; gy = -gy; gz = -gz; }
        ox += d[0] * h + gx * 0.004; oy += d[1] * h + gy * 0.004; oz += d[2] * h + gz * 0.004; const wall = solid.c[A * 4 + 3] === K.wall && oy < 1.25 ? 0.35 : 0.85; for (let c = 0; c < 3; c++) w[c] *= solid.c[A * 4 + c] * wall; const e = [0, 0, 0]; direct(ox, oy, oz, gx, gy, gz, e, 1); for (let c = 0; c < 3; c++) ind[c] += w[c] * e[c]; d = dir(gx, gy, gz);
      }
    }
    for (let c = 0; c < 3; c++) res.push(L[c] + ind[c] / N + 0.012);
  }
  parentPort!.postMessage(Float32Array.from(res));
}
