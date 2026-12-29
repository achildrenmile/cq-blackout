import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
// Rooms of the Leuchtturm as plain geometry. No DOM, so tools/bake-interior.ts builds the same vertices in Node.
// Metres in site coordinates: x to the right, z out of the door, y above the floor. Faces between two rooms are open.
/** Ceiling lamps: x, z, and how brightly each burns on the generator. */
export const PANELS = [[0, -2.3, 2.6], [2.3, -4.7, 1.9], [-2.6, -2.3, 0], [-2.6, -4.7, 0], [6.1, -4.6, 0], [9.4, -1.6, 0], [-9.4, -4.4, 0], [0, -7.2, 1.2], [-3.7, -7.2, 0], [3.7, -7.2, 0]];
export const FLOOR = 0.2, CEIL = 3.0, OUT = { x: 11.39, back: -8.5 };
export const WINDOWS = [[-9.4, 1], [-6.1, 1], [-2.7, 0.7], [2.7, 0.7], [6.1, 1], [9.4, 1]], SILL = 0.9, HEAD = 2.55, DOOR = { w: 1, h: 2.1, top: 2.6 };
export const ROOMS = { hall: [-4.2, -6, 4.2, -0.35], warm: [4.4, -6, 11, -0.35], canteen: [-11, -6, -4.4, -0.35], corridor: [-11, -8.2, 11, -6.2] };
export type RoomId = keyof typeof ROOMS;
export const K = { paint: 0, wall: 1, floor: 2, ceiling: 3, woodX: 4, woodZ: 5, cloth: 6, metal: 7, carton: 8, plaid: 9, glow: 10, gloss: 11 };
// p: position, c: colour, i: strength at 1 m
export const LAMPS = [
  { p: [0, 2.86, -2.3], c: [1, 0.86, 0.66], i: 6.2 }, { p: [2.3, 2.86, -4.7], c: [1, 0.86, 0.66], i: 4 }, { p: [-3.65, 1.22, -5.5], c: [1, 0.74, 0.42], i: 0.75 },
  { p: [6.1, 2.2, -2.7], c: [1, 0.68, 0.38], i: 3.4 }, { p: [9.7, 2.2, -3.2], c: [1, 0.68, 0.38], i: 3.0 }, { p: [9.2, 0.72, -2.1], c: [1, 0.62, 0.28], i: 0.5 },
  { p: [-6.6, 2.05, -4.5], c: [1, 0.78, 0.52], i: 3.0 }, { p: [-6.4, 2.05, -1.55], c: [1, 0.78, 0.52], i: 2.3 }, { p: [-9.4, 2.05, -2.2], c: [1, 0.78, 0.52], i: 2.3 },
  { p: [0, 2.8, -7.5], c: [0.92, 0.96, 1], i: 1.9 }, { p: [-7.5, 2.8, -7.2], c: [0.86, 0.95, 1], i: 1.1 }, { p: [7.5, 2.8, -7.2], c: [0.86, 0.95, 1], i: 1.1 }, { p: [10.7, 2.4, -7.2], c: [0.4, 1, 0.55], i: 0.07 }, { p: [-10.7, 2.4, -7.2], c: [0.4, 1, 0.55], i: 0.07 },
];
// Places in the 2048 x 1024 sheet drawn by interior.ts
export const PAPERS = {
  map: [0, 0, 640, 470], n1: [650, 0, 240, 310], n2: [900, 0, 240, 310], n3: [1150, 0, 240, 310], n4: [1400, 0, 240, 310], n5: [1650, 0, 240, 200], n6: [1650, 210, 240, 200], n7: [650, 320, 240, 150], n8: [900, 320, 240, 150],
  anmeldung: [0, 480, 640, 130], funk: [650, 480, 300, 130], tee: [960, 480, 440, 130], laden: [1410, 480, 440, 130], warm: [0, 620, 480, 130], still: [490, 620, 300, 130],
  form: [800, 620, 200, 270], form2: [1010, 620, 200, 270], wc: [1220, 620, 160, 100], lager: [1390, 620, 160, 100], stiege: [1560, 620, 160, 100], technik: [1730, 620, 200, 100],
  exit: [1220, 730, 256, 128], clock: [1490, 730, 160, 160], kid1: [0, 760, 240, 180], kid2: [250, 760, 240, 180], kid3: [500, 760, 240, 180], phone: [1660, 730, 70, 130], dial: [1740, 730, 200, 130], laptop: [1490, 896, 204, 128],
  plan: [1150, 320, 480, 150], tag: [1220, 870, 200, 80],
};
export type PaperId = keyof typeof PAPERS;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function buildInterior() {
  const solid = { p: new Float32Array(3e5), n: new Float32Array(3e5), c: new Float32Array(4e5), l: new Float64Array(1e5), i: new Uint32Array(3e5) }, paper: Record<'p' | 'n' | 'u' | 'l' | 'i', number[]> = { p: [], n: [], u: [], l: [], i: [] }, solids: number[][] = [], seats: Record<string, number[] | number[][]> = {}, lists = solid as unknown as Record<string, Float32Array>; // whatever kind of numbers they hold
  let M = new THREE.Matrix4(), N = new THREE.Matrix3().getNormalMatrix(M), nv = 0, ni = 0;
  const at = (x: number, y: number, z: number, ry: number, fn: () => void) => { const old = M; M = old.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); N = new THREE.Matrix3().getNormalMatrix(M); fn(); M = old; N = new THREE.Matrix3().getNormalMatrix(M); };
  const tilt = (x: number, y: number, z: number, rx: number, fn: () => void) => { const old = M; M = old.clone().multiply(new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z)); N = new THREE.Matrix3().getNormalMatrix(M); fn(); M = old; N = new THREE.Matrix3().getNormalMatrix(M); };
  const block = (x0: number, z0: number, x1: number, z1: number) => { const a = V(x0, 0, z0).applyMatrix4(M), b = V(x1, 0, z1).applyMatrix4(M); solids.push([Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z)]); };
  // Thousands of small parts: every number goes straight into the arrays, without vectors in between.
  const colors = new Map<THREE.ColorRepresentation, number[]>(); let ink: number[] = [], stuff = 0, shine = 0, nx = 0, ny = 0, nz = 0;
  /** Colour and kind of the vertices that follow; returns the number of the first one. */
  function start(color: THREE.ColorRepresentation, kind: number, glow = 0) {
    if (!(ink = colors.get(color)!)) { const { r, g, b } = new THREE.Color(color); colors.set(color, ink = [r, g, b]); } stuff = kind; shine = glow;
    if (nv + 2e4 > solid.l.length) for (const k in lists) { const a = new (lists[k].constructor as Float32ArrayConstructor)(lists[k].length * 2); a.set(lists[k]); lists[k] = a; } return nv;
  }
  function normal(x: number, y: number, z: number) { const e = N.elements, a = e[0] * x + e[3] * y + e[6] * z, b = e[1] * x + e[4] * y + e[7] * z, c = e[2] * x + e[5] * y + e[8] * z, k = 1 / (Math.sqrt(a * a + b * b + c * c) || 1); nx = a * k; ny = b * k; nz = c * k; }
  function vertex(x: number, y: number, z: number) {
    const e = M.elements, i = nv * 3, { p, n, c } = solid; p[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; p[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; p[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    n[i] = nx; n[i + 1] = ny; n[i + 2] = nz; c[nv * 4] = ink[0]; c[nv * 4 + 1] = ink[1]; c[nv * 4 + 2] = ink[2]; c[nv * 4 + 3] = stuff; solid.l[nv++] = shine;
  }
  const face = (a: number, b: number, c: number) => { const { i } = solid; i[ni++] = a; i[ni++] = b; i[ni++] = c; };
  // Rectangle o + u*s + v*t, cut into cells of about `step`; holes are [u0, v0, u1, v1]. u x v points to the viewer.
  function sheet(o: THREE.Vector3, u: THREE.Vector3, v: THREE.Vector3, W: number, H: number, step: number, color: string, kind: number, holes: number[][] = []) {
    const cuts = (L: number, a: number, b: number) => { if (!holes.length && L > 0) { const n = Math.max(1, Math.round(L / step)), out = [0]; for (let k = 1; k <= n; k++) out.push(L * k / n); return out; } const s = new Set([0, L]); for (const h of holes) for (const k of [h[a], h[b]]) if (k > 0 && k < L) s.add(k); const q = [...s].sort((x, y) => x - y), out = [q[0]]; for (let i = 1; i < q.length; i++) { const n = Math.max(1, Math.round((q[i] - q[i - 1]) / step)); for (let k = 1; k <= n; k++) out.push(q[i - 1] + (q[i] - q[i - 1]) * k / n); } return out; };
    const us = cuts(W, 0, 2), vs = cuts(H, 1, 3), n = u.clone().cross(v), first = start(color, kind), w = us.length; normal(n.x, n.y, n.z);
    for (const b of vs) for (const a of us) vertex(o.x + u.x * a + v.x * b, o.y + u.y * a + v.y * b, o.z + u.z * a + v.z * b);
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < w - 1; i++) { if (holes.length) { const a = (us[i] + us[i + 1]) / 2, b = (vs[j] + vs[j + 1]) / 2; if (holes.some((h) => a > h[0] && a < h[2] && b > h[1] && b < h[3])) continue; } const k = first + i + j * w; face(k, k + 1, k + w + 1); face(k, k + w + 1, k + w); }
  }
  function geo(g: THREE.BufferGeometry, color: string, kind = 0, glow = 0) {
    if (!g.index) g = mergeVertices(g); const p = g.attributes.position.array, n = g.attributes.normal.array, ix = g.index!.array, first = start(color, kind, glow);
    for (let i = 0; i < p.length; i += 3) { normal(n[i], n[i + 1], n[i + 2]); vertex(p[i], p[i + 1], p[i + 2]); } for (let i = 0; i < ix.length; i += 3) face(first + ix[i], first + ix[i + 1], first + ix[i + 2]);
  }
  // Box with chamfered edges, centred on x and z, standing on y.
  function box(w: number, h: number, d: number, x: number, y: number, z: number, color: string, kind = 0, r = 0.008, step = 0.4) {
    if (r < 0.0045 || Math.min(w, h, d) < 0.02) r = 0; r = Math.min(r, w / 3, h / 3, d / 3); const a = [w / 2, h / 2, d / 2], c = V(x, y + h / 2, z), E = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)];
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
      const i = (k + 1) % 3, j = (k + 2) % 3, [u, v] = s > 0 ? [i, j] : [j, i], o = c.clone().addScaledVector(E[k], s * a[k]).addScaledVector(E[u], r - a[u]).addScaledVector(E[v], r - a[v]);
      if (k === 1 && s < 0 && y < 0.02) continue; sheet(o, E[u], E[v], 2 * (a[u] - r), 2 * (a[v] - r), step, color, kind);
    }
    if (!r) return;
    // Edges and corners: the points of a corner lie r away from it on two of the three axes; q holds them, three numbers each.
    start(color, kind); const at = [c.x, c.y, c.z], q = new Float64Array(12), corner = (o: number, sx: number, sy: number, sz: number, k: number) => { q[o] = sx * a[0] - (k === 0 ? 0 : sx * r) + at[0]; q[o + 1] = sy * a[1] - (k === 1 ? 0 : sy * r) + at[1]; q[o + 2] = sz * a[2] - (k === 2 ? 0 : sz * r) + at[2]; };
    const close = (four: boolean, x: number, y: number, z: number) => { // turned towards the normal x, y, z
      const l = 1 / Math.sqrt(x * x + y * y + z * z), b = nv, ax = q[3] - q[0], ay = q[4] - q[1], az = q[5] - q[2], bx = q[6] - q[0], by = q[7] - q[1], bz = q[8] - q[2], front = (ay * bz - az * by) * x + (az * bx - ax * bz) * y + (ax * by - ay * bx) * z > 0;
      normal(x * l, y * l, z * l); for (let i = 0; i < (four ? 12 : 9); i += 3) vertex(q[i], q[i + 1], q[i + 2]); if (front) face(b, b + 1, b + 2); else face(b, b + 2, b + 1); if (four) if (front) face(b, b + 2, b + 3); else face(b, b + 3, b + 2);
    };
    const e: [number, number, number] = [0, 0, 0];
    for (let k = 0; k < 3; k++) { const i = (k + 1) % 3, j = (k + 2) % 3; for (const si of [-1, 1]) for (const sj of [-1, 1]) { e[i] = si; e[j] = sj; e[k] = -1; corner(0, ...e, i); corner(9, ...e, j); e[k] = 1; corner(3, ...e, i); corner(6, ...e, j); e[k] = 0; close(true, ...e); } }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { corner(0, sx, sy, sz, 0); corner(3, sx, sy, sz, 1); corner(6, sx, sy, sz, 2); close(false, sx, sy, sz); }
  }
  const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, color: string, kind = 0, seg = 14, open = false) => geo(new THREE.CylinderGeometry(r0, r1, h, seg, 1, open).translate(x, y + h / 2, z), color, kind);
  const lathe = (pts: number[][], x: number, y: number, z: number, color: string, kind = K.gloss, seg = 16) => geo(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg).translate(x, y, z), color, kind);
  const rod = (a: number[], b: number[], r: number, color: string, kind = K.metal, seg = 7) => { const A = V(a[0], a[1], a[2]), d = V(b[0], b[1], b[2]).sub(A); geo(new THREE.CylinderGeometry(r, r, d.length(), seg).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate(A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2), color, kind); };
  const cable = (pts: number[][], r: number, color: string, seg = 24) => geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])), false, 'centripetal'), seg, r, 5), color, 0);
  const ball = (r: number, x: number, y: number, z: number, color: string, kind = 0, glow = 0, sy = 1) => geo(new THREE.SphereGeometry(r, 12, 8).scale(1, sy, 1).translate(x, y, z), color, kind, glow);
  // Flat picture facing +z (or up with flat = true)
  function pic(id: PaperId, w: number, h: number, x: number, y: number, z: number, { flat = false, turn = 0, light = 0 } = {}) {
    const [a, b, cw, ch] = PAPERS[id], c = Math.cos(turn), s = Math.sin(turn), base = paper.p.length / 3, N = new THREE.Matrix3().getNormalMatrix(M);
    for (const [q, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = q * w / 2 * c - e * h / 2 * s, Y = q * w / 2 * s + e * h / 2 * c, p = (flat ? V(x + X, y, z - Y) : V(x + X, y + Y, z)).applyMatrix4(M), n = (flat ? V(0, 1, 0) : V(0, 0, 1)).applyMatrix3(N); paper.p.push(p.x, p.y, p.z); paper.n.push(n.x, n.y, n.z); paper.u.push((a + (q + 1) / 2 * cw) / 2048, 1 - (b + (1 - e) / 2 * ch) / 1024); paper.l.push(light); }
    paper.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // Cloth: grid with height function
  function cloth(w: number, d: number, x: number, y: number, z: number, color: string, kind: number, f: (x: number, z: number) => number, nx = 10, nz = 14, fx: ((x: number, z: number) => number) | null = null) {
    const g = new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / w * 2, b = p.getZ(i) / d * 2; p.setY(i, f(a, b)); if (fx) p.setX(i, fx(a, b)); } g.computeVertexNormals(); geo(g.translate(x, y, z), color, kind);
  }

  // ---- shell -----------------------------------------------------------------
  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), nX = V(-1, 0, 0), nZ = V(0, 0, -1), WALL = { hall: '#d9d2c0', warm: '#dcc9a8', canteen: '#cfd3c2', corridor: '#cbd0cf' };
  const pass = { hallSide: [[1.15, 0, 2.55, 2.3]], back: [[-1, 1]], doorW: 8.9, doorC: -9.9 };
  sheet(V(-11, 0, -0.35), X, nZ, 22, 7.85, 0.28, '#8a7f6c', K.floor); // one floor for all rooms, walls stand on it
  for (const id of Object.keys(ROOMS) as RoomId[]) {
    const [x0, z0, x1, z1] = ROOMS[id], W = x1 - x0, D = z1 - z0, c = WALL[id];
    sheet(V(x0, CEIL, z0), X, Z, W, D, 0.45, '#c9c6bd', K.ceiling);
    const front = id === 'corridor' ? [] : WINDOWS.filter(([w]) => w > x0 && w < x1).map(([w, h]) => [x1 - w - h, SILL, x1 - w + h, HEAD]); if (id === 'hall') front.push([x1 - 1, 0, x1 + 1, DOOR.top]);
    const gap = (a: number, b: number) => [a, 0, b, a === -1 ? 2.45 : 2.15];
    if (id === 'corridor') front.push(gap(-1, 1), gap(8.9, 9.9), gap(-9.9, -8.9)); front.forEach((h) => { if (id === 'corridor') [h[0], h[2]] = [x1 - h[2], x1 - h[0]]; });
    sheet(V(x1, 0, z1), nX, Y, W, CEIL, 0.27, c, K.wall, front);                                                                    // front wall, seen from the back
    const back = { hall: [gap(-1, 1)], warm: [gap(8.9, 9.9)], canteen: [gap(-9.9, -8.9)], corridor: [] }[id].map(([a, b, e, f]) => [a - x0, b, e - x0, f]);
    sheet(V(x0, 0, z0), X, Y, W, CEIL, 0.27, c, K.wall, back);
    const open = [z1 + 1.5, z1 + 2.9]; // doorway between hall and side rooms: z -2.9 .. -1.5
    sheet(V(x0, 0, z1), nZ, Y, D, CEIL, 0.27, c, K.wall, id === 'hall' || id === 'warm' ? [[1.5 + z1, 0, 2.9 + z1, 2.3]] : []);
    sheet(V(x1, 0, z0), Z, Y, D, CEIL, 0.27, c, K.wall, id === 'hall' || id === 'canteen' ? [[-2.9 - z0, 0, -1.5 - z0, 2.3]] : []); void open;
  }
  // Linings of the doorways
  const lining = (w: number, h: number, t: number, x: number, z: number, ry: number) => at(x, 0, z, ry, () => { for (const s of [-1, 1]) { box(0.05, h, t + 0.05, s * (w / 2 - 0.02), 0, 0, '#6d655a', K.paint, 0.006, 0.3); for (const e of [-1, 1]) box(0.09, h + 0.05, 0.018, s * (w / 2 + 0.03), 0, e * (t / 2 + 0.012), '#7a7266', K.paint, 0.005, 0.4); } box(w, 0.05, t + 0.05, 0, h - 0.05, 0, '#6d655a', K.paint, 0.006, 0.3); for (const e of [-1, 1]) box(w + 0.15, 0.09, 0.018, 0, h, e * (t / 2 + 0.012), '#7a7266', K.paint, 0.005, 0.4); });
  lining(2, 2.45, 0.2, 0, -6.1, 0); lining(1, 2.15, 0.2, 9.4, -6.1, 0); lining(1, 2.15, 0.2, -9.4, -6.1, 0); lining(1.4, 2.3, 0.2, 4.3, -2.2, Math.PI / 2); lining(1.4, 2.3, 0.2, -4.3, -2.2, Math.PI / 2);
  // Windows: inner reveal, sill board and the inner half of the frame; entrance: reveal and transom
  const inner = (w: number, y0: number, y1: number, x: number) => { const d = 0.17, z = -0.35; sheet(V(x - w, y0, z + d), nZ, Y, d, y1 - y0, 0.3, '#d8d2c4', K.paint); sheet(V(x + w, y0, z), Z, Y, d, y1 - y0, 0.3, '#d8d2c4', K.paint); sheet(V(x - w, y1, z), X, Z, 2 * w, d, 0.3, '#d8d2c4', K.paint); };
  for (const [x, w] of WINDOWS) {
    inner(w, SILL, HEAD, x); box(2 * w + 0.12, 0.035, 0.24, x, SILL - 0.03, -0.3, '#bfb8a8', K.gloss); const h = HEAD - SILL, fr = '#cfc9bb';
    for (const s of [-1, 1]) box(0.07, h, 0.06, x + s * (w - 0.035), SILL, -0.21, fr, K.gloss); for (const y of [SILL, HEAD - 0.07]) box(2 * w - 0.14, 0.07, 0.06, x, y, -0.21, fr, K.gloss);
    box(0.055, h - 0.14, 0.06, x, SILL + 0.07, -0.21, fr, K.gloss); box(0.02, 0.12, 0.03, x + 0.03, SILL + 0.75, -0.165 - 0.09, '#8b8f92', K.metal);
    at(x, 0, -0.42, Math.PI, () => { const rw = 2 * w - 0.3, n = Math.round(rw / 0.09); if (w > 0.8) for (let i = 0; i < n; i++) box(0.075, 0.56, 0.075, -rw / 2 + (i + 0.5) * rw / n, 0.14, 0, '#d9d6cc', K.gloss, 0.02, 1); });
  }
  inner(DOOR.w, 0, DOOR.top, 0); box(2, 0.07, 0.09, 0, DOOR.h, -0.22, '#5a3a26', K.woodX);
  // Skirting
  const skirt = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0); at((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), () => box(L, 0.09, 0.018, 0, 0, 0.009, '#4c463e', K.paint, 0.006, 0.4)); };
  skirt(-4.2, -6, -1.05, -6); skirt(1.05, -6, 4.2, -6); skirt(4.4, -6, 8.85, -6); skirt(9.95, -6, 11, -6); skirt(-11, -6, -9.95, -6); skirt(-8.85, -6, -4.4, -6); skirt(-11, -8.2, 11, -8.2);
  skirt(4.2, -6, 4.2, -2.95); skirt(-4.2, -2.95, -4.2, -6); skirt(-4.2, -0.35, -4.2, -1.45); skirt(4.2, -1.45, 4.2, -0.35); skirt(11, -6, 11, -0.35); skirt(4.4, -2.95, 4.4, -6); skirt(-11, -0.35, -11, -6); skirt(-4.4, -6, -4.4, -2.95); skirt(1.05, -0.35, 1.05, -0.35);
  // Walls for the collision
  const E = 0.0; block(-OUT.x, -0.35, -1, 0.05); block(1, -0.35, OUT.x, 0.05); block(-12, -8.6, -11, 0); block(11, -8.6, 12, 0); block(-12, -9, 12, -8.2 - E);
  for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-4.4, -4.2] : [4.2, 4.4]; block(a, -6.2, b, -2.9); block(a, -1.5, b, 0); }
  block(-11, -6.2, -9.9, -6); block(-8.9, -6.2, -1, -6); block(1, -6.2, 8.9, -6); block(9.9, -6.2, 11, -6);

  // ---- ceiling lamps ------------------------------------------------------------
  const panel = (x: number, z: number, lit: number) => { box(1.24, 0.06, 0.32, x, CEIL - 0.06, z, '#b9bab6', K.metal); geo(new THREE.PlaneGeometry(1.16, 0.25).rotateX(Math.PI / 2).translate(x, CEIL - 0.065, z), lit ? '#fff0d2' : '#77776f', lit ? K.glow : K.gloss, lit); };
  for (const [x, z, lit] of PANELS) panel(x, z, lit);
  const pendant = (x: number, y: number, z: number, c = '#5b6a58') => { cable([[x, CEIL, z], [x + 0.01, (CEIL + y) / 2, z], [x, y + 0.2, z]], 0.006, '#181818', 6); geo(new THREE.LatheGeometry([[0.03, 0.21], [0.05, 0.16], [0.2, 0.02], [0.21, 0], [0.19, 0.015], [0.03, 0.15]].map(([a, b]) => new THREE.Vector2(a, b)), 20).translate(x, y - 0.03, z), c, K.gloss); ball(0.055, x, y + 0.02, z, '#ffdca6', K.glow, 3.2); };
  pendant(-6.6, 2.05, -4.5); pendant(-6.4, 2.05, -1.55); pendant(-9.4, 2.05, -2.2); pendant(6.1, 2.2, -2.7, '#8a5a3a'); pendant(9.7, 2.2, -3.2, '#8a5a3a');
  // String of small bulbs in the warm room
  { const P = []; for (const [x, z] of [[4.45, -5.6], [6.1, -5.93], [7.7, -5.93], [8.8, -5.93]]) P.push([x, 2.5, z]); for (let k = 0; k < 3; k++) { const a = P[k], b = P[k + 1], q = (t: number) => [a[0] + (b[0] - a[0]) * t, 2.5 - 0.22 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; cable([q(0), q(0.25), q(0.5), q(0.75), q(1)], 0.004, '#22301f', 12); for (let i = 0; i < 6; i++) { const p = q((i + 0.5) / 6); geo(new THREE.SphereGeometry(0.018, 6, 5).translate(p[0], p[1] - 0.022, p[2] + 0.012), '#ffc878', K.glow, 2.6); } } }
  // Emergency luminaires in the corridor
  for (const x of [-7.5, 7.5]) { box(0.36, 0.05, 0.14, x, CEIL - 0.05, -7.2, '#c7c9c7', K.gloss); geo(new THREE.PlaneGeometry(0.3, 0.09).rotateX(Math.PI / 2).translate(x, CEIL - 0.054, -7.2), '#dff0ff', K.glow, 1.3); }

  // ---- furniture kit ------------------------------------------------------------
  const legs = (w: number, d: number, h: number, c = '#50555a', r = 0.016) => { for (const x of [-w / 2 + 0.06, w / 2 - 0.06]) { for (const z of [-d / 2 + 0.05, d / 2 - 0.05]) rod([x, 0, z], [x, h, z], r, c); rod([x, 0.13, -d / 2 + 0.05], [x, 0.13, d / 2 - 0.05], r * 0.8, c); } };
  const table = (w: number, d: number, h: number, c: string, solidToo = true) => { box(w, 0.032, d, 0, h - 0.032, 0, c, K.woodX, 0.007, 0.16); box(w - 0.1, 0.05, 0.02, 0, h - 0.085, d / 2 - 0.05, '#50555a', K.metal); box(w - 0.1, 0.05, 0.02, 0, h - 0.085, -d / 2 + 0.05, '#50555a', K.metal); legs(w, d, h - 0.03); if (solidToo) block(-w / 2, -d / 2, w / 2, d / 2); };
  const bench = (w: number, c = '#9a7447') => { for (const z of [-0.09, 0.05]) box(w, 0.035, 0.125, 0, 0.415, z + 0.02, c, K.woodX, 0.01, 0.25); for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) { for (const s of [-1, 1]) rod([x, 0, s * 0.15], [x, 0.415, s * 0.09], 0.014, '#3f5a49'); rod([x, 0.12, -0.13], [x, 0.12, 0.13], 0.01, '#3f5a49'); } block(-w / 2, -0.17, w / 2, 0.17); };
  const chair = (c = '#7d4a2c', hit = true) => { box(0.42, 0.022, 0.4, 0, 0.44, 0.01, c, K.woodX, 0.01, 0.2); geo(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 9, 1, true, Math.PI - 0.38, 0.76).translate(0, 0.76, 0.33), c, K.woodX); geo(new THREE.CylinderGeometry(0.535, 0.535, 0.2, 9, 1, true, Math.PI - 0.38, 0.76).scale(-1, 1, 1).translate(0, 0.76, 0.33), c, K.woodX); for (const s of [-1, 1]) { rod([s * 0.19, 0, 0.19], [s * 0.17, 0.44, 0.15], 0.011, '#6e7478'); rod([s * 0.19, 0, -0.22], [s * 0.18, 0.86, -0.185], 0.011, '#6e7478'); } if (hit) block(-0.22, -0.23, 0.22, 0.21); };
  const bed = (blanket: string, kind: number, mode: string) => { // canvas camp bed, head at -z
    for (const s of [-1, 1]) { rod([s * 0.36, 0.38, -0.95], [s * 0.36, 0.38, 0.95], 0.016, '#7b8186'); for (const z of [-0.75, 0, 0.75]) rod([s * 0.36, 0.38, z], [-s * 0.33, 0, z], 0.012, '#6d7378'); }
    cloth(0.72, 1.9, 0, 0.385, 0, '#56614a', K.cloth, (x: number) => -0.035 * (1 - x * x)); geo(new THREE.PlaneGeometry(0.72, 1.9, 2, 5).rotateX(Math.PI / 2).translate(0, 0.35, 0), '#3f4836', K.cloth);
    geo(new THREE.SphereGeometry(0.5, 14, 8).scale(0.58, 0.13, 0.36).translate(0, 0.43, -0.74), '#c9c4b6', K.cloth);
    if (mode === 'folded') { for (let i = 0; i < 3; i++) box(0.52, 0.055, 0.36, 0.01 * i, 0.4 + i * 0.057, 0.45, blanket, kind, 0.026, 0.2); }
    else { const lump = mode === 'sleep' ? 0.17 : 0.035; cloth(0.86, 1.34, 0, 0.42, 0.24, blanket, kind, (x: number, z: number) => { const e = Math.max(0, Math.abs(x) - 0.78) / 0.22; return lump * (1 - x * x * 0.9) * (0.75 + 0.25 * Math.sin(z * 4 + 1)) * (1 - 0.35 * Math.max(0, z)) - 0.2 * e * e + 0.012 * Math.sin(x * 9 + z * 5) + 0.01 * Math.sin(z * 13 - x * 4); }, 14, 18); }
    block(-0.38, -0.97, 0.38, 0.97);
  };
  const carton = (w: number, h: number, d: number, x: number, y: number, z: number, ry: number, c = '#a5814f', open = false) => at(x, y, z, ry, () => { box(w, h, d, 0, 0, 0, c, K.carton, 0.006, 0.3); if (!open) box(w + 0.002, 0.002, 0.05, 0, h, 0, '#c9ae7c', K.gloss, 0.0005); pic('tag', 0.16, 0.064, w * 0.12, h * 0.55, d / 2 + 0.002, { turn: rnd() * 0.1 - 0.05 }); });
  const cup = (x: number, y: number, z: number, c = '#d8d4c8', full = true) => { lathe([[0.024, 0], [0.035, 0.004], [0.04, 0.09], [0.036, 0.09], [0.034, 0.07]], x, y, z, c, K.gloss, 12); if (full) geo(new THREE.CircleGeometry(0.035, 12).rotateX(-Math.PI / 2).translate(x, y + 0.074, z), '#5a2c10', K.gloss); };
  const lantern = (x: number, y: number, z: number) => { cyl(0.06, 0.065, 0.05, x, y, z, '#2d3a33', K.gloss); geo(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 14, 1, true).translate(x, y + 0.1, z), '#ffd28a', K.glow, 2.6); cyl(0.05, 0.062, 0.035, x, y + 0.15, z, '#2d3a33', K.gloss); geo(new THREE.TorusGeometry(0.06, 0.004, 5, 14, Math.PI).translate(x, y + 0.18, z), '#8b8f92', K.metal); };
  const canister = (x: number, z: number, ry: number, c = '#3f6a92') => at(x, 0, z, ry, () => { box(0.2, 0.36, 0.3, 0, 0, 0, c, K.gloss, 0.03, 1); box(0.04, 0.03, 0.18, 0, 0.375, 0, c, K.gloss, 0.012, 1); cyl(0.024, 0.024, 0.03, 0, 0.36, 0.11, '#c9ccd0', K.gloss, 10); });
  // Hand-held things, plain and to scale: the small PMR set (56 x 100 x 30 mm, stub antenna), a phone, a mesh tag of the size of a card, a CB set with microphone.
  const lit = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, glow: number) => { box(w, h, d, x, y, z, c, K.glow, 0.001, 1); solid.l.fill(glow, nv - 24, nv); };
  const pmr = (x: number, y: number, z: number, ry: number) => at(x, y, z, ry, () => { box(0.056, 0.1, 0.03, 0, 0, 0, '#c98a14', K.gloss, 0.007, 1); box(0.043, 0.078, 0.003, 0, 0.011, 0.0155, '#1b1e20', K.gloss, 0.001, 1); lit(0.026, 0.018, 0.002, 0, 0.066, 0.0175, '#9db56a', 0.35); cyl(0.0085, 0.006, 0.05, -0.0165, 0.1, 0, '#15181a', K.gloss, 9); cyl(0.007, 0.007, 0.011, 0.0135, 0.1, 0, '#22262a', K.gloss, 9); });
  const phoneAndTag = (x: number, y: number, z: number, ry: number) => at(x, y, z, ry, () => { box(0.074, 0.008, 0.152, 0, 0, 0, '#17191b', K.gloss, 0.002, 1); lit(0.066, 0.001, 0.14, 0, 0.008, 0, '#12302f', 0.5); lit(0.066, 0.0012, 0.013, 0, 0.008, -0.062, '#2a8f86', 0.9); for (const [a, b, c, d] of [[-0.009, -0.036, 0.044, '#5d7478'], [0.009, -0.008, 0.044, '#2f9c8d'], [-0.012, 0.02, 0.038, '#5d7478']] as [number, number, number, string][]) lit(c, 0.0012, 0.018, a, 0.008, b, d, 0.8);
    at(0.085, 0, 0.012, 0.22, () => { box(0.059, 0.0075, 0.092, 0, 0, 0, '#1d2123', K.gloss, 0.002, 1); cyl(0.013, 0.013, 0.0008, 0, 0.0075, 0.004, '#34393c', K.gloss, 14); lit(0.003, 0.001, 0.003, 0.02, 0.0075, 0.018, '#4dffb0', 2.2); cable([[0, 0.006, -0.046], [0.02, 0.004, -0.075], [0.055, 0.003, -0.07], [0.06, 0.003, -0.02], [0.03, 0.009, -0.045]], 0.0016, '#d06a1e', 18); }); }); // the phone shows what the tag receives
  const cbSet = (x: number, y: number, z: number, ry: number) => at(x, y, z, ry, () => { box(0.175, 0.052, 0.16, 0, 0.012, 0, '#2a2e2f', K.metal, 0.005, 1); for (const s of [-1, 1]) box(0.016, 0.012, 0.13, s * 0.07, 0, 0, '#121415', K.gloss, 0.002, 1); box(0.168, 0.046, 0.006, 0, 0.015, 0.081, '#17191a', K.gloss, 0.002, 1); lit(0.05, 0.024, 0.002, 0.004, 0.026, 0.0852, '#ff9a34', 1.1); for (const q of [-0.066, -0.043]) geo(new THREE.CylinderGeometry(0.009, 0.009, 0.014, 14).rotateX(Math.PI / 2).translate(q, 0.038, 0.09), '#8b8f92', K.metal); for (let i = 0; i < 4; i++) box(0.009, 0.007, 0.004, 0.042 + (i % 2) * 0.017, 0.026 + (i >> 1) * 0.014, 0.084, '#4b5256', K.gloss, 0.001, 1);
    box(0.054, 0.026, 0.074, 0.155, 0, 0.05, '#191b1c', K.gloss, 0.009, 1); cable([[0.152, 0.014, 0.012], [0.15, 0.006, -0.03], [0.12, 0.004, 0.0], [0.13, 0.004, 0.075], [0.085, 0.02, 0.1], [0.078, 0.03, 0.084]], 0.0035, '#101112', 24); });
  const folded = (x: number, y: number, z: number, n: number, cs: string[], kind = K.cloth) => { for (let i = 0; i < n; i++) box(0.56, 0.06, 0.4, x + (rnd() - 0.5) * 0.02, y + i * 0.062, z + (rnd() - 0.5) * 0.02, cs[i % cs.length], kind, 0.028, 0.3); };
  const coat = (x: number, y: number, c: string, l = 0.85) => { const g = new THREE.CylinderGeometry(0.06, 0.2, l, 12, 6, true).scale(1, 1, 0.5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), t = 0.5 - p.getY(i) / l, k = 1 + 0.16 * Math.sin(a * 5 + x * 9) * t + (t < 0.35 ? t * 1.2 : 0.42); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k + 0.02); } g.computeVertexNormals(); geo(g.translate(x, y - l / 2, 0.13), c, K.cloth); rod([x, y - 0.02, 0.01], [x, y + 0.03, 0.1], 0.006, '#8b8f92'); };

  // ---- entrance hall --------------------------------------------------------------
  box(1.9, 0.012, 1.25, 0, 0.002, -1.05, '#2b2c2c', K.cloth, 0.004, 0.3);
  at(2.2, 0, -3.6, 0, () => { // registration desk
    box(2.3, 0.03, 0.72, 0, 0.74, -0.04, '#a07a4c', K.woodX, 0.008, 0.15); box(2.3, 0.72, 0.03, 0, 0.02, 0.3, '#7d8a80', K.paint, 0.006, 0.2); for (const s of [-1, 1]) box(0.03, 0.74, 0.7, s * 1.13, 0, -0.04, '#8d6a42', K.woodZ, 0.006, 0.25); box(2.36, 0.035, 0.26, 0, 1.04, 0.24, '#a98352', K.woodX, 0.01, 0.2); box(2.3, 0.28, 0.03, 0, 0.76, 0.3, '#7d8a80', K.paint, 0.006, 0.2);
    pic('anmeldung', 1.5, 0.3, 0, 0.62, 0.317); block(-1.18, -0.4, 1.18, 0.37);
    pic('form', 0.21, 0.29, -0.15, 0.772, -0.13, { flat: true, turn: 0.12 }); pic('form2', 0.21, 0.29, 0.14, 0.773, -0.1, { flat: true, turn: -0.08 }); pic('form', 0.21, 0.29, 0.62, 0.772, -0.15, { flat: true, turn: 0.5 });
    rod([0.05, 0.778, -0.2], [0.17, 0.778, -0.1], 0.004, '#1d3f7a', K.gloss, 6); cup(-0.55, 0.77, -0.2, '#b6452c'); lantern(-0.95, 1.075, 0.24); box(0.3, 0.13, 0.2, 0.92, 0.77, -0.2, '#6d4a2f', K.woodX); for (let i = 0; i < 9; i++) box(0.26, 0.11, 0.004, 0.92, 0.8, -0.275 + i * 0.018, i % 3 ? '#e6dfcb' : '#cf8f3e', 0, 0.001, 1);
    pic('plan', 0.42, 0.13, 0.55, 1.077, 0.24, { flat: true }); pmr(-0.35, 1.075, 0.22, 0.4);
  });
  at(2.2, 0, -4.75, 0, () => chair('#7d4a2c')); seats.jakob = [2.2, -4.3];
  at(2.75, 0, -5.8, 0, () => { // shelf behind the desk
    for (const s of [-1, 0, 1]) box(0.03, 1.95, 0.34, s * 1.15, 0, 0, '#8d6a42', K.woodZ, 0.005, 0.3); for (const y of [0.08, 0.55, 1.02, 1.49, 1.93]) box(2.3, 0.025, 0.34, 0, y, 0, '#97734a', K.woodX, 0.005, 0.25); block(-1.17, -0.18, 1.17, 0.18);
    folded(-0.85, 0.105, 0.0, 6, ['#6b7a88', '#8a4b3d', '#97907a']); folded(-0.25, 0.105, 0, 5, ['#8a4b3d', '#5c6b58']); carton(0.5, 0.32, 0.3, 0.33, 0.105, 0, 0); carton(0.42, 0.28, 0.3, 0.86, 0.105, 0, 0.03, '#b08f5c');
    for (let i = 0; i < 9; i++) box(0.07, 0.31, 0.26, -1.05 + i * 0.078, 0.575, 0.02, ['#394a5a', '#394a5a', '#7a2e26', '#2f5140'][i % 4], K.gloss, 0.004, 1); folded(0.4, 0.575, 0, 4, ['#97907a', '#6b7a88']); lathe([[0.05, 0], [0.055, 0.02], [0.055, 0.22], [0.035, 0.25], [0.035, 0.29], [0, 0.29]], 0.95, 0.575, 0, '#9fa6aa', K.metal);
    carton(0.46, 0.3, 0.3, -0.8, 1.045, 0, -0.04, '#b08f5c'); carton(0.4, 0.26, 0.3, -0.3, 1.045, 0, 0.05); for (let i = 0; i < 8; i++) cyl(0.04, 0.04, 0.12, 0.16 + (i % 4) * 0.1, 1.045, -0.05 + (i >> 2) * 0.1, ['#b8b0a0', '#a34a2c', '#4f7a55'][i % 3], K.metal, 12); for (let i = 0; i < 5; i++) cyl(0.032, 0.036, 0.21, 0.72 + i * 0.085, 1.045, 0.03, '#9fc2cf', K.gloss, 10);
    folded(-0.7, 1.515, 0, 3, ['#c9c4b6', '#a9b2a6']); carton(0.5, 0.25, 0.3, 0.5, 1.515, 0, 0.02);
  });
  at(2.7, 0, -0.78, Math.PI, () => { bench(1.7); }); seats.hall = [[3.2, -0.76], [2.35, -0.76]];
  at(4.19, 0, -4.4, -Math.PI / 2, () => { box(1.5, 0.12, 0.022, 0, 1.68, 0.012, '#8d6a42', K.woodX); ([['#2f3d55', -0.55], ['#7a3327', -0.22, 0.75], ['#4d5a4c', 0.12], ['#6a5a45', 0.5, 0.95]] as [string, number, number?][]).forEach(([c, x, l]) => coat(x, 1.68, c, l)); });
  // supplies by the left window
  at(-3.35, 0, -0.95, 0, () => { box(1.2, 0.12, 0.8, 0, 0, 0, '#9b7d53', K.woodX, 0.008, 0.3); block(-0.62, -0.42, 0.62, 0.42); carton(0.52, 0.34, 0.38, -0.3, 0.12, 0.18, 0.02); carton(0.52, 0.34, 0.38, -0.3, 0.12, -0.2, -0.03, '#b08f5c'); carton(0.5, 0.36, 0.4, 0.28, 0.12, -0.18, 0.04); carton(0.44, 0.3, 0.36, -0.26, 0.46, -0.12, 0.2, '#a5814f'); folded(0.28, 0.48, -0.18, 3, ['#6b7a88', '#8a4b3d']); });
  at(-2.45, 0, -0.95, 0, () => { canister(0, 0, 0.1); canister(0.24, 0.05, -0.1); canister(0.02, -0.36, 0.05, '#c9ccc4'); block(-0.12, -0.52, 0.36, 0.22); });
  // ---- radio corner
  at(-3.0, 0, -5.6, 0, () => {
    table(2.3, 0.74, 0.75, '#9a7447');
    const knob = (r: number, d: number, x: number, y: number, c = '#0f1112') => geo(new THREE.CylinderGeometry(r * 0.92, r, d, 18).rotateX(Math.PI / 2).translate(x, y, -0.03 + d / 2), c, K.gloss);
    // Shortwave transceiver on its feet: display, large tuning knob, small knobs, rows of keys, loudspeaker on top
    for (const s of [-1, 1]) for (const z of [-0.29, -0.06]) cyl(0.012, 0.012, 0.014, 0.12 + s * 0.15, 0.75, z, '#101213', 0, 8); box(0.36, 0.125, 0.28, 0.12, 0.764, -0.17, '#24282a', K.metal, 0.008, 1);
    pic('dial', 0.135, 0.088, 0.055, 0.832, -0.0285, { light: 0.9 }); knob(0.031, 0.026, 0.195, 0.822); knob(0.004, 0.03, 0.212, 0.834, '#4a4f52'); for (const [x, y, r] of [[0.268, 0.862, 0.011], [0.268, 0.827, 0.011], [0.268, 0.792, 0.011], [-0.036, 0.862, 0.009], [-0.036, 0.832, 0.009]]) knob(r, 0.014, x, y, '#15181a');
    for (let i = 0; i < 7; i++) box(0.013, 0.007, 0.006, -0.004 + i * 0.0195, 0.774, -0.029, '#8b9194', K.gloss, 0.001, 1); for (let i = 0; i < 4; i++) box(0.012, 0.007, 0.006, 0.163 + i * 0.02, 0.774, -0.029, '#8b9194', K.gloss, 0.001, 1); for (let i = 0; i < 9; i++) box(0.09, 0.002, 0.005, 0.12, 0.889, -0.24 + i * 0.013, '#0c0e0f', 0, 0.0005, 1);
    box(0.115, 0.14, 0.24, 0.44, 0.75, -0.17, '#383d3f', K.metal, 0.008, 1); for (let i = 0; i < 6; i++) box(0.07, 0.004, 0.003, 0.44, 0.775 + i * 0.012, -0.049, '#0f1112', 0, 0.0005, 1); geo(new THREE.SphereGeometry(0.004, 5, 4).translate(0.405, 0.87, -0.049), '#6dff8a', K.glow, 2.4); cable([[0.44, 0.8, -0.29], [0.38, 0.757, -0.33], [0.28, 0.757, -0.33], [0.24, 0.81, -0.31]], 0.004, '#8e2a1f', 14); // power supply
    // Laptop for the text modes, joined to the set by one cable
    box(0.33, 0.017, 0.225, -0.37, 0.75, -0.155, '#3a3f43', K.metal, 0.005, 1); box(0.28, 0.002, 0.1, -0.37, 0.767, -0.17, '#14171a', K.gloss, 0.0005, 1); box(0.09, 0.0015, 0.055, -0.37, 0.767, -0.08, '#2c3135', K.gloss, 0.0005, 1);
    tilt(-0.37, 0.763, -0.27, -0.28, () => { box(0.33, 0.215, 0.008, 0, 0, 0, '#2c3135', K.metal, 0.002, 1); pic('laptop', 0.306, 0.192, 0, 0.109, 0.0052, { light: 0.9 }); }); cable([[-0.2, 0.758, -0.2], [-0.13, 0.755, -0.26], [-0.08, 0.755, -0.33], [0.02, 0.8, -0.32]], 0.003, '#0c0d0e', 14);
    // Morse key
    box(0.075, 0.012, 0.12, 0.5, 0.75, 0.13, '#5b3a22', K.woodZ, 0.003, 1); rod([0.5, 0.775, 0.08], [0.5, 0.779, 0.185], 0.0035, '#c9a54a'); for (const s of [-1, 1]) box(0.006, 0.026, 0.012, 0.5 + s * 0.012, 0.762, 0.115, '#c9a54a', K.metal, 0.001, 1); cyl(0.013, 0.015, 0.009, 0.5, 0.781, 0.183, '#111314', K.gloss, 12);
    box(0.05, 0.075, 0.035, 0.36, 0.75, 0.03, '#121415', K.gloss, 0.012, 1); cable([[0.36, 0.76, 0.01], [0.33, 0.755, 0.05], [0.26, 0.755, 0.045], [0.235, 0.775, -0.03]], 0.004, '#0c0d0e', 20);
    box(0.52, 0.05, 0.14, 0.78, 0.75, -0.2, '#222628', K.gloss, 0.01, 1); for (let i = 0; i < 5; i++) { pmr(0.58 + i * 0.1, 0.775, -0.2, 0); geo(new THREE.SphereGeometry(0.004, 5, 4).translate(0.58 + i * 0.1, 0.79, -0.127), i === 3 ? '#ff5a3a' : '#6dff8a', K.glow, 2.4); }
    rod([-0.72, 0.75, -0.2], [-0.72, 1.02, -0.2], 0.008, '#8b2f22', K.gloss); rod([-0.72, 1.02, -0.2], [-0.62, 1.2, 0.02], 0.007, '#8b2f22', K.gloss); cyl(0.06, 0.07, 0.02, -0.72, 0.75, -0.2, '#8b2f22', K.gloss); geo(new THREE.LatheGeometry([[0.02, 0.09], [0.08, 0], [0.075, 0], [0.02, 0.08]].map(([a, b]) => new THREE.Vector2(a, b)), 14).translate(-0.62, 1.16, 0.03), '#8b2f22', K.gloss); ball(0.03, -0.62, 1.19, 0.03, '#ffcf86', K.glow, 3);
    pic('form', 0.21, 0.29, -0.4, 0.753, 0.12, { flat: true, turn: 0.1 }); pic('form2', 0.21, 0.29, -0.13, 0.754, 0.14, { flat: true, turn: -0.06 }); pic('form', 0.21, 0.29, -0.12, 0.756, 0.16, { flat: true, turn: 0.05 }); rod([-0.3, 0.76, 0.05], [-0.22, 0.76, 0.17], 0.004, '#c98a1d', K.gloss, 6); cup(-0.85, 0.75, 0.1, '#2f5140');
    geo(new THREE.TorusGeometry(0.085, 0.009, 6, 18, Math.PI).rotateX(-1.35).translate(0.9, 0.765, 0.16), '#1a1c1d', K.gloss); for (const s of [-1, 1]) geo(new THREE.SphereGeometry(0.036, 10, 7).scale(1, 0.55, 1).translate(0.9 + s * 0.085, 0.775, 0.17), '#1a1c1d', K.cloth);
    cable([[0.06, 0.83, -0.3], [0.3, 1.13, -0.386], [1.11, 2.2, -0.392], [1.14, 2.96, -0.388]], 0.005, '#d6d8d4', 26); // antennas and dish
    cable([[0.16, 0.83, -0.3], [0.4, 1.12, -0.385], [1.08, 2.2, -0.39], [1.1, 2.96, -0.385]], 0.007, '#101112', 26);
  });
  at(-3.0, 0, -5.985, 0, () => { box(1.62, 1.22, 0.02, 0.05, 1.14, 0, '#7f6240', K.woodX, 0.006, 0.4); pic('map', 1.5, 1.1, 0.05, 1.75, 0.022); pic('funk', 0.62, 0.27, 0.05, 2.6, 0.012); });
  at(-2.95, 0, -4.92, Math.PI, () => chair('#5d6a70', false)); block(-3.17, -5.15, -2.73, -4.68); seats.radio = [-2.95, -4.95];
  at(-3.84, 0, -4.05, Math.PI / 2, () => { table(1.3, 0.68, 0.75, '#9a7447'); pmr(-0.17, 0.75, -0.16, 0.35); phoneAndTag(0.06, 0.75, 0.16, -0.18); cbSet(0.4, 0.75, -0.08, -0.12); cable([[0.41, 0.79, -0.16], [0.44, 0.8, -0.26], [0.52, 1.0, -0.335], [0.55, 2.0, -0.338], [0.55, 2.98, -0.336]], 0.0045, '#0e0f10', 26); pic('kid2', 0.2, 0.15, -0.15, 0.753, 0.17, { flat: true, turn: 0.3 }); cable([[0.36, 0.77, -0.1], [0.1, 0.757, -0.24], [-0.3, 0.757, -0.26], [-0.6, 0.757, -0.2]], 0.005, '#d06a1e', 20); });
  at(-4.19, 0, -4.05, Math.PI / 2, () => { pic('n4', 0.3, 0.39, -0.35, 1.62, 0.004, { turn: 0.02 }); pic('plan', 0.58, 0.18, 0.2, 1.72, 0.004); pic('form2', 0.21, 0.29, 0.14, 1.42, 0.005, { turn: -0.04 }); pic('n8', 0.24, 0.15, 0.48, 1.45, 0.005, { turn: 0.06 }); });
  // Orange extension lead from the generator
  cable([[-0.86, 0.012, 1.0], [-0.9, 0.03, -0.1], [-0.93, 0.014, -0.8], [-1.5, 0.012, -1.9], [-1.35, 0.012, -3.2], [-1.75, 0.012, -4.6], [-2.05, 0.012, -5.35], [-2.0, 0.3, -5.9]], 0.009, '#d2611a', 60);

  // ---- corridor -------------------------------------------------------------------
  at(0, 0, -8.19, 0, () => { // notice board
    box(2.7, 1.3, 0.025, 0, 1.0, 0.004, '#a5814f', K.cloth, 0.004, 0.25); for (const s of [-1, 1]) { box(0.05, 1.4, 0.04, s * 1.37, 0.95, 0.01, '#6a4a2e', K.woodZ); box(2.7, 0.05, 0.04, 0, s < 0 ? 0.95 : 2.3, 0.01, '#6a4a2e', K.woodX); }
    ([['n1', -1.08, 1.86, 0.03], ['n2', -0.68, 1.8, -0.05], ['n3', 0.02, 1.85, 0.02], ['n4', 0.45, 1.8, -0.03], ['n5', 0.95, 1.95, 0.04], ['n6', 1.05, 1.62, -0.06], ['n7', -1.0, 1.33, -0.03], ['n8', -0.5, 1.3, 0.05], ['plan', 0.25, 1.36, 0], ['kid1', 0.92, 1.24, 0.07]] as [PaperId, number, number, number][]).forEach(([id, x, y, t], i) => { const [, , w, h] = PAPERS[id]; pic(id, w * 0.00125, h * 0.00125, x, y, 0.022 + i * 0.0006, { turn: t }); ball(0.007, x, y + h * 0.00125 / 2 - 0.02, 0.03, ['#c23b2a', '#2f6fb0', '#e0b52c', '#3f8f56'][i % 4], K.gloss); });
  });
  const closed = (x: number, id: PaperId) => at(x, 0, -8.2, 0, () => { box(0.92, 2.04, 0.045, 0, 0.005, 0.02, '#7c8578', K.paint, 0.006, 0.25); for (const s of [-1, 1]) box(0.08, 2.12, 0.07, s * 0.5, 0, 0.02, '#5d5a52', K.paint, 0.006, 0.4); box(1.08, 0.08, 0.07, 0, 2.05, 0.02, '#5d5a52', K.paint, 0.006, 0.4); box(0.05, 0.17, 0.01, 0.37, 0.95, 0.045, '#9a9fa2', K.metal); rod([0.37, 1.05, 0.05], [0.37, 1.05, 0.09], 0.008, '#9a9fa2'); rod([0.375, 1.05, 0.09], [0.26, 1.05, 0.09], 0.009, '#9a9fa2'); pic(id, 0.3, id === 'technik' ? 0.15 : 0.1875, 0, 1.6, 0.046); box(0.8, 0.18, 0.004, 0, 0.03, 0.044, '#9a9fa2', K.metal, 0.001, 1); });
  closed(-7.6, 'wc'); closed(-3.6, 'lager'); closed(3.6, 'stiege'); closed(7.6, 'technik');
  for (const s of [-1, 1]) at(s * 10.98, 0, -7.2, -s * Math.PI / 2, () => { box(0.44, 0.24, 0.05, 0, 2.3, 0.01, '#2a6a43', K.gloss); pic('exit', 0.42, 0.21, 0, 2.42, 0.037, { light: 1.5 }); });
  at(1.95, 0, -8.05, 0, () => { cyl(0.075, 0.075, 0.42, 0, 0.75, 0, '#b0281c', K.gloss, 14); lathe([[0.075, 0], [0.05, 0.05], [0.02, 0.07], [0.02, 0.1], [0, 0.1]], 0, 1.17, 0, '#b0281c'); rod([0, 1.26, 0], [0.06, 1.27, 0.06], 0.01, '#15181a', K.gloss); cable([[0.02, 1.25, 0.02], [0.1, 1.15, 0.05], [0.08, 0.95, 0.06]], 0.008, '#15181a', 12); });
  at(-1.75, 0, -7.98, 0, () => { for (let i = 0; i < 4; i++) at(0, i * 0.09, 0, 0, () => chair('#5d6a70', false)); block(-0.24, -0.23, 0.24, 0.23); });
  at(5.6, 0, -7.92, 0, () => { carton(0.6, 0.4, 0.42, 0, 0, 0, 0); carton(0.5, 0.34, 0.4, 0.02, 0.4, 0, 0.1, '#b08f5c'); carton(0.6, 0.38, 0.4, 0.66, 0, 0.01, -0.05); block(-0.32, -0.24, 0.98, 0.24); });
  at(-5.6, 0, -7.98, 0, () => { bench(1.5); });

  // ---- warm room ------------------------------------------------------------------
  at(5.0, 0, -4.95, 0, () => bed('#7a3a30', K.plaid, 'open')); at(6.3, 0, -4.95, 0, () => bed('#4c6076', K.cloth, 'open')); at(7.6, 0, -4.95, 0, () => bed('#7d7a62', K.plaid, 'sleep')); at(10.55, 0, -4.2, 0, () => bed('#5e6f58', K.cloth, 'folded'));
  ball(0.105, 7.63, 0.515, -5.66, '#3a2a1c', K.cloth, 0, 0.95); // somebody asleep, turned to the wall
  at(5.65, 0, -4.35, 0.4, () => { for (const s of [-1, 1]) { box(0.09, 0.07, 0.26, s * 0.065, 0, 0, '#3b2a1e', K.cloth, 0.025, 1); box(0.085, 0.13, 0.1, s * 0.065, 0.06, -0.075, '#3b2a1e', K.cloth, 0.025, 1); } });
  at(6.95, 0, -5.6, 0.1, () => { geo(new THREE.CapsuleGeometry(0.15, 0.32, 4, 12).rotateZ(Math.PI / 2).scale(1, 0.95, 0.9).translate(0, 0.14, 0), '#41566e', K.cloth); geo(new THREE.TorusGeometry(0.11, 0.011, 5, 14, Math.PI).translate(0, 0.26, 0), '#1d2630', K.cloth); });
  at(6.1, 0, -0.8, Math.PI, () => bench(1.9)); at(9.4, 0, -0.8, Math.PI, () => bench(1.9)); seats.warm = [[8.95, -0.78], [9.8, -0.78], [6.3, -4.05], [5.8, -0.78]];
  at(9.2, 0, -2.1, 0.05, () => { table(0.95, 0.6, 0.48, '#a98352'); lantern(0, 0.48, 0); cup(-0.3, 0.48, 0.12); cup(0.26, 0.48, -0.16, '#b6452c'); pic('kid3', 0.26, 0.2, 0.25, 0.482, 0.12, { flat: true, turn: 0.2 }); for (let i = 0; i < 6; i++) rod([-0.2 + i * 0.035, 0.487, -0.2 + rnd() * 0.05], [-0.13 + i * 0.03, 0.487, -0.1 + rnd() * 0.05], 0.004, ['#c23b2a', '#2f6fb0', '#e0b52c', '#3f8f56', '#7a4a9a', '#d2761e'][i], K.gloss, 5); });
  cloth(1.5, 1.1, 7.3, 0.012, -2.15, '#8a4f3c', K.plaid, (x: number, z: number) => 0.004 + 0.004 * Math.sin(x * 7) * Math.sin(z * 5), 6, 6); // play rug
  { const cs = ['#c23b2a', '#2f6fb0', '#e0b52c', '#3f8f56', '#d2761e']; for (let i = 0; i < 9; i++) at(7.1 + rnd() * 0.5, i > 6 ? 0.075 : 0.018, -2.35 + rnd() * 0.45, rnd() * 3, () => box(0.055, 0.055, 0.055, 0, 0, 0, cs[i % 5], K.woodX, 0.006, 1)); }
  at(7.85, 0.02, -2.35, 0.6, () => { ball(0.085, 0, 0.09, 0, '#9a6b3c', K.cloth); ball(0.062, 0, 0.215, 0.01, '#a8784a', K.cloth); for (const s of [-1, 1]) { ball(0.024, s * 0.048, 0.268, 0, '#8a5c32', K.cloth); ball(0.032, s * 0.075, 0.11, 0.05, '#8a5c32', K.cloth); ball(0.036, s * 0.05, 0.03, 0.09, '#8a5c32', K.cloth); } });
  at(10.35, 0, -1.65, 0, () => { // blanket cave between two chairs
    at(-0.42, 0, 0, Math.PI / 2, () => chair('#7d4a2c', false)); at(0.42, 0, 0, -Math.PI / 2, () => chair('#7d4a2c', false)); block(-0.62, -0.45, 0.62, 0.45);
    cloth(1.7, 1.2, 0, 0.955, 0, '#7a3a30', K.plaid, (x: number, z: number) => { const a = Math.abs(x); return a < 0.5 ? -0.07 * (1 - (a / 0.5) ** 2) - 0.02 * z * z : -0.86 * (a - 0.5) / 0.5; }, 24, 12, (x: number, z: number) => { const a = Math.abs(x), s = Math.sign(x); return a < 0.5 ? x * 1.4 : s * (0.70 + 0.09 * Math.sin((a - 0.5) * 3) + (a - 0.5) * 0.10 * Math.sin(z * 9 + s)); });
  });
  at(4.41, 0, -4.0, Math.PI / 2, () => { pic('still', 0.6, 0.26, 0, 1.75, 0.004); pic('kid1', 0.3, 0.225, 0.62, 1.55, 0.004, { turn: 0.04 }); pic('kid2', 0.3, 0.225, -0.6, 1.62, 0.004, { turn: -0.05 }); });
  at(4.18, 0, -2.2, -Math.PI / 2, () => pic('warm', 0.96, 0.26, 0, 2.62, 0.004)); at(10.99, 0, -1.9, -Math.PI / 2, () => { pic('kid3', 0.3, 0.225, 0.2, 1.5, 0.004, { turn: 0.05 }); pic('kid1', 0.3, 0.225, 0.62, 1.42, 0.004, { turn: -0.04 }); });
  at(10.6, 0, -5.75, 0, () => { folded(0, 0, 0, 7, ['#6b7a88', '#8a4b3d', '#97907a', '#5c6b58']); block(-0.3, -0.22, 0.3, 0.22); });
  at(4.65, 0, -0.75, 0.2, () => { lathe([[0.1, 0], [0.14, 0.01], [0.17, 0.27], [0.18, 0.28], [0.15, 0.25], [0, 0.25]], 0, 0, 0, '#8a4a30', K.paint, 14); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = 0.45 + rnd() * 0.35; geo(new THREE.SphereGeometry(1, 6, 5).scale(0.05, l / 2, 0.012).rotateX(0.35 + rnd() * 0.35).translate(0, 0.25 + l * 0.44, l * 0.18).rotateY(a), '#3f5d38', K.gloss); } block(-0.16, -0.16, 0.16, 0.16); });

  at(10.99, 0, -5.35, -Math.PI / 2, () => { box(1.0, 0.1, 0.022, 0, 1.68, 0.012, '#8d6a42', K.woodX); ([['#6a3a3a', -0.32], ['#39465a', 0.02, 0.7], ['#7a6a4c', 0.34, 0.95]] as [string, number, number?][]).forEach(([c, x, l]) => coat(x, 1.68, c, l)); });
  { // washing line with wet mittens, socks and a scarf along the wall
    const z0 = -5.95, q = (t: number) => [4.5 + 0.03, 1.98 - 0.1 * 4 * t * (1 - t), z0 + 2.7 * t]; cable([q(0), q(0.25), q(0.5), q(0.75), q(1)], 0.004, '#c9c2ae', 12); const cs = ['#a3402f', '#a3402f', '#3f5f86', '#3f5f86', '#6f7f5a', '#c49a3c', '#6f7f5a'];
    const sock = [[-0.035, 0], [0.035, 0], [0.036, -0.15], [0.05, -0.19], [0.11, -0.215], [0.12, -0.25], [0.09, -0.27], [0, -0.27], [-0.034, -0.235]], mitten = [[-0.04, 0], [0.04, 0], [0.045, -0.06], [0.085, -0.05], [0.095, -0.08], [0.05, -0.125], [0.045, -0.18], [0.02, -0.205], [-0.03, -0.2], [-0.05, -0.16]], scarf = [[-0.075, 0], [0.075, 0], [0.08, -0.3], [0.07, -0.62], [-0.08, -0.6], [-0.07, -0.3]];
    cs.forEach((c, i) => { const p = q(0.08 + i * 0.135), g = new THREE.ExtrudeGeometry(new THREE.Shape((i === 5 ? scarf : i < 2 ? mitten : sock).map(([a, b]) => new THREE.Vector2(a, b))), { depth: 0.012, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 1 }); g.deleteAttribute('uv'); geo(g.rotateY(Math.PI / 2 + (rnd() - 0.5) * 0.5).translate(p[0] - 0.006, p[1] - 0.012, p[2]), c, i === 5 ? K.plaid : K.cloth); box(0.012, 0.045, 0.012, p[0], p[1] - 0.012, p[2], '#c9a56a', 0, 0.001, 1); });
  }
  // ---- canteen --------------------------------------------------------------------
  at(-6.6, 0, -4.55, 0, () => {
    table(2.7, 0.75, 0.88, '#a98352'); cloth(2.74, 0.79, 0, 0.885, 0, '#b9b3a2', K.cloth, (x: number, z: number) => (Math.abs(z) > 0.93 ? -0.02 : 0), 22, 8); box(2.72, 0.42, 0.012, 0, 0.47, 0.392, '#b9b3a2', K.cloth, 0.004, 0.2); pic('tee', 1.05, 0.31, 0, 0.67, 0.4);
    const pot = (x: number, z: number, r: number, h: number, c: string) => { lathe([[r * 0.96, 0], [r, 0.015], [r, h], [r + 0.012, h + 0.006], [r - 0.006, h + 0.004], [r - 0.012, h * 0.75], [0, h * 0.74]], x, 0.89, z, c, K.metal, 22); for (const s of [-1, 1]) geo(new THREE.TorusGeometry(0.035, 0.007, 5, 10, Math.PI).rotateX(Math.PI / 2).rotateY(s * Math.PI / 2).translate(x + s * r, 0.89 + h * 0.8, z), '#2a2c2d', K.gloss); };
    pot(-0.95, -0.05, 0.19, 0.27, '#8f979b'); geo(new THREE.CircleGeometry(0.176, 20).rotateX(-Math.PI / 2).translate(-0.95, 0.89 + 0.202, -0.05), '#8a4a18', K.gloss); rod([-0.9, 1.05, -0.02], [-0.72, 1.32, 0.03], 0.008, '#9fa6aa'); pot(-0.5, -0.1, 0.15, 0.2, '#7a3a2a');
    lathe([[0.13, 0], [0.14, 0.02], [0.14, 0.38], [0.12, 0.42], [0.03, 0.44], [0.03, 0.47], [0, 0.47]], 0, 0.89, -0.1, '#a7adb0', K.metal, 20); box(0.03, 0.03, 0.08, 0, 0.94, 0.07, '#1b1d1e', K.gloss); // tea urn
    for (let i = 0; i < 12; i++) cup(0.32 + (i % 4) * 0.095, 0.89, -0.17 + (i / 4 | 0) * 0.1, ['#d8d4c8', '#b6452c', '#4f6f86', '#d8d4c8'][(i * 7) % 4], i % 3 === 0); for (let i = 0; i < 6; i++) lathe([[0.03, 0], [0.075, 0.04], [0.08, 0.055], [0.074, 0.05], [0, 0.01]], 0.86, 0.89 + i * 0.018, -0.12, '#d8d4c8');
    at(1.12, 0.89, 0.02, 0.2, () => { lathe([[0.12, 0], [0.18, 0.07], [0.19, 0.075], [0.17, 0.06], [0.11, 0.01], [0, 0.01]], 0, 0, 0, '#a07a4c', K.cloth); for (let i = 0; i < 6; i++) geo(new THREE.SphereGeometry(0.055, 9, 7).scale(1.2, 0.75, 0.9).rotateY(i).translate(Math.cos(i * 1.05) * 0.085, 0.06 + (i % 2) * 0.03, Math.sin(i * 1.05) * 0.085), '#b9803e', K.cloth); });
  });
  seats.server = [-6.55, -5.2];
  at(-6.6, 0, -5.82, 0, () => { box(2.6, 0.85, 0.32, 0, 0, 0, '#93a097', K.paint, 0.01, 0.3); box(2.64, 0.03, 0.34, 0, 0.85, 0, '#8d6a42', K.woodX); for (let i = 0; i < 4; i++) { box(0.61, 0.76, 0.015, -0.975 + i * 0.65, 0.05, 0.165, '#a4b0a6', K.paint, 0.005, 0.4); rod([-0.75 + i * 0.65, 0.68, 0.185], [-0.75 + i * 0.65, 0.56, 0.185], 0.006, '#8b8f92'); } block(-1.32, -0.18, 1.32, 0.19); for (let i = 0; i < 11; i++) cyl(0.045, 0.045, 0.12, -1.1 + i * 0.1, 0.88, (i % 2) * 0.07 - 0.04, ['#a34a2c', '#4f7a55', '#b8b0a0', '#c08a2c'][i % 4], K.metal, 12); for (let i = 0; i < 6; i++) cyl(0.04, 0.044, 0.3, 0.2 + i * 0.1, 0.88, -0.02, '#9fc2cf', K.gloss, 10); carton(0.4, 0.26, 0.28, 1.05, 0.88, 0, 0.06); });
  at(-6.6, 0, -5.99, 0, () => { // pans on a rail, menu
    rod([-1.2, 1.95, 0.05], [0.5, 1.95, 0.05], 0.009, '#9fa6aa'); for (let i = 0; i < 5; i++) { const x = -1.05 + i * 0.34, r = 0.15 - i * 0.014; geo(new THREE.CylinderGeometry(r, r * 0.86, 0.045, 18).rotateX(Math.PI / 2).translate(x, 1.62, 0.045), i % 2 ? '#3a3d3f' : '#a06a3a', K.metal); rod([x, 1.62 + r, 0.045], [x, 1.94, 0.045], 0.008, '#2a2c2d', K.gloss); } pic('n3', 0.42, 0.54, 1.05, 1.75, 0.004, { turn: -0.02 }); pic('kid2', 0.26, 0.195, 1.5, 1.6, 0.004, { turn: 0.05 });
  });
  for (const [x, w] of [[-6.4, 1.6], [-9.3, 1.6]]) { at(x, 0, -1.55, 0, () => { table(w, 0.72, 0.74, '#a07a4c'); cup(-0.4, 0.74, 0.12); cup(0.35, 0.74, -0.15, '#4f6f86'); lathe([[0.03, 0], [0.075, 0.04], [0.08, 0.055], [0.074, 0.05], [0, 0.03]], -0.12, 0.74, -0.12, '#d8d4c8'); lantern(0.08, 0.74, 0.02); }); at(x, 0, -0.88, 0, () => bench(w)); at(x, 0, -2.2, 0, () => bench(w)); }
  seats.canteen = [[-6.75, -0.86], [-6.1, -2.22], [-9.0, -0.86]];
  at(-10.62, 0, -3.75, Math.PI / 2, () => { // phone charging
    table(2.1, 0.68, 0.75, '#8d9296'); for (const y of [0.0]) { box(0.7, 0.045, 0.06, -0.45, 0.75, -0.22 + y, '#d8d6cf', K.gloss, 0.01, 1); box(0.7, 0.045, 0.06, 0.45, 0.75, -0.22, '#d8d6cf', K.gloss, 0.01, 1); }
    for (let i = 0; i < 11; i++) { const x = -0.92 + i * 0.18, z = 0.06 + (i % 3) * 0.05, t = (rnd() - 0.5) * 0.5, on = i % 4 === 1; at(x, 0.75, z, t, () => { box(0.074, 0.009, 0.15, 0, 0, 0, ['#17191b', '#2d3a4a', '#c9c4bb', '#5a2a2a'][i % 4], K.gloss, 0.003, 1); pic('phone', 0.066, 0.138, 0, 0.0096, 0, { flat: true, light: on ? 1.1 : 0.04 }); }); const px = -0.75 + (i % 6) * 0.12 + (i > 5 ? 0.9 : 0); box(0.03, 0.05, 0.035, px, 0.79, -0.22, i % 2 ? '#eeeae0' : '#1a1c1e', K.gloss, 0.005, 1); cable([[px, 0.83, -0.22], [px + 0.02, 0.86, -0.14], [(px + x) / 2, 0.757, -0.06], [x, 0.757, z - 0.08]], 0.0025, i % 2 ? '#e8e4da' : '#1a1c1e', 14); }
    cable([[-0.8, 0.78, -0.24], [-1.1, 0.6, -0.3], [-1.08, 0.02, -0.28], [-1.6, 0.012, -0.2], [-1.9, 0.012, -0.28]], 0.009, '#d2611a', 24); pic('laden', 0.95, 0.28, 0, 1.55, -0.336);
  });
  at(-10.55, 0, -5.55, 0, () => { carton(0.62, 0.4, 0.45, 0, 0, 0, 0.03); carton(0.55, 0.36, 0.42, 0.02, 0.4, 0, -0.06, '#b08f5c'); carton(0.45, 0.3, 0.36, -0.03, 0.76, 0, 0.12); block(-0.34, -0.26, 0.34, 0.26); });
  at(-4.18, 0, -2.2, Math.PI / 2, () => pic('tee', 0.86, 0.255, 0, 2.62, 0.004)); at(-4.41, 0, -4.4, -Math.PI / 2, () => pic('clock', 0.34, 0.34, 0, 2.15, 0.012)); at(4.19, 0, -1.0, -Math.PI / 2, () => pic('clock', 0.34, 0.34, 0, 2.2, 0.012));

  for (const [k, n] of [['p', nv * 3], ['n', nv * 3], ['c', nv * 4], ['l', nv], ['i', ni]] as [string, number][]) lists[k] = lists[k].slice(0, n);
  return { solid, paper, solids, seats };
}
