// Midday of day two in the world: who stands where, the generator, the time cut, Vera's map. The story itself is story/day2-midday.ts. The crowd before the supermarket is only told.
import { PLACES } from './world/places.ts';
import { createMidday, type SavedMidday, type Spot } from './story/day2-midday.ts';
import { SPEAK_TO } from './story/day2-content.ts';
import { COMES } from './story/day2-midday-content.ts';
import { CB_ANTENNA, DESK_NOISE, movingStation } from './radio/moving.ts';
import { ROOF, TRUCK_WAY } from './world/day2-places.ts';
import { STOPS } from './world/day2-ground.ts';
import { createVeraMap } from './ui/vera-map.ts';
import type { Events, MiddayState, Point } from './core/events.ts';
import type { Parts } from './day2-stage.ts';
import type { Day2Memory, Handed } from './story/day2-memory.ts';
import { hillWorks, sees } from './day2-stage.ts';
import { CAST } from './people/day2-cast.ts';
import { climate } from './core/climate.ts';
import type { LightName } from './world/day2-light.ts';
import type { Spawn } from './people/people.ts';
import type { createOutage } from './story/outage.ts';
import type { Offer } from './world/interior-life.ts';

/** Until the time cut. */
const MORNING_YET: MiddayState[] = ['down', 'unplug', 'question', 'truth', 'air', 'eyes'];
export type MiddayParts = Parts & { /** Made after the stage. */ outage(): ReturnType<typeof createOutage>; fade(text: string, change: () => void): void; /** Where the interface stands. */ root: HTMLElement; roofAt(x: number, z: number): number };
// Site coordinates. The truck stands at the drive (STOPS in world/day2-ground.ts), Rudi waits beside the generator he has come for.
const AT: Record<Spot, [number, number]> = { yard: [7.2, 6.6], desk: [2.2, -3.5], tent: [-7.4, 6.6], rudi: [9.2, 8.7], kofler: [6.4, 8.6] };
const HALL: Spawn['room'] = [1.0, 0.87, 0.69];
const INSIDE = { jakob: [2.2, -4.28], vera: [3.02, -4.3], police1: [-4.5, 14.4] } as const; // where the others stand, see interior-life.ts and scene.ts
const PATIENCE = 2.5, VEIL = 1.6; // seconds until somebody comes behind a cut; how long that takes
type Where = { at: readonly [number, number]; room?: Spawn['room'] };
/** The people of midday: how they look, and where they stand. */
const LOOK: Record<string, Pick<Spawn, 'role' | 'model' | 'look' | 'scale'>> = {
  niko: CAST.niko, gerti: { role: 'resident', model: 'woman2', look: { face: 1 } }, rudi: CAST.rudi, kofler: CAST.kofler, 'jakob-out': { role: 'helper' },
};

export function createMiddayStage(p: MiddayParts) {
  const { bus, site, people, life, player, net, sky, stage, asides } = p, dist = (q: Point) => Math.hypot(q.x - player.pos.x, q.z - player.pos.z), spot = (id: Spot) => site.world(...AT[id]);
  const NOBODY: Events['midday:cast'] = { jakob: 'desk', vera: true, niko: 'gone', gerti: false, rudi: false, kofler: false }; let cast = NOBODY; const here = new Map<string, Where>(), said = new Set<string>(); const truck = p.more?.truck; let day: LightName = 'morning', vera = true, waiting = 0, veil = 0, signal = 1, signalIn = 0;
  // heard at the desk with the long antenna on the roof, wherever the player walks meanwhile
  const driver = movingStation(TRUCK_WAY, { env: { groundAt: p.heightAt, clutterAt: p.roofAt }, ear: { ...ROOF, h: p.roofAt(ROOF.x, ROOF.z) + CB_ANTENNA.roof.mast, gain: CB_ANTENNA.roof.gain }, noise: DESK_NOISE });
  const story = createMidday({ bus, driver, playerPos: () => ({ x: player.pos.x, z: player.pos.z, yaw: player.yaw }), spot, onward: p.onward, busy: () => p.blocked() || asides.busy || veil > 0, blocked: p.blocked, inside: () => site.inside > 0.5, door: (id) => (id === 'desk' && site.inside < 0.02 ? { x: site.door.x, z: site.door.z, label: 'Tür zum Leuchtturm', through: true } : null), ready: () => veil <= 0 && !open().length && !truck?.moves, signal: () => signal, route: (mode, [a, b]) => { p.body(); return net.route(a, b, mode); } });
  for (const [name, id] of [['Kofler', 'kofler'], ['Rudi', 'rudi']]) life.knows(name, id); createVeraMap(bus, p.root);

  /** Where the story wants somebody. */
  function wanted(id: string): Where | null {
    if (id === 'jakob-out') return cast.jakob === 'yard' ? { at: [8.0, 6.0] } : cast.jakob === 'tent' ? { at: [-6.0, 7.4] } : null; if (id === 'niko') return cast.niko === 'yard' ? { at: [8.6, 11.0] } : cast.niko === 'door' ? { at: [0.7, -1.7], room: HALL } : null;
    if (id === 'gerti') return cast.gerti ? { at: [3.5, -2.1], room: HALL } : null; if (id === 'rudi' && truck?.moves) return null; /* he sits in it */ return cast[id as 'rudi' | 'kofler'] ? { at: AT[id as 'rudi' | 'kofler'] } : null;
  }
  const same = (a?: Where | null, b?: Where | null) => (a ? a.at.join() : '') === (b ? b.at.join() : '');
  /** Who is not yet where he belongs. */
  const open = () => [...Object.keys(LOOK).filter((id) => !same(here.get(id), wanted(id))), ...(vera !== cast.vera ? ['vera'] : [])];
  const seen = (at: readonly [number, number]) => sees(p, at);
  function spots(id: string) {
    if (id === 'vera') return [INSIDE.vera]; const was = here.get(id), to = wanted(id), all = [was, to].flatMap((w) => (w ? [w.at] : []));
    if (!was !== !to) { if (id === 'jakob-out') all.push(INSIDE.jakob); if (id === 'kofler') all.push(INSIDE.police1); } return all; // the same person stands somewhere else before or after
  }
  /** Niko runs out through the door. */
  function runOut() { here.delete('niko'); const [a, b] = [site.world(0, -0.9), site.world(0, 2.2)], gone = () => { if (!here.has('niko')) people?.remove('niko'); }; people?.walkTo('niko', a.x, a.z, () => { if (!here.has('niko')) people.walkTo('niko', b.x, b.z, gone); }); }
  const move = (id: string) => { if (id === 'vera') vera = cast.vera; else put(id, wanted(id)); }, settle = () => { for (const id of open()) move(id); waiting = 0; };
  /** Nobody appears or vanishes before the player's eyes: it waits until he looks away, and if he does not, it happens behind a short cut. */
  function arrange(dt: number) {
    if (veil > 0) { veil -= dt; return; } if (here.get('niko')?.room && cast.niko === 'gone') runOut(); const still = open().filter((id) => { if (spots(id).some(seen)) return true; move(id); return false; }); if (!still.length) { waiting = 0; return; }
    if ((waiting += dt) < PATIENCE || p.blocked() || asides.busy) return; veil = VEIL; const comes = still.some((id) => (id === 'vera' ? cast.vera : wanted(id)?.room)); p.fade(comes ? COMES.door : COMES.soon, settle);
  }
  function put(id: string, where: Where | null) {
    if (same(here.get(id), where)) return; if (id === 'jakob-out') life.stands('Jakob', where ? id : 'jakob');
    if (!where) { here.delete(id); people?.remove(id); return; }
    here.set(id, where); const q = site.world(...where.at); people?.spawn({ id, ...LOOK[id], ...q, facing: site.yaw, ...(where.room ? { room: where.room } : {}) });
  }
  bus.on('midday:cast', (e) => {
    cast = e;
  });
  bus.on('midday:light', ({ on, restored }) => {
    const o = p.outage(); if (!on && !o.on) o.start('fuel', { seconds: Infinity, restored }); // until the diesel is in; nobody else repairs it
    if (on && o.on) o.reset(); // how it sounds: audio/day2-cues.ts
  });
  bus.on('midday:cut', ({ text }) => { veil = VEIL; p.fade(text, () => { noon(); settle(); const q = site.world(1.5, -2.6), d = spot('desk'); player.place(q.x, q.z, Math.atan2(q.x - d.x, q.z - d.z)); }); });
  bus.on('player:interact', ({ id }) => { const who = id.startsWith('d2m:yard:') ? id.slice(9) : null, t = who && story.yard(who); if (!t) return; said.add(who); const at = people?.position(who); if (at) people!.face(who, Math.atan2(player.pos.x - at.x, player.pos.z - at.z)); bus.emit('aside:say', { lines: [{ speaker: t.name, text: t.text, quiet: true, now: true }] }); });
  /** After the time cut it is bright, and in winter the snow falls thick and wet. */
  function noon() { day = 'noon'; sky.ask(day, 0); if (climate.snow) p.more?.storm.ask('wet', true); }
  // Rudi comes round the corner when he sees the light, and stands there from then on; the horn makes the cups tremble
  bus.on('dialog', (d) => { if (d.choices.some((c) => c.id === 'land') && truck && !truck.here) truck.arrive(undefined, false, 80); });
  bus.on('midday:horn', () => { p.more?.storm.rumble(player.pos, 2); });
  /** The people of the morning are gone, those of midday come with the first state. */
  function clean() { for (const [name, id] of [['Kofler', 'kofler'], ['Rudi', 'rudi']]) life.stands(name, id); said.clear(); cast = NOBODY; for (const id of ['niko', 'gerti']) people?.remove(id); for (const id of Object.keys(LOOK)) put(id, null); vera = true; waiting = veil = 0; stage.glow(null); day = 'morning'; sky.ask(day, 0); }

  return {
    story, linked: true, get result() { return story.result; }, get log() { return story.log; }, rows: story.rows,
    start(memory: Day2Memory, handed: Handed | null) { hillWorks(p); clean(); story.start(memory, handed); settle(); },
    restore(save: SavedMidday) { hillWorks(p); clean(); const ok = story.restore(save); if (!ok) return false; if (!MORNING_YET.includes(story.state)) noon(); if (cast.rudi) truck?.park(); settle(); return true; },
    /** Another part of the day is played. */
    leave() { clean(); bus.emit('guide', null); if (p.outage().on) p.outage().reset(); },
    focus(own: Offer): Offer {
      const { work } = story; if (work && dist(spot(story.state === 'unplug' ? 'tent' : 'rudi')) < 3.2) return [`d2m:${story.state}`, work];
      if (own?.[0].startsWith('yard:')) { const id = own[0].slice(5); return story.yard(id) && !said.has(id) ? [`d2m:yard:${id}`, SPEAK_TO] : id === 'small' ? own : null; }
      return own && ['in:board', 'in:phones'].includes(own[0]) ? own : null;
    },
    /** Every frame of the running game, after the world has moved its people. */
    update(dt: number) {
      if (story.state === 'noon' && !climate.snow) day = 'afternoon'; /* the cloud stands over the mountain */ sky.ask(day); if (cast.rudi && truck && !truck.here && !seen(STOPS.tank.at)) truck.park();
      arrange(dt); if ((signalIn -= dt) < 0) { signalIn = 0.4; p.body(); signal = net.link('player', 'jakob', 'pmr')?.quality ?? 0; }
      asides.update(dt); stage.update(dt, player.pos, asides.now?.speaker, site.lamp, dist(PLACES.kogel) < 40 ? { ...site.front, y: p.heightAt(site.front.x, site.front.z) + 7, k: 1 } : null);
      for (const [id, w] of here) { people?.setHidden(id, w.room ? !site.view.rooms : !site.view.outdoors); if (dist(site.world(...w.at)) < 9) { const at = people?.position(id); if (at) people!.face(id, Math.atan2(player.pos.x - at.x, player.pos.z - at.z)); } }
      if (here.has('jakob-out')) people?.setHidden('jakob', true); if (!vera) people?.setHidden('vera', true); if (here.has('kofler')) people?.setHidden('police1', true); // each of them is in one place only
      sky.dim.fog += ((dist(PLACES.kogel) < 60 ? 0.12 : 1) - sky.dim.fog) * Math.min(1, dt * 0.9);
    },
    save: () => story.snapshot(),
  };
}
