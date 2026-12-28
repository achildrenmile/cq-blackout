import test from 'node:test';
import assert from 'node:assert/strict';
import { broken, look, next, work, type Part } from '../src/story/repair.ts';
const hold = (r: ReturnType<typeof broken>) => { const done = []; for (let i = 0; i < 200 && r.job; i++) { const j = work(r, 0.05); if (j) done.push(j); } return done; };
test('in the order of the note it is quick', () => {
  const r = broken(true); assert.equal(next(r), 'antenna'); assert.equal(look(r, 'antenna'), 'snow'); assert.deepEqual(hold(r), ['snow', 'antenna']); assert.equal(next(r), 'battery');
  assert.equal(look(r, 'battery'), 'battery'); assert.deepEqual(hold(r), ['battery']); assert.equal(next(r), 'on'); assert.equal(look(r, 'switch'), 'switch'); assert.deepEqual(hold(r), ['on']); assert.equal(r.on, true);
});
test('in summer no snow lies on it', () => { const r = broken(false); assert.equal(look(r, 'antenna'), 'antenna'); assert.deepEqual(hold(r), ['antenna']); });
test('the node never goes on without its antenna or without power, in whatever order', () => {
  const parts: Part[] = ['antenna', 'battery', 'switch'];
  for (let seed = 0; seed < 243; seed++) { const r = broken(seed % 2 === 0); let s = seed; for (let i = 0; i < 5; i++) { const p = parts[s % 3]; s = Math.floor(s / 3); const f = look(r, p); if (p === 'switch' && !r.battery) assert.equal(f, 'dead'); else if (p === 'switch' && !r.antenna) assert.equal(f, 'loose'); hold(r); assert.ok(!r.on || (r.antenna && r.battery)); }
    for (const p of parts) { look(r, p); hold(r); } assert.equal(r.on, true); }
});
test('letting go keeps what is done', () => { const r = broken(false); look(r, 'antenna'); work(r, 0.9); const { k } = r; assert.ok(k > 0.4 && !r.antenna); work(r, 1); assert.equal(r.antenna, true); });
