import { approach } from './routes.js';
import { createLife } from './interior-life.js';
import { createDoors } from './doors.js';
// People and vehicles around the Leuchtturm and what they do when help is on its way.
const mods = import.meta.glob(['../people/people.js', '../people/vehicles.js']);
export async function createScene(ctx, { terrain, city, site }) {
  const { bus, quality } = ctx, W = site.world, out = site.yaw; // facing 'out' looks away from the building
  const people = await mods['../people/people.js']?.().then((m) => m.createPeople(ctx, site.terrain)), cars = await mods['../people/vehicles.js']?.().then((m) => m.createVehicles(ctx, terrain));
  await Promise.all([people?.ready, cars?.ready]);
  const moserAt = W(1.6, 6.2), crowd = [
    ['moser', 'resident', 1.6, 6.2, 0, 'idle'], ['helper1', 'helper', -9, 5.7, 0, 'talk'], ['q1', 'crowd', -8.7, 8.4, 3.1, 'talk'], ['q2', 'crowd', -9.9, 9.5, 2.8, 'idle'], ['f1', 'crowd', 5.2, 9.0, -2.4, 'idle'], ['f2', 'crowd', 3.3, 9.2, 2.3, 'talk'], ['police1', 'police', -4.5, 14.4, 0.2, 'idle'],
    ['q3', 'crowd', -9.2, 10.9, 3.0, 'idle'], ['f3', 'crowd', 4.6, 6.9, -0.4, 'idle'], ['q4', 'crowd', -10.6, 12.0, 2.7, 'talk'], ['q5', 'crowd', -9.6, 12.8, -0.6, 'talk'], ['w1', 'crowd', 8.5, 15.5, -1.6, 'idle'], ['w2', 'crowd', 7.4, 15.6, 1.6, 'talk'], ['c1', 'crowd', -14, 9, 1.2, 'idle'], ['c2', 'crowd', -13, 9.6, -2.1, 'talk'],
  ];
  for (const [id, role, x, z, f, action] of crowd.slice(0, quality.people)) { people?.spawn({ id, role, ...W(x, z), facing: out + f }); if (action !== 'idle') people?.setAction(id, action); }
  const life = createLife(ctx, { site, people, moserAt }), doors = createDoors(ctx, terrain, city.data); bus.on('player:interact', ({ id }) => { if (id === 'door') doors.knock(); });
  const path = approach(city.data, site.front.x, site.front.z, 200);
  const slot = { insulin: W(3, 21), blankets: W(-6, 21) }, KIND = { insulin: 'ambulance', blankets: 'car', lift: 'fire' }, here = new Set(), alive = new Set();
  function add(id, p, heading) { if (alive.has(id)) return; alive.add(id); cars?.spawn({ id, kind: KIND[id], x: p.x, z: p.z, heading }); }
  function arriveAt(id, restored) {
    if (!cars || !path.length) { here.add(id); return; }
    if (restored) { add(id, slot[id], 0); here.add(id); return; }
    add(id, path[0], Math.atan2(path[1].x - path[0].x, path[1].z - path[0].z)); cars.lights(id, true);
    cars.drive(id, [...path, slot[id]], () => { here.add(id); if (id === 'insulin') deliver(); });
  }
  function deliver() {
    const a = W(3, 18.2), b = W(1.1, 7.4); people?.spawn({ id: 'medic', role: 'medic', ...a, facing: out + Math.PI }); people?.setAction('medic', 'carry'); people?.walkTo('medic', b.x, b.z);
  }
  let sent = false, me = null;
  bus.on('help:dispatched', ({ requestId, restored }) => {
    if (requestId === 'blankets') arriveAt('blankets', restored);
    if (requestId === 'lift' && cars && path.length && !restored) { const way = [...path].reverse(), i = way.findIndex((q) => !me || Math.hypot(q.x - me.x, q.z - me.z) > 14), from = i > 0 && i < way.length - 1 ? way.slice(i) : way; add('lift', from[0], Math.atan2(from[1].x - from[0].x, from[1].z - from[0].z)); /* never on top of the player */ cars.lights('lift', true); cars.drive('lift', from, () => { cars.remove?.('lift'); alive.delete('lift'); }); }
  });
  bus.on('help:arrived', ({ requestId, restored }) => { if (restored && requestId === 'insulin') arriveAt('insulin', true); });
  return {
    people, cars, life, doors, moser: life.moser, focus: (pos, yaw) => life.focus(pos, yaw) ?? doors.focus(pos, yaw), helpReady: (id) => here.has(id),
    reset() { for (const id of alive) cars?.remove?.(id); alive.clear(); here.clear(); people?.remove?.('medic'); life.reset(); sent = false; },
    collide(p, r) {
      const push = (o, k) => { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || 0.001; if (d < k + r) { p.x = o.x + (dx / d) * (k + r); p.z = o.z + (dz / d) * (k + r); } };
      if (site.inside > 0.3) return p; for (const [id, , x, z] of people ? crowd.slice(0, quality.people) : []) if (id !== 'moser' || life.outside()) push(W(x, z), 0.3); const m = people?.position('medic'); if (m) push(m, 0.3); cars?.collide(p, r); return p;
    },
    update(dt, t, p, state) { me = p; if (state === 'arrival' && !sent && (!p || Math.hypot(p.x - site.front.x, p.z - site.front.z) < 90)) { /* drives up when the player is there to see it */ sent = true; if (!here.has('insulin')) arriveAt('insulin', false); } life.update(p, state); doors.update(p); const seen = site.view.outdoors; doors.mesh.visible = seen; for (const [id] of crowd) if (id !== 'moser' || life.outside()) people?.setHidden(id, !seen); people?.setHidden('medic', !seen); people?.update(dt, t, p); cars?.update(dt, t, p); },
  };
}
