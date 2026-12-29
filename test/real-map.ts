// The town as the game has it, for tests: ground, houses and land cover, read from public/data.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { parseCity } from '../src/world/city-data.ts';
import { parseTerrain } from '../src/world/terrain-data.ts';
import { coverOf } from '../src/world/terrain-mesh.ts';
const file = (f: string) => fs.readFileSync(new URL('../public/data/' + f, import.meta.url)), load = (f: string) => { const b = file(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
/** A PNG with 8 bits of grey, not interlaced: that is what landcover.png is. */
export function grey(p: Buffer) {
  let N = 0, M = 0; const parts: Buffer[] = [];
  for (let o = 8; o < p.length;) { const l = p.readUInt32BE(o), kind = p.toString('latin1', o + 4, o + 8), d = p.subarray(o + 8, o + 8 + l); if (kind === 'IHDR') { N = d.readUInt32BE(0); M = d.readUInt32BE(4); if (d[8] !== 8 || d[9] !== 0 || d[12] !== 0) throw new Error('not a plain grey picture'); } if (kind === 'IDAT') parts.push(d); o += 12 + l; }
  const raw = zlib.inflateSync(Buffer.concat(parts)), px = new Uint8Array(N * M);
  for (let y = 0; y < M; y++) for (let x = 0, f = raw[y * (N + 1)]; x < N; x++) {
    const i = y * N + x, a = x ? px[i - 1] : 0, b = y ? px[i - N] : 0, c = x && y ? px[i - N - 1] : 0, q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c);
    px[i] = raw[y * (N + 1) + 1 + x] + (f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? b : c) : 0);
  }
  return { px, N, M };
}
export const city = parseCity(load('city.bin')), terrain = parseTerrain(load('terrain.bin'));
const { px, N, M } = grey(file('landcover.png'));
export const coverAt = coverOf({ cover: px, N, M, x0: terrain.x0, z0: terrain.z0, size: (terrain.bounds.maxX - terrain.x0) / N });
