// The driver's way through the town: every step waits, and his strength tells whether he comes nearer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { barsOf, drive, madeUpStation, placeOf, roll, setOut, STEPS, stop } from '../src/story/guide.ts';
import { ASKS, MAP } from '../src/story/day2-midday-content.ts';

test('from the fish to the gate, one step after the other, and he waits at each', () => {
  const r = setOut(), went = [r.step]; assert.equal(roll(r, 99), false, 'he does not drive by himself');
  for (let i = 0; i < 20; i++) { drive(r); if (!r.to) break; let t = 0; while (!roll(r, 0.1) && t++ < 200); assert.ok(t > 20, 'the bars can be seen moving'); drive(r); went.push(stop(r)); assert.equal(r.k, 0); }
  assert.deepEqual(went, STEPS); drive(r); assert.equal(r.to, null);
});
test('three bars near, one bar at the minigolf course, and nothing between jumps', () => {
  const r = setOut(), s = madeUpStation(() => placeOf(r)), at = STEPS.map((step) => { r.step = step; return barsOf(s.strength()); }); assert.deepEqual(at, [2, 2, 3, 1, 3, 3, 3]);
  let p = 0, was = 0, now = 0; const t = madeUpStation(() => p); was = t.strength(); for (; p <= 6; p += 0.05) { now = t.strength(); assert.ok(now > 0 && now <= 1 && Math.abs(now - was) < 0.05); was = now; } assert.equal(barsOf(0), 0);
});
test('each question has one right answer, and its place stands on the map', () => {
  for (const [step, { map, answers }] of Object.entries(ASKS)) { assert.equal(answers.filter((a) => a.right).length, 1, step); assert.ok(map === 'bars' || MAP[step === 'towers' ? 'fixed' : 'first'].some((m) => m.id === map), step); }
  assert.ok(!MAP.first.some((m) => /weiß|gelb/i.test(m.name)), 'nobody knows yet that there are two towers');
});
