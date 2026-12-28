import test from 'node:test';
import assert from 'node:assert/strict';
import type { Bus } from '../src/core/bus.ts';
import { CAUSES, createOutage, type Cause } from '../src/story/outage.ts';
type Said = { lines: string[]; choices: { id: string }[] };
const make = (random = () => 0) => { const seen: [string, Said][] = [], subs: Record<string, ((e: unknown) => void)[]> = {}, bus = { on: (t: string, f: (e: unknown) => void) => (subs[t] ??= []).push(f), emit(t: string, e: unknown) { seen.push([t, e as Said]); subs[t]?.forEach((f) => f(e)); } }, o = createOutage({ bus: bus as unknown as Bus, random }), run = (s: number) => { for (let i = 0; i < s * 20; i++) o.update(0.05); }; return { o, seen, bus, run }; };

test('light goes with the generator and comes back with the right answer', () => {
  for (const [name, c] of Object.entries(CAUSES) as [Cause, (typeof CAUSES)[Cause]][]) {
    const { o, bus, seen, run } = make(); run(3); assert.equal(o.level, 1); o.start(name); run(3); assert.equal(o.level, 0);
    o.look(); assert.ok(o.asking); for (const w of c.wrong) { bus.emit('dialog:choice', { id: `outage:${w.id}` }); assert.ok(o.on && o.asking); const last = seen.at(-1)![1]; assert.equal(last.lines[0], w.why); assert.ok(!last.choices.some((x) => x.id === `outage:${w.id}`)); }
    bus.emit('dialog:choice', { id: `outage:${c.right.id}` }); assert.ok(!o.on && !o.asking); assert.ok(seen.some(([t]) => t === 'dialog:close')); run(3); assert.equal(o.level, 1);
  }
});
test('the right answer does not stand out by its length', () => {
  for (const [name, c] of Object.entries(CAUSES)) for (const w of c.wrong) assert.ok(w.label.length > c.right.label.length * 0.75 && w.label.length < c.right.label.length * 1.25, `${name}: ${w.label}`);
});
test('nobody has to care: the helpers repair it, but not while the player stands at it', () => {
  const { o, run } = make(); o.start(); run(70); assert.ok(o.on); o.look(); run(60); assert.ok(o.on); const b = make(); b.o.start(); b.run(80); assert.ok(!b.o.on); assert.equal(b.o.level, 1);
});
test('answers of other dialogs do nothing, a new game starts with light', () => {
  const { o, bus, run } = make(); run(0.1); assert.equal(o.level, 1); bus.emit('dialog:choice', { id: 'outage:cool' }); o.start('fuel'); o.look(); bus.emit('dialog:choice', { id: 'world:ok' }); assert.ok(o.on); run(3); o.reset(); run(0.1); assert.equal(o.level, 1); assert.ok(!o.on);
});
