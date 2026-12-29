// What lies in the browser around day three: a save that somebody is in the middle of, the first evening that comes back, and the trace of a day two whose result was never kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lang/node.ts';
import { choseTwo, firstEvening, inDay3 } from '../src/story/day3-saves.ts';
import { goesOn3 } from '../src/story/day3-whole.ts';
import { createGame3, play3 } from './play-day3.ts';

test('a day three in the middle is not given away; after its last answer there is nothing left to lose, but it can still be opened', () => {
  const g = createGame3({}); const begun = g.whole.save(); assert.ok(inDay3(begun)); assert.ok(inDay3({ ...begun, part: 'forenoon', story: null }), 'between two sections');
  play3(g); const over = JSON.parse(JSON.stringify(g.whole.save())); assert.ok(goesOn3(over)); assert.equal(inDay3(over), false); for (const no of [null, undefined, {}, { v: 1 }]) assert.equal(inDay3(no), false);
});
test('the first evening comes back with its season and its weather', () => {
  assert.deepEqual(firstEvening({ day: 3, season: 'winter', weather: 'cloudy', firstSeason: 'autumn', firstWeather: 'fog' }), { day: 1, season: 'autumn', weather: 'fog' });
  assert.deepEqual(firstEvening({ day: 3, season: 'summer', weather: 'live' }), { day: 1, season: 'summer', weather: 'live' }, 'never been there: it stays');
});
test('a trace of day two from before its result was kept', () => {
  for (const [s, save2] of [[{ day: 2 }, null], [{ day: 1, firstSeason: 'spring' }, null], [{}, { story: {} }]] as const) assert.ok(choseTwo(s, save2)); assert.equal(choseTwo({}, null), false); assert.equal(choseTwo({ day: 1, season: 'winter' }, null), false);
});
