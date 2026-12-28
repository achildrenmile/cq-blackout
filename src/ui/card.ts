// The card of the evening: a page of the paper map, drawn on a canvas on the player's own device. What stands on it: card-data.ts.
import type { LogbookRow } from '../core/events.ts';
import type { Town } from '../radio/logbook.ts';
import type { Pt } from '../world/city-data.ts';
import type { Card } from './card-data.ts';
import { bearing, explain } from '../radio/logbook.ts';
import { toLatLon } from '../core/geo.ts';
import { INK, atRim, drawBeyond, drawLink, drawPlace, frame, print, settle, type Ink, type Paper } from './sheet.ts';
import { nameOf } from './card-data.ts';
import { TEXT, far } from './keepsake-texts.ts';

export type Shape = 'wide' | 'tall';
/** How a line of text is set. */
type Setting = { max?: number; weight?: number; color?: string; least?: number; align?: CanvasTextAlign };
/** A row whose way is on the map. */
type Drawn = LogbookRow & { line: Pt[] };
export const SHAPES: Record<Shape, [number, number]> = { wide: [1200, 630], tall: [1080, 1350] };
const FACE = "'CQ Schild', 'Arial Narrow', system-ui, sans-serif", PAPER = '#efe6d0', SOFT = '#5d5444', DETAIL = 1.7; // DETAIL: the map is printed larger and then reduced, so that it still has houses
const font = (size: number, weight = 600) => `${weight} ${size}px ${FACE}`;

/** One line that always fits: first smaller, down to `least` of its size, then shortened. -> its width */
function line(g: Ink, text: string, x: number, y: number, size: number, { max = 1e4, weight = 600, color = INK.ink, least = 0.62, align = 'left' }: Setting = {}) {
  let s = size, t = text; g.font = font(s, weight); while (g.measureText(t).width > max && s > size * least) g.font = font(s -= 1, weight);
  while (g.measureText(t).width > max && t.length > 1) t = `${[...t.replace(/…$/, '')].slice(0, -1).join('').trimEnd()}…`;
  g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = color; g.fillText(t, x, y); return g.measureText(t).width;
}
/** Breaks a text into at most `most` lines, smaller if it has to be. -> y of the last line */
function lines(g: Ink, text: string, x: number, y: number, size: number, { max, most = 3, weight = 600, color = INK.ink }: { max: number; most?: number; weight?: number; color?: string }) {
  const wrap = (s: number) => { const rows = ['']; g.font = font(s, weight); for (const w of text.split(' ')) { const t = rows.at(-1) ? `${rows.at(-1)} ${w}` : w; if (g.measureText(t).width <= max || !rows.at(-1)) rows[rows.length - 1] = t; else rows.push(w); } return rows; };
  if (most > 1) for (let s = size; s > size * 0.86; s -= 1) if (wrap(s).length < most) { size = s; most -= 1; break; } // rather a little smaller than one lonely word below
  for (let s = size; ; s -= 1) {
    const rows = wrap(s);
    g.font = font(s, weight);
    if (rows.length <= most || s < size * 0.6) { g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = color; rows.slice(0, most).forEach((r, i) => g.fillText(r, x, y + i * s * 1.16)); return y + (Math.min(rows.length, most) - 1) * s * 1.16; }
  }
}
/** CQ in Morse code, as on the title. */
function morse(g: Ink, x: number, y: number, u: number) { g.fillStyle = INK.way; for (const l of ['-.-.', '--.-']) { for (const c of l) { const w = c === '-' ? 4 * u : u; g.beginPath(); g.roundRect(x, y, w, u, u / 2); g.fill(); x += w + u; } x += 2.4 * u; } }

const breathe = () => new Promise<void>((go) => setTimeout(go));
/** The town with the lines of the contacts, w x h. */
async function town(rows: LogbookRow[], map: Paper, w: number, h: number) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = w; c.height = h;
  const place = (id: string) => map.places?.find((p) => p.id === id), home = place('leuchtturm'), hill = place('kogel'), hq = place('leitstelle'), paths = new Map<string, Drawn>(); // the same way only once
  for (const r of rows) if (r.line && r.line.length > 1) { const key = r.line.map(([x, z]) => `${Math.round(x / 60)},${Math.round(z / 60)}`).join(' '); if (paths.get(key)?.kind !== 'call') paths.set(key, r as Drawn); }
  const on = [...paths.values()], v = frame([home, hill, hq, ...on.flatMap((r) => r.line.map(([x, z]) => ({ x, z })))], w, h, { pad: 58, span: 900 }), k = v.k * DETAIL;
  const sheet = document.createElement('canvas'); let t = performance.now(); for (const _ of print(sheet, map, [v.x - w / 2 / v.k, v.z - h / 2 / v.k, v.x + w / 2 / v.k, v.z + h / 2 / v.k], k)) if (performance.now() - t > 8) { await breathe(); t = performance.now(); }
  g.imageSmoothingQuality = 'high'; g.drawImage(sheet, 0, 0, w, h);
  const at = (x: number, z: number): Pt => [w / 2 + (x - v.x) * v.k, h / 2 + (z - v.z) * v.k], labels: { text: string; x: number; y: number; gap: number; w: number; h: number }[] = [], label = (text: string, [x, y]: number[], gap = 15) => { g.font = font(20, 700); labels.push({ text, x, y, gap, w: g.measureText(text).width + 4, h: 22 }); };
  // Far towns: a pencil line to the rim, in the true direction.
  const towns = new Map<string, Town & { m: number }>(); for (const r of rows) { const q = explain(r).town; if (q) towns.set(q.name, { ...q, m: r.m! }); }
  if (home) for (const q of towns.values()) {
    const a = bearing(q, toLatLon(home.x, home.z)), from = at(home.x, home.z), X = Math.sin(a), Y = -Math.cos(a), reach = Math.min(X > 0 ? (w - 20 - from[0]) / X : X < 0 ? (20 - from[0]) / X : 1e9, Y > 0 ? (h - 20 - from[1]) / Y : Y < 0 ? (20 - from[1]) / Y : 1e9), to: Pt = [from[0] + X * reach, from[1] + Y * reach];
    g.beginPath(); g.moveTo(...from); g.lineTo(...to); g.lineCap = 'round'; g.strokeStyle = INK.halo; g.lineWidth = 6; g.stroke(); g.setLineDash([12, 8]); g.strokeStyle = INK.way; g.lineWidth = 3; g.stroke(); g.setLineDash([]);
    drawBeyond(g, ...to, Math.atan2(Y, X), 10); label(`${q.name}, ${far(q.m).replace(/^rund /, '')}`, to, 16);
  }
  for (const r of on) { const pts = r.line.map(([x, z]) => at(x, z)); if (r.kind === 'call' && !r.via) drawLink(g, pts); else { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.strokeStyle = INK.halo; g.lineWidth = 6; g.stroke(); if (r.via) g.setLineDash([9, 7]); g.strokeStyle = INK.link; g.lineWidth = 3; g.stroke(); g.setLineDash([]); } }
  const node = on.some((r) => r.mode === 'mesh' && r.line.length > 2);
  for (const [p, id] of [[hq, 'leitstelle'], [hill, node ? 'node' : 'kogel'], [home, 'leuchtturm']] as const) if (p) { drawPlace(g, id, ...at(p.x, p.z), 1.25); label(p.name, at(p.x, p.z), 19); }
  for (const r of on) if (r.kind === 'talk') { const [x, z] = r.line.at(-1)!, p = at(x, z); if ([home, hq].some((q) => q && Math.hypot(q.x - x, q.z - z) < 60)) continue; g.beginPath(); g.arc(...p, 5, 0, 7); g.fillStyle = INK.link; g.fill(); g.strokeStyle = INK.halo; g.lineWidth = 2; g.stroke(); label(nameOf(r).replace(/,.*/, ''), p, 9); }
  g.font = font(20, 700); g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  settle(labels, w, h).forEach(({ left, top }, i) => { const l = labels[i]; g.strokeStyle = INK.halo; g.lineWidth = 5; g.strokeText(l.text, left + 2, top + l.h / 2); g.fillStyle = INK.ink; g.fillText(l.text, left + 2, top + l.h / 2); });
  // Scale and north
  const step = 1000, y = h - 16; if (step * v.k < w / 2) { g.strokeStyle = INK.halo; g.lineWidth = 6; g.strokeRect(16, y, step * v.k, 1); g.fillStyle = INK.ink; g.fillRect(16, y - 1, step * v.k, 3); g.fillRect(16, y - 6, 2, 8); g.fillRect(14 + step * v.k, y - 6, 2, 8); g.font = font(17); g.lineWidth = 4; g.strokeText('1 km', 22, y - 15); g.fillText('1 km', 22, y - 15); }
  return c;
}
function paper(g: Ink, W: number, H: number) {
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  for (const x of [W / 3, 2 * W / 3]) { const f = g.createLinearGradient(x - 26, 0, x + 26, 0); f.addColorStop(0, '#7a684400'); f.addColorStop(0.48, '#7a684418'); f.addColorStop(0.52, '#ffffff66'); f.addColorStop(1, '#ffffff00'); g.fillStyle = f; g.fillRect(x - 26, 0, 52, H); } // it was folded in a pocket
  { const y = H / 2, f = g.createLinearGradient(0, y - 26, 0, y + 26); f.addColorStop(0, '#7a684400'); f.addColorStop(0.48, '#7a684418'); f.addColorStop(0.52, '#ffffff66'); f.addColorStop(1, '#ffffff00'); g.fillStyle = f; g.fillRect(0, y - 26, W, 52); }
  g.strokeStyle = INK.ink; g.lineWidth = 3; g.strokeRect(14.5, 14.5, W - 29, H - 29); g.lineWidth = 1; g.strokeRect(20.5, 20.5, W - 41, H - 41);
}
function framed(g: Ink, map: HTMLCanvasElement, x: number, y: number) { g.drawImage(map, x, y); g.strokeStyle = INK.ink; g.lineWidth = 2; g.strokeRect(x, y, map.width, map.height); }
/** A rubber stamp, a little crooked: what the story says has come out of it. x, y: its middle */
function stamp(g: Ink, text: string, x: number, y: number, w: number) {
  g.save(); g.translate(x, y); g.rotate(-0.09); g.globalAlpha = 0.82; g.strokeStyle = INK.link; g.lineWidth = 5; g.strokeRect(-w / 2, -48, w, 96); g.lineWidth = 1.5; g.strokeRect(-w / 2 + 8, -40, w - 16, 80);
  const words = text.replace(/\.$/, '').toUpperCase().split(' '), cut = Math.ceil(words.length / 2); [words.slice(0, cut), words.slice(cut)].forEach((r, i) => line(g, r.join(' '), 0, -5 + i * 34, 34, { weight: 700, color: INK.link, align: 'center', max: w - 34 })); g.restore();
}
function figures(g: Ink, d: Card, x: number, y: number, w: number, size: number) {
  const third = w / 3; [[String(d.contacts), d.contactsText], [d.far, d.farText], [String(d.ways.length), d.waysText]].forEach(([n, text], i) => { line(g, n, x + i * third, y, size, { weight: 700, color: INK.way, max: third - 18 }); lines(g, text, x + i * third, y + size * 0.44, size * 0.35, { max: third - 18, most: 2, color: SOFT }); });
}

const maps = new Map<Shape, Promise<HTMLCanvasElement>>(); let mapsOf: LogbookRow[] | null = null; // printing the map is the slow part, a new name does not change it
/** d: from cardData(); rows: of the log; map: { places, heightAt, town }. Resolves when the canvas is ready. */
export async function drawCard(canvas: HTMLCanvasElement, d: Card & { address?: string }, rows: LogbookRow[], map: Paper, shape: Shape = 'wide') {
  const [W, H] = SHAPES[shape], tall = shape === 'tall', size: [number, number] = tall ? [470, 604] : [440, 522];
  await Promise.all([600, 700].map((w) => document.fonts?.load(font(40, w)).catch(() => {})));
  if (mapsOf !== rows) { maps.clear(); mapsOf = rows; }
  if (!maps.has(shape)) maps.set(shape, town(rows, map, ...size)); const picture = (await maps.get(shape))!;
  canvas.width = W; canvas.height = H; const g = canvas.getContext('2d')!; paper(g, W, H);
  if (tall) {
    const x = 56, w = W - 112; morse(g, x, 58, 9); line(g, d.title, x - 4, 186, 138, { weight: 700, max: w });
    line(g, d.who, x, 240, 46, { max: w - 290 }); line(g, d.when, x, 284, 33, { max: w - 290, color: SOFT }); line(g, d.sky, x, 324, 33, { max: w - 290, color: SOFT });
    stamp(g, d.stamp, W - 190, 268, 250); figures(g, d, x, 420, w, 82); framed(g, picture, x, 512);
    const X = x + size[0] + 34, R = W - 56, most = 9, shown = d.rows.length > most ? d.rows.slice(0, most - 1) : d.rows, room = shown.reduce((n, r) => n + (r.about ? 94 : 68), 0) <= size[1]; let y = 536; // a short evening has room for what it was about
    for (const r of shown) { const right = r.far ? line(g, r.far, R, y, 27, { align: 'right', max: 130 }) : 0; line(g, r.name, X, y, 29, { weight: 700, max: R - X - right - 14, least: 0.8 }); line(g, `${r.time}  ${r.way}`, X, y + 28, 24, { max: R - X, color: SOFT }); if (room && r.about) { line(g, r.about, X, y + 55, 24, { max: R - X, least: 0.8 }); y += 26; } g.fillStyle = `${INK.ink}40`; g.fillRect(X, y + 39, R - X, 1); y += 68; }
    if (shown.length < d.rows.length) line(g, TEXT.more(d.rows.length - shown.length), X, y, 27, { color: SOFT });
    { const y = lines(g, d.sentence, x, 1160, 38, { max: w, most: 2 }); if (d.choice) line(g, d.choice, x, y + 34, 25, { max: w, color: SOFT }); }
    line(g, d.address ?? TEXT.address, x, 1282, 44, { weight: 700, color: INK.way }); line(g, TEXT.game, R, 1282, 25, { align: 'right', max: 500, color: SOFT });
    TEXT.sources.forEach((s, i) => line(g, s, x, 1306 + i * 15, 14, { max: w, color: SOFT, least: 0.5 }));
    return canvas;
  }
  const x = 48, w = W - 48 - size[0] - 48 - 30; framed(g, picture, W - 48 - size[0], 44);
  morse(g, x, 46, 8); line(g, d.title, x - 3, 146, 106, { weight: 700, max: w }); line(g, d.who, x, 188, 36, { max: w }); line(g, d.when, x, 219, 26, { max: w, color: SOFT }); line(g, d.sky, x, 249, 26, { max: w, color: SOFT });
  figures(g, d, x, 330, w, 70); line(g, d.ways.join(' · '), x, 412, 26, { max: w, weight: 700 });
  { const y = lines(g, d.sentence, x, 444, 30, { max: w, most: 2 }); if (d.choice) line(g, d.choice, x, y + 26, 20, { max: w, color: SOFT }); }
  line(g, TEXT.address, x, 545, 38, { weight: 700, color: INK.way, max: w }); line(g, TEXT.game, x, 570, 21, { max: w, color: SOFT });
  TEXT.sources.forEach((s, i) => line(g, s, x, 590 + i * 14, 13, { max: W - 96, color: SOFT, least: 0.5 }));
  return canvas;
}
