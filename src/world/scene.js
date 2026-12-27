import { createYardTalk } from './yard-talk.js';
import { approach } from './routes.js';
import { createLife } from './interior-life.js';
import { createDoors } from './doors.js';
import { climate } from '../core/climate.js';
import { PLACES, fireAt } from './places.js';
import { lampColor, lampLight } from './look-air.js';
// People and vehicles around the Leuchtturm and what they do when help is on its way.
const mods = import.meta.glob('../people/{people,vehicles,patrol}.{js,ts}'), load = (name) => (mods[`../people/${name}.ts`] ?? mods[`../people/${name}.js`])?.(); // a missing one is left out without a word, so both endings count
// Said in passing by helpers on the way.
const HELLO = ['„Servus! Du bist vom Funk? Geh nur weiter, der Weg ist frei.“', '„Servus! In der Siedlung ist alles ruhig. Ich hab an jede Tür geklopft.“', '„Griaß di! Schau hinunter: Das eine helle Haus, das ist der Leuchtturm.“'];
export async function createScene(ctx, { terrain, city, site }) {
  const { bus, quality } = ctx, W = site.world, out = site.yaw; // facing 'out' looks away from the building
  ctx.lamps = { lampLight, lampColor };
  const people = await load('people')?.then((m) => m.createPeople(ctx, site.terrain)), cars = await load('vehicles')?.then((m) => m.createVehicles(ctx, terrain));
  await Promise.all([people?.ready, cars?.ready]);
  const moserAt = W(1.6, 6.2), fire = fireAt(climate.season), by = (x, z) => [fire[0] + x, fire[1] + z], tea = [-9, 6.4], rounds = quality.people > 8 ? 3 : 2; // id, role, x, z, looks at, action, pose, model and face
  const crowd = [
    ['moser', 'resident', 1.6, 6.2, [1.6, 20], 'idle'], ['helper1', 'helper', -9.1, 5.75, [-8.6, 9], 'talk', null, { look: { face: 1 } }], ['q1', 'crowd', -8.5, 8.0, tea, 'idle', 'cup', { model: 'man1', look: { face: 0 } }], ['f1', 'crowd', ...by(.96, .55), fire, 'idle', 'warm', { model: 'man3', look: { face: 0 } }], ['f2', 'crowd', ...by(-.78, .78), fire, 'idle', 'warm', { model: 'woman2', look: { face: 0 } }], ['police1', 'police', -4.5, 14.4, [-1.5, 22], 'idle'],
    ['q2', 'crowd', -10.3, 9.7, [-9.4, 10.3], 'talk', null, { model: 'woman1', look: { face: 1 } }], ['q3', 'crowd', -9.4, 10.3, [-10.3, 9.7], 'idle', 'cup', { model: 'man2', look: { face: 0 } }], ['f3', 'crowd', ...by(.52, -1.02), fire, 'idle', 'warm', { model: 'man4', look: { face: 4 } }], ['w1', 'crowd', 8.6, 15.6, [7.5, 16.1], 'talk', null, { model: 'man2', look: { face: 1 } }], ['w2', 'crowd', 7.5, 16.1, [8.6, 15.6], 'idle', 'fold', { model: 'woman2', look: { face: 2 } }],
    ['q4', 'crowd', -10.8, 12.1, [-9.8, 12.7], 'talk', null, { model: 'man4', look: { face: 0 } }], ['q5', 'crowd', -9.8, 12.7, [-10.8, 12.1], 'talk', null, { model: 'man1', look: { face: 3 } }], ['c1', 'crowd', -14, 9, [-13, 9.6], 'idle', 'fold', { model: 'man3', look: { face: 1 } }], ['c2', 'crowd', -13, 9.6, [-14, 9], 'talk', null, { model: 'woman2', look: { face: 1 } }],
  ].slice(0, quality.people - rounds);
  for (const [id, role, x, z, at, action, pose, wish] of crowd) { people?.spawn({ id, role, ...W(x, z), facing: out + Math.atan2(at[0] - x, at[1] - z), ...wish }); if (action !== 'idle') people?.setAction(id, action); if (pose) people?.setPose(id, pose === 'warm' && climate.season === 'summer' ? null : pose); }
  const life = createLife(ctx, { site, people, moserAt }), doors = createDoors(ctx, terrain, city.data); bus.on('player:interact', ({ id }) => { if (id === 'door') doors.knock(); });
  const chat = people && createYardTalk({ bus, people, crowd: Object.fromEntries(crowd.filter(([id]) => id !== 'moser').map(([id, , x, z, at]) => [id, out + Math.atan2(at[0] - x, at[1] - z)])) });
  let me = null, mine = null, calm = null, hellos = 0; const free = (x, z) => !city.data.buildingAt(x, z) && ![[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].some(([a, c]) => city.data.buildingAt(x + a, z + c));
  const patrol = people && (await load('patrol'))?.createPatrol(people, { world: W, facing: out, count: rounds, centre: PLACES.leitstelle, clear: free, way: () => mine?.(), quiet: () => !!calm?.(), greet: () => bus.emit('toast', { text: HELLO[hellos++ % HELLO.length], wait: true }), busy: () => (life.moser() ? [] : [people.position('moser')]) });
  const path = approach(city.data, site.front.x, site.front.z, 200);
  const parked = [], alive = new Set(), stage = { on: false, at: null }; // the ambulance belongs to the closing scene
  const slot = (id) => { if (!parked.includes(id)) parked.push(id); return W(-6 - 5 * parked.indexOf(id), 19.7); }; // side by side in front of the house
  function add(id, kind, p, heading) { if (alive.has(id)) return; alive.add(id); cars?.spawn({ id, kind, x: p.x, z: p.z, heading }); }
  function arriveAt(id, restored) {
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
    people, cars, life, doors, path, moser: life.moser, /** f() returns the way on the map. */ setWay(f) { mine = f; }, /** f(): true while nobody new should come along. */ setQuiet(f) { calm = f; }, focus: (pos, yaw) => life.focus(pos, yaw) ?? doors.focus(pos, yaw) ?? (site.inside > 0 ? null : chat?.focus(pos, yaw) ?? null), /** The closing scene: nobody walks a round, vehicles do not wait for the player, doors stand where it plays. */ stage,
    reset() { for (const id of alive) cars?.remove?.(id); alive.clear(); parked.length = 0; life.reset(); },
    /** Who stands still in the yard, without those who walk and drive. */
    solid(p, r) { for (const [id, , x, z] of people ? crowd : []) if (id !== 'moser') { const o = W(x, z), dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || 0.001; if (d < 0.3 + r) { p.x = o.x + (dx / d) * (0.3 + r); p.z = o.z + (dz / d) * (0.3 + r); } } return p; },
    collide(p, r) {
      const push = (o, k) => { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || 0.001; if (d < k + r) { p.x = o.x + (dx / d) * (k + r); p.z = o.z + (dz / d) * (k + r); } };
      if (site.inside > 0.3) return p; for (const [id, , x, z] of people ? crowd : []) if (id !== 'moser' || life.outside()) push(W(x, z), 0.3); for (const o of patrol?.positions() ?? []) push(o, 0.28); cars?.collide(p, r); return p;
    },
    update(dt, t, p, state) { me = p; life.update(p, state); if (!stage.on) chat?.update(dt, p, state); doors.update(stage.at ?? p); const seen = site.view.outdoors; doors.mesh.visible = seen; for (const [id] of crowd) if (id !== 'moser' || life.outside()) people?.setHidden(id, !seen); patrol?.update(dt, p, Math.hypot(p.x - site.front.x, p.z - site.front.z), seen && !stage.on); people?.update(dt, t, p); cars?.update(dt, t, stage.on ? null : p); },
  };
}
