// The driver's way through the town: every step waits, and his strength tells whether he comes nearer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { drive, heardAt, roll, setOut, STEPS, stop, STOPS } from '../src/story/guide.ts';
import { barsOf, CB_ANTENNA, DESK_NOISE, movingStation } from '../src/radio/moving.ts';
import { ROOF, TRUCK_WAY } from '../src/world/day2-places.ts';
import { city, terrain } from './real-map.ts';
import { HEARD } from './play-midday.ts';
import { ASKS, MAP } from '../src/story/day2-midday-content.ts';

test('from the fish to the gate, one step after the other, and he waits at each', () => {
  const r = setOut(), went = [r.step]; assert.equal(roll(r, 99), false, 'he does not drive by himself');
  for (let i = 0; i < 20; i++) { drive(r); if (!r.to) break; let t = 0; while (!roll(r, 0.1) && t++ < 200); assert.ok(t > 20, 'long enough to notice'); drive(r); went.push(stop(r)); assert.equal(r.k, 0); }
  assert.deepEqual(went, STEPS); drive(r); assert.equal(r.to, null);
});
test('on the real map: one bar at the minigolf course, three at the towers, nothing while he drives', () => {
  const truck = movingStation(TRUCK_WAY, { env: { groundAt: terrain.heightAt, clutterAt: city.heightAt }, ear: { ...ROOF, h: city.heightAt(ROOF.x, ROOF.z) + CB_ANTENNA.roof.mast, gain: CB_ANTENNA.roof.gain }, noise: DESK_NOISE }), r = setOut();
  const bars = STEPS.map((step) => { r.step = step; const k = heardAt(r, truck)!; assert.ok(Math.abs(k - HEARD[STOPS[step]]) < 0.02, `${step} ${k}`); return barsOf(k); }); assert.equal(bars[3], 1); assert.deepEqual([bars[2], ...bars.slice(4)], [3, 3, 3, 3]); assert.ok(bars[0] > 1);
  r.step = 'fish'; drive(r); assert.equal(heardAt(r, truck), null);
});
test('each question has one right answer, and its place stands on the map', () => {
  for (const [step, { map, answers }] of Object.entries(ASKS)) { assert.equal(answers.filter((a) => a.right).length, 1, step); assert.ok(map === 'bars' || MAP[step === 'towers' ? 'fixed' : 'first'].some((m) => m.id === map), step); }
  assert.ok(!MAP.first.some((m) => /weiß|gelb/i.test(m.name)), 'nobody knows yet that there are two towers');
});
