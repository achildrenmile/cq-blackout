import type { Point } from '../core/events.ts';
import type { Stock } from './stock.ts';
// Pure parser and spatial queries for public/data/city.bin. No three.js, so it also runs in Node.
/** A corner of a footprint or a street: x, z. */
export type Pt = [number, number];
export type Box = [number, number, number, number];
/** cls: 0 shed, 1 house, 2 hall, 3 town house, 4 church; roof: 0 flat, 1 gable, 2 hipped. base: ground, metres; open: a wall that stays open (interior.ts); far: its chunk, if it reaches far out of it. */
export type Building = { cls: number; roof: number; seed: number; base: number; height: number; pts: Pt[]; box: Box; id: number; seen: number; far: ChunkInfo | null; open?: number; look?: Stock; numbered?: boolean };
/** cls: 0 street, 1 footway, 2 path. */
export type Road = { cls: number; width: number; lit: boolean; pts: Pt[] };
/** Houses and streets of a square of the town; both are read when first asked for. */
export type ChunkData = { readonly buildings: Building[]; readonly roads: Road[]; b?: Building[] | null };
export type ChunkInfo = { cx: number; cz: number; ox: number; oz: number; nb: number; nr: number; at: number; data: ChunkData | null };
export type CityData = ReturnType<typeof parseCity>;

const SQUARE = 25, REACH = 60; // a footprint can reach over the edge of its chunk: so far out it is looked for
export function parseCity(buffer: ArrayBuffer) {
  const v = new DataView(buffer);
  const count = v.getUint16(4, true), size = v.getUint16(6, true), x0 = v.getInt32(8, true), z0 = v.getInt32(12, true);
  const body = 16 + count * 10, chunks = new Map<number, ChunkInfo>();
  for (let i = 0; i < count; i++) {
    const p = 16 + i * 10, cx = v.getUint8(p), cz = v.getUint8(p + 1);
    chunks.set(cx + cz * 256, { cx, cz, ox: x0 + cx * size, oz: z0 + cz * size, nb: v.getUint16(p + 2, true), nr: v.getUint16(p + 4, true), at: body + v.getUint32(p + 6, true), data: null });
  }
  // Houses and streets of a chunk are read apart, each when first asked for: the map wants the streets of the whole town, but no houses.
  class Chunk implements ChunkData {
    declare c: ChunkInfo; declare b: Building[] | null; declare r: Road[] | null;
    constructor(c: ChunkInfo) { this.c = c; this.b = this.r = null; }
    get buildings() {
      if (this.b) return this.b; const chunk = this.c, buildings: Building[] = [], order = (chunk.cz * 256 + chunk.cx) * 4096; let p = chunk.at;
      for (let i = 0; i < chunk.nb; i++) {
        const n = v.getUint8(p), pts: Pt[] = new Array(n), b: Building = { cls: v.getUint8(p + 1), roof: v.getUint8(p + 2), seed: v.getUint8(p + 3) / 255, base: v.getInt16(p + 4, true) / 20, height: v.getUint16(p + 6, true) / 10, pts, box: null!, id: order + i, seen: 0, far: null };
        p += 8; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let k = n - 1; k >= 0; k--, p += 4) {
          const x = chunk.ox + v.getInt16(p, true) / 10, z = chunk.oz + v.getInt16(p + 2, true) / 10;
          pts[k] = [x, z]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z;
        }
        b.box = [x0, z0, x1, z1]; if (Math.max(chunk.ox - x0, x1 - chunk.ox - size, chunk.oz - z0, z1 - chunk.oz - size) > REACH) b.far = chunk; buildings.push(b);
      }
      return (this.b = buildings);
    }
    get roads() {
      if (this.r) return this.r; const chunk = this.c, roads: Road[] = []; let p = chunk.at; for (let i = 0; i < chunk.nb; i++) p += 8 + v.getUint8(p) * 4;
      for (let i = 0; i < chunk.nr; i++) {
        const n = v.getUint8(p), r: Road = { cls: v.getUint8(p + 1), width: v.getUint8(p + 2) / 10, lit: !!v.getUint8(p + 3), pts: [] }; p += 4;
        for (let k = 0; k < n; k++, p += 4) r.pts.push([chunk.ox + v.getInt16(p, true) / 10, chunk.oz + v.getInt16(p + 2, true) / 10]);
        roads.push(r);
      }
      return (this.r = roads);
    }
  }
  const read = (chunk: ChunkInfo) => (chunk.data ??= new Chunk(chunk));
  const at = (cx: number, cz: number) => chunks.get(cx + cz * 256);
  // Squares of 25 m, each with the houses that touch it in the order of the file. Filled when first asked for.
  let W = 0, H = 0; for (const c of chunks.values()) { W = Math.max(W, c.cx + 1); H = Math.max(H, c.cz + 1); }
  const PAD = 6, per = size / SQUARE, nx = W * per + 2 * PAD, nz = H * per + 2 * PAD, squares: (Building[] | null)[] = new Array(nx * nz).fill(null), none: Building[] = []; let stamp = 0;
  const col = (x: number) => Math.floor((x - x0) / SQUARE) + PAD, row = (z: number) => Math.floor((z - z0) / SQUARE) + PAD;
  function square(i: number, j: number) {
    if (i < 0 || j < 0 || i >= nx || j >= nz) return none; const k = i + j * nx; if (squares[k]) return squares[k];
    const a = x0 + (i - PAD) * SQUARE, b = z0 + (j - PAD) * SQUARE, list: Building[] = [];
    for (let cz = Math.floor((b - REACH - z0) / size); cz <= Math.floor((b + SQUARE + REACH - z0) / size); cz++)
      for (let cx = Math.floor((a - REACH - x0) / size); cx <= Math.floor((a + SQUARE + REACH - x0) / size); cx++) {
        const c = cx >= 0 && cz >= 0 && at(cx, cz); if (!c || !c.nb) continue;
        for (const h of read(c).buildings) if (h.box[2] >= a && h.box[0] <= a + SQUARE && h.box[3] >= b && h.box[1] <= b + SQUARE) list.push(h);
      }
    return (squares[k] = list.length ? list : none);
  }
  // A few halls reach farther out of their chunk than anybody looks
  const inReach = (c: ChunkInfo, x: number, z: number, m: number) => c.cx >= Math.floor((x - m - x0) / size) && c.cx <= Math.floor((x + m - x0) / size) && c.cz >= Math.floor((z - m - z0) / size) && c.cz <= Math.floor((z + m - z0) / size);
  /** Houses whose box is less than r away, in the order of the file. */
  function near(x: number, z: number, r: number) {
    const out: Building[] = [], i0 = col(x - r), i1 = col(x + r), j0 = row(z - r), j1 = row(z + r), now = ++stamp;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const l = square(i, j); for (let k = 0; k < l.length; k++) { const b = l[k], q = b.box; if (b.seen === now) continue; b.seen = now; if (x > q[0] - r && x < q[2] + r && z > q[1] - r && z < q[3] + r && (!b.far || inReach(b.far, x, z, r + REACH))) out.push(b); }
    }
    return i0 === i1 && j0 === j1 ? out : out.sort((a, b) => a.id - b.id);
  }
  function buildingAt(x: number, z: number) {
    const l = square(col(x), row(z)); for (let k = 0; k < l.length; k++) { const b = l[k], q = b.box; if (x > q[0] && x < q[2] && z > q[1] && z < q[3] && (!b.far || inReach(b.far, x, z, REACH)) && inside(b.pts, x, z)) return b; }
    return null;
  }
  return { size, x0, z0, chunks, at, read, near, buildingAt, heightAt: (x: number, z: number) => buildingAt(x, z)?.height ?? 0 };
}
export function inside(p: Pt[], x: number, z: number) {
  let r = false;
  for (let i = 0, n = p.length, b = p[n - 1]; i < n; i++) { const a = p[i]; if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) r = !r; b = a; }
  return r;
}
// Push a circle out of every footprint it touches. Two passes settle corners.
export function collideCity(city: CityData, pos: Point, radius: number) {
  let { x, z } = pos;
  for (let pass = 0; pass < 2; pass++)
    for (const b of city.near(x, z, radius)) {
      let best = 1e9, bx = 0, bz = 0; const p = b.pts;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const ex = p[i][0] - p[j][0], ez = p[i][1] - p[j][1], t = Math.min(1, Math.max(0, ((x - p[j][0]) * ex + (z - p[j][1]) * ez) / (ex * ex + ez * ez || 1)));
        const qx = p[j][0] + ex * t, qz = p[j][1] + ez * t, d = Math.hypot(x - qx, z - qz);
        if (d < best) { best = d; bx = qx; bz = qz; }
      }
      const isIn = inside(p, x, z); if (!isIn && best >= radius) continue;
      const s = (isIn ? -1 : 1) / (best || 1e-6), push = isIn ? radius : radius;
      x = bx + (x - bx) * s * push; z = bz + (z - bz) * s * push;
    }
  return { x, z };
}
