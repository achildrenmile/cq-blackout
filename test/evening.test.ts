// The nights on GitHub: does everything get its turn, and does the same date always give the same evenings?
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Season } from '../src/core/events.ts';
import type { Evening } from '../tools/evening.ts';
import { TURNS, forNight, forPull } from '../tools/evening.ts';
import { SEASONS } from '../src/core/climate.ts';
import { REQUESTS } from '../src/story/day1-content.ts';

const night = (i: number) => { const day = new Date(Date.UTC(2026, 11, 26) + i * 864e5).toISOString().slice(0, 10); return Array.from({ length: TURNS }, (_, n) => forNight(day, n + 1)); };
test('four weeks of nights play every case in both languages, every season with both kinds of operator', () => {
  const all = Array.from({ length: 28 }, (_, i) => night(i)).flat(), pairs = (f: (e: Evening) => string[]) => new Set(all.flatMap(f)).size, seasons = Object.keys(SEASONS).length;
  assert.equal(pairs((e) => e.cases.map((c) => `${c} ${e.lang}`)), Object.keys(REQUESTS).length * 2);
  assert.equal(pairs((e) => [`${e.season} ${e.operator}`]), seasons * 2);
  assert.equal(pairs((e) => [`${e.season} ${e.lang}`]), seasons * 2);
  assert.equal(pairs((e) => [`${e.device} ${e.lang}`]), 4);
  for (const e of all) for (const c of e.cases) assert.ok(REQUESTS[c].seasons?.includes(e.season as Season) ?? true, `${c} does not come in ${e.season}`);
  assert.deepEqual(night(3), night(3));
});
test('pull requests alternate between German and English', () => assert.deepEqual([12, 13, 14].map((n) => forPull(n).lang), ['de', 'en', 'de']));
