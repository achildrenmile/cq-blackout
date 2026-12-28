// The pure parts of the town map (src/ui/sheet.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ahead, atRim, contours, frame, leaves, settle } from '../src/ui/sheet.ts';
import { PLACES } from '../src/world/places.ts';

test('player, Leuchtturm and hill fit on the big map on a PC and on a phone', () => {
  for (const [w, h, pad] of [[1040, 620, 62], [820, 316, 34], [360, 700, 62]]) {
    const pts = [PLACES.leuchtturm, PLACES.kogel, { x: -1500, z: -300 }], v = frame(pts, w, h, { pad });
    for (const p of pts) { assert.ok(Math.abs((p.x - v.x) * v.k) <= w / 2 - pad + 1); assert.ok(Math.abs((p.z - v.z) * v.k) <= h / 2 - pad + 1); }
  }
  assert.ok(frame([{ x: 5, z: 5 }], 900, 600).k <= 1.5); assert.deepEqual(frame([null], 900, 600).x, 0);
});
test('a goal outside is held at the rim in its direction', () => {
  assert.deepEqual(atRim(10, -20, 90, 90), { x: 10, y: -20, out: false });
  const r = atRim(400, -800, 90, 90); assert.ok(r.out); assert.equal(r.y, -90); assert.equal(r.x, 45);
});
test('the arrow at the rim sits where the way leaves the window', () => {
  const way: [number, number][] = [[0, 0], [0, -50], [-200, -50], [0, -500]], r = leaves(way, 90, 90)!;
  assert.equal(r.x, -90); assert.equal(r.y, -50); assert.ok(Math.abs(Math.abs(r.angle) - Math.PI) < 1e-9);
  assert.equal(leaves([[0, 0], [40, 40]], 90, 90), null); assert.equal(leaves(undefined, 90, 90), null);
  const corner = leaves([[0, 0], [300, -300]], 90, 60)!; assert.ok(corner.x <= 90 && corner.y >= -60);
});
test('the way begins at the player, what is walked is gone', () => {
  const way = [{ x: 0, z: 0 }, { x: 0, z: -10 }, { x: 0, z: -20 }, { x: 10, z: -20 }], rest = ahead(way, { x: 1, z: -13 });
  assert.deepEqual(rest, [{ x: 1, z: -13 }, { x: 0, z: -20 }, { x: 10, z: -20 }]);
  assert.equal(ahead(null, { x: 0, z: 0 }), null); assert.equal(ahead([{ x: 0, z: 0 }], { x: 0, z: 0 }), null);
});
test('labels of places close together do not cover each other and stay on the sheet', () => {
  const W = 820, H = 316, items = [{ x: 410, y: 250, w: 110, h: 25, gap: 19 }, { x: 416, y: 243, w: 140, h: 25, gap: 16, up: 30 }, { x: 420, y: 256, w: 120, h: 18 }, { x: 800, y: 20, w: 200, h: 18 }];
  const b = settle(items, W, H).map((p, i) => [p.left, p.top, p.left + items[i].w, p.top + items[i].h]);
  b.forEach((a, i) => { assert.ok(a[0] >= 0 && a[1] >= 0 && a[2] <= W && a[3] <= H); for (const c of b.slice(i + 1)) assert.ok(a[2] <= c[0] || c[2] <= a[0] || a[3] <= c[1] || c[3] <= a[1], `${a} on ${c}`); });
});
test('contour lines lie at their height', () => {
  const n = 5, y = Float32Array.from({ length: 25 }, (_, i) => (i % n) * 8), seen = new Set(); // a slope rising to the east
  contours(y, n, n, 10, (L, x0, _, x1) => { seen.add(L); assert.ok(Math.abs(x0 * 8 - L * 10) < 1e-4 && Math.abs(x1 * 8 - L * 10) < 1e-4); }); assert.deepEqual([...seen].sort(), [1, 2, 3]);
});
