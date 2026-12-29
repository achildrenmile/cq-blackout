// Day three, section 2, late morning, "Noch einmal", in the world: who stands where, the way to the door in the Lindenviertel, the cooker, the white cloths, Vera's plan. The story is story/day3-forenoon.ts, what all sections share is day3-stage.ts.
// Everything is read from the state of the story (`now`), so a start, a reload and a cut come to the same picture.
import { createStage3, type Parts3 } from './day3-stage.ts';
import { sees } from './day2-stage.ts';
import { CAST } from './people/day2-cast.ts';
import { CAST3, type Dress } from './people/day3-cast.ts';
import { climate } from './core/climate.ts';
import { ease } from './core/talk.ts';
import { createForenoon, planOf, type ForenoonOwn, type ForenoonSpot, type ForenoonState } from './story/day3-forenoon.ts';
import { CUTS, NAMES } from './story/day3-forenoon-content.ts';
import { createPlan } from './ui/day3-forenoon-plan.ts';
import { createCloths, createCooker, robe, sillsAround } from './world/day3-forenoon-things.ts';
import type { AnswersOf } from './story/day3-memory.ts';
import type { Point } from './core/events.ts';
import type { SoundName } from './audio/day2-sounds.ts';
import type { Spawn } from './people/people.ts';
import type { PowerSave } from './world/day3-power.ts';

/** The door in the Lindenviertel, on the real map: one of doors.ts, about 455 m from the Leuchtturm and inside the quarter. n: the way out of the wall. test/day3-forenoon.test.ts looks whether it is still there. */
export const DOOR = { x: -882.7, z: -68.5, nx: -0.1847, nz: -0.9828 };
/** Metres in front of the door, and to the right of whoever looks at it. */
export const before = (out: number, side = 0): Point => ({ x: DOOR.x + DOOR.nx * out + DOOR.nz * side, z: DOOR.z + DOOR.nz * out - DOOR.nx * side });
export type ForenoonWho = 'toni' | 'gerti' | 'brandstaetter' | 'girl' | 'kofler' | 'stromberger' | 'neighbour' | 'jakob-out';
const cold = () => climate.season === 'winter' || climate.season === 'autumn';
/** How somebody looks. Frau Stromberger is also seen in the afternoon: work clothes, grey hair, orange vest without a word on it. */
export const LOOKS: Record<ForenoonWho, () => Dress> = {
  toni: () => CAST.toni, brandstaetter: () => CAST.brandstaetter, kofler: () => CAST.kofler, gerti: () => ({ role: 'resident', model: 'woman2', look: { face: 1 } }), 'jakob-out': () => ({ role: 'helper' }),
  girl: () => ({ role: 'crowd', model: 'woman1', look: { face: 2, coat: 0xa8443c, quilt: 0.3 }, scale: 0.86 }) /* about twelve; smaller than 0.85 is a cave of blankets (people/den.ts), and that belongs to the warm room */, stromberger: CAST3.stromberger,
  neighbour: () => ({ role: 'resident', model: 'man1', look: { beard: 0.6, beardCol: 0x857f78, coat: 0xe9e6dc, quilt: 0.3 } }), // the upper half of the bathrobe, rough as a towel; the lower one is robe()
};
/** at: metres of the yard, inside when z is negative. on: a place of the town. to: he looks there. comes: in through the door, on foot. */
export type Stand2 = { at?: readonly [number, number]; on?: Point; to?: readonly [number, number]; comes?: true };
/** The girl stands close to the table with the radio sets and turns her back: there is no figure of a child, and her face is that of a woman. Nobody fits between her and the table. */
const AT_RADIO: [number, number] = [-2.35, -4.9];
const DESK: [number, number] = [2.2, -3.5], IN_HALL: [number, number] = [0.9, -2.7], HALL: Spawn['room'] = [1.0, 0.87, 0.69], YARD: [number, number] = [1.2, 9.4], LOOK_OUT: [number, number] = [-8, 30]; // at the tall house opposite, where most of the cloths hang
const TOWN: ForenoonState[] = ['forenoon-door'], WITH_HER: ForenoonState[] = ['forenoon-why'], AFTER_LIGHT: ForenoonState[] = ['forenoon-light', 'forenoon-send', 'forenoon-way', 'forenoon-door', 'forenoon-back', 'forenoon-cloths'];
/** Who belongs where. */
export function folkOf(state: ForenoonState, own: ForenoonOwn, { walked }: Pick<AnswersOf<'forenoon'>, 'walked'>): Partial<Record<ForenoonWho, Stand2>> {
  if (TOWN.includes(state)) return { [walked]: { on: before(1.6, 1.7) }, ...(own.knocked ? { neighbour: { on: before(0.75) } } : {}) };
  if (state === 'forenoon-cloths') return { gerti: { at: [2.6, 8.2] }, 'jakob-out': { at: [-0.3, 8.0] } };
  const hall = { toni: { at: [0.1, -1.9], to: DESK }, gerti: { at: [3.6, -2.0], to: IN_HALL }, brandstaetter: { at: [-1.2, -2.8], to: IN_HALL }, girl: { at: AT_RADIO, to: [-2.35, -6] } } as const;
  return WITH_HER.includes(state) ? { ...hall, stromberger: { at: [0.3, -3.6], to: AT_RADIO, comes: true }, kofler: { at: [1.2, -1.5], to: IN_HALL, comes: true } } : hall;
}
/** Sounds that still have to be made; audio/day2-cues.ts leaves a name it does not know alone. */
type Wish = 'd3-hall-breath' | 'd3-bowl' | 'd3-knob' | 'd3-cloths' | 'd3-pencil';
const CLOSE = 90; // metres around the yard
const PATIENCE = 2.5, SLOW = 14; // seconds until somebody comes behind a cut; until somebody who got stuck on his way is put in his place

export function createForenoonStage(p: Parts3) {
  const { site, people, player, life, bus } = p, FAR = { x: DOOR.x, z: DOOR.z }; let story!: ReturnType<typeof createForenoon>;
  type Here = { stand: Stand2; phase: 'here' | 'coming' | 'going'; t: number }; const here = new Map<ForenoonWho, Here>(); let fresh = true, cut = false, waiting = 0, reached: ForenoonState | null = null, plan: ReturnType<typeof createPlan> | null = null, cloths: ReturnType<typeof createCloths> | null = null, cooker: ReturnType<typeof createCooker> | null = null, hung = '', tried = false, grips = 0;
  for (const [name, id] of [[NAMES.stromberger, 'stromberger'], [NAMES.neighbour2, 'neighbour'], ['Toni', 'toni'], ['Gerti', 'gerti'], ['Brandstätter', 'brandstaetter']]) life.knows(name, id);
  const sound = (name: Wish) => bus.emit('sound:play', { name: name as string as SoundName });
  const spot = (w: Stand2): Point => w.on ?? site.world(...(w.at ?? YARD)), indoors = (w: Stand2) => !!w.at && w.at[1] < 0, inHouse = () => site.inside > 0.5;
  const same = (a: Stand2, b: Stand2) => { const p1 = spot(a), p2 = spot(b); return Math.hypot(p1.x - p2.x, p1.z - p2.z) < 0.05; };
  const seen = (w: Stand2) => (w.at ? sees(p, w.at) : Math.hypot(spot(w).x - player.pos.x, spot(w).z - player.pos.z) < 90 && !inHouse());
  /** Behind the cut everybody already belongs to the next scene; the story follows as soon as it sees the player there. */
  const scene = (): ForenoonState => (reached !== story.state ? story.state : reached === 'forenoon-way' ? 'forenoon-door' : 'forenoon-cloths'), wanted = () => folkOf(scene(), story.now.own, story.now.memory.forenoon);
  const speaksAs = (id: ForenoonWho, is: boolean) => { if (id === 'kofler') life.stands('Kofler', is ? id : 'police1'); if (id === 'jakob-out') life.stands('Jakob', is ? id : 'jakob'); };
  function put(id: ForenoonWho, w: Stand2 | null) {
    speaksAs(id, !!w); if (!w) { here.delete(id); people?.remove(id); return; }
    const q = spot(w), to = w.on ? player.pos : site.world(...(w.to ?? LOOK_OUT)); here.set(id, { stand: w, phase: 'here', t: 0 }); const root = people?.spawn({ id, ...LOOKS[id](), ...q, facing: Math.atan2(to.x - q.x, to.z - q.z), ...(indoors(w) ? { room: HALL } : {}) });
    if (id === 'neighbour') root?.add(robe()); if (id === 'girl') people?.lookAt(id, false); // she does not turn her head to whoever comes near
  }
  const OUTSIDE = [0, 2.2] as const, STEP = [0, -0.9] as const;
  function walk(id: ForenoonWho, way: (readonly [number, number])[], then: () => void) { const next = () => { const q = way.shift(); if (!q) { then(); return; } const w = site.world(...q); people?.walkTo(id, w.x, w.z, () => { if (here.has(id)) next(); }); }; next(); }
  /** In through the door, while the player is in the hall; nobody sees where they begin. */
  function comeIn(id: ForenoonWho, w: Stand2) { speaksAs(id, true); const q = site.world(...OUTSIDE); people?.spawn({ id, ...LOOKS[id](), ...q, facing: site.yaw + Math.PI, room: HALL }); here.set(id, { stand: w, phase: 'coming', t: 0 }); walk(id, [STEP, w.at!], () => { const h = here.get(id); if (h) h.phase = 'here'; const a = spot(w), b = site.world(...(w.to ?? DESK)); people?.face(id, Math.atan2(b.x - a.x, b.z - a.z)); }); }
  function goOut(id: ForenoonWho, h: Here) { h.phase = 'going'; h.t = 0; walk(id, [STEP, OUTSIDE], () => put(id, null)); }
  /** Everybody at once: only in the dark. */
  function settle() { const want = wanted(); for (const id of [...here.keys()]) if (!want[id]) put(id, null); for (const [id, w] of Object.entries(want) as [ForenoonWho, Stand2][]) put(id, w); waiting = 0; }
  const missing = () => (Object.entries(wanted()) as [ForenoonWho, Stand2][]).filter(([id, w]) => { const h = here.get(id); return !h || h.phase !== 'here' || !same(h.stand, w); });
  /** Nobody appears or vanishes before the player's eyes: people walk through the door, or it waits until he looks away, or it happens behind a short cut. */
  function arrange(dt: number) {
    const want = wanted(); let stuck = false;
    for (const [id, h] of [...here]) { h.t += dt; if (h.phase !== 'here' && h.t > SLOW && !seen(h.stand)) put(id, h.phase === 'coming' ? h.stand : null); else if (!want[id] && h.phase === 'here') { if (!seen(h.stand)) put(id, null); else if (indoors(h.stand) && inHouse()) goOut(id, h); } }
    for (const [id, w] of missing()) { const h = here.get(id); if (h && h.phase === 'coming') continue; if (w.comes && inHouse()) comeIn(id, w); else if (!seen(w) && !(h && seen(h.stand))) put(id, w); else stuck = true; }
    waiting = stuck ? waiting + dt : 0; if (waiting > (story.state === 'forenoon-door' ? 0.4 : PATIENCE) && !p.blocked()) black(story.state === 'forenoon-door' ? CUTS.opens : CUTS.soon, () => {});
  }
  /** Black, and in the dark the player and everybody else are where they belong. */
  function black(text: string, change: () => void) { if (cut) return; cut = true; p.fade(text, () => { cut = false; change(); settle(); }); }
  const face = (q: Point, to: Point) => Math.atan2(q.x - to.x, q.z - to.z), standAt = (q: Point, to: Point) => player.place(q.x, q.z, face(q, to));
  /** The two ways are shortcuts. Whoever closes the game on the way is brought there after a reload. */
  function travel() {
    const { state } = story; if (cut || p.blocked() || reached === state) return;
    if (state === 'forenoon-way') black(CUTS.there, () => { reached = state; standAt(before(3.2, -0.6), DOOR); }); if (state === 'forenoon-back') black(CUTS.back, () => { reached = state; standAt(site.world(...YARD), site.world(...LOOK_OUT)); });
  }
  /** Cloths: a few opposite while the quarters report, two at the door, and in the end everywhere. */
  function hang(dt: number, now: boolean) {
    if (!p.town?.data || !site.group?.parent) return; const { state, own } = { state: story.state, own: story.now.own }, all = own.done.includes('cloths'), kind = all ? 'all' : own.done.includes('cloth-door') ? 'door' : own.done.includes('freed') && state !== 'forenoon-door' ? 'few' : '';
    if (kind !== hung) { hung = kind; cloths ??= kind ? createCloths(site.group.parent, 640) : null; const near = (at: Point, metres: number, share: number, most: number) => sillsAround(p.town.data, at, metres, share, most); if (all && !now) { sound('d3-cloths'); glance = 2.5; yaw.v = 0; seenYaw = player.yaw; }
      cloths?.show(!kind ? [] : kind === 'all' ? [...near(site.front, CLOSE, 0.7, 220), ...near(site.front, 260, 0.34, 420).filter((s) => s.far > CLOSE)] /* the quarter around the yard hangs out most, there the player sees them */ : kind === 'door' ? near(FAR, 22, 1, 40).filter((s) => s.nx * DOOR.nx + s.nz * DOOR.nz > 0.9).slice(0, 2) : near(site.front, 90, 0.12, 8), now ? 0 : kind === 'all' ? 9 : 2.5); }
    cloths?.update(dt, site.view.outdoors);
  }
  /** The eyes go to the houses where most of the cloths come out, also when the player was in the yard before the cut could turn him. Whoever looks round himself is left alone. */
  let glance = 0, seenYaw = 0; const yaw = { x: 0, v: 0 };
  function look(dt: number) {
    if (glance <= 0 || cut || p.blocked()) return; if (Math.abs(player.yaw - seenYaw) > 1e-4) { glance = 0; return; } glance -= dt; const to = face(site.world(...YARD), site.world(...LOOK_OUT)) - player.yaw;
    yaw.x = player.yaw; ease(yaw, yaw.x + to - 2 * Math.PI * Math.round(to / (2 * Math.PI)), 0.6, dt); player.turn(yaw.x, player.pitch); seenYaw = player.yaw;
  }
  function show(dt: number, now: boolean) {
    const { own } = story.now; hang(dt, now);
    if (site.interior?.root && !cooker) { cooker = createCooker(site.interior.root); now = true; } cooker?.show(true); if (now) cooker?.set(own.grips); else { cooker?.update(dt, own.grips); if (own.grips > grips) sound(own.grips > 1 ? 'd3-knob' : 'd3-bowl'); } grips = own.grips;
    if (p.root && !plan) plan = createPlan(p.root); plan?.(planOf(story.state, own));
    // the hospital stays on; the Lindenviertel comes for a moment and goes again
    if (AFTER_LIGHT.includes(story.state) && own.done.includes('spital-lit')) { if (!now && p.power?.now('spital') !== 'on') sound('d3-hall-breath'); p.power?.set('spital', 'on', now ? 0 : 6); } const tries = own.done.includes('linden-tries'); if (tries && !tried && !now) p.power?.set('linden', 'tooMuch', 5); tried = tries;
  }
  const lit: Partial<PowerSave> = { quarters: { spital: 'on', linden: 'off', sonnwend: 'off', west: 'off', mitte: 'off' }, house: 'generator' }, day = { winter: 'morning', summer: 'morning' } as const;
  const spots: Record<ForenoonSpot, Point> = { hall: site.world(...IN_HALL), desk: site.world(...DESK), kitchen: site.world(-5.0, -4.6), door: before(1.3), yard: site.world(...YARD) };
  return createStage3(p, (api) => (story = createForenoon(api)), {
    spots, begin: { ...site.world(2.2, -2.4), yaw: site.yaw }, weather: { winter: 'cloudy', summer: 'clear' },
    light: { 'forenoon-low': day, 'forenoon-why': day, 'forenoon-note': day, 'forenoon-tell': day, 'forenoon-cooker': day, 'forenoon-call': day, 'forenoon-again': day, 'forenoon-early': day, 'forenoon-light': day, 'forenoon-send': day, 'forenoon-way': day, 'forenoon-door': day, 'forenoon-back': day, 'forenoon-cloths': day },
    power: { 'forenoon-send': lit, 'forenoon-way': lit, 'forenoon-door': lit, 'forenoon-back': lit, 'forenoon-cloths': lit }, // in 'forenoon-light' it comes on while the player listens
    /** The state of the story comes only after this, so everybody is put in his place with the first update. */
    enter() { for (const id of [...here.keys()]) put(id, null); fresh = true; cut = false; reached = null; hung = ''; waiting = 0; glance = 0; },
    leave() { for (const id of [...here.keys()]) put(id, null); plan?.(null); cooker?.show(false); cloths?.show([], 0); hung = ''; },
    ready: () => !fresh && !cut && !missing().length,
    update(dt) {
      if (fresh) { settle(); show(0, true); fresh = false; return; } travel(); if (!cut) arrange(dt); show(dt, false); look(dt);
      for (const [id, h] of here) { people?.setHidden(id, indoors(h.stand) ? !site.view.rooms : !site.view.outdoors); if (h.phase === 'here' && h.stand.on) { const q = spot(h.stand); people?.face(id, Math.atan2(player.pos.x - q.x, player.pos.z - q.z)); } }
      people?.setAway([...(here.has('kofler') ? ['police1'] : []), ...(here.has('jakob-out') ? ['jakob'] : [])]); // each of them is in one place only
    },
  });
}
