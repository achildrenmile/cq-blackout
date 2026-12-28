import test from 'node:test';
import assert from 'node:assert/strict';
import type { Season, StoryState } from '../src/core/events.ts';
import type { Burst } from '../src/core/weather.ts';
import { SEASONS, setClimate } from '../src/core/climate.ts';
import { air, createWeather } from '../src/core/weather.ts';
import { createRng } from '../src/core/rng.ts';
import { INCIDENTS, createIncidents, type IncidentId } from '../src/story/incidents.ts';

const run = (season: string | null | undefined, weather: string | null | undefined, { place = {}, seconds = 4000, seed = 3, state = 'climb' as StoryState } = {}) => {
  setClimate(season, weather); const said: string[] = [], seen = [], spells: unknown[] = [], w = { outdoors: true, onHill: false, wayAhead: 200, powered: true, fromHouse: 20, busy: false, ...place };
  const i = createIncidents({ random: createRng(seed), world: () => w, act: { ahead: () => true, say: (t) => said.push(t), weather: (x, s) => spells.push([x, s]), branch: () => { seen.push('branch'); return true; }, outage: () => seen.push('outage') } });
  let last = null; for (let t = 0; t < seconds; t += 0.5) { i.update(0.5, state); if (i.now && i.now !== last) seen.push(i.now); last = i.now; } setClimate(); return { said, seen: new Set(seen), order: seen, spells };
};

test('every season has its own troubles, and all of them come', () => {
  for (const s of Object.keys(SEASONS) as Season[]) { const { seen } = run(s, 'live'); assert.deepEqual([...seen].sort(), Object.keys(INCIDENTS).filter((k) => !INCIDENTS[k as IncidentId].story && INCIDENTS[k as IncidentId].seasons.includes(s)).sort(), s); }
  assert.ok(!INCIDENTS.hail.seasons.includes('winter')); assert.deepEqual(INCIDENTS.blizzard.seasons, ['winter']); assert.ok(!INCIDENTS.fogbank.seasons.includes('summer'));
});

test('two games are not the same', () => { const a = run('summer', 'live', { seed: 1 }).order.slice(0, 5).join(), others = [2, 3, 4, 5].map((seed) => run('summer', 'live', { seed }).order.slice(0, 5).join()); assert.ok(others.some((o) => o !== a)); });

test('a chosen clear night stays clear, a chosen storm may bring hail', () => {
  assert.equal(run('summer', 'clear').spells.length, 0); assert.ok(run('summer', 'storm').seen.has('hail')); assert.equal(run('winter', 'fog').spells.length, 0);
});

test('nothing happens in the opening, at the end, during a dialog or where it makes no sense', () => {
  for (const state of ['intro', 'compose', 'send1', 'done'] as const) assert.equal(run('winter', 'live', { state }).said.length, 0, state);
  assert.equal(run('winter', 'live', { place: { busy: true } }).said.length, 0);
  const inside = run('winter', 'live', { place: { outdoors: false, wayAhead: 0, powered: false } }).seen; assert.ok(!inside.has('branch') && !inside.has('outage'));
});

test('an incident takes over the weather and gives it back', () => {
  setClimate('summer', 'wet'); const w = createWeather({ random: createRng(1) }), go = (s: number) => { for (let i = 0; i < s * 10; i++) w.update(0.1); };
  w.burst(INCIDENTS.hail as Burst, 40); go(15); assert.ok(air.hail === 1 && air.thunder === 1); assert.equal(w.label, 'Hagel'); go(30); assert.ok(air.hail < 0.1); go(60); assert.deepEqual([air.thunder, air.hail], [0, 0]); assert.equal(w.label, 'Regen');
  w.burst(INCIDENTS.hail as Burst, 40); go(5); w.settle('clear'); assert.equal(air.hail, 0); setClimate();
});

test('a storm announces itself: first only the wind rises, and the temperature follows slowly', () => {
  setClimate('winter', 'live'); const w = createWeather({ random: createRng(2) }), said: string[] = [], place = { outdoors: true, onHill: false, wayAhead: 0, powered: false, fromHouse: 90, busy: false };
  const i = createIncidents({ random: createRng(3), world: () => place, act: { ahead: () => true, say: (t) => said.push(t), weather: (x, s) => w.burst(x, s), branch: () => false, outage: () => {} } }), go = (s: number) => { for (let k = 0; k < s * 10; k++) { w.update(0.1); i.update(0.1, 'climb'); } };
  w.settle('clear'); const { wind, temp } = air; assert.ok(i.begin('blizzard')); go(40); assert.equal(said.length, 1); assert.ok(air.wind > wind + 0.5); assert.ok(air.fall === 0 && air.fog === 0); assert.equal(w.label, 'Klar');
  go(25); assert.match(said[1], /Schneesturm!/); assert.ok(air.fall > 0.9); assert.equal(w.label, 'Schneesturm'); assert.ok(Math.abs(air.temp - temp) < 1.5); setClimate();
});
