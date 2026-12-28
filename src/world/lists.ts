// Lists of numbers that grow in typed memory and are used again for the next mesh: no garbage while the town is built around the player. Pure.
/** Any list of numbers, typed or not. */
export type Numbers = { readonly length: number; [i: number]: number };
/** A sphere around a mesh: middle and radius. */
export type Ball = [number, number, number, number];
export class Floats {
  declare a: Float32Array<ArrayBuffer>; declare n: number;
  constructor(n = 4096) { this.a = new Float32Array(n); this.n = 0; }
  /** Makes room for k more and returns the array to write into, from this.n on. */
  room(k: number) { if (this.n + k > this.a.length) { const b = new Float32Array(Math.max(this.a.length * 2, this.n + k)); b.set(this.a.subarray(0, this.n)); this.a = b; } return this.a; }
  /** A copy of what was written; the list starts again. */
  take() { const r = this.a.slice(0, this.n); this.n = 0; return r; }
}
export class Indices {
  declare a: Uint32Array<ArrayBuffer>; declare n: number;
  constructor(n = 4096) { this.a = new Uint32Array(n); this.n = 0; }
  tri(a: number, b: number, c: number) { if (this.n + 3 > this.a.length) { const b2 = new Uint32Array(this.a.length * 2); b2.set(this.a); this.a = b2; } const o = this.a, n = this.n; o[n] = a; o[n + 1] = b; o[n + 2] = c; this.n = n + 3; }
  /** vertices: how many there are, small meshes take half the memory. */
  take(vertices: number) { const u = this.a.subarray(0, this.n), r = vertices < 65535 ? new Uint16Array(u) : u.slice(); this.n = 0; return r; }
}
/** Smooth normals, facing up, for the triangles I[i0..i1] over the points P; N must hold zeros for the vertices v0..v1. */
export function smoothUp(P: Numbers, N: Numbers, I: Numbers, i0: number, i1: number, v0: number, v1: number) {
  for (let i = i0; i < i1; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, bx = P[b], by = P[b + 1], bz = P[b + 2], ux = P[c] - bx, uy = P[c + 1] - by, uz = P[c + 2] - bz, vx = P[a] - bx, vy = P[a + 1] - by, vz = P[a + 2] - bz;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z;
  }
  for (let i = v0 * 3; i < v1 * 3; i += 3) { const x = N[i], y = N[i + 1], z = N[i + 2], k = (1 / (Math.sqrt(x * x + y * y + z * z) || 1)) * (y < 0 ? -1 : 1); N[i] = x * k; N[i + 1] = y * k; N[i + 2] = z * k; }
}
/** The same sphere three.js would work out when it first draws the mesh, but at a time of our choice. sphere: { center, radius } */
export function around<S extends { center: { set(x: number, y: number, z: number): unknown }; radius: number }>(P: Numbers, sphere: S) {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, far = 0;
  for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const cx = (x0 + x1) * .5, cy = (y0 + y1) * .5, cz = (z0 + z1) * .5; for (let i = 0; i < P.length; i += 3) { const x = P[i] - cx, y = P[i + 1] - cy, z = P[i + 2] - cz, d = x * x + y * y + z * z; if (d > far) far = d; }
  sphere.center.set(cx, cy, cz); sphere.radius = Math.sqrt(far); return sphere;
}
/** The same as four numbers, middle and radius: this way it comes out of a worker. */
export function ballOf(P: Numbers) { const b: Ball = [0, 0, 0, 0]; b[3] = around(P, { center: { set(x: number, y: number, z: number) { b[0] = x; b[1] = y; b[2] = z; } }, radius: 0 }).radius; return b; }
