// Opens the .bin files that tools/pack.mjs has made smaller for the way through the net. Gives back the very same bytes.
// Pure, so the build and the tests can check it. File: 'CQPK', kind, three spare bytes, size of the original, then streams,
// each with its length in front. 16-bit numbers are stored as the step from the one before, low bytes first, then high bytes.
export const packed = (buf: ArrayBuffer) => buf.byteLength > 12 && new DataView(buf).getUint32(0) === 0x4351504b;
export function unpackBin(buf: ArrayBuffer): ArrayBuffer {
  const v = new DataView(buf), bytes = new Uint8Array(buf), out = new Uint8Array(v.getUint32(8, true)), w = new DataView(out.buffer); let at = 12;
  const next = () => { const n = v.getUint32(at, true), s = bytes.subarray(at + 4, at + 4 + n); at += 4 + n; return s; };
  const words = () => { const s = next(), n = s.length / 2; let i = 0; return () => { const k = s[i] | s[n + i++] << 8; return (k >> 1) ^ -(k & 1); }; }, singles = () => { const s = next(); let i = 0; return () => s[i++]; };
  const kind = bytes[4], head = next(); out.set(head);
  if (kind === 1) { // city.bin: per chunk houses and roads, each a small head and its points
    const count = w.getUint16(4, true), cn = singles(), cls = singles(), c2 = singles(), c3 = singles(), base = words(), height = words(), hx = words(), hz = words(), rx = words(), rz = words(); let p = head.length;
    for (let i = 0; i < count; i++) {
      let x = 0, z = 0, b = 0; const nb = w.getUint16(18 + i * 10, true), nr = w.getUint16(20 + i * 10, true);
      for (let j = 0; j < nb + nr; j++) {
        const n = out[p] = cn(), dx = j < nb ? hx : rx, dz = j < nb ? hz : rz; out[p + 1] = cls(); out[p + 2] = c2(); out[p + 3] = c3(); p += 4;
        if (j < nb) { b += base(); w.setInt16(p, b, true); w.setInt16(p + 2, height(), true); p += 4; }
        for (let k = 0; k < n; k++, p += 4) { x += dx(); z += dz(); w.setInt16(p, x, true); w.setInt16(p + 2, z, true); }
      }
    }
  } else if (kind === 2) { // terrain.bin, far.bin: a grid of heights, each guessed from its three neighbours
    const nx = w.getUint16(4, true), nz = w.getUint16(6, true), d = words(), h = new Uint16Array(nx * nz);
    for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) h[i] = (j ? h[i - nx] : 0) + (k ? h[i - 1] : 0) - (j && k ? h[i - nx - 1] : 0) + d();
    for (let i = 0, p = head.length; i < h.length; i++, p += 2) w.setUint16(p, h[i], true);
  } else { // interior.bin: colours, green as the step from the vertex before, red and blue as the difference to green
    const s = next(), n = s.length / 3; let r = 0, g = 0, b = 0;
    for (let i = 0, p = head.length; i < n; i++, p += 3) { const e = s[i]; out[p] = r += s[n + i] + e; out[p + 1] = g += e; out[p + 2] = b += s[2 * n + i] + e; }
  }
  return out.buffer;
}
