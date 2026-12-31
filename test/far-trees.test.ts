import test from 'node:test';
import assert from 'node:assert/strict';
import type * as THREE from 'three';
import { farLeaves, farSpruce, farTone } from '../src/world/tree-cards.ts';

// A tree in the distance is a flat picture. It must take the light as the model close by does: up to 0.9.0 spruces beyond the change had a third of the brightness.
const upward = (g: THREE.BufferGeometry) => { const n = g.attributes.normal; let s = 0; for (let i = 0; i < n.count; i++) s += n.getY(i) / Math.hypot(n.getX(i), n.getY(i), n.getZ(i)); return s / n.count; };

test('the pictures of distant trees look up to the light like the crowns close by', () => {
  for (const low of [true, false]) assert.ok(upward(farSpruce(low)) > .75); // branches of the model: .8 of about 1
  assert.ok(upward(farLeaves()) > .55);
});

test('the shade that is in the picture already is not laid over it again', () => {
  for (const g of [farSpruce(false), farLeaves()]) { const c = [...g.attributes.color.array]; assert.ok(Math.min(...c) >= .8 * Math.max(...c)); assert.ok(Math.min(...c) >= .8); }
});

test('every form has its tone, with leaves and in snow', () => {
  for (const snow of [false, true]) for (let form = 0; form < 5; form++) { const t = farTone(form, snow); assert.ok(t >= .5 && t <= 1.5, `form ${form}: ${t}`); }
});
