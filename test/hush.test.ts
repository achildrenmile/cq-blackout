// While the player speaks into his microphone the game is silent, and afterwards it is always heard again.
import assert from 'node:assert/strict';
import type { Sound } from '../src/audio/audio.ts';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createRadioSound } from '../src/audio/radio-sound.ts';
import { createBus } from '../src/core/bus.ts';
test('silent from the key to its end, also when the recogniser fails on the way', () => {
  const bus = createBus(), log: unknown[] = []; createRadioSound(bus, new Proxy({} as Sound, { get: (_, k) => (v: unknown) => { if (k === 'mute') log.push(v); } }));
  bus.emit('speech:on', { on: true }); bus.emit('speech:on', { on: false }); assert.deepEqual(log, [true, false]);
  bus.emit('speech:on', { on: true }); bus.emit('speech:heard', { heard: null, short: true }); assert.equal(log.at(-1), false);
});
// Two functions called hush once stood in audio.ts, the second one took the place of the first, and no voice could be stopped any more.
test('every function of the sound has a name of its own', () => {
  const names = [...readFileSync(new URL('../src/audio/audio.ts', import.meta.url), 'utf8').matchAll(/^ {4}(?:async |get |set )?(\w+)\([^\n]*\) \{/gm)].map((m) => m[1]).filter((n) => !['if', 'for', 'while', 'switch', 'function'].includes(n));
  assert.ok(names.includes('hush') && names.includes('mute') && names.length > 15); assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});
