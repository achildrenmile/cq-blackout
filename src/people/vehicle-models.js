// Vehicle geometry built in code: lofted body shells with vertex colours. +z is forward, y = 0 is the road, metres.
// Every vertex carries colour, "glow" (which lamp group it belongs to) and "gloss" (paint, glass, rubber).
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const GLOW = { none: 0, head: 1, tail: 2, blueA: 3, blueB: 4, amber: 5, cabin: 6 };
const C = {
  glass: 0x0b1014, black: 0x101113, plastic: 0x1b1d20, rubber: 0x0c0c0d, chrome: 0x9a9fa4, grey: 0x5d6368, under: 0x08090a, lensW: 0xc9d2d8, lensR: 0x5e0b0c, lensB: 0x12309c, lensA: 0x9a4a08,
};
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Piecewise curve through [z, value] pairs, eased where the third entry is set.
const curve = (pts) => (z) => {
  if (z <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { let t = (z - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); if (pts[i][2]) t = t * t * (3 - 2 * t); return lerp(pts[i - 1][1], pts[i][1], t); }
  return pts.at(-1)[1];
};

class Builder {
  constructor() { this.p = []; this.c = []; this.g = []; }
  tri(a, b, c, color, glow = 0, gloss = 0.4) {
    const k = new THREE.Color(color);
    for (const v of [a, b, c]) { this.p.push(v[0], v[1], v[2]); this.c.push(k.r, k.g, k.b); this.g.push(glow, gloss); }
  }
  quad(a, b, c, d, color, glow, gloss) { this.tri(a, b, c, color, glow, gloss); this.tri(a, c, d, color, glow, gloss); }
  // Box with bevelled long edges; good enough for lamps, bumpers, steps, mirrors.
  box(cx, cy, cz, sx, sy, sz, color, glow, gloss, bevel = 0.012) {
    const g = new THREE.BoxGeometry(sx, sy, sz); this.add(g, new THREE.Matrix4().makeTranslation(cx, cy, cz), color, glow, gloss); void bevel;
  }
  add(geo, m, color, glow = 0, gloss = 0.4) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m ?? new THREE.Matrix4()); const a = g.attributes.position; const k = new THREE.Color(color);
    for (let i = 0; i < a.count; i++) { this.p.push(a.getX(i), a.getY(i), a.getZ(i)); this.c.push(k.r, k.g, k.b); this.g.push(glow, gloss); }
  }
  geometry(crease = 0.55) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(this.g, 2));
    return toCreasedNormals(g, crease);
  }
}

// Body shell: cross-sections along z, mirrored in x.
function shell(b, s) {
  const half = (z) => s.width(z);
  const section = (z) => {
    const w = half(z); const top = s.top(z); const belt = Math.min(s.belt(z), top - 0.03); const roofW = s.roofW(z); const arch = s.arch(z); const h = top - belt; const green = clamp(h / 0.35, 0, 1);
    const wt = lerp(w * 0.93, roofW, green); // bonnet or roof
    const r = lerp(0.03, s.round ?? 0.08, green);
    return [
      [w * 0.9, Math.max(s.floor, arch)], [w * 0.985, Math.max(s.floor + 0.07, arch)], [w, Math.max(lerp(s.floor, belt, 0.45), arch + 0.012)], [w * (s.tuck ?? 0.985), Math.max(belt - 0.05, arch + 0.03)], [w * (s.tuck2 ?? 0.965), belt],
      [lerp(w * (s.tuck2 ?? 0.965), wt, 0.94), lerp(belt, top, 0.8)], [wt - r * 0.35, top - r * 0.45], [wt - r * 1.5, top - 0.008], [wt * 0.45, top + s.crown * 0.8], [0, top + s.crown],
    ];
  };
  s.section = section;
  // Side surface x at height y, for doors, stripes and lettering.
  s.side = (z, y) => { const r = section(z); for (let i = 1; i < 8; i++) if (y <= r[i][1]) { const t = (y - r[i - 1][1]) / Math.max(1e-4, r[i][1] - r[i - 1][1]); return lerp(r[i - 1][0], r[i][0], clamp(t, 0, 1)); } return r[7][0]; };
  const zs = [...new Set(s.z.map((z) => +z.toFixed(4)))].sort((a, c) => a - c);
  const rows = zs.map(section);
  for (let i = 0; i < zs.length - 1; i++) {
    const zm = (zs[i] + zs[i + 1]) / 2;
    for (let j = 0; j < 9; j++) {
      const mat = s.paint(zm, j, (rows[i][j][1] + rows[i][j + 1][1] + rows[i + 1][j][1] + rows[i + 1][j + 1][1]) / 4);
      const P = (k, l, m) => [rows[k][l][0] * m, rows[k][l][1], zs[k]];
      b.quad(P(i, j, 1), P(i, j + 1, 1), P(i + 1, j + 1, 1), P(i + 1, j, 1), ...mat);
      b.quad(P(i, j, -1), P(i + 1, j, -1), P(i + 1, j + 1, -1), P(i, j + 1, -1), ...mat);
    }
  }
  // Caps, front and rear.
  for (const [k, dir] of [[0, -1], [zs.length - 1, 1]]) for (let j = 0; j < 9; j++) {
    const a = rows[k][j]; const c = rows[k][j + 1]; const z = zs[k]; const mat = s.cap(dir, j);
    const q = [[a[0], a[1], z], [c[0], c[1], z], [-c[0], c[1], z], [-a[0], a[1], z]];
    if (dir < 0) q.reverse(); b.quad(...q, ...mat);
  }
  // Underbody and wheel tubs.
  const f = s.floor + 0.05; const zA = zs[0] + 0.1; const zB = zs.at(-1) - 0.1; const w = half((zA + zB) / 2) * 0.88;
  b.quad([-w, f, zA], [w, f, zA], [w, f, zB], [-w, f, zB], C.under, 0, 0);
  for (const wz of s.wheels) { const g = new THREE.CylinderGeometry(s.archR, s.archR, w * 1.98, 12, 1, true, -Math.PI / 2, Math.PI); g.rotateZ(Math.PI / 2); for (const t of [g, flip(g)]) b.add(t, new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, s.wheelY, wz), C.under, 0, 0); }
}
function flip(g) { const n = g.toNonIndexed(); const a = n.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } return n; }
const arcs = (wheels, R, wy, n = 8) => (z) => { let y = -1; for (const w of wheels) { const d = Math.abs(z - w); if (d < R) y = Math.max(y, wy + Math.sqrt(R * R - d * d)); } return y; };
const range = (a, b, step) => { const n = Math.max(1, Math.round((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
const archZ = (w, R) => [-1, -0.995, -0.94, -0.8, -0.6, -0.35, 0, 0.35, 0.6, 0.8, 0.94, 0.995, 1].map((t) => w + t * R);

// Thin strip lying on the shell side: door gaps, stripes, handles.
function sideStrip(b, s, z0, z1, y0, y1, color, glow = 0, gloss = 0.2, off = 0.008, nz = 1, ny = 1) {
  for (const m of [1, -1]) for (let i = 0; i < nz; i++) for (let j = 0; j < ny; j++) {
    const za = lerp(z0, z1, i / nz); const zb = lerp(z0, z1, (i + 1) / nz); const ya = lerp(y0, y1, j / ny); const yb = lerp(y0, y1, (j + 1) / ny);
    const P = (z, y) => [m * (s.side(z, y) + off), y, z]; const q = [P(za, ya), P(za, yb), P(zb, yb), P(zb, ya)]; if (m < 0) q.reverse(); b.quad(...q, color, glow, gloss);
  }
}
const gap = (b, s, z, y0, y1) => sideStrip(b, s, z - 0.006, z + 0.006, y0, y1, 0x050506, 0, 0, 0.005, 1, 5);

function wheel(r, w, steel) {
  const b = new Builder(); const n = 18;
  const ring = [[0.62, 0.5], [0.66, 0.5], [0.94, 0.48], [1, 0.36], [1, -0.36], [0.94, -0.48], [0.62, -0.4]]; // radius, half width
  const P = (i, k) => { const a = (i / n) * Math.PI * 2; return [ring[k][1] * w, Math.cos(a) * ring[k][0] * r, Math.sin(a) * ring[k][0] * r]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < ring.length - 1; k++) b.quad(P(i, k), P(i, k + 1), P(i + 1, k + 1), P(i + 1, k), k === 0 ? steel : C.rubber, 0, k === 0 ? 0.6 : 0);
  // Rim: recessed disc with spokes, only the outer side shows.
  const q = (a, rr, x) => [x * w, Math.cos(a) * rr * r, Math.sin(a) * rr * r]; const sp = 10;
  for (let i = 0; i < sp; i++) {
    const a = (i / sp) * Math.PI * 2; const d = Math.PI / sp; const e = a + d * 1.1; const f = a + 2 * d;
    b.tri(q(a, 0, 0.36), q(a, 0.2, 0.36), q(f, 0.2, 0.36), steel, 0, 0.6);
    b.quad(q(a, 0.2, 0.36), q(a, 0.62, 0.42), q(e, 0.62, 0.42), q(e, 0.2, 0.36), steel, 0, 0.6);
    b.quad(q(e, 0.2, 0.2), q(e, 0.62, 0.16), q(f, 0.62, 0.16), q(f, 0.2, 0.2), C.black, 0, 0);
  }
  return b.geometry(0.7);
}

function mirrors(b, z, y, x, h = 0.16) { for (const m of [1, -1]) { b.box(m * (x + 0.1), y, z, 0.17, h, 0.1, C.black, 0, 0.35); b.box(m * (x + 0.02), y - h * 0.3, z + 0.02, 0.1, 0.035, 0.05, C.black, 0, 0.2); b.box(m * (x + 0.1), y, z - 0.052, 0.14, h * 0.8, 0.006, 0x2a333a, 0, 1); } }
function beacon(b, x, y, z, r, h, glow) { b.add(new THREE.CylinderGeometry(r * 0.8, r, h, 12), new THREE.Matrix4().makeTranslation(x, y + h / 2, z), C.lensB, glow, 0.8); }

function car() {
  const wheels = [-1.33, 1.33]; const R = 0.37; const wy = 0.31; const paint = 0x3c4650;
  const s = {
    floor: 0.2, crown: 0.02, wheels, archR: R, wheelY: wy, round: 0.09, tuck: 0.985, tuck2: 0.955,
    z: [-2.18, -2.15, -2.08, -1.95, ...archZ(wheels[0], R), ...range(-0.94, 0.94, 0.19), ...archZ(wheels[1], R), 1.8, 1.95, 2.06, 2.13, 2.17, -2.02, -1.62, -1.35, -0.42, -0.36, 0.5, 0.95, 1.1, 0.72],
    width: curve([[-2.18, 0.74], [-2.08, 0.82, 1], [-1.6, 0.895, 1], [1.5, 0.895], [1.95, 0.85, 1], [2.17, 0.74, 1]]),
    top: curve([[-2.18, 0.84], [-2.13, 0.97, 1], [-2.02, 1.03], [-1.62, 1.36], [-1.35, 1.43, 1], [-0.42, 1.465], [0.1, 1.44], [0.42, 1.36, 1], [1.1, 1.0], [1.8, 0.9], [2.06, 0.82, 1], [2.17, 0.7]]),
    belt: curve([[-2.1, 0.93], [0.9, 0.9], [2.1, 0.72]]),
    roofW: curve([[-2.0, 0.6], [-1.35, 0.63], [0.3, 0.64], [1.1, 0.72]]),
    arch: arcs(wheels, R, wy),
    paint: (z, j, y) => {
      if (j <= 0) return [C.plastic, 0, 0.1];
      if (z > 0.42 && z < 1.1 && j >= 6) return [C.glass, 0, 1];
      if (z > -2.02 && z < -1.62 && j >= 6) return [C.glass, 0, 1];
      if ((j === 4 || j === 5) && z > -1.62 && z < 0.95 && !(z > -0.42 && z < -0.36)) return [C.glass, 0, 1];
      if (y < 0.3 && j <= 1) return [C.plastic, 0, 0.1];
      return [paint, 0, 0.75];
    },
    cap: (dir, j) => (j < 2 ? [C.plastic, 0, 0.1] : [paint, 0, 0.75]),
  };
  const b = new Builder(); shell(b, s);
  for (const z of [1.0, -0.39, -1.28]) gap(b, s, z, 0.32, 0.89);
  sideStrip(b, s, -1.0, 0.98, 0.31, 0.335, 0x050506, 0, 0, 0.003, 6);
  for (const z of [0.0, -0.98]) sideStrip(b, s, z - 0.3, z - 0.12, 0.8, 0.825, C.black, 0, 0.5, 0.014);
  const front = (x) => 2.17 - Math.max(0, Math.abs(x) - 0.45) * 0.5;
  for (const m of [1, -1]) {
    headlamp(b, m, 0.56, 0.68, 2.09, 0.3, 0.11, 0.17); tail(b, m, 0.66, 0.84, -2.15, 0.24, 0.13);
    b.box(m * 0.62, 0.36, 2.07, 0.18, 0.08, 0.06, C.black, 0, 0.2);
  }
  b.box(0, 0.55, front(0) - 0.005, 0.72, 0.1, 0.03, C.black, 0, 0.4); b.box(0, 0.36, 2.15, 0.9, 0.12, 0.04, C.black, 0, 0.1);
  mirrors(b, 0.78, 0.98, 0.84, 0.13); cabin(b, 0.3, 0.62, 0.55);
  return { body: b, shell: s, wheels: { z: wheels, x: 0.78, y: wy, r: 0.315, w: 0.2, steel: 0x5a5f64 }, length: 4.36, width: 1.8, headY: 0.68, noseZ: 2.17, blue: [] };
}
function headlamp(b, m, x, y, z, w, h, turn) {
  const M = new THREE.Matrix4().makeRotationY(m * turn * 2.2).setPosition(m * x, y, z);
  b.add(new THREE.BoxGeometry(w * 1.12, h * 1.25, 0.12), M, C.black, 0, 0.6);
  b.add(new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.Matrix4().makeRotationY(m * turn * 2.2).setPosition(m * x, y, z).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.055)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(w, 0.05, h)), C.lensW, GLOW.head, 0.9);
}
function tail(b, m, x, y, z, w, h) { b.box(m * x, y, z, w, h, 0.08, C.lensR, GLOW.tail, 0.8); b.box(m * x, y - h * 0.72, z, w, h * 0.36, 0.075, C.lensA, 0, 0.8); }
function cabin(b, z, y, x) { for (const m of [1, -1]) { b.box(m * x * 0.62, y + 0.25, z - 0.35, 0.44, 0.62, 0.14, 0x15171a, 0, 0); b.box(m * x * 0.62, y + 0.62, z - 0.35, 0.22, 0.16, 0.1, 0x15171a, 0, 0); } }

function ambulance() {
  const wheels = [-1.7, 1.95]; const R = 0.42; const wy = 0.35; const white = 0xd9dcdc; const red = 0xb3141a; const yellow = 0xc6cf1a;
  const s = {
    floor: 0.26, crown: 0.03, wheels, archR: R, wheelY: wy, round: 0.13, tuck: 0.995, tuck2: 0.985,
    z: [-2.9, -2.87, -2.8, ...range(-2.7, -2.12, 0.3), ...archZ(wheels[0], R), ...range(-1.2, 1.0, 0.24), 0.62, 0.68, 1.28, 1.36, 1.44, ...archZ(wheels[1], R), 1.75, 1.6, 2.15, 2.3, 2.5, 2.68, 2.8, 2.88, 2.93, 1.05, 1.15],
    width: curve([[-2.9, 0.93], [-2.8, 0.985, 1], [1.9, 0.99], [2.5, 0.93, 1], [2.93, 0.72, 1]]),
    top: curve([[-2.9, 2.5], [-2.78, 2.58, 1], [0.68, 2.6], [1.15, 2.44, 1], [1.36, 2.25], [2.3, 1.29], [2.68, 1.13], [2.88, 0.95, 1], [2.93, 0.82]]),
    belt: curve([[-2.9, 1.24], [1.4, 1.22], [2.3, 1.14], [2.9, 0.92]]),
    roofW: curve([[-2.9, 0.83], [0.68, 0.84], [1.36, 0.8], [2.3, 0.84]]),
    arch: arcs(wheels, R, wy),
    paint: (z, j, y) => {
      if (j <= 0) return [C.plastic, 0, 0.1];
      if (z > 1.36 && z < 2.3 && j >= 6) return [C.glass, 0, 1];
      if ((j === 4 || (j === 5 && z > 1.36)) && z > 0.68 && z < 2.15) return [C.glass, 0, 1];
      if (y < 0.42 && j <= 1) return [C.plastic, 0, 0.1];
      return [white, 0, 0.7];
    },
    cap: (dir, j) => (j < 2 ? [C.plastic, 0, 0.1] : [white, 0, 0.7]),
  };
  const b = new Builder(); shell(b, s);
  for (const z of [0.64, 1.86, -0.62]) gap(b, s, z, 0.42, z === 1.86 ? 1.18 : z === 0.64 ? 2.05 : 2.05);
  // Rear side windows, frosted.
  sideStrip(b, s, -2.45, -0.8, 1.5, 1.95, 0x59646a, GLOW.cabin, 0.8, 0.005, 4, 2); sideStrip(b, s, -0.45, 0.5, 1.5, 1.95, 0x59646a, GLOW.cabin, 0.8, 0.005, 3, 2);
  sideStrip(b, s, -2.8, 0.6, 1.16, 1.36, red, 0, 0.5, 0.008, 14, 2); sideStrip(b, s, 0.6, 2.2, 1.04, 1.17, red, 0, 0.5, 0.012, 10, 2);
  for (let i = 0; i < 12; i++) { const z = -2.84 + i * 0.42; sideStrip(b, s, z, Math.min(z + 0.42, 2.2), 0.86, 1.08 - (z > 0.6 ? 0.06 : 0), i % 2 ? yellow : red, 0, 0.35, 0.009, 3, 2); }
  sideStrip(b, s, -2.6, 0.55, 2.02, 2.05, 0x8a8f92, 0, 0.3, 0.012, 6); // sliding door rail
  sideStrip(b, s, 0.72, 0.9, 1.0, 1.03, C.black, 0, 0.4, 0.02);
  for (const m of [1, -1]) { headlamp(b, m, 0.66, 0.93, 2.77, 0.3, 0.2, 0.2); b.box(m * 0.88, 1.35, -2.88, 0.11, 0.5, 0.08, C.lensR, GLOW.tail, 0.8); b.box(m * 0.88, 1.02, -2.88, 0.11, 0.13, 0.08, C.lensA, 0, 0.8); }
  b.box(0, 0.8, 2.915, 0.82, 0.17, 0.04, C.black, 0, 0.3); b.box(0, 0.8, 2.94, 0.6, 0.02, 0.015, C.chrome, 0, 0.8); b.box(0, 0.42, 2.86, 1.56, 0.26, 0.2, C.plastic, 0, 0.15); b.box(0, 0.4, -2.93, 1.7, 0.18, 0.14, C.plastic, 0, 0.15);
  // Rear doors: windows, gap, handle, chevrons.
  for (const m of [1, -1]) b.box(m * 0.4, 1.78, -2.9, 0.62, 0.5, 0.02, 0x59646a, GLOW.cabin, 0.9);
  b.box(0, 1.45, -2.905, 0.012, 1.9, 0.015, 0x050506, 0, 0);
  for (const m of [1, -1]) for (let i = 0; i < 6; i++) { const y = 0.56 + i * 0.13; const x = m * 0.03; const X = m * 0.76; const q = [[x, y + 0.16, -2.908], [X, y, -2.908], [X, y + 0.13, -2.908], [x, y + 0.29, -2.908]]; if (m > 0) q.reverse(); b.quad(...q, i % 2 ? yellow : red, 0, 0.35); }
  // Roof beam and rear beacons.
  b.box(0, 2.58, 0.72, 1.3, 0.07, 0.3, C.grey, 0, 0.3); b.box(0.42, 2.68, 0.72, 0.46, 0.14, 0.27, C.lensB, GLOW.blueA, 0.8); b.box(-0.42, 2.68, 0.72, 0.46, 0.14, 0.27, C.lensB, GLOW.blueB, 0.8); b.box(0, 2.67, 0.72, 0.36, 0.11, 0.24, 0xc4c8c8, 0, 0.5);
  beacon(b, 0.7, 2.58, -2.65, 0.09, 0.14, GLOW.blueB); beacon(b, -0.7, 2.58, -2.65, 0.09, 0.14, GLOW.blueA); for (const m of [1, -1]) b.box(m * 0.26, 0.96, 2.9, 0.12, 0.05, 0.05, C.lensB, m > 0 ? GLOW.blueB : GLOW.blueA, 0.8);
  mirrors(b, 1.98, 1.42, 1.0, 0.3); cabin(b, 1.35, 0.95, 0.75);
  return { body: b, shell: s, wheels: { z: wheels, x: 0.86, y: wy, r: 0.355, w: 0.23, steel: 0x62676b }, length: 5.85, width: 2.0, headY: 0.93, noseZ: 2.93, blue: [[0, 2.7, 0.72]],
    decals: [{ t: 'RETTUNG', side: true, z: -0.95, y: 1.26, h: 0.15, c: '#ffffff' }, { t: 'RETTUNG', front: true, mirror: true, y: 1.245, z: 2.53, h: 0.16, c: '#b3141a', slope: 1.2 }, { t: 'KL 28 RT', plate: true }] };
}

function fire() {
  const wheels = [-1.75, 2.15]; const R = 0.56; const wy = 0.5; const red = 0xa80f12; const white = 0xd4d6d4; const alu = 0x7d8387; const yellow = 0xc8d020;
  const arch = arcs(wheels, R, wy);
  const cab = {
    floor: 0.5, crown: 0.02, wheels: [wheels[1]], archR: R, wheelY: wy, round: 0.12, tuck: 1, tuck2: 0.995,
    z: [0.95, 0.98, 1.05, ...range(1.15, 1.55, 0.2), ...archZ(wheels[1], R), 1.9, 1.96, 2.5, 2.56, 2.8, 3.0, 3.1, 3.2, 3.3, 3.36, 3.4, 2.75],
    width: curve([[0.95, 1.22], [1.05, 1.245, 1], [3.0, 1.245], [3.3, 1.18, 1], [3.4, 1.02, 1]]),
    top: curve([[0.95, 2.86], [1.05, 2.92, 1], [2.75, 2.92], [3.0, 2.8, 1], [3.36, 1.66], [3.4, 1.35]]),
    belt: curve([[0.95, 1.72], [3.4, 1.7]]), roofW: curve([[0.95, 1.13], [3.0, 1.12], [3.4, 1.14]]), arch,
    paint: (z, j, y) => {
      if (j <= 0) return [C.plastic, 0, 0.1];
      if (z > 3.0 && z < 3.36 && j >= 5) return [C.glass, 0, 1];
      if ((j === 4 || (j === 5 && z > 3.0)) && ((z > 1.15 && z < 1.9) || (z > 1.96 && z < 3.2))) return [C.glass, 0, 1];
      return [y < 0.95 ? white : red, 0, 0.7];
    },
    cap: (dir, j) => (j < 3 ? [dir > 0 ? white : red, 0, 0.7] : [red, 0, 0.7]),
  };
  const box = {
    floor: 0.62, crown: 0.0, wheels: [wheels[0]], archR: R, wheelY: wy, round: 0.05, tuck: 1, tuck2: 1,
    z: [-3.7, -3.68, -3.6, -3.0, -2.6, ...archZ(wheels[0], R), ...range(-1.1, 0.8, 0.38), 0.88, 0.9],
    width: curve([[-3.7, 1.21], [-3.6, 1.25, 1], [0.9, 1.25]]), top: curve([[-3.7, 2.86], [-3.6, 2.9], [0.9, 2.9]]), belt: () => 1.55, roofW: () => 1.235, arch,
    paint: (z, j, y) => (j <= 0 ? [C.plastic, 0, 0.1] : [y < 0.9 ? white : red, 0, 0.7]), cap: () => [red, 0, 0.7],
  };
  const b = new Builder(); shell(b, cab); shell(b, box);
  b.box(0, 0.62, 0.92, 2.1, 0.3, 0.1, C.under, 0, 0); b.box(0, 1.7, 0.925, 2.2, 2.0, 0.06, C.black, 0, 0);
  for (const z of [1.93, 1.12]) gap(b, cab, z, 0.75, 2.7); gap(b, cab, 3.02, 1.05, 1.7);
  // Roller shutters with slats.
  for (const [z0, z1, y0] of [[-0.12, 0.8, 0.98], [-1.08, -0.2, 0.98], [-2.38, -1.16, 1.24], [-3.52, -2.46, 0.98]]) {
    sideStrip(b, box, z0 - 0.02, z1 + 0.02, y0 - 0.02, 2.6, 0x0a0a0b, 0, 0, 0.003, 1, 3);
    const n = 14; for (let i = 0; i < n; i++) { const a = lerp(y0, 2.58, i / n); sideStrip(b, box, z0, z1, a + 0.012, lerp(y0, 2.58, (i + 1) / n), i % 2 ? alu : 0x747a7e, 0, 0.55, 0.007); }
    sideStrip(b, box, z0 + 0.1, z1 - 0.1, y0 + 0.05, y0 + 0.08, C.black, 0, 0.3, 0.03);
  }
  sideStrip(b, box, -3.66, 0.88, 2.66, 2.72, yellow, 0, 0.4, 0.006, 3); sideStrip(b, box, -3.66, 0.88, 0.9, 0.95, yellow, 0, 0.4, 0.012, 6); sideStrip(b, cab, 1.0, 3.1, 1.09, 1.14, yellow, 0, 0.4, 0.012, 8);
  // Front: grille, bumper, lamps, windscreen frame, wipers.
  b.box(0, 1.24, 3.39, 1.62, 0.34, 0.05, C.black, 0, 0.3); for (let i = 0; i < 3; i++) b.box(0, 1.13 + i * 0.11, 3.42, 1.5, 0.025, 0.02, 0x6f7478, 0, 0.7);
  b.box(0, 0.72, 3.38, 2.36, 0.36, 0.26, white, 0, 0.5); b.box(0, 0.5, 3.36, 2.2, 0.1, 0.2, C.plastic, 0, 0.1); b.box(0, 1.5, 3.4, 2.05, 0.05, 0.03, white, 0, 0.5);
  for (const m of [1, -1]) {
    headlamp(b, m, 0.94, 0.75, 3.46, 0.3, 0.18, 0.06); b.box(m * 0.55, 1.47, 3.42, 0.2, 0.06, 0.05, C.lensB, m > 0 ? GLOW.blueA : GLOW.blueB, 0.8);
    b.box(m * 1.1, 1.05, -3.72, 0.13, 0.42, 0.06, C.lensR, GLOW.tail, 0.8); b.box(m * 1.1, 0.78, -3.72, 0.13, 0.1, 0.06, C.lensA, 0, 0.8);
    b.box(m * 1.28, 0.5, 1.45, 0.12, 0.07, 0.7, C.grey, 0, 0.3); // steps
    b.box(m * 1.37, 2.15, 3.25, 0.1, 0.5, 0.17, C.black, 0, 0.3); b.box(m * 1.28, 2.42, 3.2, 0.22, 0.04, 0.05, C.black, 0, 0.2);
    for (let i = 0; i < 7; i++) { const y = 0.75 + i * 0.27; const q = [[m * 0.62, y + 0.2, -3.708], [m * 1.02, y, -3.708], [m * 1.02, y + 0.27, -3.708], [m * 0.62, y + 0.47, -3.708]]; if (m > 0) q.reverse(); if (y < 2.3) b.quad(...q, i % 2 ? yellow : red, 0, 0.4); }
    beacon(b, m * 0.95, 2.9, -3.4, 0.11, 0.2, m > 0 ? GLOW.blueA : GLOW.blueB);
  }
  for (let i = 0; i < 14; i++) b.box(0, 0.98 + i * 0.12, -3.705, 1.16, 0.108, 0.03, i % 2 ? alu : 0x747a7e, 0, 0.5);
  b.box(0, 0.62, -3.7, 2.3, 0.16, 0.18, C.plastic, 0, 0.15);
  // Roof: light bar, ladder, storage box.
  b.box(0, 2.96, 2.6, 1.7, 0.06, 0.32, C.grey, 0, 0.3); b.box(0.56, 3.07, 2.6, 0.6, 0.17, 0.3, C.lensB, GLOW.blueA, 0.8); b.box(-0.56, 3.07, 2.6, 0.6, 0.17, 0.3, C.lensB, GLOW.blueB, 0.8); b.box(0, 3.06, 2.6, 0.5, 0.13, 0.26, 0xbfc3c3, 0, 0.5);
  for (const x of [0.15, 0.62]) b.box(x, 3.08, -1.2, 0.045, 0.08, 4.5, alu, 0, 0.5); for (let i = 0; i < 14; i++) b.box(0.385, 3.08, -3.3 + i * 0.32, 0.47, 0.035, 0.035, alu, 0, 0.5);
  for (const z of [-3, 0.6]) b.box(0.385, 2.97, z, 0.7, 0.14, 0.08, C.grey, 0, 0.2); b.box(-0.62, 3.04, -1.6, 0.7, 0.26, 2.4, alu, 0, 0.4); for (const m of [1, -1]) b.box(m * 1.2, 2.96, -1.4, 0.03, 0.1, 4.4, alu, 0, 0.4);
  cabin(b, 2.5, 1.45, 1.0); cabin(b, 1.6, 1.45, 1.0);
  return { body: b, shell: cab, box, wheels: { z: wheels, x: 1.05, y: wy, r: 0.5, w: 0.3, steel: 0x7a7f82, dual: wheels[0] }, length: 7.1, width: 2.5, headY: 0.75, noseZ: 3.5, blue: [[0, 3.1, 2.6]],
    decals: [{ t: 'FEUERWEHR', side: true, z: 2.1, y: 1.36, h: 0.2, c: '#ffffff' }, { t: 'FEUERWEHR', front: true, mirror: true, y: 1.6, z: 3.392, h: 0.12, c: '#ffffff', slope: 0.03 }, { t: 'KL 122 FW', plate: true }] };
}

// Lettering and plates: one small canvas per vehicle kind, one merged mesh.
function decals(m) {
  const list = m.decals ?? []; const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d'); g.clearRect(0, 0, 512, 256);
  const all = [...list.filter((d) => !d.plate), { t: list.find((d) => d.plate)?.t ?? 'K 410 CQ', plate: true }]; const p = []; const uv = []; const nor = [];
  const quad = (q, u, n) => { for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...q[i]); uv.push(...u[i]); nor.push(...n); } };
  all.forEach((d, i) => {
    const y0 = i * 64; g.textAlign = 'center'; g.textBaseline = 'middle'; let tw;
    if (d.plate) { g.fillStyle = '#e8eae6'; g.fillRect(2, y0 + 4, 260, 56); g.fillStyle = '#a4161a'; g.fillRect(2, y0 + 4, 260, 4); g.fillRect(2, y0 + 56, 260, 4); g.fillStyle = '#173a9c'; g.fillRect(2, y0 + 4, 22, 56); g.fillStyle = '#111'; g.font = 'bold 40px "Arial Narrow", Arial, sans-serif'; g.fillText(d.t, 144, y0 + 34, 226); tw = 264; } else { g.fillStyle = d.c; g.font = 'bold 54px Arial, sans-serif'; tw = Math.min(506, g.measureText(d.t).width + 6); g.fillText(d.t, tw / 2 + 2, y0 + 34, 500); }
    const u1 = tw / 512; const v1 = 1 - y0 / 256; const v0 = 1 - (y0 + 64) / 256; const w = d.h ? (d.h * tw) / 64 : 0;
    const U = [[0, v0], [u1, v0], [u1, v1], [0, v1]];
    if (d.plate) for (const [z, s, y] of [[m.noseZ + 0.03, 1, m.width > 2.2 ? 0.7 : 0.45], [-(m.length - m.noseZ) - (m.width > 1.9 ? 0.12 : 0.04), -1, 0.62]]) quad([[-0.26 * s, y - 0.06, z], [0.26 * s, y - 0.06, z], [0.26 * s, y + 0.06, z], [-0.26 * s, y + 0.06, z]], U, [0, 0, s]);
    if (d.side) for (const s of [1, -1]) { // +x side reads towards -z
      const n = 4; for (let k = 0; k < n; k++) { const za = d.z + s * w * (0.5 - k / n); const zb = d.z + s * w * (0.5 - (k + 1) / n); const X = (z, y) => s * (m.shell.side(z, y) + 0.012); const a = d.y - d.h / 2; const b = d.y + d.h / 2; const ua = (u1 * k) / n; const ub = (u1 * (k + 1)) / n; quad([[X(za, a), a, za], [X(zb, a), a, zb], [X(zb, b), b, zb], [X(za, b), b, za]], [[ua, v0], [ub, v0], [ub, v1], [ua, v1]], [s, 0, 0]); }
    }
    if (d.front) { const l = d.h; const dz = d.slope; quad([[-w / 2, d.y - l / 2, d.z + dz * l + 0.02], [w / 2, d.y - l / 2, d.z + dz * l + 0.02], [w / 2, d.y + l / 2, d.z - dz * l + 0.02], [-w / 2, d.y + l / 2, d.z - dz * l + 0.02]], d.mirror ? [U[1], U[0], U[3], U[2]] : U, [0, 0, 1]); }
  });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return { geo, map };
}

const cache = new Map();
export function vehicleModel(kind) {
  if (!cache.has(kind)) {
    const m = { car, ambulance, fire }[kind]?.() ?? car(); const d = decals(m);
    cache.set(kind, { ...m, body: m.body.geometry(), wheelGeo: wheel(m.wheels.r, m.wheels.w, m.wheels.steel), decalGeo: d.geo, decalMap: d.map });
  }
  return cache.get(kind);
}
