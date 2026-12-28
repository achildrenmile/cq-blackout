import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio, type Sound } from '../src/audio/audio.ts';

function useAll(audio: Sound) {
  audio.setNoise(0);
  audio.setNoise(0.5);
  audio.setNoise(null);
  audio.ambience({ generator: 0.5, wind: true });
  audio.ptt(true);
  audio.ptt(false);
  for (const kind of ['send', 'ack', 'error', 'other']) audio.beep(kind as 'send');
  audio.knock();
  audio.step('snow');
  audio.step('asphalt');
  audio.squelch();
  audio.setVolume(0, 0);
}

// Accepts every call and property a Web Audio graph needs, and counts created nodes.
type Fake = { state: string; currentTime: number; created: number; events: EventTarget; [name: string]: unknown };
function fakeContext() {
  const context: Fake = { state: 'suspended', currentTime: 0, sampleRate: 8000, destination: {}, created: 0 } as unknown as Fake;
  const param = () => ({ value: 0, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => {
    context.created++;
    const n: Record<string, unknown> = { connect() {}, disconnect() {}, start() {}, stop() {}, setPeriodicWave() {} };
    for (const p of ['gain', 'frequency', 'Q', 'playbackRate', 'threshold', 'knee', 'ratio', 'attack', 'release']) n[p] = param();
    return n;
  };
  for (const name of ['Gain', 'BiquadFilter', 'BufferSource', 'Oscillator', 'WaveShaper', 'DynamicsCompressor']) context[`create${name}`] = node;
  context.createPeriodicWave = () => ({});
  context.createBuffer = (_: number, length: number, rate: number) => ({ duration: length / rate, getChannelData: () => new Float32Array(length) });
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
  let context: Fake = null!;
  globalThis.AudioContext = function AudioContext() {
    contexts++;
    return (context = fakeContext());
  } as unknown as typeof AudioContext;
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
    delete (globalThis as Page).AudioContext;
  }
});

/** What the fakes take away again. */
type Page = { AudioContext?: unknown; document?: unknown; addEventListener?: unknown };
// A browser that puts the sound to sleep. how: what resume() does.
function phone(t: test.TestContext, { how = 'works', session }: { how?: string; session?: object } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const win = new EventTarget(), doc = Object.assign(new EventTarget(), { hidden: false }), calls: string[] = [], had = Object.getOwnPropertyDescriptor(globalThis, 'navigator'); let ctx: Fake, stuck = false, made = 0;
  const go = (s: string) => { if (ctx.state !== s) { ctx.state = s; ctx.events.dispatchEvent(new Event('statechange')); } };
  globalThis.AudioContext = function AudioContext() { made++; ctx = fakeContext(); ctx.events = new EventTarget(); ctx.addEventListener = (...a: Parameters<EventTarget['addEventListener']>) => ctx.events.addEventListener(...a);
    ctx.resume = () => { calls.push('resume'); if (how === 'rejects') return Promise.reject(new Error('no')); if (how === 'hangs') return new Promise(() => {}); go('running'); return Promise.resolve(); }; ctx.suspend = () => { calls.push('suspend'); stuck = false; go('suspended'); return Promise.resolve(); }; return ctx; } as unknown as typeof AudioContext;
  (globalThis as Page).document = doc; (globalThis as Page).addEventListener = win.addEventListener.bind(win); Object.defineProperty(globalThis, 'navigator', { value: session ?? {}, configurable: true });
  t.after(() => { audio.dispose(); const page = globalThis as Page; delete page.AudioContext; delete page.document; delete page.addEventListener; Object.defineProperty(globalThis, 'navigator', had!); });
  const said: boolean[] = [], audio = createAudio({ onState: () => said.push(audio.waiting) });
  return { audio, calls, said, get made() { return made; }, get ctx() { return ctx; }, set how(v: string) { how = v; }, go, stick() { stuck = true; },
    touch: () => win.dispatchEvent(new Event('touchend')), show(on: boolean) { doc.hidden = !on; doc.dispatchEvent(new Event('visibilitychange')); },
    pass(ms: number) { for (let i = 0; i < ms; i += 50) { if (ctx.state === 'running' && !stuck) ctx.currentTime += 0.05; t.mock.timers.tick(50); } } };
}
test('before the first touch the sound waits, and any touch lets it run', async (t) => {
  const p = phone(t, { how: 'hangs' }); p.audio.unlock(); p.pass(1000); assert.ok(p.audio.waiting && !p.audio.asleep); p.how = 'works'; p.touch(); p.pass(1000); assert.ok(p.audio.unlocked && !p.audio.waiting); assert.equal(p.said.at(-1), false);
});
for (const state of ['suspended', 'interrupted']) for (const how of ['rejects', 'hangs']) test(`back on the page, ${state}, resume() ${how}: it says so, and the next touch helps`, async (t) => {
  const p = phone(t); await p.audio.unlock(); p.pass(1000); p.show(false); assert.ok(!p.audio.waiting, 'nobody looks'); p.go(state); p.how = how; p.show(true); p.pass(2000);
  assert.ok(p.audio.waiting && p.audio.asleep); assert.equal(p.said.at(-1), true); p.how = 'works'; p.touch(); p.pass(1000); assert.ok(!p.audio.waiting && !p.audio.asleep); assert.equal(p.made, 1);
});
test('a context that says it runs while its clock stands: noticed, put to sleep and woken once', async (t) => {
  const p = phone(t); await p.audio.unlock(); p.pass(1000); p.stick(); p.pass(1600); assert.ok(p.audio.waiting && p.audio.asleep); p.calls.length = 0; p.touch(); p.pass(2000);
  assert.deepEqual(p.calls, ['suspend', 'resume']); assert.ok(!p.audio.waiting); p.calls.length = 0; for (let i = 0; i < 5; i++) { p.touch(); p.pass(300); } p.pass(1000); assert.deepEqual(p.calls, [], 'a healthy one is left alone');
});
test('an audio session that throws does no harm', async (t) => {
  const p = phone(t, { session: { audioSession: { set type(v: string) { throw new Error('no'); } } } }); assert.equal(await p.audio.unlock(), true);
});
