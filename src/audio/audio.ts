// Every sound except speech is synthesised with Web Audio. Speech comes as audio files through say().
//
// createAudio() creates no AudioContext, unlock() does, also before any user gesture. Noise,
// ambience and volume are remembered and start with unlock(); one-shot sounds before that are
// dropped. Without Web Audio (Node, old browsers) every call is a no-op.
//
// Random numbers here only colour the sound, they never touch game rules.

import { buildReceiver } from './receiver.ts';
import { loudness } from './volume.ts';
import type { Signal, Tone } from '../core/events.ts';
import type { Band } from '../radio/band.ts';
import type { Receiver } from './receiver.ts';

/** An audio file, or a promise of it. null: there is none, and nothing is heard. */
type Data = ArrayBuffer | null | undefined | Promise<ArrayBuffer | null | undefined>;
type Timer = ReturnType<typeof setTimeout>;
type Burst = { type?: BiquadFilterType; frequency: number; Q?: number; level: number; attack?: number; decay: number; target?: AudioNode };
type Speech = { source: AudioBufferSourceNode; level: GainNode; radio: boolean; done: (finished: boolean) => void };
type Ambient = { generator: number; wind: number; inside: number; rain: number; hail: number; crickets: number };
type Graph = Record<'score' | 'tunes' | 'overall' | 'master' | 'receive' | 'hissGain' | 'popGain' | 'generator' | 'wind' | 'rain' | 'hail' | 'crickets' | 'bed' | 'behindDoor' | 'nearVoice' | 'radioVoice' | 'carrier', GainNode> & { white: AudioBuffer; hissThin: BiquadFilterNode; walls: BiquadFilterNode };
export type PlayOptions = { level?: number; fade?: number; loop?: [number, number] | null; duck?: boolean };
/** A piece of music that is playing. */
export type Piece = { level(value: number, seconds?: number): void; stop(seconds?: number): void };
export type Sound = ReturnType<typeof createAudio>;

const SILENT = 0.0001; // floor for exponential ramps
const clamp01 = (n: unknown) => Math.min(1, Math.max(0, Number(n) || 0));
const rand = (min: number, max: number) => min + Math.random() * (max - min);

const MORSE: Record<string, string> = Object.fromEntries('A.- B-... C-.-. D-.. E. F..-. G--. H.... I.. J.--- K-.- L.-.. M-- N-. O--- P.--. Q--.- R.-. S... T- U..- V...- W.-- X-..- Y-.-- Z--.. 0----- 1.---- 2..--- 3...-- 4....- 5..... 6-.... 7--... 8---.. 9----. =-...- /-..-. ?..--..'.split(' ').map((c) => [c[0], c.slice(1)]));
/** Text -> units: positive = tone, negative = pause. One dit is one unit. */
export function morseUnits(text: string) {
  const u: number[] = []; for (const word of text.split(' ')) { for (const c of word) { for (const e of MORSE[c]) u.push(e === '-' ? 3 : 1, -1); u[u.length - 1] = -3; } u[u.length - 1] = -7; } return u;
}

/** opts.context: use an existing (e.g. offline) AudioContext, for tests. opts.onState: called whenever `waiting` may have changed. */
export function createAudio(opts: { context?: AudioContext; onState?: () => void } = {}) {
  let ctx: AudioContext = null!; // both are null until unlock(). Everything below asks running() first or is only called from there
  let out: Graph = null!; // nodes of the running graph
  let hushed = false, volume = 100, musicVolume = 100; // percent, see volume.ts
  let noiseQuality: number | null = null; // null = squelch closed
  let transmitting = false;
  const ambient: Ambient = { generator: 0, wind: 0, inside: 0, rain: 0, hail: 0, crickets: 0 };
  let speech: Speech | null = null; // the line being spoken
  let speechId = 0;
  let set: Omit<Receiver, 'input'> & { voice: AudioNode | null | undefined } | null = null; // the tuned receiver of the radio desk, { voice, stop, … }
  const calm = () => (set ? 0.25 : 1); // the room steps back while somebody listens into the band
  let heard = false; // sound has really run once
  let still = 0, clock = -1, watch: Timer | number = 0, nudge: Timer | number = 0; // looks in a row at which the clock of the context stood
  const hidden = () => !opts.context && !!globalThis.document?.hidden;

  // ---- awake or asleep ----

  const quietly = (promise?: Promise<unknown>) => promise?.catch?.(() => {});
  const stalled = () => still > 1; // iOS: the context may say that it runs while nothing is heard and its clock stands
  function look() {
    const was = stalled(); still = ctx.state === 'running' && !hidden() && ctx.currentTime === clock ? still + 1 : 0; clock = ctx.currentTime;
    if (stalled() !== was) opts.onState?.();
  }
  /** iOS stops the context when the page is left, in a call or behind the lock screen. Coming back and every touch bring it back. If its clock still stands after that, putting it to sleep and waking it once helps (WebKit bugs 263627, 276016, 202846). */
  function wake() {
    if (hidden() || ctx.state === 'closed') return;
    if (ctx.state !== 'running') quietly(ctx.resume());
    opts.onState?.();
    if (nudge) return; const at = ctx.currentTime;
    nudge = setTimeout(() => {
      nudge = 0; if (!heard || hidden() || ctx.state === 'closed' || ctx.currentTime !== at) return;
      quietly(ctx.suspend()); nudge = setTimeout(() => { nudge = 0; if (!hidden() && ctx.state !== 'closed') quietly(ctx.resume()); }, 250);
    }, 600);
    nudge?.unref?.();
  }

  // ---- graph ----

  function gain(value: number, target: AudioNode | AudioParam) {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(target as AudioNode);
    return g;
  }

  function filter(type: BiquadFilterType, frequency: number, Q: number, target: AudioNode) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = Q;
    f.connect(target);
    return f;
  }

  function loop(buffer: AudioBuffer, target: AudioNode, rate = 1) {
    const s = ctx.createBufferSource();
    s.buffer = buffer;
    s.loop = true;
    s.playbackRate.value = rate;
    s.connect(target);
    s.start(0, Math.random() * buffer.duration);
    return s;
  }

  function lfo(frequency: number, depth: number, param: AudioParam) {
    const o = ctx.createOscillator();
    o.frequency.value = frequency;
    o.connect(gain(depth, param));
    o.start();
  }

  function makeBuffer(seconds: number, sample: () => number) {
    const buffer = ctx.createBuffer(1, Math.floor(seconds * ctx.sampleRate), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = sample();
    return buffer;
  }

  function build() {
    // master -> limiter -> soft ceiling at 0.9 -> volume. Gain nodes, because iOS ignores the volume of audio elements
    const overall = gain(hushed ? 0 : loudness(volume), ctx.destination);
    const ceiling = ctx.createWaveShaper();
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) {
      const x = i / 1024 - 1;
      const m = Math.abs(x);
      // Linear up to 0.6, then bent smoothly towards 0.9.
      curve[i] = Math.sign(x) * (m < 0.6 ? m : 0.6 + 0.3 * Math.tanh((m - 0.6) / 0.3));
    }
    ceiling.curve = curve;
    ceiling.connect(overall);
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 6;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.2;
    limiter.connect(ceiling);
    const master = gain(0.7, limiter); // headroom, browsers add make-up gain to the limiter

    const white = makeBuffer(4, () => rand(-1, 1));
    const crackle = makeBuffer(3, () => (Math.random() < 0.0012 ? rand(-1, 1) : 0));

    // Radio speaker: everything received goes through a small-speaker band.
    const radio = filter('highpass', 280, 0.7, filter('lowpass', 3400, 0.7, master));
    const receive = gain(1, radio); // closed while transmitting
    const hissGain = gain(0, receive);
    const hissThin = filter('highpass', 300, 0.5, hissGain);
    loop(white, hissThin);
    const popGain = gain(0, receive);
    loop(crackle, filter('bandpass', 1500, 0.8, popGain));

    // Voices. Radio: band limit with some presence and faint noise. Face to face: only rumble removed.
    const nearVoice = gain(1.25, filter('highpass', 70, 0.7, master));
    const presence = filter('peaking', 2000, 0.8, filter('lowpass', 3500, 0.7, master));
    presence.gain.value = 4;
    const speaker = filter('highpass', 320, 0.7, presence);
    const radioVoice = gain(1.5, speaker);
    const carrier = gain(0, speaker);
    loop(white, filter('highpass', 900, 0.5, carrier));

    // Ambience goes through one gain that ducks while somebody speaks.
    const walls = filter('lowpass', 16000, 0.5, master); // indoors only the low part comes through
    const bed = gain(1, walls);
    const behindDoor = gain(1.3, filter('highpass', 120, 0.5, filter('lowpass', 1700, 0.5, master)));

    // Distant generator: 25 Hz firing rate with overtones, dulled by distance.
    const generator = gain(0, bed);
    const exhaust = gain(0.8, filter('lowpass', 420, 0.5, generator));
    lfo(0.23, 0.08, exhaust.gain);
    const engine = ctx.createOscillator();
    const partials = [0, 0.5, 0.8, 0.45, 0.7, 0.3, 0.4, 0.2, 0.28, 0.12, 0.16, 0.08, 0.1];
    engine.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials)));
    engine.frequency.value = 25;
    lfo(0.31, 0.35, engine.frequency);
    engine.connect(exhaust);
    engine.start();
    loop(white, filter('bandpass', 180, 0.8, gain(0.25, exhaust)), 0.5);

    // Wind: a low body and a thin whistle, both moving slowly.
    const wind = gain(0, bed);
    const body = filter('lowpass', 320, 0.8, gain(0.7, wind));
    lfo(0.07, 130, body.frequency);
    loop(white, body, 0.8);
    const whistleGain = gain(0.12, wind);
    const whistle = filter('bandpass', 750, 6, whistleGain);
    lfo(0.11, 220, whistle.frequency);
    lfo(0.053, 0.09, whistleGain.gain);
    loop(white, whistle);

    // Rain: a wide hiss with a slow swell, and a low patter underneath.
    const rain = gain(0, bed);
    const fall = gain(0.5, filter('highpass', 1100, 0.4, filter('lowpass', 7500, 0.4, rain)));
    lfo(0.09, 0.1, fall.gain);
    loop(white, fall);
    loop(white, filter('bandpass', 420, 0.7, gain(0.35, rain)), 0.6);

    // Hail: hard single clicks, dense, with a rattle on sheet metal underneath.
    const hail = gain(0, bed);
    loop(crackle, filter('highpass', 1800, 0.6, gain(2.4, hail)), 1.7);
    loop(crackle, filter('bandpass', 620, 2.2, gain(1.6, hail)), 1.15);

    // Crickets on a summer night: two thin tones that pulse out of step.
    const crickets = gain(0, bed);
    for (const [pitch, beat, level] of [[4300, 27, 0.5], [4750, 23, 0.35]]) {
      const o = ctx.createOscillator(); o.frequency.value = pitch;
      const pulse = gain(0, crickets); lfo(beat, level, pulse.gain); lfo(beat / 14, level * 0.6, pulse.gain);
      o.connect(pulse); o.start();
    }

    // Music runs beside the ambience and steps back while somebody speaks.
    const tunes = gain(loudness(musicVolume), master), score = gain(1, tunes);

    out = { score, tunes, overall, master, receive, white, hissGain, hissThin, popGain, generator, wind, rain, hail, crickets, bed, walls, behindDoor, nearVoice, radioVoice, carrier };
  }

  // Click-free move of a parameter to a value.
  const glide = (param: AudioParam, value: number, time = 0.05) => param.setTargetAtTime(value, ctx.currentTime, time);

  function applyNoise() {
    const q = noiseQuality;
    const open = q !== null;
    // Full hiss without signal; with a better signal it gets quieter and thinner, and near
    // the FM threshold single pops remain.
    glide(out.hissGain.gain, open ? 0.11 * (1 - q) ** 1.8 : 0, 0.03);
    glide(out.hissThin.frequency, 300 + 1900 * (q ?? 0), 0.05);
    glide(out.popGain.gain, open ? 0.6 * q * (1 - q) ** 1.2 : 0, 0.03);
  }

  function applyAmbience() {
    glide(out.generator.gain, 0.06 * ambient.generator, 0.6);
    glide(out.wind.gain, 0.2 * ambient.wind, 0.8);
    glide(out.rain.gain, 0.3 * ambient.rain * (1 - 0.5 * ambient.hail), 0.8);
    glide(out.hail.gain, 0.25 * ambient.hail, 0.5); // hail comes with the heaviest rain: together no louder than a steady shower
    glide(out.crickets.gain, 0.012 * ambient.crickets, 0.8);
    glide(out.walls.frequency, 16000 * (500 / 16000) ** ambient.inside, 0.15);
  }

  // ---- one-shot building blocks ----

  const running = () => out !== null && ctx.state !== 'closed';

  // Gain with attack and exponential decay, always from and to silence.
  function envelope(t: number, level: number, attack: number, decay: number, target: AudioNode) {
    const g = gain(0, target);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.exponentialRampToValueAtTime(SILENT, t + attack + decay);
    g.gain.linearRampToValueAtTime(0, t + attack + decay + 0.005);
    return g;
  }

  function freeAfter(source: AudioScheduledSourceNode, ...nodes: AudioNode[]) {
    source.onended = () => {
      for (const n of [source, ...nodes]) n.disconnect();
    };
  }

  function burst(t: number, { type = 'bandpass', frequency, Q = 1, level, attack = 0.002, decay, target = out.master }: Burst) {
    const env = envelope(t, level, attack, decay, target);
    const f = filter(type, frequency, Q, env);
    const s = ctx.createBufferSource();
    s.buffer = out.white;
    s.connect(f);
    s.start(t, Math.random() * 3);
    s.stop(t + attack + decay + 0.02);
    freeAfter(s, f, env);
  }

  function tone(t: number, frequency: number, duration: number, { level = 0.16, type = 'sine', to = frequency }: { level?: number; type?: OscillatorType; to?: number } = {}) {
    const g = gain(0, out.master);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.008);
    g.gain.setValueAtTime(level, t + duration - 0.012);
    g.gain.linearRampToValueAtTime(0, t + duration);
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(frequency, t);
    if (to !== frequency) o.frequency.linearRampToValueAtTime(to, t + duration);
    o.connect(g);
    o.start(t);
    o.stop(t + duration + 0.02);
    freeAfter(o, g);
  }

  // LoRa heard as audio: eight rising sweeps, two falling, then data symbols, i.e. sweeps that
  // start at a shifted frequency and wrap around. Slowed down and moved into the audible band.
  // What the shortwave receiver plays: one oscillator whose pitch or loudness is keyed in advance, over some hiss.
  let signalGain: GainNode | null = null;
  function stopSignal() { if (!signalGain) return; const g = signalGain, t = ctx.currentTime; signalGain = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.03); setTimeout(() => g.disconnect(), 400); }
  function playSignal(kind: Signal, morse?: string | null, tones?: Tone[] | null) {
    const t0 = ctx.currentTime + 0.15, bed = (signalGain = gain(1, out.master)), g = gain(0, bed), o = ctx.createOscillator(), f = o.frequency; let t = t0;
    const at = (freq: number, d: number) => { f.setValueAtTime(freq, t); t += d; }, key = (on: boolean, d: number) => { g.gain.setTargetAtTime(on ? 0.13 : 0, t, 0.004); t += d; };
    if (kind === 'cw') { f.value = 640; for (const l of morseUnits(morse!)) key(l > 0, Math.abs(l) * 0.07); } else {
      g.gain.setTargetAtTime(kind === 'voice' ? 0 : 0.07, t0, 0.01);
      if (tones) for (const [f, d] of tones) at(f, d); // a real text or picture, see src/radio/modes.ts
      else if (kind === 'rtty') while (t < t0 + 3.2) at(Math.random() < 0.5 ? 1275 : 1445, 0.022);
      else if (kind === 'js8') while (t < t0 + 4) at(1200 + 6.25 * (Math.random() * 8 | 0), 0.16);
      else if (kind === 'aprs') while (t < t0 + 0.9) at(Math.random() < 0.5 ? 1200 : 2200, 0.004);
      else if (kind === 'data') while (t < t0 + 1.8) at(700 + 100 * (Math.random() * 16 | 0), 0.012);
      else if (kind === 'sstv') { at(1900, 0.3); at(1200, 0.03); while (t < t0 + 4.2) { at(1200, 0.012); for (let i = 0; i < 6; i++) at(1500 + Math.random() * 800, 0.03); } } else t += 1.2;
    }
    g.gain.setTargetAtTime(0, t, 0.01); o.connect(g); o.start(t0); o.stop(t + 0.2);
    const n = ctx.createBufferSource(), hiss = gain(0, bed); n.buffer = out.white; n.loop = true; n.connect(filter('bandpass', 1500, 0.6, hiss)); hiss.gain.setTargetAtTime(kind === 'data' || kind === 'aprs' ? 0.02 : 0.05, t0 - 0.1, 0.05); hiss.gain.setTargetAtTime(0, t + 0.3, 0.15); n.start(t0 - 0.1); n.stop(t + 1.5);
  }

  function chirp(t: number) {
    const low = 700;
    const high = 1900;
    const symbol = 0.05;
    const count = 8 + 2 + 9;
    const g = gain(0, out.master);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.13, t + 0.01);
    g.gain.setValueAtTime(0.13, t + count * symbol - 0.02);
    g.gain.linearRampToValueAtTime(0, t + count * symbol);
    const o = ctx.createOscillator();
    for (let i = 0; i < count; i++) {
      const start = t + i * symbol;
      const f = o.frequency;
      if (i < 8 || i >= 10) {
        const shift = i < 8 ? 0 : rand(0.1, 0.9);
        f.setValueAtTime(low + shift * (high - low), start);
        if (shift) {
          const wrap = start + (1 - shift) * symbol;
          f.linearRampToValueAtTime(high, wrap - 0.0005);
          f.setValueAtTime(low, wrap);
          f.linearRampToValueAtTime(low + shift * (high - low), start + symbol - 0.0005);
        } else {
          f.linearRampToValueAtTime(high, start + symbol - 0.0005);
        }
      } else {
        f.setValueAtTime(high, start);
        f.linearRampToValueAtTime(low, start + symbol - 0.0005);
      }
    }
    o.connect(g);
    o.start(t);
    o.stop(t + count * symbol + 0.02);
    freeAfter(o, g);
  }

  // ---- speech ----

  const click = (t: number, on: boolean) => {
    burst(t, { frequency: on ? 1900 : 1500, Q: 1.5, level: 0.2, attack: 0.001, decay: 0.02 });
    if (!on) burst(t + 0.01, { type: 'highpass', frequency: 700, Q: 0.5, level: 0.05, attack: 0.004, decay: 0.07 });
  };

  function endSpeech(finished: boolean) {
    const s = speech;
    if (!s) return;
    speech = null;
    if (running()) {
      const t = ctx.currentTime;
      s.source.onended = null;
      if (!finished) {
        glide(s.level.gain, 0, 0.012);
        try { s.source.stop(t + 0.08); } catch { /* already over */ }
      }
      setTimeout(() => { s.source.disconnect(); s.level.disconnect(); }, 200);
      if (s.radio) { glide(out.carrier.gain, 0, 0.01); click(t, false); }
      out.bed.gain.cancelScheduledValues?.(t);
      out.bed.gain.setTargetAtTime(calm(), t + 0.25, 0.5);
      out.score.gain.cancelScheduledValues?.(t);
      out.score.gain.setTargetAtTime(calm(), t + 0.5, 0.9);
    }
    s.done(finished);
  }

  // ---- public API ----

  return {
    get unlocked() {
      return running() && ctx.state === 'running';
    },
    /** Sound has run before and stands still now: the page was away, and iOS waits for a touch. Speech and opening wait with it. */
    get asleep() {
      return heard && (ctx.state !== 'running' || stalled());
    },
    /** Asleep, or not yet let out by the browser: it waits for a touch. */
    get waiting() {
      return running() && !hidden() && (ctx.state !== 'running' || stalled());
    },
    get muted() {
      return volume === 0;
    },

    /** Before a user gesture (click, key, touchend) most browsers only prepare the sound, the first gesture lets it run. Safe to call again. -> Promise<boolean> */
    async unlock() {
      try {
        if (!ctx) {
          const Context = globalThis.AudioContext ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (!opts.context && !Context) return false;
          // iOS: play like a video, not like a ringtone, so the silent switch does not mute the game.
          try { const { audioSession } = navigator as Navigator & { audioSession?: { type: string } }; if (audioSession) audioSession.type = 'playback'; } catch { /* old browser */ }
          ctx = opts.context ?? new Context({ latencyHint: 'interactive' });
          if (!opts.context) for (const type of ['pointerup', 'touchend', 'click', 'keydown', 'pageshow', 'focus']) globalThis.addEventListener?.(type, wake, { passive: true, capture: true });
          if (!opts.context) { watch = setInterval(look, 500); watch?.unref?.(); }
          // Nobody wants to hear a page that is not on the screen. The clock of the context stops too, so a sentence goes on where it was.
          if (!opts.context) {
            globalThis.document?.addEventListener('visibilitychange', () => { if (!hidden()) wake(); else if (ctx.state !== 'closed') quietly(ctx.suspend()); });
            ctx.addEventListener?.('statechange', () => { heard ||= ctx.state === 'running'; opts.onState?.(); });
          }
          build();
          applyNoise();
          applyAmbience();
        }
        // An offline context for tests must not be resumed here.
        if (!opts.context && !hidden() && ctx.state !== 'running') await ctx.resume();
        return ctx.state === 'running';
      } catch (error) {
        console.warn('Audio is not available', error);
        return false;
      }
    },

    /** Receiver noise for a signal quality 0..1; null closes the squelch (silence). */
    setNoise(quality?: number | null) {
      const q = quality === null || quality === undefined ? null : clamp01(quality);
      if (q === noiseQuality) return;
      noiseQuality = q;
      if (running()) applyNoise();
    },

    /** End of a reception: short burst of noise, then the squelch closes (as setNoise(null)). */
    squelch() {
      noiseQuality = null;
      if (!running()) return;
      applyNoise();
      burst(ctx.currentTime, { type: 'highpass', frequency: 400, Q: 0.5, level: 0.12, attack: 0.004, decay: 0.09, target: out.receive });
    },

    /**
     * Speaks one line and stops the previous one. data: ArrayBuffer (or a promise of it) of an audio file.
     * quality below 0.9: a weak signal, the voice tears off again and again.
     * -> Promise<boolean>, true when the line was heard to its end. Never rejects: no file, no voice.
     */
    async say(data: Data, { radio = false, door = false, quality = 1 }: { radio?: boolean; door?: boolean; quality?: number } = {}) {
      this.hush();
      const id = speechId;
      let buffer: AudioBuffer;
      try {
        const bytes = await data;
        if (!bytes || !running() || id !== speechId) return false;
        buffer = await ctx.decodeAudioData(bytes.slice(0)); // decoding empties the array, the caller may keep it
      } catch (error) {
        console.warn('Voice line cannot be played', error);
        return false;
      }
      if (!running() || id !== speechId) return false;
      const t = ctx.currentTime;
      const lead = radio ? 0.09 : 0.03;
      const tuned = radio && set?.voice; // through the receiver it sounds as the dial stands
      if (tuned) radio = false;
      const level = gain(1, tuned ? tuned : radio ? out.radioVoice : door ? out.behindDoor : out.nearVoice);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(level);
      if (radio && quality < 0.9) for (let at = 0; at < buffer.duration + 0.2; at += 0.16) level.gain.setTargetAtTime(Math.random() < (1 - quality) * 0.8 ? 0.04 : 0.45 + 0.5 * quality, t + at, 0.012);
      glide(out.bed.gain, 0.22, 0.08);
      glide(out.score.gain, Math.min(0.4, calm()), 0.25);
      if (radio) { click(t, true); glide(out.carrier.gain, 0.006 + 0.03 * (1 - quality), 0.01); }
      return new Promise<boolean>((done) => {
        speech = { source, level, radio, done };
        source.onended = () => endSpeech(true);
        source.start(t + lead);
      });
    },

    /**
     * Plays a piece of music or a far sound. data: ArrayBuffer (or a promise of it).
     * loop: [start, end] in seconds. -> Promise of { level(value, seconds), stop(seconds) } or null.
     */
    async play(data: Data, { level = 1, fade = 0.02, loop = null, duck = true }: PlayOptions = {}) {
      try {
        const bytes = await data;
        if (!bytes || !running()) return null;
        const buffer = await ctx.decodeAudioData(bytes.slice(0));
        if (!running()) return null;
        const volume = gain(0, duck ? out.score : out.walls);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        if (loop) { source.loop = true; [source.loopStart, source.loopEnd] = loop; }
        source.connect(volume);
        source.onended = () => { source.disconnect(); volume.disconnect(); };
        source.start(0, loop ? loop[0] : 0);
        glide(volume.gain, level, fade / 3);
        return {
          level(value: number, seconds = 1) { if (running()) glide(volume.gain, value, seconds / 3); },
          stop(seconds = 1) { if (!running()) return; glide(volume.gain, 0, seconds / 4); try { source.stop(ctx.currentTime + seconds * 1.5); } catch { /* already over */ } },
        };
      } catch (error) {
        console.warn('Music cannot be played', error);
        return null;
      }
    },

    /** Samples of a recording, or null. */
    async decode(data: Data) { try { const bytes = await data; return bytes && running() ? await ctx.decodeAudioData(bytes.slice(0)) : null; } catch { return null; } },
    /** A buffer to be filled by hand; null without sound. */
    samples(seconds: number, rate: number) { return running() ? ctx.createBuffer(1, Math.max(1, Math.ceil(seconds * rate)), rate) : null; },
    /** Switches the tuned receiver on: { band, dial, voice: id of the station that speaks in the contact }. null without sound. */
    receiver(options: { band: Band; dial?: number; voice: string }) {
      this.receiverOff(); if (!running() || ctx.sampleRate < 32000) return null;
      const r = buildReceiver(ctx, out.receive, { ...options, white: out.white }); set = { ...r, voice: r.input(options.voice) }; glide(out.bed.gain, calm(), 0.4); glide(out.score.gain, calm(), 0.6); return { ...r, now: () => ctx.currentTime };
    },
    receiverOff() { if (!set) return; const old = set; set = null; if (!running()) return; if (speech) this.hush(); old.stop(); glide(out.bed.gain, 1, 0.5); glide(out.score.gain, 1, 0.9); },

    /** Stops the spoken line, also one that is still loading. */
    hush() {
      speechId++;
      endSpeech(false);
    },

    /** For sounds made in another file (day2-sounds.ts): where they are plugged in. They have to end their own tones. null without sound. */
    plug() { return running() ? { ctx, white: out.white, outside: out.walls, room: out.master, radio: out.receive } : null; },

    get speaking() {
      return speech !== null;
    },

    /** Push-to-talk click. While pressed the receiver is silent, as on a real handheld. No roger beep. */
    ptt(on: boolean) {
      on = Boolean(on);
      if (on === transmitting) return;
      transmitting = on;
      if (!running()) return;
      const t = ctx.currentTime;
      glide(out.receive.gain, on ? 0 : 1, 0.01);
      burst(t, { frequency: on ? 2100 : 1600, Q: 2, level: 0.5, attack: 0.001, decay: 0.018 });
      burst(t + 0.012, { type: 'lowpass', frequency: on ? 420 : 320, level: 0.35, decay: 0.03 });
    },

    /** kind: 'send' (LoRa-like chirp), 'ack', 'error', anything else is a neutral notice. */
    beep(kind: 'send' | 'ack' | 'error' | 'message') {
      if (!running()) return;
      const t = ctx.currentTime + 0.01;
      if (kind === 'send') {
        chirp(t);
      } else if (kind === 'ack') {
        tone(t, 880, 0.09);
        tone(t + 0.11, 1320, 0.14);
      } else if (kind === 'error') {
        tone(t, 330, 0.16, { type: 'triangle', level: 0.22 });
        tone(t + 0.2, 247, 0.26, { type: 'triangle', level: 0.22 });
      } else {
        tone(t, 1000, 0.08);
      }
    },

    /** Received signal of the station: 'cw' (with morse text), 'rtty', 'js8', 'aprs', 'data', 'sstv', 'hf', 'voice'; null stops it. */
    signal(kind: Signal | null, morse?: string | null, tones?: Tone[] | null) { if (!running()) return; stopSignal(); if (kind) playSignal(kind, morse, tones); },

    /** {generator: 0..1, wind: 0..1, inside: 0..1}; true means 1, missing keys keep their value. */
    ambience(levels: { [K in keyof Ambient]?: number | boolean } = {}) {
      for (const key of Object.keys(ambient) as (keyof Ambient)[]) {
        if (levels[key] !== undefined) ambient[key] = clamp01(levels[key]);
      }
      if (running()) applyAmbience();
    },

    /** Thunder some seconds after the flash, a crack that rolls away. */
    thunder(delay = 2) {
      if (!running()) return;
      const t = ctx.currentTime + delay;
      burst(t, { type: 'lowpass', frequency: 240, Q: 0.6, level: 0.7, attack: 0.05, decay: 0.9 });
      for (let i = 0; i < 7; i++) burst(t + 0.25 + i * rand(0.25, 0.5), { type: 'lowpass', frequency: rand(70, 150), Q: 0.8, level: 0.75 * 0.78 ** i, attack: 0.12, decay: rand(0.7, 1.4) });
    },

    /** Wood that breaks and falls. */
    crack() {
      if (!running()) return; const t = ctx.currentTime;
      for (const [at, f, l] of [[0, 1400, 0.5], [0.07, 900, 0.7], [0.16, 1900, 0.35], [0.24, 700, 0.6]]) burst(t + at, { frequency: f, Q: 1.6, level: l, attack: 0.001, decay: 0.05 });
      burst(t + 0.7, { type: 'lowpass', frequency: 260, Q: 0.7, level: 0.55, attack: 0.01, decay: 0.35 }); burst(t + 0.72, { type: 'highpass', frequency: 2200, Q: 0.5, level: 0.16, attack: 0.03, decay: 0.6 });
    },
    /** The sliding door of a van: it rolls and falls shut. */
    door() {
      if (!running()) return; const t = ctx.currentTime;
      burst(t, { type: 'lowpass', frequency: 520, Q: 0.8, level: 0.16, attack: 0.12, decay: 0.4 }); burst(t + 0.5, { type: 'lowpass', frequency: 130, Q: 1.8, level: 0.9, attack: 0.002, decay: 0.12 }); burst(t + 0.5, { frequency: 640, Q: 1.2, level: 0.3, attack: 0.001, decay: 0.05 });
    },
    /** The generator dies with a few last beats, or is cranked and catches. */
    genset(what: 'stop' | 'start') {
      if (!running()) return; const t = ctx.currentTime, beat = (at: number, f: number, l: number) => burst(t + at, { type: 'lowpass', frequency: f, Q: 1.4, level: l, attack: 0.006, decay: 0.09 });
      if (what === 'stop') for (let i = 0, at = 0; i < 9; i++) { beat(at, 170 - i * 9, 0.5 * 0.88 ** i); at += 0.07 + i * i * 0.006; }
      else { for (let i = 0; i < 7; i++) beat(i * 0.11, 420, 0.16); for (let i = 0; i < 14; i++) beat(0.85 + i * (0.09 - i * 0.003), 130 + i * 5, 0.5); }
    },
    /** A branch dragged over the ground. */
    rustle() { if (!running()) return; for (let i = 0; i < 6; i++) burst(ctx.currentTime + i * 0.2 + rand(0, 0.06), { type: 'highpass', frequency: rand(1500, 2800), Q: 0.5, level: 0.14, attack: 0.05, decay: 0.2 }); },

    /** Work on the node. 'stand': three legs snap open; 'mast': the tube slides, called again and again while it goes up; 'lock': it catches; 'on': the switch; 'creak': the wind bends it. */
    node(what: 'stand' | 'mast' | 'lock' | 'on' | 'creak', k = 0) {
      if (!running()) return; const t = ctx.currentTime, clack = (at: number, f: number, l: number) => { burst(t + at, { frequency: f, Q: 5, level: l, attack: 0.001, decay: 0.05 }); burst(t + at, { type: 'lowpass', frequency: 300, Q: 1, level: l * 0.6, attack: 0.002, decay: 0.07 }); };
      if (what === 'stand') clack(0, 1700 + 500 * k, 0.42); else if (what === 'mast') burst(t, { frequency: 850 + 1200 * k, Q: 3, level: 0.09, attack: 0.05, decay: 0.16 });
      else if (what === 'lock') { clack(0, 1300, 0.6); clack(0.08, 2500, 0.3); } else if (what === 'on') { clack(0, 3000, 0.25); tone(t + 0.12, 660, 0.09, { level: 0.1 }); tone(t + 0.3, 660, 0.09, { level: 0.1 }); }
      else if (what === 'creak') { burst(t, { frequency: rand(260, 420), Q: 14, level: 0.5, attack: 0.05, decay: 0.22 }); burst(t + 0.05, { type: 'lowpass', frequency: 160, Q: 1, level: 0.35, attack: 0.03, decay: 0.2 }); }
    },
    /** The search for a good place: short ticks, higher the better it is. */
    tick(quality: number) { if (running()) tone(ctx.currentTime, 420 + 700 * clamp01(quality), 0.028, { level: 0.05 + 0.04 * clamp01(quality) }); },
    /** One heartbeat, two dull beats. level 0..1 */
    heart(level: number) { if (!running()) return; const t = ctx.currentTime, l = clamp01(level); for (const [at, f, v] of [[0, 62, 1], [0.17, 52, 0.7]]) { const g = envelope(t + at, 0.5 * l * v, 0.012, 0.16, out.master), o = ctx.createOscillator(); o.frequency.setValueAtTime(f * 1.5, t + at); o.frequency.exponentialRampToValueAtTime(f, t + at + 0.08); o.connect(g); o.start(t + at); o.stop(t + at + 0.22); freeAfter(o, g); } },
    /** A squall runs over the hill. */
    gust(seconds = 3) { if (!running()) return; const t = ctx.currentTime; for (const [type, f, l] of [['lowpass', 420, 0.9], ['bandpass', 900, 0.4]] as const) { const g = gain(0, out.master); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(l, t + 0.5); g.gain.setValueAtTime(l, t + Math.max(0.6, seconds - 1.5)); g.gain.linearRampToValueAtTime(0, t + seconds); const w = filter(type, f, 1.1, g), s = ctx.createBufferSource(); s.buffer = out.white; s.loop = true; s.connect(w); s.start(t); s.stop(t + seconds + 0.1); freeAfter(s, w, g); } },

    /** Knuckles on a wooden front door. */
    knock() {
      if (!running()) return;
      for (const at of [0, 0.19, 0.38]) {
        const t = ctx.currentTime + at + rand(0, 0.02);
        burst(t, { type: 'lowpass', frequency: 240, Q: 3, level: 0.9, attack: 0.002, decay: 0.09 });
        burst(t, { frequency: 850, Q: 2, level: 0.5, attack: 0.001, decay: 0.035 });
      }
    },

    /** One footstep. surface: 'snow', 'grass' or 'asphalt'. */
    step(surface: 'snow' | 'grass' | 'asphalt' = 'snow') {
      if (!running()) return;
      const t = ctx.currentTime;
      const v = rand(0.8, 1.1);
      if (surface === 'snow') {
        // The snow gives way in many small grains, first under the heel, then under the toe.
        for (let i = 0; i < 7; i++) {
          burst(t + i * 0.02 + rand(0, 0.012), {
            frequency: rand(1100, 3200), Q: 1.5, level: 0.16 * v * (i === 3 ? 0.5 : 1), attack: 0.005, decay: rand(0.03, 0.06),
          });
        }
        burst(t, { type: 'lowpass', frequency: 260, level: 0.22 * v, attack: 0.012, decay: 0.11 });
      } else if (surface === 'grass') {
        burst(t, { type: 'lowpass', frequency: 300, level: 0.26 * v, attack: 0.008, decay: 0.09 });
        for (let i = 0; i < 3; i++) burst(t + i * 0.03 + rand(0, 0.015), { frequency: rand(2200, 4200), Q: 0.9, level: 0.05 * v, attack: 0.01, decay: 0.05 });
      } else {
        burst(t, { type: 'lowpass', frequency: 420, level: 0.35 * v, decay: 0.06 });
        burst(t + 0.004, { frequency: rand(1500, 2100), Q: 1.2, level: 0.1 * v, decay: 0.03 });
        burst(t + rand(0.07, 0.09), { frequency: 1200, Q: 1, level: 0.06 * v, attack: 0.004, decay: 0.04 });
      }
    },

    /** The game is silent while the player speaks into the microphone; only the click of the key is still heard. */
    mute(on: boolean) { on = Boolean(on); if (on === hushed) return; hushed = on; if (running()) glide(out.overall.gain, on ? 0 : loudness(volume), on ? 0.03 : 0.12); },

    /** Everything and the music, in percent. At once, but without a click: also while a slider is dragged. */
    setVolume(all: number, music = musicVolume) {
      if (all !== volume && !hushed && running()) glide(out.overall.gain, loudness(all), 0.02);
      if (music !== musicVolume && running()) glide(out.tunes.gain, loudness(music), 0.02);
      volume = all; musicVolume = music;
    },

    /** Stops everything and releases the audio device. */
    dispose() {
      speechId++;
      endSpeech(false);
      clearInterval(watch); clearTimeout(nudge);
      if (ctx && ctx.state !== 'closed') ctx.close?.();
      out = null!;
    },
  };
}
