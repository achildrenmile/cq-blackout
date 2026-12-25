import { approach } from './routes.js';
import { createLife } from './interior-life.js';
import { createDoors } from './doors.js';
import { climate } from '../core/climate.js';
import { PLACES } from './places.js';
import { lampColor, lampLight } from './look-air.js';
// People and vehicles around the Leuchtturm and what they do when help is on its way.
const mods = import.meta.glob(['../people/people.js', '../people/vehicles.js', '../people/patrol.js']);
// Said in passing by helpers on the way.
const HELLO = ['„Servus! Du bist vom Funk? Geh nur weiter, der Weg ist frei.“', '„Servus! In der Siedlung ist alles ruhig. Ich hab an jede Tür geklopft.“', '„Griaß di! Schau hinunter: Das eine helle Haus, das ist der Leuchtturm.“'];
export async function createScene(ctx, { terrain, city, site }) {
  const { bus, quality } = ctx, W = site.world, out = site.yaw; // facing 'out' looks away from the building
  ctx.lamps = { lampLight, lampColor };
  const people = await mods['../people/people.js']?.().then((m) => m.createPeople(ctx, site.terrain)), cars = await mods['../people/vehicles.js']?.().then((m) => m.createVehicles(ctx, terrain));
  await Promise.all([people?.ready, cars?.ready]);
  const moserAt = W(1.6, 6.2), fire = [4.2, 8.2], tea = [-9, 6.4], rounds = quality.people > 8 ? 3 : 2; // id, role, x, z, looks at, action, pose, model and face
  const crowd = [
    ['moser', 'resident', 1.6, 6.2, [1.6, 20], 'idle'], ['helper1', 'helper', -9.1, 5.75, [-8.6, 9], 'talk', null, { look: { face: 1 } }], ['q1', 'crowd', -8.5, 8.0, tea, 'idle', 'cup', { model: 'man1', look: { face: 0 } }], ['f1', 'crowd', 5.16, 8.75, fire, 'idle', 'warm', { model: 'man3', look: { face: 0 } }], ['f2', 'crowd', 3.42, 8.98, fire, 'idle', 'warm', { model: 'woman2', look: { face: 0 } }], ['police1', 'police', -4.5, 14.4, [-1.5, 22], 'idle'],
    ['q2', 'crowd', -10.3, 9.7, [-9.4, 10.3], 'talk', null, { model: 'woman1', look: { face: 1 } }], ['q3', 'crowd', -9.4, 10.3, [-10.3, 9.7], 'idle', 'cup', { model: 'man2', look: { face: 0 } }], ['f3', 'crowd', 4.72, 7.18, fire, 'idle', 'warm', { model: 'man4', look: { face: 4 } }], ['w1', 'crowd', 8.6, 15.6, [7.5, 16.1], 'talk', null, { model: 'man2', look: { face: 1 } }], ['w2', 'crowd', 7.5, 16.1, [8.6, 15.6], 'idle', 'fold', { model: 'woman2', look: { face: 2 } }],
    ['q4', 'crowd', -10.8, 12.1, [-9.8, 12.7], 'talk', null, { model: 'man4', look: { face: 0 } }], ['q5', 'crowd', -9.8, 12.7, [-10.8, 12.1], 'talk', null, { model: 'man1', look: { face: 3 } }], ['c1', 'crowd', -14, 9, [-13, 9.6], 'idle', 'fold', { model: 'man3', look: { face: 1 } }], ['c2', 'crowd', -13, 9.6, [-14, 9], 'talk', null, { model: 'woman2', look: { face: 1 } }],
  ].slice(0, quality.people - rounds);
  for (const [id, role, x, z, at, action, pose, wish] of crowd) { people?.spawn({ id, role, ...W(x, z), facing: out + Math.atan2(at[0] - x, at[1] - z), ...wish }); if (action !== 'idle') people?.setAction(id, action); if (pose) people?.setPose(id, pose === 'warm' && climate.season === 'summer' ? null : pose); }
  const life = createLife(ctx, { site, people, moserAt }), doors = createDoors(ctx, terrain, city.data); bus.on('player:interact', ({ id }) => { if (id === 'door') doors.knock(); });
  // Whoever is free to walk for the first time and stands still is told how.
  let still = 0, hints = 0, from = null; const how = () => (matchMedia('(pointer: coarse)').matches ? 'Schieb links auf dem Bildschirm, um zu gehen. Rechts schaust du dich um.' : 'Mit W, A, S und D gehst du. Mit der Maus schaust du dich um.');
  function steps(dt, p, state) {
    if (state === 'intro') { from = null; still = hints = 0; return; } if (state !== 'request' || !p || hints > 5) return;
    from ??= { x: p.x, z: p.z }; if (Math.hypot(p.x - from.x, p.z - from.z) > 2) { hints = 9; return; }
    if ((still += dt) > (hints ? 11 : 1.5)) { still = 0; hints++; bus.emit('toast', { text: how() }); }
  }
  let me = null, mine = null, hellos = 0; const free = (x, z) => !city.data.buildingAt(x, z) && ![[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].some(([a, c]) => city.data.buildingAt(x + a, z + c));
  const patrol = people && (await mods['../people/patrol.js']?.())?.createPatrol(people, { world: W, facing: out, count: rounds, centre: PLACES.leitstelle, clear: free, way: () => mine?.(), greet: () => bus.emit('toast', { text: HELLO[hellos++ % HELLO.length] }), busy: () => [people.position('medic'), ...(life.moser() ? [] : [people.position('moser')])] });
  const path = approach(city.data, site.front.x, site.front.z, 200);
  const slot = { insulin: W(3, 21), blankets: W(-6, 19.7) }, KIND = { insulin: 'ambulance', blankets: 'car', lift: 'fire' }, here = new Set(), alive = new Set();
  function add(id, p, heading) { if (alive.has(id)) return; alive.add(id); cars?.spawn({ id, kind: KIND[id], x: p.x, z: p.z, heading }); }
  function arriveAt(id, restored) {
    if (!cars || !path.length) { here.add(id); return; }
    if (restored) { add(id, slot[id], 0); here.add(id); return; }
    add(id, path[0], Math.atan2(path[1].x - path[0].x, path[1].z - path[0].z)); cars.lights(id, true);
    cars.drive(id, [...path, slot[id]], () => { here.add(id); if (id === 'insulin') deliver(); });
  }
  function deliver() {
    const a = W(3, 18.2), way = [W(0.3, 14.2), W(0.3, 12), W(0.3, 6.9)], next = () => { const q = way.shift(); if (q) people?.walkTo('medic', q.x, q.z, next); else people?.face('medic', out + Math.atan2(1.3, -0.7)); }; /* through the gap in the barriers, to the side of Frau Moser: nobody stands before her while she speaks */ people?.spawn({ id: 'medic', role: 'medic', ...a, facing: out + Math.PI }); people?.setAction('medic', 'carry'); next();
  }
  let sent = false;
  bus.on('help:dispatched', ({ requestId, restored }) => {
    if (requestId === 'blankets') arriveAt('blankets', restored);
    if (requestId === 'lift' && cars && path.length && !restored) { const way = [...path].reverse(), i = way.findIndex((q) => !me || Math.hypot(q.x - me.x, q.z - me.z) > 14), from = i > 0 && i < way.length - 1 ? way.slice(i) : way; add('lift', from[0], Math.atan2(from[1].x - from[0].x, from[1].z - from[0].z)); /* never on top of the player */ cars.lights('lift', true); cars.drive('lift', from, () => { cars.remove?.('lift'); alive.delete('lift'); }); }
  });
  bus.on('help:arrived', ({ requestId, restored }) => { if (restored && requestId === 'insulin') arriveAt('insulin', true); });
  return {
    people, cars, life, doors, moser: life.moser, /** f() returns the way on the map. */ setWay(f) { mine = f; }, focus: (pos, yaw) => life.focus(pos, yaw) ?? doors.focus(pos, yaw), helpReady: (id) => here.has(id),
    reset() { for (const id of alive) cars?.remove?.(id); alive.clear(); here.clear(); people?.remove?.('medic'); life.reset(); sent = false; },
    collide(p, r) {
      const push = (o, k) => { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || 0.001; if (d < k + r) { p.x = o.x + (dx / d) * (k + r); p.z = o.z + (dz / d) * (k + r); } };
      if (site.inside > 0.3) return p; for (const [id, , x, z] of people ? crowd : []) if (id !== 'moser' || life.outside()) push(W(x, z), 0.3); for (const o of patrol?.positions() ?? []) push(o, 0.28); const m = people?.position('medic'); if (m) push(m, 0.3); cars?.collide(p, r); return p;
    },
    update(dt, t, p, state) { me = p; steps(dt, p, state); if (state === 'arrival' && !sent && (!p || Math.hypot(p.x - site.front.x, p.z - site.front.z) < 90)) { /* drives up when the player is there to see it */ sent = true; if (!here.has('insulin')) arriveAt('insulin', false); } life.update(p, state); doors.update(p); const seen = site.view.outdoors; doors.mesh.visible = seen; for (const [id] of crowd) if (id !== 'moser' || life.outside()) people?.setHidden(id, !seen); people?.setHidden('medic', !seen); patrol?.update(dt, p, Math.hypot(p.x - site.front.x, p.z - site.front.z), seen); people?.update(dt, t, p); cars?.update(dt, t, p); },
  };
}
