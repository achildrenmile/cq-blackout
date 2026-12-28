// Day three, section 3, afternoon, "Der Zeiger", in the world. The story is story/day3-afternoon.ts, what all sections share is day3-stage.ts. Here: the hut in the Schulstraße, who stands where, the needle on the screen, and the windows of the west that follow the story house by house.
import { sees } from './day2-stage.ts';
import { createStage3, type Parts3 } from './day3-stage.ts';
import { createAfternoon3, nodesOf, STREET_ID, type AfternoonSpot, type AfternoonState3, type NeedleView, type Wish } from './story/day3-afternoon.ts';
import { NEEDLE } from './story/day3-afternoon-content.ts';
import { createNeedle, type Spread } from './ui/day3-needle.ts';
import { BEFORE, CRATE, createHut, HUT, SEAT } from './world/day3-hut.ts';
import { createSpread } from './world/day3-spread.ts';
import type { Point } from './core/events.ts';
import type { Spawn } from './people/people.ts';
import type { Quarter } from './world/day3-power.ts';

/** On the map: the corner of the Zirbengasse, the shop on the way back, where the man with the wallet comes from, Niko's corner and how far he runs. */
export const MAP = { corner: { x: -1801, z: -22 }, shop: { x: -1619, z: -254.4 }, man: { x: -1646, z: -252 }, beside: { x: -1620.8, z: -253 }, niko: { x: -1811, z: -243 }, lane: { x: -1880, z: -237 } } satisfies Record<string, Point>;
const HALL: Spawn['room'] = [1.0, 0.87, 0.69], DESK: [number, number] = [2.2, -3.5], BOSS: [number, number] = [0.9, -2.6];
/** Neighbours at their doors around the hut: they wait for light too. */
const NEIGHBOURS: [id: string, model: string, x: number, z: number][] = [['d3a:n1', 'man3', -1808.6, -226], ['d3a:n2', 'woman2', -1809.4, -224.8], ['d3a:n3', 'man2', -1799.5, -219]];
const FAR = 90, HANDS = 7, FOREVER = 1e6; // m to be out of sight; m from the hut to choose a street; seconds: the houses stay as they are
const BEFORE_WEST: AfternoonState3[] = ['afternoon-order', 'afternoon-way'], INDOORS: AfternoonState3[] = ['afternoon-hall', 'afternoon-bars'];
const quarters = (rest: 'on' | 'off', west: 'on' | 'off') => ({ quarters: { spital: 'on', linden: rest, sonnwend: rest, west, mitte: 'off' } as const });

export function createAfternoon3Stage(p: Parts3) {
  const { site, people, player, bus } = p, dist = (q: Point) => Math.hypot(q.x - player.pos.x, q.z - player.pos.z), hut = createHut(p.heightAt), needle = createNeedle(bus, p.root); hut.group.visible = false; people?.group.parent?.add(hut.group);
  const spots: Record<AfternoonSpot, Point> = { desk: site.world(...DESK), hut: BEFORE, shop: { x: MAP.shop.x + 1.6, z: MAP.shop.z + 1.6 }, boss: site.world(...BOSS) };
  let story!: ReturnType<typeof createAfternoon3>, fresh = true, kofler: Point | null = null, boss = false, time = 0, humming = -1, clicks = 1, spread: Spread | null = null; const blocks = p.more?.collide;
  p.life.knows('Stromberger', 'stromberger'); for (const [name, id] of [['Kofler', 'kofler'], ['Brandstätter', 'brandstaetter'], ['Niko', 'niko']]) p.life.knows(name, id);

  // ---- light ------------------------------------------------------------
  const wished = new Map<Quarter, { key: string; share: number; up: boolean; held: boolean }>();
  /** A quarter can only be on or off. For a part of its houses it is stopped half way, and stays so by going on endlessly slowly in the other direction. */
  function light(quarter: Quarter, { share, seconds, brown }: Wish, at_once: boolean) {
    const power = p.power; if (!power) return; const key = `${share} ${seconds} ${!!brown}`, was = wished.get(quarter), lit = power.lit(quarter), s = at_once ? 0 : seconds;
    if (was?.key === key) { if (!was.held && was.share > 0 && was.share < 1 && (was.up ? lit >= was.share : lit <= was.share)) { was.held = true; power.set(quarter, was.up ? 'off' : 'on', FOREVER); } return; }
    const up = share > lit, part = share > 0 && share < 1; wished.set(quarter, { key, share, up, held: false }); if (brown) { power.set(quarter, 'tooMuch', seconds); return; }
    const to = share === 1 || (part && up) ? 'on' : 'off'; if (power.now(quarter) === to && lit > 0 && lit < 1) power.set(quarter, to === 'on' ? 'off' : 'on', FOREVER); // it was held there: anew, from where it is
    power.set(quarter, to, !part ? s : Math.max(0.3, s) * (up ? (1 - lit) / (share - lit) : 1 / (1 - share / lit)));
  }
  // ---- people -----------------------------------------------------------
  const seen = (q: Point) => { const l = site.local(q.x, q.z); return sees(p, [l.x, l.z], FAR) || (dist(q) < FAR / 3 && site.inside < 0.5); };
  function outside() { people?.spawn({ id: 'stromberger', role: 'resident', model: 'woman1', look: { face: 3, vest: 0xffb000 }, ...CRATE, facing: Math.atan2(HUT.x - CRATE.x, HUT.z - CRATE.z) }); people?.sit('stromberger', SEAT); for (const [id, model, x, z] of NEIGHBOURS) people?.spawn({ id, role: 'patrol', model, x, z, facing: Math.atan2(HUT.x - x, HUT.z - z) }); }
  function gone() { for (const id of ['stromberger', 'd3a:man', ...NEIGHBOURS.map(([n]) => n)]) people?.remove(id); }
  /** Who belongs where; nobody moves while the player looks. all: the picture is dark. */
  function folk(all: boolean) {
    const s = story.state, shop = s === 'afternoon-back' || INDOORS.includes(s), to = shop ? MAP.shop : MAP.corner, runs = nodesOf(story.result.memory) !== 'good';
    if (kofler !== to && (all || !((kofler && seen(kofler)) || seen(to)))) { kofler = to; p.more?.put?.('kofler', { on: to, pose: shop ? null : 'radio' }); people?.face('kofler', shop ? 0 : Math.PI); if (shop) people?.spawn({ id: 'd3a:man', role: 'patrol', model: 'man4', ...MAP.man, facing: Math.PI / 2 }); else people?.remove('d3a:man'); }
    if (all) { outside(); p.more?.put?.('niko', runs && !shop ? { on: MAP.niko } : null); }
    const inside = INDOORS.includes(s); if (inside !== boss && (all || site.inside < 0.02)) { boss = inside; p.more?.put?.('brandstaetter', boss ? { at: BOSS, room: HALL, to: DESK, action: 'carry' } : null); }
  }
  bus.on('dialog', () => { if (story.state === 'afternoon-back' && kofler === MAP.shop && dist(MAP.shop) < 12) people?.walkTo('d3a:man', MAP.beside.x, MAP.beside.z); });

  const stage = createStage3<AfternoonSpot, AfternoonState3>(p, (api) => (story = createAfternoon3(api)), {
    spots, begin: { ...spots.desk, yaw: site.yaw }, weather: { winter: 'cloudy', summer: 'clear' },
    light: {
      'afternoon-order': { winter: 'afternoon', summer: 'afternoon' }, 'afternoon-way': { winter: 'gather', summer: 'afternoon' }, 'afternoon-hut': { winter: 'gather', summer: 'afternoon' }, 'afternoon-needle': { winter: 'dusk', summer: 'afternoon' }, 'afternoon-drop': { winter: 'dusk', summer: 'afternoon' },
      'afternoon-hold': { winter: 'dusk', summer: 'afternoon' }, 'afternoon-tremble': { winter: 'dusk', summer: 'afternoon' }, 'afternoon-back': { winter: 'night', summer: 'dusk' }, 'afternoon-hall': { winter: 'night', summer: 'dusk' }, 'afternoon-bars': { winter: 'night', summer: 'dusk' },
    },
    power: { 'afternoon-order': quarters('off', 'off'), 'afternoon-way': quarters('on', 'off'), 'afternoon-hut': quarters('on', 'on'), 'afternoon-needle': quarters('on', 'on'), 'afternoon-drop': quarters('on', 'on'), 'afternoon-hold': quarters('on', 'on'), 'afternoon-tremble': quarters('on', 'on'), 'afternoon-back': quarters('on', 'on'), 'afternoon-hall': quarters('on', 'on'), 'afternoon-bars': quarters('on', 'on') },
    enter() { fresh = true; kofler = null; boss = false; spread = null; clicks = 1; wished.clear(); hut.group.visible = true; p.life.stands('Kofler', 'kofler'); if (p.more && blocks) p.more.collide = (q, r) => hut.collide(blocks(q, r), r); },
    leave() { needle.show(null, 0, map); gone(); p.life.stands('Kofler', 'police1'); hut.group.visible = false; if (p.more && blocks) p.more.collide = blocks; },
    /** Frau Kofler is at the shop, or Brandstätter in the hall, before they speak. */
    ready: () => (story.state === 'afternoon-back' ? kofler === MAP.shop : !INDOORS.includes(story.state) || boss),
    focus(own) { const v = story.needle(); return v && v.steps.filter((s) => !s.done).length > 1 && dist(BEFORE) < HANDS && v.steps[0] ? [STREET_ID, NEEDLE.next] : own && ['in:board', 'in:phones'].includes(own[0]) ? own : null; },
    update(dt) {
      time += dt; folk(fresh); const all = story.lights(); for (const q of Object.keys(all) as Quarter[]) light(q, all[q], fresh); fresh = false; people?.setHidden('police1', true);
      const v = story.needle(); needle.show(v, time, map); hut.turn(v ? v.reading.at + 0.012 * v.reading.shake * Math.sin(time * 31) : 0.06); sound(v); torch(v);
    },
  });
  const map = () => (spread ??= createSpread(p.town, nodesOf(story.result.memory)));
  /** The hum follows the needle: calm, rough, dangerous. The switches click along the street while the houses go down. */
  function sound(v: NeedleView | null) {
    const hum = v ? Math.round((0.25 + 0.75 * v.reading.at) * 10) / 10 : 0; if (hum !== humming) { if (hum) bus.emit('sound:play', { name: 'hum', at: { x: HUT.x, z: HUT.z }, level: hum }); else if (humming > 0) bus.emit('sound:stop', { name: 'hum' }); humming = hum; }
    const lit = p.power?.lit('west') ?? 1; if (v?.spread == null) { clicks = lit; return; } if (clicks - lit > 0.09) { clicks = lit; bus.emit('sound:play', { name: 'switches', at: { x: -1815, z: -218 } }); }
  }
  /** Niko runs into the lane with his torch, to the houses where nobody looks at the box. */
  let ran = false;
  function torch(v: NeedleView | null) {
    const run = v?.spread != null && v.spread > 0.25 && nodesOf(story.result.memory) !== 'good'; if (run && !ran) people?.walkTo('niko', MAP.lane.x, MAP.lane.z); if (!run && !ran) return; ran = run;
    const q = run ? people?.position('niko') : null; p.stage.glow(q ? { x: q.x, z: q.z, y: q.y + 1.1, k: 0.8 + 0.12 * Math.sin(time * 5) } : null);
  }
  return stage;
}
