import type { Context } from '../core/context.ts';
import type { Point, Vehicle } from '../core/events.ts';
import type { Action, Pose, Role, Spawn } from '../people/people.ts';
import type { City } from './city.ts';
import type { Offer } from './interior-life.ts';
import type { Site } from './site.ts';
import type { Terrain } from './terrain.ts';
import { createYardTalk } from './yard-talk.ts';
import { approach } from './routes.ts';
import { createLife } from './interior-life.ts';
import { createDoors } from './doors.ts';
import { climate } from '../core/climate.ts';
import { DAY2 } from '../core/flags.ts';
import { PLACES, fireAt } from './places.ts';
import { lampColor, lampLight } from './look-air.ts';
// People and vehicles around the Leuchtturm and what they do when help is on its way.
const mods = import.meta.glob('../people/{people,vehicles,patrol}.ts'), load = <M>(name: string) => mods[`../people/${name}.ts`]?.() as Promise<M> | undefined; // a missing one is left out without a word
// Said in passing by helpers on the way.
const HELLO = ['„Servus! Du bist vom Funk? Geh nur weiter, der Weg ist frei.“', '„Servus! In der Siedlung ist alles ruhig. Ich hab an jede Tür geklopft.“', '„Griaß di! Schau hinunter: Das eine helle Haus, das ist der Leuchtturm.“'];
type Stander = [id: string, role: Role, x: number, z: number, looksAt: number[], action: Action, pose?: Pose | null, wish?: Partial<Spawn>];
export type World = { terrain: Terrain; city: City; site: Site };
export type Scene = Awaited<ReturnType<typeof createScene>>;
export async function createScene(ctx: Context, { terrain, city, site }: World) {
  const { bus, quality } = ctx, W = site.world, out = site.yaw; // facing 'out' looks away from the building
  ctx.lamps = { lampLight, lampColor };
  const people = await load<typeof import('../people/people.ts')>('people')?.then((m) => m.createPeople(ctx, site.terrain)), cars = await load<typeof import('../people/vehicles.ts')>('vehicles')?.then((m) => m.createVehicles(ctx, terrain));
  await Promise.all([people?.ready, cars?.ready]);
  const moserAt = W(1.6, 6.2), fire = fireAt(climate.season), by = (x: number, z: number): [number, number] => [fire[0] + x, fire[1] + z], tea = [-9, 6.4], rounds = quality.people > 8 ? 3 : 2; // id, role, x, z, looks at, action, pose, model and face
  const crowd = ([
    ['moser', 'resident', 1.6, 6.2, [1.6, 20], 'idle'], ['helper1', 'helper', -9.1, 5.75, [-8.6, 9], 'talk', null, { look: { face: 1 } }], ['q1', 'crowd', -8.5, 8.0, tea, 'idle', 'cup', { model: 'man1', look: { face: 0 } }], ['f1', 'crowd', ...by(.96, .55), fire, 'idle', 'warm', { model: 'man3', look: { face: 0 } }], ['f2', 'crowd', ...by(-.78, .78), fire, 'idle', 'warm', { model: 'woman2', look: { face: 0 } }], ['police1', 'police', -4.5, 14.4, [-1.5, 22], 'idle'],
    ['q2', 'crowd', -10.3, 9.7, [-9.4, 10.3], 'talk', null, { model: 'woman1', look: { face: 1 } }], ['q3', 'crowd', -9.4, 10.3, [-10.3, 9.7], 'idle', 'cup', { model: 'man2', look: { face: 0 } }], ['f3', 'crowd', ...by(.52, -1.02), fire, 'idle', 'warm', { model: 'man4', look: { face: 4 } }], ['w1', 'crowd', 8.6, 15.6, [7.5, 16.1], 'talk', null, { model: 'man2', look: { face: 1 } }], ['w2', 'crowd', 7.5, 16.1, [8.6, 15.6], 'idle', 'fold', { model: 'woman2', look: { face: 2 } }],
    ['q4', 'crowd', -10.8, 12.1, [-9.8, 12.7], 'talk', null, { model: 'man4', look: { face: 0 } }], ['q5', 'crowd', -9.8, 12.7, [-10.8, 12.1], 'talk', null, { model: 'man1', look: { face: 3 } }], ['c1', 'crowd', -14, 9, [-13, 9.6], 'idle', 'fold', { model: 'man3', look: { face: 1 } }], ['c2', 'crowd', -13, 9.6, [-14, 9], 'talk', null, { model: 'woman2', look: { face: 1 } }],
  ] as Stander[]).slice(0, quality.people - rounds);
  for (const [id, role, x, z, at, action, pose, wish] of crowd) { people?.spawn({ id, role, ...W(x, z), facing: out + Math.atan2(at[0] - x, at[1] - z), ...wish }); if (action !== 'idle') people?.setAction(id, action); if (pose) people?.setPose(id, pose === 'warm' && climate.season === 'summer' ? null : pose); }
  const life = createLife(ctx, { site, people, moserAt }), doors = createDoors(ctx, terrain, city.data); bus.on('player:interact', ({ id }) => { if (id === 'door') doors.knock(); });
  const chat = people && createYardTalk({ bus, people, crowd: Object.fromEntries(crowd.filter(([id]) => id !== 'moser').map(([id, , x, z, at]) => [id, out + Math.atan2(at[0] - x, at[1] - z)])) });
  let me: Point | null = null, mine: (() => Point[] | null | undefined) | null = null, calm: (() => boolean) | null = null, hellos = 0; const free = (x: number, z: number) => !city.data.buildingAt(x, z) && ![[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].some(([a, c]) => city.data.buildingAt(x + a, z + c));
  const patrol = people && (await load<typeof import('../people/patrol.ts')>('patrol'))?.createPatrol(people, { world: W, facing: out, count: rounds, centre: PLACES.leitstelle, clear: free, way: () => mine?.(), quiet: () => !!calm?.(), greet: () => { if (!DAY2 || climate.start > 12 * 60) bus.emit('toast', { text: HELLO[hellos++ % HELLO.length], wait: true }); /* words of the evening; on day two they only wave */ }, busy: () => (life.moser() ? [] : [people.position('moser')]) });
  const path = approach(city.data, site.front.x, site.front.z, 200);
  const parked: string[] = [], alive = new Set<string>(), stage: { on: boolean; at: Point | null } = { on: false, at: null }; // the ambulance belongs to the closing scene
  const slot = (id: string) => { if (!parked.includes(id)) parked.push(id); return W(-6 - 5 * parked.indexOf(id), 19.7); }; // side by side in front of the house
  function add(id: string, kind: Vehicle, p: Point, heading: number) { if (alive.has(id)) return; alive.add(id); cars?.spawn({ id, kind, x: p.x, z: p.z, heading }); }
  function arriveAt(id: string, restored: boolean | undefined) {
    if (!cars || !path.length) return;
    if (restored) { add(id, 'car', slot(id), 0); return; }
    add(id, 'car', path[0], Math.atan2(path[1].x - path[0].x, path[1].z - path[0].z)); cars.lights(id, true);
    cars.drive(id, [...path, slot(id)]);
  }
  bus.on('help:dispatched', ({ requestId: id, vehicle, restored }) => {
    if (vehicle === 'car') arriveAt(id, restored);
    if (vehicle === 'fire' && cars && path.length && !restored) { const way = [...path].reverse(), i = way.findIndex((q) => !me || Math.hypot(q.x - me.x, q.z - me.z) > 14), from = i > 0 && i < way.length - 1 ? way.slice(i) : way; add(id, 'fire', from[0], Math.atan2(from[1].x - from[0].x, from[1].z - from[0].z)); /* never on top of the player */ cars.lights(id, true); cars.drive(id, from, () => { cars.remove?.(id); alive.delete(id); }); }
  });
  return {
    people, cars, life, doors, path, moser: life.moser, /** f() returns the way on the map. */ setWay(f: NonNullable<typeof mine>) { mine = f; }, /** f(): true while nobody new should come along. */ setQuiet(f: () => boolean) { calm = f; }, focus: (pos: Point, yaw: number): Offer => life.focus(pos, yaw) ?? doors.focus(pos, yaw) ?? (site.inside > 0 ? null : chat?.focus(pos, yaw) ?? null), /** The closing scene: nobody walks a round, vehicles do not wait for the player, doors stand where it plays. */ stage,
    reset() { for (const id of alive) cars?.remove?.(id); alive.clear(); parked.length = 0; life.reset(); },
    /** Who stands still in the yard, without those who walk and drive. */
    solid<P extends Point>(p: P, r: number) { for (const [id, , x, z] of people ? crowd : []) if (id !== 'moser') { const o = W(x, z), dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || 0.001; if (d < 0.3 + r) { p.x = o.x + (dx / d) * (0.3 + r); p.z = o.z + (dz / d) * (0.3 + r); } } return p; },
    collide<P extends Point>(p: P, r: number) {
      const push = (o: Point, k: number) => { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || 0.001; if (d < k + r) { p.x = o.x + (dx / d) * (k + r); p.z = o.z + (dz / d) * (k + r); } };
      if (site.inside > 0.3) return p; for (const [id, , x, z] of people ? crowd : []) if ((id !== 'moser' || life.outside()) && !people!.isAway(id)) push(W(x, z), 0.3); for (const o of patrol?.positions() ?? []) push(o, 0.28); cars?.collide(p, r); return p;
    },
    update(dt: number, t: number, p: Point, state: string) { me = p; life.update(p, state); if (!stage.on) chat?.update(dt, p, state); doors.update(stage.at ?? p); const seen = site.view.outdoors; doors.mesh.visible = seen; for (const [id] of crowd) if (id !== 'moser' || life.outside()) people?.setHidden(id, !seen); patrol?.update(dt, p, Math.hypot(p.x - site.front.x, p.z - site.front.z), seen && !stage.on); people?.update(dt); cars?.update(dt, t, stage.on ? null : p); },
  };
}
