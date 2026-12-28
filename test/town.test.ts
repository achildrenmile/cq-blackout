// The town is made in a worker without three.js: what it does itself must give what three.js gives, and every job must hand over all its arrays.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { parseCity } from '../src/world/city-data.ts';
import { createMesher, rgb } from '../src/world/city-mesh.ts';
import { layTowers } from '../src/world/landmarks-mesh.ts';
import { packRooms } from '../src/world/rooms-pack.ts';
import { parcels } from '../src/world/jobs.ts';
const b = fs.readFileSync(new URL('../public/data/city.bin', import.meta.url)), data = parseCity(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
type Numbers = Float32Array | Uint32Array; // any typed array: only what they share is used
const views = (v: unknown, out: Numbers[] = []): Numbers[] => { if (ArrayBuffer.isView(v)) out.push(v as Numbers); else if (v && typeof v === 'object') for (const e of Object.values(v)) views(e, out); return out; };
test('colours are those of three.js', () => {
  for (const hex of ['#000000', '#0a0b0c', '#e2cf92', '#55695f', '#ffffff']) { const a = rgb(hex), c = new THREE.Color(hex); for (const k of ['r', 'g', 'b'] as const) assert.ok(Math.abs(a[k] - c[k]) < 1e-6, hex); }
});
test('a chunk comes out the same each time and without holes in its numbers', () => {
  const make = () => { const m = createMesher({ data, heightAt: () => 0, snow: true, low: false }), c = [...data.chunks.values()].find((e) => data.read(e).buildings.length > 20)!, it = m.chunk(c, true); for (;;) { const s = it.next(); if (s.done) return views(s.value); } };
  const a = make(), d = make(); assert.ok(a.length > 3); assert.deepEqual(a.map((v) => v.length), d.map((v) => v.length)); a.forEach((v, i) => assert.ok(v.every((n: number, k: number) => Number.isFinite(n) && n === d[i][k])));
});
test('towers and rooms hand over whole arrays', () => {
  for (const v of [layTowers({ heightAt: () => 0 }), packRooms()]) { const all = views(v), sent = new Set(parcels(v)); assert.ok(all.length > 3); for (const e of all) { assert.ok(e.length > 0 && e.every(Number.isFinite)); assert.ok(sent.has(e.buffer)); } }
});
