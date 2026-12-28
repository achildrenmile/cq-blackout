import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { climate } from '../core/climate.ts';
import { buildInterior, WINDOWS, SILL, HEAD, DOOR, FLOOR, OUT } from './interior-geo.ts';
// Rooms and front of the Leuchtturm as arrays, ready for the graphics card. They do not depend on the city, so the worker of crew.ts makes them while its files are still on the way.
export const LIGHT_MAX = 4; // see tools/bake-interior.mjs
export const lightCode = (g: number) => Math.round(Math.sqrt(Math.min(g, LIGHT_MAX) / LIGHT_MAX) * 255);
/** solid: walls and furniture in three lists of triangles, west, middle, east; own: light code of what shines itself, 0 for the rest, first solid, then paper. */
export function packRooms() {
  const { solid, paper, solids, seats } = buildInterior(), nS = solid.p.length / 3, nP = paper.p.length / 3, own = new Uint8Array(nS + nP);
  for (let i = 0; i < nS + nP; i++) { const g = i < nS ? solid.l[i] : paper.l[i - nS]; if (g > 0) own[i] = lightCode(g); }
  const col = new Float32Array(nS * 3), kind = new Float32Array(nS); for (let i = 0; i < nS; i++) { for (let k = 0; k < 3; k++) col[i * 3 + k] = solid.c[i * 4 + k]; kind[i] = solid.c[i * 4 + 3]; }
  const part = [0, 1, 2].map(() => new Uint32Array(solid.i.length)), size = [0, 0, 0];
  for (let i = 0; i < solid.i.length; i += 3) { const a = solid.i[i], b = solid.i[i + 1], c = solid.i[i + 2], x = (solid.p[a * 3] + solid.p[b * 3] + solid.p[c * 3]) / 3; const k = x < -4.35 ? 0 : x > 4.35 ? 2 : 1, q = part[k]; q[size[k]++] = a; q[size[k]++] = b; q[size[k]++] = c; }
  return { nS, nP, own, solids, seats, solid: { position: solid.p, normal: solid.n, color: col, kind, parts: part.map((ix, k) => ix.slice(0, size[k])) }, paper: { position: new Float32Array(paper.p), normal: new Float32Array(paper.n), uv: new Float32Array(paper.u), index: new Uint16Array(paper.i) }, front: buildFront() };
}
/** Ground floor front in stone courses with real openings. Uses the lights outside. y as in site.ts. */
function buildFront(snow = climate.snow ? '#c9d1dc' : '#8d8576') {
  const stone: THREE.BufferGeometry[] = [], trim: THREE.BufferGeometry[] = [], paint = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
  const box = (list: THREE.BufferGeometry[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: string) => list.push(paint(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), c));
  // Block with chamfered front edges: the joints catch light and shadow.
  const block = (x0: number, x1: number, y0: number, y1: number, c: string) => { const r = 0.022, s = new THREE.Shape([[x0 + r, y0 + r], [x1 - r, y0 + r], [x1 - r, y1 - r], [x0 + r, y1 - r]].map(([a, b]) => new THREE.Vector2(a, b))); stone.push(paint(new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, -0.17), c)); };
  const F = FLOOR, ys = [-0.3, 0.32, 0.71, SILL + F, 1.51, 1.93, 2.34, HEAD + F, 3.1], holes = [...WINDOWS.map(([x, w]) => [x - w, x + w, SILL + F, HEAD + F]), [-1, 1, -0.4, DOOR.top + F]], tone = ['#a79c88', '#9f9480', '#aca18d', '#a29884'];
  for (let j = 0; j < ys.length - 1; j++) {
    const y0 = ys[j], y1 = ys[j + 1], my = (y0 + y1) / 2; let runs = [[-OUT.x, OUT.x]];
    for (const [a, b, c, d] of holes) if (my > c && my < d) runs = runs.flatMap(([p, q]) => (b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([m, n]) => n - m > 0.02)));
    for (const [p, q] of runs) { const n = Math.max(1, Math.round((q - p) / 1.15)), sh = n > 1 && j % 2 ? 0.5 : 0, e = [p]; for (let i = 1; i < n + (sh ? 1 : 0); i++) e.push(p + (q - p) * (i - sh) / n); e.push(q); for (let i = 0; i < e.length - 1; i++) block(e[i], e[i + 1], y0, y1, tone[(i * 7 + j * 3) % 4]); }
  }
  // The transom bar height leaves a strip above the door top (2.75 to 2.8) that belongs to the course above.
  box(trim, -OUT.x - 0.05, OUT.x + 0.05, 3.06, 3.2, -0.05, 0.14, '#b7ad99'); box(trim, -OUT.x - 0.05, OUT.x + 0.05, 3.2, 3.24, -0.02, 0.13, snow);
  for (const [x, w] of WINDOWS) {
    const y0 = SILL + F, y1 = HEAD + F, c = '#cfc9bb'; for (const s of [-1, 1]) box(trim, x + s * (w - 0.035) - 0.035, x + s * (w - 0.035) + 0.035, y0, y1, -0.18, -0.13, c); for (const y of [y0, y1 - 0.07]) box(trim, x - w, x + w, y, y + 0.07, -0.18, -0.13, c); box(trim, x - 0.028, x + 0.028, y0, y1, -0.18, -0.13, c);
    box(trim, x - w - 0.06, x + w + 0.06, y0 - 0.05, y0, -0.12, 0.12, '#8d8576'); box(trim, x - w - 0.05, x + w + 0.05, y0, y0 + 0.035, -0.1, 0.11, snow);
  }
  // Threshold, door frame, both leaves held open
  box(trim, -1.55, 1.55, 0, F - 0.012, -0.36, 1.95, '#7d7a74'); for (const s of [-1, 1]) box(trim, s * 0.985 - 0.035, s * 0.985 + 0.035, F, DOOR.top + F, -0.2, 0.0, '#46301f'); box(trim, -1, 1, DOOR.h + F, DOOR.h + F + 0.07, -0.2, 0.0, '#46301f'); box(trim, -1, 1, DOOR.top + F - 0.05, DOOR.top + F, -0.2, 0.0, '#46301f');
  for (const s of [-1, 1]) {
    const l: THREE.BufferGeometry[] = [], w = '#4f3524'; box(l, 0, 0.13, 0, 2.08, -0.025, 0.025, w); box(l, 0.83, 0.96, 0, 2.08, -0.025, 0.025, w); box(l, 0.13, 0.83, 0, 0.2, -0.025, 0.025, w); box(l, 0.13, 0.83, 1.95, 2.08, -0.025, 0.025, w); box(l, 0.13, 0.83, 0.85, 0.97, -0.025, 0.025, w); box(l, 0.13, 0.83, 0.2, 0.85, -0.012, 0.012, '#41291a'); box(l, 0.17, 0.79, 0.25, 0.8, -0.018, 0.018, '#4a3020'); box(l, 0.46, 0.5, 0.97, 1.95, -0.012, 0.012, w);
    for (const q of [-1, 1]) box(l, 0.86, 0.885, 0.88, 1.18, q * 0.055 - 0.01, q * 0.055 + 0.01, '#a9adaf'); box(l, 0.13, 0.83, 0.97, 1.95, -0.003, 0.003, '#15191d');
    const m = mergeGeometries(l); m.rotateY(-Math.PI / 2 + s * 0.12); m.translate(s * 1.03, F + 0.01, 0.05); trim.push(m);
  }
  const plain = (g: THREE.BufferGeometry): Record<string, Float32Array<ArrayBuffer>> => Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, a.array as Float32Array<ArrayBuffer>])), g1 = mergeGeometries(stone), g2 = mergeGeometries(trim); g2.computeVertexNormals(); return { stone: plain(g1), trim: plain(g2) };
}
