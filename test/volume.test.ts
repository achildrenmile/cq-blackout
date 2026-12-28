import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../src/audio/audio.ts';
import { STEP, loudness, volumesOf } from '../src/audio/volume.ts';

test('settings from before the sliders keep their meaning', () => {
  assert.deepEqual(volumesOf(undefined), { volume: 100, musicVolume: 100 }); assert.deepEqual(volumesOf({}), { volume: 100, musicVolume: 100 });
  assert.deepEqual(volumesOf({ muted: false, music: true }), { volume: 100, musicVolume: 100 }); assert.deepEqual(volumesOf({ muted: true, music: true }), { volume: 0, musicVolume: 100 });
  assert.deepEqual(volumesOf({ muted: false, music: false }), { volume: 100, musicVolume: 0 }); assert.deepEqual(volumesOf({ muted: true, music: false }), { volume: 0, musicVolume: 0 });
});

test('what was stored comes back, and nonsense does no harm', () => {
  for (let v = 0; v <= 100; v += STEP) assert.deepEqual(volumesOf(JSON.parse(JSON.stringify({ volume: v, musicVolume: 100 - v }))), { volume: v, musicVolume: 100 - v });
  assert.deepEqual(volumesOf({ volume: 40, musicVolume: 60, muted: true, music: false }), { volume: 40, musicVolume: 60 }, 'the sliders count');
  assert.deepEqual(volumesOf({ volume: 250, musicVolume: -3 }), { volume: 100, musicVolume: 0 }); assert.deepEqual(volumesOf({ volume: '30', musicVolume: null }), { volume: 100, musicVolume: 100 });
});

test('the curve: nothing at 0, as before at 100, half as loud in the middle, always rising', () => {
  assert.equal(loudness(0), 0); assert.equal(loudness(100), 1); const db = (v: number) => 20 * Math.log10(loudness(v)); assert.ok(Math.abs(db(50) + 10) < 0.1, `${db(50)} dB`);
  for (let v = STEP; v <= 100; v += STEP) assert.ok(loudness(v) > loudness(v - STEP), `${v}`); assert.ok(db(5) < -40);
});

/** Only what build() needs; every gain writes down where it is sent. */
function context() {
  type Param = { value: number; moves: number[] };
  type Node = { to: unknown[]; gain: Param; [k: string]: unknown };
  const gains: Node[] = [], param = () => ({ value: 0, moves: [] as number[], setTargetAtTime(v: number) { this.moves.push(v); }, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => { const n: Record<string, unknown> & { to: unknown[] } = { to: [], connect(t: unknown) { this.to.push(t); }, disconnect() {}, start() {}, stop() {}, setPeriodicWave() {} }; for (const p of ['gain', 'frequency', 'Q', 'playbackRate', 'threshold', 'knee', 'ratio', 'attack', 'release']) n[p] = param(); return n as Node; };
  const c: Record<string, unknown> = { state: 'running', currentTime: 0, sampleRate: 800, destination: {}, createGain() { const g = node(); gains.push(g); return g; }, createBuffer: (_: number, n: number) => ({ duration: 1, getChannelData: () => new Float32Array(n) }), createPeriodicWave: () => ({}) };
  for (const name of ['BiquadFilter', 'BufferSource', 'Oscillator', 'WaveShaper', 'DynamicsCompressor']) c[`create${name}`] = node;
  return { c, overall: () => gains.find((g) => g.to.includes(c.destination)) };
}

test('the sliders move the gain nodes, smoothly, and what was set before the first sound counts', async () => {
  const { c, overall } = context(), audio = createAudio({ context: c as unknown as AudioContext }); audio.setVolume(50, 100); await audio.unlock();
  const g = overall()!.gain; assert.equal(g.value, loudness(50)); g.moves.length = 0;
  audio.setVolume(50, 30); assert.deepEqual(g.moves, [], 'the music does not touch the rest'); audio.setVolume(20, 30); assert.deepEqual(g.moves, [loudness(20)]); assert.equal(g.value, loudness(50), 'no jump');
  assert.ok(!audio.muted); audio.setVolume(0, 30); assert.equal(g.moves.at(-1), 0); assert.ok(audio.muted, 'no hint to tap for sound'); audio.setVolume(5); assert.ok(!audio.muted);
});
