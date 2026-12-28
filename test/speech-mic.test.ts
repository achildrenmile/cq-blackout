import assert from 'node:assert/strict';
import test from 'node:test';
import { openMic } from '../src/speech/mic.ts';

// An iPhone in short: no microphone as long as the page is set to play only.
function phone({ refuse = false } = {}) {
  const session = { type: 'playback' }, seen: string[] = [], track = { readyState: 'live', stop() { this.readyState = 'ended'; seen.push(`stop in ${session.type}`); }, getSettings: () => ({}) };
  const set = (k: string, value: unknown) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  set('navigator', { audioSession: session, mediaDevices: { async getUserMedia() { seen.push(`ask in ${session.type}`); if (session.type === 'playback') throw new DOMException('', 'InvalidStateError'); if (refuse) throw new DOMException('', 'NotAllowedError'); return { getTracks: () => [track], getAudioTracks: () => [track] }; } } });
  set('AudioContext', class { state = 'running'; sampleRate = 48000; audioWorklet = { addModule: async () => {} }; createMediaStreamSource() { return { connect() {} }; } async close() {} });
  set('AudioWorkletNode', class { port = { postMessage() {} }; });
  return { session, seen };
}
test('iPhone: the microphone opens in the mode for recording, and the game gets its own mode back', async () => {
  const { session, seen } = phone(), mic = await openMic(); assert.equal(session.type, 'play-and-record'); assert.ok(mic.live);
  mic.close(); assert.deepEqual(seen, ['ask in play-and-record', 'stop in play-and-record']); assert.equal(session.type, 'playback');
});
test('iPhone: after a no the game plays as before', async () => {
  const { session } = phone({ refuse: true }); await assert.rejects(openMic(), { name: 'NotAllowedError' }); assert.equal(session.type, 'playback');
});
test('a browser without audioSession', async () => { phone().session.type = 'none'; delete (navigator as { audioSession?: unknown }).audioSession; (await openMic()).close(); });
