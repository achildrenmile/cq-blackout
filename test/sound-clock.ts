// A sound context without sound, for day2-sounds.test.ts and day3-sounds.test.ts.
export type Source = { from: number; to: number; ended: boolean; onended: (() => void) | null };
export type Param = { value: number; aims: number[] };
/** A context whose clock is moved by hand. It keeps every source and everything that is connected. */
export function clockwork() {
  const sources: Source[] = [], links = new Map<object, Set<object>>(), bad: string[] = [];
  const time = (t: number, what: string) => { if (!Number.isFinite(t) || t < 0) bad.push(`${what} at ${t}`); };
  const param = (): Param & Record<string, unknown> => ({ value: 0, aims: [], setTargetAtTime(v: number, t: number, c: number) { this.aims.push(v); time(t, 'aim'); if (!(c > 0) || !Number.isFinite(v)) bad.push('aim'); }, setValueAtTime(v: number, t: number) { time(t, 'set'); if (!Number.isFinite(v)) bad.push('set'); }, linearRampToValueAtTime(v: number, t: number) { time(t, 'ramp'); if (!Number.isFinite(v)) bad.push('ramp'); }, exponentialRampToValueAtTime(v: number, t: number) { time(t, 'curve'); if (!(v > 0)) bad.push(`curve to ${v}`); } });
  const node = () => { const n: Record<string, unknown> = { connect(to: object) { if (!links.has(n)) links.set(n, new Set()); links.get(n)!.add(to); }, disconnect() { links.delete(n); }, setPeriodicWave() {} }; for (const p of ['gain', 'frequency', 'Q', 'playbackRate', 'pan', 'threshold', 'knee', 'ratio', 'attack', 'release']) n[p] = param(); return n; };
  const source = () => { const s: Source = { from: NaN, to: Infinity, ended: false, onended: null }; sources.push(s); return Object.assign(node(), { set onended(f: () => void) { s.onended = f; }, start(t = 0) { s.from = t; }, stop(t = 0) { if (Number.isNaN(s.from)) throw new Error('not started'); time(t, 'stop'); s.to = t; } }); };
  const c: Record<string, unknown> & { currentTime: number } = { state: 'running', currentTime: 0, sampleRate: 800, destination: {}, createBufferSource: source, createOscillator: source, createPeriodicWave: () => ({}), createBuffer: (_: number, n: number, rate: number) => ({ duration: n / rate, getChannelData: () => new Float32Array(n) }) };
  for (const n of ['Gain', 'BiquadFilter', 'WaveShaper', 'DynamicsCompressor', 'StereoPanner']) c[`create${n}`] = node;
  return { c, sources, links, bad, context: c as unknown as AudioContext, /** Sources that sound or will sound. */ get alive() { return sources.filter((s) => !s.ended); }, go(to: number) { c.currentTime = to; for (const s of sources) if (!s.ended && s.to <= to) { s.ended = true; s.onended?.(); } } };
}
