import test from 'node:test';
import assert from 'node:assert/strict';
import { createYardGuide } from '../src/world/obstacles.ts';
import { pushBox } from '../src/core/push.ts';

test('the arrow in the yard leads around a table to somebody behind it, and leaves the rest to the streets', () => {
  const site = { world: (x: number, z: number) => ({ x, z }), local: (x: number, z: number) => ({ x, z }) }, solid = (p: { x: number; z: number }, r: number) => pushBox(p, r, { x: 4, z: 9 }, 1, 0, 3, 0.5), way = createYardGuide(site, solid), goal = { x: 4, z: 5 };
  for (const [x, z] of [[4, 14], [6, 12], [2, 11], [9, 9], [-2, 16]]) {
    const p = { x, z }; let n = 0;
    while (Math.hypot(p.x - goal.x, p.z - goal.z) > 1.6 && n++ < 400) { const q = way(p, goal) ?? goal, d = Math.hypot(q.x - p.x, q.z - p.z) || 1; p.x += (q.x - p.x) / d * 0.1; p.z += (q.z - p.z) / d * 0.1; solid(p, 0.38); }
    assert.ok(n < 400, `stuck from ${x}, ${z} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  }
  assert.equal(way({ x: 80, z: 5 }, goal), null); assert.equal(way({ x: 4, z: 14 }, { x: 80, z: 5 }), null);
});
