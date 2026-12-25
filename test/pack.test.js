import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { pack } from '../tools/pack.mjs';
import { packed, unpackBin } from '../src/core/unpack.js';
for (const name of ['city.bin', 'terrain.bin', 'far.bin', 'interior.bin']) test(`${name} comes back unchanged from packing and is smaller than with gzip alone`, () => {
  const b = fs.readFileSync(new URL('../public/data/' + name, import.meta.url)), p = pack(name, b), raw = zlib.gunzipSync(p), buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length);
  assert.ok(packed(buf)); assert.ok(Buffer.from(unpackBin(buf)).equals(b)); assert.ok(p.length < zlib.gzipSync(b, { level: 9 }).length);
  assert.ok(!packed(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), 'the plain file is not taken for a packed one');
});
