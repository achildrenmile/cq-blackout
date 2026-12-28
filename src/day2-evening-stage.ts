// The evening of day two in the world: the player sits at the radio desk, Gerti beside him, the node on the hill works. The story itself is story/day2-evening.ts; main.ts only asks here. Snow in the door, the people of the Stollenweg and the swinging lamp are not built yet (docs/day2/evening-script.md).
import { createEvening, type SavedEvening } from './story/day2-evening.ts';
import type { Day2Memory, Handed } from './story/day2-memory.ts';
import { hillWorks, type Parts } from './day2-stage.ts';
import { createSheet } from './ui/day2-sheet.ts';
import type { Offer } from './world/interior-life.ts';
import { DAY3 } from './core/flags.ts';
import { ONWARD } from './story/day3-content.ts';

export type EveningParts = Parts & { /** The element of the interface, for the list. */ root: HTMLElement };
// Site coordinates: the player before the desk where Jakob sits, and Gerti beside him, where Vera stood in the morning.
const DESK: [number, number] = [2.2, -3.5], GERTI_AT: [number, number] = [3.02, -4.3];

export function createEveningStage(p: EveningParts) {
  const { bus, site, people, player, net, sky } = p; createSheet(bus, p.root); p.life.knows('Gerti', 'gerti');
  const story = createEvening({ bus, ...(DAY3 ? { onward: ONWARD } : {}), route: (mode, [a, b]) => { p.body(); return net.route(a, b, mode); }, playerPos: () => ({ x: player.pos.x, z: player.pos.z, yaw: player.yaw }), desk: () => site.world(...DESK), busy: () => p.blocked() || p.asides.busy });
  const begin = () => { const d = site.world(...DESK); player.place(d.x, d.z, site.yaw); };
  function scene() {
    people?.remove('gerti'); people?.spawn({ id: 'gerti', role: 'resident', model: 'woman2', look: { face: 1 }, ...site.world(...GERTI_AT), facing: site.yaw, room: [1.0, 0.87, 0.69] });
    hillWorks(p); p.life.stands('Kofler', 'police1'); sky.dawn = 0;
  }
  return {
    story, linked: true, get result() { return story.result; }, get log() { return story.log; }, rows: story.rows,
    leave() { p.root.removeAttribute('data-night'); people?.remove('gerti'); },
    start(memory: Day2Memory, handed: Handed | null) { scene(); begin(); story.start(memory, handed); },
    restore(save: SavedEvening) { scene(); return story.restore(save); },
    focus: (own: Offer): Offer => (own && ['in:board', 'in:phones'].includes(own[0]) ? own : null),
    update(dt: number) { p.asides.update(dt); p.root.toggleAttribute('data-night', story.state === 'finish'); people?.setHidden('gerti', !site.view.rooms); people?.setHidden('vera', true); },
    /** The page at the end is saved too: it goes when the player leaves it. */
    save: () => story.snapshot(),
  };
}
