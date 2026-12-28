import { Earcut } from 'three/src/extras/Earcut.js';
import type { HeightAt } from '../core/context.ts';
import { inside, type Building, type ChunkInfo, type CityData, type Pt, type Road } from './city-data.ts';
import { stock } from './stock.ts';
import { hipRoof, square } from './roof.ts';
import { createStreets, paved, PAVE } from './streets.ts';
import { Floats, Indices, ballOf, smoothUp, type Ball } from './lists.ts';
// The numbers of the houses and roads of one chunk. Pure and without the rest of three.js: it runs in the worker of crew.ts, or on the page where there is none.
/** A colour as the shader takes it. */
export type Tone = { r: number; g: number; b: number };
type Buf = Float32Array<ArrayBuffer>;
/** Numbers of one mesh by attribute, and the sphere around it. */
export type Walls = { position: Buf; normal: Buf; color: Buf; cell: Buf; aux: Buf; ball: Ball };
export type Lanes = { position: Buf; normal: Buf; rd: Buf; re: Buf; index: Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>; ball: Ball };
export type MadeChunk = { houses: Walls | null; roads: Lanes | null };
export type Mesher = ReturnType<typeof createMesher>;
const FLOOR_H = [2.6, 3.0, 5.0, 3.3, 40];
const CELL_W = [9, 3.1, 7, 2.9, 5];
const linear = (c: number) => (c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4));
/** '#rrggbb' as THREE.Color reads it. */
export const rgb = (hex: string): Tone => { const n = parseInt(hex.slice(1), 16); return { r: linear((n >> 16 & 255) / 255), g: linear((n >> 8 & 255) / 255), b: linear((n & 255) / 255) }; };
const dim = (c: Tone, k: number): Tone => ({ r: c.r * k, g: c.g * k, b: c.b * k });
/** Triangles of a flat outline, as THREE.ShapeUtils makes them. */
function fill(l: Pt[]) { let n = l.length; if (n > 2 && l[0][0] === l[n - 1][0] && l[0][1] === l[n - 1][1]) n--; const v: number[] = []; for (let i = 0; i < n; i++) v.push(l[i][0], l[i][1]); return Earcut.triangulate(v, []); }

export function createMesher({ data, heightAt, snow, low }: { data: CityData; heightAt: HeightAt; snow: boolean; low: boolean }) {
  const COLOURS = new Map<string, Tone>(), colour = (hex: string) => { let c = COLOURS.get(hex); if (!c) COLOURS.set(hex, (c = rgb(hex))); return c; }; // reading a colour code is slow, there are few
  const BP = new Floats(3e5), BN = new Floats(3e5), BC = new Floats(3e5), BU = new Floats(2e5), BA = new Floats(4e5);
  const put = (x: number, y: number, z: number, n: number[], c: Tone, u: number, v: number, aux: number[]) => {
    let a = BP.room(3), i = BP.n; a[i] = x; a[i + 1] = y; a[i + 2] = z; BP.n = i + 3; a = BN.room(3); a[i] = n[0]; a[i + 1] = n[1]; a[i + 2] = n[2]; BN.n = i + 3; a = BC.room(3); a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; BC.n = i + 3;
    a = BU.room(2); i = BU.n; a[i] = u; a[i + 1] = v; BU.n = i + 2; a = BA.room(4); i = BA.n; a[i] = aux[0]; a[i + 1] = aux[1]; a[i + 2] = aux[2]; a[i + 3] = aux[3]; BA.n = i + 4;
  };
  const tri = (a: number[], b: number[], c: number[], col: Tone, aux: number[]) => { // flat-shaded, forced to face up
    const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], fx = c[0] - a[0], fy = c[1] - a[1], fz = c[2] - a[2]; let x = ey * fz - ez * fy, y = ez * fx - ex * fz, z = ex * fy - ey * fx; if (y < 0) { [b, c] = [c, b]; x = -x; y = -y; z = -z; }
    const l = Math.hypot(x, y, z) || 1, n = [x / l, y / l, z / l]; put(a[0], a[1], a[2], n, col, 0, 0, aux); put(b[0], b[1], b[2], n, col, 0, 0, aux); put(c[0], c[1], c[2], n, col, 0, 0, aux);
  };
  function* buildBuildings(list: Building[]): Generator<void, Walls | null> {
    let done = 0; for (const b of list) {
      if (++done % 6 === 0) yield;
      const p = b.pts, n = p.length, own = stock(b), tall = own.tall ?? b.height, y1 = b.base + tall, fh = tall / Math.max(1, Math.round(tall / FLOOR_H[b.cls]));
      const col = dim(colour(own.wall), b.cls === 2 ? .7 : .80 + .16 * ((b.seed * 37) % 1)); { const y = (col.r + col.g + col.b) / 3; col.r += (y - col.r) * .30; col.g += (y * .985 - col.g) * .30; col.b += (y * .94 - col.b) * .30; } const rc = b.cls === 0 || b.cls === 2 ? colour(['#46444a', '#4f4a47', '#5d4238'][b.seed * 255 % 3 | 0]) : dim(colour(own.tile), .62);
      const kind = b.cls === 0 ? 5 : b.cls === 4 ? 7 : b.cls;
      const wall = (a: Pt, c: Pt, top0: number, top1: number, y0 = b.base - 1.2) => {
        const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) return; const nn = [-dz / L, 0, dx / L];
        const cells = Math.floor(L / CELL_W[b.cls] + 0.45), k = (L < 2 || cells < 1) && kind !== 1 && kind !== 3 ? 4 : kind, cw = L / Math.max(1, cells), aux = [cw, fh, b.seed, k + 16 * Math.round(tall / fh) + 1024 * (own.style + (own.shops ? 4 : 0))], v = (y: number) => (y - b.base) / fh, uL = Math.max(1, cells);
        put(a[0], y0, a[1], nn, col, 0, v(y0), aux); put(c[0], y0, c[1], nn, col, uL, v(y0), aux); put(c[0], top1, c[1], nn, col, uL, v(top1), aux);
        put(a[0], y0, a[1], nn, col, 0, v(y0), aux); put(c[0], top1, c[1], nn, col, uL, v(top1), aux); put(a[0], top0, a[1], nn, col, 0, v(top0), aux);
      };
      const ra = [1, 1, b.seed, 0]; let ridge = 0;
      // Footprints run clockwise seen from above, so walls are walked backwards to face outwards.
      for (let i = 0, j = n - 1; i < n; j = i++) wall(p[i], p[j], y1, y1, i === b.open ? b.base + 3.1 : undefined);
      if (b.roof === 1 && square(p)) {
        const d = (i: number, j: number) => Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]), k = d(0, 1) >= d(1, 2) ? 0 : 1, q = [0, 1, 2, 3].map((i) => p[(i + k) % 4]);
        const span = (d((1 + k) % 4, (2 + k) % 4)), rise = ridge = Math.min(5.5, span * 0.42), m = (a: Pt, c: Pt): Pt => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], r0 = m(q[3], q[0]), r1 = m(q[1], q[2]);
        const o = 0.45, ax = r1[0] - r0[0], az = r1[1] - r0[1], al = Math.hypot(ax, az) || 1, ux = ax / al * o, uz = az / al * o;
        const eave = (e: Pt, r: Pt, s: number) => { const ex = e[0] - r[0], ez = e[1] - r[1], l = Math.hypot(ex, ez) || 1; return [e[0] + ex / l * o + ux * s, y1 - rise * (o / l), e[1] + ez / l * o + uz * s]; };
        const R0 = [r0[0] - ux, y1 + rise, r0[1] - uz], R1 = [r1[0] + ux, y1 + rise, r1[1] + uz], a0 = eave(q[0], r0, -1), a1 = eave(q[1], r1, 1), a2 = eave(q[2], r1, 1), a3 = eave(q[3], r0, -1);
        tri(a0, a1, R1, rc, ra); tri(a0, R1, R0, rc, ra); tri(a2, a3, R0, rc, ra); tri(a2, R0, R1, rc, ra);
        const edge = colour('#6a665e'), ea = [1, 1, b.seed, 4], ox = (q[0][0] + q[2][0]) / 2, oz = (q[0][1] + q[2][1]) / 2, T = .2;
        for (const [u, v] of [[a0, a1], [a1, R1], [R0, a0], [a2, a3], [a3, R0], [R1, a2]]) { // thickness of the roof
          const dx = v[0] - u[0], dz = v[2] - u[2], l = Math.hypot(dx, dz) || 1; let nn = [-dz / l, 0, dx / l]; const w = [[u[0], u[1] - T, u[2]], [v[0], v[1] - T, v[2]], v, u]; let f = [0, 1, 2, 0, 2, 3]; if (nn[0] * ((u[0] + v[0]) / 2 - ox) + nn[2] * ((u[2] + v[2]) / 2 - oz) < 0) { nn = nn.map((t) => -t); f = [0, 2, 1, 0, 3, 2]; } for (const i of f) put(w[i][0], w[i][1], w[i][2], nn, edge, 0, 9, ea); }
        const gable = (u: Pt, v: Pt, r: Pt) => { const dx = v[0] - u[0], dz = v[1] - u[1], L = Math.hypot(dx, dz) || 1; let nn = [-dz / L, 0, dx / L]; const cx = (q[0][0] + q[2][0]) / 2, cz = (q[0][1] + q[2][1]) / 2; let A1 = u, B1 = v;
          if (nn[0] * (r[0] - cx) + nn[2] * (r[1] - cz) < 0) { nn = nn.map((t) => -t); A1 = v; B1 = u; } const x = [1, rise, b.seed, 6 + 1024 * own.style], w = L / 2; put(A1[0], y1, A1[1], nn, col, -w, 0, x); put(B1[0], y1, B1[1], nn, col, w, 0, x); put(r[0], y1 + rise, r[1], nn, col, 0, 1, x); };
        gable(q[3], q[0], r0); gable(q[1], q[2], r1);
      } else {
        const lid = (l: Pt[], y: number) => { const f = fill(l), at = (i: number) => [l[f[i]][0], y, l[f[i]][1]]; for (let i = 0; i < f.length; i += 3) tri(at(i), at(i + 1), at(i + 2), rc, ra); };
        const hip = b.roof && n > 3 ? hipRoof(p) : null, up = .72;
        if (!hip) lid(p.map((v: number[], i: number) => { const a = p[(i + n - 1) % n], c = p[(i + 1) % n], l1 = Math.hypot(v[0] - a[0], v[1] - a[1]) || 1, l2 = Math.hypot(c[0] - v[0], c[1] - v[1]) || 1, n1 = [(v[1] - a[1]) / l1, (a[0] - v[0]) / l1], n2 = [(c[1] - v[1]) / l2, (v[0] - c[0]) / l2], k = .38 / Math.max(.5, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [v[0] + (n1[0] + n2[0]) * k, v[1] + (n1[1] + n2[1]) * k]; }), y1 + .075); // as far as the gutter
        else {
          if (hip.eave.length !== n) lid(p, y1 + .01); // the roof ignores small steps in the wall
          const over = .38, y0 = y1 + .075 + over * up; ridge = .35 + hip.inset * up; // eaves reach over the gutter
          hip.rings.forEach(({ low, high, h0, h1 }, k) => {
            if (!k) { const f = over / (h1 - h0); low = low.map((v: number[], i: number) => [v[0] - (high[i][0] - v[0]) * f, v[1] - (high[i][1] - v[1]) * f]); h0 = -over; }
            for (let i = 0; i < low.length; i++) { const j = (i + 1) % low.length, at = (v: Pt, h: number) => [v[0], y0 + h * up, v[1]], a = at(low[i], h0), c = at(low[j], h0), d = at(high[j], h1), e = at(high[i], h1); if (Math.hypot(d[0] - e[0], d[2] - e[2]) > .05) tri(a, d, e, rc, ra); tri(a, c, d, rc, ra); }
          });
          if (hip.top) lid(hip.top, y0 + hip.inset * up);
        }
      }
      if (b.cls === 1 || b.cls === 3) { // chimneys
        const cx = p.reduce((q, v) => q + v[0], 0) / n, cz = p.reduce((q, v) => q + v[1], 0) / n, k = b.cls === 3 ? 3 : 1, e = [p[1][0] - p[0][0], p[1][1] - p[0][1]], l = Math.hypot(...e) || 1, u = [e[0] / l, e[1] / l], brick = colour(b.seed > .5 ? '#6d4a3c' : '#8d8a82'), x4 = [1, 1, b.seed, 4];
        for (let i = 0; i < k; i++) { const o = (i - (k - 1) / 2) * Math.min(9, l * .3) + (b.seed - .5) * 2, X = cx + u[0] * o - u[1] * 1.1, Z = cz + u[1] * o + u[0] * 1.1; if (!inside(p, X, Z)) continue; const Y = y1 + ridge + (b.roof ? .9 : 1.4), at = (s: number, t: number, y: number) => [X + u[0] * s * .32 - u[1] * t * .28, y, Z + u[1] * s * .32 + u[0] * t * .28], ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
          ring.forEach((a, i) => { const c = ring[(i + 1) % 4], N = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], nn = [u[0] * N[0] - u[1] * N[1], 0, u[1] * N[0] + u[0] * N[1]], q = [at(a[0], a[1], y1 + .2), at(c[0], c[1], y1 + .2), at(c[0], c[1], Y), at(a[0], a[1], Y)]; for (const v of [q[0], q[2], q[1], q[0], q[3], q[2]]) put(v[0], v[1], v[2], nn, brick, 0, 9 + (v[1] - y1), x4); });
          const top = ring.map((a) => at(a[0] * 1.2, a[1] * 1.2, Y + .03)); tri(top[0], top[1], top[2], rc, ra); tri(top[0], top[2], top[3], rc, ra); }
      }
    }
    if (!BP.n) return null; const position = BP.take(); return { position, normal: BN.take(), color: BC.take(), cell: BU.take(), aux: BA.take(), ball: ballOf(position) };
  }
  const streets = createStreets(data), SNOW = snow;
  // Rounded corners as in the shader: distance to the kerb from the own edge and the next carriageway
  const kerbAt = (own: number, other: number) => 2.5 - Math.hypot(Math.max(0, 2.5 - own), Math.max(0, 2.5 - other));
  const RP = new Floats(3e5), RN = new Floats(3e5), RR = new Floats(4e5), RE = new Floats(3e5), RI = new Indices(3e5);
  const point = (x: number, y: number, z: number, r0: number, r1: number, r2: number, r3: number, e0: number, e1: number, e2: number) => { let a = RP.room(3), i = RP.n; a[i] = x; a[i + 1] = y; a[i + 2] = z; RP.n = i + 3; a = RE.room(3); a[i] = e0; a[i + 1] = e1; a[i + 2] = e2; RE.n = i + 3; a = RN.room(3); a[i] = a[i + 1] = a[i + 2] = 0; RN.n = i + 3; a = RR.room(4); i = RR.n; a[i] = r0; a[i + 1] = r1; a[i + 2] = r2; a[i + 3] = r3; RR.n = i + 4; };
  /** One piece of road. joints: where streets of this chunk meet. */
  function buildRoad(r: Road, close: boolean, joints: Pt[]) {
    const street = r.cls === 0, pave = street && paved(r), summer = street && !SNOW, q: Pt[] = [], first = RI.n; r.pts.forEach((v, i) => { if (i) { const u = r.pts[i - 1], k = Math.max(1, Math.ceil(Math.hypot(v[0] - u[0], v[1] - u[1]) / (close ? (low && summer ? 5 : 4) : 9))); for (let s = 1; s <= k; s++) q.push([u[0] + (v[0] - u[0]) * s / k, u[1] + (v[1] - u[1]) * s / k]); } else q.push(v); });
    const h = r.width / 2, x = h + PAVE, sides = summer ? (pave ? (close ? [x + .3, x, h + .03, h - .03] : [x + .3, h]) : [h + .85, h - .1]) : null;
    const across = summer ? [...sides!.map((v) => -v), 0, ...sides!.toReversed()] : street && close ? (low ? [-h - 1.1, -h - .35, -h + .1, 0, h - .1, h + .35, h + 1.1] : [-h - 1.1, -h - .65, -h - .3, -h, -h + .3, 0, h - .3, h, h + .3, h + .65, h + 1.1]) : street ? [-h - 1.1, -h, 0, h, h + 1.1] : [-h, 0, h], w = across.length, base = RP.n / 3, lift = street ? (summer ? .05 : .08) : (SNOW ? .11 : .06), ends = [r.pts[0], r.pts.at(-1)!], num = ((Math.abs(r.pts[0][0] * 7.3 + r.pts[0][1] * 3.1) | 0) % 97) / 97, skip: Road[] = [r];
    if (street && q.length > 1) { // runs on: with snow it fades out, without it meets the next piece
      const past = (a: Pt, b: Pt): Pt => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, d = [(a[0] - b[0]) / l, (a[1] - b[1]) / l]; let e = 4; if (!SNOW) { const n = streets.next(r, a, d); if (n) skip.push(n); e = n ? .5 : .02; } return [a[0] + d[0] * e, a[1] + d[1] * e]; }, z = past(q.at(-1)!, q.at(-2)!); q.unshift(past(q[0], q[1])); q.push(z); }
    let calm: Pt[] | null = null; if (street && SNOW) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const v of q) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z0 = Math.min(z0, v[1]); z1 = Math.max(z1, v[1]); } calm = [...joints.filter((j: number[]) => j[0] > x0 - 12 && j[0] < x1 + 12 && j[1] > z0 - 12 && j[1] < z1 + 12), ...ends]; } // only the ones this road comes near
    let along = 0; const m = q.length;
    for (let i = 0; i < m; i++) {
      const v = q[i], a = q[Math.max(0, i - 1)], c = q[Math.min(m - 1, i + 1)], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; if (i) along += Math.hypot(v[0] - a[0], v[1] - a[1]);
      let free = 1; if (calm) for (const j of calm) { const ex = v[0] - j[0], ez = v[1] - j[1]; if (ex * ex + ez * ez < 144) free = Math.min(free, Math.max(0, (Math.hypot(ex, ez) - 5) / 7)); }
      let ux = 0, uy = 0, uz = 0; if (summer) { ux = heightAt(v[0] - 2, v[1]) - heightAt(v[0] + 2, v[1]); uz = heightAt(v[0], v[1] - 2) - heightAt(v[0], v[1] + 2); const u = Math.hypot(ux, 4, uz); ux /= u; uy = 4 / u; uz /= u; } // light on the street comes from its surface, not from the kerb
      const kind = street ? (summer ? 0 : i && i < m - 1 ? free * .4 : -1) : r.cls;
      for (let k = 0; k < w; k++) {
        const s = across[k], x = v[0] + nx * s, z = v[1] + nz * s, o = Math.abs(s) - h, ed = street && close ? streets.edge(x, z, skip) : 13; let bank = 0; if (calm && o > -.05 && o < 1) { const wild = Math.sin(x * 1.31 + z * .77) * .5 + Math.sin(x * .43 - z * 1.9) * .5; bank = (o > .5 ? .55 : o > .1 ? 1 : .25) * (.17 + .09 * wild) * free; }
        const kerb = pave && !SNOW && o > 0 ? (o > PAVE + .1 ? .3 : o > PAVE - .1 ? .7 : 1) * .10 * Math.min(1, Math.max(0, kerbAt(o, ed) * 1.5 + .97)) : 0; // the walk slopes down at a corner
        point(x, heightAt(x, z) + (o > .9 && !pave ? .02 : lift) + bank + kerb, z, s, along, r.width, kind, ed, pave ? 1 : 0, num); if (summer) { const a = RN.a, n = RN.n; a[n - 3] = ux; a[n - 2] = uy; a[n - 1] = uz; }
      }
      if (i) { const k = base + i * w; for (let s = 0; s < w - 1; s++) { RI.tri(k - w + s, k - w + 1 + s, k + s); RI.tri(k - w + 1 + s, k + 1 + s, k + s); } }
    }
    if (!summer) smoothUp(RP.a, RN.a, RI.a, first, RI.n, base, RP.n / 3);
  }
  /** Darkening where a wall meets the ground. */
  function buildFoot(b: Building) {
    if (low && b.cls === 0) return; const p = b.pts, n = p.length, base = RP.n / 3, first = RI.n;
    const out = p.map((v: number[], i: number) => { const a = p[(i + n - 1) % n], c = p[(i + 1) % n], e0 = v[0] - a[0], e1 = v[1] - a[1], f0 = c[0] - v[0], f1 = c[1] - v[1], l1 = Math.hypot(e0, e1) || 1, l2 = Math.hypot(f0, f1) || 1, a0 = e1 / l1, a1 = -e0 / l1, b0 = f1 / l2, b1 = -f0 / l2, k = Math.max(.35, 1 + a0 * b0 + a1 * b1); return [(a0 + b0) / k, (a1 + b1) / k]; });
    let count = 0; const reach = low || b.cls === 0 ? [0, .5, 1.5] : [0, .5, 1.5, 3.2], m = reach.length, kind = stock(b).shops ? 6 : 5;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, L = Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]), k = Math.max(1, Math.ceil(L / 5)), cells = L < 2 || b.cls === 0 || b.cls === 4 ? -9 : Math.max(1, Math.floor(L / CELL_W[b.cls] + 0.45));
      for (let s = 0; s <= k; s++) { const t = s / k, x = p[i][0] + (p[j][0] - p[i][0]) * t, z = p[i][1] + (p[j][1] - p[i][1]) * t, ox = out[i][0] + (out[j][0] - out[i][0]) * t, oz = out[i][1] + (out[j][1] - out[i][1]) * t;
        for (const d of reach) point(x + ox * d, heightAt(x + ox * d, z + oz * d) + .05 + (d && !SNOW ? .1 : 0), z + oz * d, d, cells > 0 ? (1 - t) * cells : -9, b.seed, kind, 13, 0, 0);
        if (s) { const q = base + count * m; for (let e = 0; e < m - 1; e++) { RI.tri(q - m + e, q - m + 1 + e, q + e); RI.tri(q - m + 1 + e, q + 1 + e, q + e); } } count++; } }
    smoothUp(RP.a, RN.a, RI.a, first, RI.n, base, RP.n / 3);
  }
  const rank = (r: Road) => (r.cls ? 0 : paved(r) ? 2 + r.width / 100 : 1 + r.width / 100);
  function* buildRoads(list: Road[], houses: Building[], close: boolean): Generator<void, Lanes | null> {
    const joints: Pt[] = []; if (SNOW) { const seen = new Map<number, number>(); for (const r of list) for (const v of r.pts) { const x = Math.round(v[0]), z = Math.round(v[1]), k = (x + 32768) * 65536 + z + 32768, n = (seen.get(k) ?? 0) + 1; seen.set(k, n); if (n === 2) joints.push([x, z]); } } // no snow bank across a junction
    else list = [...list].sort((a, b) => rank(a) - rank(b)); // kerbs lie over side roads, side roads over paths
    let done = 0; for (const r of list) { buildRoad(r, close, joints); if (++done % (close ? 2 : 8) === 0) yield; } if (close) for (const b of houses) { buildFoot(b); if (++done % 12 === 0) yield; }
    if (!RP.n) return null; const count = RP.n / 3, position = RP.take(); return { position, rd: RR.take(), re: RE.take(), normal: RN.take(), index: RI.take(count), ball: ballOf(position) };
  }
  return {
    streets,
    /** One chunk in small steps: it yields every few houses and roads, so the caller decides how much of a frame it takes. Only one is under way at a time, they share their lists. -> { houses, roads } as arrays, null where there is nothing; walls: false leaves out the houses */
    *chunk(c: ChunkInfo, close: boolean, walls = true): Generator<void, MadeChunk> {
      const d = data.read(c); streets.around(c, !close); yield;
      const houses = walls ? yield* buildBuildings(d.buildings) : null; yield; return { houses, roads: yield* buildRoads(d.roads, d.buildings, close) };
    },
  };
}
