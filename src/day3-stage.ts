// What the four sections of day three have in common in the world: where the player is, what the action key does, how well Jakob is heard, the light, and how far one sees through fog and snow. The weather is what was chosen, or what comes by itself. A section says where its places are and who stands there.
import { bySeason, type BySeason } from './core/climate.ts';
import { air } from './core/weather.ts';
import { hillWorks } from './day2-stage.ts';
import type { MiddayParts } from './day2-midday-stage.ts';
import type { AfternoonParts } from './day2-afternoon-stage.ts';
import type { Handed } from './story/day2-memory.ts';
import type { Section3 } from './story/day3-whole.ts';
import type { Day3Memory } from './story/day3-memory.ts';
import { WORK_ID, type createSection, type SectionApi } from './story/day3-section.ts';
import type { Point, Season, StoryState } from './core/events.ts';
import type { Offer } from './world/interior-life.ts';
import type { LightName } from './world/day2-light.ts';
import type { Power, PowerSave } from './world/day3-power.ts';

/** The same as day two gets from main.ts, and the power of the town (world/day3-power.ts). null: a cardboard world in the tests. */
export type Parts3 = MiddayParts & AfternoonParts & { power: Power | null; /** Where the last page leads to. */ nextSeason?(): Season };
type Told = ReturnType<typeof createSection>;
/** The story of any section, as far as the stage and the day need it. */
export type Story3 = Pick<Told, 'result' | 'log' | 'rows' | 'script' | 'tension' | 'pass' | 'update' | 'nameFor' | 'key'> & { readonly state: StoryState; readonly over: boolean; readonly job: { text: string; at: string } | null; start: Told['start']; restore(save?: never): boolean; snapshot(): object };
export type Stage3 = Section3 & { story: Story3; linked: boolean; focus(own: Offer, seen: (q: Point) => number): Offer; update(dt: number): void; /** Light and power of the scene, at once. */ settled(): void };
export type Scene3<Spot extends string, St extends StoryState> = {
  /** World coordinates of every place, site.world(x, z) for those at the Leuchtturm. */ spots: Record<Spot, Point>;
  /** Where the player stands when the section begins. */ begin: Point & { yaw: number };
  /** The light of every scene; it changes softly while the player looks. */ light: Record<St, BySeason<LightName>>;
  /** How far fog and snow open for something that has to be seen: 1 not at all, 0.12 as on the hill of the first two days. Left out: 1. */ sight?(state: St): number;
  /** Which quarters have power, and what the house hangs on, when a scene is entered in the dark: at the start and after a reload. Left out: everything dark, the house on its generator. While the player looks the section switches itself, p.power?.set('linden', 'on'). */ power?: Partial<Record<St, Partial<PowerSave>>>;
  /** Puts everybody and everything where it belongs, for a start and for a reload, while the picture is dark. */ enter?(): void; /** Nothing of the section stays behind. */ leave?(): void;
  /** Every frame. Nobody may appear or vanish while the player looks: see arrange() in day2-midday-stage.ts. */ update?(dt: number): void;
  /** Somebody still has to come or go: windows in person wait. */ ready?(): boolean; focus?(own: Offer, seen: (q: Point) => number): Offer;
};
const REACH = 3.2; // metres to what is held

export function createStage3<Spot extends string, St extends StoryState>(p: Parts3, create: (api: SectionApi<Spot>) => Omit<Story3, 'state'> & { readonly state: St }, scene: Scene3<Spot, St>): Stage3 {
  const { bus, site, player, net, sky, stage, asides, audio } = p, dist = (q: Point) => Math.hypot(q.x - player.pos.x, q.z - player.pos.z); let signal = 1, signalIn = 0, heard = false;
  net.addNode({ id: 'jakob', ...site.door, h: 1.8, modes: ['pmr'], relay: false });
  const story = create({
    bus, route: (mode, [a, b]) => { p.body(); return net.route(a, b, mode); }, playerPos: () => ({ x: player.pos.x, z: player.pos.z, yaw: player.yaw }), inside: () => site.inside > 0.5, spot: (id) => scene.spots[id],
    door: (id) => (site.inside < 0.02 && site.local(scene.spots[id].x, scene.spots[id].z).z < 0 && Math.hypot(scene.spots[id].x - site.door.x, scene.spots[id].z - site.door.z) < 16 ? { x: site.door.x, z: site.door.z, label: 'Tür zum Leuchtturm' } : null),
    busy: () => p.blocked() || asides.busy, covered: p.blocked, ready: () => scene.ready?.() ?? true, signal: () => signal, speaks: p.speaks, clearSky: () => air.cloud < 0.35 && air.fog < 0.2,
  });
  const now = () => bySeason(scene.light[story.state]);
  function enter() { hillWorks(p); stage.glow(null); scene.enter?.(); }
  /** The mist of the backdrop and the lights of the town open together. */
  function open(to: number, share = 1) { if (sky.dim) sky.dim.fog += (to - sky.dim.fog) * share; if (p.power) p.power.sight = sky.dim?.fog ?? to; }
  const sight = () => scene.sight?.(story.state) ?? 1;
  const settled = () => { sky.ask(now(), 0); open(sight()); p.power?.restore(scene.power?.[story.state]); };
  return {
    story, linked: true, settled, get result() { return story.result; }, get log() { return story.log; }, rows: story.rows,
    start(memory: Day3Memory, handed: Handed | null) { enter(); player.place(scene.begin.x, scene.begin.z, scene.begin.yaw); story.start(memory, handed); settled(); },
    restore(save: never) { enter(); if (!story.restore(save)) return false; settled(); return true; },
    leave() { stage.glow(null); open(1); scene.leave?.(); },
    focus(own, seen) { const j = story.job; if (j && dist(scene.spots[j.at as Spot]) < REACH) return [WORK_ID, j.text]; return scene.focus?.(own, seen) ?? (own && ['in:board', 'in:phones'].includes(own[0]) ? own : null); },
    update(dt) {
      if ((signalIn -= dt) < 0) { signalIn = 0.4; p.body(); signal = net.link('player', 'jakob', 'pmr')?.quality ?? 0; if (heard) { audio.setNoise(signal); bus.emit('aside:signal', { quality: signal }); } }
      asides.update(dt); const h = !!asides.now?.signal; if (h !== heard) { heard = h; if (h) signalIn = 0; else audio.squelch(); }
      sky.ask(now()); open(sight(), Math.min(1, dt * 0.9)); stage.update(dt, player.pos, asides.now?.speaker, site.lamp, null); scene.update?.(dt);
    },
    save: () => story.snapshot(),
  };
}
/** The clock of the menu: when the day begins. */
export const startOf = (begins: BySeason<number>) => bySeason(begins);
