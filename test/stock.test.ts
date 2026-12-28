import test from 'node:test';
import assert from 'node:assert/strict';
import { stock, HISTORIC, PLAIN, VILLA } from '../src/world/stock.ts';
import { NAMES, CORNERS, NUMBERS } from '../src/world/street-names.ts';
const house = (x: number, z: number, w: number, d: number, more?: object) => ({ box: [x, z, x + w, z + d], pts: [[x, z], [x + w, z], [x + w, z + d], [x, z + d]], seed: .4, roof: 2, height: 8, cls: 1, ...more } as Parameters<typeof stock>[0]);
test('house types are fixed per house and follow the distance to Hauptplatz', () => {
  const share = (x0: number, more: object, style: number) => { let n = 0; for (let i = 0; i < 200; i++) { const at: [number, number, number, number, object] = [x0 + i * 1.3, 100 + i * .7, 14, 18, { ...more, seed: (i % 100) / 100 }]; const a = stock(house(...at)); assert.deepEqual(a, stock(house(...at))); assert.ok([HISTORIC, PLAIN, VILLA].includes(a.style)); if (a.style === style) n++; } return n / 200; };
  assert.ok(share(50, { cls: 3, height: 14 }, HISTORIC) > .9); assert.ok(share(2500, { cls: 3, height: 14 }, HISTORIC) < .5);
  assert.ok(share(-1700, {}, VILLA) > .5); assert.ok(share(2500, {}, VILLA) < .55);
});
test('street name table is whole', () => { for (const [, , ...two] of CORNERS) for (const [i] of two) assert.ok(NAMES[i]); for (const [n, x, z] of NUMBERS) assert.ok(n && Number.isFinite(x + z)); });
