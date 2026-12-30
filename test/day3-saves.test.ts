// What lies in the browser around day three: a save that somebody is in the middle of, settings from older versions, and the trace of a day two whose result was never kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lang/node.ts';
import { choseTwo, inDay3, oneChoice } from '../src/story/day3-saves.ts';
import { goesOn3 } from '../src/story/day3-whole.ts';
import { createGame3, play3 } from './play-day3.ts';

test('a day three in the middle is not given away; after its last answer there is nothing left to lose, but it can still be opened', () => {
  const g = createGame3({}); const begun = g.whole.save(); assert.ok(inDay3(begun)); assert.ok(inDay3({ ...begun, part: 'forenoon', story: null }), 'between two sections');
  play3(g); const over = JSON.parse(JSON.stringify(g.whole.save())); assert.ok(goesOn3(over)); assert.equal(inDay3(over), false); for (const no of [null, undefined, {}, { v: 1 }]) assert.equal(inDay3(no), false);
});
test('settings from the time when days two and three had two seasons: one season and one weather for all days', () => {
  const aside = { season: 'winter', weather: 'clear', firstSeason: 'autumn', firstWeather: 'fog' } as const;
  for (const day of [2, 3] as const) {
    assert.deepEqual(oneChoice({ day, volume: 40, ...aside }, false), { day, volume: 40, season: 'autumn', weather: 'fog' }, 'what was chosen for the first evening is the choice again');
    assert.deepEqual(oneChoice({ day, ...aside }, true), { day, season: 'winter', weather: 'clear' }, 'in the middle of a day the season stays');
  }
  assert.deepEqual(oneChoice({ day: 1, ...aside }, false), { day: 1, season: 'winter', weather: 'clear' }, 'on the first evening it had come back, and may have been changed since');
  for (const s of [{}, { quality: 'low' }, { day: 2, season: 'summer', weather: 'live' }] as const) for (const waits of [true, false]) assert.deepEqual(oneChoice(s, waits), s, 'nothing put aside: nothing changes');
});
test('a trace of day two from before its result was kept', () => {
  for (const [s, save2] of [[{ day: 2 }, null], [{ day: 1, firstSeason: 'spring' }, null], [{}, { story: {} }]] as const) assert.ok(choseTwo(s, save2)); assert.equal(choseTwo({}, null), false); assert.equal(choseTwo({ day: 1, season: 'winter' }, null), false);
});
