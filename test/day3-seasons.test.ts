// Day three in all seasons and in every weather: the clocks fit the sun, what is said fits what is seen, and it is quiet where it has to be.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lang/node.ts';
import { climate, setClimate, WEATHER } from '../src/core/climate.ts';
import { air, createWeather } from '../src/core/weather.ts';
import { BEGINS as DAWN, LAST_NIGHT, SAY as MORNING } from '../src/story/day3-dawn-content.ts';
import { BEGINS as FORENOON } from '../src/story/day3-forenoon-content.ts';
import { BEGINS as AFTERNOON, LATER } from '../src/story/day3-afternoon-content.ts';
import { BEGINS as EVENING, SAY } from '../src/story/day3-evening-content.ts';
import { memory3Of } from '../src/story/day3-memory.ts';
import { heating } from '../src/story/day3-section.ts';
import { lineLeft, sunny, sunrise, through } from '../src/world/day3-glow.ts';
import { createGame3, play3 } from './play-day3.ts';
import type { Season } from '../src/core/events.ts';

const ALL: Season[] = ['winter', 'spring', 'summer', 'autumn'];
/** Sunrise and sunset in the middle of the month, for Carinthia, in minutes. */
const SUN: Record<Season, [number, number]> = { winter: [462, 974], spring: [376, 1191], summer: [324, 1253], autumn: [440, 1100] };
test('the day begins in the dark, one to two hours before the sun, and its last evening is after sunset', () => {
  for (const s of ALL) { const [up, down] = SUN[s]; assert.ok(up - DAWN[s] >= 75 && up - DAWN[s] <= 120, `${s} ${up - DAWN[s]}`); assert.ok(FORENOON[s] > up); assert.ok(AFTERNOON[s] < down); assert.ok(EVENING[s] > down && EVENING[s] < down + 95, s); assert.ok(LATER[s] > AFTERNOON[s] && LATER[s] < EVENING[s] && EVENING[s] - LATER[s] <= 45, s); }
});
test('only summer has air conditioning, all others have heaters', () => { assert.deepEqual(ALL.map((s) => { setClimate(s); return heating(); }), ['winter', 'winter', 'summer', 'winter']); });
test('what is said about the night fits the evening before: nobody speaks of a slope where none came down', () => {
  for (const [season, slope] of [['winter', true], ['spring', false], ['summer', true], ['autumn', false]] as const) for (const two of [true, false]) {
    const g = createGame3({ season, memory: { played: { one: true, two } } }); play3(g); const all = g.said.join('\n');
    assert.equal(all.includes(MORNING['d3-boss-1'].text), slope, season); assert.equal(all.includes(MORNING['d3-boss-1b'].text), !slope, season); assert.equal(/Hang/.test(all), slope, `${season}: ${all}`);
    const told = Object.entries(LAST_NIGHT).filter(([, t]) => all.includes(t)).length; assert.equal(told > 0, !two, season); assert.ok(!all.includes('undefined') && !g.said.includes('night'));
  }
});
test('Niko misses the stars only where the sky is clear', () => {
  for (const season of ALL) for (const weather of ['live', ...Object.keys(WEATHER[season]).filter((id) => id !== 'cloudy')]) {
    const g = createGame3({ season, weather }), heard: string[] = []; g.bus.on('aside:say', ({ lines }) => { heard.push(...lines.map((l) => l.text)); }); g.whole.start('evening', memory3Of()); play3(g, { from: 'evening' });
    const stars = climate.weather === 'clear'; for (const id of ['d3e-niko-1', 'd3e-niko-2']) assert.equal(heard.includes(SAY[id].text), stars, `${season} ${weather}`); assert.equal(heard.includes(SAY['d3e-niko-1b'].text), !stars, `${season} ${weather}`);
  }
});
test('no thunder and little rain or wind while it is quiet, also when the storm was chosen', () => {
  setClimate('summer', 'storm'); const w = createWeather({ random: () => 0.5 }); w.settleDay(); w.calm(true); for (let t = 0; t < 30; t += 0.1) { w.update(0.1); assert.equal(air.thunder, 0); } assert.ok(air.fall <= 0.6 && air.wind <= 0.4, `${air.fall} ${air.wind}`);
});
test('the shine in the west is never gone, the first line in the east only without clouds; it stands where the sun rises', () => {
  assert.ok(through(1) >= 0.6 && through(0) === 1); assert.equal(lineLeft({ cloud: 0, fog: 0 }), 1); for (const sky of [{ cloud: 1, fog: 0 }, { cloud: 0, fog: 1 }]) assert.equal(lineLeft(sky), 0);
  assert.equal(sunrise('summer').turn, -58); assert.ok(sunrise('spring').turn < sunrise('summer').turn && sunrise('autumn').turn < sunrise('spring').turn);
  assert.deepEqual([['summer', 'clear'], ['summer', 'live'], ['spring', 'clear'], ['summer', 'storm'], ['winter', 'clear'], ['autumn', 'clear']].map(([s, w]) => sunny(setClimate(s, w))), [true, true, true, false, false, false]);
});
