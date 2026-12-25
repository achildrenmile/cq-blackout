import test from 'node:test';
import assert from 'node:assert/strict';
import { createBus } from '../src/core/bus.js';
import { SEASONS } from '../src/core/climate.js';
import { CONTACTS } from '../src/story/station.js';
import { INCIDENTS } from '../src/story/incidents.js';
import { createProgress } from '../src/story/progress.js';

const store = (data = {}) => ({ data, get: (k) => structuredClone(data[k] ?? null), set(k, v) { data[k] = structuredClone(v); } });
const end = (operator = 'free') => ({ summary: { operator } });

test('what has been played is remembered over rounds and leaves the list', () => {
  const s = store(), climate = { season: 'winter' }, bus = createBus(), p = createProgress(bus, s, climate);
  assert.equal(p.untried().length, 3); assert.equal(p.nextSeason(), 'spring');
  bus.emit('contact', { id: 'cw' }); bus.emit('incident', { id: 'hail' }); bus.emit('incident', { id: 'hail' }); bus.emit('end', end());
  const q = createProgress(createBus(), s, { season: 'winter' });
  assert.deepEqual([q.seen.seasons, q.seen.operators, q.seen.contacts, q.seen.incidents, q.rounds], [['winter'], ['free'], ['cw'], ['hail'], 1]);
  const text = q.untried().flat().join(' '); assert.doesNotMatch(text, /Winter|Morsen|Hagel/); assert.match(text, /Sommer/);
});

test('the next season is a new one, and there is always one', () => {
  const s = store({ progress: { seasons: ['spring', 'winter'] } });
  assert.equal(createProgress(createBus(), s, { season: 'winter' }).nextSeason(), 'summer');
  const all = store({ progress: { seasons: Object.keys(SEASONS), contacts: Object.keys(CONTACTS), incidents: Object.keys(INCIDENTS) } }), p = createProgress(createBus(), all, { season: 'autumn' });
  assert.notEqual(p.nextSeason(), 'autumn'); assert.deepEqual(p.untried(), []);
});

test('broken or foreign data in the browser does no harm', () => {
  for (const progress of [null, 7, 'x', [], { seasons: 'winter', contacts: { a: 1 }, incidents: ['nope', null], rounds: 'x' }]) {
    const p = createProgress(createBus(), store({ progress }), { season: 'summer' });
    assert.equal(p.rounds, 0); assert.equal(p.untried().length, 3); for (const [k, v] of p.untried()) assert.ok(k && v && !/undefined/.test(v));
  }
});
