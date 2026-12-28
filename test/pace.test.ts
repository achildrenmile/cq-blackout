import test from 'node:test';
import assert from 'node:assert/strict';
import { createPace } from '../src/core/pace.ts';

/** Runs a screen of `hz` for some seconds. cost(ratio) = ms a picture takes. -> times of the pictures */
function run(pace: ReturnType<typeof createPace>, clock: { t: number }, { hz, seconds, cost = () => 2, still = false }: { hz: number; seconds: number; cost?(ratio: number): number; still?: boolean }) {
  const step = 1000 / hz, end = clock.t + seconds * 1000, drawn = []; let free = clock.t;
  while (clock.t < end) {
    clock.t += step; if (clock.t + 0.01 < free) continue; // the page is still busy, this tick is lost
    if (!pace.due(clock.t, still)) continue;
    drawn.push(clock.t); pace.judge(clock.t, still); free = clock.t + cost(pace.ratio);
  }
  return drawn;
}
const gaps = (list: number[]) => list.slice(1).map((t, i) => t - list[i]);

test('fast screens draw evenly at about 60, slower ones as before', () => {
  for (const [hz, want] of [[30, 30], [60, 60], [90, 90], [120, 60], [144, 72], [165, 55], [240, 60]]) {
    const pace = createPace(2), clock = { t: 0 }; run(pace, clock, { hz, seconds: 2 }); const d = run(pace, clock, { hz, seconds: 5 }), g = gaps(d);
    assert.ok(Math.abs(d.length / 5 - want) < 1.5, `${hz} Hz: ${d.length / 5}`); assert.ok(Math.max(...g) - Math.min(...g) < 0.5, `${hz} Hz is uneven`);
  }
});

test('a picture that misses one tick of a 120 Hz screen loses no second one', () => {
  const pace = createPace(2), clock = { t: 0 }; run(pace, clock, { hz: 120, seconds: 2 });
  assert.ok(run(pace, clock, { hz: 120, seconds: 5, cost: () => 12 }).length / 5 > 58);
});

test('pause and map draw five pictures a second and never make the picture coarser', () => {
  const pace = createPace(2), clock = { t: 0 }; run(pace, clock, { hz: 60, seconds: 5 });
  const d = run(pace, clock, { hz: 60, seconds: 20, still: true }); assert.ok(Math.abs(d.length / 20 - 5) < 0.3, String(d.length / 20)); assert.equal(pace.ratio, 2);
  const t = clock.t; assert.ok(run(pace, clock, { hz: 60, seconds: 1 })[0] - t < 20, 'the game goes on at once');
  pace.redraw(); assert.ok(pace.due(clock.t + 1, true), 'an emptied canvas is drawn at once');
});

test('a few slow seconds make the picture coarser, steady good ones bring it back', () => {
  const pace = createPace(2), clock = { t: 0 }; run(pace, clock, { hz: 60, seconds: 9, cost: () => 50 }); const low = pace.ratio; assert.ok(low < 2);
  run(pace, clock, { hz: 60, seconds: 60 }); assert.equal(pace.ratio, 2);
});

test('a device that cannot hold the finer picture does not swing for ever', () => {
  const pace = createPace(2), clock = { t: 0 }; let changes = 0, was = 2;
  for (let i = 0; i < 1800; i++) { run(pace, clock, { hz: 60, seconds: 1, cost: (r: number) => (r > 1.8 ? 45 : 5) }); if (pace.ratio !== was) { changes++; was = pace.ratio; } }
  assert.ok(changes <= 9, `${changes} changes in half an hour`); assert.ok(pace.ratio < 1.8);
});

test('loading, a jump and a return from the background are not slowness', () => {
  const pace = createPace(2), clock = { t: 0 }; pace.skip(0); run(pace, clock, { hz: 60, seconds: 3, cost: () => 60 }); run(pace, clock, { hz: 60, seconds: 3 });
  for (let i = 0; i < 20; i++) { clock.t += 60000; run(pace, clock, { hz: 60, seconds: 2, cost: () => 60 }); run(pace, clock, { hz: 60, seconds: 2 }); }
  assert.equal(pace.ratio, 2);
});
