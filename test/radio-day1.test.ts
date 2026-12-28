// Day one must sound as it always did: its stations have no antenna of their own. The numbers in the fixture were made with the radio model of version 0.5.0 (4d52520), before stations could have one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNetwork } from '../src/radio/network.ts';
import { MODES, type ModeId } from '../src/radio/propagation.ts';
import { CALLERS, GERTI, PLACES } from '../src/world/places.ts';
import { city, terrain } from './real-map.ts';
type Fixture = { places: [number, number][]; margins: Record<string, number[]> };
const { places, margins } = JSON.parse(readFileSync(new URL('fixtures/radio-day1.json', import.meta.url), 'utf8')) as Fixture;
test('all stations of day one are heard at all places as before', () => {
  const net = createNetwork({ groundAt: terrain.heightAt, clutterAt: city.heightAt }), all = Object.keys(MODES) as ModeId[], { leitstelle: Z, kogel: K } = PLACES;
  net.addNode({ id: 'leuchtturm', x: -1348, z: -48, h: 2, modes: ['mesh'] }); net.addNode({ id: 'leitstelle', x: Z.x, z: Z.z, h: city.heightAt(Z.x, Z.z) + 8, modes: all }); net.addNode({ id: 'gerti', ...GERTI, h: 1.6, modes: ['pmr'], relay: false });
  for (const [id, c] of Object.entries(CALLERS)) net.addNode({ id, x: c.x, z: c.z, h: 1.6, modes: ['pmr'], relay: false }); net.addNode({ id: 'kogel', x: K.x, z: K.z, h: 3, modes: ['mesh'] });
  let n = 0; places.forEach(([x, z], i) => { net.addNode({ id: 'player', x, z, h: 1.6, modes: all }); for (const [key, was] of Object.entries(margins)) { const [to, mode] = key.split(' '), l = net.link('player', to, mode as ModeId); assert.ok(l && Math.abs(l.margin - was[i]) < 1e-6, `${key} at ${x},${z}: ${l?.margin}, was ${was[i]}`); n++; } });
  assert.equal(n, 220); assert.ok(net.listNodes().every((e) => !('gain' in e)));
});
