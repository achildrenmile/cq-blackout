// Where the roads are, for plants: which 4 m squares they cover and how far their edge is. No three.js, so it also runs in Node.
const N = 4500, HALF = N * 2, WIDE = 128; // squares per side, half the side in metres, side of the squares in which stretches wait
type Stretch = { ax: number; az: number; bx: number; bz: number; l: number; half: number; done: boolean };
export function createRoadCells() {
  const bits = new Uint8Array(N * N >> 3), kerbs = new Map<number, number[]>(), waiting = new Map<number, Stretch[]>(), kerbKey = (x: number, z: number) => ((x + HALF) / 8 | 0) * 65536 + ((z + HALF) / 8 | 0), wideKey = (i: number, j: number) => i * 65536 + j, wide = (v: number) => (v + HALF) / WIDE | 0;
  function cover(x: number, z: number) { const i = (x + HALF) / 4 | 0, j = (z + HALF) / 4 | 0; if (i < 0 || j < 0 || i >= N || j >= N) return; const k = i * N + j; bits[k >> 3] |= 1 << (k & 7); }
  function kerb({ ax, az, bx, bz, l, half }: Stretch) { // which stretch of road is near which 8 m square
    const e = half + 1; let old = -1; for (let s = 0; s <= l + 3; s += 3) { const k = Math.min(1, s / l), x = ax + (bx - ax) * k, z = az + (bz - az) * k; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const key = kerbKey(x + i * e, z + j * e); if (key === old) continue; old = key; let list = kerbs.get(key); if (!list) kerbs.set(key, (list = [])); const n = list.length; if (n && list[n - 5] === ax && list[n - 4] === az && list[n - 3] === bx && list[n - 2] === bz) continue; list.push(ax, az, bx, bz, half); } }
  }
  return {
    /** A straight stretch: `side` metres of pavement belong to the covered squares, `half` is the way from the middle to the edge. */
    add(ax: number, az: number, bx: number, bz: number, l: number, width: number, side: number, half: number) {
      const ux = (bx - ax) / l, uz = (bz - az) / l, o = { ax, az, bx, bz, l, half, done: false }, m = half + 10; for (let s = 0; s <= l; s += 2) for (let w = -width / 2 - side; w <= width / 2 + side; w += 2) cover(ax + ux * s - uz * w, az + uz * s + ux * w);
      for (let i = wide(Math.min(ax, bx) - m), i1 = wide(Math.max(ax, bx) + m); i <= i1; i++) for (let j = wide(Math.min(az, bz) - m), j1 = wide(Math.max(az, bz) + m); j <= j1; j++) { const k = wideKey(i, j), list = waiting.get(k); if (list) list.push(o); else waiting.set(k, [o]); } // kerbs are sorted only where somebody asks: grass needs them, and only around the player
    },
    has(x: number, z: number) { const i = (x + HALF) / 4 | 0, j = (z + HALF) / 4 | 0; if (i < 0 || j < 0 || i >= N || j >= N) return false; const k = i * N + j; return (bits[k >> 3] >> (k & 7) & 1) === 1; },
    /** Metres from the edge of the nearest road, 9 at most, negative on the road. */
    gap(x: number, z: number) {
      const w = wideKey(wide(x), wide(z)), fresh = waiting.get(w); if (fresh) { waiting.delete(w); for (const o of fresh) if (!o.done) { o.done = true; kerb(o); } }
      const l = kerbs.get(kerbKey(x, z)); let best = 9; if (l) for (let i = 0; i < l.length; i += 5) { const ex = l[i + 2] - l[i], ez = l[i + 3] - l[i + 1], t = Math.min(1, Math.max(0, ((x - l[i]) * ex + (z - l[i + 1]) * ez) / (ex * ex + ez * ez || 1))), dx = x - l[i] - ex * t, dz = z - l[i + 1] - ez * t; best = Math.min(best, Math.sqrt(dx * dx + dz * dz) - l[i + 4]); } return best;
    },
  };
}
