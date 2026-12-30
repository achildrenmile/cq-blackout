// The sounds of day two, all made with Web Audio like those in audio.ts; that file only lends its graph (plug()), so they follow both volume sliders' master, the limiter and the silence while the player speaks himself.
// SOUNDS says how each one is made, createSoundboard() starts, places and ends them. When they are heard is decided in day2-cues.ts. Random numbers only colour the sound.
import type { Point, Stand } from '../core/events.ts';

/** Where the sounds are plugged in. outside: dulled by the walls when the player is indoors. room: in the same rooms as he. radio: the small speaker, silent while he holds the key. */
export type Plug = { ctx: BaseAudioContext; white: AudioBuffer; outside: AudioNode; room: AudioNode; radio: AudioNode };
export type Recipe = {
  to: 'outside' | 'room' | 'radio';
  /** Seconds. A loop goes on until it is stopped; there it is only the time between two calls of more(). */ length: number; loop?: true;
  /** How loud, set by measuring (tools/dev/day2-sounds.ts). */ level: number;
  /** Soft start and end in seconds. */ rise?: number; fall?: number;
  /** Metres at which it is as loud as `level`; further away it gets quieter. */ near?: number;
  /** The loops step back while this is heard: from second, to second, how much is left. */ dip?: [from: number, to: number, left: number];
  /** Everything that sounds from the start on. Times are in seconds of the context, `t` is the first moment. A loop may give back what follows its level besides the loudness. */ make?(k: Kit, t: number): void | ((level: number) => void);
  /** Loops: the single sounds of the next `length` seconds. */ more?(k: Kit, t: number): void;
};
type Osc = { type?: OscillatorType; from?: number; seconds?: number };
type Puff = { type?: BiquadFilterType; f: number; q?: number; level: number; attack?: number; decay: number; to?: AudioNode };
export type Kit = ReturnType<typeof kit>;

const AHEAD = 1 /* second */, clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** The parts a sound is built of. Whatever makes a tone is noted, so that it can be ended early. */
function kit({ ctx, white }: Plug, out: AudioNode, random: () => number) {
  let waiting: { t: number; does: () => void }[] = [], over = false; const sources = new Set<AudioScheduledSourceNode>(), rand = (a: number, b: number) => a + random() * (b - a), pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];
  /** What begins later is only built shortly before: a phone has to compute every node that exists. */
  const later = (t: number, does: () => void) => { if (t < ctx.currentTime + AHEAD) does(); else waiting.push({ t, does }); };
  /** Every tick. What was missed because the page stood still is left out. */
  function due() { const now = ctx.currentTime, next = waiting.filter((w) => w.t < now + AHEAD); if (!next.length) return; waiting = waiting.filter((w) => w.t >= now + AHEAD); for (const w of next) if (w.t > now) w.does(); }
  const gain = (value: number, to: AudioNode | AudioParam = out) => { const g = ctx.createGain(); g.gain.value = value; g.connect(to as AudioNode); return g; };
  const filter = (type: BiquadFilterType, f: number, q = 0.7, to: AudioNode = out) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  function run(s: AudioScheduledSourceNode, from: number, seconds: number | undefined, parts: AudioNode[] = [], begin = () => s.start(from)) { sources.add(s); begin(); if (seconds !== undefined) s.stop(from + seconds); s.onended = () => { sources.delete(s); for (const n of [s, ...parts]) n.disconnect(); }; }
  function noise(to: AudioNode, { rate = 1, from = ctx.currentTime, seconds, parts }: { rate?: number; from?: number; seconds?: number; parts?: AudioNode[] } = {}) {
    const s = ctx.createBufferSource(); s.buffer = white; s.loop = true; s.playbackRate.value = rate; s.connect(to); run(s, from, seconds, parts, () => s.start(from, random() * 3)); return s;
  }
  function osc(f: number, to: AudioNode | AudioParam, { type = 'sine', from = ctx.currentTime, seconds }: Osc = {}, parts?: AudioNode[]) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, from); o.connect(to as AudioNode); run(o, from, seconds, parts); return o; }
  /** A slow or fast movement of a value around where it stands. */
  const sway = (hz: number, depth: number, param: AudioParam, o?: Osc) => osc(hz, gain(depth, param), o);
  /** Up and away again, from silence to silence. */
  function env(t: number, level: number, attack: number, decay: number, to: AudioNode = out) { const g = gain(0, to); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + attack); g.gain.exponentialRampToValueAtTime(level * 0.001, t + attack + decay); g.gain.linearRampToValueAtTime(0, t + attack + decay + 0.01); return g; }
  function puff(t: number, { type = 'bandpass', f, q = 1, level, attack = 0.003, decay, to = out }: Puff) { later(t, () => { const g = env(t, level, attack, decay, to), b = filter(type, f, q, g); noise(b, { from: t, seconds: attack + decay + 0.03, parts: [b, g] }); }); }
  /** A tone with soft edges; to: it glides there. */
  function tone(t: number, f: number, seconds: number, { level, to = f, type = 'sine', into = out, edge = 0.012 }: { level: number; to?: number; type?: OscillatorType; into?: AudioNode; edge?: number }) { later(t, () => {
    const g = gain(0, into); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + edge); g.gain.setValueAtTime(level, t + Math.max(edge, seconds - edge)); g.gain.linearRampToValueAtTime(0, t + Math.max(edge, seconds - edge) + edge);
    const o = osc(f, g, { type, from: t, seconds: seconds + edge + 0.02 }, [g]); if (to !== f) o.frequency.linearRampToValueAtTime(to, t + seconds);
  }); }
  /** Something struck: it rings and is gone. */
  function ring(t: number, f: number, decay: number, level: number, to: AudioNode = out) { later(t, () => { const g = env(t, level, 0.002, decay, to); osc(f, g, { from: t, seconds: decay + 0.03 }, [g]); }); }
  /** An engine: beats per second, moved by the caller. g: its loudness. */
  function engine(beats: number, dull: number, o: Osc & { rattle?: number } = {}) {
    const g = gain(1), box = filter('lowpass', dull, 0.6, g), low = osc(beats, gain(0.55, box), { type: 'sawtooth', ...o }), high = osc(beats * 2.01, gain(0.3, box), { type: 'square', ...o }), beat = gain(0.5, box), air = filter('bandpass', 240, 0.7, beat); noise(air, { from: o.from, seconds: o.seconds });
    const knock = osc(beats, gain(0.5, beat.gain), { type: 'sawtooth', ...o }), all = [low.frequency, high.frequency, knock.frequency], times = [1, 2.01, 1];
    if (o.rattle) { const hard = gain(o.rattle, box), gate = filter('bandpass', 1300, 0.8, hard); noise(gate, { from: o.from, seconds: o.seconds }); const r = osc(beats, gain(o.rattle, hard.gain), { type: 'sawtooth', ...o }); all.push(r.frequency); times.push(1); }
    return { g, box, /** To so many beats, reached at that moment. */ to(value: number, at: number) { all.forEach((p, i) => p.linearRampToValueAtTime(value * times[i], at)); } };
  }
  /** Somebody talks, and not one word of it can be understood: a voice of three moving resonances without any speech behind it. */
  function mumble(t: number, seconds: number, pitch: number, level: number, to: AudioNode = out) { later(t, () => {
    const g = gain(0, to), parts: AudioNode[] = [g], throat = gain(1, g); parts.push(throat); const [a, b] = [[400, 5, 1], [1300, 7, 0.7]].map(([f, q, l]) => { const v = gain(l, throat), r = filter('bandpass', f, q, v); parts.push(v, r); return r; });
    const cords = gain(1, a); cords.connect(b); parts.push(cords); const o = osc(pitch, cords, { type: 'sawtooth', from: t, seconds: seconds + 0.1 }, parts);
    for (let at = t; at < t + seconds - 0.1;) {
      const d = rand(0.09, 0.21), l = level * rand(0.55, 1); g.gain.setTargetAtTime(l, at, 0.018); g.gain.setTargetAtTime(random() < 0.22 ? 0 : l * 0.2, at + d * 0.7, 0.022);
      a.frequency.setTargetAtTime(rand(280, 780), at, 0.03); b.frequency.setTargetAtTime(rand(850, 2300), at, 0.03); o.frequency.setTargetAtTime(pitch * (rand(0.92, 1.16) - 0.1 * ((at - t) / seconds)), at, 0.06); at += d + (random() < 0.1 ? rand(0.12, 0.3) : 0);
    }
    g.gain.setTargetAtTime(0, t + seconds - 0.08, 0.02);
  }); }
  return { ctx, out, random, rand, pick, gain, filter, noise, osc, sway, env, puff, tone, ring, engine, mumble, later, run, due, /** It is being stopped, nothing may begin any more. */ get over() { return over; }, get size() { return sources.size; }, stop(at: number, last = false) { over ||= last; waiting = waiting.filter((w) => w.t < at); for (const s of sources) try { s.stop(at); } catch { /* never started */ } } };
}

/** Two horns side by side, a little apart. The same moment is played outside and through the radio. */
function horn(k: Kit, t: number, to: AudioNode) {
  const g = k.gain(0, to); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.09); g.gain.setValueAtTime(1, t + 1.25); g.gain.linearRampToValueAtTime(0, t + 1.6);
  for (const [f, l] of [[233, 0.4], [294, 0.35], [349, 0.22]]) { const o = k.osc(f * 0.97, k.gain(l, g), { type: 'sawtooth', from: t, seconds: 1.7 }); o.frequency.linearRampToValueAtTime(f, t + 0.12); o.frequency.setValueAtTime(f, t + 1.25); o.frequency.linearRampToValueAtTime(f * 0.96, t + 1.6); }
}
export const thud = (k: Kit, t: number, level: number, f = 110, decay = 0.25) => k.puff(t, { type: 'lowpass', f, q: 1.2, level, attack: 0.006, decay });
/** Leather and wool, boots on boards. */
const boot = (k: Kit, t: number, level: number) => { k.puff(t, { type: 'lowpass', f: k.rand(170, 260), q: 1.2, level, attack: 0.005, decay: 0.09 }); k.puff(t + 0.01, { f: k.rand(900, 1500), level: level * 0.25, attack: 0.004, decay: 0.05 }); };
/** Thunder and the slope: noise so deep that a phone would give nothing back, so a quiet second layer lies above it. */
function deep(k: Kit, seconds: number, low: number, high: number) {
  const g = k.gain(0), shake = k.gain(1, g), body = k.filter('lowpass', low, 0.8, k.gain(1.3, shake)), upper = k.filter('bandpass', high, 0.7, k.gain(0.75, shake)); k.noise(body, { rate: 0.45, seconds }); k.noise(upper, { rate: 0.6, seconds });
  for (const [hz, d] of [[1.7, 0.16], [3.1, 0.12], [0.43, 0.14]]) k.sway(hz, d, shake.gain, { seconds }); // it rolls
  return { g, body, upper };
}

/** A tree that gives way, a long way off: the fibres tear one by one, faster and faster, the trunk snaps, the crown sweeps down. falls: false, it only cracks and stays leaning. */
function timber(k: Kit, t: number, level: number, falls: boolean, to: AudioNode) {
  let at = t, gap = k.rand(0.2, 0.28); for (let i = falls ? 2 : 0; i < 6; i++) { const l = level * (0.18 + 0.07 * i) * k.rand(0.7, 1.1); k.puff(at, { f: k.rand(900, 1900), q: 1.6, level: l, attack: 0.001, decay: k.rand(0.03, 0.07), to }); if (!falls) k.puff(at, { type: 'lowpass', f: 420, level: l * 0.5, attack: 0.002, decay: 0.06, to }); at += gap; gap *= 0.72; }
  k.puff(at, { f: 1150, q: 0.7, level: level * 1.1, attack: 0.001, decay: 0.16, to }); k.puff(at, { type: 'lowpass', f: 300, q: 1.1, level, attack: 0.003, decay: 0.3, to }); for (let i = falls ? 2 : 0; i < 4; i++) k.puff(at + k.rand(0.05, 0.35), { f: k.rand(1100, 2300), q: 2, level: level * k.rand(0.1, 0.3), attack: 0.001, decay: 0.04, to });
  if (falls) { k.puff(at + 0.15, { f: 950, q: 0.5, level: level * 0.42, attack: 0.75, decay: 0.7, to }); k.puff(at + 1.05, { type: 'lowpass', f: 170, q: 1.1, level: level * 1.2, attack: 0.008, decay: 0.5, to }); }
}
/** Water over stones, and how the flood grows in it: from, to, within so many seconds. */
function stream(k: Kit, t: number, clear: number, from: number, to: number, seconds: number) {
  const run = k.gain(clear), bed = k.filter('bandpass', 1050, 0.6, run); k.noise(bed); k.sway(0.37, 180, bed.frequency); k.sway(0.9, 0.05, run.gain);
  const flood = k.gain(from), low = k.filter('lowpass', 260, 0.7, flood); k.noise(low, { rate: 0.7 }); flood.gain.setValueAtTime(from, t + 3); flood.gain.linearRampToValueAtTime(to, t + seconds); k.sway(0.55, 0.1, run.gain); low.frequency.setValueAtTime(260, t + 3); low.frequency.linearRampToValueAtTime(420, t + seconds);
}

const recipes = {
  // ---- morning
  /** Two rooms away somebody has left a receiver on. */
  'far-radio': { to: 'room', loop: true, length: 7, level: 0.513, rise: 1.5, near: 7,
    make(k) { const wall = k.filter('lowpass', 1100, 0.6), hiss = k.gain(0.16, wall); k.noise(k.filter('highpass', 380, 0.6, hiss)); k.sway(0.19, 0.04, hiss.gain); k.sway(0.47, 0.02, hiss.gain); },
    more(k, t) { if (k.random() < 0.75) { const at = t + k.rand(0.5, 2.5), d = k.rand(1.2, 3), wall = k.filter('lowpass', 900, 0.7); k.mumble(at, d, k.pick([105, 125, 190]), 0.4, wall); k.puff(at + d + 0.05, { type: 'highpass', f: 500, level: 0.12, attack: 0.004, decay: 0.09, to: wall }); } } },
  /** Snow melts on the roof: three places where it drips, each with its own note. */
  'roof-drops': { to: 'room', loop: true, length: 4, level: 0.505, rise: 0.6, near: 9,
    more(k, t) { [[0.62, 1250, 0.3], [1.45, 860, 0.42], [2.3, 1580, 0.2]].forEach(([every, f, l]) => { for (let at = t + k.rand(0, every); at < t + 4; at += every * k.rand(0.75, 1.3)) { const v = l * k.rand(0.55, 1), p = f * k.rand(0.94, 1.07); k.puff(at, { f: 2600, q: 0.8, level: v * 0.45, attack: 0.001, decay: 0.018 }); const g = k.env(at + 0.012, v, 0.004, 0.07); k.osc(p, g, { from: at + 0.012, seconds: 0.12 }, [g]).frequency.exponentialRampToValueAtTime(p * 1.6, at + 0.07); } }); } },
  /** One blackbird before all others: a few slow flute notes, a quick thin end, a long pause. */
  blackbird: { to: 'room', loop: true, length: 5.5, level: 0.0711, rise: 0.05, near: 22,
    more(k, t) {
      const g = k.filter('lowpass', 5200, 0.5); let at = t + k.rand(0.2, 0.7); const base = k.pick([1750, 1950, 2150]);
      for (let i = 0, n = 4 + Math.floor(k.random() * 3); i < n; i++) { const d = k.rand(0.13, 0.3), f = base * k.pick([0.84, 1, 1.12, 1.26, 1.5]); k.tone(at, f, d, { level: k.rand(0.3, 0.5), to: f * k.rand(0.9, 1.12), into: g, edge: 0.03 }); if (k.random() < 0.35) k.tone(at + d * 0.5, f * 1.5, d * 0.45, { level: 0.14, into: g, edge: 0.02 }); at += d + k.rand(0.03, 0.11); }
      for (let i = 0, n = 4 + Math.floor(k.random() * 4); i < n; i++) { const f = k.rand(3400, 4900); k.tone(at, f, 0.035, { level: k.rand(0.06, 0.13), to: f * k.rand(0.8, 1.2), into: g, edge: 0.01 }); at += k.rand(0.045, 0.08); }
    } },
  /** The box on the hill gets its battery back: a click, something charges, two relays, two small notes. */
  'node-wakes': { to: 'outside', length: 3, level: 0.554, near: 4, fall: 0.3,
    make(k, t) {
      k.puff(t + 0.02, { f: 2600, q: 4, level: 0.7, attack: 0.001, decay: 0.03 }); const hum = k.gain(0); hum.gain.setValueAtTime(0, t + 0.1); hum.gain.linearRampToValueAtTime(0.09, t + 0.9); hum.gain.linearRampToValueAtTime(0.02, t + 2.8);
      const o = k.osc(190, k.filter('lowpass', 1500, 0.7, hum), { type: 'triangle', from: t + 0.1, seconds: 2.9 }); o.frequency.exponentialRampToValueAtTime(760, t + 1.4);
      for (const at of [0.75, 1.15]) { k.puff(t + at, { f: 1900, q: 6, level: 0.55, attack: 0.001, decay: 0.025 }); thud(k, t + at, 0.2, 260, 0.05); } k.tone(t + 1.75, 660, 0.11, { level: 0.24 }); k.tone(t + 1.95, 990, 0.2, { level: 0.22 });
    } },
  /** "Alles piepst": half the town has been waiting, and now every message comes at once. */
  'mesh-storm': { to: 'outside', length: 7.6, /* the pauses are drawn by lot: the longest row still ends in time */ level: 0.446, near: 5, fall: 0.6,
    make(k, t) {
      const g = k.filter('lowpass', 3600, 0.6); let at = t + 0.05;
      for (let i = 0; i < 34; i++) { // dense in the middle
        const l = k.rand(0.08, 0.26), kind = k.random(); if (kind < 0.45) k.tone(at, k.pick([784, 880, 1000, 1175, 1320]), 0.08, { level: l, into: g }); else if (kind < 0.8) { const f = k.pick([660, 880, 990]); k.tone(at, f, 0.07, { level: l, into: g }); k.tone(at + 0.1, f * 1.5, 0.1, { level: l, into: g }); } else for (let j = 0; j < 4; j++) k.tone(at + j * 0.05, 800, 0.045, { level: l * 0.6, to: 1700, into: g, edge: 0.005 });
        at += i < 4 ? 0.42 - i * 0.07 : i < 26 ? k.rand(0.06, 0.2) : 0.14 + (i - 26) * 0.07;
      }
    } },
  /** The generator loses its breath and finds it again. Lies over the hum that is always there. */
  'generator-stumble': { to: 'outside', length: 3.6, level: 0.375, near: 11, rise: 0.25, fall: 0.7,
    make(k, t) {
      const e = k.engine(25, 420, { from: t, seconds: 3.6 }); e.to(25, t + 0.5); e.to(11, t + 1.05); e.to(8, t + 1.5); e.to(31, t + 2.2); e.to(25, t + 2.9);
      const g = e.g.gain; g.setValueAtTime(0.7, t); g.linearRampToValueAtTime(0.8, t + 0.6); g.linearRampToValueAtTime(0.12, t + 0.75); g.linearRampToValueAtTime(0.8, t + 0.9); g.linearRampToValueAtTime(0.08, t + 1.15); g.setValueAtTime(0.08, t + 1.38); g.linearRampToValueAtTime(1, t + 1.6); g.linearRampToValueAtTime(0.6, t + 3);
      for (const at of [0.7, 1.12, 1.44]) k.puff(t + at, { f: 380, q: 1, level: 0.8, attack: 0.01, decay: 0.12 });
    } },
  // ---- midday
  /** It coughs three times and is off. What else is heard outside steps back for a moment, so that the silence is felt. */
  'generator-stop': { to: 'outside', length: 1.7, level: 0.488, near: 11, fall: 0.06, dip: [0.6, 6, 0.12],
    make(k, t) { const e = k.engine(24, 420, { from: t, seconds: 1.3 }); e.to(17, t + 0.45); e.to(6, t + 1.15); const g = e.g.gain; g.setValueAtTime(0.7, t); for (const [at, v] of [[0.35, 0.8], [0.45, 0.2], [0.55, 0.8], [0.72, 0.12], [0.85, 0.6], [1.1, 0.35], [1.16, 0]]) g.linearRampToValueAtTime(v, t + at); thud(k, t + 1.18, 0.8, 190, 0.16); k.puff(t + 1.2, { f: 1500, q: 5, level: 0.16, attack: 0.001, decay: 0.05 }); } },
  /** Cranked, caught, too fast at first, then back at its work. */
  'generator-start': { to: 'outside', length: 4.6, level: 0.358, near: 11, fall: 1.4,
    make(k, t) {
      for (let i = 0; i < 6; i++) { thud(k, t + 0.05 + i * 0.19, 0.6, 300, 0.09); k.puff(t + 0.1 + i * 0.19, { f: 700, q: 2, level: 0.22, attack: 0.02, decay: 0.08 }); }
      const e = k.engine(7, 480, { from: t + 1.2, seconds: 3.4 }); e.to(12, t + 1.6); e.to(33, t + 2.3); e.to(24, t + 2.9); e.to(25, t + 4.5); const g = e.g.gain; g.setValueAtTime(0, t); g.setValueAtTime(0, t + 1.2); g.linearRampToValueAtTime(0.7, t + 1.35); g.linearRampToValueAtTime(1, t + 2.2); g.linearRampToValueAtTime(0.65, t + 3);
    } },
  /** Many people on the street, too far away for a single word. Now and then a wheel squeaks. */
  crowd: { to: 'outside', loop: true, length: 3, level: 0.406, rise: 2.5, near: 26,
    make(k) { const g = k.gain(0.3); k.noise(k.filter('bandpass', 480, 0.9, g), { rate: 0.8 }); k.sway(0.27, 0.1, g.gain); k.sway(0.61, 0.07, g.gain); },
    more(k, t) {
      const far = k.filter('lowpass', 1300, 0.6); for (let i = 0; i < 5; i++) k.mumble(t + k.rand(0, 2), k.rand(0.7, 2), k.pick([98, 115, 132, 188, 215, 245]) * k.rand(0.95, 1.05), k.rand(0.22, 0.5), far);
      for (let i = 0; i < 9; i++) k.puff(t + k.rand(0, 3), { type: 'lowpass', f: k.rand(300, 520), level: k.rand(0.1, 0.24), attack: 0.01, decay: 0.07 });
      if (k.random() < 0.4) { const at = t + k.rand(0, 1.5); for (let i = 0; i < 3; i++) k.tone(at + i * 0.42, 1500, 0.16, { level: 0.03, to: 1780, into: far, edge: 0.05 }); }
    } },
  /** Down the street, a change of gear, slower and slower, and it stands with its engine running. */
  'truck-comes': { to: 'outside', length: 14, level: 0.398, near: 14, rise: 1.5, fall: 1.2,
    make(k, t) {
      const e = k.engine(40, 160, { from: t, seconds: 14, rattle: 0.35 }), g = e.g.gain, d = e.box.frequency; g.setValueAtTime(0.06, t); g.exponentialRampToValueAtTime(0.3, t + 4.6); g.linearRampToValueAtTime(0.18, t + 5); g.exponentialRampToValueAtTime(0.9, t + 9); g.linearRampToValueAtTime(0.6, t + 11);
      d.setValueAtTime(160, t); d.exponentialRampToValueAtTime(950, t + 9); d.linearRampToValueAtTime(620, t + 11); e.to(58, t + 4.4); e.to(38, t + 5); e.to(50, t + 7.6); e.to(26, t + 10.4); e.to(22, t + 11);
      const road = k.gain(0), wet = k.filter('bandpass', 520, 0.6, road); k.noise(wet, { from: t, seconds: 11 }); road.gain.setValueAtTime(0, t); road.gain.linearRampToValueAtTime(0.4, t + 8.4); road.gain.linearRampToValueAtTime(0, t + 10.8);
      k.puff(t + 10.6, { type: 'highpass', f: 1800, q: 0.5, level: 0.2, attack: 0.04, decay: 0.5 });
    } },
  'truck-idle': { to: 'outside', loop: true, length: 5, level: 0.127, rise: 1.2, near: 14, make(k) { const e = k.engine(22, 620, { rattle: 0.35 }); k.sway(0.4, 0.06, e.g.gain); k.sway(5.5, 0.07, e.g.gain); }, more(k, t) { if (k.random() < 0.3) k.puff(t + k.rand(0, 4), { f: 900, q: 3, level: 0.12, attack: 0.02, decay: 0.12 }); } },
  /** The warning tone while it goes backwards. */
  'truck-reverse': { to: 'outside', length: 6.4, level: 0.159, near: 14, rise: 0.3, fall: 0.5, make(k, t) { const e = k.engine(27, 560, { from: t, seconds: 6.4, rattle: 0.35 }); e.to(31, t + 1.5); e.to(24, t + 6); const g = k.filter('lowpass', 2600, 0.6); for (let i = 0; i < 6; i++) k.tone(t + 0.3 + i, 1050, 0.45, { level: 0.2, type: 'triangle', into: g, edge: 0.025 }); } },
  /** Pressed air: one long breath, a knock, a short one. */
  'air-brake': { to: 'outside', length: 1.8, level: 0.329, near: 14, make(k, t) { k.puff(t + 0.02, { type: 'highpass', f: 1500, q: 0.5, level: 0.55, attack: 0.05, decay: 0.8 }); thud(k, t + 0.75, 0.7, 170, 0.15); k.puff(t + 0.95, { type: 'highpass', f: 2100, q: 0.5, level: 0.32, attack: 0.03, decay: 0.35 }); } },
  horn: { to: 'outside', length: 1.8, level: 0.346, near: 14, make(k, t) { horn(k, t, k.filter('lowpass', 1500, 0.7)); } },
  /** The same, small and scratchy out of the CB set. */
  'horn-radio': { to: 'radio', length: 2.1, level: 0.555, make(k, t) { const rough = k.gain(0.65), box = k.filter('bandpass', 1500, 1.3, rough), air = k.gain(0.07); horn(k, t, box); k.noise(air, { from: t, seconds: 1.85 }); k.sway(23, 0.35, rough.gain, { from: t, seconds: 1.7 }); k.puff(t + 1.86, { type: 'highpass', f: 500, level: 0.14, attack: 0.004, decay: 0.09 }); } },
  /** Diesel runs through a thick hose, the pump hums. */
  'hose-pump': { to: 'outside', loop: true, length: 3, level: 0.173, rise: 0.35, near: 6,
    make(k) { const pump = k.gain(0.28, k.filter('lowpass', 420, 0.8)); k.osc(49, pump, { type: 'sawtooth' }); k.osc(98.6, pump, { type: 'triangle' }); k.sway(7.3, 0.05, pump.gain); const flow = k.gain(0.5), pipe = k.filter('bandpass', 430, 2.2, flow); k.noise(pipe, { rate: 0.8 }); k.sway(1.9, 110, pipe.frequency); k.sway(3.3, 70, pipe.frequency); k.sway(0.8, 0.14, flow.gain); },
    more(k, t) { for (let i = 0; i < 9; i++) { const at = t + k.rand(0, 2.8), f = k.rand(170, 420); k.tone(at, f, k.rand(0.04, 0.09), { level: k.rand(0.05, 0.13), to: f * k.rand(1.2, 1.7), edge: 0.012 }); } } },
  // ---- afternoon
  /** Three press the key at once: on FM that is a howl with scraps of voices in it. */
  'pmr-babble': { to: 'radio', length: 5.4, level: 0.902, fall: 0.05,
    make(k, t) {
      const air = k.gain(0.05); k.noise(air, { from: t, seconds: 5.2 }); [[122, 0], [208, 0.35], [96, 0.8]].forEach(([pitch, late], i) => { const g = k.gain(1); for (let at = 0; at < 5; at += 0.13) g.gain.setTargetAtTime(k.random() < 0.42 ? 0.12 : 1, t + at, 0.012); k.mumble(t + late, 4.9 - late - i * 0.35, pitch, 0.55, g); });
      const howl = k.gain(0), o = k.osc(1150, howl, { from: t + 0.3, seconds: 4.5 }); for (let at = 0.35; at < 4.6; at += k.rand(0.18, 0.5)) { howl.gain.setTargetAtTime(k.random() < 0.5 ? k.rand(0.04, 0.1) : 0, t + at, 0.02); o.frequency.setTargetAtTime(k.rand(700, 1700), t + at, 0.05); } howl.gain.setTargetAtTime(0, t + 4.6, 0.02);
      k.puff(t + 5.12, { type: 'highpass', f: 500, level: 0.22, attack: 0.004, decay: 0.12 });
    } },
  /** "Wumm": a layer in the snow gives way, felt more than heard, then it settles. */
  'far-thump': { to: 'outside', length: 4.2, level: 0.566, fall: 0.8, dip: [0, 3.5, 0.4],
    make(k, t) { const g = k.env(t + 0.05, 0.75, 0.035, 1.1); k.osc(74, g, { from: t, seconds: 1.4 }).frequency.exponentialRampToValueAtTime(36, t + 0.5); const h = k.env(t + 0.05, 0.3, 0.04, 0.7); k.osc(230, h, { type: 'triangle', from: t, seconds: 1 }).frequency.exponentialRampToValueAtTime(105, t + 0.6); /* this layer is for small speakers */ k.puff(t + 0.05, { type: 'lowpass', f: 380, q: 0.8, level: 0.9, attack: 0.05, decay: 0.9 }); k.puff(t + 0.45, { type: 'lowpass', f: 520, q: 0.5, level: 0.09, attack: 0.5, decay: 2.6 }); } },
  /** Clear water at first; more and more of it, brown and heavy. */
  brook: { to: 'outside', loop: true, length: 3, level: 0.384, rise: 1.5, near: 40,
    make(k, t) { stream(k, t, 0.3, 0.04, 1, 18); },
    more(k, t) { for (let i = 0; i < 12; i++) { const at = t + k.rand(0, 2.9), f = k.rand(380, 950); k.tone(at, f, k.rand(0.03, 0.07), { level: k.rand(0.03, 0.09), to: f * k.rand(1.15, 1.5), edge: 0.01 }); } if (k.random() < 0.5) thud(k, t + k.rand(0.2, 2.6), 0.22, 140, 0.18); } },
  /** Spring: the brook is high already, and it soon roars. */
  'brook-high': { to: 'outside', loop: true, length: 3, level: 0.42, rise: 1.5, near: 40,
    make(k, t) { stream(k, t, 0.4, 0.3, 1.1, 10); },
    more(k, t) { for (let i = 0; i < 9; i++) { const at = t + k.rand(0, 2.9), f = k.rand(330, 800); k.tone(at, f, k.rand(0.03, 0.07), { level: k.rand(0.03, 0.08), to: f * k.rand(1.15, 1.5), edge: 0.01 }); } for (let i = 0; i < 2; i++) thud(k, t + k.rand(0.2, 2.6), 0.26, 140, 0.18); } },
  /** Autumn: behind the house a tree cracks, sharp and close to breaking, and the slope gives it back twice. It does not fall yet, it leans. */
  'tree-cracks': { to: 'outside', length: 3.6, level: 1.1, fall: 0.5, dip: [0, 3.5, 0.5],
    make(k, t) {
      const near = k.filter('lowpass', 6500, 0.6), at = t + 1; timber(k, t + 0.1, 0.5, false, near);
      const snap = (from: number, level: number, dull: number, long: number) => { const soft = long > 1 ? 0.018 : 0.001; k.puff(from, { type: 'highpass', f: Math.min(1700, dull * 0.4), q: 0.6, level: level * 0.8, attack: soft, decay: 0.05 * long, to: k.filter('lowpass', dull, 0.6) }); k.puff(from, { f: 880, q: 0.9, level: level * 1.35, attack: soft, decay: 0.3 * long, to: k.filter('lowpass', dull, 0.6) }); k.puff(from, { type: 'lowpass', f: 260, q: 1, level: level * 0.9, attack: soft, decay: 0.4 * long, to: near }); };
      snap(at, 1, 6500, 1); snap(at + 0.13, 0.7, 6000, 0.9); snap(at + 0.55, 0.55, 1900, 1.5); snap(at + 0.95, 0.27, 1200, 2); // the echo is duller and longer each time
    } },
  /** The motor of the winch under load, the rope comes in tooth by tooth, the last pull, off. */
  winch: { to: 'outside', length: 8, level: 0.194, near: 10, rise: 0.15, fall: 0.3,
    make(k, t) {
      const g = k.gain(0.3, k.filter('lowpass', 1500, 0.7)), motor = [k.osc(118, g, { type: 'sawtooth', from: t, seconds: 7.2 }), k.osc(236.8, k.gain(0.5, g), { type: 'square', from: t, seconds: 7.2 })]; motor.forEach((o, i) => { for (const [at, f] of [[0.5, 150], [2.6, 138], [3.4, 112], [4.4, 142], [6, 104], [6.8, 122], [7.15, 40]]) o.frequency.linearRampToValueAtTime(f * (i + 1) * 1.003, t + at); }); g.gain.setValueAtTime(0.3, t + 6.8); g.gain.linearRampToValueAtTime(0, t + 7.15);
      for (let at = 0.4; at < 6.9; at += 0.115 + (at > 5.4 ? 0.05 : 0)) k.puff(t + at, { f: 2100, q: 5, level: 0.2, attack: 0.001, decay: 0.022 });
      for (const at of [2.9, 5.6]) k.tone(t + at, 330, 0.5, { level: 0.09, to: 410, type: 'sawtooth', into: k.filter('bandpass', 760, 6), edge: 0.12 }); thud(k, t + 7.2, 0.75, 170, 0.25); k.puff(t + 7.2, { f: 1250, q: 4, level: 0.25, attack: 0.001, decay: 0.09 });
    } },
  // ---- evening
  /** Heavy snow and wind round the house. Snow itself makes hardly a sound: a soft brushing at the window. */
  'storm-snow': { to: 'outside', loop: true, length: 6, level: 0.6, rise: 6, fall: 2.5,
    make(k) { const g = k.gain(0.8), body = k.filter('lowpass', 340, 0.9, g); k.noise(body, { rate: 0.8 }); k.sway(0.09, 120, body.frequency); k.sway(0.13, 0.25, g.gain); const w = k.gain(0.16), whistle = k.filter('bandpass', 520, 7, w); k.noise(whistle); k.sway(0.11, 150, whistle.frequency); k.sway(0.07, 0.1, w.gain); const brush = k.gain(0.03); k.noise(k.filter('highpass', 2600, 0.5, brush)); k.sway(0.21, 0.02, brush.gain); },
    more(k, t) { if (k.random() < 0.6) k.puff(t + k.rand(0, 3), { type: 'lowpass', f: 420, q: 0.9, level: 0.55, attack: 1.1, decay: 2.2 }); } },
  /** Rain on roof and gutter, gusts in between. */
  'storm-rain': { to: 'outside', loop: true, length: 3, level: 0.5, rise: 6, fall: 2.5,
    make(k) { const fall = k.gain(0.13, k.filter('lowpass', 6500, 0.4)); k.noise(k.filter('highpass', 900, 0.4, fall)); k.sway(0.12, 0.035, fall.gain); const roof = k.gain(0.7), drum = k.filter('bandpass', 330, 0.7, roof); k.noise(drum, { rate: 0.7 }); k.sway(0.17, 0.2, roof.gain); const gust = k.gain(0.3); k.noise(k.filter('lowpass', 260, 0.8, gust), { rate: 0.6 }); k.sway(0.08, 0.2, gust.gain); },
    more(k, t) { for (let i = 0; i < 14; i++) k.puff(t + k.rand(0, 2.9), { f: k.rand(260, 700), q: 3, level: k.rand(0.15, 0.4), attack: 0.002, decay: 0.05 }); } },
  /** A gale round the house: it howls at the corners and swells in long gusts, leaves rush by, hardly any rain. */
  'storm-wind': { to: 'outside', loop: true, length: 6, level: 0.6, rise: 6, fall: 2.5,
    make(k) {
      const g = k.gain(0.7), body = k.filter('lowpass', 420, 0.8, g); k.noise(body, { rate: 0.8 }); k.sway(0.11, 170, body.frequency); k.sway(0.17, 0.3, g.gain);
      for (const [f, q, l, hz] of [[430, 9, 0.2, 0.13], [690, 12, 0.11, 0.19]]) { const w = k.gain(l), howl = k.filter('bandpass', f, q, w); k.noise(howl); k.sway(hz, f * 0.24, howl.frequency); k.sway(hz * 0.6, l * 0.7, w.gain); }
      const leaves = k.gain(0.045); k.noise(k.filter('bandpass', 3300, 0.6, leaves)); k.sway(0.17, 0.035, leaves.gain);
    },
    more(k, t) { const at = t + k.rand(0, 2); k.puff(at, { type: 'lowpass', f: 520, q: 0.9, level: k.rand(0.5, 0.85), attack: 1.2, decay: 2.4 }); k.puff(at + 0.3, { f: 2800, q: 0.6, level: 0.1, attack: 1.1, decay: 1.6 }); if (k.random() < 0.4) for (let i = 0; i < 3; i++) thud(k, at + 1.1 + i * k.rand(0.16, 0.3), k.rand(0.1, 0.22), 240, 0.09); } },
  /** Autumn, in the place of the slope: one tree breaks far off, then another, then many, and after them the gust itself. Then the gale holds its breath. */
  'trees-fall': { to: 'outside', length: 16, level: 0.56, rise: 0.1, fall: 4, dip: [1, 34, 0.08],
    make(k, t) {
      const far = k.filter('lowpass', 1500, 0.6); [[0.3, 0.42], [2.9, 0.5], [4.7, 0.6], [5.5, 0.45], [6.1, 0.7], [6.7, 0.5], [7.1, 0.65], [7.9, 0.5], [8.6, 0.4], [9.7, 0.3]].forEach(([at, l]) => timber(k, t + at, l, true, far));
      const { g, body } = deep(k, 16, 90, 260); g.gain.setValueAtTime(0, t); for (const [at, v] of [[3, 0.08], [6, 0.4], [9.5, 0.95], [11.5, 0.6], [16, 0.03]]) g.gain.linearRampToValueAtTime(v, t + at); body.frequency.setValueAtTime(90, t); body.frequency.linearRampToValueAtTime(190, t + 9.5); body.frequency.linearRampToValueAtTime(80, t + 16);
      const gust = k.gain(0), air = k.filter('bandpass', 480, 0.7, gust); k.noise(air, { from: t, seconds: 16 }); gust.gain.setValueAtTime(0, t + 5); gust.gain.linearRampToValueAtTime(0.5, t + 10); gust.gain.linearRampToValueAtTime(0, t + 15.5); air.frequency.setValueAtTime(380, t + 5); air.frequency.linearRampToValueAtTime(820, t + 10); air.frequency.linearRampToValueAtTime(400, t + 15);
    } },
  /** No crack and no fright: it rolls behind the mountains. */
  'thunder-far': { to: 'outside', length: 7.5, level: 0.8, rise: 0.4, fall: 2, make(k, t) { const { g } = deep(k, 7.5, 95, 170); g.gain.setValueAtTime(0.1, t); for (const [at, v] of [[0.6, 0.55], [1.1, 0.3], [1.9, 0.8], [2.8, 0.35], [3.6, 0.5], [5, 0.2], [7, 0.02]]) g.gain.linearRampToValueAtTime(v, t + at); } },
  /** The slope comes down, a long way off. It has no beginning, only that one notices it, and never comes nearer. Then the storm itself holds its breath. */
  slope: { to: 'outside', length: 16, level: 0.8, rise: 3, fall: 4, dip: [1, 34, 0.08],
    make(k, t) { const { g, body } = deep(k, 16, 62, 125); g.gain.setValueAtTime(0.15, t); for (const [at, v] of [[3, 0.45], [6, 0.8], [8, 0.65], [9.5, 0.75], [13, 0.3], [16, 0.05]]) g.gain.linearRampToValueAtTime(v, t + at); body.frequency.setValueAtTime(62, t); body.frequency.linearRampToValueAtTime(105, t + 7); body.frequency.linearRampToValueAtTime(58, t + 15); for (const f of [41, 43.3, 57]) k.osc(f, k.gain(0.11, g), { from: t, seconds: 16 }); } },
  /** Cups on their saucers, more and less with the slope: begin both together. */
  cups: { to: 'room', length: 11, level: 0.323, fall: 1, near: 3,
    make(k, t) { const set = [2350, 2780, 3120, 3690, 4150]; for (let at = 3.2; at < 10.5;) { const much = Math.sin(((at - 3) / 7.8) * Math.PI) ** 1.5, f = k.pick(set) * k.rand(0.995, 1.005), l = 0.04 + 0.3 * much * k.rand(0.4, 1); k.ring(t + at, f, 0.07, l); k.ring(t + at, f * 1.53, 0.035, l * 0.45); at += k.rand(0.05, 0.12) / (0.25 + 0.75 * much); } } },
  /** The door opens, weather and people come in, coats and boots, it falls shut. */
  'door-people': { to: 'room', length: 7, level: 0.919, near: 5, fall: 0.4,
    make(k, t) {
      const shut = 6.1; k.puff(t + 0.05, { f: 1700, q: 4, level: 0.4, attack: 0.002, decay: 0.04 }); thud(k, t + 0.1, 0.45, 210, 0.1); k.tone(t + 0.2, 300, 0.5, { level: 0.05, to: 390, type: 'sawtooth', into: k.filter('bandpass', 820, 7), edge: 0.1 });
      const g = k.gain(0), wind = k.filter('lowpass', 620, 0.6, g); k.noise(wind, { from: t, seconds: shut + 0.3 }); g.gain.setValueAtTime(0, t + 0.15); g.gain.linearRampToValueAtTime(0.38, t + 0.9); g.gain.linearRampToValueAtTime(0.22, t + 3); g.gain.linearRampToValueAtTime(0.32, t + 5.2); g.gain.linearRampToValueAtTime(0, t + shut + 0.1);
      for (const who of [0.6, 1.5, 2.7, 3.6]) for (let i = 0; i < 5; i++) boot(k, t + who + i * 0.47 + k.rand(-0.03, 0.03), k.rand(0.3, 0.55) * (1 - i * 0.1)); for (const at of [1.9, 2.15, 4.4, 4.62]) { thud(k, t + at, 0.6, 230, 0.1); } // snow or mud is stamped off
      for (let i = 0; i < 9; i++) k.puff(t + k.rand(1.2, 5.6), { type: 'highpass', f: k.rand(1500, 2600), q: 0.5, level: 0.09, attack: 0.08, decay: 0.22 }); const hall = k.filter('lowpass', 1500, 0.6); [[1.3, 1.3, 118], [2.4, 1.6, 205], [3.9, 1.5, 135]].forEach(([at, d, p]) => k.mumble(t + at, d, p, 0.3, hall));
      thud(k, t + shut, 0.85, 150, 0.2); k.puff(t + shut + 0.02, { f: 1400, q: 4, level: 0.25, attack: 0.001, decay: 0.05 });
    } },
  /** Autumn: a gust runs through the yard, and somewhere a sheet of metal rattles after it. */
  'roof-rattle': { to: 'outside', length: 4.6, level: 0.7, near: 12, fall: 0.8,
    make(k, t) {
      k.puff(t + 0.02, { type: 'lowpass', f: 560, q: 0.8, level: 0.8, attack: 1.2, decay: 2.6 }); k.puff(t + 0.2, { f: 1500, q: 0.5, level: 0.16, attack: 1.1, decay: 1.7 }); let at = 0.95;
      for (let i = 0; i < 17 && at < 3.7; i++) { const l = Math.sin(((i + 1) / 18) * Math.PI) * k.rand(0.5, 1); for (const [f, v, d] of [[310, 0.22, 0.13], [742, 0.12, 0.09], [1230, 0.06, 0.06]]) k.ring(t + at, f * k.rand(0.98, 1.02), d, v * l); k.puff(t + at, { f: 1900, q: 1.2, level: 0.22 * l, attack: 0.001, decay: 0.035 }); at += k.rand(0.07, 0.13) + (i % 5 === 4 ? k.rand(0.15, 0.35) : 0); }
    } },
  /** Wet snow lets go of the roof and lands in front of the door. */
  'roof-snow': { to: 'outside', length: 2.6, level: 1.44, near: 12, make(k, t) { k.puff(t + 0.02, { type: 'lowpass', f: 900, q: 0.5, level: 0.3, attack: 0.8, decay: 0.35 }); thud(k, t + 0.98, 0.95, 120, 0.4); k.puff(t + 1, { type: 'lowpass', f: 700, q: 0.6, level: 0.3, attack: 0.03, decay: 0.5 }); for (let i = 0; i < 5; i++) thud(k, t + 1.3 + k.rand(0, 0.7), k.rand(0.1, 0.25), 260, 0.08); } },
} satisfies Record<string, Recipe>;

export type SoundName = keyof typeof recipes;
export const SOUNDS: Record<SoundName, Recipe> = recipes;
export const isSound = (name: string): name is SoundName => Object.hasOwn(SOUNDS, name);
export const isLoop = (name: SoundName) => !!SOUNDS[name].loop;

type Voice<Name> = { name: Name; at: Point | null; level: number; kit: Kit; gate: GainNode; place: GainNode; pan: StereoPannerNode | null; from: number; until: number /* Infinity: a loop */; next: number; set: [gain: number, pan: number]; held: boolean; nodes: AudioNode[]; follow?: void | ((level: number) => void) };
const LEAVE = 0.35 /* seconds in which a stopped sound fades */, TICK = 0.1;

/** sounds: another table than the one above, for another day. plug(): the graph of audio.ts, null before the first touch. ear(): where the player is and looks. speaking(): somebody talks, everything here steps back as far as the ambience does. */
export function createSoundboard<Name extends string = SoundName>({ plug, ear = () => null, speaking = () => false, random = Math.random, sounds = SOUNDS as Record<string, Recipe> as Record<Name, Recipe> }: { plug(): Plug | null; ear?(): Stand | null; speaking?(): boolean; random?: () => number; sounds?: Record<Name, Recipe> }) {
  let playing: Voice<Name>[] = [], leaving: { v: Voice<Name>; at: number }[] = [], paused = false, again: { name: Name; at: Point | null; level: number }[] = [], ticked = -1;
  const free = (v: Voice<Name>) => { for (const n of v.nodes) n.disconnect(); };
  /** From where and how loud it is heard now. */
  function aim(v: Voice<Name>, t: number, force = false) {
    const r = sounds[v.name], e = v.at && ear(); let g = v.level * r.level, side = 0;
    if (v.at && e) { const x = v.at.x - e.x, z = v.at.z - e.z, d = Math.hypot(x, z), yaw = e.yaw ?? 0; if (r.near) g *= Math.min(1.25, (r.near / Math.max(d, 1)) ** 1.1); side = d < 0.5 ? 0 : ((x * Math.cos(yaw) - z * Math.sin(yaw)) / d) * 0.7 * Math.min(1, d / 4); }
    if (speaking()) g *= 0.22;
    const hold = r.loop ? holds.filter((h) => t >= h.from && t < h.until).reduce((l, h) => Math.min(l, h.left), 1) : 1, back = v.held && hold === 1; g *= hold;
    if (force || Math.abs(g - v.set[0]) > 0.02 * Math.max(g, v.set[0], 0.01)) { if (force) v.place.gain.value = g; else v.place.gain.setTargetAtTime(g, t, g < v.set[0] ? 0.08 : back ? 3 : 0.4); v.set[0] = g; v.held = hold < 1; }
    if (v.pan && (force || Math.abs(side - v.set[1]) > 0.02)) { if (force) v.pan.pan.value = side; else v.pan.pan.setTargetAtTime(side, t, 0.08); v.set[1] = side; }
  }
  let holds: { from: number; until: number; left: number }[] = []; // a silence may last longer than the sound that brings it
  function leave(v: Voice<Name>, t: number, seconds: number) {
    v.gate.gain.setTargetAtTime(0, t, seconds / 5); v.kit.stop(t + seconds + 0.05, true); playing = playing.filter((o) => o !== v); leaving.push({ v, at: t + seconds + 0.1 });
  }
  function begin(name: Name, at: Point | null, level: number): boolean {
    const p = plug(); if (!p) return false; const { ctx } = p, t = ctx.currentTime + 0.03, r = sounds[name], was = playing.find((v) => v.name === name);
    if (was) { if (r.loop || t - was.from < 0.3) { if (was.level !== level) was.follow?.(level); was.level = level; was.at = at; return true; } leave(was, ctx.currentTime, 0.12); }
    const place = ctx.createGain(), body = ctx.createGain(), gate = ctx.createGain(), pan = at && ctx.createStereoPanner ? ctx.createStereoPanner() : null; // very old Safari: all from the middle
    body.connect(gate); gate.connect(place); if (pan) { place.connect(pan); pan.connect(p[r.to]); } else place.connect(p[r.to]);
    const rise = r.rise ?? 0.01, fall = r.fall ?? 0.15, g = body.gain; g.value = 0; g.setValueAtTime(0, t); g.linearRampToValueAtTime(1, t + rise); if (!r.loop) { g.setValueAtTime(1, t + r.length - fall); g.linearRampToValueAtTime(0, t + r.length); }
    const v: Voice<Name> = { name, at, level, kit: kit(p, body, random), gate, place, pan, from: t, until: r.loop ? Infinity : t + r.length, next: t, set: [0, 0], held: false, nodes: [body, gate, place, ...(pan ? [pan] : [])] };
    playing.push(v); if (r.dip) holds.push({ from: t + r.dip[0], until: t + r.dip[1], left: r.dip[2] }); aim(v, t, true); v.follow = r.make?.(v.kit, t); v.follow?.(level); if (r.more) { r.more(v.kit, t); v.next = t + r.length; } if (!r.loop) v.kit.stop(t + r.length + 0.05); return true;
  }
  return {
    /** false: no sound yet, or the game pauses. A loop that already runs only takes the new place and level. */
    play(name: Name, { at = null, level = 1 }: { at?: Point | null; level?: number } = {}) { return !paused && begin(name, at, clamp01(level)); },
    /** Fades one sound, or all. */
    stop(name?: Name, seconds = name && sounds[name].loop ? Math.max(LEAVE, sounds[name].fall ?? 0) : LEAVE) { const p = plug(); if (!name) { again = []; holds = []; } else again = again.filter((a) => a.name !== name); if (p) for (const v of playing) if (!name || v.name === name) leave(v, p.ctx.currentTime, seconds); },
    /** Everything fades. Afterwards the loops come back, and what was not yet half over begins anew, as the voices do. */
    pause(on: boolean) {
      if (on === paused) return; paused = on; const p = plug(); if (!p) return; const t = p.ctx.currentTime;
      if (on) { again = playing.filter((v) => v.until === Infinity || t < (v.from + v.until) / 2).map(({ name, at, level }) => ({ name, at, level })); for (const v of playing) leave(v, t, LEAVE); } else { const list = again; again = []; for (const a of list) begin(a.name, a.at, a.level); }
    },
    has: (name: Name) => playing.some((v) => v.name === name) || again.some((a) => a.name === name),
    get names() { return playing.map((v) => v.name); },
    /** How many tones and noises are on the way, also of what is just fading. */ get sources() { return [...playing, ...leaving.map((l) => l.v)].reduce((n, v) => n + v.kit.size, 0); },
    /** Every frame, also while the game pauses: places, loudness, the next seconds of the loops, tidying up. */
    update() {
      const p = plug(); if (!p) return; const t = p.ctx.currentTime; if (t - ticked < TICK && t >= ticked) return; ticked = t;
      for (const l of leaving) if (t > l.at) free(l.v); leaving = leaving.filter((l) => t <= l.at); for (const v of playing) if (t > v.until + 0.1) free(v); playing = playing.filter((v) => t <= v.until + 0.1); holds = holds.filter((h) => t < h.until);
      for (const v of playing) { const r = sounds[v.name]; v.kit.due(); if (r.loop && r.more && v.next - t < AHEAD) { const at = Math.max(v.next, t + 0.02); r.more(v.kit, at); v.next = at + r.length; } aim(v, t); }
    },
  };
}
