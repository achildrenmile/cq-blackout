// The evening of day two in the world: the player sits at the radio desk, Gerti beside him, the node on the hill works. Who comes and goes in the hall, how dark it is and how hard it snows or rains follows the scene. The story itself is story/day2-evening.ts; main.ts only asks here.
// The fourteen of the Stollenweg, their lanterns, the dog, the cake and the swinging lamp are only told: fourteen figures more in one room would cost a phone too much (docs/day2/evening-script.md).
import { bySeason, type BySeason } from './core/climate.ts';
import { DIALOGS } from './story/day2-evening-content.ts';
import { EVENING_STATES, createEvening, type SavedEvening } from './story/day2-evening.ts';
import type { EveningState } from './core/events.ts';
import type { Day2Memory, Handed } from './story/day2-memory.ts';
import { hillWorks, sees, type Parts } from './day2-stage.ts';
import { createSheet } from './ui/day2-sheet.ts';
import { STOPS, type StormName } from './world/day2-ground.ts';
import type { LightName } from './world/day2-light.ts';
import type { Offer } from './world/interior-life.ts';
import { DAY3 } from './core/flags.ts';
import { ONWARD } from './story/day3-content.ts';
import type { Spawn } from './people/people.ts';
import type { Stand } from './world/day2-world.ts';
import type { Who } from './people/day2-cast.ts';

export type EveningParts = Parts & { /** The element of the interface, for the list. */ root: HTMLElement };
// Site coordinates: the player before the desk where Jakob sits, and Gerti beside him, where Vera stood in the morning.
const DESK: [number, number] = [2.2, -3.5], GERTI_AT: [number, number] = [3.02, -4.3], HALL: Spawn['room'] = [1.0, 0.87, 0.69];
/** Every scene: its light when it gets dark early, in winter and autumn, and late, in spring and summer, and how hard the storm is. */
const AIR: Record<EveningState, [early: LightName, late: LightName, storm: StormName]> = {
  storm: ['dusk', 'gather', 'first'], order: ['dusk', 'gather', 'first'], list: ['dusk', 'dusk', 'strong'], door: ['night', 'dusk', 'heavy'], count: ['night', 'night', 'heavy'], quiet: ['night', 'night', 'strong'], late: ['night', 'night', 'after'], finish: ['night', 'night', 'after'],
};
const LATE: BySeason<boolean> = { winter: false, spring: true, summer: true, autumn: false };
/** From this scene on the brook is high and brown: in spring it is the reason why the houses are cleared. */
const FLOOD: BySeason<EveningState | null> = { winter: null, spring: 'door', summer: 'count', autumn: null };
const at = (x: number, z: number, more: Omit<Stand, 'at' | 'room'> = {}): Stand => ({ at: [x, z], room: HALL, to: DESK, ...more });
const ENTRY = [0.05, -0.8] as const, BOSS = at(0.9, -2.6), KOFLER = at(1.5, -1.8), PETEK = at(-0.6, -1.4, { pose: 'cup' }), NIGHT = { petek: PETEK, kofler: at(1.0, -2.5), rudi: at(2.35, -0.76, { sit: 0.45, to: [2.35, -3] }), toni: at(-3.1, -2.4, { to: [-2, -3.4] }), niko: at(-2.0, -3.4, { to: [-3.1, -2.4] }) };
/** Who is in the hall beside those who are always there. Upstairs in the Stollenweg nobody is seen. */
const HERE: Record<EveningState, Partial<Record<Who, Stand>>> = { storm: { brandstaetter: BOSS, kofler: KOFLER }, order: { brandstaetter: BOSS, kofler: KOFLER }, list: {}, door: {}, count: {}, quiet: { brandstaetter: BOSS, petek: PETEK }, late: NIGHT, finish: NIGHT };
/** Between these scenes and the ones before lie an hour or two: a cut, not a walk. */
const CUTS: EveningState[] = ['door', 'quiet', 'late'], RISE = 900; // milliseconds until the picture is back
const ALL: Who[] = ['brandstaetter', 'kofler', 'petek', 'rudi', 'toni', 'niko'];

export function createEveningStage(p: EveningParts) {
  const { bus, site, people, player, net, sky, more } = p; createSheet(bus, p.root); for (const [name, id] of [['Gerti', 'gerti'], ['Brandstätter', 'brandstaetter'], ['Rudi', 'rudi'], ['Petek', 'petek'], ['Toni', 'toni'], ['Niko', 'niko']]) p.life.knows(name, id);
  const story = createEvening({ bus, ...(DAY3 ? { onward: ONWARD } : {}), route: (mode, [a, b]) => { p.body(); return net.route(a, b, mode); }, playerPos: () => ({ x: player.pos.x, z: player.pos.z, yaw: player.yaw }), desk: () => site.world(...DESK), busy: () => p.blocked() || p.asides.busy, speaks: p.speaks });
  const begin = (look?: readonly [number, number]) => { const d = site.world(...DESK), q = look && site.world(...look); player.place(d.x, d.z, q ? Math.atan2(d.x - q.x, d.z - q.z) : site.yaw); }, now = new Map<Who, Stand>(); let truck = false, last: EveningState = 'storm';
  /** Brings and takes away whoever belongs to the scene. unseen: only where the player does not look. */
  function folk(unseen: boolean) {
    if (!more) return; const s = story.state, hidden = (o?: Stand) => !unseen || !o?.at || !sees(p, o.at);
    for (const who of ALL) { const was = now.get(who), next = HERE[s][who]; if (was === next || !hidden(was) || !hidden(next)) continue; more.put(who, next ?? null); if (next) now.set(who, next); else now.delete(who); }
    const early = s === 'storm' || s === 'order', home = s === 'quiet' || s === 'late' || s === 'finish', clear = (kind: 'tank' | 'fire') => !unseen || !sees(p, STOPS[kind].at);
    if (early || home) { if (!more.crew.here && clear('fire')) more.crew.park(); } else if (more.crew.here && !more.crew.moves) { if (unseen) more.crew.leave(); else more.crew.gone(); } // up to the Stollenweg and home again
    if ((truck || home) && !more.truck.here && clear('tank')) more.truck.park(); // Frau Resch sits in front
  }
  function air(seconds?: number) { const [early, late, storm] = AIR[story.state], from = bySeason(FLOOD); sky.ask(bySeason(LATE) ? late : early, seconds); more?.storm.ask(storm, seconds === 0); more?.brook.flood(from && EVENING_STATES.indexOf(story.state) >= EVENING_STATES.indexOf(from) ? 1 : 0); }
  function scene() {
    people?.remove('gerti'); people?.spawn({ id: 'gerti', role: 'resident', model: 'woman2', look: { face: 1 }, ...site.world(...GERTI_AT), facing: site.yaw, room: HALL });
    hillWorks(p); p.life.stands('Kofler', 'kofler'); now.clear(); truck = false; last = 'storm';
  }
  /** Brandstätter comes in from the snow while the others already have their tea. */
  function comesIn() { const [b, d] = [BOSS.at!, DESK].map(([x, z]) => site.world(x, z)); more?.put('brandstaetter', { ...BOSS, at: ENTRY }); people?.walkTo('brandstaetter', b.x, b.z, () => people.face('brandstaetter', Math.atan2(d.x - b.x, d.z - b.z))); }
  /** One frame, and everybody is where he belongs; the picture comes out of the dark. */
  function dark() { folk(false); const veil = document.createElement('div'); veil.className = 'd2e-dark'; p.root.prepend(veil); setTimeout(() => veil.remove(), RISE); }
  /** Hours later: the player stands at his desk again and looks to the door and the others, before somebody speaks. */
  function cut() {
    begin(last === 'door' ? ENTRY : [0.5, -1.7]); air(0); dark(); if (last === 'quiet') comesIn();
  }
  bus.on('objective', () => { if (story.state === last) return; last = story.state; if (CUTS.includes(last)) cut(); else if (last === 'list') { folk(true); if (now.size) dark(); /* they leave for the Stollenweg, also under his eyes */ } });
  bus.on('dialog', ({ speaker, choices }) => {
    const is = (id: 'rudiHere' | 'rumble') => speaker === DIALOGS[id].speaker && choices[0]?.label === DIALOGS[id].choices![0].label;
    if (is('rudiHere')) truck = true; if (is('rumble')) more?.storm.rumble(player.pos); // the same moment as its sound, audio/day2-cues.ts
  });
  return {
    story, linked: true, get result() { return story.result; }, get log() { return story.log; }, rows: story.rows,
    leave() { p.root.removeAttribute('data-night'); people?.remove('gerti'); now.clear(); },
    start(memory: Day2Memory, handed: Handed | null) { scene(); begin(); story.start(memory, handed); air(0); folk(false); },
    restore(save: SavedEvening) { scene(); const ok = story.restore(save); if (ok) { const { state, tried, call } = story.snapshot(); truck = state === 'count' && !!tried?.includes('rudi') && call !== 'rudi'; /* Rudi has answered: he is here */ air(0); folk(false); } return ok; },
    focus: (own: Offer): Offer => (own && ['in:board', 'in:phones'].includes(own[0]) ? own : null),
    update(dt: number) {
      air(); folk(true); p.asides.update(dt); p.root.toggleAttribute('data-night', story.state === 'finish'); people?.setHidden('gerti', !site.view.rooms); people?.setAway(['vera', 'police1']); // Frau Kofler is in the hall, and later up at the Stollenweg
    },
    /** The page at the end is saved too: it goes when the player leaves it. */
    save: () => story.snapshot(),
  };
}
