// The last page of day three with a few elements of cardboard: every way of answering ends its question, and no key reaches the game beneath.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { createBus } from '../src/core/bus.ts';
import type { Events } from '../src/core/events.ts';
registerHooks({ load: (url, context, next) => (url.includes('.css') ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(url, context)) });

/** Only what the page uses of an element. */
class Card {
  kids: (Card | string)[] = []; hidden = false; attributes: Record<string, string> = {}; heard: Record<string, () => void> = {}; classList = { toggle() {}, add() {}, remove() {} }; tag: string; constructor(tag: string) { this.tag = tag; }
  append(...k: (Card | string)[]) { this.kids.push(...k); } replaceChildren(...k: (Card | string)[]) { this.kids = k; } remove() {} focus() {} querySelector() { return null; } setAttribute(k: string, v: string) { this.attributes[k] = v; } addEventListener(type: string, fn: () => void) { this.heard[type] = fn; }
  get textContent(): string { return this.kids.map((k) => (typeof k === 'string' ? k : k.textContent)).join(' '); } set textContent(t: string) { this.kids = [t]; }
  all(tag: string): Card[] { return this.kids.flatMap((k) => (typeof k === 'string' ? [] : [...(k.tag === tag ? [k] : []), ...k.all(tag)])); }
}
type Key = { key: string; repeat?: boolean }; const keys = new Set<(e: object) => void>();
Object.assign(globalThis, { Node: Card, document: { createElement: (t: string) => new Card(t), createTextNode: (t: string) => t, head: new Card('head') }, requestAnimationFrame: () => 0, addEventListener: (_: string, fn: (e: object) => void) => { keys.add(fn); }, removeEventListener: (_: string, fn: (e: object) => void) => { keys.delete(fn); } });
const { createLastPage } = await import('../src/ui/day3-page.ts');
const CHOICES = [{ id: 'charger', label: 'A' }, { id: 'pocket', label: 'B' }, { id: 'bedside', label: 'C' }];
function open(t: { mock: { method: typeof test.mock.method } }) {
  let clock = 1000; t.mock.method(performance, 'now', () => clock); const bus = createBus(), root = new Card('div'), ids: string[] = []; bus.on('dialog:choice', (e: Events['dialog:choice']) => { ids.push(e.id); });
  const page = createLastPage(bus, root as unknown as HTMLElement, { now: { season: 'winter', operator: 'free' }, line: (id) => `line ${id}` }); page.show({ head: 'h', lead: 'l', days: [] }, false); page.ask('?', CHOICES);
  return { bus, root, ids, page, later() { clock += 5000; }, /** -> it has reached the game */ press(e: Key) { let through = true; for (const fn of keys) fn({ ...e, preventDefault() {}, stopImmediatePropagation() { through = false; } }); return through; } };
}
test('by a click, a key, or from anywhere else: the page shows the last line and the ways on, once', (t) => {
  for (const way of ['click', 'key', 'game'] as const) {
    const p = open(t); p.later(); if (way === 'click') p.root.all('button').find((b) => b.textContent === 'B')!.heard.click(); else if (way === 'key') p.press({ key: '2' }); else p.bus.emit('dialog:choice', { id: 'pocket' });
    assert.deepEqual(p.ids, ['pocket'], way); assert.ok(p.root.textContent.includes('line pocket'), way); assert.ok(p.root.all('button').length >= 4, 'the ways on'); p.press({ key: '1' }); assert.deepEqual(p.ids, ['pocket']); p.page.remove(); assert.equal(keys.size, 0);
  }
});
test('no key reaches the game, and none answers before the question can be read', (t) => {
  const p = open(t); p.press({ key: '1' }); assert.deepEqual(p.ids, []); p.later(); p.press({ key: '1', repeat: true }); assert.deepEqual(p.ids, []); for (const key of ['Escape', 'm', 'l', 'r', 't', ' ', 'Tab', 'Enter', '9', '1']) assert.equal(p.press({ key }), false, key); assert.deepEqual(p.ids, ['charger']); p.page.remove();
});
test('a click or a touch counts no earlier than a key does', (t) => {
  const p = open(t), click = () => p.root.all('button').find((b) => b.textContent === 'B')!.heard.click(); click(); assert.deepEqual(p.ids, []); assert.ok(!p.page.done); p.later(); click(); assert.deepEqual(p.ids, ['pocket']); assert.ok(p.page.done); p.page.remove();
});
test('answered before a reload: the last line and the ways on are there again, without the question', (t) => {
  const p = open(t); p.page.remove(); const page = createLastPage(p.bus, p.root as unknown as HTMLElement, { now: { season: 'winter', operator: 'free' }, line: (id) => `line ${id}` }); page.show({ head: 'h', lead: 'l', days: [] }, true); page.answered('bedside');
  assert.ok(p.root.textContent.includes('line bedside')); assert.deepEqual(p.ids, []); assert.ok(page.done); page.remove();
});
