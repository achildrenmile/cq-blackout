// The printed town map: one drawing for the small map in the corner and for the big one. Nobody has a network, so it is paper.
// Data is optional: { places: [{id,name,x,z}], heightAt(x,z), town: { near(x,z,r) -> footprints, roadsIn([x0,z0,x1,z1]), coverAt(x,z) } }.
import type { HeightAt } from '../core/context.ts';
import type { Point } from '../core/events.ts';
import type { Box, Building, Pt, Road } from '../world/city-data.ts';
export type Ink = CanvasRenderingContext2D;
export type Place = Point & { id: string; name: string };
/** What the paper is printed from. Without heights it is flat, without a town it is empty. */
export type Paper = { places?: Place[]; heightAt?: HeightAt; town?: { near(x: number, z: number, r: number): Pick<Building, 'pts'>[]; roadsIn(box: Box): Road[]; coverAt?: HeightAt } | null };
/** A part of the world in a window: its middle and pixels per metre. */
export type View = Point & { k: number };
/** A label that looks for its place, see settle(). */
type Item = { x: number; y: number; w: number; h: number; gap?: number; up?: number };
export const INK = { ink: '#2a251d', halo: '#ece3cd', way: '#c23c12', goal: '#f0a232', house: '#9d8f79', wall: '#6d6150', street: '#fbf6e9', kerb: '#a2947a', path: '#8f7b5b', contour: '#a87c49', link: '#0b5f73' };
const PAPER = [217, 207, 183], COVER: Record<number, number[]> = { 1: [212, 207, 176], 2: [222, 212, 180], 3: [173, 188, 146], 4: [150, 182, 194], 5: [214, 205, 188], 6: [190, 203, 160] }; // classes: src/world/grass.ts
const STEP = 10; // metres between two contour lines

/** What part of the world fits into w x h: { x, z, k } with k in pixels per metre. At least `span` metres are shown. */
export function frame(points: (Point | null | undefined)[], w: number, h: number, { pad = 60, span = 600, most = 1.2 }: { pad?: number; span?: number; most?: number } = {}): View {
  const p = points.filter((q) => !!q); if (!p.length) p.push({ x: 0, z: 0 });
  const xs = p.map((q) => q.x), zs = p.map((q) => q.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), room = (s: number) => Math.max(40, s - 2 * pad);
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, k: Math.min(most, room(w) / Math.max(1, x1 - x0), room(h) / Math.max(1, z1 - z0), Math.max(w, h) / span) };
}
/** Offset from the middle of a window, held inside its rim: { x, y, out }. rx, ry: half the size of what may be used. */
export function atRim(x: number, y: number, rx: number, ry: number) {
  const f = Math.max(Math.abs(x) / rx, Math.abs(y) / ry);
  return f <= 1 ? { x, y, out: false } : { x: x / f, y: y / f, out: true };
}
/** Where a way first leaves the window: { x, y, angle }, or null if it ends inside. pts: offsets from the middle. */
export function leaves(pts: Pt[] | null | undefined, rx: number, ry: number) {
  for (let i = 1; pts && i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; if (Math.abs(bx) <= rx && Math.abs(by) <= ry) continue;
    const t = Math.max(0, Math.min(bx > rx ? (rx - ax) / (bx - ax) : bx < -rx ? (-rx - ax) / (bx - ax) : 1, by > ry ? (ry - ay) / (by - ay) : by < -ry ? (-ry - ay) / (by - ay) : 1));
    return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, angle: Math.atan2(by - ay, bx - ax) };
  }
  return null;
}
/** The point of the line a-b nearest to p, all [x, y]. */
export function nearestOn(a: Pt, b: Pt, p: Pt): Pt {
  const ex = b[0] - a[0], ey = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / (ex * ex + ey * ey || 1))); return [a[0] + ex * t, a[1] + ey * t];
}
/** The part of a way that is still to walk, beginning at the player. */
export function ahead(path: Point[] | null | undefined, p: Point) {
  if (!path || path.length < 2) return null;
  let best = Infinity, from = 1;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], ex = b.x - a.x, ez = b.z - a.z, t = Math.min(1, Math.max(0, ((p.x - a.x) * ex + (p.z - a.z) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(p.x - a.x - ex * t, p.z - a.z - ez * t);
    if (d < best - 1e-6) { best = d; from = i; }
  }
  return [{ x: p.x, z: p.z }, ...path.slice(from)];
}
/** Puts labels beside their points so that none covers another. items: [{ x, y, w, h, gap, up }], up: how tall the sign itself is, the first are the most important. -> [{ left, top }] */
export function settle(items: Item[], W: number, H: number) {
  const taken = items.map((i) => [i.x - 9, i.y - (i.up ?? 9), i.x + 9, i.y + 9]), over = (a: number[], b: number[]) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  return items.map((i, own) => {
    const g = i.gap ?? 14, spots = [[i.x + g, i.y - i.h / 2], [i.x - g - i.w, i.y - i.h / 2], [i.x - i.w / 2, i.y - Math.max(g, (i.up ?? 0) + 3) - i.h], [i.x - i.w / 2, i.y + g], [i.x + g, i.y + g / 2], [i.x + g, i.y - i.h - g / 2], [i.x - g - i.w, i.y + g / 2], [i.x - g - i.w, i.y - i.h - g / 2]];
    let best: { left: number; top: number; box: number[] } | null = null, least = Infinity;
    for (const [l, t] of spots) {
      const left = Math.min(W - i.w - 4, Math.max(4, l)), top = Math.min(H - i.h - 4, Math.max(4, t)), box = [left - 2, top - 2, left + i.w + 2, top + i.h + 2];
      const bad = taken.reduce((s: number, b: number[], k: number) => s + over(box, b) * (k === own ? 2 : 1), 0); if (bad < least - 0.5) { least = bad; best = { left, top, box }; }
    }
    taken.push(best!.box); return { left: best!.left, top: best!.top };
  });
}
/** Contour lines over a grid of heights: calls line(level, x0, y0, x1, y1) in grid units. */
export function contours(y: ArrayLike<number>, n: number, m: number, step: number, line: (level: number, x0: number, y0: number, x1: number, y1: number) => void) {
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = y[i + j * n], b = y[i + 1 + j * n], c = y[i + 1 + (j + 1) * n], d = y[i + (j + 1) * n], low = Math.min(a, b, c, d), high = Math.max(a, b, c, d);
    for (let L = Math.floor(low / step) + 1; L * step <= high; L++) {
      const h = L * step, on: number[] = [], cut = (p: number, q: number, x0: number, y0: number, x1: number, y1: number) => { if (p < h !== q < h) { const t = (h - p) / (q - p); on.push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t); } };
      cut(a, b, i, j, i + 1, j); cut(b, c, i + 1, j, i + 1, j + 1); cut(c, d, i + 1, j + 1, i, j + 1); cut(d, a, i, j + 1, i, j);
      for (let s = 0; s + 3 < on.length; s += 4) line(L, on[s], on[s + 1], on[s + 2], on[s + 3]);
    }
  }
}

/** Prints the sheet for the box [x0, z0, x1, z1] at k pixels per metre. A generator: between two steps the game may draw a picture. */
export function* print(canvas: HTMLCanvasElement, data: Paper, [x0, z0, x1, z1]: Box, k: number): Generator<undefined, void, undefined> {
  const W = canvas.width = Math.round((x1 - x0) * k), H = canvas.height = Math.round((z1 - z0) * k), g = canvas.getContext('2d')!, town = data.town;
  g.fillStyle = `rgb(${PAPER})`; g.fillRect(0, 0, W, H);
  if (data.heightAt) {
    const c = Math.max(6, 3.2 / k), n = Math.ceil((x1 - x0) / c) + 1, m = Math.ceil((z1 - z0) / c) + 1, y = new Float32Array(n * m);
    for (let j = 0; j < m; j++) { for (let i = 0; i < n; i++) y[i + j * n] = data.heightAt(x0 + i * c, z0 + j * c) || 0; if (j % 50 === 49) yield; }
    yield;
    const small = document.createElement('canvas'); small.width = n; small.height = m; const s = small.getContext('2d')!, img = s.createImageData(n, m);
    for (let j = 0; j < m; j++) { for (let i = 0; i < n; i++) {
      const q = i + j * n, col = COVER[town?.coverAt?.(x0 + i * c, z0 + j * c)!] ?? PAPER, slope = ((i < n - 1 ? y[q + 1] - y[q] : 0) + (j < m - 1 ? y[q + n] - y[q] : 0)) / c, v = 1 + Math.max(-0.17, Math.min(0.09, slope * 0.42)); // light from the north-west, as on every hiking map
      img.data[q * 4] = col[0] * v; img.data[q * 4 + 1] = col[1] * v; img.data[q * 4 + 2] = col[2] * v; img.data[q * 4 + 3] = 255;
    } if (j % 50 === 49) yield; }
    s.putImageData(img, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(small, -c * k / 2, -c * k / 2, n * c * k, m * c * k);
    yield;
    const thin = new Path2D(), bold = new Path2D(), u = c * k; contours(y, n, m, STEP, (L: number, a: number, b: number, e: number, f: number) => { const p = L % 5 ? thin : bold; p.moveTo(a * u, b * u); p.lineTo(e * u, f * u); });
    g.strokeStyle = INK.contour; g.globalAlpha = 0.7; g.lineWidth = 0.9; if (k > 0.2) g.stroke(thin); g.globalAlpha = 0.9; g.lineWidth = 1.4; g.stroke(bold); g.globalAlpha = 1;
    yield;
  }
  if (!town) return;
  g.setTransform(k, 0, 0, k, -x0 * k, -z0 * k); g.lineCap = g.lineJoin = 'round';
  const px = 1 / k, sorts = new Map<number, Path2D>(), pathways = new Path2D();
  for (const r of town.roadsIn([x0, z0, x1, z1])) {
    const street = r.cls === 0; if (!street && k < 0.3) continue; const wide = Math.max(3, Math.round(r.width)); if (street && !sorts.has(wide)) sorts.set(wide, new Path2D());
    const p = street ? sorts.get(wide)! : pathways; r.pts.forEach(([x, z], i) => (i ? p.lineTo(x, z) : p.moveTo(x, z)));
  }
  yield;
  if (k >= 0.22) { // farther away the houses would be dust
    const list = town.near((x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2); yield;
    g.fillStyle = INK.house; g.strokeStyle = INK.wall; g.lineWidth = 0.7 * px;
    for (let from = 0; from < list.length; from += 400) { const p = new Path2D(); for (const b of list.slice(from, from + 400)) { b.pts.forEach(([x, z], i) => (i ? p.lineTo(x, z) : p.moveTo(x, z))); p.closePath(); } g.fill(p); if (k > 0.45) g.stroke(p); yield; }
  }
  g.strokeStyle = INK.path; g.lineWidth = Math.max(1.6, px); g.setLineDash([5 * px, 3 * px]); g.lineCap = 'butt'; g.stroke(pathways); g.setLineDash([]); g.lineCap = 'round';
  yield;
  g.strokeStyle = INK.kerb; for (const [w, p] of sorts) { g.lineWidth = Math.max(w, 1.6 * px) + 1.6 * px; g.stroke(p); }
  g.strokeStyle = INK.street; for (const [w, p] of sorts) { g.lineWidth = Math.max(w, 1.6 * px); g.stroke(p); }
  g.setTransform(1, 0, 0, 1, 0, 0);
}

// ---- signs drawn on top; all take pixels ----
/** Dashed way in red pencil. pts: [[x, y], ...] */
export function drawWay(g: Ink, pts: Pt[] | null | undefined, width = 3) {
  if (!pts || pts.length < 2) return;
  g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(...pts.at(-1)!);
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK.halo; g.lineWidth = width + 2.5; g.stroke();
  g.setLineDash([width * 2.2, width * 1.9]); g.strokeStyle = INK.way; g.lineWidth = width; g.stroke(); g.setLineDash([]);
}
/** Radio link, unlike any way: complete it is a thick double line; stopped at a point it is a thin line up to a cross there, and dots behind it. */
export function drawLink(g: Ink, pts: Pt[], stop: Pt | null = null) {
  const trace = (list: Pt[]) => { g.beginPath(); list.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); }, pen = (color: string, width: number) => { g.strokeStyle = color; g.lineWidth = width; g.stroke(); };
  g.save(); g.lineCap = g.lineJoin = 'round';
  if (!stop) { trace(pts); pen(INK.halo, 10); pen(INK.link, 7); pen(INK.halo, 2.2); g.restore(); return; }
  trace([pts[0], stop]); pen(INK.halo, 6); pen(INK.link, 2.6);
  g.setLineDash([0.1, 9]); trace([stop, pts.at(-1)!]); pen(INK.halo, 6); pen(INK.link, 3); g.setLineDash([]);
  const [x, y] = stop, r = 7; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); pen(INK.halo, 9); pen(INK.ink, 4.5); g.restore();
}
/** The player: arrow in the direction of view, with the field of view before it. turn: radians clockwise from up. */
export function drawMe(g: Ink, x: number, y: number, turn: number, size = 9) {
  g.save(); g.translate(x, y); g.rotate(turn);
  const far = size * 4.2, light = g.createRadialGradient(0, 0, size * 0.6, 0, 0, far); light.addColorStop(0, '#ffffffb8'); light.addColorStop(1, '#ffffff00');
  g.fillStyle = light; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, far, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(0, -size * 1.25); g.lineTo(size * 0.85, size); g.lineTo(0, size * 0.5); g.lineTo(-size * 0.85, size); g.closePath();
  g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = size * 0.5; g.stroke(); g.fillStyle = '#12313f'; g.fill(); g.restore();
}
/** Goal: the pin that also floats in the world. */
export function drawGoal(g: Ink, x: number, y: number, size = 8) {
  g.save(); g.translate(x, y); g.beginPath(); g.arc(0, -size * 1.5, size, Math.PI * 0.86, Math.PI * 0.14); g.lineTo(0, 0); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = INK.ink; g.lineWidth = 3; g.stroke(); g.fillStyle = INK.goal; g.fill();
  g.beginPath(); g.arc(0, -size * 1.5, size * 0.36, 0, 7); g.fillStyle = INK.ink; g.fill(); g.restore();
}
/** Goal outside of the picture: an arrowhead at the rim. */
export function drawBeyond(g: Ink, x: number, y: number, angle: number, size = 8) {
  g.save(); g.translate(x, y); g.rotate(angle); g.beginPath(); g.moveTo(size * 1.1, 0); g.lineTo(-size * 0.8, size); g.lineTo(-size * 0.35, 0); g.lineTo(-size * 0.8, -size); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = INK.ink; g.lineWidth = 3; g.stroke(); g.fillStyle = INK.goal; g.fill(); g.restore();
}
const SIGNS: Record<string, (g: Ink) => void> = {
  leuchtturm(g) { g.fillRect(-1.5, -7, 3, 2); g.beginPath(); g.moveTo(-2.4, -4); g.lineTo(2.4, -4); g.lineTo(3.6, 6); g.lineTo(-3.6, 6); g.closePath(); g.fill(); g.lineWidth = 1.4; g.beginPath(); g.moveTo(-3.6, -5.4); g.lineTo(-7, -6.8); g.moveTo(-3.6, -3.6); g.lineTo(-7, -2.4); g.moveTo(3.6, -5.4); g.lineTo(7, -6.8); g.moveTo(3.6, -3.6); g.lineTo(7, -2.4); g.stroke(); },
  kogel(g) { g.beginPath(); g.moveTo(0, -6); g.lineTo(7, 5); g.lineTo(-7, 5); g.closePath(); g.fill(); },
  node(g) { g.lineWidth = 1.7; g.beginPath(); g.moveTo(0, -1); g.lineTo(0, 7); g.stroke(); g.beginPath(); g.arc(0, -2, 1.9, 0, 7); g.fill(); for (const r of [4.4, 7.2]) for (const m of [0, Math.PI]) { g.beginPath(); g.arc(0, -2, r, m - 0.75, m + 0.75); g.stroke(); } },
  leitstelle(g) { g.lineWidth = 1.7; g.strokeRect(-5.5, -4, 11, 9); g.beginPath(); g.moveTo(0, -4); g.lineTo(0, -8); g.stroke(); g.fillRect(-2.5, -1, 5, 3); },
};
/** Sign of a place on a round paper disc. */
export function drawPlace(g: Ink, id: string, x: number, y: number, scale = 1, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.scale(scale, scale); g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fillStyle = '#f7f0de'; g.fill(); g.strokeStyle = INK.ink; g.lineWidth = 1.5; g.stroke(); g.fillStyle = INK.ink; (SIGNS[id] ?? SIGNS.leitstelle)(g); g.restore();
}
