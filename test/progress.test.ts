import test from 'node:test';
import assert from 'node:assert/strict';
import type { RadioContact, Summary } from '../src/core/events.ts';
import type { ModeId } from '../src/radio/propagation.ts';
import { createBus } from '../src/core/bus.ts';
import { SEASONS } from '../src/core/climate.ts';
import { CONTACTS } from '../src/story/station.ts';
import { HANDHELD } from '../src/radio/operators.ts';
import { REQUESTS } from '../src/story/day1-content.ts';
import { INCIDENTS } from '../src/story/incidents.ts';
import { createProgress } from '../src/story/progress.ts';

type Store = Parameters<typeof createProgress>[1];
const store = (data: Record<string, unknown> = {}) => ({ data, get: (k: string) => structuredClone(data[k] ?? null) as ReturnType<Store['get']>, set(k: string, v: unknown) { data[k] = structuredClone(v); } });
const end = () => ({ summary: { operator: 'free' } as Summary });

test('what has been played is remembered over rounds and leaves the list', () => {
  const s = store(), climate = { season: 'winter' as const }, bus = createBus(), p = createProgress(bus, s, climate);
  assert.equal(p.untried().length, 3); assert.equal(p.nextSeason(), 'spring');
  bus.emit('contact', { id: 'cw' }); bus.emit('incident', { id: 'hail' }); bus.emit('incident', { id: 'hail' }); bus.emit('end', end());
  const q = createProgress(createBus(), s, { season: 'winter' });
  assert.deepEqual([q.seen.seasons, q.seen.operators, q.seen.contacts, q.seen.incidents, q.rounds], [['winter'], ['free'], ['cw'], ['hail'], 1]);
  const text = q.untried().flat().join(' '); assert.doesNotMatch(text, /Winter|Morsen|Hagel/); assert.match(text, /Sommer/);
});

test('the next season is a new one, and there is always one', () => {
  const s = store({ progress: { seasons: ['spring', 'winter'] } });
  assert.equal(createProgress(createBus(), s, { season: 'winter' }).nextSeason(), 'summer');
  const all = store({ progress: { seasons: Object.keys(SEASONS), contacts: Object.keys(CONTACTS), incidents: Object.keys(INCIDENTS), radios: Object.keys(HANDHELD), missions: Object.keys(REQUESTS) } }), p = createProgress(createBus(), all, { season: 'autumn' });
  assert.notEqual(p.nextSeason(), 'autumn'); assert.deepEqual(p.untried(), []);
});

test('broken or foreign data in the browser does no harm', () => {
  for (const progress of [null, 7, 'x', [], { seasons: 'winter', contacts: { a: 1 }, incidents: ['nope', null], rounds: 'x' }]) {
    const p = createProgress(createBus(), store({ progress }), { season: 'summer' });
    assert.equal(p.rounds, 0); assert.equal(p.untried().length, 3); for (const [k, v] of p.untried()) assert.ok(k && v && !/undefined/.test(v));
  }
});

test('the collection shows everything there is, and keeps emergencies nobody has met a surprise', () => {
  const bus = createBus(), p = createProgress(bus, store(), { season: 'winter' }), [first] = Object.keys(REQUESTS);
  bus.emit('help:arrived', { requestId: first }); bus.emit('radio:contact', { mode: 'cb' } as RadioContact); bus.emit('radio:contact', { mode: 'nope' as ModeId } as RadioContact);
  const all = Object.fromEntries(p.collection().map((g) => [g.id, g.items]));
  assert.deepEqual(all.missions.map((i) => [i.name, i.done]), Object.keys(REQUESTS).map((id) => (id === first ? [REQUESTS[id].title, true] : [null, false])));
  assert.deepEqual(all.radios.filter((i) => i.done).map((i) => i.name), [HANDHELD.cb.name]); assert.equal(all.contacts.length, Object.keys(CONTACTS).length);
  for (const g of p.collection()) for (const i of g.items) assert.ok(i.name || g.id === 'missions');
});
