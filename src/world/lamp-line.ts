import type { Road } from './city-data.ts';
import type { Point } from '../core/events.ts';
// Where the street lamps stand: every 34 metres along the lit streets, always the same. Pure, for props.ts and for the lights of day three.
export const hash = (x: number, z: number, k = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(k, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** a: the arm points over the street. Whoever asks leaves out those that would stand in a house. */
export function lampsAlong(r: Road): (Point & { a: number })[] {
  const out: (Point & { a: number })[] = []; if (r.cls !== 0 || !r.lit) return out; let at = 12 + hash(r.pts[0][0], r.pts[0][1]) * 20;
  for (let i = 1; i < r.pts.length; i++) {
    const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az); if (l < .1) continue; const ux = (bx - ax) / l, uz = (bz - az) / l, o = r.width / 2 + .8;
    while (at < l) { out.push({ x: ax + ux * at - uz * o, z: az + uz * at + ux * o, a: Math.atan2(-ux, -uz) }); at += 34; } at -= l;
  }
  return out;
}
