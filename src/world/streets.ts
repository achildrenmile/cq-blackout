// Where streets meet: an index of all street pieces, used to open kerbs at junctions and to keep hedges off the road. Pure, runs in Node.
import type { ChunkInfo, CityData, Pt, Road } from './city-data.ts';
const CELL = 32, REACH = 13, NONE: never[] = [];
export const PAVE = 2.0; // width of a pavement with its kerb
/** Lit streets of normal width in the built-up area have pavements. */
export const paved = (r: Road) => r.cls === 0 && r.lit && r.width >= 5;
/** One straight piece: from ax, az along ux, uz for l metres; h: half its width. */
type Piece = { r: Road; cls: number; ax: number; az: number; ux: number; uz: number; l: number; h: number; first: boolean; last: boolean };
export type Streets = ReturnType<typeof createStreets>;
export function createStreets(data: Pick<CityData, 'at' | 'read'>) {
  const cells = new Map<number, Piece[]>(), done = new Set<ChunkInfo>(), joined = new Set<ChunkInfo>(), ends = new Map<number, { r: Road; d: Pt }[]>(), key = (i: number, j: number) => (i + 4096) * 8192 + j + 4096, endKey = (p: Pt) => (Math.round(p[0]) + 32768) * 65536 + Math.round(p[1]) + 32768;
  let last: Piece[] = NONE, lastKey = -1;
  function join(chunk: ChunkInfo | undefined) { // ends of streets only
    if (!chunk || joined.has(chunk)) return; joined.add(chunk);
    for (const r of data.read(chunk).roads) { const n = r.pts.length; if (r.cls === 0 && n > 1) for (const [p, q] of [[r.pts[0], r.pts[1]], [r.pts[n - 1], r.pts[n - 2]]]) { const k = endKey(p), l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; let e = ends.get(k); if (!e) ends.set(k, (e = [])); e.push({ r, d: [(p[0] - q[0]) / l, (p[1] - q[1]) / l] }); } }
  }
  function add(chunk: ChunkInfo | undefined) {
    if (!chunk || done.has(chunk)) return; done.add(chunk); lastKey = -1;
    for (const r of data.read(chunk).roads) {
      const n = r.pts.length; for (let i = 1; i < n; i++) {
        const a = r.pts[i - 1], b = r.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) continue; const s = { r, cls: r.cls, ax: a[0], az: a[1], ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l, l, h: r.width / 2, first: i === 1, last: i === n - 1 }, m = REACH + s.h;
        const k0 = Math.floor((Math.min(a[0], b[0]) - m) / CELL), k1 = Math.floor((Math.max(a[0], b[0]) + m) / CELL); for (let j = Math.floor((Math.min(a[1], b[1]) - m) / CELL), e = Math.floor((Math.max(a[1], b[1]) + m) / CELL); j <= e; j++) for (let k = k0; k <= k1; k++) { const q = key(k, j), c = cells.get(q); if (c) c.push(s); else cells.set(q, [s]); }
      }
    }
  }
  return {
    /** Learns the streets of a chunk and its neighbours. far: only how they join, nobody asks for kerbs there yet. */
    around(c: { cx: number; cz: number }, far = false) { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const o = data.at(c.cx + i, c.cz + j); join(o); if (!far) add(o); } },
    /** The piece that goes on where this one ends, if any. d: direction out of the end. */
    next(r: Road, p: Pt, d: number[]): Road | null { let best: Road | null = null, k = 0.75; for (const e of ends.get(endKey(p)) ?? []) if (e.r !== r) { const c = -(e.d[0] * d[0] + e.d[1] * d[1]); if (c > k) { k = c; best = e.r; } } return best; },
    /** Metres from (x, z) to the edge of the nearest other carriageway, negative on it. cls: up to this class (0 streets only). */
    edge(x: number, z: number, skip: Road[] = NONE, cls = 0) {
      const q = key(Math.floor(x / CELL), Math.floor(z / CELL)); if (q !== lastKey) { lastKey = q; last = cells.get(q) ?? NONE; } // the next question is mostly about the same square
      let best = REACH; for (let i = 0; i < last.length; i++) {
        const s = last[i]; if (s.cls > cls) continue; const dx = x - s.ax, dz = z - s.az, side = Math.abs(dz * s.ux - dx * s.uz); if (side - s.h >= best) continue;
        const t = dx * s.ux + dz * s.uz, over = Math.max(-t, t - s.l); if (over - s.h >= best || skip.includes(s.r)) continue;
        const d = over <= 0 ? side - s.h : (t < 0 ? s.first : s.last) ? Math.hypot(over, Math.max(0, side - s.h)) : Math.hypot(over, side) - s.h; if (d < best) best = d;
      }
      return best;
    },
  };
}
