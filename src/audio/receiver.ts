// The receiver as a chain of Web Audio nodes, built like a real one: every station is mixed to its place beside an intermediate frequency, one filter lets a
// single sideband through, and a second mixer brings that back to sound. So being off frequency moves the whole spectrum by a fixed number of Hz (voices like
// Donald Duck), stations fade in and out at the edge of the filter, and steady tones whistle, without any special case.
import { PASS, offset } from '../radio/band.ts';
import type { Band, Station } from '../radio/band.ts';
import { morseUnits } from './audio.ts';
export const IF = 9000; // Hz; voices shifted by up to 3 kHz stay between zero and half the sample rate
const REACH = [-3100, 2850]; // beyond this nothing gets through the filter, so the station is taken off the graph
const blackman = (i: number, n: number) => 0.42 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)) + 0.08 * Math.cos(4 * Math.PI * i / (n - 1)), sinc = (x: number) => (x ? Math.sin(Math.PI * x) / (Math.PI * x) : 1);
export function bandpass(rate: number, low: number, high: number, n = 1023) { const m = (n - 1) / 2; return Float32Array.from({ length: n }, (_, i) => blackman(i, n) * (2 * high / rate * sinc(2 * high / rate * (i - m)) - 2 * low / rate * sinc(2 * low / rate * (i - m)))); }
/** Two filters of the same length: the signal as it is, and turned by 90 degrees. */
export function quadrature(n = 767) { const m = (n - 1) / 2; return [Float32Array.from({ length: n }, (_, i) => (i === m ? 1 : 0)), Float32Array.from({ length: n }, (_, i) => ((i - m) % 2 ? 2 / (Math.PI * (i - m)) * blackman(i, n) : 0))]; }

/** target: node that gets the sound; white: buffer of noise. The dial is moved with tune(). */
export type Receiver = ReturnType<typeof buildReceiver>;
export function buildReceiver(ctx: BaseAudioContext, target: AudioNode, { band, dial = band.start, white }: { band: Band; dial?: number; white: AudioBuffer }) {
  const rate = ctx.sampleRate, all: AudioNode[] = [], sources: AudioScheduledSourceNode[] = [], now = () => ctx.currentTime;
  const keep = <N extends AudioNode>(n: N) => { all.push(n); return n; }, run = <N extends OscillatorNode | AudioBufferSourceNode>(s: N, at = 0, from = 0) => { sources.push(s); (s as AudioBufferSourceNode).start(at, from) /* an oscillator only takes the first */; return keep(s); };
  const gain = (value: number, to?: AudioNode | AudioParam | null) => { const g = keep(ctx.createGain()); g.gain.value = value; if (to) g.connect(to as AudioNode); return g; };
  const filter = (type: BiquadFilterType, f: number, Q: number, to: AudioNode) => { const b = keep(ctx.createBiquadFilter()); b.type = type; b.frequency.value = f; b.Q.value = Q; b.connect(to); return b; };
  const buffer = (channels: Float32Array<ArrayBuffer>[], r = rate) => { const b = ctx.createBuffer(channels.length, channels[0].length, r); channels.forEach((c, i) => b.getChannelData(i).set(c)); return b; };
  const fir = (channels: Float32Array<ArrayBuffer>[], to?: AudioNode) => { const c = keep(ctx.createConvolver()); c.normalize = false; c.buffer = buffer(channels); if (to) c.connect(to); return c; };
  const waves = { cos: ctx.createPeriodicWave(new Float32Array([0, 1]), new Float32Array(2), { disableNormalization: true }), sin: ctx.createPeriodicWave(new Float32Array(2), new Float32Array([0, 1]), { disableNormalization: true }) };
  const tone = (wave: keyof typeof waves, f: number, to: AudioNode | AudioParam, at?: number) => { const o = ctx.createOscillator(); o.setPeriodicWave(waves[wave]); o.frequency.value = f; o.connect(to as AudioNode); return run(o, at); };
  const loop = (b: AudioBuffer, to: AudioNode | AudioParam, at = 0, from = 0) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(to as AudioNode); return run(s, at, from); };

  // back to sound: filter, mixer, low pass, automatic gain, volume
  const volume = gain(0, target), agc = keep(ctx.createDynamicsCompressor()); agc.connect(gain(0.8, volume));
  agc.threshold.value = -24; agc.knee.value = 10; agc.ratio.value = 4; agc.attack.value = 0.004; agc.release.value = 0.35;
  const detector = gain(0, filter('lowpass', 3200, 0.6, filter('lowpass', 3200, 0.8, agc))); tone('cos', IF, gain(2, detector.gain), now());
  const mix = fir([bandpass(rate, IF + PASS[0], IF + PASS[1])], detector);
  // what the band is never without: noise, and on shortwave the crackle of far thunderstorms
  loop(white, gain(0.034 * band.noise, mix), now(), 1.3);
  if (band.statics) { const crash = new Float32Array(rate * 11); for (const [at, strong] of [[0.8, 0.5], [2.9, 1], [3.05, 0.6], [6.2, 0.4], [8.7, 0.8], [9.4, 0.35]]) for (let i = 0, k = Math.floor(at * rate); i < rate * 0.35 && k + i < crash.length; i++) crash[k + i] += (Math.random() * 2 - 1) * strong * Math.exp(-i / rate / 0.055); loop(buffer([crash]), gain(0.16, mix), now()); }

  const epoch = now(), sets = band.stations.map((s, i) => {
    const out = gain(s.level, null); let on = false, freqs: AudioParam[] = [], input: AudioNode | null = null;
    if (band.fading) { const o = ctx.createOscillator(); o.frequency.value = 0.07 + 0.017 * i; o.connect(gain(s.level * band.fading, out.gain)); run(o); }
    if (s.kind === 'voice') {
      const up = gain(0, out), down = gain(0, out), split = keep(ctx.createChannelSplitter(2)), sign = gain(-1, down); split.connect(up, 0); split.connect(sign, 1); const quad = fir(quadrature(), split);
      input = filter('highpass', 250, 0.7, filter('lowpass', 2800, 0.7, quad)); freqs = [tone('cos', IF, up.gain, epoch).frequency, tone('sin', IF, down.gain, epoch).frequency];
    } else {
      const key = gain(s.kind === 'carrier' ? 0.12 : 0, out), o = tone('cos', IF, key, epoch), low = 8000; freqs = [o.frequency];
      if (s.kind === 'cw') { // the key as a slow signal that repeats
        const units = morseUnits(s.text), pause = 40, all = units.reduce((n, u) => n + Math.abs(u), pause), form = new Float32Array(Math.ceil(all * s.dit * low)); let t = 0;
        for (const u of units) { const a = Math.floor(t * low), n = Math.floor(Math.abs(u) * s.dit * low); if (u > 0) for (let i = 0; i < n; i++) form[a + i] = 0.11 * Math.min(1, i / 40, (n - i) / 40); t += Math.abs(u) * s.dit; } loop(buffer([form], low), key.gain, epoch);
      } else if (s.kind !== 'carrier') { // data: jumps between tones, or the phase turns over
        const form = new Float32Array(low * 6); let v = 0; for (let i = 0, last = -1; i < form.length; i++) { const n = Math.floor(i / low / s.symbol); if (n !== last) { last = n; v = s.kind === 'psk' ? (Math.random() < 0.5 ? 1 : -1) : (Math.floor(Math.random() * s.tones) / (s.tones - 1) - 0.5) * s.wide; } form[i] = v; }
        if (s.kind === 'psk') loop(buffer([form.map((x) => x * 0.09)], low), key.gain, epoch); else { key.gain.value = 0.1; loop(buffer([form], low), o.frequency, epoch); }
      }
    }
    return { s, input, tune(f: number, first?: boolean) {
      const off = offset(band, f, s.hz), near = off > REACH[0] && off < REACH[1]; if (near !== on) { on = near; if (on) out.connect(mix); else out.disconnect(mix); }
      if (near) for (const p of freqs) if (first) p.setValueAtTime(IF + off, now()); else p.setTargetAtTime(IF + off, now(), 0.012); } };
  });
  const tune = (f: number, first?: boolean) => sets.forEach((s) => s.tune(f, first)); tune(dial, true); volume.gain.setTargetAtTime(1, now(), 0.08);
  return {
    tune, epoch,
    /** Where a voice of this station goes in */
    input: (id: string) => sets.find((e) => e.s.id === id)?.input,
    /** A recording that repeats. -> { stop(at) } */
    repeat(id: string, b: AudioBuffer, at = now()) { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(sets.find((e) => e.s.id === id)!.input!); run(s, at); return { stop(t = 0) { try { s.stop(t); } catch { /* over */ } } }; },
    /** Silent while the player transmits. */
    mute(on: boolean) { volume.gain.setTargetAtTime(on ? 0 : 1, now(), on ? 0.01 : 0.05); },
    /** Everything ends and leaves the graph. */
    stop() { volume.gain.cancelScheduledValues(now()); volume.gain.setTargetAtTime(0, now(), 0.03); setTimeout(() => { for (const s of sources) { try { s.stop(); } catch { /* over */ } } for (const n of all) n.disconnect(); }, 220); },
  };
}
