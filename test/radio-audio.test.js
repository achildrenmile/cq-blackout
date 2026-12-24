import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../src/audio/audio.js';

function useAll(audio) {
  audio.setNoise(0);
  audio.setNoise(0.5);
  audio.setNoise(null);
  audio.ambience({ generator: 0.5, wind: true });
  audio.ptt(true);
  audio.ptt(false);
  for (const kind of ['send', 'ack', 'error', 'other']) audio.beep(kind);
  audio.step('snow');
  audio.step('asphalt');
  audio.voice(true);
  audio.voice(false);
  audio.squelch();
  audio.setMuted(true);
}

// Accepts every call and property a Web Audio graph needs, and counts created nodes.
function fakeContext() {
  const context = { state: 'suspended', currentTime: 0, sampleRate: 8000, destination: {}, created: 0 };
  const param = () => ({ value: 0, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => {
    context.created++;
    const n = { connect() {}, disconnect() {}, start() {}, stop() {}, setPeriodicWave() {} };
    for (const p of ['gain', 'frequency', 'Q', 'playbackRate', 'threshold', 'knee', 'ratio', 'attack', 'release']) n[p] = param();
    return n;
  };
  for (const name of ['Gain', 'BiquadFilter', 'BufferSource', 'Oscillator', 'WaveShaper', 'DynamicsCompressor']) context[`create${name}`] = node;
  context.createPeriodicWave = () => ({});
  context.createBuffer = (_, length, rate) => ({ duration: length / rate, getChannelData: () => new Float32Array(length) });
  context.resume = async () => { context.state = 'running'; };
  context.close = async () => { context.state = 'closed'; };
  return context;
}

test('audio is a silent no-op without Web Audio', async () => {
  const audio = createAudio();
  useAll(audio);
  assert.equal(await audio.unlock(), false);
  assert.equal(audio.unlocked, false);
  assert.equal(audio.muted, true);
  audio.dispose();
});

test('no AudioContext before unlock, one after it', async () => {
  let contexts = 0;
  let context;
  globalThis.AudioContext = function AudioContext() {
    contexts++;
    return (context = fakeContext());
  };
  try {
    const audio = createAudio();
    useAll(audio);
    assert.equal(contexts, 0);
    assert.equal(await audio.unlock(), true);
    assert.equal(await audio.unlock(), true);
    assert.equal(contexts, 1);
    const base = context.created;
    useAll(audio);
    assert.ok(context.created > base);
    audio.dispose();
    useAll(audio);
  } finally {
    delete globalThis.AudioContext;
  }
});
