// Walking route to a target: a cost field over a grid, cheap on roads and dear in the forest. Pure, runs in Node.
const CELL = 3, MARGIN = 170, WALL = 0.9, BUSY = 9; // BUSY: people and things stand there, possible but better around it

type Point = { x: number; z: number };
type Pt = [number, number];
type Box = [number, number, number, number];
type Road = { pts: Pt[]; width: number };
export type GuideEnv = {
  near: (x: number, z: number, r: number) => { pts: Pt[]; box: Box }[]; inside: (pts: Pt[], x: number, z: number) => boolean; roadsIn: (box: Box) => Road[];
  heightAt: (x: number, z: number) => number; coverAt?: (x: number, z: number) => number; bump?: (x: number, z: number) => boolean;
};
/** env = { near(x,z,r) -> footprints {pts, box}, inside(pts,x,z), roadsIn(box) -> [{pts,width}], heightAt, coverAt?, bump?(x,z) -> true where something small is in the way } */
export function createGuide(env: GuideEnv, from: Point, to: Point) {
  const x0 = Math.min(from.x, to.x) - MARGIN, z0 = Math.min(from.z, to.z) - MARGIN;
  const nx = Math.ceil((Math.abs(from.x - to.x) + 2 * MARGIN) / CELL), nz = Math.ceil((Math.abs(from.z - to.z) + 2 * MARGIN) / CELL), n = nx * nz;
  const ix = (x: number) => Math.floor((x - x0) / CELL), iz = (z: number) => Math.floor((z - z0) / CELL), X = (k: number) => x0 + ((k % nx) + 0.5) * CELL, Z = (k: number) => z0 + (Math.floor(k / nx) + 0.5) * CELL;
  const cost = new Float32Array(n), h = new Float32Array(n), dist = new Float64Array(n).fill(Infinity), len = new Float32Array(n), via = new Int32Array(n).fill(-1);
  for (let k = 0; k < n; k++) { h[k] = env.heightAt(X(k), Z(k)); cost[k] = env.coverAt?.(X(k), Z(k)) === 3 ? 1.7 : 1.15; }
  const paint = (a: Pt, b: Pt, r: number) => { if (Math.max(a[0], b[0]) < x0 || Math.max(a[1], b[1]) < z0 || Math.min(a[0], b[0]) > x0 + nx * CELL || Math.min(a[1], b[1]) > z0 + nz * CELL) return; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(l / 2) || 1; for (let s = 0; s <= m; s++) { const x = a[0] + ((b[0] - a[0]) * s) / m, z = a[1] + ((b[1] - a[1]) * s) / m; for (let dz = -r; dz <= r; dz += 2) for (let dx = -r; dx <= r; dx += 2) { const i = ix(x + dx), j = iz(z + dz); if (i >= 0 && j >= 0 && i < nx && j < nz) cost[i + j * nx] = 0.8; } } };
  for (const r of env.roadsIn([x0, z0, x0 + nx * CELL, z0 + nz * CELL])) for (let i = 1; i < r.pts.length; i++) paint(r.pts[i - 1], r.pts[i], Math.max(0, r.width / 2 - 1));
  for (const b of env.near((x0 + (nx * CELL) / 2), z0 + (nz * CELL) / 2, (Math.max(nx, nz) * CELL) / 2)) {
    for (let j = Math.max(0, iz(b.box[1] - WALL)); j <= Math.min(nz - 1, iz(b.box[3] + WALL)); j++) for (let i = Math.max(0, ix(b.box[0] - WALL)); i <= Math.min(nx - 1, ix(b.box[2] + WALL)); i++) {
      const k = i + j * nx; if (cost[k] === Infinity) continue;
      if (touches(b.pts, X(k), Z(k), CELL * 0.5 + WALL - 0.4) || env.inside(b.pts, X(k), Z(k))) cost[k] = Infinity;
    }
  }
  if (env.bump) for (let k = 0; k < n; k++) if (cost[k] !== Infinity && [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].some(([a, b]) => env.bump!(X(k) + a, Z(k) + b))) cost[k] = BUSY;
  const cellOf = (p: Point) => { // nearest free cell
    const i = ix(p.x), j = iz(p.z); if (i < 0 || j < 0 || i >= nx || j >= nz) return -1; let best = -1, bd = 1e9;
    for (let r = 0; r < 8 && best < 0; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= nx || v >= nz) continue; const k = u + v * nx; if (cost[k] === Infinity) continue; const d = Math.hypot(X(k) - p.x, Z(k) - p.z); if (d < bd) { bd = d; best = k; } }
    return best;
  };
  const goal = cellOf(to), heap: [number, number][] = [];
  const push = (d: number, k: number) => { let i = heap.push([d, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= d) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } };
  const pop = () => { const top = heap[0], e = heap.pop()!; if (heap.length) { heap[0] = e; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return top; };
  if (goal >= 0) { dist[goal] = 0; push(0, goal); }
  while (heap.length) {
    const [d, k] = pop(); if (d > dist[k]) continue; const i = k % nx, j = (k - i) / nx;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      if (!a && !b) continue; const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= nx || v >= nz) continue; const m = u + v * nx; if (cost[m] === Infinity) continue;
      if (a && b && (cost[i + v * nx] === Infinity || cost[u + j * nx] === Infinity)) continue; // no cutting corners of houses
      const l = Math.hypot(a, b) * CELL, slope = Math.abs(h[m] - h[k]) / l, e = d + l * ((cost[m] + cost[k]) / 2) * (1 + 2.5 * slope * slope + slope);
      if (e < dist[m]) { dist[m] = e; len[m] = len[k] + l; via[m] = k; push(e, m); }
    }
  }
  const clear = (p: Point, q: Point) => { const l = Math.hypot(q.x - p.x, q.z - p.z), m = Math.ceil(l / 1.5); for (let s = 1; s < m; s++) { const i = ix(p.x + ((q.x - p.x) * s) / m), j = iz(p.z + ((q.z - p.z) * s) / m); if (i < 0 || j < 0 || i >= nx || j >= nz || cost[i + j * nx] >= BUSY) return false; } return true; };
  return {
    /** Where to walk now: { x, z, length } or null outside the grid. */
    next(p: Point, ahead = 30) {
      let k = cellOf(p); if (k < 0 || dist[k] === Infinity) return null; const length = len[k] + Math.hypot(X(k) - p.x, Z(k) - p.z);
      if (length < 12) return { x: to.x, z: to.z, length: Math.hypot(to.x - p.x, to.z - p.z) };
      const first = via[k] >= 0 ? via[k] : k; let best = { x: X(first), z: Z(first) }; const start = len[k]; for (let m = via[k]; m >= 0 && start - len[m] <= ahead; m = via[m]) { const q = { x: X(m), z: Z(m) }; if (Math.hypot(q.x - p.x, q.z - p.z) < 4 || clear(p, q)) best = q; else break; }
      return { ...best, length };
    },
    /** The whole way as points, for the map. */
    path(p: Point, step = 4) { const out = [{ x: p.x, z: p.z }]; let i = 0; for (let k = cellOf(p); k >= 0; k = via[k]) if (i++ % step === 0) out.push({ x: X(k), z: Z(k) }); out.push({ x: to.x, z: to.z }); return out; },
    /** Point on the way with about `left` metres to go. */
    before(p: Point, left: number) { let k = cellOf(p); if (k < 0 || dist[k] === Infinity) return null; while (via[k] >= 0 && len[k] > left) k = via[k]; return { x: X(k), z: Z(k) }; },
  };
}
function touches(p: Pt[], x: number, z: number, r: number) {
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const ex = p[i][0] - p[j][0], ez = p[i][1] - p[j][1], t = Math.min(1, Math.max(0, ((x - p[j][0]) * ex + (z - p[j][1]) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(x - p[j][0] - ex * t, z - p[j][1] - ez * t) < r) return true; }
  return false;
}
/** Adapter for the parsed city data. */
export function cityEnv<C extends { ox: number; oz: number }, R extends Road>(data: { size: number; near: GuideEnv['near']; chunks: Map<unknown, C>; read: (k: C) => { roads: R[] } }, inside: GuideEnv['inside'], terrain: Pick<GuideEnv, 'heightAt' | 'coverAt'>): GuideEnv & { roadsIn: (box: Box) => R[] } {
  return {
    near: data.near, inside, heightAt: terrain.heightAt, coverAt: terrain.coverAt,
    roadsIn: ([a, b, c, d]: Box) => { const out: R[] = []; for (const k of data.chunks.values()) if (k.ox < c && k.ox + data.size > a && k.oz < d && k.oz + data.size > b) out.push(...data.read(k).roads); return out; },
  };
}

/** Way out of the rooms: distance field from the goal on a 0.3 m grid. `free(x, z)` says where a person can stand. */
export function createRoomGuide(free: (x: number, z: number) => boolean, [x0, z0, x1, z1]: Box, goal: Point) {
  const C = 0.3, w = Math.ceil((x1 - x0) / C) + 1, h = Math.ceil((z1 - z0) / C) + 1, D = new Int32Array(w * h).fill(-1), at = (i: number) => ({ x: x0 + (i % w) * C, z: z0 + Math.floor(i / w) * C });
  const cell = (p: Point) => Math.max(0, Math.min(w - 1, Math.round((p.x - x0) / C))) + w * Math.max(0, Math.min(h - 1, Math.round((p.z - z0) / C))), first = cell(goal), queue = [first]; D[first] = 0;
  const around = (i: number) => [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w].filter((k) => k >= 0 && k < w * h);
  for (let q = 0; q < queue.length; q++) for (const k of around(queue[q])) if (D[k] < 0) { const p = at(k); if (free(p.x, p.z)) { D[k] = D[queue[q]] + 1; queue.push(k); } }
  const clear = (a: Point, b: Point) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.15); for (let i = 1; i < n; i++) if (!free(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false; return true; };
  return {
    next(pos: Point) { // the farthest point of the way in a straight line
      let i = cell(pos); if (D[i] < 0) { let best = -1; for (let k = 0; k < D.length; k++) if (D[k] >= 0) { const p = at(k), d = Math.hypot(p.x - pos.x, p.z - pos.z); if (best < 0 || d < best) { best = d; i = k; } } if (best < 0 || best > 1.5) return null; }
      let to = at(i); while (D[i] > 0) { i = around(i).find((k) => D[k] === D[i] - 1)!; const p = at(i); if (!clear(pos, p) && Math.hypot(to.x - pos.x, to.z - pos.z) > 0.6) break; to = p; } return to;
    },
  };
}
