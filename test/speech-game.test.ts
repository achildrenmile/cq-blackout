// The player says the message himself: story and switch, with a fake recogniser and a fake microphone.
import assert from 'node:assert/strict';
import type { Bus } from '../src/core/bus.ts';
import type { Dialog, Events, FieldId, Form, FormValues, RadioState } from '../src/core/events.ts';
import test from 'node:test';
import { createBus } from '../src/core/bus.ts';
import { createDay1, type Day, type DayApi } from '../src/story/day1.ts';
import { REQUESTS } from '../src/story/day1-content.ts';
import type { Mic } from '../src/speech/mic.ts';
import { createSpeech, type Speech, type SpeechOptions } from '../src/speech/speech.ts';
import type { Engine } from '../src/speech/vosk.ts';
import { NAMES } from '../src/world/street-names.ts';
import type { Full } from './story-day1.test.ts';

type Said = Events['speech:heard']['heard'];
/** dialog, form: null while nothing is open. */
type Game = {
  bus: Bus; pos: { x: number; z: number }; up: boolean; ok: boolean; dialogs: Dialog[]; dialog: Full<Dialog>; form: Full<Form>; radio: Full<RadioState>; values?: FormValues;
  api: DayApi; day: Day; wait(t: number): void; say(heard: Partial<NonNullable<Said>> | null): void;
};

const soon = () => new Promise((go) => setTimeout(go, 5));
/** The evening up to the moment in which the message is due, over PMR from the hill. */
function due({ speaks, bus = createBus() }: { speaks?(id: string | null): boolean; bus?: Bus } = {}) {
  const HILL = { x: -1500, z: -900 }, g = { bus, pos: { x: 0, z: 0 }, up: false, ok: true, dialogs: [] } as unknown as Game; // the rest follows below
  bus.on('dialog', (d) => { g.dialog = d as Full<Dialog>; g.dialogs.push(d); }); bus.on('dialog:close', () => { g.dialog = null!; }); bus.on('form:open', (f) => { g.form = f as Full<Form>; }); bus.on('form:submit', () => { g.form = null!; }); bus.on('radio:state', (r) => { g.radio = r as Full<RadioState>; }); bus.on('node:placed', () => { g.up = true; });
  g.api = { bus, speaks: (id) => speaks?.(id) ?? id === 'insulin', playerPos: () => g.pos, places: [{ id: 'leuchtturm', x: 0, z: 0 }, { id: 'kogel', ...HILL }], route: () => ({ ok: g.up && g.ok, path: [], weakest: { quality: g.up && g.ok ? 0.8 : 0 } }) };
  g.day = createDay1(g.api); g.wait = (t: number) => { for (let i = 0; i < t * 10; i++) g.day.update(0.1); };
  g.day.start();
  for (let i = 0; i < 60 && g.radio?.phase !== 'message'; i++) {
    if (g.dialog) { const c = g.dialog.choices; bus.emit('dialog:choice', { id: (c.find((e) => e.id.startsWith('ask:')) ?? c[0]).id }); } else if (g.form) bus.emit('form:submit', { requestId: 'insulin', values: { ...REQUESTS.insulin.answer, ...g.values } });
    else if (g.day.state === 'intro') { bus.emit('radio:call', {}); g.wait(2); } else if (g.day.state === 'request') bus.emit('player:interact', { id: 'moser' }); else if (g.day.state === 'climb') { g.pos = { ...HILL }; g.wait(1); }
    else if (g.day.state === 'place') { const at = g.day.snapshot().build?.at ?? HILL; g.pos = { x: at.x, z: at.z }; bus.emit('player:interact', { id: 'kogel' }); g.wait(3); } else { bus.emit('radio:send', {}); g.wait(4); }
  }
  assert.equal(g.radio.phase, 'message'); g.say = (heard) => { bus.emit('speech:on', { on: true }); bus.emit('speech:on', { on: false }); bus.emit('speech:heard', { heard: heard as Said }); }; return g;
}
const ALL = { who: { id: 'karl' }, what: { id: 'insulin' }, where: { id: 'nebelgasse' }, count: { id: 1 }, urgency: { id: 'dringend' } }, row = (g: Game, id: FieldId) => g.radio.readback.find((r) => r.id === id)!;

test('without the switch nothing is different', () => { const g = due({ speaks: () => false }); assert.ok(!g.radio.speak && !g.radio.crib); g.say(ALL); assert.equal(g.radio.phase, 'message'); g.bus.emit('radio:send', {}); g.wait(4); assert.equal(row(g, 'where').heard, 'Nebelgasse 41'); });
test('everything said: it is read back as it was heard and accepted', () => {
  const g = due(); assert.equal(g.radio.speak, true); assert.equal(g.radio.crib.length, 5); g.say(ALL); assert.equal(g.radio.phase, 'readback'); assert.ok(g.radio.readback.every((r) => r.sent === r.heard));
  g.bus.emit('radio:readback', { ok: true }); g.wait(2); assert.equal(g.day.snapshot().req.insulin.status, 'done');
});
test('something missing: the centre says what it has understood and asks one question, a bare answer is enough', () => {
  const NONE = { who: null, what: null, where: null, count: null, urgency: null };
  let g = due(); g.say({ ...ALL, count: null }); assert.match(g.radio.text, /Verstanden: Karl Moser, 78, Insulin, Nebelgasse 14, .*Wie viele\?/); assert.equal(g.radio.speak, true); assert.deepEqual(g.radio.crib.filter((c) => c.open).map((c) => c.id), ['count']); assert.equal(g.radio.crib.filter((c) => c.got).length, 4);
  g.say({ ...NONE, count: { id: 1 } }); assert.equal(g.radio.phase, 'readback'); assert.ok(g.radio.readback.every((r) => r.sent === r.heard));
  g = due(); g.say({ ...NONE, what: { id: 'insulin' } }); assert.match(g.radio.text, /Verstanden: Insulin\./, 'a single word is kept'); assert.equal((g.radio.text.match(/\?/g) ?? []).length, 1, 'one question, not four'); assert.deepEqual(g.radio.crib.filter((c) => c.got).map((c) => c.id), ['what']);
});
test('a misheard number leads to the correction', () => {
  const g = due(); g.say({ ...ALL, where: { label: 'Nebelgasse 41' } }); assert.equal(row(g, 'where').heard, 'Nebelgasse 41');
  g.bus.emit('radio:readback', { ok: true }); assert.ok(g.dialog, 'Gerti says: read it again'); g.bus.emit('dialog:choice', { id: 'ok' });
  g.bus.emit('radio:readback', { ok: false }); g.wait(3); assert.equal(row(g, 'where').heard, 'Nebelgasse 14'); g.bus.emit('radio:readback', { ok: true }); g.wait(2); assert.equal(g.day.snapshot().req.insulin.status, 'done');
});
test('after one question it goes on: the sheet fills in what was not understood, a wrong word stays to be corrected', () => {
  let g = due(); g.say(null); assert.match(g.radio.text, /nicht verstanden/); g.say(null); assert.equal(g.radio.phase, 'readback'); assert.ok(g.radio.readback.every((r) => r.sent === r.heard));
  g = due(); g.say({ ...ALL, who: null, where: { label: 'Nebelgasse 41' } }); g.say(null); assert.equal(g.radio.phase, 'readback'); assert.equal(row(g, 'who').heard, 'Karl Moser, 78'); assert.equal(row(g, 'where').heard, 'Nebelgasse 41');
});
test('a slip on the sheet does not send him round in circles', () => {
  const sheet = (g: Game, values: FormValues) => { const save = JSON.parse(JSON.stringify(g.day.snapshot())); Object.assign(save.req.insulin.values, values); g.day.restore(save); g.wait(1); };
  let g = due(); sheet(g, { count: '2' }); g.say(ALL); assert.ok(g.radio.readback.every((r) => r.sent === r.heard), 'said right: the sheet is put right'); g.bus.emit('radio:readback', { ok: true }); g.wait(2); assert.equal(g.day.snapshot().req.insulin.status, 'done');
});
test('wrong on the sheet and said wrong: the centre names it at once, asks once, and then it goes on whatever he says', () => {
  const NONE = { who: null, what: null, where: null, count: null, urgency: null };
  for (const answer of [{ ...NONE, who: { id: 'karl' } }, { ...NONE, who: { id: 'moser' } }, NONE, null]) {
    const g = due(), save = JSON.parse(JSON.stringify(g.day.snapshot())); save.req.insulin.values.who = 'moser'; g.day.restore(save); g.wait(1);
    g.say({ ...ALL, who: { id: 'moser' } }); g.bus.emit('radio:readback', { ok: true }); g.wait(3); assert.equal(g.form, null, 'no form'); assert.match(g.radio.text, /noch nicht klar.*Sie haben gemeldet: Frau Moser\. Wer braucht die Hilfe\?/); assert.equal(g.radio.speak, true);
    assert.deepEqual(g.radio.crib.filter((c) => c.open).map((c) => c.text), ['Karl Moser, 78']); assert.equal(g.radio.crib.filter((c) => c.got).length, 4);
    g.say(answer); assert.equal(g.radio.phase, 'readback'); assert.ok(g.radio.readback.every((r) => r.sent === r.heard)); assert.equal(row(g, 'who').heard, 'Karl Moser, 78'); g.bus.emit('radio:readback', { ok: true }); g.wait(3); assert.equal(g.day.snapshot().req.insulin.status, 'done');
  }
});
test('asked again, he may use the key; and without the voice the form comes as before and names what is wrong', () => {
  const start = () => { const g = due(), save = JSON.parse(JSON.stringify(g.day.snapshot())); Object.assign(save.req.insulin.values, { who: 'moser', count: '2' }); g.day.restore(save); g.wait(1); return g; };
  let g = start(); g.say({ ...ALL, who: { id: 'moser' }, count: { id: 2 } }); g.bus.emit('radio:readback', { ok: true }); g.wait(3); g.bus.emit('radio:send', {}); g.wait(4); assert.equal(g.radio.phase, 'readback'); assert.equal(row(g, 'who').sent, 'Karl Moser, 78'); assert.equal(row(g, 'count').sent, '1');
  g = start(); g.api.speaks = () => false; g.bus.emit('radio:send', {}); g.wait(4); for (let i = 0; i < 60 && !g.form; i++) { if (g.dialog) g.bus.emit('dialog:choice', { id: g.dialog.choices[0].id }); else if (g.radio.phase === 'readback' && !g.radio.busy) g.bus.emit('radio:readback', { ok: g.radio.readback.every((r) => r.sent === r.heard) }); g.wait(1); }
  assert.match(g.form.question, /Sie haben gemeldet: Frau Moser, Anzahl 2\./);
});
test('another radio or a lost contact: what was understood stays', () => {
  for (const lose of [(g: Game) => { g.bus.emit('radio:mode', { mode: 'cb' }); g.bus.emit('radio:mode', { mode: 'pmr' }); }, (g: Game) => { g.ok = false; g.say({ urgency: null }); g.ok = true; g.wait(4); }]) {
    const g = due(); g.say({ ...ALL, urgency: null }); lose(g); assert.equal(g.radio.phase, 'idle'); g.bus.emit('radio:send', {}); g.wait(4); assert.equal(g.radio.phase, 'message'); assert.equal(g.radio.crib.filter((c) => c.got).length, 4);
  }
});
test('no answer, a reload in the middle, and the key instead: never stuck', () => {
  let g = due(); g.bus.emit('speech:on', { on: true }); assert.equal(g.radio.busy, true); g.wait(50); assert.equal(g.radio.busy, false);
  g = due(); g.bus.emit('speech:on', { on: true }); const save = JSON.parse(JSON.stringify(g.day.snapshot())); g.api.speaks = () => false; g.day.restore(save); g.wait(50); assert.equal(g.radio.busy, false); assert.ok(!g.radio.speak); g.bus.emit('radio:send', {}); g.wait(4); assert.equal(g.radio.phase, 'readback');
  g = due(); g.say({ ...ALL, who: null }); g.bus.emit('radio:send', {}); g.wait(4); assert.equal(row(g, 'who').heard, 'Karl Moser, 78');
});

type Options = Partial<Omit<SpeechOptions, 'mic' | 'make'>> & { mic?: () => Promise<Partial<Mic>>; make?: () => Promise<Partial<Engine>>; text?: string | null };
type Desk = { bus: Bus; log: Events['speech:state'][]; box: { text: string | null; closed?: boolean }; speech: Speech; readonly last: Events['speech:state'] };
function desk({ mic, make, have, text = 'Karl Moser, Nebelgasse 14, eine Packung Insulin, dringend' }: Options = {}): Desk {
  const bus = createBus(), log: Desk['log'] = [], box: Desk['box'] = { text }; let story = null; bus.on('speech:state', (e) => log.push(e));
  const fakeMic = () => ({ live: true, rate: 48000, open: true, record(fn: (samples: Float32Array) => void) { fn(new Float32Array(10)); }, async pause() {}, close() { this.live = false; box.closed = true; } }), engine = { prepare() {}, start() {}, feed() {}, async stop() { if (box.text === null) throw new Error('gone'); return box.text.split(' ').map((w) => [w, 1]); }, close() {} };
  const speech = createSpeech(bus, { streets: NAMES, request: () => REQUESTS.insulin, mic: (mic ?? (async () => fakeMic())) as SpeechOptions['mic'], bytes: 52e6, rate: () => 48000, have: have ?? (async () => null), make: (make ?? (async () => engine)) as SpeechOptions['make'] });
  return { bus, log, box, speech, get last() { return log.at(-1)!; } };
}
test('the switch says how much is loaded, then loads, then asks for the microphone', async () => {
  const d = desk(); assert.equal(d.speech.speaks('insulin'), false); d.bus.emit('speech:want', { what: 'on' }); await soon(); assert.equal(d.last.state, 'asked'); assert.match(d.last.text, /52 MB/); assert.match(d.last.text, /nur auf deinem Gerät/);
  d.bus.emit('speech:want', { what: 'load' }); await soon(); assert.deepEqual([...new Set(d.log.map((e) => e.state))], ['asked', 'loading', 'ready']); assert.match(d.log.at(-2)!.text, /Mikrofon/); assert.equal(d.last.keep, true); assert.equal(d.box.closed, true, 'no open microphone while nothing is due');
  assert.equal(d.speech.speaks('insulin'), true); assert.equal(d.speech.speaks('farm'), true); assert.equal(d.speech.speaks('nothing'), false); d.bus.emit('speech:want', { what: 'off' }); assert.equal(d.speech.speaks('insulin'), false);
});
test('switched on last time: from what is there, and never loaded again without a question', async () => {
  let made = 0; const make = async () => { made++; return { prepare() {}, start() {}, feed() {}, close() {} }; };
  const there = desk({ make, have: async () => true }); await there.speech.resume(); await soon(); assert.equal(there.last.state, 'ready'); assert.equal(made, 1);
  const gone = desk({ make }); await gone.speech.resume(); await soon(); assert.equal(gone.last.state, 'asked'); assert.equal(gone.last.keep, undefined); assert.equal(made, 1); // cleared away by the browser, or it is the model of the other language
});
test('refused, no microphone, not loaded: one sentence, and the buttons stay', async () => {
  for (const [o, words] of [[{ mic: async () => { throw new DOMException('', 'NotAllowedError'); } }, /nicht erlaubt/], [{ mic: async () => { throw new DOMException('', 'NotFoundError'); } }, /Kein Mikrofon/], [{ make: async () => { throw new Error('404'); } }, /nicht geladen/]] as [Options, RegExp][]) {
    const warn = console.warn; console.warn = () => {}; const d = desk(o); d.bus.emit('speech:want', { what: 'on' }); await soon(); d.bus.emit('speech:want', { what: 'load' }); await soon(); console.warn = warn; assert.equal(d.last.state, 'failed'); assert.match(d.last.text, words); assert.equal(d.last.keep, false); assert.equal(d.speech.speaks('insulin'), false);
  }
});
test('from the key to the readback, and a recogniser that dies on the way', async () => {
  const d = desk(); d.bus.emit('speech:want', { what: 'on' }); await soon(); d.bus.emit('speech:want', { what: 'load' }); await soon();
  const g = due({ bus: d.bus, speaks: (id: string | null) => d.speech.speaks(id) }); assert.equal(g.radio.speak, true);
  d.bus.emit('speech:key', { on: true }); await soon(); d.bus.emit('speech:key', { on: false, short: true }); await soon(); assert.equal(g.radio.phase, 'message'); assert.equal(g.radio.speak, true, 'a short press is no try');
  d.bus.emit('speech:key', { on: true }); await soon(); assert.equal(g.radio.busy, true); d.bus.emit('speech:key', { on: false }); await soon(); assert.equal(g.radio.phase, 'readback');
  const e = desk({ text: null }); e.bus.emit('speech:want', { what: 'on' }); await soon(); e.bus.emit('speech:want', { what: 'load' }); await soon(); const k = due({ bus: e.bus, speaks: (id: string | null) => e.speech.speaks(id) });
  const warn = console.warn; console.warn = () => {}; e.bus.emit('speech:key', { on: true }); await soon(); e.bus.emit('speech:key', { on: false }); await soon(); console.warn = warn; assert.equal(k.radio.busy, false); assert.ok(!k.radio.speak); assert.match(e.last.text, /antwortet nicht/);
});

/** The beginning, with speech.ts behind it. */
async function hello(o?: Options, api?: Partial<DayApi>) {
  const d = desk(o) as Desk & Pick<Game, 'radio' | 'day' | 'wait'> & { key(on: boolean, short?: boolean): Promise<void> }; let asked = 0; d.bus.on('radio:state', (r) => { d.radio = r as Full<RadioState>; }); d.bus.emit('speech:want', { what: 'on' }); await soon(); d.bus.emit('speech:want', { what: 'load' }); await soon();
  d.day = createDay1({ bus: d.bus, speaks: (id) => d.speech.speaks(id), playerPos: () => ({ x: 0, z: 0 }), places: [{ id: 'leuchtturm', x: 0, z: 0 }], route: () => ({ ok: false, path: [], weakest: { quality: 0 } }), ...api }); d.day.start();
  d.wait = (t: number) => { for (let i = 0; i < t * 10; i++) d.day.update(0.1); }; d.key = async (on, short) => { d.bus.emit('speech:key', { on, short }); await soon(); }; return d;
}
test('the answer to Gerti is said by the player: she waits until the key is up, and any words will do', async () => {
  let words = 0; const make = async () => ({ prepare() { words++; }, start() { words++; }, feed() { words++; }, async stop() { words++; return []; }, close() {} }), d = await hello({ make }); assert.equal(d.radio.speak, true); assert.equal<unknown>(d.radio.crib, undefined, 'no sheet, so the other radios stay in view'); assert.match(d.radio.text, /mit deinen Worten/);
  await d.key(true); d.wait(8); assert.equal(d.day.state, 'intro', 'she does not answer while he speaks'); assert.equal(d.radio.speaking, true);
  await d.key(false); d.wait(1); assert.equal(d.day.state, 'request'); assert.equal(d.radio.busy, false); assert.equal(words, 0, 'nothing is recognised'); assert.equal(d.box.closed, true, 'the microphone is closed');
});
test('a short press is no answer, the button goes on without a word, and only PMR reaches her', async () => {
  let d = await hello(); await d.key(true); await d.key(false, true); assert.equal(d.day.state, 'intro'); assert.equal(d.radio.speak, true); assert.equal(d.radio.busy, false);
  d.bus.emit('radio:mode', { mode: 'cb' }); assert.ok(!d.radio.speak); d.bus.emit('radio:mode', { mode: 'pmr' }); d.bus.emit('radio:call', {}); d.wait(2); assert.equal(d.day.state, 'request');
});
test('the microphone fails at the first call: a reason, and the key still answers Gerti', async () => {
  let n = 0; const d = await hello({ mic: async () => { if (n++) throw new DOMException('', 'InvalidStateError'); return { live: true, rate: 48000, record() {}, async pause() {}, close() {} }; } }); assert.equal(d.radio.speak, true);
  await d.key(true); await d.key(false); assert.match(d.last.text, /InvalidStateError/); assert.equal(d.radio.busy, false); assert.ok(!d.radio.speak); d.bus.emit('radio:call', {}); d.wait(2); assert.equal(d.day.state, 'request');
});

test('the call to the dispatch centre is spoken too, then the message, over 2 m from the yard', async () => {
  const d = await hello({}, { operator: () => 'ham', route: () => ({ ok: true, path: [], weakest: { quality: 0.6 } }) }), { day, wait } = d; let dialog: Dialog | null = null as Dialog | null; d.bus.on('dialog', (e) => { dialog = e; }); d.bus.on('dialog:close', () => { dialog = null; });
  for (let i = 0; i < 30 && day.state !== 'send1'; i++) { if (dialog) d.bus.emit('dialog:choice', { id: dialog.choices[0].id }); else if (day.state === 'compose') d.bus.emit('form:submit', { requestId: 'insulin', values: { ...REQUESTS.insulin.answer } }); else if (day.state === 'intro') { d.bus.emit('radio:call', {}); wait(2); } else d.bus.emit('player:interact', { id: 'moser' }); }
  wait(1); assert.equal(day.state, 'send1'); assert.ok(d.radio.speak && d.radio.free && !(d.radio.crib as unknown)); assert.match(d.radio.text, /zum Beispiel: „/);
  await d.key(true); wait(5); assert.equal(d.radio.phase, 'idle', 'nobody answers while he calls'); await d.key(false, true); assert.equal(d.radio.phase, 'idle', 'too short'); assert.equal(d.radio.busy, false);
  await d.key(true); await d.key(false); assert.equal(d.radio.phase, 'call'); assert.equal(d.box.closed, true, 'the microphone is closed while the centre answers'); wait(4); assert.equal(d.radio.phase, 'message'); assert.equal(d.radio.speak, true); assert.equal(d.radio.crib.length, 5);
  await d.key(true); await d.key(false); assert.equal(d.radio.phase, 'readback');
});
