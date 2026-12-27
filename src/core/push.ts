type Point = { x: number; z: number };
/** Pushes a circle out of an upright box. o = {x, z}, (ux, uz) = unit vector of its long side, half sizes along and across. */
export function pushBox<P extends Point>(pos: P, r: number, o: Point, ux: number, uz: number, along: number, across: number): P {
  const dx = pos.x - o.x, dz = pos.z - o.z, a = dx * ux + dz * uz, b = -dx * uz + dz * ux;
  if (Math.abs(a) >= along + r || Math.abs(b) >= across + r) return pos;
  const ca = Math.max(-along, Math.min(along, a)), cb = Math.max(-across, Math.min(across, b)); let pa = a, pb = b;
  if (ca === a && cb === b) { if (along - Math.abs(a) < across - Math.abs(b)) pa = Math.sign(a || 1) * (along + r); else pb = Math.sign(b || 1) * (across + r); } // inside: nearest side
  else { const d = Math.hypot(a - ca, b - cb); if (d >= r) return pos; pa = ca + ((a - ca) / d) * r; pb = cb + ((b - cb) / d) * r; }
  pos.x = o.x + pa * ux - pb * uz; pos.z = o.z + pa * uz + pb * ux; return pos;
}
export function pushRound<P extends Point>(pos: P, r: number, o: Point, k: number): P {
  const dx = pos.x - o.x, dz = pos.z - o.z, d = Math.hypot(dx, dz) || 0.001; if (d < k + r) { pos.x = o.x + (dx / d) * (k + r); pos.z = o.z + (dz / d) * (k + r); } return pos;
}
