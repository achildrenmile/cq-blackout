// All sound is synthesised with Web Audio, there are no audio files.
//
// createAudio() may be called before any user gesture: it creates no AudioContext. Noise,
// ambience and mute are remembered and start with unlock(); one-shot sounds before that are
// dropped. Without Web Audio (Node, old browsers) every call is a no-op.
//
// Random numbers here only colour the sound, they never touch game rules.

const SILENT = 0.0001; // floor for exponential ramps
const clamp01 = (n) => Math.min(1, Math.max(0, Number(n) || 0));
const rand = (min, max) => min + Math.random() * (max - min);

/** opts.context: use an existing (e.g. offline) AudioContext, for tests. */
export function createAudio(opts = {}) {
  let ctx = null;
  let out = null; // nodes of the running graph
  let muted = false;
  let noiseQuality = null; // null = squelch closed
  let transmitting = false;
  const ambient = { generator: 0, wind: 0 };
  let talk = null; // running voice

  // ---- graph ----

  function gain(value, target) {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(target);
    return g;
  }

  function filter(type, frequency, Q, target) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = Q;
    f.connect(target);
    return f;
  }

  function loop(buffer, target, rate = 1) {
    const s = ctx.createBufferSource();
    s.buffer = buffer;
    s.loop = true;
    s.playbackRate.value = rate;
    s.connect(target);
    s.start(0, Math.random() * buffer.duration);
    return s;
  }

  function lfo(frequency, depth, param) {
    const o = ctx.createOscillator();
    o.frequency.value = frequency;
    o.connect(gain(depth, param));
    o.start();
  }

  function makeBuffer(seconds, sample) {
    const buffer = ctx.createBuffer(1, Math.floor(seconds * ctx.sampleRate), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = sample();
    return buffer;
  }

  function build() {
    // master -> limiter -> soft ceiling at 0.9 -> mute
    const mute = gain(muted ? 0 : 1, ctx.destination);
    const ceiling = ctx.createWaveShaper();
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) {
      const x = i / 1024 - 1;
      const m = Math.abs(x);
      // Linear up to 0.6, then bent smoothly towards 0.9.
      curve[i] = Math.sign(x) * (m < 0.6 ? m : 0.6 + 0.3 * Math.tanh((m - 0.6) / 0.3));
    }
    ceiling.curve = curve;
    ceiling.connect(mute);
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

    // Distant generator: 25 Hz firing rate with overtones, dulled by distance.
    const generator = gain(0, master);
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
    const wind = gain(0, master);
    const body = filter('lowpass', 320, 0.8, gain(0.7, wind));
    lfo(0.07, 130, body.frequency);
    loop(white, body, 0.8);
    const whistleGain = gain(0.12, wind);
    const whistle = filter('bandpass', 750, 6, whistleGain);
    lfo(0.11, 220, whistle.frequency);
    lfo(0.053, 0.09, whistleGain.gain);
    loop(white, whistle);

    out = { mute, master, receive, white, hissGain, hissThin, popGain, generator, wind };
  }

  // Click-free move of a parameter to a value.
  const glide = (param, value, time = 0.05) => param.setTargetAtTime(value, ctx.currentTime, time);

  function applyNoise() {
    const q = noiseQuality;
    const open = q !== null;
    // Full hiss without signal; with a better signal it gets quieter and thinner, and near
    // the FM threshold single pops remain.
    glide(out.hissGain.gain, open ? 0.3 * (1 - q) ** 1.8 : 0, 0.03);
    glide(out.hissThin.frequency, 300 + 1900 * (q ?? 0), 0.05);
    glide(out.popGain.gain, open ? 1.6 * q * (1 - q) ** 1.2 : 0, 0.03);
  }

  function applyAmbience() {
    glide(out.generator.gain, 0.22 * ambient.generator, 0.6);
    glide(out.wind.gain, 0.5 * ambient.wind, 0.8);
  }

  // ---- one-shot building blocks ----

  const running = () => out !== null && ctx.state !== 'closed';

  // Gain with attack and exponential decay, always from and to silence.
  function envelope(t, level, attack, decay, target) {
    const g = gain(0, target);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.exponentialRampToValueAtTime(SILENT, t + attack + decay);
    g.gain.linearRampToValueAtTime(0, t + attack + decay + 0.005);
    return g;
  }

  function freeAfter(source, ...nodes) {
    source.onended = () => {
      for (const n of [source, ...nodes]) n.disconnect();
    };
  }

  function burst(t, { type = 'bandpass', frequency, Q = 1, level, attack = 0.002, decay, target = out.master }) {
    const env = envelope(t, level, attack, decay, target);
    const f = filter(type, frequency, Q, env);
    const s = ctx.createBufferSource();
    s.buffer = out.white;
    s.connect(f);
    s.start(t, Math.random() * 3);
    s.stop(t + attack + decay + 0.02);
    freeAfter(s, f, env);
  }

  function tone(t, frequency, duration, { level = 0.16, type = 'sine', to = frequency } = {}) {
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
  function chirp(t) {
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

  // ---- voice ----

  // One phrase of nonsense syllables: a buzz through two moving formants. Returns its end time.
  function phrase(t, target, pitch) {
    const formants = [[700, 1150], [480, 1750], [320, 2150], [430, 900], [350, 750]];
    const syllables = Math.floor(rand(4, 10));
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    const amp = gain(0, target);
    const f1 = filter('bandpass', 500, 5, amp);
    const f2 = filter('bandpass', 1400, 7, amp);
    o.connect(f1);
    o.connect(f2);
    o.frequency.setValueAtTime(pitch * 1.1, t);
    amp.gain.setValueAtTime(0, t);
    let at = t;
    for (let i = 0; i < syllables; i++) {
      const length = rand(0.1, 0.22);
      const [a, b] = formants[Math.floor(Math.random() * formants.length)];
      f1.frequency.setTargetAtTime(a, at, 0.025);
      f2.frequency.setTargetAtTime(b, at, 0.03);
      // Pitch falls towards the end of the phrase, as in a statement.
      o.frequency.linearRampToValueAtTime(pitch * (1.12 - (0.25 * i) / syllables) * rand(0.95, 1.06), at + length);
      if (Math.random() < 0.4) burst(at, { frequency: rand(2000, 3000), level: 0.08, attack: 0.01, decay: 0.05, target });
      amp.gain.setTargetAtTime(rand(0.6, 0.9), at, 0.018);
      amp.gain.setTargetAtTime(0.04, at + length * 0.7, 0.02);
      at += length;
    }
    amp.gain.setTargetAtTime(0, at, 0.02);
    o.start(t);
    o.stop(at + 0.2);
    freeAfter(o, f1, f2, amp);
    return at + 0.1;
  }

  function stopVoice() {
    if (!talk) return;
    const { bus, timer } = talk;
    clearTimeout(timer);
    talk = null;
    glide(bus.gain, 0, 0.02);
    setTimeout(() => bus.disconnect(), 2500); // after the last scheduled phrase
  }

  // ---- public API ----

  return {
    get unlocked() {
      return running() && ctx.state === 'running';
    },
    get muted() {
      return muted;
    },

    /** Call from a user gesture (click, key, touchend); safe to call again. -> Promise<boolean> */
    async unlock() {
      try {
        if (!ctx) {
          const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
          if (!opts.context && !Context) return false;
          ctx = opts.context ?? new Context({ latencyHint: 'interactive' });
          build();
          applyNoise();
          applyAmbience();
        }
        // An offline context for tests must not be resumed here.
        if (!opts.context && ctx.state !== 'running') await ctx.resume();
        return ctx.state === 'running';
      } catch (error) {
        console.warn('Audio is not available', error);
        return false;
      }
    },

    /** Receiver noise for a signal quality 0..1; null closes the squelch (silence). */
    setNoise(quality) {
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
      burst(ctx.currentTime, { type: 'highpass', frequency: 400, Q: 0.5, level: 0.24, attack: 0.004, decay: 0.16, target: out.receive });
    },

    /** Push-to-talk click. While pressed the receiver is silent, as on a real handheld. No roger beep. */
    ptt(on) {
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
    beep(kind) {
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

    /** {generator: 0..1, wind: 0..1}; true means 1, missing keys keep their value. */
    ambience(levels = {}) {
      for (const key of Object.keys(ambient)) {
        if (levels[key] !== undefined) ambient[key] = clamp01(levels[key]);
      }
      if (running()) applyAmbience();
    },

    /** One footstep. surface: 'snow' or 'asphalt'. */
    step(surface = 'snow') {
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
      } else {
        burst(t, { type: 'lowpass', frequency: 420, level: 0.35 * v, decay: 0.06 });
        burst(t + 0.004, { frequency: rand(1500, 2100), Q: 1.2, level: 0.1 * v, decay: 0.03 });
        burst(t + rand(0.07, 0.09), { frequency: 1200, Q: 1, level: 0.06 * v, attack: 0.004, decay: 0.04 });
      }
    },

    /**
     * Radio voice as babble without words. on: true, false, or a duration in seconds.
     * pitch in Hz tells speakers apart (about 100..220).
     */
    voice(on, { pitch = 130 } = {}) {
      stopVoice();
      if (!on || !running()) return;
      const bus = gain(0.5, out.receive);
      const self = (talk = { bus, timer: 0 });
      const end = typeof on === 'number' ? ctx.currentTime + on : Infinity;
      let next = ctx.currentTime + 0.03;
      const more = () => {
        if (talk !== self) return;
        if (ctx.currentTime >= end) return stopVoice();
        // Keep one phrase ahead; a throttled timer only makes the pause longer.
        if (next - ctx.currentTime < 0.4 && next < end) {
          next = phrase(Math.max(next, ctx.currentTime + 0.02), bus, pitch) + rand(0.1, 0.35);
        }
        self.timer = setTimeout(more, 100);
      };
      more();
    },

    setMuted(value) {
      muted = Boolean(value);
      if (running()) glide(out.mute.gain, muted ? 0 : 1, 0.015);
    },

    /** Stops everything and releases the audio device. */
    dispose() {
      stopVoice();
      if (ctx && ctx.state !== 'closed') ctx.close?.();
      out = null;
    },
  };
}
