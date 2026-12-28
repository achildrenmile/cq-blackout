import test from 'node:test';
import assert from 'node:assert/strict';
import { createHearing } from '../src/radio/hearing.ts';
import { createLookout } from '../src/world/lookout.ts';
import { CALLERS, CLEARINGS, PLACES } from '../src/world/places.ts';
import { GOOD } from '../src/story/suspense.ts';
import { REQUESTS } from '../src/story/day1-content.ts';

type Options = Parameters<typeof createHearing>[0];
const setup = (margin: Options['margin'], free?: Options['free']) => { const me = { x: 0, z: 0 }; return { me, ear: createHearing({ margin, free, pos: () => me, callers: { flat: { loss: 42 } } }) }; };

test('whoever is lost comes back within a short walk, on every kind of ground', () => {
  for (const margin of [() => 50, () => 12, (id: string, x: number) => 40 + x / 4, (id: string, x: number, z: number) => 30 - Math.hypot(x, z) / 3, () => -30]) {
    const { me, ear } = setup(margin), here = ear.quality('flat', true), to = ear.clearer('flat', true)!; assert.ok(here < 0.5, `lost: ${here}`); assert.ok(Math.hypot(to.x, to.z) < 40);
    let last = here, up = 0; for (let k = 1; k <= 10; k++) { me.x = to.x * k / 10; me.z = to.z * k / 10; ear.update(1); const q = ear.quality('flat', true); if (q >= last - 0.01) up++; last = q; }
    assert.ok(last > 0.7, `clear there: ${last}`); assert.ok(up >= 8, 'and every step that way helps');
  }
});
test('one step beside the good place he is still understood, also behind a sharp edge', () => {
  const { me, ear } = setup((id: string, x: number, z: number) => (Math.abs(x - Math.round(x / 7) * 7) < 0.6 ? 40 : 5)); ear.quality('flat', true); const to = ear.clearer('flat', true)!;
  for (const [a, b] of [[1.5, 0], [-1.5, 0], [0, 1.5], [1, -1]]) { me.x = to.x + a; me.z = to.z + b; ear.update(1); assert.ok(ear.quality('flat', true) > 0.6); }
});
test('the better place is one where a person can stand', () => { const { ear } = setup(() => 40, (x: number) => x > 5); assert.ok(ear.clearer('flat', true)!.x > 5); const shut = setup(() => 40, () => false).ear; assert.ok(shut.clearer('flat', true)); });
test('Gerti is heard as the radio model says, a caller in the first moment always a little', () => { const { ear } = setup(() => 9); assert.equal(ear.quality('gerti'), 0.5); assert.ok(ear.quality('flat') > 0.3); });

test('the good place for the node changes, lies on open ground and has to be looked for', () => {
  const seen = new Set(), K = PLACES.kogel; for (let i = 0; i < 40; i++) { const l = createLookout(() => i / 40), p = l.spot(); seen.add(`${p.x} ${p.z}`); assert.ok(l.survey(p) > 0.99); assert.ok(l.survey({ x: K.x - 1, z: K.z + 9 }) < GOOD, 'not good where the way comes up'); assert.ok(Math.hypot(p.x - K.x, p.z - K.z) < 9); assert.ok(CLEARINGS.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r)); }
  assert.ok(seen.size >= 3);
});
test('every caller of the stories has a place in the town', () => { for (const [id, r] of Object.entries(REQUESTS)) if (r.arrives.how === 'call') assert.ok((CALLERS as Record<string, { loss: number }>)[r.arrives.from]?.loss > 0, id); });
