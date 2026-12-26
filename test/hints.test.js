import test from 'node:test';
import assert from 'node:assert/strict';
import { HINTS, createHints, hintText, nowLine, pieces } from '../src/ui/hints.js';
import { HELP, LICENCE } from '../src/ui/help.js';

const base = { touch: false, quiet: false, moving: false, running: false, looked: 0, idle: 5, fumble: 0, locked: true, free: false, pointer: true, prompt: false, target: true, way: 100, skip: false, radio: false, needed: false, canSend: false, busy: false, phase: 'idle', mode: 'pmr', modes: 3, quality: 0.8, licensed: false, covered: false };
const run = (h, seconds, c) => { const seen = []; for (let t = 0; t < seconds; t += 0.2) { const id = h.update(0.2, { ...base, ...c }); if (id && seen.at(-1) !== id) seen.push(id); } return seen; };
const RADIO = { radio: true, needed: true, canSend: true };

test('somebody who stands still learns to walk, then to look, each only once', () => {
  const saved = [], h = createHints({ save: (l) => saved.push(l) });
  assert.equal(run(h, 1.5)[0], undefined, 'not at once');
  assert.deepEqual(run(h, 2), ['walk']);
  run(h, 1, { moving: true });
  assert.ok(h.learned.walk);
  assert.deepEqual(run(h, 4), ['look']);
  run(h, 1, { looked: 60 });
  assert.deepEqual(Object.keys(saved.at(-1)).sort(), ['look', 'walk']);
  assert.deepEqual(run(createHints({ learned: saved.at(-1) }), 10), [], 'remembered in this browser');
});
test('whoever knows it already never sees the hint', () => {
  const h = createHints(); run(h, 1.2, { moving: true, looked: 80 });
  assert.deepEqual(run(h, 10), []);
});
test('talking: hold, then the message, then compare; the most important one wins', () => {
  const h = createHints();
  assert.deepEqual(run(h, 3, { ...RADIO, quality: 0.1 }), ['talk']);
  h.did('talk');
  assert.deepEqual(run(h, 5, { ...RADIO, phase: 'message', quality: 0.8 }), ['message']); h.did('message');
  assert.deepEqual(run(h, 5, { ...RADIO, canSend: false, phase: 'readback' }), ['readback']); h.did('readback');
  assert.equal(run(h, 4, { ...RADIO, canSend: false, busy: true, phase: 'readback' }).length, 0, 'nothing while it is sending');
});
test('licence: read once, and again when somebody reaches for an amateur set', () => {
  const h = createHints({ learned: { talk: 1 } });
  assert.deepEqual(run(h, 8, { radio: true }), ['licence']); assert.ok(!h.learned.licence);
  run(h, 5, { radio: true }); assert.ok(h.learned.licence);
  assert.ok(!run(h, 8, { radio: true }).includes('licence'));
  h.call('licence'); assert.equal(run(h, 1, { radio: true })[0], 'licence');
  assert.notEqual(hintText('licence', base), hintText('licence', { ...base, licensed: true }));
});
test('a set that does not get through: try another one, but only after the first call', () => {
  const h = createHints({ learned: { licence: 1 } });
  assert.deepEqual(run(h, 6, { ...RADIO, quality: 0.1 }), ['talk']); h.did('talk');
  assert.deepEqual(run(h, 5, { ...RADIO, quality: 0.1 }), ['device']); h.did('device');
  assert.deepEqual(run(h, 5, { ...RADIO, quality: 0.1 }), []);
});
test('the way back: walking with the radio in the hand teaches it', () => {
  const h = createHints({ learned: { licence: 1, talk: 1 } });
  assert.deepEqual(run(h, 3, { radio: true }), ['onward']);
  run(h, 2, { radio: true, moving: true }); assert.ok(h.learned.onward);
});
test('no mouse in the picture: says so, but not to fingers, not with the pointer asked for, and not for ever', () => {
  const all = Object.fromEntries(HINTS.map((e) => [e.id, 1])), h = createHints({ learned: all });
  delete all.cursor;
  assert.equal(run(createHints({ learned: all }), 3, { locked: false })[0], 'cursor');
  for (const c of [{ touch: true }, { free: true }, { pointer: false }]) assert.ok(!run(createHints({ learned: all }), 9, { locked: false, ...c }).includes('cursor'));
  const long = createHints({ learned: { ...all } }); let times = 0, was = null;
  for (let t = 0; t < 600; t += 0.2) { const id = long.update(0.2, { ...base, locked: false, target: false }); if (id && !was) times++; was = id; }
  assert.equal(times, 3); assert.ok(h);
});
test('keys without effect, and standing around: help comes', () => {
  const known = Object.fromEntries(HINTS.filter((e) => !e.again).map((e) => [e.id, 1]));
  assert.equal(run(createHints({ learned: known }), 1, { fumble: 3 })[0], 'fumble');
  assert.deepEqual(run(createHints({ learned: known }), 14), []);
  assert.equal(run(createHints({ learned: known }), 17)[0], 'lost');
});
test('silent in dialogs, when switched off, and new again after a reset', () => {
  const h = createHints(); assert.deepEqual(run(h, 20, { quiet: true }), []);
  h.enabled = false; assert.deepEqual(run(h, 20), []); run(h, 1, { moving: true }); assert.ok(h.learned.walk, 'still learns');
  h.enabled = true; h.reset(); assert.deepEqual(h.learned, {}); assert.deepEqual(run(h, 3), ['walk']);
});
test('while Gerti waits for an answer nobody is told to walk on', () => {
  const by = (id) => HINTS.find((e) => e.id === id), c = { ...base, radio: true, phase: 'idle' };
  assert.ok(by('onward').when(c)); assert.ok(!by('onward').when({ ...c, reply: true })); assert.ok(!by('device').when({ ...c, canSend: true, quality: 0, modes: 3, needed: false }));
});

test('covered hints do not count as read', () => {
  const h = createHints({ learned: { talk: 1 } }); run(h, 30, { radio: true, covered: true }); assert.ok(!h.learned.licence);
});
test('broken memory in the browser does no harm', () => { for (const learned of [null, undefined, 3, 'x', []]) assert.deepEqual(run(createHints({ learned }), 3), ['walk']); });
test('texts: a key on the PC, never one on glass, short enough for one or two lines', () => {
  for (const e of HINTS) for (const mode of ['pmr', 'mesh']) for (const licensed of [false, true]) {
    const pc = hintText(e.id, { ...base, mode, licensed }), touch = hintText(e.id, { ...base, mode, licensed, touch: true });
    assert.ok(pc.length < 135 && touch.length < 135, e.id); if (e.when({ ...base, touch: true, fumble: 9 }) || !/cursor|fumble/.test(e.id)) assert.doesNotMatch(touch, /\[|Maus/, e.id);
  }
  assert.deepEqual(pieces('Halte [T] fest'), ['Halte ', 'T', ' fest']);
});
test('the line in the radio panel follows what is possible', () => {
  const c = { ...base, ...RADIO }, line = (o) => nowLine(o).join(' ');
  assert.match(line(c), /\[T\] halten.*\[1\]–\[3\]/); assert.match(line({ ...c, mode: 'mesh' }), /\[T\] senden/);
  assert.match(line({ ...c, canSend: false, phase: 'readback' }), /\[J\].*\[N\]/); assert.doesNotMatch(line({ ...c, busy: true, canSend: false }), /\[/);
  assert.match(line({ ...c, free: true }), /Klick ins Bild/);
});
test('help tells licence-free radio and amateur radio apart', () => {
  const names = HELP.map(([n]) => n); assert.ok(names.includes(LICENCE.free.name) && names.includes(LICENCE.ham.name));
  assert.match(LICENCE.ham.more.join(' '), /nennt jeder sein Rufzeichen, am Anfang, am Ende und zwischendurch/); // mandatory on the air, so the game names them too
  assert.ok(!LICENCE.free.devices.flat().join().includes('70 cm'));
});
