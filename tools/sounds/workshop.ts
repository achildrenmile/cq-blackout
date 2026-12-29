// Small sound workshop: pure numbers, no browser. Everything is stereo at 44.1 kHz.
import fs from 'node:fs';
export const RATE = 44100;
export type Mix = { l: Float32Array; r: Float32Array };
let seed = 1; export const reseed = (n: number) => { seed = n >>> 0 || 1; };
export const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
export const rand = (a: number, b: number) => a + rnd() * (b - a), white = () => rnd() * 2 - 1;
export const mix = (seconds: number): Mix => ({ l: mono(seconds), r: mono(seconds) });
export const mono = (seconds: number) => new Float32Array(Math.ceil(seconds * RATE));
export const lerp = (points: readonly (readonly [number, number])[], x: number) => { if (x <= points[0][0]) return points[0][1]; for (let i = 1; i < points.length; i++) if (x < points[i][0]) { const [a, u] = points[i - 1], [b, v] = points[i]; return u + ((v - u) * (x - a)) / (b - a); } return points.at(-1)![1]; };
/** Band pass whose centre may move; gain 1 at the centre. */
export function band() { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return (x: number, f: number, width: number) => { const w = (2 * Math.PI * Math.min(f, 15000)) / RATE, al = (Math.sin(w) * width) / (2 * f), y = (al * (x - x2) + 2 * Math.cos(w) * y1 - (1 - al) * y2) / (1 + al); x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; }
export function low(f: number) { const k = 1 - Math.exp((-2 * Math.PI * f) / RATE); let y = 0, z = 0; return (x: number) => { y += k * (x - y); z += k * (y - z); return z; }; }
export function add(m: Mix, s: Float32Array, at: number, gain: number, pan: number) { const o = Math.round(at * RATE), a = ((pan + 1) * Math.PI) / 4, gl = gain * Math.cos(a) * 1.2, gr = gain * Math.sin(a) * 1.2; for (let i = 0; i < s.length; i++) { const j = o + i; if (j < 0 || j >= m.l.length) continue; m.l[j] += s[i] * gl; m.r[j] += s[i] * gr; } }
/** Echo of house fronts (seconds, how much, side), and many small ones after them. */
export function room(m: Mix, { seconds, dull, taps, level }: { seconds: number; dull: number; taps: [number, number, number][]; level: number }): Mix {
  const n = m.l.length, out = { l: m.l.slice(), r: m.r.slice() }, len = [1687, 1931, 2293, 2647, 3041, 3499], lines = len.map((d) => new Float32Array(d)), fb = len.map((d) => 10 ** ((-3 * d) / RATE / seconds)), damp = len.map(() => low(dull)), at = len.map(() => 0), v = new Float64Array(6);
  for (const [d, g, p] of taps) { const a = low(dull), b = low(dull), k = Math.round(d * RATE); for (let i = k; i < n; i++) { out.l[i] += a(m.l[i - k]) * g * (1 - p); out.r[i] += b(m.r[i - k]) * g * (1 + p); } }
  for (let i = 0; i < n; i++) { let sum = 0; for (let j = 0; j < 6; j++) { v[j] = damp[j](lines[j][at[j]]); sum += v[j] / 3; } let L = 0, R = 0; for (let j = 0; j < 6; j++) { lines[j][at[j]] = (j % 2 ? m.r[i] : m.l[i]) + (v[j] - sum) * fb[j]; at[j] = (at[j] + 1) % len[j]; if (j % 2) R += v[j]; else L += v[j]; } out.l[i] += L * level; out.r[i] += R * level; }
  return out;
}
/** Soft limit, so that a few near voices do not decide how quiet all the others are. */
export function press(m: Mix, g: number) { for (const c of [m.l, m.r]) for (let i = 0; i < c.length; i++) c[i] = Math.tanh(c[i] * g); return m; }
export function wav(file: string, m: Mix) { const n = m.l.length, h = Buffer.alloc(44), d = Buffer.alloc(n * 4), s = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 32767); for (let i = 0; i < n; i++) { d.writeInt16LE(s(m.l[i]), i * 4); d.writeInt16LE(s(m.r[i]), i * 4 + 2); } h.write('RIFF'); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); fs.writeFileSync(file, Buffer.concat([h, d])); }
