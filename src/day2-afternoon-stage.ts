// The afternoon of day two in the world, as far as it needs one: where the player goes, the node in his hands, the cuts between two scenes. The story itself is story/day2-afternoon.ts. Same shape as day2-stage.ts, main.ts asks either of them.
import { bySeason } from './core/climate.ts';
import { createWest } from './world/day2-west.ts';
import { JOBS } from './story/day2-afternoon-content.ts';
import { createAfternoon, type AfternoonApi, type OwnPlace, type SavedAfternoon } from './story/day2-afternoon.ts';
import { TALK_TO } from './story/day2-content.ts';
import type { AfternoonState, Point, Work } from './core/events.ts';
import { hillWorks, sees, type Parts } from './day2-stage.ts';
import type { Day2Memory, Handed } from './story/day2-memory.ts';
import type { LightName } from './world/day2-light.ts';
import type { Offer } from './world/interior-life.ts';
import { STOPS } from './world/day2-ground.ts';
import type { Stand } from './world/day2-world.ts';
import type { Who } from './people/day2-cast.ts';

export type AfternoonParts = Parts & { /** The map of the town, for Vera's map. */ town: Parameters<typeof createWest>[0]; fade(text: string, change: () => void): void };
/** Where the player sets up his node: on the street in front, the roof and the rooms are not built yet. test/day2-afternoon-map.test.ts walks there. */
export const STANDS: Record<OwnPlace, Point> = { sonnwendhof: { x: -1447, z: 58 }, schuldach: { x: -1764, z: -139 }, bruecke: { x: -1905, z: -2 } };
const DESK: [number, number] = [2.2, -3.5], BY_DESK: [number, number] = [1.5, -2.4], YARD: [number, number] = [0.8, 9], NIKO_AT: [number, number] = [-1.7, 7.0], HANDS = 3.8, LEFT = 1.4; // site coordinates; metres
/** The light of every scene (world/day2-light.ts): the storm comes nearer. */
const LIGHT: Record<AfternoonState, LightName> = { crew: 'afternoon', chart: 'afternoon', carry: 'afternoon', mount: 'afternoon', cover: 'afternoon', net: 'gather', hat: 'gather', thump: 'dusk', dusk: 'dusk' }, LONG: Partial<typeof LIGHT> = { net: 'afternoon', thump: 'gather', dusk: 'gather' }; // in spring and summer it is still long until night
const lightOf = (s: AfternoonState) => bySeason<Partial<typeof LIGHT>>({ winter: LIGHT, spring: LONG, summer: LONG, autumn: LIGHT })[s] ?? LIGHT[s];

export function createAfternoonStage(p: AfternoonParts) {
  const { bus, site, life, player, net, sky, stage, asides, audio } = p, dist = (q: Point) => Math.hypot(q.x - player.pos.x, q.z - player.pos.z);
  let signal = 1, signalIn = 0, work: Work | null = null, slideIn = 0, heard = false, was: AfternoonState = 'crew';
  net.addNode({ id: 'jakob', ...site.door, h: 1.8, modes: ['pmr'], relay: false }); life.knows('Kofler', 'police1'); for (const [name, id] of [['Brandstätter', 'brandstaetter'], ['Niko', 'niko'], ['Petek', 'petek'], ['Toni', 'toni']]) life.knows(name, id);
  let west: ReturnType<typeof createWest> | null = null; // made when Vera spreads her map, it is not needed before
  const api: AfternoonApi = {
    bus, get reach() { return west ??= createWest(p.town); }, speaks: p.speaks, playerPos: () => ({ x: player.pos.x, z: player.pos.z, yaw: player.yaw }), spot: (id) => (id === 'jakob' ? site.world(...DESK) : STANDS[id]),
    route: (mode, [a, b]) => { p.body(); return net.route(a, b, mode); }, onward: p.onward, busy: (talk) => p.blocked() || (!talk && asides.busy), signal: () => signal,
  };
  const story = createAfternoon(api), put = (at: [number, number], yaw = 0) => { const w = site.world(...at); player.place(w.x, w.z, site.yaw + yaw); }, begin = () => put(YARD);
  /** The node beside the player, as high as the work has got: three steps, k 0..1 of the present one. */
  function node(steps: number, k: number) {
    const at = story.place && STANDS[story.place]; if (!at) return; site.placeNode(at.x + LEFT, at.z); // this alone is a finished node with a green lamp
    if (steps < JOBS.length) { site.growNode([0.3 * k, 0.3 + 0.62 * k, 1][steps]); site.nodeState('off'); } else if (story.state === 'mount') { site.growNode(1); site.nodeState('seek'); } else site.nodeState('off');
  }
  function show() { if (story.state === 'mount') { const { job = 0, k = 0 } = story.snapshot(); node(job, k); } else if (!['crew', 'chart', 'carry'].includes(story.state)) node(JOBS.length, 1); }

  const stood = new Map<Who, string>();
  /** Only who stands somewhere else than before is put anew: otherwise he would jump. */
  function place(who: Who, stand: Stand | null) { const now = JSON.stringify(stand); if ((stood.get(who) ?? 'null') === now) return; stood.set(who, now); p.more?.put(who, stand); }
  /** Who is where: the crew in the yard at the beginning and at the end, Herr Petek before his house, Toni once he has been heard. Only called while nobody sees the place. */
  function folk() {
    const m = p.more, s = story.state, crew = ['crew', 'chart', 'thump', 'dusk'].includes(s), later = ['net', 'hat', 'thump', 'dusk'].includes(s); if (!m) return;
    place('brandstaetter', crew ? { at: [-0.4, 6.3], to: YARD } : null); place('niko', crew ? { at: NIKO_AT, to: YARD } : null); place('toni', later ? { at: [-5.8, 9.4], to: [-9, 6.5] } : null); if (!crew) m.crew.gone(); else if (!m.crew.here) m.crew.park();
    place('petek', !crew && !later ? { on: { x: STANDS.sonnwendhof.x + 3.2, z: STANDS.sonnwendhof.z + 2.2 }, pose: 'cup' } : null);
  }
  bus.on('scene:go', ({ to, text }) => p.fade(text, () => { put(to === 'desk' ? BY_DESK : YARD); folk(); sky.ask(lightOf(story.state), 0); bus.emit('scene:there', {}); }));
  bus.on('work', (w) => { if (!work?.held && w?.held) slideIn = 0; work = w; if (story.state === 'mount') show(); });
  bus.on('cover', (v) => { if (v?.fill) { show(); audio.beep('ack'); } });
  bus.on('cover:click', () => audio.tick(0.5));
  const clean = () => { stood.clear(); life.stands('Kofler', 'police1'); /* at midday she was another figure */ stage.glow(null); hillWorks(p); site.node.visible = false; }; // the one on the hill is far away, the figure of it is needed here

  return {
    story, linked: true, get result() { return story.result; }, get log() { return story.log; }, rows: story.rows,
    leave() { stage.glow(null); },
    start(memory: Day2Memory, handed: Handed | null) { clean(); begin(); sky.ask(lightOf('crew'), 0); story.start(memory, handed); folk(); was = story.state; },
    restore(save: SavedAfternoon) { clean(); if (!story.restore(save)) return false; sky.ask(lightOf(story.state), 0); show(); folk(); was = story.state; return true; },
    /** What the action key does here. own: what the world offers. */
    focus(own: Offer, _seen?: (q: Point) => number): Offer {
      if (story.work && story.place && dist(STANDS[story.place]) < HANDS) return ['d2a:node', story.work];
      if (own?.[0] === 'in:jakob') return story.waits ? ['d2:jakob', TALK_TO] : null;
      return own && ['in:board', 'in:phones'].includes(own[0]) ? own : null;
    },
    /** Every frame of the running game, after the world has moved its people. */
    update(dt: number) {
      if ((signalIn -= dt) < 0) { signalIn = 0.4; p.body(); signal = net.link('player', 'jakob', 'pmr')?.quality ?? 0; if (heard) { audio.setNoise(signal); bus.emit('aside:signal', { quality: signal }); } }
      asides.update(dt); const h = !!asides.now?.signal; if (h !== heard) { heard = h; if (h) signalIn = 0; else audio.squelch(); }
      sky.ask(lightOf(story.state)); if (dt && story.state !== was && dist(site.front) > 70 && !sees(p, STOPS.fire.at, 200)) { was = story.state; folk(); }
      if (dt && story.state === 'carry' && !sees(p, NIKO_AT)) place('niko', null); // 'Der Niko ist schon unterwegs.'
      if (work?.held && (slideIn -= dt) < 0) { slideIn = 0.2; audio.node('mast', work.k); }
      stage.update(dt, player.pos, asides.now?.speaker, site.lamp, null);
    },
    save: () => story.snapshot(),
  };
}
