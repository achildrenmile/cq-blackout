import test from 'node:test';
import assert from 'node:assert/strict';
import { createBus } from '../src/core/bus.js';
import { createInput } from '../src/ui/input.js';

// Just enough of a page to press keys and catch the mouse.
function page({ blocked = () => false } = {}) {
  const el = () => Object.assign(new EventTarget(), { style: { removeProperty() {} }, classList: { add() {}, remove() {} }, getBoundingClientRect: () => ({ width: 800, height: 600 }), setPointerCapture() {} });
  const doc = Object.assign(new EventTarget(), { pointerLockElement: null, exitPointerLock() { doc.pointerLockElement = null; doc.dispatchEvent(new Event('pointerlockchange')); } });
  const win = new EventTarget(), layer = el();
  layer.requestPointerLock = async () => { doc.pointerLockElement = layer; doc.dispatchEvent(new Event('pointerlockchange')); };
  Object.assign(globalThis, { window: win, document: doc, matchMedia: () => ({ matches: false }) });
  Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [] }, configurable: true });
  const calls = [], moves = [], bus = createBus(); bus.on('input:move', (m) => moves.push(m));
  const input = createInput({ bus, layer, stick: el(), knob: el(), blocked, command: (n, a) => { if (n !== 'ptt' || a) calls.push(n); return false; }, onDevice() {} });
  const fire = (t, type, o = {}) => t.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { key: '', ...o }));
  return { input, calls, moves, doc, key: (code, o) => fire(win, 'keydown', { code, key: code.replace('Key', '').toLowerCase(), ...o }), click: () => fire(layer, 'pointerdown', { pointerType: 'mouse', button: 0, pointerId: 1, clientX: 5, clientY: 5 }) };
}
test('a walking key brings the mouse back to the view and walks at once', () => {
  const p = page(); p.key('KeyW'); assert.ok(p.input.locked); assert.ok(p.calls.every((c) => c === 'steer')); assert.equal(p.moves.at(-1).y, 1);
});
test('a click goes back to the view, the next one asks for the pointer', () => {
  const p = page(); p.click(); assert.ok(p.input.locked); p.click(); assert.equal(p.calls.at(-1), 'pointer'); assert.equal(p.calls.filter((c) => c === 'pointer').length, 1);
});
test('letting go on purpose is not reported, Esc in the browser is', () => {
  const p = page(); p.click(); p.input.unlock(); assert.ok(!p.input.locked); assert.ok(!p.calls.includes('lockLost'));
  p.click(); p.doc.exitPointerLock(); assert.equal(p.calls.at(-1), 'lockLost');
});
test('keys without a meaning are noticed, Tab and the like are not', () => {
  const p = page(); p.key('KeyP'); assert.deepEqual(p.calls, ['unknown']); p.key('Tab', { key: 'Tab' }); assert.equal(p.calls.length, 1);
});
test('behind a dialog no key takes the mouse', () => { const p = page({ blocked: () => true }); p.key('KeyW'); p.click(); assert.ok(!p.input.locked); });
