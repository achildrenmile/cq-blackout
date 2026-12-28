// Helpers in high-vis vests on their rounds: short routes in the yard, now and then somebody on the player's way, one at the dispatch centre.
import type { Point } from '../core/events.ts';
import { ORANGE, YELLOW, type Look } from './looks.ts';
import type { People, Pose } from './people.ts';

/** A point of a way. s: seconds somebody stays there, doing what, looking where. */
type Stop = Point & { s?: number; pose?: Pose | 'talk' | 'idle'; f?: number };
type Wish = { model: string; look: Look };
/** Somebody on the way through pts. yard: only while the yard is seen; met: seconds left of the greeting, negative afterwards. */
type Walker = { id: string; pts: Stop[]; i: number; dir: number; stop: number; held: number; loop: boolean; yard?: boolean; done?: boolean; met?: number; age?: number };
type Step = [x: number, z: number, lx?: number, lz?: number, s?: number, pose?: Stop['pose']];

// [x, z] walk through, [x, z, look x, look z, seconds, pose] stop there. Metres of the yard; they keep clear of barriers, tent, fire, door, of Frau Moser and of the first view from the player's start to the door.
const ROUNDS: (Wish & { id: string; way: Step[] })[] = [
  { id: 'v1', model: 'man4', look: { vest: YELLOW, cap: 0x1d2a44, word: 'FUNK', face: 1 }, way: [[-5.1, 9.6, -8.4, 7.2, 6, 'talk'], [-4.0, 6.4], [-2.7, 4.3, 0, 1, 7, 'radio'], [-3.6, 6.4], [-3.0, 10.7], [0.1, 12.2], [0, 14.3], [-2.3, 15.1, 1, 24, 7, 'text'], [0, 14.3], [0.1, 12.2], [-3.2, 10.7]] },
  { id: 'v2', model: 'woman1', look: { vest: 0x1f9a58, cap: 0x23262b, word: 'ERSTE HILFE', face: 0 }, way: [[7.3, 7.7, 9, 5.2, 8, 'idle'], [6.7, 10.9], [6.9, 12.2], [6.9, 14.2, 3, 22, 6, 'radio'], [6.9, 12.2], [5.6, 11.2], [-1.3, 11.4, 0.2, 2, 7, 'talk'], [5.6, 11.2], [6.7, 10.4]] },
  { id: 'v3', model: 'man1', look: { vest: ORANGE, cap: 0x26282c, word: 'HELFER', face: 2 }, way: [[6.0, 4.9, 9, 5, 7, 'radio'], [3.4, 4.1], [-0.6, 4.2], [-3.2, 5.2], [-4.2, 10.9, -8.6, 8, 5, 'idle'], [-6.5, 12.2], [-6.9, 14.8, -4, 24, 8, 'talk'], [-6.5, 12.2], [-3.4, 8.6], [-3.2, 5.2], [-0.6, 4.2], [3.4, 4.1]] },
];
const WALKERS: Wish[] = [{ model: 'man2', look: { vest: YELLOW, cap: 0x7a1e1c, word: 'FUNK', face: 0 } }, { model: 'woman2', look: { vest: ORANGE, cap: 0x2b3a30, word: 'HELFER', face: 1 } }, { model: 'man4', look: { vest: ORANGE, cap: 0x23262b, word: 'HELFER', face: 3 } }];

/** quiet(): true while the player is busy with somebody else; busy(): places of people who are not on a round and may be in the way; way(): the player's path as points; clear(x, z): open ground. */
export function createPatrol(people: People, { world, facing, count, centre, clear, way, busy, greet, quiet = () => false }: { world: (x: number, z: number) => Point; facing: number; count: number; centre: Point; clear: (x: number, z: number) => boolean; way?: () => Point[] | null | undefined; busy: () => (Point | null | undefined)[]; greet?: () => void; quiet?: () => boolean }) {
  const list: Walker[] = [], trail: Point[] = []; let road: Walker | null = null, wait = 14, no = 0, desk: Walker | null = null;
  const add = (id: string, wish: Wish, pts: Stop[], loop: boolean) => { const g: Walker = { id, pts, i: 0, dir: 1, stop: 0, held: 0, loop }; people.spawn({ id, role: 'patrol', model: wish.model, look: wish.look, x: pts[0].x, z: pts[0].z, facing: pts[0].f ?? (pts[1] ? Math.atan2(pts[1].x - pts[0].x, pts[1].z - pts[0].z) : 0) }); list.push(g); return g; };
  const drop = (g: Walker) => { people.remove(g.id); list.splice(list.indexOf(g), 1); };
  for (const r of ROUNDS.slice(0, count)) { const g = add(r.id, r, r.way.map(([x, z, lx, lz, s, pose]) => ({ ...world(x, z), ...(s ? { s, pose, f: facing + Math.atan2(lx! - x, lz! - z) } : {}) })), true); g.stop = 2 + list.length * 2; g.yard = true; }

  function next(g: Walker) {
    const n = g.i + g.dir; if (!g.loop && (n < 0 || n >= g.pts.length)) { g.done = true; return; }
    g.i = (n + g.pts.length) % g.pts.length; const p = g.pts[g.i]; people.setPose(g.id, null); people.setAction(g.id, 'idle');
    people.walkTo(g.id, p.x, p.z, () => { if (!p.s) { next(g); return; } g.stop = p.s * (0.8 + 0.5 * ((g.i * 7 + list.indexOf(g) * 3) % 5) / 4); people.face(g.id, p.f!); if (p.pose === 'talk') people.setAction(g.id, 'talk'); else if (p.pose === 'radio' || p.pose === 'text') people.setPose(g.id, p.pose); });
  }
  function step(g: Walker, dt: number, me: Point) {
    const p = people.position(g.id); if (!p) return; const near = Math.hypot(p.x - me.x, p.z - me.z) < 2.6; if (g.stop > 0) { g.stop -= near ? dt * 4 : dt; // does not stand in the player's view for long
      if (g.stop <= 0) next(g); return; }
    const s = Math.sin(p.facing), c = Math.cos(p.facing); let block = null; // give way: to the player, to people who walk elsewhere, to colleagues listed before
    for (const o of [me, ...busy(), ...list.slice(0, list.indexOf(g)).map((h) => people.position(h.id))]) { if (!o) continue; const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); const wide = o === me ? 2.4 : 1.5; if (d < 0.65 || (d < wide && (dx * s + dz * c) / d > 0.55)) { block = o; break; } }
    people.hold(g.id, !!block); g.held = block ? g.held + dt : Math.min(0, g.held + dt);
    if (g.held > 2.2) { g.held = 0; if (g.loop) { g.dir = -g.dir; next(g); } else { const x = p.x - c * 1.5, z = p.z + s * 1.5; if (clear(x, z)) { g.i -= g.dir; people.hold(g.id, false); people.walkTo(g.id, x, z, () => next(g)); } } }
  }
  // Whoever comes towards the player on the way raises a hand, stops for a moment and says something.
  function hello(g: Walker, dt: number, me: Point) {
    const p = people.position(g.id); if (!p) return false; const d = Math.hypot(p.x - me.x, p.z - me.z), front = (me.x - p.x) * Math.sin(p.facing) + (me.z - p.z) * Math.cos(p.facing) > 0;
    if (!g.met && d < 6.5 && front && !quiet()) { g.met = 2.4; people.setPose(g.id, 'greet'); people.hold(g.id, true); greet?.(); }
    if (!(g.met! > 0)) return false; g.met! -= dt; if (g.met! > 0) return true;
    g.met = -1; people.setPose(g.id, null); people.hold(g.id, false); return false;
  }
  /** On the way up the hill: comes towards the player, keeps to the side and goes on along the way the player came. */
  function meet(me: Point) {
    const path = way?.(); if (!path || path.length < 3) return; const pts: Point[] = [], back = [...trail].reverse(); let l = 0;
    for (let i = 1; i < path.length && l < 85; i++) { l += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z); pts.push(path[i]); } if (l < 60 || path.reduce((s, p, i) => s + (i ? Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z) : 0), 0) < 190) return; // nobody at the top
    const all = [...pts.reverse(), { x: me.x, z: me.z }, ...back], side = all.map((p, i) => { const a = all[Math.max(0, i - 1)], b = all[Math.min(all.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1, q = { x: p.x - (b.z - a.z) / d * 1.15, z: p.z + (b.x - a.x) / d * 1.15 }; return clear(q.x, q.z) ? q : { x: p.x, z: p.z }; });
    road = add('road', WALKERS[no++ % WALKERS.length], side, false); road.stop = 0.01;
  }
  return {
    list, positions: () => list.map((g) => people.position(g.id)).filter((p) => !!p),
    update(dt: number, me: Point, home: number, seen: boolean) {
      if (!dt || !me) return; for (const g of [...list]) { if (g.yard) people.setHidden(g.id, !seen); if (g.yard ? home < 160 && seen : !hello(g, dt, me)) step(g, dt, me); }
      const last = trail.at(-1); if (!last || Math.hypot(last.x - me.x, last.z - me.z) > 5) { if (last && Math.hypot(last.x - me.x, last.z - me.z) > 30) trail.length = 0; trail.push({ x: me.x, z: me.z }); if (trail.length > 14) trail.shift(); }
      if (road) { const p = people.position('road'), d = p ? Math.hypot(p.x - me.x, p.z - me.z) : 999; road.age = (road.age ?? 0) + dt; if (d > 130 || (d > 45 && (road.done || road.age > 90)) || (d > 60 && road.met! < 0) || (road.done && road.age > 200) || home < 40) { drop(road); road = null; wait = 12 + 9 * (no % 3); } } else if (home > 70 && seen && (wait -= dt) < 0) { wait = 6; if (!quiet()) meet(me); }
      const far = Math.hypot(centre.x - me.x, centre.z - me.z);
      if (!desk && far < 170) { const pts: Stop[] = []; for (let k = 0; k < 16 && pts.length < 3; k++) { const a = k * 0.8, x = centre.x + Math.sin(a) * (16 + k), z = centre.z + Math.cos(a) * (16 + k), q = pts.at(-1); if (clear(x, z) && (!q || [0.25, 0.5, 0.75].every((t) => clear(q.x + (x - q.x) * t, q.z + (z - q.z) * t)))) pts.push({ x, z, s: 6, pose: pts.length ? 'idle' : 'radio', f: a }); } if (pts.length > 1) { desk = add('desk', WALKERS[1], pts, true); desk.stop = 2; } } else if (desk && far > 220) { drop(desk); desk = null; }
    },
  };
}
