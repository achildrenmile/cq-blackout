import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
// Parked cars of no make: a compact hatchback, an estate, a small SUV and a van. The body is one smooth shell: `p` runs around it (0 front, 1 corner,
// 2 side, 3 corner, 4 rear), `y` up. Lamps, glass and plates are patches on the same shell. Only one half is computed and then mirrored.
const PAINT = 0, GLASS = 1, DARK = 2, METAL = 3, LAMP = 4, TAIL = 5, PLATE = 6;
type Span = [number, number];
type V3 = [number, number, number];
/** Metres, x forward: f and r front and rear end, cab and roof from the front to the back edge, line: [x, y] of the shoulder, tail: height of the rear lamps. size: scale of the finished car; head: half width at the roof. */
type Shape = { f: number; r: number; axles: Span; cab: Span; roof: Span; top: number; line: Span[]; tail: Span; size?: number; van?: boolean; head?: number };
type Tri = (a: number[], b: number[], c: number[]) => void;
type Grid = (us: number[], vs: number[], f: (u: number, v: number) => number[]) => void;
export const SHAPES: Shape[] = [
  { f: 1.98, r: -1.96, axles: [1.24, -1.22], cab: [1.02, -1.90], roof: [.22, -1.42], top: 1.48, line: [[2, .72], [1.5, .84], [1, .93], [0, .95], [-2, 1.0]], tail: [.66, .98] },
  { f: 2.24, r: -2.24, axles: [1.38, -1.34], cab: [1.08, -2.18], roof: [.26, -1.86], top: 1.47, line: [[2.3, .70], [1.7, .82], [1.1, .92], [0, .94], [-2.3, .98]], tail: [.62, .95] },
  { f: 1.96, r: -1.94, axles: [1.22, -1.20], cab: [1.04, -1.90], roof: [.26, -1.50], top: 1.54, line: [[2, .80], [1.6, .91], [1, .97], [0, .98], [-2, 1.03]], tail: [.70, .96], size: 1.09 },
  { f: 2.30, r: -2.30, axles: [1.42, -1.38], cab: [1.72, -2.27], roof: [.92, -2.20], top: 1.86, line: [[2.3, .80], [1.95, .92], [1.6, .98], [0, 1.0], [-2.3, 1.0]], tail: [.62, 1.12], size: 1.06, van: true, head: .76 },
];
const W = .88, WHEEL = .315, ARCH = .375, SILL = .23, lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const curve = (l: Span[], x: number) => { if (x >= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (x >= l[i][0]) { const t = (x - l[i][0]) / (l[i - 1][0] - l[i][0]); return lerp(l[i][1], l[i - 1][1], t * t * (3 - 2 * t)); } return l.at(-1)![1]; };
// Point p on a rounded outline from the front edge f to the rear edge r, half width w, corner c, bent by bow
function outline(p: number, f: number, r: number, w: number, c: number, bow: number) {
  const k = Math.min(4, Math.floor(p)), t = p - k, e = w - c, b = bow * (e / w) ** 2; let x: number, z: number;
  if (k === 0) { z = lerp(0, e, (t - .5) * 2); x = f - bow * (z / w) ** 2; } else if (k === 1) { x = f - b - c + c * Math.cos(t * Math.PI / 2); z = e + c * Math.sin(t * Math.PI / 2); } else if (k === 2) { x = lerp(f - b - c, r + b + c, t); z = w; }
  else if (k === 3) { x = r + b + c - c * Math.sin(t * Math.PI / 2); z = e + c * Math.cos(t * Math.PI / 2); } else { z = lerp(e, 0, t * 2); x = r + bow * (z / w) ** 2; }
  return [x, z * (1 - .06 * (x / 2.2) ** 2)];
}
/** One car as a merged mesh with the attribute `part`. */
export function build(o: Shape, fine: boolean) {
  const parts: THREE.BufferGeometry[] = [], ends: Span = [outline(2, o.f, o.r, W, .34, .10)[0], outline(2.9999, o.f, o.r, W, .34, .10)[0]], sideX = (x: number) => 2 + clamp((ends[0] - x) / (ends[0] - ends[1]), 0, 1);
  const low = (x: number) => { let y = SILL + .03 * Math.max(0, Math.abs(x) - 1.7); for (const a of o.axles) { const d = Math.abs(x - a); if (d < ARCH) y = Math.max(y, WHEEL + Math.sqrt(ARCH * ARCH - d * d)); } return y; };
  const body = (p: number, y: number | [number], out = 0): V3 => { // a point on the shell; y may be a height or, as a string-free pair, a share of it
    const x0 = p >= 2 && p < 3 ? lerp(...ends, p - 2) : outline(p, o.f, o.r, W, .34, .10)[0], lo = p >= 2 && p < 3 ? low(x0) : SILL, hi = curve(o.line, x0), Y = Array.isArray(y) ? lerp(lo, hi, y[0]) : y, t = (Y - SILL) / (hi - SILL);
    const in_ = .07 * clamp((.48 - Y) / .28, 0, 1) ** 2 + .055 * clamp((Y - .62) / .34, 0, 1) + (t > .9 ? .055 * ((t - .9) / .1) ** 2 : 0), nose = .16 * clamp((Y - .52) / .4, 0, 1) ** 1.5 + .05 * clamp((.40 - Y) / .2, 0, 1), stern = .10 * clamp((Y - .55) / .45, 0, 1) + .06 * clamp((.42 - Y) / .2, 0, 1);
    const [x, z] = outline(p, o.f - nose + out, o.r + stern - out, W - in_ + out, .34, .10), k = p >= 2 && p < 3 ? clamp(Math.min(p - 2, 3 - p) * 9, 0, 1) : 0; return [lerp(x, x0, k), Y, z];
  };
  const cabin = (p: number, t: number, out = 0): V3 => {
    const r = t > .92 ? .05 * ((t - .92) / .08) ** 2 : 0, bulge = .10 * t * (1 - t), [x, z] = outline(p, lerp(o.cab[0], o.roof[0], t) - r + bulge + out, lerp(o.cab[1], o.roof[1], t) + r - bulge - out, lerp(.80, o.head ?? .60, t) - r * .7 + bulge + out, lerp(.30, .20, t), lerp(.20, .10, t));
    return [x, lerp(curve(o.line, x) - .02, o.top - .05 - .035 * Math.abs((x - (o.roof[0] + o.roof[1]) / 2) / .9) ** 2, t), z];
  };
  // Triangles of one half, mirrored, welded, with smooth normals
  const solid = (part: number, make: (grid: Grid, tri: Tri) => void, { twin = true, flat = false, faceOut = true } = {}) => {
    const P: number[] = [], tri: Tri = (a, b, c) => { if (faceOut) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (Math.hypot(...n) < 1e-7) return; const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]; if (n[0] * m[0] * .3 + n[1] * (m[1] - .5) + n[2] * m[2] < 0) [b, c] = [c, b]; }
      P.push(...a, ...b, ...c); if (twin) for (const q of [a, c, b]) P.push(q[0], q[1], -q[2]); };
    const grid: Grid = (us, vs, f) => { const g = us.map((u) => vs.map((v) => f(u, v))); for (let i = 1; i < us.length; i++) for (let j = 1; j < vs.length; j++) { const a = g[i - 1][j - 1], b = g[i][j - 1], c = g[i][j], d = g[i - 1][j]; tri(a, b, c); tri(a, c, d); } };
    make(grid, tri); let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (!flat) g = mergeVertices(g, 1e-4); g.computeVertexNormals(); if (g.index) g = g.toNonIndexed();
    g.setAttribute('part', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(part), 1)); parts.push(g);
  };
  const span = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), arch = (x: number) => (fine ? [1.03, .995, .86, .5, 0, -.5, -.86, -.995, -1.03] : [1.03, .98, .6, -.6, -.98, -1.03]).map((k) => sideX(x + k * ARCH));
  const loop = [...span(.5, 1, fine ? 2 : 1), ...span(1, 2, fine ? 4 : 2).slice(1), ...arch(o.axles[0]), ...(fine ? [2.42, 2.58] : []), ...arch(o.axles[1]), ...span(3, 4, fine ? 4 : 2), ...span(4, 4.5, fine ? 2 : 1).slice(1)].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 1e-3);
  solid(PAINT, (grid) => { grid(loop, fine ? [0, .30, .62, .90, 1] : [0, .5, 1], (p: number, t: number) => body(p, [t]));
    grid(loop, fine ? [1, .62, 0] : [1, 0], (p: number, u: number) => { const [x, y, z] = body(p, [1]); return [x, y + .05 * (1 - u * u) * clamp((Math.min(o.f - x, x - o.r)) / .5, 0, 1), z * u]; }); });
  const ring = [...span(.5, 1, 1), ...span(1, 2, fine ? 3 : 1).slice(1), ...span(2, 3, fine ? 3 : 1).slice(1), ...span(3, 4, fine ? 3 : 1).slice(1), 4.5];
  solid(PAINT, (grid) => { grid(ring, fine ? [0, .92, 1] : [0, 1], (p: number, t: number) => cabin(p, t)); grid(ring, fine ? [1, .5, 0] : [1, 0], (p: number, u: number) => { const [x, y, z] = cabin(p, 1); return [x, y + .035 * (1 - u * u), z * u]; }); });
  const g0 = .012, side = (a: number, b: number) => (fine ? span(a, b, 3) : [a, b]); // glass
  solid(GLASS, (grid) => grid(fine ? [.5, .8, 1, 1.35, 1.62] : [.5, 1, 1.6], fine ? [.07, .5, .91] : [.07, .9], (p: number, t: number) => cabin(p, t, g0)));
  solid(GLASS, (grid) => grid(fine ? [3.42, 3.7, 4, 4.5] : [3.45, 4, 4.5], fine ? [.16, .5, .90] : [.16, .9], (p: number, t: number) => cabin(p, t, g0)));
  solid(GLASS, (grid) => grid(side(2.02, o.van ? 2.27 : 2.97), fine ? [.09, .5, .88] : [.09, .88], (p: number, t: number) => cabin(p, t, g0)));
  const post = (d: number, t: number) => { const a = cabin(2, t, 0)[0], b = cabin(2.9999, t, 0)[0]; return 2 + (a - (-.12 - .16 * t + d)) / (a - b); };
  solid(DARK, (grid) => { for (const [x, w] of fine ? [[0, .07], [o.f > 2.1 ? -1.02 : 9, .05]] : [[0, .07]]) if (x < 5 && !o.van) grid([x, x - w], [.05, .5, .90], (d: number, t: number) => cabin(post(d, t), t, g0 + .006)); });
  // Lamps, grille, plates
  const patch = (part: number, ps: number[], ys: number[], out = .008) => solid(part, (grid) => grid(ps, ys, (p: number, y: number) => body(p, y, out)));
  patch(LAMP, fine ? [.80, 1, 1.25, 1.5, 1.72] : [.80, 1.2, 1.7], [.565, .68]); patch(DARK, [.5, .79], [.575, .665]); patch(DARK, fine ? [.5, .75, 1, 1.2, 1.4] : [.5, 1, 1.3], fine ? [.30, .345, .39] : [.30, .39], .014);
  patch(TAIL, fine ? [3.40, 3.62, 3.85, 4.06] : [3.4, 3.7, 4.05], fine ? [o.tail[0], lerp(...o.tail, .5), o.tail[1]] : o.tail, .02); patch(DARK, [3.6, 3.8, 4, 4.25, 4.5], [.295, .37], .014);
  solid(PLATE, (grid) => { grid([.5, .5 + .26 / 1.08], [.415, .525], (p: number, y: number) => body(p, y, .02)); grid([4.5 - .26 / 1.08, 4.5], [.50, .61], (p: number, y: number) => body(p, y, .02)); });
  if (fine) {
    solid(DARK, (grid) => { for (const x of [.02, -.98]) grid([sideX(x), sideX(x - .18)], [.785, .815], (p: number, y: number) => body(p, y, .022)); }); // handles
    solid(PAINT, (grid) => { const x = o.cab[0] - .36, z0 = .885, z1 = 1.02, c = (a: number, b: number, d: number) => [x + a * (d ? .035 : .05) - .015 * (1 - d), 1.02 + b * (d ? .045 : .062), d ? z1 : z0], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; grid([0, 1, 2, 3, 4], [0, 1], (i: number, d: number) => c(q[i % 4][0], q[i % 4][1], d)); grid([-1, 1], [-1, 1], (a: number, b: number) => c(a, b, 1)); });
    solid(DARK, (grid) => { const x = o.cab[0] - .37; grid([x - .03, x + .03], [.95, 1.0], (a: number, y: number) => [a, y, .80 + (y - .95) * 1.9]); grid([x - .03, x + .03], [.80, .90], (a: number, z: number) => [a, .995, z]); });
  }
  // Wheels in dark arches
  const N = fine ? 14 : 8, at = (x: number, r: number, a: number, z: number) => [x + Math.cos(a) * r, WHEEL + Math.sin(a) * r, z], turn = (i: number) => i / N * 6.2832;
  for (const x of o.axles) {
    const z = W - .035 - .06 * (x / 2.2) ** 2 * W;
    solid(DARK, (grid, tri) => { for (let i = 0; i < N; i++) { const a = turn(i), b = turn(i + 1); tri(at(x, WHEEL, a, z), at(x, WHEEL, b, z), at(x, .21, b, z + .005)); tri(at(x, WHEEL, a, z), at(x, .21, b, z + .005), at(x, .21, a, z + .005)); if (fine) { tri(at(x, WHEEL, b, z), at(x, WHEEL, a, z), at(x, WHEEL, a, z - .2)); tri(at(x, WHEEL, b, z), at(x, WHEEL, a, z - .2), at(x, WHEEL, b, z - .2)); } } }, { flat: true, faceOut: false });
    const M = fine ? 20 : 8; solid(METAL, (grid, tri) => { for (let i = 0; i < M; i++) if (!fine || i % 4 < 2) tri(at(x, .045, i / M * 6.2832, z - .012), at(x, .21, i / M * 6.2832, z + .002), at(x, .21, (i + 1) / M * 6.2832, z + .002)); if (fine) for (let i = 0; i < 6; i++) tri(at(x, 0, 0, z), at(x, .06, i * 1.0472, z - .006), at(x, .06, (i + 1) * 1.0472, z - .006)); }, { flat: true, faceOut: false });
    solid(DARK, (grid, tri) => { const s = fine ? 8 : 4, y = (i: number) => { const a = i / s * Math.PI; return [x + Math.cos(a) * ARCH, WHEEL + Math.sin(a) * ARCH]; }; for (let i = 0; i < s; i++) { const a = y(i), b = y(i + 1), zi = z - .24, zo = z + .02; tri([...a, zo], [...a, zi], [...b, zi]); tri([...a, zo], [...b, zi], [...b, zo]); tri([x, SILL - .05, z - .13], [...a, z - .13], [...b, z - .13]); } }, { flat: true, faceOut: false });
  }
  solid(DARK, (grid, tri) => { const x0 = o.r + .25, x1 = o.f - .25; tri([x0, SILL + .02, 0], [x0, SILL + .02, .74], [x1, SILL + .02, .74]); tri([x0, SILL + .02, 0], [x1, SILL + .02, .74], [x1, SILL + .02, 0]); }, { flat: true, faceOut: false });
  const g = mergeGeometries(parts); if (o.size) { g.scale(o.size, o.size, o.size); const p = g.attributes.part.array; for (let i = 0; i < p.length; i++) if (p[i] === PLATE) p[i] += o.size - 1; } return g; // the plate remembers the size
}
