// The cheering of day three: some hundred separate calls (Jaaa, Heee, Juhuu, Wooo, Bravooo), each with its own throat, pitch, length and distance, whistles, claps, and the echo of the houses. Computed, always the same, no recording and no AI voice.
//   node tools/sounds/cheering.ts cheer.wav && ffmpeg -i cheer.wav -af "treble=g=5:f=1300,volume=-13.64dB,alimiter=limit=0.5:level=disabled" -c:a libmp3lame -b:a 96k public/day3/town-cheers.mp3
import { RATE, add, band, lerp, low, mix, mono, press, rand, reseed, rnd, room, wav, white, type Mix } from './workshop.ts';
type V = [number, number, number, number]; const VOWEL: Record<string, V> = { i: [320, 2250, 2950, 3700], a: [880, 1380, 2650, 3600], e: [520, 1950, 2650, 3600], u: [380, 850, 2450, 3400], o: [560, 980, 2500, 3400] }, WIDTH = [110, 130, 190, 260], GAIN = [1, 0.8, 0.45, 0.28];
/** One piece of a call: seconds, from vowel, to vowel, pitch at its start, middle and end, h in front. */
type Part = { d: number; from: string; to: string; p: [number, number, number]; h?: boolean };
const long = () => rand(0.7, 1.7);
const WORDS: [number, () => Part[]][] = [
  [5, () => [{ d: long(), from: 'i', to: 'a', p: [0.85, 1.2, 0.72] }]], // Jaaa
  [2, () => [{ d: long(), from: 'e', to: 'e', p: [0.95, 1.2, 0.85], h: true }]], // Heee
  [3, () => [{ d: 0.24, from: 'i', to: 'u', p: [0.85, 0.95, 0.9] }, { d: rand(0.6, 1.1), from: 'u', to: 'u', p: [1.35, 1.5, 1.15], h: true }]], // Juhuu
  [2, () => [{ d: long(), from: 'u', to: 'o', p: [0.8, 1.35, 0.9] }]], // Wooo
  [2, () => Array.from({ length: 3 }, (): Part => ({ d: rand(0.24, 0.34), from: 'i', to: 'a', p: [1, 1.15, 0.85] }))], // Ja! Ja! Ja!
  [1, () => [{ d: 0.3, from: 'a', to: 'a', p: [0.9, 1, 1] }, { d: rand(0.6, 1), from: 'o', to: 'o', p: [1.2, 1.25, 0.85] }]], // Bravooo
];
const word = () => { let n = rnd() * 15; for (const [w, make] of WORDS) if ((n -= w) < 0) return make(); return WORDS[0][1](); };
/** A throat: harmonics shaped by four moving formants, rough as a shout is, with breath in it. tract: 1 man, 1.16 woman, 1.32 child. */
function call(parts: Part[], f0: number, tract: number): Float32Array {
  const out = mono(parts.reduce((s, p) => s + p.d + 0.05, 0.05)), filters = WIDTH.map(() => band()), harmonics = Math.min(40, Math.floor(9500 / f0)), amp = new Float32Array(harmonics + 1), vib = rand(4.5, 6.5), depth = rand(0.006, 0.02), rough = rand(0.15, 0.4), tilt = rand(0.35, 0.65); let phase = rnd(), jit = 0, shim = 0, at = 0.01;
  for (const part of parts) {
    const n = Math.floor(part.d * RATE), o = Math.floor(at * RATE), glide = part.from === part.to ? 0.02 : Math.min(0.1, part.d * 0.35), breathy = part.h ? 0.07 : 0, a = VOWEL[part.from], b = VOWEL[part.to]; let form = a;
    for (let i = 0; i < n; i++) {
      const t = i / RATE, k = t / part.d; jit += (white() * 0.03 - jit) * 0.006; shim += (white() - shim) * 0.012;
      const f = f0 * lerp([[0, part.p[0]], [0.28, part.p[1]], [0.65, part.p[1] * 0.97], [1, part.p[2]]], k) * (1 + jit * 4 + depth * Math.sin(2 * Math.PI * vib * t) * Math.min(1, t * 3)); phase += f / RATE;
      if (i % 48 === 0) { const g = Math.min(1, t / glide); form = a.map((v, j) => (v + (b[j] - v) * g) * tract) as V; for (let h = 1; h <= harmonics; h++) { const x = h * f; let e = 0.015; for (let j = 0; j < 4; j++) { const q = (x - form[j]) / (WIDTH[j] * tract); e += GAIN[j] / (1 + q * q); } amp[h] = x > 10000 ? 0 : (e + 0.03) * h ** -tilt; } }
      let s = 0; for (let h = 1; h <= harmonics; h++) if (amp[h]) s += amp[h] * Math.sin(2 * Math.PI * h * phase); s *= 1 + rough * shim * 6 + rough * 0.35 * Math.sin(Math.PI * phase);
      const w = white(); let air = 0; for (let j = 0; j < 4; j++) air += filters[j](w, form[j], WIDTH[j] * 2.2) * GAIN[j];
      const e = Math.min(1, Math.max(0, t - breathy) / 0.035) * Math.min(1, (part.d - t) / (part.d * 0.22 + 0.02)), hiss = breathy ? Math.min(1, t / 0.02) * Math.max(0, 1 - Math.max(0, t - breathy) / 0.05) : 0; if (o + i < out.length) out[o + i] += s * e * 0.8 + air * (e * 0.7 + hiss * 2.2);
    }
    at += part.d + (parts.length > 2 ? 0.05 : 0.02);
  }
  return out;
}
/** A man, a woman or a child calls something. */
function voice() { const who = rnd(); return who < 0.45 ? call(word(), rand(210, 330), rand(0.95, 1.05)) : who < 0.88 ? call(word(), rand(340, 520), rand(1.1, 1.2)) : call(word(), rand(500, 680), rand(1.26, 1.36)); }
function whistle(): Float32Array { const two = rnd() < 0.5, s = mono(two ? 0.75 : 0.95), f = rand(1900, 2400), b = band(); let p = 0; for (let i = 0; i < s.length; i++) { const k = i / s.length, hz = f * lerp(two ? [[0, 0.8], [0.25, 1.35], [0.4, 1.3], [0.45, 0.9], [0.7, 1.45], [1, 0.95]] : [[0, 0.75], [0.35, 1.5], [0.8, 1.45], [1, 1.1]], k); p += hz / RATE; s[i] = lerp(two ? [[0, 0], [0.05, 1], [0.38, 1], [0.42, 0], [0.46, 1], [0.85, 0.8], [1, 0]] : [[0, 0], [0.06, 1], [0.85, 0.8], [1, 0]], k) * (0.5 * Math.sin(2 * Math.PI * p) + b(white(), hz, 300) * 1.2); } return s; }
function clap(): Float32Array { const s = mono(0.09), f = rand(900, 1900), a = band(), b = band(), gaps = [0, rand(0.006, 0.011), rand(0.015, 0.022)]; for (let i = 0; i < s.length; i++) { const t = i / RATE; let e = 0; gaps.forEach((g, j) => { if (t >= g) e += [0.5, 0.6, 1][j] * Math.exp(-(t - g) / (j === 2 ? 0.014 : 0.003)); }); const w = white() * e; s[i] = a(w, f, f * 0.8) * 1.6 + b(w, f * 2.4, f * 1.6) * 0.6; } return s; }
/** far 0..1: weaker, duller, later. */
function place(m: Mix, s: Float32Array, at: number, gain: number, far: number, pan: number) { const lp = low(2000 + 10000 * (1 - far) ** 2); add(m, s.map((v) => lp(v)), at + far * 0.25, gain / (1 + 7 * far), pan); }
function cheer(SECONDS: number): Mix {
  const m = mix(SECONDS + 1.5), who = (at: number, far: number, gain: number) => place(m, voice(), at, gain, far, rand(-0.95, 0.95) * (0.5 + 0.5 * far));
  for (let i = 0; i < 26; i++) who(0.05 + rnd() ** 1.4 * 1.2, rand(0.1, 0.9), rand(0.6, 1)); // everybody at once
  for (let t = 0.6; t < SECONDS; t += rand(0.015, 0.075)) who(t, 0.45 + 0.55 * Math.sqrt(rnd()), rand(0.5, 1)); // the town
  for (let t = 0.9; t < SECONDS - 0.4; t += rand(0.12, 0.6)) who(t, rand(0.08, 0.4), rand(0.45, 0.85)); // the yard
  for (let i = 0; i < 6; i++) place(m, whistle(), i ? rand(1, SECONDS - 1) : 1.1, rand(0.25, 0.45), rand(0.1, 0.6), rand(-0.9, 0.9));
  for (let i = 0; i < 16; i++) { const from = rand(0.5, SECONDS - 2), to = from + rand(2, 5), every = rand(0.19, 0.29), far = rand(0.05, 0.6), pan = rand(-0.9, 0.9), g = rand(0.4, 0.8); for (let t = from; t < to && t < SECONDS; t += every * rand(0.93, 1.07)) place(m, clap(), t, 2.4 * g * rand(0.7, 1), far, pan); }
  return room(m, { seconds: 1.3, dull: 3200, level: 0.1, taps: [[0.13, 0.22, -0.6], [0.21, 0.18, 0.7], [0.37, 0.13, -0.4], [0.58, 0.09, 0.5]] });
}
/** Nothing below a voice, and a soft limit. */
function tidy(m: Mix) { for (const c of [m.l, m.r]) { const a = low(170); for (let i = 0; i < c.length; i++) c[i] -= a(c[i]); } return press(m, 1); }
// The first cheer, then a longer one; from START to END it goes round and round without a seam (TAPES in src/audio/day3-sounds.ts).
const JOIN = 10.5, SOFT = 0.9, START = 12, END = 32, n = Math.round(SOFT * RATE); reseed(7); const first = tidy(cheer(11.5)); reseed(8); const second = tidy(cheer(END - JOIN + 3)), out = mix(END + 0.2);
for (const c of ['l', 'r'] as const) {
  const j = JOIN * RATE, skip = 2 * RATE; for (let i = 0; i < out[c].length; i++) { const k = Math.min(1, Math.max(0, (i - j) / n)), a = i < j + n ? first[c][i] : 0, b = i >= j ? second[c][i - j + skip] : 0; out[c][i] = Math.min(1, i / 2000) * (a * Math.cos((k * Math.PI) / 2) + b * Math.sin((k * Math.PI) / 2)); }
  const s = START * RATE, e = END * RATE, was = out[c].slice(); for (let i = e - n; i < out[c].length; i++) { const k = Math.min(1, (i - e + n) / n); out[c][i] = was[i] * Math.cos((k * Math.PI) / 2) + was[i - e + s] * Math.sin((k * Math.PI) / 2); }
}
wav(process.argv[2], out);
