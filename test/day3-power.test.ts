// The power of day three without a picture: how it comes, fails and is saved, and that the shaders it changes still say what it looks for.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGrid } from '../src/world/day3-grid.ts';
import { PIECES } from '../src/world/day3-shader.ts';

const run = (g: ReturnType<typeof createGrid>, seconds: number, see?: () => void) => { for (let t = 0; t < seconds - 1e-9; t += .05) { g.update(.05); see?.(); } };
test('a quarter comes on house by house, and nobody else does', () => {
  const g = createGrid(); g.set('linden', 'on', 6); assert.equal(g.lit('linden'), 0); let last = 0; const half: number[] = []; run(g, 6.1, () => { const l = g.lit('linden'); assert.ok(l >= last); last = l; half.push(l); });
  assert.ok(half[60] > .4 && half[60] < .6); assert.equal(g.lit('linden'), 1); assert.ok(g.steady('linden')); assert.equal(g.look('linden').band, 0); for (const q of ['spital', 'sonnwend', 'west', 'mitte'] as const) assert.equal(g.lit(q), 0); assert.equal(g.look('upper').front, 0);
});
test('asking in every frame changes nothing', () => { const a = createGrid(), b = createGrid(); a.set('west', 'on', 5); for (let i = 0; i < 40; i++) { b.set('west', 'on', 5); b.update(.05); a.update(.05); } assert.deepEqual(a.look('west'), b.look('west')); });
test('too much: on, brown and shaking, then dark, and it can be tried again', () => {
  const g = createGrid(); for (let i = 0; i < 2; i++) { let most = 0, least = 1, shake = 0; g.set('sonnwend', 'tooMuch', 5); assert.equal(g.now('sonnwend'), 'tooMuch'); run(g, 5.1, () => { const l = g.look('sonnwend'); most = Math.max(most, l.front); least = Math.min(least, l.level); shake = Math.max(shake, l.shake); }); assert.equal(most, 1); assert.ok(least < .4 && shake > .9); assert.equal(g.now('sonnwend'), 'off'); assert.equal(g.lit('sonnwend'), 0); }
  g.set('sonnwend', 'on', 0); assert.equal(g.lit('sonnwend'), 1);
});
test('too much in a quarter that has power starts from there', () => { const g = createGrid(); g.set('west', 'on', 0); g.set('west', 'tooMuch', 4); assert.equal(g.look('west').front, 1); run(g, 4.1); assert.equal(g.lit('west'), 0); });
test('a save holds what is on, and a restore shows it at once', () => {
  const g = createGrid(); g.set('spital', 'on', 0); g.set('linden', 'on', 8); g.set('west', 'tooMuch', 4); run(g, 1); g.house = 'mains'; const s = g.snapshot(); assert.deepEqual(JSON.parse(JSON.stringify(s)), { quarters: { spital: 'on', linden: 'on', sonnwend: 'off', west: 'off', mitte: 'off' }, saving: { spital: 0, linden: 0, sonnwend: 0, west: 0, mitte: 0 }, streets: { schulstrasse: true, zirbengasse: true, stollenweg: true }, candles: false, house: 'mains', engine: true });
  const h = createGrid(); h.set('mitte', 'on', 0); h.restore(s); assert.equal(h.lit('linden'), 1); assert.equal(h.lit('west'), 0); assert.equal(h.lit('mitte'), 0); assert.equal(h.house, 'mains'); assert.ok(h.steady('linden')); assert.deepEqual(h.snapshot(), s);
  for (const bad of [null, undefined, {}, JSON.parse('{"quarters":{"linden":"x"},"house":"y"}')]) { h.restore(bad); assert.equal(h.lit('linden'), 0); assert.equal(h.house, 'generator'); }
});
test('the whole town at once, brown while it lasts, and the bang ends it', () => {
  const g = createGrid(), all = ['spital', 'linden', 'sonnwend', 'west', 'mitte'] as const; g.set('all', 'on', 4); run(g, 4.1); assert.ok(all.every((q) => g.lit(q) === 1)); for (const k of [.3, .6, .9]) { const before = g.look('west').level; g.sag('all', k, 1); run(g, 1.1); assert.ok(g.look('west').level < before && g.look('west').front === 1); }
  g.set('all', 'off'); assert.ok(all.every((q) => g.lit(q) === 0)); g.set('all', 'on', 0); assert.ok(all.every((q) => g.lit(q) === 1), 'the next light is bright');
});
test('people save house by house and of their own accord, the hospital stays lit, and a save knows it', () => {
  const g = createGrid(); g.set('all', 'on', 0); g.saving('west', 1, 10); let last = 0; run(g, 10.1, () => { const l = g.look('west'); assert.ok(l.saving >= last && l.front === 1); last = l.saving; }); assert.equal(last, 1); assert.equal(g.look('zirbengasse').saving, 1); assert.equal(g.look('spital').saving, 0); assert.equal(g.lit('spital'), 1);
  const h = createGrid(); h.restore(g.snapshot()); assert.equal(h.look('west').saving, 1); g.saving('west', 0, 5); run(g, 5.1); assert.equal(g.lit('west'), 1);
});
test('the Zirbengasse has power and sits by candlelight until somebody tells it', () => {
  const g = createGrid(); g.candles(true); g.set('west', 'on', 0); assert.equal(g.look('zirbengasse').front, 0); assert.equal(g.look('west').front, 1); const h = createGrid(); h.restore(g.snapshot()); assert.equal(h.look('zirbengasse').front, 0); g.candles(false, 3); run(g, 1.5); assert.ok(g.look('zirbengasse').front > .3 && g.look('zirbengasse').front < .7); run(g, 2); assert.deepEqual(g.look('zirbengasse'), g.look('west')); g.set('west', 'off'); assert.equal(g.look('zirbengasse').front, 0);
});
test('streets of the west come one after the other, and the station failing makes them all a shade darker', () => {
  const g = createGrid(); g.street('schulstrasse', false); g.street('zirbengasse', false); g.set('west', 'on', 0); assert.equal(g.look('west').front, 1); assert.equal(g.look('schulstrasse').front, 0); assert.equal(g.look('schulstrasse lamps').front, 0); g.street('schulstrasse', true, 2); run(g, 2.1); assert.equal(g.look('schulstrasse').front, 1); assert.equal(g.look('zirbengasse').front, 0);
  const h = createGrid(); h.restore(JSON.parse(JSON.stringify(g.snapshot()))); assert.equal(h.look('zirbengasse').front, 0); assert.equal(h.look('schulstrasse').front, 1);
  g.sag('all', .35, 1); g.saving('west', 1, 4); run(g, 60); assert.ok(g.look('schulstrasse').level < .8 && g.look('schulstrasse').level > .7); assert.equal(g.look('spital').front, 0); g.sag('all', 0, 2); run(g, 2.1); assert.equal(g.look('west').level, 1);
});
test('switch and generator are two things, in either order', () => {
  const g = createGrid(); g.house = 'none'; assert.equal(g.feed, 'none'); assert.ok(g.engine, 'it still hums outside'); g.engine = false; assert.equal(g.feed, 'none'); g.house = 'mains'; assert.equal(g.feed, 'mains');
  const h = createGrid(); h.engine = false; assert.equal(h.feed, 'none', 'dark one grip earlier'); assert.equal(h.house, 'generator'); const s = h.snapshot(); h.restore(null); assert.equal(h.feed, 'generator'); h.restore(s); assert.equal(h.feed, 'none'); h.restore({ house: 'mains' }); assert.equal(h.engine, false);
});
test('the shaders of the town and the rooms still have the lines that are exchanged', () => {
  const src = (f: string) => readFileSync(new URL('../src/world/' + f, import.meta.url), 'utf8'), city = src('city.ts'), marks = src('landmarks.ts');
  for (const k of ['wall', 'glow', 'road'] as const) assert.equal(city.split(PIECES[k]).length, 2, k); assert.ok(marks.includes(PIECES.tower)); assert.ok(['interior.ts', 'interior-surfaces.ts', 'interior-geo.ts'].some((f) => { try { return src(f).includes(PIECES.room); } catch { return false; } }), 'room');
});
