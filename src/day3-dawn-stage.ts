// Day three, section 1, early morning, "Es leuchtet", in the world: who stands where, the light in the whole town, the reel at the gate, the bang. The story is story/day3-dawn.ts, what all sections share is day3-stage.ts.
// The twenty people in blankets and the glow behind the mountain are not there yet: day three has no crowd and no light behind the ridge.
import { sees } from './day2-stage.ts';
import { createReel, type Reel } from './day3-dawn-reel.ts';
import { createStage3, type Parts3 } from './day3-stage.ts';
import { TEXT } from './story/day3-dawn-content.ts';
import { createDawn, TIME, type DawnSpot, type DawnState } from './story/day3-dawn.ts';
import { createSheet } from './ui/day2-sheet.ts';
import type { SoundName } from './audio/day2-sounds.ts';
import type { Spawn } from './people/people.ts';
import type { Stand } from './world/day2-world.ts';
import type { Quarter } from './world/day3-quarters.ts';

const HALL: Spawn['room'] = [1.0, 0.87, 0.69], BED: Spawn['room'] = [0.5, 0.42, 0.34]; // light on somebody at the desk, and at the beds
type At = readonly [number, number];
// Site coordinates. The reel hangs on the low house across the street, its wall looks at the yard.
const AT: Record<DawnSpot, At> = { bed: [5.55, -4.35], yard: [6.6, 8.0], jakob: [7.1, 9.6], toni: [5.4, 10.4], desk: [2.2, -3.5], boss: [1.6, 8.6], late: [7.0, 14.4], reel: [5.9, 22.6] };
const WALL: At = [6.72, 23.33], AWAY: At = [-0.74, -0.67], IN_YARD: At = [8.8, 7.2], AT_GATE: At = [7.6, 11.6], TONI_IN: At = [0.9, -2.6];
const PATIENCE = 2.5, VEIL = 1.6; // as at midday: seconds until somebody comes behind a cut; how long that takes
/** The light runs through the town: from the gate up the hill. [seconds after the first lamp, seconds until the last house] */
const RUN: Record<Quarter, [number, number]> = { mitte: [0, 5], sonnwend: [1.4, 5], linden: [2.2, 5], spital: [3, 5], west: [3.8, 6] };
const QUARTERS = Object.keys(RUN) as Quarter[], ALL = { quarters: { mitte: 'on', sonnwend: 'on', linden: 'on', spital: 'on', west: 'on' }, house: 'generator' } as const;
const NIGHT = { winter: 'night', summer: 'night' } as const;
type Who = 'gerti' | 'jakob-out' | 'toni' | 'brandstaetter';
const EVERYBODY: Who[] = ['gerti', 'jakob-out', 'toni', 'brandstaetter'], OUT_WITH_JAKOB: DawnState[] = ['dawn-glow', 'dawn-learn', 'dawn-note'], AT_DESK: DawnState[] = ['dawn-sort', 'dawn-ask'], LATER: DawnState[] = ['dawn-later', 'dawn-light', 'dawn-plugs', 'dawn-dark'];

export function createDawnStage(p: Parts3) {
  const { bus, site, people, life, player, sky, stage } = p, state = () => scene3.story.state as DawnState, spot = (id: DawnSpot) => site.world(...AT[id]);
  if (p.root) createSheet(bus, p.root); /* none in the cardboard world */ for (const [name, id] of [['Gerti', 'gerti'], ['Toni', 'toni'], ['Brandstätter', 'brandstaetter']]) life.knows(name, id);
  const here = new Map<Who, Stand>(); let fresh = true, waiting = 0, veil = 0, was: DawnState | null = null, run = 0, reel: Reel | null = null;
  /** Sounds that are not made yet are asked for by the name they will have; the soundboard ignores what it does not know. */
  const play = (name: string, level = 1, at?: DawnSpot) => bus.emit('sound:play', { name: name as SoundName, level, ...(at ? { at: spot(at) } : {}) });

  // ---- people -----------------------------------------------------------
  function wanted(who: Who): Stand | null {
    const s = state(); switch (who) {
      case 'gerti': return s === 'dawn-wake' ? { at: AT.bed, room: BED } : { at: LATER.includes(s) ? AT.late : AT.yard };
      case 'jakob-out': return OUT_WITH_JAKOB.includes(s) ? { at: AT.jakob } : null; // otherwise he sits at the desk, as always
      case 'toni': return s === 'dawn-wake' || s === 'dawn-glow' || s === 'dawn-learn' ? null : AT_DESK.includes(s) ? { at: TONI_IN, to: AT.desk, room: HALL } : { at: AT.toni, to: AT.yard, action: 'idle' };
      case 'brandstaetter': return ['dawn-ask', 'dawn-tell', 'dawn-wait'].includes(s) ? { at: AT.boss, to: AT.yard } : null;
    }
  }
  const same = (a?: Stand | null, b?: Stand | null) => String(a?.at) === String(b?.at), open = () => EVERYBODY.filter((who) => !same(here.get(who), wanted(who)));
  function put(who: Who, stand: Stand | null) {
    if (stand) here.set(who, stand); else here.delete(who); if (who === 'toni' || who === 'brandstaetter') { p.more?.put(who, stand); return; }
    if (who === 'jakob-out') { life.stands('Jakob', stand ? who : 'jakob'); people?.setHidden('jakob', !!stand); } if (!stand) { people?.remove(who); return; }
    people?.spawn({ id: who, ...(who === 'gerti' ? { role: 'resident', model: 'woman2', look: { face: 1 } } : { role: 'helper' }), ...site.world(...stand.at!), facing: site.yaw, ...(stand.room ? { room: stand.room } : {}) });
  }
  const settle = () => { for (const who of open()) put(who, wanted(who)); waiting = 0; fresh = false; };
  const seen = (who: Who) => [here.get(who)?.at, wanted(who)?.at, ...(who === 'jakob-out' ? [[2.2, -4.28] as const] : [])].some((at) => at && sees(p, at));
  /** Nobody appears or vanishes before the player's eyes: it waits until he looks away, and if he does not, it happens behind a short cut. */
  function arrange(dt: number) {
    if (fresh) { settle(); return; } if (veil > 0) { veil -= dt; return; } const still = open().filter((who) => { if (seen(who)) return true; put(who, wanted(who)); return false; }); if (!still.length) { waiting = 0; return; }
    if ((waiting += dt) < PATIENCE || p.blocked() || p.asides.busy) return; veil = VEIL; p.fade(TEXT.soon, settle);
  }

  // ---- light ------------------------------------------------------------
  /** Seconds the brown light still lasts, from the save, so that it goes on where it was. */
  const left = () => (scene3.story.snapshot() as { timers: { t: number; action: string }[] }).timers.find((t) => t.action === 'bang')?.t ?? TIME.sag;
  function turn(s: DawnState, anew: boolean) {
    if (s === 'dawn-light') { run = anew ? 99 : 0; if (anew) roar(); } else if (s === 'dawn-plugs') { for (const q of QUARTERS) p.power?.set(q, 'tooMuch', Math.max(1, left())); if (anew) roar(); }
    else if (s === 'dawn-dark') { bus.emit('sound:stop', {}); for (const q of QUARTERS) p.power?.set(q, 'off', 0); if (!anew) { play('grid-bang', 0.8); play('vacuum-stops', 0.5, 'late'); } }
  }
  /** The whole town cheers, and everything runs that was left switched on two days ago. */
  function roar() { play('town-cheers'); play('music-window', 0.6, 'reel'); play('vacuum', 0.5, 'late'); play('washing-machine', 0.4, 'reel'); }
  function light(dt: number) {
    const s = state(); if (s !== was) { turn(s, was === null); was = s; }
    if (s === 'dawn-light') { const before = run; run += dt; for (const q of QUARTERS) if (run >= RUN[q][0]) p.power?.set(q, 'on', RUN[q][1]); if (before < TIME.hush && run >= TIME.hush) roar(); }
    if (!reel) return; reel.see(site.view.outdoors); const late = s === 'dawn-plugs' || s === 'dawn-dark', plugs = late ? scene3.result.memory.dawn.plugs : 0, k = p.power?.lit('mitte') ?? 0, on = s === 'dawn-light' || s === 'dawn-plugs' ? Math.min(1, k * (s === 'dawn-plugs' ? 0.8 + 0.22 * plugs : 1)) : 0; // a shade lighter with each plug
    reel.show(plugs, on); stage.glow(on > 0.02 ? { ...reel.lamp(), k: 1.4 * on } : null);
  }

  const scene3 = createStage3(p, (api) => createDawn({
    ...api, cut: (text, change) => { veil = VEIL; p.fade(text, () => { const before = state(); change(); const s = state(); if (s === before) return; settle(); const gate = s === 'dawn-later', from = site.world(...(gate ? AT_GATE : IN_YARD)), to = gate ? spot('reel') : { x: from.x - 10, z: from.z }; /* west */ player.place(from.x, from.z, Math.atan2(from.x - to.x, from.z - to.z)); sky.ask('night', 0); }); },
  }), {
    spots: Object.fromEntries((Object.keys(AT) as DawnSpot[]).map((id) => [id, spot(id)])) as Record<DawnSpot, { x: number; z: number }>,
    begin: { ...site.world(4.1, -3.2), yaw: site.yaw - 0.9 }, weather: { winter: 'clear', summer: 'clear' },
    light: { 'dawn-wake': NIGHT, 'dawn-glow': NIGHT, 'dawn-learn': NIGHT, 'dawn-note': NIGHT, 'dawn-sort': NIGHT, 'dawn-ask': NIGHT, 'dawn-tell': NIGHT, 'dawn-wait': NIGHT, 'dawn-later': NIGHT, 'dawn-light': NIGHT, 'dawn-plugs': NIGHT, 'dawn-dark': NIGHT }, power: { 'dawn-light': ALL, 'dawn-plugs': ALL },
    enter() { for (const who of [...here.keys()]) put(who, null); fresh = true; was = null; waiting = veil = 0; if (site.group && !reel) { const w = site.world(...WALL); reel = createReel(site.group, { x: WALL[0], y: p.heightAt(w.x, w.z) - site.group.position.y, z: WALL[1] }, Math.atan2(...AWAY)); } },
    leave() { for (const who of [...here.keys()]) put(who, null); reel?.remove(); reel = null; was = null; bus.emit('sheet', null); },
    ready: () => !fresh && veil <= 0 && !open().length,
    update(dt) {
      arrange(dt); light(dt); if (here.has('jakob-out')) people?.setHidden('jakob', true); // he is in one place only
      for (const [who, stand] of here) { if (who === 'gerti' || who === 'jakob-out') people?.setHidden(who, stand.room ? !site.view.rooms : !site.view.outdoors); const at = people?.position(who); if (at && Math.hypot(at.x - player.pos.x, at.z - player.pos.z) < 6) people!.face(who, Math.atan2(player.pos.x - at.x, player.pos.z - at.z)); }
    },
  });
  return scene3;
}
