// Midday of day two in the world: who stands where, the generator, the time cut, Vera's map. The story itself is story/day2-midday.ts. Truck, horn, crowd and snowfall are not built yet, see docs/day2/technical-plan.md.
import { PLACES } from './world/places.ts';
import { createMidday, type SavedMidday, type Spot } from './story/day2-midday.ts';
import { SPEAK_TO } from './story/day2-content.ts';
import { CB_ANTENNA, DESK_NOISE, movingStation } from './radio/moving.ts';
import { ROOF, TRUCK_WAY } from './world/day2-places.ts';
import { createVeraMap } from './ui/vera-map.ts';
import type { Events, Point } from './core/events.ts';
import type { Parts } from './day2-stage.ts';
import type { SavedDay2 } from './story/day2.ts';
import type { Spawn } from './people/people.ts';
import type { createOutage } from './story/outage.ts';
import type { Offer } from './world/interior-life.ts';

export type MiddayParts = Parts & { /** Made after the stage. */ outage(): ReturnType<typeof createOutage>; fade(text: string, change: () => void): void; /** Where the interface stands. */ root: HTMLElement; roofAt(x: number, z: number): number };
// Site coordinates. The truck will stand at the drive; until it is there Rudi waits beside the generator he has come for.
const AT: Record<Spot, [number, number]> = { yard: [7.2, 6.6], desk: [2.2, -3.5], tent: [-7.4, 6.6], rudi: [9.2, 8.7] };
const HALL: Spawn['room'] = [1.0, 0.87, 0.69];
type Where = { at: [number, number]; room?: Spawn['room'] };
/** The people of midday: how they look, and where they stand. */
const LOOK: Record<string, Pick<Spawn, 'role' | 'model' | 'look'>> = {
  niko: { role: 'patrol', model: 'man4', look: { coat: 0x6d1f22, quilt: 1 } }, gerti: { role: 'resident', model: 'woman2', look: { face: 1 } }, rudi: { role: 'resident', model: 'man3', look: { face: 2, coat: 0x2d4a63, quilt: 0.4 } }, kofler: { role: 'police' }, 'jakob-out': { role: 'helper' },
};

export function createMiddayStage(p: MiddayParts) {
  const { bus, site, people, life, player, net, sky, stage, asides, audio } = p, dist = (q: Point) => Math.hypot(q.x - player.pos.x, q.z - player.pos.z), spot = (id: Spot) => site.world(...AT[id]);
  let cast: Events['midday:cast'] = { jakob: 'desk', niko: 'gone', gerti: false, rudi: false, kofler: false }; const here = new Map<string, Where>(), said = new Set<string>();
  // heard at the desk with the long antenna on the roof, wherever the player walks meanwhile
  const driver = movingStation(TRUCK_WAY, { env: { groundAt: p.heightAt, clutterAt: p.roofAt }, ear: { ...ROOF, h: p.roofAt(ROOF.x, ROOF.z) + CB_ANTENNA.roof.mast, gain: CB_ANTENNA.roof.gain }, noise: DESK_NOISE });
  const story = createMidday({ bus, driver, playerPos: () => ({ x: player.pos.x, z: player.pos.z, yaw: player.yaw }), spot, onward: p.onward, busy: () => p.blocked() || asides.busy, route: (mode, [a, b]) => { p.body(); return net.route(a, b, mode); } });
  for (const [name, id] of [['Kofler', 'kofler'], ['Rudi', 'rudi']]) life.knows(name, id); createVeraMap(bus, p.root);

  function put(id: string, where: Where | null) {
    const was = here.get(id); if (where ? was && was.at.join() === where.at.join() : !was) return;
    if (!where) { here.delete(id); people?.remove(id); return; }
    here.set(id, where); const q = site.world(...where.at); people?.spawn({ id, ...LOOK[id], ...q, facing: site.yaw, ...(where.room ? { room: where.room } : {}) });
  }
  bus.on('midday:cast', (e) => {
    cast = e; put('jakob-out', e.jakob === 'yard' ? { at: [8.0, 6.0] } : null); put('niko', e.niko === 'yard' ? { at: [8.6, 11.0] } : e.niko === 'door' ? { at: [0.7, -1.7], room: HALL } : null);
    put('gerti', e.gerti ? { at: [3.5, -2.1], room: HALL } : null); put('rudi', e.rudi ? { at: AT.rudi } : null); put('kofler', e.kofler ? { at: [6.4, 8.6] } : null);
  });
  bus.on('midday:light', ({ on, restored }) => {
    const o = p.outage(); if (!on && !o.on) o.start('fuel', { seconds: Infinity, restored }); // until the diesel is in; nobody else repairs it
    if (on && o.on) { o.reset(); if (!restored && dist(site.front) < 60) audio.genset('start'); }
  });
  bus.on('midday:cut', ({ text }) => p.fade(text, () => { const q = site.world(1.5, -2.6), d = spot('desk'); player.place(q.x, q.z, Math.atan2(q.x - d.x, q.z - d.z)); }));
  bus.on('player:interact', ({ id }) => { const who = id.startsWith('d2m:yard:') ? id.slice(9) : null, t = who && story.yard(who); if (!t) return; said.add(who); const at = people?.position(who); if (at) people!.face(who, Math.atan2(player.pos.x - at.x, player.pos.z - at.z)); bus.emit('aside:say', { lines: [{ speaker: t.name, text: t.text, quiet: true, now: true }] }); });
  /** The people of the morning are gone, those of midday come with the first state. */
  function clean() { said.clear(); for (const id of ['niko', 'gerti']) people?.remove(id); for (const id of Object.keys(LOOK)) put(id, null); stage.glow(null); sky.dawn = 1; }

  return {
    story,
    start(from: SavedDay2) { clean(); story.start(from); },
    restore(save: SavedMidday) { clean(); return story.restore(save); },
    /** Another part of the day is played. */
    leave() { clean(); bus.emit('guide', null); },
    focus(own: Offer): Offer {
      const { work } = story; if (work && dist(spot(story.state === 'unplug' ? 'tent' : 'rudi')) < 3.2) return [`d2m:${story.state}`, work];
      if (own?.[0].startsWith('yard:')) { const id = own[0].slice(5); return story.yard(id) && !said.has(id) ? [`d2m:yard:${id}`, SPEAK_TO] : id === 'small' ? own : null; }
      return own && ['in:board', 'in:phones'].includes(own[0]) ? own : null;
    },
    /** Every frame of the running game, after the world has moved its people. */
    update(dt: number) {
      asides.update(dt); stage.update(dt, player.pos, asides.now?.speaker, site.lamp, dist(PLACES.kogel) < 40 ? { ...site.front, y: p.heightAt(site.front.x, site.front.z) + 7, k: 1 } : null);
      for (const [id, w] of here) { people?.setHidden(id, w.room ? !site.view.rooms : !site.view.outdoors); if (dist(site.world(...w.at)) < 9) { const at = people?.position(id); if (at) people!.face(id, Math.atan2(player.pos.x - at.x, player.pos.z - at.z)); } }
      if (cast.jakob === 'yard') people?.setHidden('jakob', true); if (cast.kofler) people?.setHidden('police1', true); // each of them is in one place only
      sky.dim.fog += ((dist(PLACES.kogel) < 60 ? 0.12 : 1) - sky.dim.fog) * Math.min(1, dt * 0.9);
    },
    save: () => (story.state === 'over' ? null : story.snapshot()),
  };
}
