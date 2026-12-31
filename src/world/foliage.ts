import * as THREE from 'three';
import type { Sheet } from './canvas.ts';
import { climate } from '../core/climate.ts';
import { createRng } from '../core/rng.ts';
import { lookTexture } from './look-materials.ts';
import { COLS } from './tree-cards.ts';
import { PX, TWIGS, plans, type Limb, type TreePlan } from './trees.ts';
// The pictures of all foliage, painted at the start in a worker, so the page stays awake. The script is one file, so the worker is made from the text of the
// functions below: they may only use what they are given, no name from outside. Without a worker the same functions run here.

type Ink = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** One mipmap. raw: before the solid pixels were counted out. */
type Level = { data: Uint8Array<ArrayBuffer>; width: number; height: number; raw?: Uint8Array<ArrayBuffer> };
/** What the functions below are given instead of names from outside. */
type Tools = { canvas: (w: number, h: number) => Sheet; createRng: typeof createRng; levelsOf: typeof levelsOf };
type Job = { low: boolean; snowy: boolean; TWIGS: number[][]; COLS: number; PX: number; plans: TreePlan[] };
/** Mipmaps of a canvas: every level keeps as many solid pixels as the first, so trees do not fill up or thin out in the distance. */
function levelsOf(g: Ink, parts: number, cut: number, blank: number[]) {
  const S = g.canvas.width, T = g.canvas.height, first = g.getImageData(0, 0, S, T).data, base = new Uint8Array(first.buffer, first.byteOffset, first.length), share: number[] = [], hist = new Uint32Array(256 * parts), levels: Level[] = [{ data: base, width: S, height: T }];
  // Whole pixels as one number (alpha is the top byte): a million pixels are read here, on phones too
  const words = (d: Uint8Array) => new Uint32Array(d.buffer, d.byteOffset, d.length >> 2), clear = (blank[2] << 16 | blank[1] << 8 | blank[0]) >>> 0; { const v = words(base); for (let i = 0; i < v.length; i++) if (v[i] < 0x8000000) v[i] = clear; } // colour under the clear pixels, or the edges turn black
  const edge = (k: number, w: number) => k * w / parts | 0, count = (d: Uint8Array, w: number, h: number) => { const v = words(d); hist.fill(0); for (let y = 0; y < h; y++) for (let k = 0; k < parts; k++) for (let i = y * w + edge(k, w), e = y * w + edge(k + 1, w), at = k << 8; i < e; i++) hist[at + (v[i] >>> 24)]++; };
  count(base, S, T); for (let k = 0; k < parts; k++) { let s = 0; for (let a = Math.ceil(cut * 255); a < 256; a++) s += hist[k * 256 + a]; share.push(s / ((edge(k + 1, S) - edge(k, S)) * T)); }
  for (let a = levels[0]; a.width > 1 || a.height > 1;) { const w = Math.max(1, a.width >> 1), h = Math.max(1, a.height >> 1), d = new Uint8Array(w * h * 4), s = a.raw ?? a.data, vs = words(s), vd = words(d), fx = a.width > 1 ? 1 : 0, fy = a.height > 1 ? a.width : 0;
    for (let y = 0, q = 0; y < h; y++) for (let x = 0; x < w; x++, q++) { const p = (fy ? y * 2 : 0) * a.width + (fx ? x * 2 : 0), first = vs[p]; if (first === clear && vs[p + fx] === clear && vs[p + fy] === clear && vs[p + fx + fy] === clear) { vd[q] = clear; continue; } // half of the picture is empty
      const o = q * 4, i = p * 4, j = i + fx * 4, m = i + fy * 4, n = m + fx * 4, vi = s[i + 3] + .5, vj = s[j + 3] + .5, vm = s[m + 3] + .5, vn = s[n + 3] + .5, al = vi + vj + vm + vn; d[o] = (s[i] * vi + s[j] * vj + s[m] * vm + s[n] * vn) / al; d[o + 1] = (s[i + 1] * vi + s[j + 1] * vj + s[m + 1] * vm + s[n + 1] * vn) / al; d[o + 2] = (s[i + 2] * vi + s[j + 2] * vj + s[m + 2] * vm + s[n + 2] * vn) / al; d[o + 3] = al / 4; }
    const out = d.slice(); if (w >= parts) { count(d, w, h); for (let k = 0; k < parts; k++) { const x0 = edge(k, w), x1 = edge(k + 1, w), n = (x1 - x0) * h, at = k * 256; let s2 = 0, q = 255; while (q > 1 && s2 + hist[at + q] < share[k] * n) s2 += hist[at + q--]; const f = Math.min(4, cut * 255 / q); for (let y = 0; y < h; y++) for (let o = (y * w + x0) * 4 + 3, e = (y * w + x1) * 4; o < e; o += 4) out[o] = Math.min(255, d[o] * f); } }
    levels.push(a = { data: out, raw: d, width: w, height: h }); }
  return levels.map(({ data, width, height }) => ({ data, width, height }));
}
// Drawn once from photographed fir twigs: left half a whole branch seen from above, right half a whole tree for the distance.
function paintSpruce({ canvas, createRng, levelsOf }: Tools, { img, low, snowy, TWIGS }: Job & { img: CanvasImageSource }) {
  const S = low ? 512 : 1024, c = canvas(S, S), g = c.getContext('2d', { willReadFrequently: true }) as Ink; g.scale(S / 1024, S / 1024); const r = createRng(11);
  const small = [768, 384, 192, 96].map((n) => canvas(n, n)); small.forEach((k, i) => k.getContext('2d', { willReadFrequently: true })!.drawImage(i ? small[i - 1] : img, 0, 0, k.width, k.width)); // twigs are drawn from the size that fits: smooth needles, and less to read
  const white = TWIGS.map((t) => { const k = canvas(t[2], t[3]), w = k.getContext('2d', { willReadFrequently: true })!; w.drawImage(img, t[0], t[1], t[2], t[3], 0, 0, t[2], t[3]); w.globalCompositeOperation = 'source-atop'; w.fillStyle = '#d5dce6'; w.fillRect(0, 0, t[2], t[3]); return g.createPattern(k, 'no-repeat'); });
  // One twig from (x, y) in direction a, l pixels long, with snow lying along its middle
  const twig = (x: number, y: number, a: number, l: number, shade: number, snow: number) => { if (!snowy) snow = 0; const n = r() * 4 | 0, t = TWIGS[n], k = l / t[3]; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.scale(k * (r() < .5 ? -1 : 1), k); { const m = Math.min(3, Math.max(0, Math.floor(-Math.log2(k * S / 1024)))), z = 2 ** -m; g.drawImage(small[m], t[0] * z, t[1] * z, t[2] * z, t[3] * z, -t[4], -t[5], t[2], t[3]); }
    if (shade > 0) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(6,9,8,${shade})`; g.fillRect(-t[4], -t[5], t[2], t[3]); g.globalCompositeOperation = 'source-over'; }
    if (snow > 0) { g.translate(-t[4], -t[5]); g.beginPath(); for (let i = 0; i < 9; i++) { const q = r(), px = t[4] + (r() - .5) * t[2] * .75 * q, py = t[5] - t[5] * (.12 + .8 * q) + (r() - .5) * 30; g.moveTo(px + 40, py); g.ellipse(px, py, (16 + r() * 40) * snow, (12 + r() * 34) * snow, r() * 3, 0, 7); } g.globalAlpha = .92; g.fillStyle = white[n]!; g.fill(); } g.restore(); };
  // Branch: stem from the bottom to the top of the left half
  const stem = (x0: number, y0: number, x1: number, y1: number, w: number) => { g.strokeStyle = '#2a211b'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  stem(256, 1020, 256, 90, 9);
  for (let i = 0; i < 17; i++) { const y = 1000 - i * 52, w = 215 * Math.min(1, (i + 2.4) / 6) * (1 - (i / 17) ** 2.4) + 26; for (const d of [-1, 1]) { const x1 = 256 + d * w, y1 = y - w * .55; stem(256, y, x1, y1, 3.5); const n = Math.max(2, Math.round(w / 34)); for (let j = 0; j < n; j++) { const f = (j + .4) / n; twig(256 + d * w * f, y - w * .55 * f, Math.atan2(-.55, d) + (r() - .5) * 1.5, 96 + r() * 46, .28 * (1 - f), 1); } twig(x1 - d * 20, y1 + 11, Math.atan2(-.62, d), 104, 0, 1); } }
  for (let i = 0; i < 9; i++) twig(256, 960 - i * 100, -Math.PI / 2 + (r() - .5) * .5, 130, 0, 1);
  // Distant tree: branches hang over each other from bottom to top, dark near the trunk
  stem(768, 1015, 768, 60, 11);
  for (let i = 44; i >= 0; i--) { const t = i / 44, y = 36 + t * 900, w = 12 + t ** .82 * 212 * (.80 + .28 * r()); for (const d of [-1, 1]) for (let f = .15; f <= 1; f += Math.max(.10, 22 / w)) twig(768 + d * w * f * .86, y + w * .26 * f, Math.PI / 2 - d * (1.32 - .30 * t) + (r() - .5) * .6, Math.min(58 + 46 * t, 20 + w * .62), .72 * (1 - f) + .10, f > .3 ? 1.25 : .5); if (i % 3 === 0) twig(768 + (r() - .5) * w * .6, y + 14, Math.PI / 2 + (r() - .5) * .9, 62, .3, 1.2); }
  twig(768, 66, -Math.PI / 2, 62, 0, .8);
  return { levels: levelsOf(g, 2, .30, [62, 70, 66]), fir: c };
}
/** A spray of leaves (bare twigs in winter) and the five forms of tree for the distance. `needles` is the canvas with the fir branch in its left half. */
function paintLeaves({ canvas, createRng, levelsOf }: Tools, { low, snowy, plans, COLS, PX }: Job, needles?: Sheet) {
  const S = low ? 256 : 512, c = canvas(S * COLS, S), g = c.getContext('2d', { willReadFrequently: true }) as Ink, r = createRng(77); g.scale(S / 512, S / 512); g.lineCap = 'round';
  const leaf = (x: number, y: number, l: number, a: number, k: number) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${255 * k | 0},${255 * k | 0},${240 * k | 0})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * .1, -l * .72, l, 0); g.quadraticCurveTo(-l * .1, l * .72, -l, 0); g.fill(); g.strokeStyle = `rgba(0,0,0,.18)`; g.lineWidth = 1; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l * .8, 0); g.stroke(); g.restore(); };
  const stem = (x0: number, y0: number, x1: number, y1: number, w: number, tone = snowy ? '#6b5d50' : '#3a322b') => { g.strokeStyle = tone; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  for (let i = 0; i < 11; i++) { // twigs fan out from the foot, of uneven length: a ragged edge, no ball
    const a = -Math.PI / 2 + (i / 10 - .5) * 2.7 + (r() - .5) * .2, L = 190 + r() * 210 - 70 * Math.abs(i / 5 - 1), x0 = 256, y0 = 400, n = 15; let x = x0, y = y0, b = a; for (let j = 1; j <= n; j++) { const nx = x + Math.cos(b) * L / n, ny = y + Math.sin(b) * L / n; stem(x, y, nx, ny, (snowy ? 5 : 4) * (1 - j / n) + (snowy ? 3 : 1)); x = nx; y = ny; b += (r() - .5) * .22;
      if (snowy) { if (j > 2) { const f = b + (j % 2 ? 1 : -1) * (.5 + r() * .4), l = (26 + r() * 46) * (1.2 - j / n); stem(x, y, x + Math.cos(f) * l, y + Math.sin(f) * l, 3.2); if (r() < .3) stem(x, y - 1.5, x + Math.cos(f) * l * .7, y + Math.sin(f) * l * .7 - 1.5, 1.6, 'rgba(214,222,234,.75)'); } } else for (let k = 0; k < 2; k++) { const f = b + (k ? 1 : -1) * (.6 + r() * .7), l = 13 + r() * 12; leaf(Math.min(490, Math.max(22, x + Math.cos(f) * l)), Math.min(490, Math.max(22, y + Math.sin(f) * l)), l, f, .55 + .45 * r()); } }
  }
  // Tinted copies of the spray and of the fir branch, dark to light
  const copy = (src: Sheet, sx: number, sw: number, w: number, h: number) => Array.from({ length: 7 }, (_, i) => { const k = canvas(w, h), x = k.getContext('2d', { willReadFrequently: true })!; x.drawImage(src, sx, 0, sw, src.height, 0, 0, w, h); x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(10,11,9,${.88 - .88 * (i + 1) / 7})`; x.fillRect(0, 0, w, h); return k; });
  const D = S / 512 * 128, leafy_ = copy(c, 0, S, D, D), fir = needles && copy(needles, 0, needles.width / 2, D, D * 2);
  plans.forEach(({ o, limbs, sprays }, f) => { const k = PX / o.H, X = (p: THREE.Vector3) => 512 * (f + 1) + 256 + p.x * k, Y = (p: THREE.Vector3) => 510 - p.y * k; g.save(); g.beginPath(); g.rect(512 * (f + 1) + 3, 0, 506, 512); g.clip();
    const wood = (l: Limb) => { for (let i = 1; i < l.path.length; i++) { const a = l.path[i - 1], b = l.path[i], red = o.pine ? Math.min(1, Math.max(0, (b.y - 4) / 3)) : 0; stem(X(a), Y(a), X(b), Y(b), Math.max(1.3, (l.radii[i - 1] + l.radii[i]) * k), f === 4 && l.radii[i] > .02 ? '#d5d2c8' : `rgb(${74 + 51 * red},${64 + 10 * red},${55 - 8 * red})`); } }; limbs.forEach(wood);
    for (const q of [...sprays].sort((a, b) => a.at.z - b.at.z)) { const tone = Math.min(6, Math.max(0, Math.round(q.l * (o.pine ? .66 : 1) * 6))), n = o.pine && fir ? fir[tone] : leafy_[tone], flat = Math.max(.45, Math.hypot(q.y.x, q.y.y)), w = q.s * 2 * k * Math.max(.6, Math.hypot(q.x.x, q.x.y)), h = q.s * 1.8 * k * flat; g.save(); g.translate(X(q.at), Y(q.at)); g.rotate(Math.atan2(q.y.x, q.y.y)); g.drawImage(n, -w / 2, -h * .7, w, h); g.restore(); }
    g.restore(); });
  return levelsOf(g, COLS, .35, snowy ? [70, 66, 64] : [120, 120, 112]);
}
const blank = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; // clear: nothing is seen before the picture is there
/** { spruce, leaf, ready }: textures that are empty until `ready`. */
let made: ReturnType<typeof paint> | null = null;
/** Only once: main.ts calls it as soon as the picture of the twigs is there, createProps() takes the same one. */
export const createFoliage = (low: boolean) => (made ??= paint(low));
type Painted = { spruce: Level[]; leaf: Level[] };
function paint(low: boolean) {
  const spruce = blank(), leaf = blank(), img = lookTexture('twigs').image as HTMLImageElement, job = { low, snowy: climate.snow, TWIGS, COLS, PX, plans: plans(low) }; for (const t of [spruce, leaf]) t.anisotropy = low ? 1 : 4;
  const show = (t: THREE.DataTexture, levels: Level[]) => { t.dispose(); t.image = levels[0]; t.mipmaps = levels; t.needsUpdate = true; };
  const here = () => { const tools = { createRng, levelsOf, canvas: (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h }) }, { levels, fir } = paintSpruce(tools, { ...job, img }); show(spruce, levels); show(leaf, paintLeaves(tools, job, fir)); };
  const there = async () => {
    const picture = await createImageBitmap(img), url = URL.createObjectURL(new Blob([`const tools = { createRng: ${createRng}, levelsOf: ${levelsOf}, canvas: (w, h) => new OffscreenCanvas(w, h) }, paintSpruce = ${paintSpruce}, paintLeaves = ${paintLeaves};
      onmessage = ({ data }) => { const send = (name, levels) => postMessage({ name, levels }, levels.map((l) => l.data.buffer)), { levels, fir } = paintSpruce(tools, data); send('spruce', levels); send('leaf', paintLeaves(tools, data, fir)); };`], { type: 'text/javascript' })), w = new Worker(url);
    try { const got = await new Promise<Painted>((ok, no) => { const all: Partial<Painted> = {}; w.onerror = no; setTimeout(no, 20000); w.onmessage = ({ data }) => { all[data.name as keyof Painted] = data.levels; if (all.spruce && all.leaf) ok(all as Painted); }; w.postMessage({ ...job, img: picture }, [picture]); }); show(spruce, got.spruce); show(leaf, got.leaf); } finally { w.terminate(); URL.revokeObjectURL(url); }
  };
  return { spruce, leaf, ready: typeof OffscreenCanvas === 'undefined' ? Promise.resolve().then(here) : there().catch((e) => { console.info('foliage painted without a worker', (e as Error | null)?.message ?? e); here(); }) };
}
