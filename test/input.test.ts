import test from 'node:test';
import assert from 'node:assert/strict';
import type { Events } from '../src/core/events.ts';
import { createBus } from '../src/core/bus.ts';
import { createInput, fingerGain } from '../src/ui/input.ts';
import { createPlayer } from '../src/core/player.ts';
import * as THREE from 'three';

// Just enough of a page to press keys and catch the mouse.
function page({ blocked = () => false, middle }: { blocked?(): boolean; middle?(): number } = {}) {
  const el = () => Object.assign(new EventTarget(), { style: { removeProperty() {} }, classList: { add() {}, remove() {} }, getBoundingClientRect: () => ({ width: 800, height: 600 }), setPointerCapture() {} }) as unknown as HTMLElement;
  const doc = Object.assign(new EventTarget(), { pointerLockElement: null as unknown, exitPointerLock() { doc.pointerLockElement = null; doc.dispatchEvent(new Event('pointerlockchange')); } });
  const win = new EventTarget(), layer = el();
  layer.requestPointerLock = async () => { doc.pointerLockElement = layer; doc.dispatchEvent(new Event('pointerlockchange')); };
  Object.assign(globalThis, { window: win, document: doc, matchMedia: () => ({ matches: false }), innerWidth: 800 });
  Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [] }, configurable: true });
  const calls: string[] = [], moves: Events['input:move'][] = [], looks: Events['input:look'][] = [], bus = createBus(); bus.on('input:move', (m) => moves.push(m)); bus.on('input:look', (l) => looks.push(l));
  const input = createInput({ bus, layer, stick: el(), knob: el(), blocked, ...(middle && { middle }), command: (n: string, a?: unknown) => { if (n !== 'ptt' || a) calls.push(n); return false; }, onDevice() {} });
  const fire = (t: EventTarget, type: string, o = {}) => t.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { key: '', ...o }));
  const finger = (type: string, pointerId: number, clientX: number, at = 0) => { const e = Object.assign(new Event(type, { cancelable: true }), { pointerType: 'touch', pointerId, clientX, clientY: 300 }); Object.defineProperty(e, 'timeStamp', { value: at }); layer.dispatchEvent(e); };
  const swipe = (id: number, from: number, dx: number, ms: number) => { looks.length = 0; finger('pointerdown', id, from); for (let t = 16; t <= ms; t += 16) finger('pointermove', id, from + dx * t / ms, t); return Math.abs(looks.reduce((a, l) => a + l.dx, 0)) * 0.0024 * 180 / Math.PI; }; // degrees
  return { input, calls, moves, looks, finger, swipe, doc, key: (code: string, o?: object) => fire(win, 'keydown', { code, key: code.replace('Key', '').toLowerCase(), ...o }), click: () => fire(layer, 'pointerdown', { pointerType: 'mouse', button: 0, pointerId: 1, clientX: 5, clientY: 5 }) };
}
test('a walking key brings the mouse back to the view and walks at once', () => {
  const p = page(); p.key('KeyW'); assert.ok(p.input.locked); assert.ok(p.calls.every((c) => c === 'steer')); assert.equal(p.moves.at(-1)!.y, 1);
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

test('one swipe of the thumb is about half a turn, a slow one is for looking closely', () => {
  const p = page(); const fast = p.swipe(1, 780, -240, 320); p.finger('pointerup', 1, 540); assert.ok(fast > 150 && fast < 230, `${fast}`);
  const slow = p.swipe(2, 780, -24, 480); assert.ok(slow < 8, `${slow}`);
  assert.equal(fingerGain(0, 390), fingerGain(0, 844)); assert.ok(fingerGain(1, 390) > fingerGain(1, 844)); for (let v = 0; v < 1; v += 0.05) assert.ok(fingerGain(v + 0.05, 667) >= fingerGain(v, 667));
});
test('a finger whose end got lost does not block the view', () => { const p = page(); p.finger('pointerdown', 1, 700); assert.ok(p.swipe(2, 780, -100, 160) > 20); });
test('beside the open radio both thumbs find their half', () => { const p = page({ middle: () => 150 }); assert.ok(p.swipe(1, 200, -60, 160) > 10); p.finger('pointerdown', 2, 100); p.finger('pointermove', 2, 100); assert.ok(p.input); });
test('half a turn: smooth in a third of a second, at once without motion, and only one at a time', () => {
  const bus = createBus(), me = createPlayer({ bus, camera: new THREE.PerspectiveCamera(), scene: new THREE.Scene() }, { terrain: { heightAt: () => 0, bounds: { minX: -99, maxX: 99, minZ: -99, maxZ: 99 } }, collide: (p) => p });
  me.place(0, 0, 1); bus.emit('input:turn', { time: 0.35 }); me.update(0.05); assert.ok(me.yaw > 1 && me.yaw < 1.4); bus.emit('input:turn', { time: 0.35 });
  let max = 0; for (let i = 0; i < 20; i++) { const y = me.yaw; me.update(0.02); max = Math.max(max, me.yaw - y); } assert.ok(Math.abs(me.yaw - 1 - Math.PI) < 1e-9); assert.ok(max < 0.4); assert.equal(me.hands, 1);
  bus.emit('input:turn', { time: 0 }); assert.ok(Math.abs(me.yaw - 1 - 2 * Math.PI) < 1e-9);
});
