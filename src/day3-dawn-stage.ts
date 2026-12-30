// Day three, section 1, early morning, "Es leuchtet", in the world: who stands where, the light in the whole town, the reel at the gate, the bang. The story is story/day3-dawn.ts, what all sections share is day3-stage.ts.
// The people in blankets, the apron, the notice and Paul's sheet: day3-dawn-folk.ts.
import { sees } from './day2-stage.ts';
import { createFolk, embrace, handful, type Folk, type Wrapped } from './day3-dawn-folk.ts';
import { CAST } from './people/day2-cast.ts';
import { CAST3 } from './people/day3-cast.ts';
import { createReel, type Reel } from './day3-dawn-reel.ts';
import { createStage3, type Parts3 } from './day3-stage.ts';
import { TEXT } from './story/day3-dawn-content.ts';
import { createDawn, TIME, type DawnSpot, type DawnState } from './story/day3-dawn.ts';
import { createSheet } from './ui/day2-sheet.ts';
import { climate } from './core/climate.ts';
import { air } from './core/weather.ts';
import type { SoundName } from './audio/day2-sounds.ts';
import type { Look } from './people/looks.ts';
import type { Spawn } from './people/people.ts';
import type { Stand } from './world/day2-world.ts';
import { lineLeft, through } from './world/day3-glow.ts';
import { GATE_LAMP } from './world/day3-lamps.ts';

const HALL: Spawn['room'] = [1.0, 0.87, 0.69], BED: Spawn['room'] = [0.5, 0.42, 0.34]; // light on somebody at the desk, and at the beds
type At = readonly [number, number];
// Site coordinates. The reel hangs on the low house across the street, its wall looks at the yard.
const AT: Record<DawnSpot, At> = { bed: [5.55, -4.35], yard: [6.6, 8.0], jakob: [7.1, 9.6], toni: [5.4, 10.4], desk: [2.2, -3.5], boss: [1.6, 8.6], late: [4.3, 23.6], reel: [5.9, 22.6] };
const WALL: At = [6.72, 23.33], AWAY: At = [-0.74, -0.67], IN_YARD: At = [8.8, 7.2], AT_GATE: At = [3.87, 20.7], GATE_VIEW: At = [5.9, 25.7], PAUL: At = [2.3, 9.6], TONI_IN: At = [3.75, -2.75]; // on the far side of the desk: whoever comes in from the door sees Jakob
// After the cut he stands in the street, less than four metres from the reel and in reach of its plugs: the reel to his right, the lamp at the gate and the way up the hill to his left.
/** People in blankets in the yard, all looking west, and an hour later in the street and at the fence: there each two in a row belong together. The first ones are enough for a weak phone. */
const WEST = -0.963 /* west on the map, as an angle of the yard */, GAZE = [0.05, -0.12, 0.1, 0, -0.08, 0.14, -0.04, 0.09], IN_BLANKETS: At[] = [[3.9, 11.6], [3.0, 12.1], [0.9, 11.6], [0.0, 10.9], [-1.2, 11.9], [-2.2, 10.9], [-2.9, 8.2], [-3.7, 8.9]];
const PAIRS: At[] = [[2.2, 26.0], [3.2, 26.4], [3.1, 30.0], [4.1, 30.4], [-0.1, 19.0], [0.8, 18.5], [6.2, 17.8], [7.1, 17.4]];
/** Who is under the blankets: nobody looks like his neighbour, and two of a pair least of all. tall: against the others. */
const WRAPPED: { model: string; look: Look; tall: number }[] = [
  { model: 'woman1', look: { face: 3 }, tall: 0.96 }, { model: 'man1', look: { face: 4 }, tall: 1.02 }, { model: 'man2', look: { face: 2 }, tall: 1.03 }, { model: 'woman2', look: { face: 4 }, tall: 0.95 },
  { model: 'man3', look: { face: 3 }, tall: 1.0 }, { model: 'woman1', look: { face: 1 }, tall: 0.94 }, { model: 'woman2', look: { face: 5 }, tall: 0.97 }, { model: 'man4', look: { face: 1 }, tall: 1.04 },
], wrappedId = (i: number) => `d3w:${i}`;
/** Those who stand in the yard on every day (world/scene.ts), without the helpers and the police. */
const NEIGHBOURS = ['q1', 'q2', 'q3', 'q4', 'q5', 'f1', 'f2', 'f3', 'w1', 'w2', 'c1', 'c2'], LOOK_WEST: DawnState[] = ['dawn-glow', 'dawn-learn', 'dawn-note'];
/** In summer nobody needs a blanket at half past three in the morning: they stand there without. */
const warm = () => climate.season === 'summer';
const PATIENCE = 2.5, VEIL = 1.6; // as at midday: seconds until somebody comes behind a cut; how long that takes
/** Seconds until the light is up the hill, it begins with the lamp at the gate. */
const RUN = 8, ALL = { quarters: { mitte: 'on', sonnwend: 'on', linden: 'on', spital: 'on', west: 'on' }, house: 'generator' } as const;
const NIGHT = { winter: 'night', spring: 'night', summer: 'night', autumn: 'night' } as const;
type Who = 'gerti' | 'jakob-out' | 'toni' | 'brandstaetter' | 'paul';
const EVERYBODY: Who[] = ['gerti', 'jakob-out', 'toni', 'brandstaetter', 'paul'], OUT_WITH_JAKOB: DawnState[] = ['dawn-glow', 'dawn-learn', 'dawn-note'], AT_DESK: DawnState[] = ['dawn-sort', 'dawn-ask'], LATER: DawnState[] = ['dawn-later', 'dawn-light', 'dawn-plugs', 'dawn-dark'];

export function createDawnStage(p: Parts3) {
  const { bus, site, people, life, player, sky, stage } = p, state = () => scene3.story.state as DawnState, spot = (id: DawnSpot) => site.world(...AT[id]);
  if (p.root) createSheet(bus, p.root); /* none in the cardboard world */ for (const [name, id] of [['Gerti', 'gerti'], ['Toni', 'toni'], ['Brandstätter', 'brandstaetter']]) life.knows(name, id);
  const here = new Map<Who, Stand>(); let fresh = true, waiting = 0, veil = 0, was: DawnState | null = null, run = 0, reel: Reel | null = null, folk: Folk | null = null, time = 0, stood: 'yard' | 'street' | null = null, hugging = false, settled = 0, spared = 0; const rest = new Map<string, number>(), tall = new Map<string, number>();
  /** Sounds that are not made yet are asked for by the name they will have; the soundboard ignores what it does not know. */
  const play = (name: string, level = 1, at?: DawnSpot) => bus.emit('sound:play', { name: name as SoundName, level, ...(at ? { at: spot(at) } : {}) });

  // ---- people -----------------------------------------------------------
  function wanted(who: Who): Stand | null {
    const s = state(); switch (who) {
      case 'gerti': return s === 'dawn-wake' ? { at: AT.bed, room: BED } : { at: LATER.includes(s) ? AT.late : AT.yard };
      case 'jakob-out': return OUT_WITH_JAKOB.includes(s) ? { at: AT.jakob } : null; // otherwise he sits at the desk, as always
      case 'toni': return s === 'dawn-wake' || s === 'dawn-glow' || s === 'dawn-learn' ? null : AT_DESK.includes(s) ? { at: TONI_IN, to: AT.desk, room: HALL } : { at: AT.toni, to: AT.yard };
      case 'brandstaetter': return ['dawn-ask', 'dawn-tell', 'dawn-wait'].includes(s) ? { at: AT.boss, to: AT.yard } : null;
      case 'paul': return ['dawn-ask', 'dawn-tell', 'dawn-wait'].includes(s) ? { at: PAUL, to: AT.yard } : null;
    }
  }
  const same = (a?: Stand | null, b?: Stand | null) => String(a?.at) === String(b?.at), open = () => EVERYBODY.filter((who) => !same(here.get(who), wanted(who)));
  /** What somebody has in his hands. */
  const holds = (who: Who, room: Spawn['room']) => (who === 'toni' ? handful('notice', room) : who === 'paul' ? handful('paul') : who === 'gerti' && LATER.includes(state()) && !warm() ? handful('blanket') : null);
  const DRESS: Record<Exclude<Who, 'brandstaetter'>, () => Pick<Spawn, 'role' | 'model' | 'look' | 'scale'>> = { gerti: () => ({ role: 'resident', model: 'woman2', look: { face: 1 } }), 'jakob-out': () => ({ role: 'helper' }), toni: () => CAST.toni, paul: CAST3.paul };
  function put(who: Who, stand: Stand | null) {
    if (stand) here.set(who, stand); else here.delete(who); if (who === 'brandstaetter') { p.more?.put(who, stand); return; }
    if (who === 'jakob-out') { life.stands('Jakob', stand ? who : 'jakob'); } if (!stand) { people?.remove(who); return; }
    const q = site.world(...stand.at!), to = stand.to && site.world(...stand.to), load = holds(who, stand.room);
    people?.spawn({ id: who, ...DRESS[who](), ...q, facing: to ? Math.atan2(to.x - q.x, to.z - q.z) : site.yaw, ...(stand.room ? { room: stand.room } : {}), ...(load ? { load } : {}) }); if (load) people?.setAction(who, 'carry');
  }
  const settle = () => { for (const who of open()) put(who, wanted(who)); gather(); waiting = 0; fresh = false; };
  const seen = (who: Who) => [here.get(who)?.at, wanted(who)?.at, ...(who === 'jakob-out' ? [[2.2, -4.28] as const] : [])].some((at) => at && sees(p, at));
  /** Nobody appears or vanishes before the player's eyes: it waits until he looks away, and if he does not, it happens behind a short cut. */
  function arrange(dt: number) {
    if (fresh) { settle(); return; } if (veil > 0) { veil -= dt; return; } const still = open().filter((who) => { if (seen(who)) return true; put(who, wanted(who)); return false; }); if (!still.length) { waiting = 0; return; }
    if ((waiting += dt) < PATIENCE || p.blocked() || p.asides.busy) return; veil = VEIL; p.fade(TEXT.soon, settle);
  }

  // ---- blankets ---------------------------------------------------------
  const inYard = (id: string) => { const q = people?.position(id); if (!q) return null; const l = site.local(q.x, q.z); return { x: l.x, y: q.y - site.group.position.y, z: l.z, facing: q.facing - site.yaw }; };
  const small = () => !people?.position('q2'); // a weak phone has fewer people in the yard to begin with
  const cheers = () => { const s = state(); return (s === 'dawn-light' && run > TIME.hush + 0.6) || s === 'dawn-plugs' || s === 'dawn-dark'; };
  /** Who stands under the blankets, first in the yard, then in the street. Only while the picture is dark. */
  function gather() {
    const where = LATER.includes(state()) ? 'street' : 'yard'; if (stood === where) return; scatter(); stood = where; settled = time + 3; const list = (where === 'street' ? PAIRS : IN_BLANKETS).slice(0, small() ? 4 : 8).map(([x, z], i): Wrapped => ({ x, z, look: where === 'street' ? GAZE[i] * 3 : WEST + GAZE[i] })); hugging = where === 'street' && cheers();
    list.forEach((w, i) => { const id = wrappedId(i), { model, look, tall: scale } = WRAPPED[i], at = hugging ? embrace(w, list[i ^ 1]) : w; people?.spawn({ id, role: 'patrol', model, look, scale, ...site.world(at.x, at.z), facing: site.yaw + at.look }); people?.setPose(id, hugging ? 'warm' : 'fold'); people?.lookAt(id, !hugging && i % 3 === 1); }); // most look west, a few turn round to whoever comes
  }
  function scatter() { WRAPPED.forEach((_, i) => { people?.remove(wrappedId(i)); tall.delete(wrappedId(i)); }); stood = null; hugging = false; }
  /** Each two in a row take the last step and have each other in their arms. */
  function hug() {
    hugging = true; PAIRS.forEach(([x, z], i) => { const id = wrappedId(i); if (!people?.position(id)) return; const [bx, bz] = PAIRS[i ^ 1], to = embrace({ x, z, look: 0 }, { x: bx, z: bz, look: 0 }), q = site.world(to.x, to.z); people.lookAt(id, false); people.setPose(id, 'warm'); people.walkTo(id, q.x, q.z, () => people.face(id, site.yaw + to.look)); });
  }
  function wrap(dt: number) {
    const s = state(), west = LOOK_WEST.includes(s), later = LATER.includes(s); for (const id of NEIGHBOURS) { const q = people?.position(id); if (!q) continue; if (west) { if (!rest.has(id)) rest.set(id, q.facing); people!.face(id, -Math.PI / 2); } else if (rest.has(id)) { people!.face(id, rest.get(id)!); rest.delete(id); } }
    if (!folk) return; time += dt; folk.see(site.view.outdoors || (here.has('toni') && !!here.get('toni')!.room && site.view.rooms)); folk.capes.visible = site.view.outdoors && !warm(); if (stood === 'street' && !hugging && cheers()) hug();
    const wrapped = WRAPPED.map((_, i) => wrappedId(i)).filter((id) => people?.position(id)), crowd = [...wrapped, ...NEIGHBOURS]; if (crowd.length !== spared) { spared = crowd.length; people?.spare(crowd); } /* those who only stand there cost a weak phone less */ if (site.view.outdoors && site.inside < 0.02) for (const id of wrapped) { const q = people!.position(id)!, dx = player.pos.x - q.x, dz = player.pos.z - q.z, d = Math.hypot(dx, dz); if (d < 0.6) player.nudge(dx / (d || 1), dz / (d || 1), 0.6 - d); } // nobody walks through them
    const covered = [...crowd, ...(here.has('gerti') && !here.get('gerti')!.room && !later ? ['gerti'] : [])]; folk.cover(covered.flatMap((id) => { const b = inYard(id); if (!b) return []; if (time < 3 || time < settled || !tall.has(id)) { const e = people!.eyes(id); if (e) tall.set(id, e.y - site.group.position.y - b.y); } return [{ ...b, eyes: tall.get(id) ?? 1.7 }]; }));
    const t = here.get('toni'); folk.tie(t && (t.room ? site.view.rooms : site.view.outdoors) ? inYard('toni') : null, t?.room ?? null);
  }

  // ---- light ------------------------------------------------------------
  function turn(s: DawnState, anew: boolean) {
    if (s === 'dawn-light') { run = anew ? 99 : 0; p.power?.set('all', 'on', anew ? 0 : RUN, GATE_LAMP); if (anew) roar(); } else if (s === 'dawn-plugs') { p.power?.set('all', 'on', 0); if (anew) roar(); }
    else if (s === 'dawn-dark') { bus.emit('sound:stop', {}); p.power?.set('all', 'off'); p.power?.relief(null); if (!anew) { play('grid-bang', 0.8); play('vacuum-stops', 0.5, 'late'); } }
  }
  /** The shine behind the ridge; an hour later the sky beside it is no longer black, and nobody looks up. From spring to autumn the first pale line stands in the east, if the sky is clear. */
  function sky3(s: DawnState | null) { if (!p.power) return; const late = !!s && LATER.includes(s); p.power.ridge = s ? (late ? 0.35 : 1) * through(air.fog) : 0; p.power.dawn = s && climate.season !== 'winter' ? (late ? 1 : 0.4) * lineLeft(air) : 0; }
  /** The whole town cheers, and everything runs that was left switched on two days ago. */
  function roar() { play('town-cheers'); play('music-window', 0.6, 'reel'); play('vacuum', 0.5, 'late'); play('washing-machine', 0.4, 'reel'); }
  function light(dt: number) {
    const s = state(); if (s !== was) { turn(s, was === null); was = s; }
    sky3(s); if (s === 'dawn-light') { const before = run; run += dt; if (before < TIME.hush && run >= TIME.hush) roar(); }
    const plugs = s === 'dawn-plugs' || s === 'dawn-dark' ? scene3.result.memory.dawn.plugs : 0;
    if (s === 'dawn-plugs') { p.power?.sag('all', 0.25 + 0.2 * plugs); p.power?.relief(GATE_LAMP, plugs / 3); } // browner with every plug, and the lamp above a shade lighter
    if (!reel) return; reel.see(site.view.outdoors); const on = s === 'dawn-plugs' ? 0.62 + 0.13 * plugs : s === 'dawn-light' ? Math.min(1, 3 * (p.power?.lit('mitte') ?? 0)) : 0;
    reel.show(plugs, on); stage.glow(on > 0.02 ? { ...reel.lamp(), k: 1.4 * on } : null);
  }

  const scene3 = createStage3(p, (api) => createDawn({
    ...api, cut: (text, change) => { veil = VEIL; p.fade(text, () => { const before = state(); change(); const s = state(); if (s === before) return; settle(); const gate = s === 'dawn-later', from = site.world(...(gate ? AT_GATE : IN_YARD)), to = gate ? site.world(...GATE_VIEW) : { x: from.x - 10, z: from.z }; /* west */ player.place(from.x, from.z, Math.atan2(from.x - to.x, from.z - to.z)); sky.ask('night', 0); }); },
  }), {
    spots: Object.fromEntries((Object.keys(AT) as DawnSpot[]).map((id) => [id, spot(id)])) as Record<DawnSpot, { x: number; z: number }>,
    begin: { ...site.world(4.1, -3.2), yaw: site.yaw - 0.9 }, sight: () => 0.5,
    light: { 'dawn-wake': NIGHT, 'dawn-glow': NIGHT, 'dawn-learn': NIGHT, 'dawn-note': NIGHT, 'dawn-sort': NIGHT, 'dawn-ask': NIGHT, 'dawn-tell': NIGHT, 'dawn-wait': NIGHT, 'dawn-later': NIGHT, 'dawn-light': NIGHT, 'dawn-plugs': NIGHT, 'dawn-dark': NIGHT }, power: { 'dawn-light': ALL, 'dawn-plugs': ALL },
    enter() { for (const who of [...here.keys()]) put(who, null); fresh = true; was = null; waiting = veil = 0; scatter(); rest.clear(); tall.clear(); time = 0; if (site.group && !folk) folk = createFolk(site.group); if (site.group && !reel) { const w = site.world(...WALL); reel = createReel(site.group, { x: WALL[0], y: p.heightAt(w.x, w.z) - site.group.position.y, z: WALL[1] }, Math.atan2(...AWAY)); } },
    leave() { scatter(); people?.spare(null); spared = 0; for (const who of [...here.keys()]) put(who, null); for (const [id, facing] of rest) people?.face(id, facing); rest.clear(); reel?.remove(); folk?.remove(); reel = folk = null; was = null; sky3(null); p.power?.relief(null); bus.emit('sheet', null); },
    ready: () => !fresh && veil <= 0 && !open().length,
    update(dt) {
      arrange(dt); wrap(dt); light(dt); people?.setAway(here.has('jakob-out') ? ['jakob'] : []); // he is in one place only
      for (const [who, stand] of here) { if (who !== 'brandstaetter') people?.setHidden(who, stand.room ? !site.view.rooms : !site.view.outdoors); const at = people?.position(who); if (at && Math.hypot(at.x - player.pos.x, at.z - player.pos.z) < 6) people!.face(who, Math.atan2(player.pos.x - at.x, player.pos.z - at.z)); }
    },
  });
  return scene3;
}
