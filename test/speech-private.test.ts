// What the player says stays on the device and is not kept. The legal conditions are listed in docs/architecture.md, "Speaking oneself".
import assert from 'node:assert/strict';
import type { Bus } from '../src/core/bus.ts';
import type { Events, RadioState } from '../src/core/events.ts';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { createBus } from '../src/core/bus.ts';
import { REQUESTS } from '../src/story/day1-content.ts';
import type { Mic } from '../src/speech/mic.ts';
import { createSpeech, type SpeechOptions } from '../src/speech/speech.ts';
import { createSwitch } from '../src/speech/switch.ts';

const soon = () => new Promise((go) => setTimeout(go, 10)), dir = new URL('../src/speech/', import.meta.url), files = readdirSync(dir).filter((f) => /\.[jt]s$/.test(f)), name = (f: string) => f.replace(/\.[jt]s$/, ''), code = Object.fromEntries(files.map((f) => [name(f), readFileSync(new URL(f, dir), 'utf8').replace(/^\s*\/\/.*$/gm, '')]));
test('only two places ask for something, and nothing is written down but the files', () => {
  for (const [f, text] of Object.entries(code)) {
    assert.doesNotMatch(text, /console\.|localStorage|sessionStorage|sendBeacon|WebSocket|XMLHttpRequest|RTCPeer|MediaRecorder|document\.cookie|history\.|location\.(?!href)|SpkModel|SpeechRecognition/, f);
    assert.equal(/fetch\(/.test(text), ['files', 'switch'].includes(f), `${f} asks for something`); assert.equal(/\bcaches\b|indexedDB/.test(text), ['files', 'switch'].includes(f), `${f} keeps something`);
  }
  assert.doesNotMatch(code.files + code.switch, /method|body:/, 'only asks, never sends');
});
/** The whole way with a fake microphone. SECRET is only in what was said, not in an answer. */
const SECRET = 'geheimwort';
async function talk() {
  const bus = createBus(), out: [string, unknown][] = [], mic = { opened: 0, open: 0, heard: 0 }; let to: ((block: Float32Array) => void) | null = null, said = `Karl Moser ${SECRET} Nebelgasse 14 eine Packung Insulin dringend`; const emit = bus.emit.bind(bus); bus.emit = (t, ...e) => { out.push([t, e[0]]); return emit(t, ...e); };
  const speech = createSpeech(bus, { streets: [], request: (id) => REQUESTS[id], bytes: 52e6, rate: () => 48000, have: async () => null, make: async () => ({ prepare() {}, start() {}, feed() { mic.heard++; }, async stop() { return said.split(' ').map((w) => [w, 1]); }, close() {} }),
    mic: async () => { mic.opened++; mic.open++; const m: Omit<Mic, 'live'> & { live: boolean } = { live: true, rate: 48000, record(fn) { to = fn; fn(new Float32Array(9).fill(0.1)); }, async pause() { to = null; }, close() { if (this.live) mic.open--; this.live = false; to = null; } }; return m; } });
  emit('speech:want', { what: 'on' }); await soon(); emit('speech:want', { what: 'load' }); await soon(); return { bus, out, mic, speech, emit, get to() { return to; }, radio: (o: Partial<RadioState> = {}) => emit('radio:state', { phase: 'message', current: 'insulin', mode: 'pmr', busy: false, ...o } as RadioState) };
}
test('of the recognised text only the five answers go on', async () => {
  const g = await talk(); g.radio(); await soon(); g.emit('speech:key', { on: true }); await soon(); g.emit('speech:key', { on: false }); await soon();
  const heard = g.out.find(([t]) => t === 'speech:heard')![1] as Events['speech:heard']; assert.deepEqual(Object.keys(heard), ['heard']); assert.deepEqual(Object.keys(heard.heard!), ['who', 'what', 'where', 'count', 'urgency']); assert.equal(heard.heard!.where!.id, 'nebelgasse');
  assert.doesNotMatch(JSON.stringify(g.out), new RegExp(SECRET, 'i'));
});
test('the microphone: closed until the key is pressed for a message, taken from only while it is down, free as soon as it is up or the switch is off', async () => {
  const g = await talk(); const press = async () => { g.emit('speech:key', { on: true }); await soon(); g.emit('speech:key', { on: false }); await soon(); };
  assert.equal(g.mic.open, 0); const before = g.mic.opened; g.radio(); await soon(); assert.equal(g.mic.open, 0, 'due is not enough'); assert.equal(g.mic.opened, before);
  g.emit('speech:key', { on: true }); await soon(); assert.ok(g.to); assert.equal(g.out.filter(([t]) => t === 'speech:live').length, 1, 'now the game says: speak'); g.emit('speech:key', { on: false }); await soon(); assert.equal(g.to, null);
  for (const o of [{ mode: 'mesh' }, { phase: 'readback' }, { phase: 'idle', current: null }] as Partial<RadioState>[]) { g.radio(); await press(); assert.equal(g.mic.open, 0, 'closed as soon as the key is up'); g.radio(o); await soon(); assert.equal(g.mic.open, 0, JSON.stringify(o)); }
  g.radio(); await soon(); g.emit('speech:key', { on: true }); await soon(); g.emit('speech:want', { what: 'off' }); await soon(); assert.equal(g.mic.open, 0); assert.equal(g.to, null);
});
test('off means: nothing is loaded, not even the program; one press loads it once', async () => {
  const bus = createBus(), states = []; let loads = 0; bus.on('speech:state', (e) => states.push(e.state)); bus.on('speech:want', () => {});
  const got: string[] = [], s = createSwitch(bus, {} as SpeechOptions, async () => { loads++; return { createSpeech: (b: Bus) => { b.on('speech:want', (e) => got.push(e.what)); return { speaks: () => true, resume: async () => {} }; } } as unknown as Awaited<ReturnType<NonNullable<Parameters<typeof createSwitch>[2]>>>; });
  assert.equal(s.speaks('insulin'), false); bus.emit('radio:state', { phase: 'message', current: 'insulin' } as RadioState); bus.emit('speech:key', { on: true }); bus.emit('speech:want', { what: 'off' }); await soon(); assert.equal(loads, 0);
  bus.emit('speech:want', { what: 'on' }); await soon(); bus.emit('speech:want', { what: 'load' }); await soon(); assert.equal(loads, 1); assert.deepEqual(got, ['on', 'load']); assert.equal(s.speaks('insulin'), true);
  const bad = createBus(); let last: Events['speech:state'] = null!; bad.on('speech:state', (e) => { last = e; }); createSwitch(bad, {} as SpeechOptions, async () => { throw new Error('404'); }); bad.emit('speech:want', { what: 'on' }); await soon(); assert.equal(last.state, 'failed'); assert.match(last.text, /nicht geladen/); assert.equal(last.keep, false);
});
