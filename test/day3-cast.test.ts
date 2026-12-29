// What the people of day three wear: never less than the weather asks for.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setClimate } from '../src/core/climate.ts';
import { CAST3 } from '../src/people/day3-cast.ts';

test('Frau Stromberger wears a coat under the vest whenever the evening is cold', () => { for (const [season, coat] of [['winter', true], ['spring', true], ['summer', false], ['autumn', true]] as const) { setClimate(season); assert.equal(CAST3.stromberger().look?.coat !== undefined, coat, season); } });
