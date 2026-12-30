// The morning of day two in the world: who stands where, the silent node on the hill, the white light, the first light of the day. The story itself is story/day2.ts; main.ts only asks here.
import { bySeason } from './core/climate.ts';
import { PLACES } from './world/places.ts';
import * as day1 from './story/day1-content.ts';
import { createDay2, type Day2Api, type SavedDay2, type Yesterday } from './story/day2.ts';
import { SPEAK_TO, TALK_TO, YARD } from './story/day2-content.ts';
import { CAST } from './people/day2-cast.ts';
import type { Bus } from './core/bus.ts';
import type { Day2State, Events, Point, Work } from './core/events.ts';
import type { Player } from './core/player.ts';
import type { Sound } from './audio/audio.ts';
import type { Asides } from './story/asides.ts';
import type { createNetwork } from './radio/network.ts';
import type { People } from './people/people.ts';
import type { Offer, Life } from './world/interior-life.ts';
import type { Site } from './world/site.ts';
import type { Sky } from './world/sky.ts';
import type { Day2World } from './world/day2-world.ts';
import type { createStage } from './world/moment-stage.ts';

/** What the browser keeps of the evening before, written when day one ends. */
export type Last = { first: string; lift: boolean; /** Which emergencies there were and in which version, for the last page of day three. */ cases?: string[]; vary?: Record<string, number> };
export type Parts = {
  bus: Bus; site: Site; people: People | undefined; life: Life; player: Player; net: ReturnType<typeof createNetwork>; sky: Sky; stage: ReturnType<typeof createStage>; asides: Asides; audio: Sound; heightAt(x: number, z: number): number;
  /** Tells the network where the player is. */ body(): void; blocked(): boolean; onward(): boolean; operator(): string | null | undefined; speaks(id: string | null): boolean;
  last(): Last | null; rounds(): number; lifted(): boolean; /** People, vehicles, brook and storm of day two; none in tests. */ more?: Day2World | null;
};
/** Would the player see somebody appear or vanish there? Nobody makes out faces through the windows. far: metres. */
export function sees({ site, player }: Pick<Parts, 'site' | 'player'>, [x, z]: readonly [number, number], far = 90) {
  if (z < 0 ? !site.view.rooms || site.inside < 0.02 : !site.view.outdoors || site.inside > 0.5) return false; const q = site.world(x, z), dx = q.x - player.pos.x, dz = q.z - player.pos.z, d = Math.hypot(dx, dz);
  return d < far && (d < 1.5 || (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d > 0.3);
}
export type Morning = ReturnType<typeof createMorning>;
/** From midday on: the node on the hill stands there and works, whoever has come from the section before or from a save. */
export function hillWorks({ net, site }: Pick<Parts, 'net' | 'site'>) {
  const { x, z } = PLACES.kogel; net.removeNode('kogel'); net.addNode({ id: 'kogel', x, z, h: 3, modes: ['mesh'] }); site.placeNode(x, z, Math.atan2(site.front.x - x, site.front.z - z)); site.growNode(1); site.nodeState('off', 0);
}
// Site coordinates: the bed where the player wakes up, where Gerti stands, and the radio desk with Jakob.
const BED: [number, number] = [5.0, -3.4], GERTI_AT: [number, number] = [5.55, -4.35], DESK: [number, number] = [2.2, -3.5], REACH = 3.2, SUN = bySeason({ winter: { x: 0.85, z: 0.53 }, spring: { x: 0.97, z: -0.24 }, summer: { x: 0.85, z: -0.53 }, autumn: { x: 0.98, z: 0.21 } }) /* where it rises, as in world/day2-light.ts */, SIDE = 1.35, SUNRISE = 25; // seconds from the red sky to the sun
/** How far the morning has come. The light follows the story, not the clock. From 1 on the lights of the day take over: the sun comes up, and before the way down it is day. */
const LIGHT: Record<Day2State, number> = { wake: 0.1, lesson: 0.12, desk: 0.14, pick: 0.16, report: 0.2, way: 0.34, light: 0.4, repair: 0.55, live: 0.74, sunrise: 1, pause: 1 };

export function createMorning(p: Parts) {
  const { bus, site, people, life, player, net, sky, stage, asides, audio } = p, node = PLACES.kogel, dist = (q: Point) => Math.hypot(q.x - player.pos.x, q.z - player.pos.z);
  const yaw = Math.atan2(site.front.x - node.x, site.front.z - node.z), back = yaw + Math.PI / 2; // the lamp looks down to the yard
  const niko = { x: node.x + SIDE * Math.sin(back), z: node.z + SIDE * Math.cos(back) }, begin = () => { const b = site.world(...BED); player.place(b.x, b.z, site.yaw + 0.5); };
  let signal = 1, signalIn = 0, works = false, cast: Events['morning:cast'] = { gerti: true, niko: true, vera: true }, running = false, sunward = 0, work: Work | null = null, slideIn = 0, heard = false, shown = false; const said = new Map<string, number>();
  net.addNode({ id: 'jakob', ...site.door, h: 1.8, modes: ['pmr'], relay: false });
  life.knows('Gerti', 'gerti'); life.knows('Niko', 'niko');
  const yesterday = (): Yesterday => { const l = p.last(); return l ? { played: true, first: l.first, lift: l.lift } : { played: p.rounds() > 0, first: null, lift: p.rounds() > 0 && p.lifted() }; };
  const api: Day2Api = {
    bus, operator: p.operator, speaks: p.speaks, yesterday, playerPos: () => ({ x: player.pos.x, z: player.pos.z, yaw: player.yaw }), spot: (id) => (id === 'node' ? { x: node.x, z: node.z } : site.world(...DESK)),
    route: (mode, [a, b]) => { p.body(); return net.route(a, b, mode); }, onward: p.onward, busy: (talk) => p.blocked() || (!talk && asides.busy), signal: () => signal,
  };
  const story = createDay2(api);

  bus.on('node:morning', (e) => {
    site.placeNode(node.x, node.z, yaw); if (!e.on) site.growNode(1); site.nodeState(e.on && !e.works ? 'seek' : 'off', e.antenna ? 0 : 0.14);
    if (e.works !== works) { works = e.works; if (works) { net.addNode({ id: 'kogel', x: node.x, z: node.z, h: 3, modes: ['mesh'] }); audio.beep('ack'); } else net.removeNode('kogel'); }
  });
  bus.on('morning:cast', (e) => {
    const was = cast; cast = e;
    if (e.gerti && !people?.position('gerti')) people?.spawn({ id: 'gerti', role: 'resident', model: 'woman2', look: { face: 1 }, ...site.world(...GERTI_AT), facing: site.yaw - 0.4, room: [0.95, 0.68, 0.43] }); // seen for the first time
    if (!shown && e.niko) { people?.spawn({ id: 'niko', ...CAST.niko, ...niko, facing: yaw }); shown = true; }
    if (was.niko && !e.niko && shown) { running = true; const home = site.front, d = Math.hypot(home.x - niko.x, home.z - niko.z) / 40; people?.walkTo('niko', niko.x + (home.x - niko.x) / d, niko.z + (home.z - niko.z) / d, () => { running = false; people.remove('niko'); }); }
  });
  bus.on('work', (w) => { if (!work?.held && w?.held) slideIn = 0; work = w; });
  bus.on('player:interact', ({ id }) => {
    const who = id.startsWith('d2:yard:') ? id.slice(8) : null; if (!who) return; const t = story.yard(who); if (!t) return; const n = said.get(who) ?? 0; said.set(who, n + 1);
    const first = story.yesterday.first, at = people?.position(who); if (at) people!.face(who, Math.atan2(player.pos.x - at.x, player.pos.z - at.z));
    bus.emit('aside:say', { lines: [{ speaker: t.name || day1.REQUESTS[first!]?.goal?.who || YARD.q2.name, text: (n && t.again) || t.text, quiet: true, now: true }] });
  });
  /** The daylight that is asked for, null in the dark. */
  const up = () => (story.state === 'sunrise' ? 'sunrise' : story.state === 'pause' ? 'morning' : null);
  /** Whoever waited yesterday stands in the yard today too, and Vera stands beside the desk. */
  function yard({ first } = story.yesterday) { people?.spawn({ id: 'vera', role: 'patrol', model: 'woman1', look: { face: 2, vest: 0xd2f000 }, ...site.world(3.02, -4.3), facing: site.yaw, room: [1.0, 0.87, 0.69] }); const c = first ? day1.REQUESTS[first] : null; said.clear(); if (c?.arrives.how === 'person') bus.emit('story:cast', { cases: [first!], vary: {}, first: c, restored: true }); }
  function clean() { people?.remove('niko'); people?.remove('gerti'); shown = running = false; sunward = 0; works = false; net.removeNode('kogel'); stage.glow(null); cast = { gerti: true, niko: true, vera: true }; sky.dawn = LIGHT.wake; }

  return {
    story, get linked() { return works; }, get result() { return story.result; }, get log() { return story.log; }, rows: story.rows,
    /** For the sections after this one. */ yard: () => yard(yesterday()),
    /** The next section is played. */
    leave() { people?.remove('niko'); people?.remove('gerti'); running = false; stage.glow(null); sky.dim.fog = 1; },
    start() { clean(); begin(); story.start(); yard(); },
    restore(save: SavedDay2) { clean(); if (!story.restore(save)) return false; if (up()) sky.ask(up()!, 0); else sky.dawn = LIGHT[story.state as Day2State]; yard(); return true; },
    /** What the action key does here. own: what the world offers. moser: whoever stands in the yard since yesterday. */
    focus(own: Offer, seen: (q: Point) => number): Offer {
      if (story.work && dist(node) < REACH) return ['d2:node', story.work];
      if (own?.[0] === 'in:jakob') return story.state === 'desk' ? ['d2:jakob', TALK_TO] : null;
      const m = life.outside() && site.inside < 0.5 ? life.moser() : null; if (m && dist(m) < 3 && seen(m) > 0.5 && !said.has('moser')) return ['d2:yard:moser', SPEAK_TO];
      if (own?.[0].startsWith('yard:')) { const id = own[0].slice(5), t = story.yard(id); if (id in YARD && !t) return null; if (t) return (said.get(id) ?? 0) < (t.again ? 2 : 1) ? [`d2:yard:${id}`, SPEAK_TO] : null; return ['power', 'small'].includes(id) ? own : null; }
      return own && ['in:board', 'in:phones'].includes(own[0]) ? own : null;
    },
    /** Every frame of the running game, after the world has moved its people. */
    update(dt: number) {
      if ((signalIn -= dt) < 0) { signalIn = 0.4; p.body(); signal = net.link('player', 'jakob', 'pmr')?.quality ?? 0; if (heard) { audio.setNoise(signal); bus.emit('aside:signal', { quality: signal }); } }
      asides.update(dt); const h = !!asides.now?.signal; if (h !== heard) { heard = h; if (h) signalIn = 0; else audio.squelch(); }
      const sun = up(), k = LIGHT[story.state as Day2State]; if (sun) sky.ask(sun, SUNRISE); else sky.dawn += Math.max(-dt * 0.03, Math.min(dt * 0.03, k - sky.dawn));
      if (work?.held && (slideIn -= dt) < 0) { slideIn = 0.2; audio.node('mast', work.k); }
      const over = Math.max(0, Math.min(2.6, (dist(node) - 22) / 16)); // from afar the light stands on the mast and in the branches, over the brow of the hill
      const here = people?.position('niko'), torch = here && !running && !works && ['way', 'light', 'repair'].includes(story.state);
      stage.glow(torch ? { x: node.x + 0.3 * Math.sin(back), z: node.z + 0.3 * Math.cos(back), y: p.heightAt(node.x, node.z) + 1.15 + over, k: 0.75 + 0.15 * Math.sin(performance.now() / 210) + Math.min(0.6, over / 4) - Math.max(0, 0.4 - dist(node) / 25) } : here && running ? { x: here.x + (here.x - player.pos.x) / Math.max(1, dist(here)) * 0.7, z: here.z + (here.z - player.pos.z) / Math.max(1, dist(here)) * 0.7, y: p.heightAt(here.x, here.z) + 0.8, k: 0.35 } : null);
      stage.update(dt, player.pos, asides.now?.speaker, site.lamp, dist(node) < 40 ? { ...site.front, y: p.heightAt(site.front.x, site.front.z) + 7, k: 1 } : null);
      if (story.state === 'sunrise' && !sunward && here && dist(here) < 15) { sunward = 2.6; people!.walkTo('niko', player.pos.x + SUN.x * 3.4, player.pos.z + SUN.z * 3.4); } // to where the sky gets red; whoever looks at him sees it
      if (sunward > 0.01) { sunward = Math.max(0.01, sunward - dt); const to = Math.atan2(-SUN.x, -SUN.z) - player.yaw; player.turn(player.yaw + Math.atan2(Math.sin(to), Math.cos(to)) * Math.min(1, dt * 2.2), player.pitch * (1 - Math.min(1, dt * 2))); }
      if (here && !running && !(story.state === 'sunrise' && !p.blocked())) people!.face('niko', dist(niko) < 14 ? Math.atan2(player.pos.x - here.x, player.pos.z - here.z) : Math.atan2(node.x - here.x, node.z - here.z));
      if (!site.view.rooms || !cast.gerti) people?.setHidden('gerti', true); else people?.setHidden('gerti', false); people?.setAway(cast.vera ? [] : ['vera']);
      const fog = dist(node) < 60 ? 0.12 : 1; sky.dim.fog += (fog - sky.dim.fog) * Math.min(1, dt * 0.9); // up here the mist opens for the view
    },
    save: () => story.snapshot(),
  };
}
