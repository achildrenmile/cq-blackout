// What day two adds to the town: people with a face of their own, the tank truck, the fire engine at the drive, the wheelbarrow, the brook, the storm of the evening. A section asks for it by name; how it looks is decided here. The light of the day is day2-light.ts, asked with sky.ask().
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HORN } from '../people/day2-truck.ts';
import { box, tube } from './site.ts';
import { createBrook } from './day2-brook.ts';
import { STOPS, brookBlocks } from './day2-ground.ts';
import { CAST, type Who } from '../people/day2-cast.ts';
import { createStorm } from './day2-storm.ts';
import type { Context, HeightAt } from '../core/context.ts';
import type { Point, Vehicle } from '../core/events.ts';
import type { Action, People, Pose, Spawn } from '../people/people.ts';
import type { Vehicles } from '../people/vehicles.ts';
import type { Weather } from '../core/weather.ts';
import type { Site } from './site.ts';

/** Where they stand and what they do. at: metres of the yard; on: a place of the map instead. */
export type Stand = { at?: readonly [number, number]; on?: Point; /** Looks at this place of the yard. */ to?: readonly [number, number]; room?: Spawn['room']; pose?: Pose | null; action?: Action; /** Height of the seat, if he sits; he looks at the door side then. */ sit?: number };

export type Day2World = ReturnType<typeof createDay2World>;
export function createDay2World(ctx: Context, { site, people, cars, path, heightAt, weather }: { site: Site; people: People | undefined; cars: Vehicles | undefined; /** Streets to the house, from far away. */ path: Point[]; heightAt: HeightAt; weather: Weather }) {
  const brook = createBrook(ctx, heightAt), storm = createStorm(ctx, { rooms: site.interior.root, weather }), here = new Map<Who, Stand>();
  let barrow: THREE.Mesh | null = null; const wheels = new Set<Vehicle>();

  /** A vehicle of its own: comes along the street, stands, leaves. */
  function vehicle(kind: 'tank' | 'fire') {
    const id = `d2:${kind}`, stop = STOPS[kind], end = () => site.world(...stop.at), heading = () => site.yaw + stop.turn, before = () => { const p = end(), h = heading(); return { x: p.x - Math.sin(h) * 9, z: p.z - Math.cos(h) * 9 }; };
    const self = {
      id, get here() { return !!cars?.position(id); }, get moves() { return !!cars?.position(id)?.driving; }, position: () => cars?.position(id),
      /** Comes from round the corner; then() when it stands. blue: with blue light. from: metres away at most, for a short way. */
      arrive(then?: () => void, blue = false, from = 999) { const way = path.filter((q) => Math.hypot(q.x - end().x, q.z - end().z) < from), path0 = way.length > 1 ? way : path; if (!cars || path.length < 2) { self.park(); then?.(); return; } cars.spawn({ id, kind, ...path0[0], heading: Math.atan2(path0[1].x - path0[0].x, path0[1].z - path0[0].z) }); wheels.add(kind); cars.lights(id, blue); cars.drive(id, [...path0.filter((q) => Math.hypot(q.x - end().x, q.z - end().z) > 14), before(), end()], () => { cars.lights(id, false); cars.headlights(id, false); then?.(); }); },
      /** Stands there already, after a cut or in a saved game. */
      park() { cars?.spawn({ id, kind, ...end(), heading: heading() }); cars?.headlights(id, false); wheels.add(kind); },
      leave(then?: () => void) { const p = cars?.position(id); if (!cars || !p) { then?.(); return; } const on = { x: p.x + Math.sin(p.heading) * 8, z: p.z + Math.cos(p.heading) * 8 }; cars.headlights(id, true); cars.drive(id, [on, ...[...path].reverse().filter((q) => Math.hypot(q.x - on.x, q.z - on.z) > 12)], () => { self.gone(); then?.(); }); },
      gone() { cars?.remove(id); wheels.delete(kind); },
      lamps(on: boolean) { cars?.headlights(id, on); },
      /** A place beside it: metres to the front from its middle, metres to its left from its side. */
      beside(front: number, left: number): Point | null { const p = cars?.position(id); if (!p) return null; const s = Math.sin(p.heading), c = Math.cos(p.heading), w = left + Math.sign(left) * 1.2; return { x: p.x + s * front + c * w, z: p.z + c * front - s * w }; },
    };
    return self;
  }
  const truck = Object.assign(vehicle('tank'), { /** Where the horn is on the map, for its sound; null while there is no truck. */ horn() { const p = cars?.position('d2:tank'); return p ? { x: p.x + Math.sin(p.heading) * HORN.z, y: heightAt(p.x, p.z) + HORN.y, z: p.z + Math.cos(p.heading) * HORN.z } : null; } });

  /** Brings somebody or puts him somewhere else, null takes him away. */
  function put(who: Who, stand: Stand | null) {
    if (!stand) { here.delete(who); people?.remove(who); return; }
    const p = stand.on ?? site.world(...(stand.at ?? [0, 9])), to = stand.to && site.world(...stand.to), facing = to ? Math.atan2(to.x - p.x, to.z - p.z) : site.yaw; here.set(who, stand);
    people?.spawn({ id: who, ...CAST[who], x: p.x, z: p.z, facing, ...(stand.room ? { room: stand.room } : {}), ...(who === 'toni' ? { load: (barrow ??= wheelbarrow()) } : {}) }); people?.setAction(who, stand.action ?? (who === 'toni' && !stand.room ? 'carry' : 'idle')); if (stand.sit) people?.sit(who, stand.sit); if (stand.pose) people?.setPose(who, stand.pose);
  }
  return {
    put, truck, crew: vehicle('fire'), storm, brook, has: (who: Who) => here.has(who),
    /** Everything away that a section has asked for: at its beginning. */
    clean() { for (const who of [...here.keys()]) put(who, null); for (const kind of [...wheels]) { cars?.remove(`d2:${kind}`); wheels.delete(kind); } cars?.remove('water'); /* the car of the morning stands where the fire engine will */ storm.ask(null); brook.flood(0); },
    collide: brookBlocks,
    update(dt: number, t: number, p: Point) { brook.update(t, p); storm.update(dt, t); for (const [who, stand] of here) people?.setHidden(who, stand.room ? !site.view.rooms : !site.view.outdoors); },
  };
}

/** Toni's wheelbarrow with the pots of soup. Its middle lies between the hands, which are HANDS above the ground. */
const HANDS = .98;
function wheelbarrow() {
  const y = -HANDS, parts: THREE.BufferGeometry[] = [], red = '#7a2a20', iron = '#33373a';
  for (const s of [1, -1]) parts.push(tube(.017, [s * .27, 0, -.06], [s * .25, y + .46, .42], iron), tube(.017, [s * .25, y + .46, .42], [s * .06, y + .2, 1.36], iron), tube(.014, [s * .24, y + .44, .5], [s * .24, y + .02, .56], iron), box(.03, .24, .74, s * .28, y + .60, .78, red), tube(.02, [s * .27, 0, -.09], [s * .27, 0, .05], '#121314'));
  parts.push(box(.56, .03, .72, 0, y + .49, .78, red), box(.56, .24, .03, 0, y + .60, .41, red), box(.56, .24, .03, 0, y + .60, 1.15, red));
  const M = new THREE.Matrix4(), put = (g: THREE.BufferGeometry, x: number, h: number, z: number, hex: number) => { const c = new THREE.Color(hex), n = g.toNonIndexed(), a = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); n.setAttribute('color', new THREE.BufferAttribute(a, 3)); n.deleteAttribute('uv'); parts.push(n.applyMatrix4(M.makeTranslation(x, h, z))); };
  put(new THREE.TorusGeometry(.17, .035, 8, 20).rotateY(Math.PI / 2), 0, y + .205, 1.36, 0x141516); put(new THREE.CylinderGeometry(.05, .05, .12, 10).rotateZ(Math.PI / 2), 0, y + .205, 1.36, 0x6f7478);
  for (const [x, z] of [[-.13, .62], [.13, .66], [0, .94]]) { put(new THREE.CylinderGeometry(.125, .125, .24, 18), x, y + .64, z, 0x8d9296); put(new THREE.CylinderGeometry(.13, .13, .02, 18), x, y + .77, z, 0xa7acaf); put(new THREE.SphereGeometry(.02, 8, 6), x, y + .79, z, 0x141516); }
  return new THREE.Mesh(mergeGeometries(parts.map((g) => { for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(n)) g.deleteAttribute(n); return g.index ? g.toNonIndexed() : g; })), new THREE.MeshLambertMaterial({ vertexColors: true }));
}
