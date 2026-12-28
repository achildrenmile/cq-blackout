import { BASE_Y } from '../core/geo.ts';
export function parseTerrain(buffer: ArrayBuffer) {
  const v = new DataView(buffer), nx = v.getUint16(4, true), nz = v.getUint16(6, true), x0 = v.getInt32(8, true), z0 = v.getInt32(12, true), cell = v.getUint16(16, true), scale = v.getUint16(18, true);
  const raw = new Uint16Array(buffer.slice(20)), h = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) h[i] = raw[i] / scale - 100;
  // Same triangle split as the mesh, so feet and wheels sit exactly on the drawn ground.
  function heightAt(x: number, z: number) {
    const fx = Math.min(Math.max((x - x0) / cell, 0), nx - 1.0001), fz = Math.min(Math.max((z - z0) / cell, 0), nz - 1.0001);
    const i = fx | 0, j = fz | 0, u = fx - i, w = fz - j, k = i + j * nx, a = h[k], b = h[k + 1], c = h[k + nx], d = h[k + nx + 1];
    return u + w <= 1 ? a + (b - a) * u + (c - a) * w : d + (c - d) * (1 - u) + (b - d) * (1 - w);
  }
  return { nx, nz, x0, z0, cell, h, heightAt, baseY: BASE_Y, bounds: { minX: x0, maxX: x0 + (nx - 1) * cell, minZ: z0, maxZ: z0 + (nz - 1) * cell } };
}
