import type { HeightAt } from '../core/context.ts';
import type { Building, CityData, Pt } from './city-data.ts';
import type { Streets } from './streets.ts';
import { NAMES, CORNERS, NUMBERS } from './street-names.ts';
import { stock } from './stock.ts';
import { canvas } from './canvas.ts';
// Street signs and house numbers of Auenbruck: dark blue enamel, white letters, a fine white line. Invented names, one texture, one draw call. For the worker of crew.ts.
const COLS = 2, ROWH = 80, W = 1024, SMALL = 64;
/** -> { sheet: canvas, position, normal, uv } */
export function laySigns({ heightAt }: { heightAt: HeightAt }, data: CityData, streets: Pick<Streets, 'around' | 'edge'>) {
  const numbers = [...new Set(NUMBERS.map((n) => n[0]))], top = Math.ceil(NAMES.length / COLS) * ROWH, per = W / SMALL, rows = Math.ceil(numbers.length / per), Hh = 2 ** Math.ceil(Math.log2(top + rows * SMALL + 16));
  const c = canvas(W, Hh), g = c.getContext('2d')!; g.fillStyle = '#5d6266'; g.fillRect(0, 0, W, Hh); g.textAlign = 'center'; g.textBaseline = 'middle';
  const plate = (x: number, y: number, w: number, h: number, text: string, size: number) => { g.fillStyle = '#16275c'; g.fillRect(x, y, w, h); g.strokeStyle = g.fillStyle = '#eef0f2'; g.lineWidth = Math.max(2, h * .035); const m = h * .08, q = h * .1; g.beginPath(); for (const [i, [a, b]] of [[x + m + q, y + m], [x + w - m - q, y + m], [x + w - m, y + m + q], [x + w - m, y + h - m - q], [x + w - m - q, y + h - m], [x + m + q, y + h - m], [x + m, y + h - m - q], [x + m, y + m + q]].entries()) i ? g.lineTo(a, b) : g.moveTo(a, b); g.closePath(); g.stroke(); g.font = `600 ${size}px "Arial Narrow","Roboto Condensed","Liberation Sans Narrow",Arial,sans-serif`; g.fillText(text, x + w / 2, y + h * .54, w - m * 5); };
  const cw = W / COLS; NAMES.forEach((n, i) => plate((i % COLS) * cw, Math.floor(i / COLS) * ROWH, cw, ROWH - 2, n, 50)); numbers.forEach((n, i) => plate((i % per) * SMALL, top + Math.floor(i / per) * SMALL, SMALL - 1, SMALL - 1, n, n.length > 2 ? 27 : 36));
  const steel = [(W - 6) / W, 1 - (Hh - 6) / Hh];
  const P: number[] = [], N: number[] = [], U: number[] = [], quad = (a: number[], b: number[], d: number[], e: number[], n: number[], uv?: number[]) => { for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...[a, b, d, e][i]); N.push(...n); U.push(...(uv ? [uv[i === 0 || i === 3 ? 0 : 1], uv[i < 2 ? 2 : 3]] : steel)); } };
  const uvOf = (x: number, y: number, w: number, h: number) => [x / W, (x + w) / W, 1 - (y + h) / Hh, 1 - y / Hh], name = (i: number) => uvOf((i % COLS) * cw, Math.floor(i / COLS) * ROWH, cw, ROWH - 2), number = (t: string) => { const i = numbers.indexOf(t); return uvOf((i % per) * SMALL, top + Math.floor(i / per) * SMALL, SMALL - 1, SMALL - 1); };
  // Plate facing n, u to the right of the reader
  const board = (x: number, y: number, z: number, n: number[], w: number, h: number, uv: number[], off: number) => { const u = [n[1], -n[0]], p = (s: number, t: number) => [x + u[0] * s + n[0] * off, y + t, z + u[1] * s + n[1] * off]; quad(p(-w / 2, 0), p(w / 2, 0), p(w / 2, h), p(-w / 2, h), [n[0], 0, n[1]], uv); };
  for (const [x, z, ...two] of CORNERS) { // a post on the first free spot of the corner, behind the kerb
    streets.around({ cx: Math.floor((x - data.x0) / data.size), cz: Math.floor((z - data.z0) / data.size) }); let spot: Pt | null = null;
    for (let r = 4; r < 12 && !spot; r += .5) for (let k = 0; k < 24; k++) { const a = two[0][1] / 57.2958 + .6 + k * .2618, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, e = streets.edge(X, Z, [], 1); if (e > .32 && e < 1.1 && ![...data.near(X, Z, .8)].length) { spot = [X, Z]; break; } } if (!spot) continue;
    const [X, Z] = spot, y = heightAt(X, Z); for (let k = 0; k < 6; k++) { const a = k * 1.0472, b = a + 1.0472, r = .032, q = (t: number, h: number) => [X + Math.cos(t) * r, y + h, Z + Math.sin(t) * r]; quad(q(b, 0), q(a, 0), q(a, 2.95), q(b, 2.95), [Math.cos(a + .52), 0, Math.sin(a + .52)]); }
    two.forEach(([i, deg], k) => { const a = deg / 57.2958, n = [-Math.sin(a), Math.cos(a)], w = Math.min(1.15, .34 + NAMES[i].length * .034); for (const s of [1, -1]) board(X, y + 2.62 - k * .24, Z, [n[0] * s, n[1] * s], w, .2, name(i), .045); });
  }
  for (const [text, x, z] of NUMBERS) { // at the corner of the front, 2.3 m up
    let b: Building | null | undefined = data.buildingAt(x, z); if (!b) { let best = 9; for (const o of data.near(x, z, 8)) { const d = Math.hypot((o.box[0] + o.box[2]) / 2 - x, (o.box[1] + o.box[3]) / 2 - z); if (d < best && o.cls) { best = d; b = o; } } } if (!b || !b.cls || b.open !== undefined || stock(b).own || b.numbered) continue;
    let best: { e: number; a: Pt; u: Pt; n: Pt } | null = null; const p = b.pts; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], q = p[j], dx = q[0] - a[0], dz = q[1] - a[1], l = Math.hypot(dx, dz); if (l < 3.2) continue; const n: Pt = [-dz / l, dx / l], m = [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2]; if (data.buildingAt(m[0] + n[0] * 1.5, m[1] + n[1] * 1.5)) continue; const e = streets.edge(m[0] + n[0], m[1] + n[1]); if (!best || e < best.e) best = { e, a, u: [dx / l, dz / l], n }; }
    if (!best) continue; b.numbered = true; const X = best.a[0] + best.u[0] * .45, Z = best.a[1] + best.u[1] * .45; board(X, Math.max(b.base, heightAt(X, Z)) + 2.25, Z, best.n, .32, .32, number(text), .03);
  }
  return { sheet: c, position: new Float32Array(P), normal: new Float32Array(N), uv: new Float32Array(U) };
}
