import type { Point } from '../core/events.ts';
import type { Box } from './city-data.ts';
import type { Site } from './site.ts';
import { pushBox, pushRound } from '../core/push.ts';
import { createRoomGuide } from '../core/guide.ts';
// Solid things in the yard that site.ts only draws: barriers, tent, canopy, light mast, the placed node. Local metres of the Leuchtturm.
const POSTS = [[-11.5, 4.5], [-11.5, 8.5], [-6.5, 4.5], [-6.5, 8.5], [-1.35, 1.75], [1.35, 1.75], [11.1, 5]];
const BOXES = [[-4.5, 13, 1.0, 0.15], [-2.1, 13, 1.0, 0.15], [2.5, 13, 1.0, 0.15], [4.9, 13, 1.0, 0.15], [-9, 6.9, 1.8, 0.4], [-9.3, 5.3, 1.9, 0.25], [9.5, 5, 1.1, 0.65]];
export function createObstacles(site: Pick<Site, 'world' | 'yaw' | 'node'>) {
  const posts = POSTS.map(([x, z]) => site.world(x, z)), ux = Math.cos(site.yaw), uz = -Math.sin(site.yaw), boxes = BOXES.map(([x, z, a, b]) => ({ ...site.world(x, z), a, b }));
  const m = site.world(0, 0), local = (p: Point) => { const dx = p.x - m.x, dz = p.z - m.z; return { x: dx * ux + dz * uz, z: -dx * uz + dz * ux }; };
  const free = (x: number) => !BOXES.slice(0, 4).some(([bx]) => Math.abs(x - bx) < 1.5);
  /** Straight way from a to b, or the gap in the barriers if they are in between. */
  const gate = (a: Point, b: Point) => {
    const p = local(a), q = local(b); if ((p.z - 13) * (q.z - 13) >= 0 || Math.abs(p.z - 13) < 0.8) return b;
    const x = p.x + ((q.x - p.x) * (13 - p.z)) / (q.z - p.z); if (free(x)) return b;
    const g = [-6.7, 0.2, 7.1].sort((i, j) => Math.abs(i - x) - Math.abs(j - x))[0]; return site.world(g, 13);
  };
  const collide = (p: Point, r: number) => { for (const o of posts) pushRound(p, r, o, 0.06); for (const o of boxes) pushBox(p, r, o, ux, uz, o.a, o.b); if (site.node.visible) pushRound(p, r, site.node.position, 0.2); return p; };
  return { collide, gate };
}
const AREA: Box = [-17, 1, 15, 25], CELL = 0.3, AT = 1.1, ROOM = 0.45; // the yard in its own metres; so near to somebody you are with him; elbow room of the arrow
/**
 * The way through the yard: around the tent, the barriers and whoever stands there, not only straight ahead.
 * solid(p, r) -> pushed p: everything that stands still. It is asked once per spot, because nothing of it ever moves.
 */
export function createYardGuide(site: Pick<Site, 'world' | 'local'>, solid: (p: Point, r: number) => Point) {
  const known = new Map<number, boolean>(), inside = (l: Point) => l.x > AREA[0] && l.x < AREA[2] && l.z > AREA[1] && l.z < AREA[3]; let goal: Point | null = null, field: ReturnType<typeof createRoomGuide> = null!; // made with the goal
  const open = (x: number, z: number) => { const key = Math.round(x / CELL * 2) * 1000 + Math.round(z / CELL * 2); let ok = known.get(key); if (ok === undefined) { const p = site.world(x, z), q = solid({ ...p }, ROOM); known.set(key, ok = Math.hypot(q.x - p.x, q.z - p.z) < 0.02); } return ok; };
  /** a, b in metres of the world -> the next point to walk to, or null: not our business. */
  return (a: Point, b: Point) => {
    const p = site.local(a.x, a.z), q = site.local(b.x, b.z); if (!inside(p) || !inside(q) || Math.hypot(p.x - q.x, p.z - q.z) < AT) return null;
    if (!goal || Math.hypot(goal.x - q.x, goal.z - q.z) > 0.4) { goal = q; field = createRoomGuide((x, z) => Math.hypot(x - q.x, z - q.z) < AT || open(x, z), AREA, q); }
    const n = field.next(p); return n && site.world(n.x, n.z);
  };
}
