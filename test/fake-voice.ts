// "Selbst sprechen" without a microphone and without a recogniser: both are fakes, the rest is the game. For the tests.
import assert from 'node:assert/strict';
import type { Bus } from '../src/core/bus.ts';
import type { Mic } from '../src/speech/mic.ts';
import { createSpeech } from '../src/speech/speech.ts';

export const soon = (ms = 5) => new Promise((go) => setTimeout(go, ms));
/** speak(text): the key goes down, the text is what the recogniser hears, the key goes up. */
export async function engine(bus: Bus, { request = () => undefined }: Partial<Pick<Parameters<typeof createSpeech>[1], 'request'>> = {}) {
  const mic = { open: 0 }, e = { said: '', mic, lists: [] as string[][] };
  const speech = createSpeech(bus, { streets: [], request, bytes: 1e6, rate: () => 48000, have: async () => null, make: async () => ({ prepare(_, list) { e.lists.push(list!); }, start() {}, feed() {}, async stop() { return e.said.split(' ').filter(Boolean).map((w): [string, number] => [w, 1]); }, close() {} }),
    mic: async () => { mic.open++; let live = true; return { get live() { return live; }, rate: 48000, record(fn) { fn(new Float32Array(9).fill(0.1)); }, async pause() {}, close() { if (live) mic.open--; live = false; } } as Mic; } });
  bus.emit('speech:want', { what: 'on' }); await soon(); bus.emit('speech:want', { what: 'load' }); await soon(); assert.equal(speech.state, 'ready');
  return { ...e, speech, set said(t: string) { e.said = t; }, async speak(text: string) { e.said = text; bus.emit('speech:key', { on: true }); await soon(); assert.equal(mic.open, 1); bus.emit('speech:key', { on: false }); await soon(); assert.equal(mic.open, 0); } };
}
