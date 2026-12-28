// Makes the .bin files of a build smaller: pack(name, bytes) -> bytes. Used by vite.config.ts; public/data stays as it is.
// Coordinates look like noise to gzip, steps between neighbours do not: city.bin 1.44 MB -> 0.73 MB (gzip alone 1.11 MB).
import zlib from 'node:zlib';
import { unpackBin } from '../src/core/unpack.ts';
const KIND: Record<string, number | undefined> = { 'city.bin': 1, 'terrain.bin': 2, 'far.bin': 2, 'interior.bin': 3 };
const fold = (v: number) => { v = (v << 16) >> 16; return ((v << 1) ^ (v >> 15)) & 0xffff; };
const words = (list: number[]) => { const n = list.length, b = Buffer.alloc(n * 2); list.forEach((v, i) => { const k = fold(v); b[i] = k & 255; b[n + i] = k >> 8; }); return b; };

function streams(kind: number, b: Buffer) {
  if (kind === 1) {
    const n = b.readUInt16LE(4), body = 16 + n * 10, cn: number[] = [], cls: number[] = [], c2: number[] = [], c3: number[] = [], base: number[] = [], height: number[] = [], hx: number[] = [], hz: number[] = [], rx: number[] = [], rz: number[] = []; let p = body;
    for (let i = 0; i < n; i++) {
      let x = 0, z = 0, g = 0; const nb = b.readUInt16LE(18 + i * 10), nr = b.readUInt16LE(20 + i * 10); if (body + b.readUInt32LE(22 + i * 10) !== p) throw new Error('chunks are not in a row');
      for (let j = 0; j < nb + nr; j++) {
        const c = b[p], house = j < nb; cn.push(c); cls.push(b[p + 1]); c2.push(b[p + 2]); c3.push(b[p + 3]); p += 4;
        if (house) { const y = b.readInt16LE(p); base.push(y - g); g = y; height.push(b.readUInt16LE(p + 2)); p += 4; }
        for (let k = 0; k < c; k++, p += 4) { const u = b.readInt16LE(p), w = b.readInt16LE(p + 2); (house ? hx : rx).push(u - x); (house ? hz : rz).push(w - z); x = u; z = w; }
      }
    }
    return [b.subarray(0, body), ...[cn, cls, c2, c3].map((a) => Buffer.from(a)), ...[base, height, hx, hz, rx, rz].map(words)];
  }
  if (kind === 2) {
    const nx = b.readUInt16LE(4), nz = b.readUInt16LE(6), at = (k: number, j: number) => (k < 0 || j < 0 ? 0 : b.readUInt16LE(20 + (k + j * nx) * 2)), d = [];
    for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) d.push(at(k, j) - at(k - 1, j) - at(k, j - 1) + at(k - 1, j - 1));
    return [b.subarray(0, 20), words(d)];
  }
  const n = b.length / 3, s = Buffer.alloc(b.length); for (let i = 0; i < n; i++) { const d = [0, 1, 2].map((c) => b[i * 3 + c] - (i ? b[i * 3 - 3 + c] : 0)); s[i] = d[1]; s[n + i] = d[0] - d[1]; s[2 * n + i] = d[2] - d[1]; }
  return [Buffer.alloc(0), s];
}

export function pack(name: string, b: Buffer) {
  const kind = KIND[name]; if (!kind) return b;
  const u32 = (v: number) => { const o = Buffer.alloc(4); o.writeUInt32LE(v); return o; }, raw = Buffer.concat([Buffer.from('CQPK'), Buffer.from([kind, 0, 0, 0]), u32(b.length), ...streams(kind, b).flatMap((s) => [u32(s.length), s])]);
  if (!b.equals(Buffer.from(unpackBin(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))))) throw new Error(`${name} does not survive packing`);
  return zlib.gzipSync(raw, { level: 9 });
}
