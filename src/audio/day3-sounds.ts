// The sounds of day three, made like those of day two and played by the same soundboard (day2-sounds.ts), only from this table. When they are heard is decided in day3-cues.ts. Only day three may import this.
// Four of them exist to end: the cheering breaks off, the vacuum cleaner runs down, so does the generator, and the zip is the last sound of the game.
import { thud, type Kit, type Recipe } from './day2-sounds.ts';

const cents = (note: number) => 440 * 2 ** ((note - 69) / 12);
/** To the left or right of where the whole sound comes from. */
function side(k: Kit, pan: number, to: AudioNode = k.out): AudioNode { if (!k.ctx.createStereoPanner) return to; const p = k.ctx.createStereoPanner(); p.pan.value = pan; p.connect(to); return p; }
/** Somebody shouts for joy: one open vowel that jumps up and comes down again. */
function whoop(k: Kit, t: number, seconds: number, pitch: number, level: number, to: AudioNode) { k.later(t, () => {
  const g = k.gain(0, to), a = k.filter('bandpass', k.rand(650, 850), 4, g), upper = k.gain(0.6, g), b = k.filter('bandpass', k.rand(1150, 1500), 5, upper), cords = k.gain(1, a); cords.connect(b); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 0.07); g.gain.setValueAtTime(level, t + seconds * 0.6); g.gain.linearRampToValueAtTime(0, t + seconds);
  const o = k.osc(pitch * 0.8, cords, { type: 'sawtooth', from: t, seconds: seconds + 0.02 }, [cords, a, b, upper, g]); o.frequency.linearRampToValueAtTime(pitch * k.rand(1.15, 1.4), t + seconds * k.rand(0.2, 0.45)); o.frequency.linearRampToValueAtTime(pitch * k.rand(0.7, 0.9), t + seconds);
}); }
const clap = (k: Kit, t: number, level: number, to: AudioNode) => k.puff(t, { f: k.rand(850, 1700), q: 1.3, level, attack: 0.002, decay: 0.045, to });
/** Air through a hose and a small motor that is far too fast. down: after so many seconds it stands. */
function vacuum(k: Kit, t: number, down?: number) {
  const o = { from: t, ...(down ? { seconds: down } : {}) }, all = k.gain(1), air = k.gain(0.55, all), hose = k.filter('bandpass', 1250, 0.6, air), body = k.gain(0.5, all); k.noise(hose, o); k.noise(k.filter('lowpass', 380, 0.8, body), { ...o, rate: 0.8 });
  const box = k.filter('bandpass', 950, 0.7, all), motor = [[318, 0.2], [636, 0.09], [1910, 0.03]].map(([f, l]) => k.osc(f, k.gain(l, box), { type: 'sawtooth', ...o }));
  if (!down) { k.sway(0.31, 90, hose.frequency); k.sway(0.5, 5, motor[0].frequency); return; } // it runs against a chair leg and back
  motor.forEach((m, i) => m.frequency.exponentialRampToValueAtTime([38, 76, 230][i], t + down)); hose.frequency.setValueAtTime(1250, t); hose.frequency.exponentialRampToValueAtTime(190, t + down); all.gain.setValueAtTime(1, t); for (const [at, v] of [[0.3, 0.8], [0.6, 0.35], [1, 0]]) all.gain.linearRampToValueAtTime(v, t + down * at);
}
const breath = (k: Kit, t: number, level: number, seconds: number, to: AudioNode = k.out) => { k.puff(t, { f: k.rand(700, 1100), q: 0.8, level, attack: seconds * 0.3, decay: seconds, to }); };

const recipes = {
  // ---- section 1, before dawn
  /** The whole town, near and far. It has no end of its own: it breaks off. */
  'town-cheers': { to: 'outside', loop: true, length: 2, level: 0.258, rise: 0.5,
    make(k, t) {
      const roar = k.gain(0.9), low = k.filter('bandpass', 560, 0.7, roar); k.noise(low, { rate: 0.9 }); k.sway(0.23, 0.1, roar.gain); k.sway(0.71, 0.07, roar.gain); k.sway(0.17, 90, low.frequency); const open = k.gain(0.13); k.noise(k.filter('bandpass', 1700, 0.8, open)); k.sway(0.37, 0.04, open.gain);
      roar.gain.setValueAtTime(0.9, t); roar.gain.linearRampToValueAtTime(0.5, t + 4);
    },
    more(k, t) {
      const far = k.filter('lowpass', 1100, 0.6), left = side(k, -0.7), right = side(k, 0.7), near = k.filter('lowpass', 2900, 0.6);
      for (let i = 0; i < 6; i++) whoop(k, t + k.rand(0, 1.8), k.rand(0.7, 1.7), k.pick([150, 175, 200, 290, 330, 390]) * k.rand(0.93, 1.08), k.rand(0.35, 0.6), far); for (const to of [left, right, near]) whoop(k, t + k.rand(0, 1.5), k.rand(0.5, 1.2), k.pick([190, 230, 360, 430, 560]) * k.rand(0.94, 1.08), k.rand(0.3, 0.5), to);
      if (k.random() < 0.6) { const at = t + k.rand(0, 1.3), f = k.rand(1700, 2300), to = k.pick([left, right]); k.tone(at, f, 0.16, { level: 0.09, to: f * 1.35, into: to, edge: 0.03 }); k.tone(at + 0.2, f * 1.3, 0.3, { level: 0.08, to: f * 0.85, into: to, edge: 0.05 }); }
      for (let i = 0; i < 12; i++) clap(k, t + k.rand(0, 1.95), k.rand(0.12, 0.35), k.pick([left, right, near])); if (k.random() < 0.5) { const at = t + k.rand(0, 1); for (let i = 0; i < 4; i++) { k.ring(at + i * 0.21, 930, 0.12, 0.12, right); k.ring(at + i * 0.21, 1690, 0.08, 0.07, right); } } // a pot, and a spoon
    } },
  /** A radio that was left on two days ago, in the middle of a waltz (written for this). */
  'music-window': { to: 'outside', loop: true, length: 14.4, level: 0.361, rise: 0.08, near: 9,
    more(k, t) {
      const window = k.filter('lowpass', 2100, 0.7), box = k.filter('highpass', 230, 0.7, window), beat = 0.3, chords = 'GGDDDDGGCCGGDDGG', of: Record<string, number[]> = { G: [43, 59, 62], C: [48, 60, 64], D: [50, 60, 66] };
      const tune = [[71, 74, 74], [71, 0, 67], [69, 72, 72], [69, 0, 66], [69, 71, 72], [76, 74, 72], [71, 74, 71], [67, 0, 0], [72, 76, 79], [76, 0, 72], [71, 74, 79], [74, 0, 71], [69, 72, 76], [74, 72, 69], [67, 71, 74], [67, 0, 0]];
      tune.forEach((bar, b) => {
        const at = t + b * 3 * beat, [low, ...rest] = of[chords[b]]; k.tone(at, cents(low), beat * 0.9, { level: 0.3, type: 'triangle', into: box, edge: 0.02 }); for (const n of [1, 2]) for (const note of rest) k.tone(at + n * beat, cents(note), beat * 0.4, { level: 0.09, type: 'square', into: box, edge: 0.02 });
        bar.forEach((note, i) => { if (!note) return; let long = 1; while (bar[i + long] === 0) long++; for (const off of [0.997, 1.004]) k.tone(at + i * beat, cents(note) * off, beat * long * 0.92, { level: 0.13, type: 'sawtooth', into: box, edge: 0.03 }); });
      });
    } },
  /** Nobody is holding it. */
  vacuum: { to: 'outside', loop: true, length: 5, level: 0.25, rise: 0.7, near: 7, make(k, t) { vacuum(k, t); }, more(k, t) { if (k.random() < 0.5) thud(k, t + k.rand(0.5, 4), 0.5, 300, 0.07); } },
  'washing-machine': { to: 'outside', loop: true, length: 4, level: 0.444, rise: 0.5, near: 7,
    more(k, t) {
      const g = k.filter('lowpass', 900, 0.7), f = k.pick([88, 97]); k.tone(t + 0.1, f, 2.7, { level: 0.22, to: f * 1.25, type: 'sawtooth', into: g, edge: 0.35 }); k.tone(t + 0.1, f * 3, 2.7, { level: 0.08, to: f * 3.75, type: 'triangle', into: g, edge: 0.35 });
      for (let i = 0; i < 4; i++) { const at = t + 0.3 + i * 0.68; k.puff(at, { type: 'lowpass', f: 620, q: 0.8, level: 0.6, attack: 0.16, decay: 0.34 }); thud(k, at + 0.3, 0.4, 190, 0.12); }
    } },
  /** Far away something big lets go. Dull, with the hills behind it; the silence after it is the sound. */
  'grid-bang': { to: 'outside', length: 2.4, level: 0.55, fall: 0.6,
    make(k, t) {
      const low = k.env(t + 0.02, 0.8, 0.008, 0.75); k.osc(96, low, { from: t, seconds: 0.9 }).frequency.exponentialRampToValueAtTime(40, t + 0.4); const mid = k.env(t + 0.02, 0.3, 0.008, 0.4); k.osc(270, mid, { type: 'triangle', from: t, seconds: 0.6 }).frequency.exponentialRampToValueAtTime(115, t + 0.3); // this layer is for small speakers
      k.puff(t + 0.02, { type: 'lowpass', f: 420, q: 0.8, level: 1, attack: 0.006, decay: 0.5 }); for (const [at, l] of [[0.52, 0.16], [0.86, 0.09]]) k.puff(t + at, { type: 'lowpass', f: 260, q: 0.7, level: l, attack: 0.05, decay: 0.6 });
    } },
  'vacuum-stops': { to: 'outside', length: 2.3, level: 0.3, near: 7, rise: 0.03, fall: 0.2, make(k, t) { vacuum(k, t, 2.2); } },

  // ---- section 2, late morning
  /** Nobody cheers. One breathes out, then all of them. */
  'd3-hall-breath': { to: 'room', length: 4.6, level: 0.754, fall: 0.5, make(k, t) { breath(k, t + 0.1, 0.5, 0.9); for (let i = 0; i < 12; i++) breath(k, t + 1.7 + k.rand(0, 1) ** 2 * 1.3, k.rand(0.18, 0.4), k.rand(0.7, 1.2), side(k, k.rand(-0.7, 0.7))); for (let i = 0; i < 5; i++) { thud(k, t + k.rand(2.2, 3.8), k.rand(0.1, 0.25), 260, 0.08); k.puff(t + k.rand(2, 3.6), { type: 'highpass', f: 1900, q: 0.5, level: 0.05, attack: 0.08, decay: 0.2 }); } } },
  /** A plastic bowl of biscuits leaves its cosy place. */
  'd3-bowl': { to: 'room', length: 1.3, level: 0.771, make(k, t) { k.puff(t + 0.02, { f: 900, q: 1, level: 0.3, attack: 0.03, decay: 0.16 }); for (const at of [0.12, 0.2, 0.31, 0.92, 0.99]) k.puff(t + at + k.rand(0, 0.03), { f: k.rand(1500, 2400), q: 3, level: 0.22, attack: 0.002, decay: 0.035 }); thud(k, t + 0.86, 0.6, 420, 0.1); k.ring(t + 0.86, 365, 0.13, 0.3); k.ring(t + 0.86, 612, 0.08, 0.15); } },
  /** The big knob: three notches, and it stands at zero. */
  'd3-knob': { to: 'room', length: 0.9, level: 0.906, make(k, t) { for (const [at, l] of [[0.03, 0.4], [0.2, 0.45], [0.35, 0.9]]) { k.puff(t + at, { f: 1700, q: 3, level: l, attack: 0.001, decay: 0.03 }); thud(k, t + at + 0.004, l * 0.8, 340, 0.06); } k.ring(t + 0.35, 1240, 0.09, 0.1); } },
  /** Window after window opens, and a cloth is shaken out of it. */
  'd3-cloths': { to: 'outside', length: 4, level: 1.29, fall: 0.4, make(k, t) { for (const [at, pan] of [[0.05, -0.3], [0.9, 0.5], [1.5, -0.7], [2.2, 0.2], [2.6, 0.75]]) { const to = side(k, pan); k.puff(t + at, { f: 1300, q: 3, level: 0.25, attack: 0.002, decay: 0.04, to }); k.puff(t + at + 0.02, { type: 'lowpass', f: 280, q: 1.2, level: 0.35, attack: 0.005, decay: 0.09, to }); for (let i = 0; i < 3; i++) k.puff(t + at + 0.28 + i * 0.24, { type: 'lowpass', f: k.rand(1100, 1900), q: 0.6, level: 0.5 * 0.7 ** i, attack: 0.045, decay: 0.11, to }); } } },

  // ---- section 3, afternoon
  /** The heavy lever in the hut: metal on metal, in a small room. */
  clack: { to: 'outside', length: 1, level: 0.606, near: 5, make(k, t) { k.puff(t + 0.02, { f: 1500, q: 2, level: 0.5, attack: 0.001, decay: 0.03 }); for (const [at, l] of [[0.11, 1], [0.19, 0.35]]) { thud(k, t + at, 1.1 * l, 230, 0.16); k.puff(t + at, { f: 2100, q: 1.5, level: 0.8 * l, attack: 0.001, decay: 0.045 }); for (const [f, d, r] of [[412, 0.3, 0.3], [873, 0.22, 0.2], [1391, 0.14, 0.12]]) k.ring(t + at, f, d, r * l); } } },
  /** The transformer. Its level is the needle: below half it is only deep, above it gets rough, and near the red mark it beats. */
  hum: { to: 'outside', loop: true, length: 3, level: 0.127, rise: 0.6, fall: 0.8, near: 6,
    make(k) {
      const all = k.gain(1), soft = k.filter('lowpass', 520, 0.6, all); for (const [f, l] of [[50, 0.5], [100, 0.5], [200.3, 0.3], [300, 0.12]]) k.osc(f, k.gain(l, soft), { type: 'triangle' });
      const rough = k.gain(0, all), teeth = k.filter('bandpass', 720, 0.8, rough); k.osc(100, k.gain(0.9, teeth), { type: 'sawtooth' }); k.osc(101.7, k.gain(0.7, teeth), { type: 'sawtooth' }); const beat = k.gain(0, all.gain); k.osc(13, beat);
      return (level) => { const r = Math.max(0, level - 0.4) / 0.6, t = k.ctx.currentTime; rough.gain.setTargetAtTime(0.75 * r ** 1.4, t, 0.15); beat.gain.setTargetAtTime(0.28 * r * r, t, 0.15); };
    } },
  /** One street behind the other: compressors that start with a jolt. */
  fridges: { to: 'outside', length: 4.6, level: 0.365, near: 8, fall: 1.2, make(k, t) { for (const [at, f, pan, l] of [[0.35, 98, -0.4, 1], [0.8, 101, 0.5, 0.7], [1.15, 96, 0.1, 0.8], [1.8, 103, -0.8, 0.5], [2.3, 99, 0.8, 0.45]]) { const to = side(k, pan), box = k.filter('lowpass', 700, 0.7, to); k.puff(t + at, { type: 'lowpass', f: 330, q: 1.2, level: 0.55 * l, attack: 0.004, decay: 0.09, to }); for (let i = 1; i < 4; i++) k.puff(t + at + i * 0.07, { f: 760, q: 3, level: (0.3 * l) / i, attack: 0.002, decay: 0.03, to }); k.tone(t + at + 0.05, f, 4.3 - at, { level: 0.26 * l, type: 'sawtooth', into: box, edge: 0.12 }); } } },
  /** Light switches in the houses, one after the other. It is asked for again and again while the windows go dark. */
  switches: { to: 'outside', length: 1.5, level: 1.1, near: 16, fall: 0.05, make(k, t) { let at = 0.04; while (at < 1.35) { const to = side(k, k.rand(-0.9, 0.9)), l = k.rand(0.3, 1); k.puff(t + at, { f: k.rand(2100, 3300), q: 3.5, level: l, attack: 0.001, decay: 0.022, to }); k.puff(t + at + 0.006, { f: k.rand(500, 760), q: 2, level: l * 0.5, attack: 0.002, decay: 0.035, to }); at += k.rand(0.1, 0.33); } } },
  /** Summer: what has power is heard through the open windows. A fan, a radio in a kitchen, a fountain that spits and then runs. Its level is how many streets are back. */
  'summer-street': { to: 'outside', loop: true, length: 4, level: 0.429, rise: 1.2, fall: 1.4, near: 16,
    make(k, t) {
      const fan = k.gain(0.3, side(k, -0.5)); k.noise(k.filter('bandpass', 340, 0.9, fan), { rate: 0.8 }); k.sway(9.5, 0.09, fan.gain); k.sway(0.13, 0.08, fan.gain);
      const water = k.gain(0, side(k, 0.45)), jet = k.filter('bandpass', 2300, 0.5, water); k.noise(jet); for (const [at, v] of [[0.8, 0], [0.86, 0.35], [1.05, 0], [1.5, 0], [1.55, 0.3], [1.7, 0.02], [2.1, 0], [2.2, 0.35], [2.5, 0.1], [3.2, 0.24]]) water.gain.linearRampToValueAtTime(v, t + at); k.sway(1.3, 260, jet.frequency);
    },
    more(k, t) { const right = side(k, 0.45), kitchen = k.filter('lowpass', 1200, 0.7, side(k, -0.1)); for (let i = 0; i < 7; i++) { const f = k.rand(500, 1300); k.tone(t + k.rand(0, 3.8), f, k.rand(0.03, 0.06), { level: k.rand(0.03, 0.08), to: f * k.rand(1.2, 1.5), into: right, edge: 0.01 }); } k.mumble(t + k.rand(0, 0.6), k.rand(1.8, 3), k.pick([112, 196]), 0.3, kitchen); } },
  /** One. Everybody looks up. A second one. Then forty. */
  pings: { to: 'room', length: 9.8, level: 0.481, near: 5, fall: 0.6,
    make(k, t) {
      const ping = (at: number, l: number, kind: number, to: AudioNode) => { const f = k.pick([988, 1047, 1175, 1319]); if (kind < 0.4) { k.ring(at, f, 0.4, l, to); k.ring(at, f * 2.76, 0.12, l * 0.25, to); } else if (kind < 0.7) { k.ring(at, f, 0.2, l, to); k.ring(at + 0.11, f * 1.335, 0.35, l, to); } else if (kind < 0.88) for (let i = 0; i < 3; i++) k.ring(at + i * 0.085, f * [1, 1.26, 1.5][i], 0.18, l * 0.8, to); else for (const d of [0, 0.3]) k.tone(at + d, 158, 0.2, { level: l * 0.7, type: 'sawtooth', into: k.filter('bandpass', 480, 1, to), edge: 0.015 }); /* on a table */ };
      ping(t + 0.04, 0.6, 0, k.out); ping(t + 1.9, 0.55, 0.5, side(k, -0.4)); for (let i = 0; i < 40; i++) ping(t + 3.1 + 5.7 * ((i + k.rand(0, 0.8)) / 40) ** 0.8, k.rand(0.16, 0.42), k.random(), side(k, k.rand(-0.8, 0.8)));
    } },

  // ---- section 4, evening
  /** GENERATOR, 0, NETZ: a spring is wound, and it jumps over. */
  'switch-rotary': { to: 'outside', length: 1, level: 0.613, near: 4, make(k, t) { k.tone(t + 0.02, 210, 0.2, { level: 0.1, to: 330, type: 'sawtooth', into: k.filter('bandpass', 700, 4), edge: 0.05 }); for (const at of [0.05, 0.12, 0.18]) k.puff(t + at, { f: 1900, q: 4, level: 0.25, attack: 0.001, decay: 0.02 }); thud(k, t + 0.27, 1.1, 240, 0.13); k.puff(t + 0.27, { f: 1700, q: 1.2, level: 0.9, attack: 0.001, decay: 0.05 }); k.ring(t + 0.27, 520, 0.2, 0.25); k.ring(t + 0.27, 1130, 0.13, 0.13); k.puff(t + 0.34, { f: 1300, q: 3, level: 0.25, attack: 0.001, decay: 0.03 }); } },
  /** It has hummed through the whole game. It gets slower and slower, coughs once, turns over a last time, and is still. */
  'generator-ends': { to: 'outside', length: 2.6, level: 0.4, near: 11, fall: 0.06,
    make(k, t) {
      const e = k.engine(25, 420, { from: t, seconds: 2.5 }), g = e.g.gain; e.to(25, t + 0.15); e.to(16, t + 0.8); e.to(9, t + 1.35); e.to(3, t + 2.3); g.setValueAtTime(0.75, t); for (const [at, v] of [[0.3, 0.8], [0.9, 0.6], [1.3, 0.35], [1.42, 0.08], [1.5, 0.8], [1.62, 0.12], [1.9, 0.3], [2.3, 0]]) g.linearRampToValueAtTime(v, t + at);
      k.puff(t + 1.48, { f: 360, q: 1, level: 0.9, attack: 0.01, decay: 0.14 }); for (const [at, l] of [[1.88, 0.5], [2.22, 0.65]]) thud(k, t + at, l, 180, 0.14); k.puff(t + 2.24, { f: 1400, q: 5, level: 0.1, attack: 0.001, decay: 0.05 });
    } },
  /** The mains take the house: a contactor, a hum that rises and is no longer noticed, the first tick of warm lamps. */
  'mains-on': { to: 'outside', length: 3.6, level: 0.386, near: 8, fall: 1.4, make(k, t) { const at = t + 0.3; thud(k, at, 0.8, 200, 0.14); k.puff(at, { f: 1000, q: 1.5, level: 0.4, attack: 0.001, decay: 0.04 }); const g = k.gain(0, k.filter('lowpass', 900, 0.6)); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.5, at + 0.25); g.gain.linearRampToValueAtTime(0.2, at + 1.4); for (const [f, l] of [[100, 0.6], [200, 0.4], [400, 0.12]]) k.osc(f, k.gain(l, g), { type: 'triangle', from: at, seconds: 3.25 }); for (const [d, f] of [[0.7, 3100], [1.05, 2600], [1.6, 3400]]) k.ring(at + d, f, 0.05, 0.05); } },
  /** Two seconds nobody trusts it. Then one in the canteen begins, and it goes through the house. */
  'clap-indoors': { to: 'room', length: 8, level: 0.771, near: 9, fall: 1.5,
    make(k, t) {
      const wall = k.filter('lowpass', 2100, 0.5); for (let i = 0; i < 16; i++) clap(k, t + 0.05 + i * 0.4 + k.rand(-0.02, 0.02), 0.75, wall); const mass = k.gain(0, wall), hands = k.filter('bandpass', 1250, 0.8, mass); k.noise(hands, { from: t, seconds: 8 }); mass.gain.setValueAtTime(0, t); for (const [at, v] of [[1.2, 0], [3.4, 0.2], [5.2, 0.2], [7.8, 0.01]]) mass.gain.linearRampToValueAtTime(v, t + at);
      for (let i = 0; i < 80; i++) clap(k, t + 1 + 6.4 * k.random() ** 0.85, k.rand(0.2, 0.6), wall); for (const [at, p] of [[2.6, 210], [3.3, 330], [4.2, 175], [4.6, 390]]) whoop(k, t + at, k.rand(0.5, 0.9), p, 0.5, wall);
    } },
  /** In the canteen something is running again that has been silent for three days. */
  'fridge-home': { to: 'room', loop: true, length: 6, level: 0.115, rise: 0.2, fall: 0.6, near: 3.5, make(k, t) { const g = k.gain(0.5, k.filter('lowpass', 480, 0.7)); k.osc(50, k.gain(0.5, g), { type: 'triangle' }); k.osc(99.6, k.gain(0.5, g), { type: 'sawtooth' }); k.osc(150.4, k.gain(0.2, g), { type: 'triangle' }); k.sway(0.6, 0.06, g.gain); thud(k, t + 0.02, 0.6, 260, 0.09); for (const at of [0.1, 0.17, 0.26]) k.puff(t + at, { f: 800, q: 3, level: 0.2, attack: 0.002, decay: 0.03 }); }, more(k, t) { if (k.random() < 0.35) k.tone(t + k.rand(1, 5), 420, 0.06, { level: 0.08, to: 620, edge: 0.015 }); /* it swallows */ } },
  /** A town with light, from above and from far: nothing one could name, only that it is not silent. */
  'town-hum': { to: 'outside', loop: true, length: 7, level: 0.481, rise: 3, fall: 2.5,
    make(k) { const g = k.gain(0.6), bed = k.filter('lowpass', 330, 0.7, g); k.noise(bed, { rate: 0.7 }); k.sway(0.07, 0.12, g.gain); k.sway(0.05, 60, bed.frequency); const air = k.gain(0.09); k.noise(k.filter('bandpass', 760, 0.7, air)); k.sway(0.11, 0.03, air.gain); for (const [f, l] of [[100, 0.035], [200, 0.02], [149, 0.014]]) k.osc(f, k.gain(l)); },
    more(k, t) { const far = k.filter('lowpass', 900, 0.6, side(k, k.rand(-0.6, 0.6))), what = k.random(); if (what < 0.35) k.puff(t + k.rand(0, 3), { f: 480, q: 0.9, level: 0.16, attack: 1.4, decay: 2.2, to: far }); /* a car */ else if (what < 0.55) k.mumble(t + k.rand(0, 4), k.rand(0.6, 1.2), k.pick([130, 220]), 0.12, far); else if (what < 0.7) k.puff(t + k.rand(0, 5), { type: 'lowpass', f: 260, q: 1.2, level: 0.18, attack: 0.006, decay: 0.12, to: far }); } },
  /** Somebody in a coat has found the key and does not know that she is on the air. Before her voice. */
  'radio-crackle': { to: 'radio', length: 1.3, level: 0.96, fall: 0.05, make(k, t) { k.puff(t + 0.02, { f: 1400, q: 1.5, level: 0.7, attack: 0.001, decay: 0.03 }); const air = k.gain(0.12), box = k.filter('bandpass', 1500, 0.7, air); k.noise(box, { from: t + 0.03, seconds: 1.2 }); for (const at of [0.2, 0.26, 0.5, 0.58, 0.63, 0.95]) k.puff(t + at + k.rand(0, 0.03), { f: k.rand(700, 2100), q: 1.5, level: k.rand(0.3, 0.7), attack: 0.004, decay: k.rand(0.03, 0.09) }); k.puff(t + 0.7, { type: 'lowpass', f: 650, q: 1, level: 0.6, attack: 0.06, decay: 0.2 }); } },
  /** The last sound of the game: down, and a lemon-yellow vest comes off. */
  zip: { to: 'room', length: 0.98, level: 0.378, fall: 0.1,
    make(k, t) {
      k.puff(t + 0.02, { f: 2300, q: 3, level: 0.3, attack: 0.002, decay: 0.03 }); const g = k.gain(0), teeth = k.gain(0.55, g), b = k.filter('bandpass', 2300, 1.4, teeth); k.noise(b, { from: t, seconds: 0.62 }); const run = k.osc(58, k.gain(0.45, teeth.gain), { type: 'sawtooth', from: t, seconds: 0.62 }); run.frequency.linearRampToValueAtTime(135, t + 0.4); run.frequency.linearRampToValueAtTime(90, t + 0.58);
      b.frequency.setValueAtTime(2300, t); b.frequency.linearRampToValueAtTime(3900, t + 0.42); b.frequency.linearRampToValueAtTime(3000, t + 0.58); g.gain.setValueAtTime(0, t); for (const [at, v] of [[0.05, 0.02], [0.09, 0.8], [0.42, 1], [0.56, 0.7], [0.6, 0]]) g.gain.linearRampToValueAtTime(v, t + at); k.puff(t + 0.59, { f: 1900, q: 3, level: 0.35, attack: 0.001, decay: 0.03 }); for (const at of [0.64, 0.75]) k.puff(t + at, { f: 1500, q: 0.6, level: 0.2, attack: 0.05, decay: 0.12 });
    } },
} satisfies Record<string, Recipe>;

export type Sound3 = keyof typeof recipes;
export const SOUNDS3: Record<Sound3, Recipe> = recipes;
export const isSound3 = (name: string): name is Sound3 => Object.hasOwn(SOUNDS3, name);
