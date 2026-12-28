import type { Pt } from './city-data.ts';
// Hipped roofs for any footprint: the eave line moves inwards, edges that shrink to nothing drop out on the way, and it stops before it would cross itself. Pure, runs in Node.
export const area = (p: Pt[]) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
const len = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]), side = (a: Pt, b: Pt, c: Pt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** True when two sides of the outline cross. */
export function crosses(p: Pt[]) {
  const n = p.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (!i && j === n - 1) continue; const a = p[i], b = p[i + 1], c = p[j], d = p[(j + 1) % n];
    if (Math.max(a[0], b[0]) < Math.min(c[0], d[0]) || Math.max(c[0], d[0]) < Math.min(a[0], b[0]) || Math.max(a[1], b[1]) < Math.min(c[1], d[1]) || Math.max(c[1], d[1]) < Math.min(a[1], b[1])) continue;
    if (side(a, b, c) * side(a, b, d) < -1e-9 && side(c, d, a) * side(c, d, b) < -1e-9) return true;
  }
  return false;
}
/** Outline without double points, points on a straight wall and jogs too small for a roof to follow. */
export function clean(pts: Pt[], near = 0.3, flat = 0.22, jog = 0.9) {
  const p = pts.map((v): Pt => [v[0], v[1]]), turn = Math.sign(area(pts));
  for (let again = true; again && p.length > 3;) {
    again = false;
    for (let i = 0; i < p.length && p.length > 3; i++) {
      const n = p.length, a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n], l = len(a, c);
      if (len(b, c) < near || l < 0.05 || Math.abs(side(a, b, c)) / l < flat || spike(a, b, c)) { p.splice(i, 1); again = true; break; }
      // A step in an otherwise straight wall: the roof takes the outer line, so the wall never looks out from under it.
      const e = len(b, c), u = [b[0] - a[0], b[1] - a[1]], w = [d[0] - c[0], d[1] - c[1]], lu = Math.hypot(...u), lw = Math.hypot(...w);
      if (n > 5 && e < jog && lu > e && lw > e && (u[0] * w[0] + u[1] * w[1]) / (lu * lw) > 0.97) {
        const z = p[(i + n - 2) % n], o = p[(i + 3) % n], outer = side(a, b, c) * turn < 0, m = outer ? meet(c, d, z, a) : meet(a, b, d, o); if (!m || len(m, outer ? a : d) > jog * 1.6) continue;
        const k = outer ? a : d; k[0] = m[0]; k[1] = m[1]; p.splice(p.indexOf(b), 1); p.splice(p.indexOf(c), 1); again = true; break;
      }
    }
  }
  return p;
}
const spike = (a: Pt, b: Pt, c: Pt) => { const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]]; return (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1) > 0.95; };
const meet = (a: Pt, b: Pt, c: Pt, d: Pt): Pt | null => { const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - c[0], d[1] - c[1]], k = u[0] * v[1] - u[1] * v[0]; if (Math.abs(k) < 0.2 * Math.hypot(...u) * Math.hypot(...v)) return null; const t = ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / k; return [a[0] + u[0] * t, a[1] + u[1] * t]; };
/** One band of a hipped roof between two heights: low[i] belongs to high[i]. */
export type Ring = { low: Pt[]; high: Pt[]; h0: number; h1: number };
/** A gable needs a footprint that is close to a rectangle. */
export function square(p: Pt[]) {
  if (p.length !== 4) return false; const s = p.map((v, i) => len(v, p[(i + 1) % 4])), off = (a: number, b: number) => Math.abs(a - b) / Math.max(a, b), u = [p[1][0] - p[0][0], p[1][1] - p[0][1]], v = [p[2][0] - p[1][0], p[2][1] - p[1][1]];
  return off(s[0], s[2]) < 0.12 && off(s[1], s[3]) < 0.12 && Math.abs(u[0] * v[0] + u[1] * v[1]) < 0.2 * s[0] * s[1];
}
/**
 * Roof over a footprint whose inside lies to the right of its walking direction, as city-data delivers it.
 * Returns { eave, rings:[{ low, high, h0, h1 }], top, inset } (low[i], high[i] belong together; top may be a ridge without area) or null: keep it flat.
 */
export function hipRoof(pts: Pt[], most = 6) {
  const eave = clean(pts), sign = Math.sign(area(eave)); if (eave.length < 3 || sign !== Math.sign(area(pts)) || crosses(eave)) return null;
  let p = eave, h = 0; const rings: Ring[] = [];
  for (let guard = 0; guard < 40 && h < most - 0.01 && p.length > 2; guard++) {
    const n = p.length, N = p.map((v, i): Pt => { const c = p[(i + 1) % n], l = len(v, c) || 1; return [-(c[1] - v[1]) / l * sign, (c[0] - v[0]) / l * sign]; });
    const V = p.map((v, i: number) => { const a = N[(i + n - 1) % n], b = N[i], k = 1 + a[0] * b[0] + a[1] * b[1]; return [(a[0] + b[0]) / Math.max(k, 0.12), (a[1] + b[1]) / Math.max(k, 0.12)]; }), move = (t: number) => p.map((v, i): Pt => [v[0] + V[i][0] * t, v[1] + V[i][1] * t]);
    let step = most - h; // until the first side has no length left
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = len(p[i], p[j]), u = [(p[j][0] - p[i][0]) / l, (p[j][1] - p[i][1]) / l], r = (V[j][0] - V[i][0]) * u[0] + (V[j][1] - V[i][1]) * u[1]; if (r < -1e-6) step = Math.min(step, l / -r); }
    let q = move(step), stuck = false; const bad = (o: Pt[]) => crosses(o) || area(o) * sign < -0.01;
    if (bad(q)) { let a = 0, b = step; for (let k = 0; k < 9; k++) { const m = (a + b) / 2; if (bad(move(m))) b = m; else a = m; } step = a * 0.94; q = move(step); stuck = true; }
    if (step > 0.02) { rings.push({ low: p, high: q, h0: h, h1: h + step }); h += step; }
    p = q.filter((v, i) => len(v, q[(i + 1) % q.length]) > 0.06); if (stuck) break;
    p = p.filter((v, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], l = len(a, c); return l > 0.06 && !(Math.abs(side(a, v, c)) / l < 0.02 && l > len(a, v)); });
    if (step <= 0.02 && p.length === n) break;
  }
  if (h < 0.5) return null; const top = p.length > 2 && area(p) * sign > 0.05 ? p : null;
  return { eave, rings, top, inset: h };
}
