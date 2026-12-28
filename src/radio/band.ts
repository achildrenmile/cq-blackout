// What is to be heard between two ends of a band, and how a receiver is tuned. Pure: no DOM, no sound. The picture (src/ui/receiver.ts) and the sound
// (src/audio/receiver.ts) both come from here, so the trace in the waterfall and the voice in the ear are always the same thing.
//
// 80 m follows the IARU Region 1 band plan (HF, November 2020): Morse below 3570 kHz, narrow data modes up to 3600, speech above, always lower sideband.
// The one frequency the story names is 3.643 MHz; all other signals are unnamed and invented. QO-100 follows its band plan: speech from 10489.650 to .850 MHz,
// the beacon in the middle at .750, upper sideband.
import type { Trace } from '../core/events.ts';

/** level: 0..1. text, dit: Morse. clips: recordings of others. wide, tones, symbol: Hz, number and seconds of a data mode. */
export type Station = { id: string; hz: number; level: number; clips?: string[] }
  & ({ kind: 'voice' } | { kind: 'carrier' } | { kind: 'cw'; text: string; dit: number } | { kind: 'mfsk' | 'fsk'; wide: number; tones: number; symbol: number } | { kind: 'psk'; wide: number; symbol: number });
export type StationKind = Station['kind'];
/** side: -1 lower, 1 upper sideband. target: the station that is looked for. */
export type Band = { from: number; to: number; start: number; speech: number; side: -1 | 1; target: string; noise: number; fading: number; statics: boolean; stations: Station[] };
export type BandId = 'shortwave' | 'satellite';
const kHz = 1e3, SAT = 10489e6;
export const PASS = [300, 2700]; // what the receiver lets through, Hz of sound
export const CLEAR = 80; // so many Hz off still sounds natural
/** speech: from here on the first hint (turn right) has done its work */
export const BANDS: Record<BandId, Band> = {
  shortwave: { from: 3500 * kHz, to: 3800 * kHz, start: 3570.5 * kHz, speech: 3600 * kHz, side: -1, target: 'wien', noise: 1, fading: 0.28, statics: true, stations: [
    { id: 'cw1', kind: 'cw', hz: 3569.9 * kHz, level: 0.55, text: 'CQ CQ CQ TEST K', dit: 0.066 },
    { id: 'cw2', kind: 'cw', hz: 3566.4 * kHz, level: 0.3, text: 'R R TNX UR RST 579 579 BK', dit: 0.05 },
    { id: 'cw3', kind: 'cw', hz: 3561.2 * kHz, level: 0.42, text: 'QRL? QRL?', dit: 0.08 },
    { id: 'cw4', kind: 'cw', hz: 3547.7 * kHz, level: 0.4, text: 'VVV VVV = 73 73 E E', dit: 0.06 },
    { id: 'data1', kind: 'mfsk', hz: 3579.4 * kHz, level: 0.4, wide: 50, tones: 8, symbol: 0.16 },
    { id: 'data2', kind: 'mfsk', hz: 3580.1 * kHz, level: 0.3, wide: 50, tones: 8, symbol: 0.16 },
    { id: 'data3', kind: 'fsk', hz: 3586.2 * kHz, level: 0.45, wide: 170, tones: 2, symbol: 0.022 },
    { id: 'far1', kind: 'voice', hz: 3618.4 * kHz, level: 0.26, clips: ['way-radio-0', 'door-3'] },
    { id: 'tune', kind: 'carrier', hz: 3629.1 * kHz, level: 0.3 },
    { id: 'wien', kind: 'voice', hz: 3643 * kHz, level: 0.9 },
    { id: 'far2', kind: 'voice', hz: 3657.7 * kHz, level: 0.22, clips: ['way-light-0', 'door-5'] },
    { id: 'far3', kind: 'voice', hz: 3713.2 * kHz, level: 0.25, clips: ['door-5', 'way-light-1'] },
  ] },
  satellite: { from: SAT + 640 * kHz, to: SAT + 860 * kHz, start: SAT + 748.8 * kHz, speech: SAT + 760 * kHz, side: 1, target: 'hamburg', noise: 0.45, fading: 0, statics: false, stations: [
    { id: 'beacon', kind: 'psk', hz: SAT + 750 * kHz, level: 0.5, wide: 400, symbol: 1 / 400 },
    { id: 'far1', kind: 'voice', hz: SAT + 703.3 * kHz, level: 0.3, clips: ['way-light-0', 'door-3'] },
    { id: 'far2', kind: 'voice', hz: SAT + 772.6 * kHz, level: 0.28, clips: ['way-radio-0', 'door-5'] },
    { id: 'hamburg', kind: 'voice', hz: SAT + 791.5 * kHz, level: 0.85 },
    { id: 'far3', kind: 'voice', hz: SAT + 826.1 * kHz, level: 0.25, clips: ['door-5', 'way-light-1'] },
  ] },
};
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const station = (band: Band, id: string) => band.stations.find((s) => s.id === id);
/** By how many Hz everything of a station sounds too high (+) or too low (-). A steady tone sounds at exactly this pitch. */
export const offset = (band: Band, dial: number, hz: number) => (band.side < 0 ? dial - hz : hz - dial);
/** 3643000 -> "3.643.00", like on the set in the room */
export function digits(hz: number) { const h = Math.round(hz / 10), k = Math.floor(h / 100) % 1000; return `${Math.floor(h / 1e5)}.${String(k).padStart(3, '0')}.${String(h % 100).padStart(2, '0')}`; }

// ---- how far one movement turns the dial: slowly it is fine enough for a voice, quickly it crosses the band ----
/** turns: part of a revolution, speed: revolutions per second */
export const knobHz = (turns: number, speed: number) => turns * 2400 * (1 + Math.min(14, 9 * Math.max(0, Math.abs(speed) - 0.45) ** 1.6));
/** notches of the mouse wheel, rate: notches per second */
export const wheelHz = (notches: number, rate: number) => notches * 60 * (1 + Math.min(24, (rate / 7) ** 2));
/** Hz per second after holding an arrow key for so many seconds */
export const holdHz = (held: number) => (held < 0.25 ? 0 : 250 + Math.min(24000, 900 * (held - 0.25) ** 3 * 4));

/** What is heard at a dial: { id, kind, off } of the strongest signal inside the passband, or null. */
export function heardAt(band: Band, dial: number) {
  let best: { id: string; kind: StationKind; off: number } | null = null, most = 0;
  for (const s of band.stations) {
    const off = offset(band, dial, s.hz), v = s.kind === 'voice', share = v ? clamp(1 - Math.abs(off) / 2300, 0, 1) : off > PASS[0] - 100 && off < PASS[1] + 100 ? 0.6 : 0;
    if (share * s.level > most) { most = share * s.level; best = { id: s.id, kind: s.kind, off }; }
  }
  return best;
}
export type Description = 'none' | 'cw' | 'carrier' | 'beacon' | 'digital' | 'foreign' | 'gap' | 'clear' | 'bitHigh' | 'bitLow' | 'high' | 'low';
/** Which entry of DESK.heard describes it. talking: is the station speaking at this moment? */
export function describe(band: Band, dial: number, talking = true): Description {
  const h = heardAt(band, dial); if (!h) return 'none';
  if (h.kind !== 'voice') return ({ cw: 'cw', carrier: 'carrier', psk: 'beacon' } as Partial<Record<StationKind, Description>>)[h.kind] ?? 'digital';
  if (h.id !== band.target) return 'foreign'; if (!talking) return 'gap';
  const far = Math.abs(h.off); return far <= CLEAR ? 'clear' : far < 320 ? (h.off > 0 ? 'bitHigh' : 'bitLow') : h.off > 0 ? 'high' : 'low';
}
/** What can be made out of a sentence at so many Hz beside the voice: more and more letters are missing. */
export function garble(text: string, off: number) {
  const miss = clamp((Math.abs(off) - CLEAR) / 420, 0, 1); if (!miss) return text;
  return [...text].map((c, i) => (/[\p{L}\d]/u.test(c) && ((i * 7919 + 31) % 101) / 101 < miss ? '·' : c)).join('');
}

export type Hint = ['high' | 'low', Band['side']] | ['far', 'left' | 'right'] | ['begin' | 'mark' | 'look'];
export type Tuning = ReturnType<typeof createTuning>;
/** The search for one station: moves the dial, says when the voice is clear, and knows when to help. */
export function createTuning(band: Band, { dial = band.start }: { dial?: number } = {}) {
  const want = station(band, band.target)!.hz; let moved = 0, calm = 0, near = 0, clear = false, helper: { from: number; k: number; seconds: number } | null = null, touched = false;
  const t = {
    band, dial, seconds: 0, get clear() { return clear; }, get off() { return offset(band, t.dial, want); }, get helping() { return !!helper; }, get touched() { return touched; },
    turn(hz: number) { if (!hz) return; touched = true; helper = null; const was = t.dial; t.dial = clamp(t.dial + hz, band.from, band.to); moved += Math.abs(t.dial - was); },
    /** Brings a frequency into the passband, in steps of 500 Hz between the round numbers: the last bit always stays for the ear. */
    jump(hz: number) { const mid = (PASS[0] + PASS[1]) / 2; t.turn(Math.floor((hz - band.side * mid) / 500) * 500 + 250 - t.dial); },
    /** Somebody turns for the player. */
    assist() { helper = { from: t.dial, k: 0, seconds: clamp(3 + Math.abs(want - t.dial) / 25000, 3, 6) }; },
    /** -> 'clear' once, when the voice has been natural for a moment. talking: a pause between two sentences does not count */
    update(dt: number, talking = true): 'clear' | null {
      if (clear) { t.dial += (want - t.dial) * (moved ? 0 : Math.min(1, dt * 5)); moved = 0; return null; } // clicks into place, but may be turned away again
      t.seconds += dt; const speed = moved / Math.max(dt, 1e-3); moved = 0;
      if (helper) { helper.k = Math.min(1, helper.k + dt / helper.seconds); t.dial = helper.from + (want - helper.from) * (1 - (1 - helper.k) ** 4); if (helper.k === 1) helper = null; }
      near = Math.abs(t.off) < 1600 ? near + dt : Math.max(0, near - dt * 2);
      calm = Math.abs(t.off) <= CLEAR && speed < 500 ? calm + (talking ? dt : 0) : 0;
      if (calm > 0.9) { clear = true; helper = null; return 'clear'; } return null;
    },
    /** Which hint to show: [name, variant?]. It gets plainer the longer it takes. */
    get hint(): Hint | null {
      if (clear || helper) return null; const off = t.off, s = t.seconds, to = want > t.dial ? 'right' : 'left';
      if (Math.abs(off) < 1600 && near > 7) return Math.abs(off) <= CLEAR ? null : [off > 0 ? 'high' : 'low', band.side];
      if (s < 14 && t.dial < band.speech) return ['begin']; if (s > 48) return ['mark']; if (Math.abs(off) > 9000) return ['far', to]; return ['look'];
    },
    get marked() { return t.seconds > 48; }, get offer() { return t.seconds > 30 && !helper && !clear; },
  };
  return t;
}

// ---- spectrum ----
export const HOP = 0.06, CELL = 75, CELLS = 42; // one line of the waterfall every 60 ms; a voice is stored in 42 cells of 75 Hz
function fft(re: Float32Array, im: Float32Array) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, h = len >> 1; for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < n; i += len) { const q = i + h, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[i] - x; im[q] = im[i] - y; re[i] += x; im[i] += y; } } }
}
/** Lines for the waterfall from the samples of a recording: Uint8Array, CELLS values per HOP. */
export function traceOf(data: Float32Array, rate: number) {
  const n = 1024, lines = Math.max(1, Math.ceil(data.length / rate / HOP)), sum = new Float32Array(lines * CELLS), re = new Float32Array(n), im = new Float32Array(n); let top = 1e-9;
  for (let l = 0; l < lines; l++) {
    const at = Math.round(l * HOP * rate); im.fill(0); for (let i = 0; i < n; i++) re[i] = (data[at + i] ?? 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)); fft(re, im);
    for (let i = 1; i < n / 2; i++) { const c = Math.floor(i * rate / n / CELL); if (c >= CELLS) break; const p = Math.sqrt(re[i] * re[i] + im[i] * im[i]) * (1 + c / 14); if (p > sum[l * CELLS + c]) sum[l * CELLS + c] = p; } // the upper part of a voice is weaker, but on the screen it counts as well
  }
  for (const v of sum) if (v > top) top = v;
  return Uint8Array.from(sum, (v) => 255 * clamp(1 + Math.log10(v / top + 1e-9) / 2.1, 0, 1));
}
/** A voice without a recording: syllables and three formants that wander. */
export const madeUp = (t: number, f: number) => { const beat = Math.max(0, Math.sin(t * 19) * 0.6 + Math.sin(t * 7.3) * 0.5 + 0.25); let v = 0; for (const [m, w, r] of [[480, 160, 2.1], [1350, 330, 1.3], [2350, 260, 1.7]]) v += Math.exp(-(((f - m - Math.sin(t * r) * w) / 190) ** 2)); return Math.min(1, v * beat); };
/** Is a part of { at, loop, seconds, parts } on the air at time now (ms)? -> { part, t } with t in seconds from the beginning, or null */
export function playing(trace: Trace | null | undefined, now: number) {
  if (!trace) return null; let t = (now - trace.at) / 1000; if (t < 0 || (trace.until && now > trace.until)) return null;
  if (trace.loop) t %= trace.seconds; else if (t > trace.seconds) return null;
  const part = trace.parts.find((p) => t >= p.at && t < p.at + p.seconds); return part ? { part, t } : null;
}
