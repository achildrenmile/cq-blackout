// Pure parser and spatial queries for public/data/city.bin. No three.js, so it also runs in Node.
export function parseCity(buffer) {
  const v = new DataView(buffer);
  const count = v.getUint16(4, true), size = v.getUint16(6, true), x0 = v.getInt32(8, true), z0 = v.getInt32(12, true);
  const body = 16 + count * 10, chunks = new Map();
  for (let i = 0; i < count; i++) {
    const p = 16 + i * 10, cx = v.getUint8(p), cz = v.getUint8(p + 1);
    chunks.set(cx + cz * 256, { cx, cz, ox: x0 + cx * size, oz: z0 + cz * size, nb: v.getUint16(p + 2, true), nr: v.getUint16(p + 4, true), at: body + v.getUint32(p + 6, true), data: null });
  }
  function read(chunk) {
    if (chunk.data) return chunk.data;
    let p = chunk.at; const buildings = [], roads = [];
    for (let i = 0; i < chunk.nb; i++) {
      const n = v.getUint8(p), b = { cls: v.getUint8(p + 1), roof: v.getUint8(p + 2), seed: v.getUint8(p + 3) / 255, base: v.getInt16(p + 4, true) / 20, height: v.getUint16(p + 6, true) / 10, pts: [] };
      p += 8; let a = 1e9, c = -1e9, d = 1e9, e = -1e9;
      for (let k = 0; k < n; k++, p += 4) {
        const x = chunk.ox + v.getInt16(p, true) / 10, z = chunk.oz + v.getInt16(p + 2, true) / 10;
        b.pts.push([x, z]); a = Math.min(a, x); c = Math.max(c, x); d = Math.min(d, z); e = Math.max(e, z);
      }
      b.pts.reverse(); b.box = [a, d, c, e]; buildings.push(b);
    }
    for (let i = 0; i < chunk.nr; i++) {
      const n = v.getUint8(p), r = { cls: v.getUint8(p + 1), width: v.getUint8(p + 2) / 10, lit: !!v.getUint8(p + 3), pts: [] }; p += 4;
      for (let k = 0; k < n; k++, p += 4) r.pts.push([chunk.ox + v.getInt16(p, true) / 10, chunk.oz + v.getInt16(p + 2, true) / 10]);
      roads.push(r);
    }
    return (chunk.data = { buildings, roads });
  }
  const at = (cx, cz) => chunks.get(cx + cz * 256);
  function* near(x, z, r) { // a footprint can reach over its chunk edge, hence the margin
    const m = r + 60;
    for (let cz = Math.floor((z - m - z0) / size); cz <= Math.floor((z + m - z0) / size); cz++)
      for (let cx = Math.floor((x - m - x0) / size); cx <= Math.floor((x + m - x0) / size); cx++) {
        const c = cx >= 0 && cz >= 0 && at(cx, cz); if (!c) continue;
        for (const b of read(c).buildings) if (x > b.box[0] - r && x < b.box[2] + r && z > b.box[1] - r && z < b.box[3] + r) yield b;
      }
  }
  function buildingAt(x, z) { for (const b of near(x, z, 0)) if (inside(b.pts, x, z)) return b; return null; }
  return { size, x0, z0, chunks, at, read, near, buildingAt, heightAt: (x, z) => buildingAt(x, z)?.height ?? 0 };
}
export function inside(p, x, z) {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) r = !r;
  return r;
}
// Push a circle out of every footprint it touches. Two passes settle corners.
export function collideCity(city, pos, radius) {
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
