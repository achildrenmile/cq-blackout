// The radio of day two, midday and afternoon: antennas, the truck that drives, and the houses that nodes reach on the real map.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createNetwork } from '../src/radio/network.ts';
import { link, MODES } from '../src/radio/propagation.ts';
import { barsOf, CB_ANTENNA, DESK_NOISE, movingStation } from '../src/radio/moving.ts';
import { houseMargin, need, netQuality, NODE_NEED, nodeMargin, reachedHouses, SHARE, WOOD, woodLoss, woodPath, type House, type Land, type Season } from '../src/radio/coverage.ts';
import { HILL, NODE_SPOTS, ROOF, spotAt, TRUCK_WAY, westHouses, woodland, type SpotId } from '../src/world/day2-places.ts';
import { roadGraph } from '../src/world/routes.ts';
import { city, coverAt, terrain } from './real-map.ts';
const near = (a: number, b: number, t: number) => assert.ok(Math.abs(a - b) <= t, `${a} is not within ${t} of ${b}`), flat: Land = { groundAt: () => 0, clutterAt: () => 0, woodAt: () => false };
const env = { groundAt: terrain.heightAt, clutterAt: city.heightAt }, ear = { ...ROOF, h: city.heightAt(ROOF.x, ROOF.z) + CB_ANTENNA.roof.mast, gain: CB_ANTENNA.roof.gain };
const land = woodland({ heightAt: terrain.heightAt, coverAt, buildingHeightAt: city.heightAt }), houses = westHouses(city), seasons: Season[] = ['winter', 'summer'];

test('an antenna of its own counts instead of the whip, in both directions, dB for dB', () => {
  const a = { x: 0, z: 0, h: 9 }, b = { x: 1500, z: 0, h: 3.5 }, bare = link(a, b, flat, { mode: 'cb' }).margin, whip = MODES.cb.rxGain;
  near(link({ ...a, gain: 1 }, b, flat, { mode: 'cb' }).margin, bare + 1 - whip, 1e-9); near(link({ ...a, gain: 1 }, { ...b, gain: -8 }, flat, { mode: 'cb' }).margin, bare + 1 - 8 - 2 * whip, 1e-9);
  assert.equal(link({ ...a, gain: whip }, b, flat, { mode: 'cb' }).margin, bare); assert.deepEqual(link({ ...a, gain: 1 }, b, flat, { mode: 'cb' }), link(b, { ...a, gain: 1 }, flat, { mode: 'cb' }));
  const net = createNetwork(flat); net.addNode({ id: 'roof', ...a, gain: 1, modes: ['cb'] }); net.addNode({ id: 'truck', ...b, modes: ['cb'] }); near(net.link('roof', 'truck', 'cb')!.margin, bare + 1 - whip, 1e-9);
  net.updateNode('truck', { x: 1400 }); assert.equal(net.getNode('roof')!.gain, 1); net.updateNode('truck', { x: 1500, gain: -8 }); near(net.link('roof', 'truck', 'cb')!.margin, bare - 7 - 2 * whip, 1e-9);
});
test('the truck stops where it should, goes on when told, and is a matter of metres alone', () => {
  const t = movingStation([{ x: 0, z: 0, stop: 'a' }, { x: 100, z: 0 }, { x: 100, z: 100, stop: 'b' }, { x: 100, z: 300 }], { env: flat, ear: { x: 0, z: 0, h: 5 } });
  assert.equal(t.length, 400); assert.deepEqual(t.stops, [{ id: 'a', at: 0 }, { id: 'b', at: 200 }]); assert.equal(t.stop, 'a'); assert.equal(t.drive(150), null); assert.deepEqual(t.place, { x: 100, z: 50, heading: Math.PI / 2 });
  const s = t.strength(); assert.equal(t.drive(999), 'b'); assert.equal(t.gone, 200); assert.equal(t.drive(999), null); assert.equal(t.gone, 400); assert.equal(t.drive(5), null); assert.equal(t.to('b'), 'b'); t.to(150); assert.equal(t.strength(), s); assert.equal(t.strength(150), s); assert.equal(t.gone, 150); assert.throws(() => t.to('nowhere'));
  assert.deepEqual([0, 0.1, 0.33, 0.5, 1].map(barsOf), [0, 1, 2, 3, 3]); assert.throws(() => movingStation([], { env: flat, ear })); near(movingStation([{ x: 50, z: 0 }], { env: flat, ear }).length, 0, 0);
});
test('on the map: nearer is louder, and the wrong turn at the white tower is clearly weaker', () => {
  const t = movingStation(TRUCK_WAY, { env, ear, noise: DESK_NOISE }), at = (id: string) => t.strength(t.stops.find((s) => s.id === id)!.at), bars = (id: string) => barsOf(at(id));
  assert.deepEqual(t.stops.map((s) => s.id), ['fish', 'underpass', 'white', 'golf', 'white-again', 'yellow', 'corner', 'yard']); assert.ok(at('fish') < at('white')); assert.equal(bars('white'), 3); assert.equal(bars('golf'), 1); assert.ok(at('golf') > 0.05); // still to be heard
  assert.ok(at('white') - at('golf') > 0.25); assert.equal(at('white'), at('white-again')); assert.ok(at('yellow') > at('white') + 0.1); assert.equal(at('corner'), 1); assert.equal(at('yard'), 1);
  t.to('golf'); const again = movingStation(TRUCK_WAY, { env, ear, noise: DESK_NOISE }); again.to('golf'); assert.equal(t.strength(), again.strength());
  const hand = movingStation(TRUCK_WAY, { env, ear: { x: -1354, z: -34, h: 1.6 }, noise: DESK_NOISE }); for (const id of ['fish', 'white', 'golf', 'yellow']) { hand.to(id); assert.equal(hand.bars(), 0, `a handheld in the yard hears nothing at ${id}`); }
});
test('the truck drives on real streets', () => {
  const g = roadGraph(city, -300, 200, 1700), d = (x: number, z: number) => { let m = 1e9; for (const n of g) for (const [o] of n.to) { const ex = o.x - n.x, ez = o.z - n.z, k = Math.min(1, Math.max(0, ((x - n.x) * ex + (z - n.z) * ez) / (ex * ex + ez * ez))); m = Math.min(m, Math.hypot(x - n.x - ex * k, z - n.z - ez * k)); } return m; }, t = movingStation(TRUCK_WAY, { env, ear });
  for (let m = 0; m <= t.length; m += 60) { const { x, z } = t.placeAt(m); assert.ok(d(x, z) < 8, `${m} m: ${x},${z} is ${d(x, z)} m from a street`); }
});
test('trees take what ITU-R P.833 says, and never more than their limit', () => {
  for (const s of seasons) { assert.equal(woodLoss(0, s), 0); near(woodLoss(1, s), WOOD[s].deep, 0.01); assert.ok(woodLoss(5000, s) <= WOOD[s].most && woodLoss(5000, s) > WOOD[s].most - 0.1); } for (const m of [20, 100, 400]) assert.ok(woodLoss(m, 'summer') > woodLoss(m, 'winter'));
  const wood: Land = { ...flat, woodAt: (x) => x > 100 && x < 200 }, a = { x: 0, z: 0, h: 3 }; near(woodPath(a, { x: 400, z: 0, h: 3 }, wood), 100, 5); assert.equal(woodPath({ ...a, h: 30 }, { x: 400, z: 0, h: 30 }, wood), 0); assert.equal(woodPath(a, { x: 90, z: 0, h: 3 }, wood), 0);
  assert.equal(woodPath(a, { x: 333, z: 77, h: 8 }, wood), woodPath({ x: 333, z: 77, h: 8 }, a, wood));
});
test('walls: an insulated house needs more, and the house itself is not counted twice', () => {
  near(need({ insulated: false }), 33.9, 0.1); near(need({ insulated: true }), 53.8, 0.1); const own = (x: number) => x > 190 && x < 210, h: House = { id: 1, street: 's', x: 200, z: 0, insulated: false, own }, built: Land = { ...flat, clutterAt: (x) => (own(x) ? 8 : 0) }, n = { x: 0, z: 0, h: 5 };
  assert.equal(houseMargin(n, h, built, 'winter'), houseMargin(n, { ...h, own: undefined }, flat, 'winter')); near(houseMargin(n, h, built, 'winter') - houseMargin(n, { ...h, insulated: true }, built, 'winter'), 19.9, 0.1);
});
test('a node that finds no way to the hill helps nobody, one that is passed on does', () => {
  const wall: Land = { ...flat, groundAt: (x) => (Math.abs(x - 500) < 20 ? 300 : 0) }, h: House[] = [{ id: 1, street: 's', x: 1000, z: 0, insulated: false }], hill = { id: 'hill', x: 0, z: 0, h: 5 }, far = { id: 'far', x: 900, z: 0, h: 5 }, top = { id: 'top', x: 500, z: 0, h: 5 }, in_ = { houses: h, land: wall, season: 'winter' as const };
  const lone = reachedHouses([hill, far], in_); assert.deepEqual([lone.alone, lone.houses, lone.share, lone.quality], [['far'], [], 0, 'poor']); const both = reachedHouses([hill, far, top], in_); assert.deepEqual([both.alone, both.houses, both.share, both.streets], [[], [{ id: 1, by: 'far' }], 1, { s: 1 }]);
  assert.equal(reachedHouses([], in_).share, 0); assert.equal(reachedHouses([hill], { ...in_, houses: [] }).share, 0); assert.deepEqual([1, SHARE.good, SHARE.good - 0.001, SHARE.medium, SHARE.medium - 0.001, 0].map(netQuality), ['good', 'good', 'medium', 'medium', 'poor', 'poor']);
});
test('the west of the town: the choice of places matters, and the hunting stand helps least', (t) => {
  assert.equal(houses.length, 87); assert.equal(new Set(houses.map((h) => h.id)).size, 87);
  for (const season of seasons) {
    const run = (...ids: SpotId[]) => { const r = reachedHouses([HILL, ...ids.map((i) => spotAt(i, land))], { houses, land, season }); t.diagnostic(`${season} ${ids.join(' + ') || 'only the hill'}: ${r.houses.length} of 87, ${r.quality}${r.alone.length ? ', alone: ' + r.alone : ''}`); return r; };
    const hill = run(), one = Object.fromEntries((Object.keys(NODE_SPOTS) as SpotId[]).map((i) => [i, run(i)])) as Record<SpotId, ReturnType<typeof run>>;
    assert.ok(hill.share < 0.3); for (const i of ['school', 'sonnwendhof', 'bridge', 'lamp', 'edge', 'crossing'] as const) assert.ok(one[i].share > one.stand.share + 0.25, i); assert.ok(one.stand.share - hill.share < 0.05); assert.deepEqual(one.stand.alone, []);
    const got = (['school', 'sonnwendhof', 'bridge'] as const).map((p) => (['stand', 'lamp'] as const).map((n) => run(p, n))); for (const [stand, lamp] of got) assert.ok(lamp.share > stand.share + 0.05);
    assert.deepEqual(got.map((g) => g.map((r) => r.quality)), [['poor', 'good'], ['medium', 'good'], ['poor', 'medium']]); assert.ok(got[0][1].share > hill.share + 0.6);
  }
});
test('why the hunting stand is bad: higher than the hill and well linked to it, but the trees and the way take the signal', () => {
  const stand = spotAt('stand', land), y = (s: { x: number; z: number; h: number }) => terrain.heightAt(s.x, s.z) + s.h; assert.ok(y(stand) > y(HILL)); assert.ok(nodeMargin(stand, HILL, land, 'summer') > NODE_NEED + 20);
  const mid = (f: (h: House) => number) => houses.map(f).sort((a, b) => a - b)[43], bare: Land = { ...land, woodAt: () => false }; assert.ok(mid((h) => woodPath(stand, { x: h.x, z: h.z, h: 2 }, land)) > 250); assert.ok(mid((h) => houseMargin(stand, h, bare, 'winter')) - mid((h) => houseMargin(stand, h, land, 'winter')) > 12);
});
