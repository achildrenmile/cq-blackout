// What stays in the browser when a day is over: day three reads it. 0.6.0 threw it away.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRng } from '../src/core/rng.ts';
import { memoryOf } from '../src/story/day2-memory.ts';
import type { Result } from '../src/story/day2-whole.ts';
import { createDay, dayByChance, playDay } from './play-whole-day.ts';

const at = (f: string) => new URL(f, import.meta.url), kept = JSON.parse(readFileSync(at('fixtures/kept-061.json'), 'utf8')) as { two: Result; last: { first: string; lift: boolean; cases: string[]; vary: Record<string, number> } };
/** As main.ts puts it away at the end of day two. */
function ended(seed: number) { const day = dayByChance(createRng(seed)), d = createDay(day); let two: Result | null = null; d.bus.on('evening:end', () => { two = JSON.parse(JSON.stringify(d.whole.now.result)); }); playDay(d, day); return { day, two: two! as Result }; }

test('at the end of day two the result holds every decision, in the form that lies in the browser of a player', () => {
  const seen = new Set<string>();
  for (let i = 1; i <= 40; i++) {
    const { day, two } = ended(i); assert.deepEqual(two.memory, memoryOf(two.memory), 'nothing unknown, nothing missing'); assert.equal(two.memory.operator, day.morning.operator); assert.equal(two.memory.first, day.morning.pick); assert.equal(two.memory.niko, day.morning.niko); assert.equal(two.memory.ploner, day.evening.ploner); assert.ok(two.memory.nodes); seen.add(two.memory.ploner!);
    assert.deepEqual([Object.keys(two), Object.keys(two.memory).sort(), Object.keys(two.handed).sort()], [Object.keys(kept.two), Object.keys(kept.two.memory).sort(), Object.keys(kept.two.handed).sort()]);
  }
  assert.deepEqual([...seen].sort(), ['cake', 'petek']); assert.deepEqual(ended(7).two, kept.two, 'fixtures/kept-061.json is what 0.6.1 writes');
});
test('the game puts it away in every build', () => {
  const main = readFileSync(at('../src/main.ts'), 'utf8'), line = (part: string) => main.split('\n').find((l) => l.includes(part)) ?? '';
  const two = line("store.set('two', "), last = line("store.set('last', "); for (const l of [two, last]) assert.ok(l, 'it is stored');
  if (!existsSync(at('../src/story/day3-memory.ts'))) for (const l of [two, last]) assert.doesNotMatch(l, /DAY3|TRIAL/); assert.match(last, /cases: summary\.cases, vary: summary\.vary/); assert.doesNotMatch(last, /DAY3|TRIAL/);
});
/** Only where day three is: nobody has to think of this when the branches come together. */
test('day three reads what 0.6.1 has left behind', { skip: !existsSync(at('../src/story/day3-memory.ts')) && 'day three is not here yet' }, async () => {
  type Day3 = { afterDayTwo(two: object, one: boolean): { operator: string; played: { one: boolean; two: boolean }; before: object }; overnight(from: object): { used: string[] } }; const file = '../src/story/day3-memory.ts', { afterDayTwo, overnight } = await import(file) as Day3;
  for (const { two } of [kept, ...[1, 2, 3, 4, 5, 6].map(ended)]) { const { operator, ...before } = two.memory, m = afterDayTwo(two.memory, true); assert.equal(m.operator, operator); assert.ok(m.played.one && m.played.two); assert.deepEqual(m.before, before); assert.deepEqual(overnight(two.handed).used, two.handed.used); }
});
