import type { Season } from '../core/events.ts';
import { ballOf, type Ball } from './lists.ts';
import type { parseTerrain } from './terrain-data.ts';
// The ground as numbers: land cover, colours and tiles. Pure, for the worker of crew.ts.
// Land cover class: open, garden, field, forest floor, ice, paved, park -> tint and how much people walk there (alpha)
/** The land cover: N x M points from x0, z0 on, size metres apart. */
export type Cover = { cover: Uint8Array; N: number; M: number; x0: number; z0: number; size: number };
/** w x d squares of the ground. */
export type Tile = { w: number; d: number; position: Float32Array<ArrayBuffer>; normal: Float32Array<ArrayBuffer>; uv: Float32Array<ArrayBuffer>; ball: Ball };
export type Ground = Cover & { tint: Uint8Array<ArrayBuffer>; wood: Uint8Array<ArrayBuffer>; tiles: Tile[] };
const COVER = [[236, 238, 242, 90], [240, 243, 248, 45], [252, 253, 255, 6], [178, 172, 164, 26], [120, 138, 158, 0], [206, 208, 212, 205], [240, 243, 248, 60]];

// The same classes without snow: fields are paler, forest floor is brown, the lake is dark open water.
const BARE: Partial<Record<Season, number[][]>> = { spring: [[238, 240, 230, 90], [240, 248, 230, 45], [226, 214, 178, 6], [176, 150, 122, 26], [58, 74, 92, 0], [206, 206, 206, 205], [240, 248, 230, 60]], summer: [[238, 236, 220, 90], [240, 246, 226, 45], [255, 232, 160, 6], [168, 146, 120, 26], [58, 74, 92, 0], [206, 206, 206, 205], [240, 246, 226, 60]], autumn: [[238, 232, 216, 90], [240, 236, 220, 45], [206, 178, 142, 6], [214, 162, 112, 26], [58, 74, 92, 0], [206, 206, 206, 205], [240, 236, 220, 60]] };

/** What grows or lies at x, z. */
export const coverOf = ({ cover, N, M, x0, z0, size }: Cover) => (x: number, z: number) => cover[Math.min(N - 1, Math.max(0, ((x - x0) / size) | 0)) + N * Math.min(M - 1, Math.max(0, ((z - z0) / size) | 0))];
/** t: from parseTerrain(); px: the picture of the land cover, N x M points, the class in red. -> { cover, tint, wood, N, M, x0, z0, size, tiles: [{ w, d, position, normal, uv, ball }] } */
export function layGround(t: ReturnType<typeof parseTerrain>, px: Uint32Array, N: number, M: number, { season, low }: { season: Season; low: boolean }): Ground {
  const TILE = low ? 40 : 20 /* grid cells per tile: larger ones cost triangles, but save draw calls on phones */, { nx, nz, x0, z0, cell, h } = t, cover = new Uint8Array(N * M), wood = new Uint8Array(N * M), size = (t.bounds.maxX - x0) / N;
  const tint = new Uint8Array(N * M * 4), tint32 = new Uint32Array(tint.buffer), classes = BARE[season] ?? COVER, word = new Uint32Array(new Uint8Array(Array.from({ length: 256 }, (_, c) => classes[c] ?? classes[0]).flat()).buffer); // four bytes at once
  for (let i = 0; i < cover.length; i++) tint32[i] = word[cover[i] = px[i] & 255];
  const from = (v: number, o: number) => Math.max(0, Math.floor((v - o) / size - 1)); // squares and courts of the old town are paved, not grown over
  for (let j = from(-400, z0), je = Math.min(M, from(400, z0) + 3); j < je; j++) for (let k = from(-400, x0), ke = Math.min(N, from(400, x0) + 3); k < ke; k++) {
    const i = j * N + k, X = x0 + (k + .5) * size, Z = z0 + (j + .5) * size, d = X * X + Z * Z; if (d < 400 * 400 && (cover[i] < 2 || d < 30 * 30)) { cover[i] = 5; tint32[i] = word[5]; } }
  for (let i = 0; i < wood.length; i++) wood[i] = cover[i] === 3 ? 255 : 0;
  const tiles: Tile[] = [];
  for (let tj = 0; tj < nz - 1; tj += TILE) for (let ti = 0; ti < nx - 1; ti += TILE) {
    const w = Math.min(TILE, nx - 1 - ti), d = Math.min(TILE, nz - 1 - tj), n = (w + 1) * (d + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let j = 0, o = 0; j <= d; j++) for (let i = 0; i <= w; i++, o++) {
      const gi = ti + i, gj = tj + j, k = gi + gj * nx;
      pos[o * 3] = x0 + gi * cell; pos[o * 3 + 1] = h[k]; pos[o * 3 + 2] = z0 + gj * cell; uv[o * 2] = gi / (nx - 1); uv[o * 2 + 1] = gj / (nz - 1);
      const a = (h[gi ? k - 1 : k] - h[gi < nx - 1 ? k + 1 : k]) / (2 * cell), c = (h[gj ? k - nx : k] - h[gj < nz - 1 ? k + nx : k]) / (2 * cell), l = Math.sqrt(a * a + 1 + c * c); // smooth normals across tiles
      nor[o * 3] = a / l; nor[o * 3 + 1] = 1 / l; nor[o * 3 + 2] = c / l;
    }
    tiles.push({ w, d, position: pos, normal: nor, uv, ball: ballOf(pos) });
  }
  return { cover, tint, wood, N, M, x0, z0, size, tiles };
}
