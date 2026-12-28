import { BASE_Y } from '../core/geo.ts';
import { ballOf, smoothUp } from './lists.ts';
/** The mountains around the basin from far.bin as a mesh. Pure, for the worker of crew.ts. */
export function layFar(buf: ArrayBuffer) {
  const v = new DataView(buf), nx = v.getUint16(4, true), nz = v.getUint16(6, true), x0 = v.getInt32(8, true), z0 = v.getInt32(12, true), s = v.getUint16(16, true), K = v.getUint16(18, true), raw = new Uint16Array(buf.slice(20));
  const n = nx * nz, position = new Float32Array(n * 3), normal = new Float32Array(n * 3), idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let q = 0;
  for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) {
    const x = x0 + k * s, z = z0 + j * s, d = Math.hypot(x, z); // sink the area the detailed terrain covers
    position[i * 3] = x; position[i * 3 + 1] = raw[i] / K - BASE_Y - (d < 5200 ? 160 : 0) - (d * d) / 1.7e7; position[i * 3 + 2] = z;
    if (k < nx - 1 && j < nz - 1) { const b = i + nx; idx[q++] = i; idx[q++] = b; idx[q++] = i + 1; idx[q++] = i + 1; idx[q++] = b; idx[q++] = b + 1; }
  }
  smoothUp(position, normal, idx, 0, q, 0, n); return { position, normal, index: n < 65535 ? new Uint16Array(idx) : idx, ball: ballOf(position) };
}
