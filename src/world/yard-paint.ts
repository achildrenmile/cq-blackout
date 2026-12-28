import type { Point } from '../core/events.ts';
import { createRng } from '../core/rng.ts';
import { climate } from '../core/climate.ts';
import { canvas } from './canvas.ts';
import { fireAt } from './places.ts';
export const SIZE = 58; // metres that the picture covers
/** Footprints, wheel tracks, shovelled path and soft contact shadows around the entrance. Runs once at load, in the worker of crew.ts. at, yaw: place and direction of the Leuchtturm; path: the last corners of the street to it. -> { px, N } */
type Ink = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export function paintYard({ low, at: [mx, mz], yaw, path }: { low: boolean; at: number[]; yaw: number; path: Point[] }) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), W = (x: number, z: number) => ({ x: mx + x * cy + z * sy, z: mz - x * sy + z * cy }), N = low ? 1024 : 2048, c0 = W(0, 15), x0 = c0.x - SIZE / 2, z0 = c0.z - SIZE / 2, r = createRng(41), K = N / SIZE;
  const layer = (bg: string) => { const g = canvas(N, N).getContext('2d', { willReadFrequently: true }) as Ink; g.fillStyle = bg; g.fillRect(0, 0, N, N); g.setTransform(K, 0, 0, K, -x0 * K, -z0 * K); g.lineCap = 'round'; g.lineJoin = 'round'; return g; };
  const H = layer('#808080'), D = layer('#000'), B = layer('#000'), grey = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;
  const line = (g: Ink, pts: Point[], w: number, v: number, a: number) => { g.strokeStyle = grey(v, a); g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z))); g.stroke(); };
  const blob = (g: Ink, p: Point, rad: number, v: number, a: number) => { const f = g.createRadialGradient(p.x, p.z, 0, p.x, p.z, rad); f.addColorStop(0, grey(v, a)); f.addColorStop(.5, grey(v, a * .6)); f.addColorStop(1, grey(v, 0)); g.fillStyle = f; g.fillRect(p.x - rad, p.z - rad, rad * 2, rad * 2); };
  const wobble = (pts: Point[], k: number) => pts.map((p) => ({ x: p.x + (r() - .5) * k, z: p.z + (r() - .5) * k }));
  const between = (a: Point, b: Point, step: number) => { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(l / step)); return Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n })); };
  // Shovelled way from the door to the street and along the front, snow thrown to both sides
  const ways = [[W(0, .4), W(.1, 13), W(1.2, 24)], [W(-7.5, 5.2), W(0, 4.2), W(8, 6.8)]];
  for (const w of ways) { const pts = wobble(w.slice(1).flatMap((p, i) => between(w[i], p, .7)), .22); for (const p of pts) { blob(H, { x: p.x + (r() - .5) * 3.6, z: p.z + (r() - .5) * 3.6 }, .5 + r() * .6, 205, .5); } for (const k of [1.35, 1.15, 1, .8, .55]) { line(H, wobble(pts, .3), 2.3 * k, 114, .35); line(D, wobble(pts, .5), 2.4 * k, 125, .22); line(B, wobble(pts, .5), 1.9 * k, 128, .26); } for (const p of pts) blob(B, { x: p.x + (r() - .5) * 1.2, z: p.z + (r() - .5) * 1.2 }, .35 + r() * .5, r() < .6 ? 210 : 0, .55); }
  // Wheel tracks from the street to the stopping places
  for (const [sx, sz] of [[3, 21], [-6, 21]]) { const end = W(sx, sz), pts = [...path, end, W(sx + 2, sz - .4)], fine = pts.slice(1).flatMap((p, i) => between(pts[i], p, .12));
    for (const side of [-.8, .8]) { const o = fine.map((p, i) => { const q = fine[Math.min(i + 1, fine.length - 1)], s = fine[Math.max(0, i - 1)], dx = q.x - s.x, dz = q.z - s.z, l = Math.hypot(dx, dz) || 1; return { x: p.x - dz / l * side, z: p.z + dx / l * side, nx: -dz / l, nz: dx / l }; });
      line(H, o, .42, 160, .5); line(H, o, .24, 62, .85); line(D, o, .34, 110, .6);
      for (const p of o) { H.strokeStyle = grey(120, .45); H.lineWidth = .03; H.beginPath(); H.moveTo(p.x - p.nx * .1, p.z - p.nz * .1); H.lineTo(p.x + p.nx * .1, p.z + p.nz * .1); H.stroke(); } } }
  // Footprints
  const print = (x: number, z: number, a: number, left: boolean) => { const c = Math.cos(a), s = Math.sin(a), o = left ? .085 : -.085, px = x - s * o, pz = z + c * o, t = a + (left ? .13 : -.13), k = .5 + r() * .45; for (const [d, rx, ry, v, al] of [[0, .16, .085, 168, .4], [.05, .078, .04, 40, k], [-.072, .04, .034, 40, k]]) { H.fillStyle = grey(v, al); H.beginPath(); H.ellipse(px + c * d, pz + s * d, rx, ry, t, 0, 7); H.fill(); } };
  const trail = (a: Point, b: Point) => { const l = Math.hypot(b.x - a.x, b.z - a.z), t = Math.atan2(b.z - a.z, b.x - a.x), bend = (r() - .5) * 1.6; let side = r() < .5; for (let d = 0; d < l; d += .66 + r() * .1) { const k = Math.sin(d / l * Math.PI) * bend; print(a.x + Math.cos(t) * d - Math.sin(t) * k, a.z + Math.sin(t) * d + Math.cos(t) * k, t + (r() - .5) * .2, (side = !side)); } };
  const spots = [[0, 2.4], [1.6, 6.2], [-9, 8.6], [-10, 11.5], [fireAt(climate.season)[0], fireAt(climate.season)[1] + 1.4], [9.5, 7], [-4.5, 14.4], [3, 18], [-6, 19], [8, 15.5], [-14, 9.4], [14, 12], [-18, 18], [12, 26], [-2, 27]].map(([x, z]) => W(x + (r() - .5), z + (r() - .5)));
  for (const s of spots.slice(0, 11)) { blob(D, s, 2.2, 90, .5); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = r() ** .7 * 1.8; print(s.x + Math.cos(a) * d, s.z + Math.sin(a) * d, r() * 6.28, r() < .5); } }
  for (let i = 0; i < 74; i++) { const a = spots[r() * spots.length | 0], b = spots[r() * spots.length | 0]; if (a !== b) trail({ x: a.x + (r() - .5) * 2, z: a.z + (r() - .5) * 2 }, { x: b.x + (r() - .5) * 2, z: b.z + (r() - .5) * 2 }); }
  // Fire barrel melts the snow; soft occlusion under everything that stands here
  const at = fireAt(climate.season), barrel = W(...at); if (climate.season !== 'summer') blob(B, barrel, 1.5, 255, 1); if (climate.season !== 'summer') blob(D, barrel, 2.1, 255, .8);
  const dark = [[...at, .8, .8], [9.5, 5, 1.9, .75], [9.0, 5, 1.6, .6], [-10.4, 6.9, 1.2, .5], [-9, 6.9, 1.4, .5], [-7.6, 6.9, 1.2, .5], [-10.4, 5.3, 1.1, .7], [-8, 5.3, 1.0, .6], [11.1, 5, .6, .5]];
  for (let i = 0; i < 4; i++) for (const s of [-.9, .9]) dark.push([-4.5 + i * 2.4 + (i > 1 ? 2.2 : 0) + s, 13, .42, .7]);
  // Height, dirt and bare ground go into red, green and blue of one picture, so only that one is read back: reading is what takes time
  for (const [g, hue] of [[H, '#f00'], [D, '#0f0'], [B, '#00f']] as [Ink, string][]) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = hue; g.fillRect(0, 0, N, N); }
  H.globalCompositeOperation = 'lighter'; H.drawImage(D.canvas, 0, 0); H.drawImage(B.canvas, 0, 0); const px = new Uint8Array(H.getImageData(0, 0, N, N).data.buffer);
  { // occlusion goes into alpha, read only as far as its blobs reach
    let a = N, b = N, c = 0, d = 0; for (const [x, z, rad] of dark) { const p = W(x, z), u = (p.x - x0) * K, v = (p.z - z0) * K, w = rad * K + 2; a = Math.min(a, u - w); b = Math.min(b, v - w); c = Math.max(c, u + w); d = Math.max(d, v + w); } a = Math.max(0, Math.floor(a)); b = Math.max(0, Math.floor(b)); const w = Math.min(N, Math.ceil(c)) - a, h = Math.min(N, Math.ceil(d)) - b;
    const O = layer('#fff'); for (const [x, z, rad, k] of dark) blob(O, W(x, z), rad, 0, k); const o = O.getImageData(a, b, w, h).data; for (let j = 0, i = 0; j < h; j++) for (let k = ((j + b) * N + a) * 4 + 3, e = k + w * 4; k < e; k += 4, i += 4) px[k] = o[i];
  }
  return { px, N };
}
