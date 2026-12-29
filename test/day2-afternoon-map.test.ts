// The afternoon of day two on the real map: every place can be walked to from the yard, and the mesh gets from the Leuchtturm to the dispatch centre.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGuide, cityEnv } from '../src/core/guide.ts';
import { createNetwork } from '../src/radio/network.ts';
import { STANDS } from '../src/day2-afternoon-stage.ts';
import { inside } from '../src/world/city-data.ts';
import { PLACES } from '../src/world/places.ts';
import { NODE_SPOTS } from '../src/world/day2-places.ts';
import { city, terrain } from './real-map.ts';

const YARD = { x: -1353, z: -45 }, env = cityEnv(city, inside, terrain);
test('the way to each place is open, and as long as the script says', (t) => {
  for (const [id, least, most] of [['sonnwendhof', 120, 220], ['schuldach', 380, 560], ['bruecke', 520, 760]] as const) {
    const to = STANDS[id], way = createGuide(env, YARD, to).next(YARD); assert.ok(way, id); t.diagnostic(`${id}: ${Math.round(way.length)} m on foot`); assert.ok(way.length > least && way.length < most, `${id} ${way.length}`); assert.equal(city.heightAt(to.x, to.z), 0, 'inside a house');
    const spot = NODE_SPOTS[({ sonnwendhof: 'sonnwendhof', schuldach: 'school', bruecke: 'bridge' } as const)[id]]; assert.ok(Math.hypot(spot.x - to.x, spot.z - to.z) < 20, id);
  }
});
test('with the node on the hill a text gets from the Leuchtturm to the dispatch centre', () => {
  const net = createNetwork({ groundAt: terrain.heightAt, clutterAt: city.heightAt }); net.addNode({ id: 'player', ...YARD, h: 1.6, modes: ['mesh'] }); net.addNode({ id: 'leitstelle', x: PLACES.leitstelle.x, z: PLACES.leitstelle.z, h: 20, modes: ['mesh'] }); assert.ok(!net.route('player', 'leitstelle', 'mesh').ok);
  net.addNode({ id: 'kogel', x: PLACES.kogel.x, z: PLACES.kogel.z, h: 3, modes: ['mesh'] }); assert.ok(net.route('player', 'leitstelle', 'mesh').ok);
});
