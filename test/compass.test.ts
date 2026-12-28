// Direction and distance in words (src/ui/compass.ts): the arrow leads to the next step, the words name the target.
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Point } from '../src/core/events.ts';
import { bearing, compass, compassArrow, wayWords } from '../src/ui/compass.ts';
import { nearestOn } from '../src/ui/sheet.ts';
import { PLACES } from '../src/world/places.ts';

const hill = { ...PLACES.kogel, label: 'Föhrenkogel' }, yard = { x: -1355, z: -37 };
test('the word is the direction to the target, the arrow the one to the next step', () => {
  const w = wayWords(yard, hill, { x: yard.x - 30, z: yard.z, length: 712 });
  assert.equal(w.text, '710 m Nord, Föhrenkogel'); assert.equal(w.goal, 'Ziel: Föhrenkogel, 710 m nach Norden.'); assert.ok(Math.abs(w.turn + Math.PI / 2) < 1e-9);
});
test('indoors: first out, then the same metres and the same direction as from the door', () => {
  const door = { x: -1352, z: -47 }, inside = wayWords({ x: -1340, z: -60 }, hill, { x: -1345, z: -55, length: 705, out: door }), before = wayWords(door, hill, { x: -1380, z: -47, length: 705 });
  assert.equal(inside.text, 'Hinaus, dann 710 m nach Norden'); assert.equal(before.text, '710 m Nord, Föhrenkogel'); assert.ok(!inside.there);
});
test('indoors, with the target right outside: no zero metres', () => {
  const w = wayWords({ x: 0, z: 0 }, { x: 4, z: 9, label: 'Frau Moser' }, { x: 0, z: 5, length: 3, out: { x: 0, z: 6 } });
  assert.equal(w.text, 'Hinaus, Frau Moser ist vor der Tür'); assert.ok(!w.there);
});
test('near the target you are there, and without a way there is no wrong number', () => {
  assert.equal(wayWords(yard, { x: yard.x + 3, z: yard.z, label: 'Frau Moser' }, { x: yard.x + 3, z: yard.z, length: 3 }).text, 'Frau Moser, du bist da');
  assert.equal(wayWords(yard, { x: yard.x + 3, z: yard.z, label: 'Aggregat' }, { x: yard.x + 3, z: yard.z, length: 3 }, false).text, 'Aggregat, gleich da', 'only where something can be done');
  assert.equal(wayWords(yard, hill, null).text, 'Nord, Föhrenkogel');
});
test('all eight directions', () => {
  const at = (x: number, z: number) => [compass(bearing({ x: 0, z: 0 }, { x, z })), compassArrow({ x: 0, z: 0 }, { x, z })].join(' ');
  assert.deepEqual([at(0, -9), at(9, -9), at(9, 0), at(9, 9), at(0, 9), at(-9, 9), at(-9, 0), at(-9, -9)], ['Nord ↑', 'Nordost ↗', 'Ost →', 'Südost ↘', 'Süd ↓', 'Südwest ↙', 'West ←', 'Nordwest ↖']);
});
test('the line to the Leitstelle meets the hill between the two', () => {
  const p = (o: Point): [number, number] => [o.x, o.z], s = nearestOn(p(PLACES.leuchtturm), p(PLACES.leitstelle), p(PLACES.kogel));
  assert.ok(s[1] < PLACES.leuchtturm.z && s[1] > PLACES.leitstelle.z); assert.ok(Math.hypot(s[0] - PLACES.kogel.x, s[1] - PLACES.kogel.z) < 80);
  assert.deepEqual(nearestOn([0, 0], [10, 0], [50, 9]), [10, 0]);
});
