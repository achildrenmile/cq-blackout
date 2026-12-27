// While the player speaks into his microphone the game is silent, and afterwards it is always heard again.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRadioSound } from '../src/audio/radio-sound.js';
import { createBus } from '../src/core/bus.js';
test('silent from the key to its end, also when the recogniser fails on the way', () => {
  const bus = createBus(), log = []; createRadioSound(bus, new Proxy({}, { get: (_, k) => (v) => { if (k === 'hush') log.push(v); } }));
  bus.emit('speech:on', { on: true }); bus.emit('speech:on', { on: false }); assert.deepEqual(log, [true, false]);
  bus.emit('speech:on', { on: true }); bus.emit('speech:heard', { heard: null, short: true }); assert.equal(log.at(-1), false);
});
