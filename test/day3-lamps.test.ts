// How far the lights of the town are seen on day three. The hill is about 540 m from the yard, and the last scene lives on this view.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STATES } from '../src/core/climate.ts';
import type { WeatherId } from '../src/core/events.ts';
import { mistOf } from '../src/world/day3-lamps.ts';

const HILL = 540, left = (id: WeatherId, sight?: number, metres = HILL) => Math.exp(-metres * mistOf(STATES[id].fog, STATES[id].fall, sight));
test('from the hill the lights of the yard are seen in every weather, and fog and snow still take some of them', () => {
  for (const id of Object.keys(STATES) as WeatherId[]) { const k = left(id, 0.12); assert.ok(k > 0.4, `${id}: ${k}`); if (STATES[id].fall || STATES[id].fog) { assert.ok(k < 0.95, `${id}: ${k}`); assert.ok(left(id, 0.12, 3000) < k / 1.5, `${id}: less far away`); } }
});
test('down in the town nothing changes: fog hides the lights, and a clear night hides none', () => { assert.ok(left('fog') < 0.01); assert.equal(left('fog'), left('fog', 1)); assert.equal(left('clear'), 1); assert.equal(left('clear', 0.12), 1); });
