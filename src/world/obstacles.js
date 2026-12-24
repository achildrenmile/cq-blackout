import { pushBox, pushRound } from '../core/push.js';
// Solid things in the yard that site.js only draws: barriers, tent, canopy, light mast, the placed node. Local metres of the Leuchtturm.
const POSTS = [[-11.5, 4.5], [-11.5, 8.5], [-6.5, 4.5], [-6.5, 8.5], [-1.35, 1.75], [1.35, 1.75], [11.1, 5]];
const BOXES = [[-4.5, 13, 1.0, 0.15], [-2.1, 13, 1.0, 0.15], [2.5, 13, 1.0, 0.15], [4.9, 13, 1.0, 0.15], [-9, 6.9, 1.8, 0.4], [-9.3, 5.3, 1.9, 0.25], [9.5, 5, 1.1, 0.65]];
export function createObstacles(site) {
  const posts = POSTS.map(([x, z]) => site.world(x, z)), ux = Math.cos(site.yaw), uz = -Math.sin(site.yaw), boxes = BOXES.map(([x, z, a, b]) => ({ ...site.world(x, z), a, b }));
  const m = site.world(0, 0), local = (p) => { const dx = p.x - m.x, dz = p.z - m.z; return { x: dx * ux + dz * uz, z: -dx * uz + dz * ux }; };
  const free = (x) => !BOXES.slice(0, 4).some(([bx]) => Math.abs(x - bx) < 1.7);
  /** Straight way from a to b, or the gap in the barriers if they are in between. */
  const gate = (a, b) => {
    const p = local(a), q = local(b); if ((p.z - 13) * (q.z - 13) >= 0 || Math.abs(p.z - 13) < 0.8) return b;
    const x = p.x + ((q.x - p.x) * (13 - p.z)) / (q.z - p.z); if (free(x)) return b;
    const g = [-6.7, 0.2, 7.1].sort((i, j) => Math.abs(i - x) - Math.abs(j - x))[0]; return site.world(g, 13);
  };
  const collide = (p, r) => { for (const o of posts) pushRound(p, r, o, 0.06); for (const o of boxes) pushBox(p, r, o, ux, uz, o.a, o.b); if (site.node.visible) pushRound(p, r, site.node.position, 0.2); return p; };
  return { collide, gate };
}
