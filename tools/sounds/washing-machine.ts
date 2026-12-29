// The washing machine of day three: the slow drum. One run of 17 seconds that can be repeated, quiet at both ends. Computed, always the same, no recording.
//   node tools/sounds/washing-machine.ts wash.wav && ffmpeg -i wash.wav -c:a libmp3lame -b:a 80k public/day3/washing-machine.mp3
import { RATE, add, band, lerp, low, mix, mono, press, rand, reseed, rnd, room, wav, white, type Mix } from './workshop.ts';
const TAU = 2 * Math.PI;
/** Wet laundry falls from the top of the drum into the water. */
function flump(weight: number): Float32Array { const s = mono(0.5), a = low(130), b = low(420), f = rand(62, 80); let p = 0; for (let i = 0; i < s.length; i++) { const t = i / RATE, w = white(); p += (f * (1 + 0.5 * Math.exp(-t / 0.03))) / RATE; s[i] = weight * Math.min(1, t / 0.012) * (Math.sin(TAU * p) * 0.75 * Math.exp(-t / 0.07) + a(w) * 5 * Math.exp(-t / 0.1) + b(w) * 1.6 * Math.exp(-t / 0.05)); } return s; }
/** Water that is thrown about: a rush, and bubbles in it. */
function slosh(d: number, much: number): Float32Array {
  const s = mono(d), b1 = band(), b2 = band(), f = rand(520, 760); for (let i = 0; i < s.length; i++) { const k = i / s.length, e = Math.sin(Math.PI * k ** 0.6) ** 1.5, w = white(); s[i] = 1.5 * much * e * (b1(w, f * (1.5 - 0.7 * k), 420) * 0.9 + b2(w, 1900 - 700 * k, 1400) * 0.35); }
  for (let n = 0; n < (22 * d) / 0.4; n++) { const at = Math.floor(rnd() ** 0.8 * (s.length - 3000)), f0 = rand(350, 1500), dec = rand(0.006, 0.022), g = much * rand(0.05, 0.22); let p = 0; for (let i = 0; i < 2900; i++) { const t = i / RATE; p += (f0 * (1 + t * 9)) / RATE; s[at + i] += g * Math.sin(TAU * p) * Math.exp(-t / dec) * Math.min(1, t / 0.001); } }
  return s;
}
function click(g: number): Float32Array { const s = mono(0.08), b = band(), l = low(500); for (let i = 0; i < s.length; i++) { const t = i / RATE, w = white(); s[i] = g * (b(w, 2100, 900) * Math.exp(-t / 0.004) * 2 + l(w) * 3 * Math.exp(-t / 0.012)); } return s; }
/** A motor under a tub: hum of the coils, brushes, a belt. speed 0..1 at every moment. */
function motor(seconds: number, speed: (t: number) => number, f: number): Float32Array { const s = mono(seconds), dull = low(1500), brush = band(); let p = 0, q = 0; for (let i = 0; i < s.length; i++) { const t = i / RATE, v = speed(t); p += (f * v) / RATE; q += (f * v * 0.09) / RATE; const saw = 2 * (p % 1) - 1, hum = Math.sin(TAU * 100 * t) * 0.5 + Math.sin(TAU * 200 * t) * 0.3; s[i] = Math.min(1, v * 3) * (dull(saw * 0.3 + hum * 0.4) * (1 + 0.18 * Math.sin(TAU * q)) + brush(white(), Math.max(200, f * v * 2), 500) * 0.12); } return s; }
const inHouse = (m: Mix) => room(m, { seconds: 0.45, dull: 3800, level: 0.09, taps: [[0.011, 0.3, -0.4], [0.019, 0.25, 0.4]] });
function wash(): Mix {
  const m = mix(17), turn = (from: number, seconds: number, f: number, side: number) => {
    add(m, click(0.5), from - 0.12, 0.7, 0.1); add(m, motor(seconds + 0.9, (t) => lerp([[0, 0], [0.7, 1], [seconds, 0.97], [seconds + 0.8, 0]], t), f), from, 0.14, 0);
    for (let t = 0.55, n = 0; t < seconds + 0.25; t += 0.62, n++) { const w = (n % 2 ? 0.8 : 1) * (t > seconds - 0.2 ? 0.6 : 1); add(m, flump(w * rand(0.85, 1.05)), from + t + rand(-0.02, 0.02), 0.75, 0.12 * side); add(m, slosh(rand(0.36, 0.48), w * rand(0.8, 1.1)), from + t + 0.05, 0.75, 0.3 * side); add(m, slosh(0.3, 0.35), from + t + 0.36, 0.55, -0.3 * side); }
  };
  turn(0.25, 6.2, 285, 1); add(m, slosh(0.9, 0.55), 6.9, 0.7, -0.1); add(m, slosh(0.6, 0.25), 7.7, 0.6, 0.2); turn(8.9, 6.2, 262, -1); add(m, slosh(0.9, 0.5), 15.5, 0.7, 0.1); return inHouse(m);
}
reseed(5); wav(process.argv[2], press(wash(), 0.6));
