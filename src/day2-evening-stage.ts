// The evening of day two in the world: the player sits at the radio desk, Gerti beside him, the node on the hill works. The story itself is story/day2-evening.ts; main.ts only asks here. Snow in the door, the people of the Stollenweg and the swinging lamp are not built yet (docs/day2/evening-script.md).
import { PLACES } from './world/places.ts';
import { createEvening, type SavedEvening } from './story/day2-evening.ts';
import type { EveningMemory } from './story/day2-evening-memory.ts';
import { createSheet } from './ui/day2-sheet.ts';
import type { Bus } from './core/bus.ts';
import type { Player } from './core/player.ts';
import type { Asides } from './story/asides.ts';
import type { createNetwork } from './radio/network.ts';
import type { People } from './people/people.ts';
import type { Offer, Life } from './world/interior-life.ts';
import type { Site } from './world/site.ts';
import type { Sky } from './world/sky.ts';

export type EveningParts = {
  bus: Bus; /** The element of the interface, for the list. */ root: HTMLElement; site: Site; people: People | undefined; life: Life; player: Player; net: ReturnType<typeof createNetwork>; sky: Sky; asides: Asides;
  /** Tells the network where the player is. */ body(): void;
  /** What the sections before have left behind. Asked when the evening begins. */ memory(): EveningMemory;
};
export type EveningStage = ReturnType<typeof createEveningStage>;
// Site coordinates: the player before the desk where Jakob sits, and Gerti beside him, where Vera stood in the morning.
const DESK: [number, number] = [2.2, -3.5], GERTI_AT: [number, number] = [3.02, -4.3];

export function createEveningStage(p: EveningParts) {
  const { bus, site, people, player, net, sky } = p, node = PLACES.kogel; createSheet(bus, p.root); p.life.knows('Gerti', 'gerti');
  const story = createEvening({ bus, route: (mode, [a, b]) => { p.body(); return net.route(a, b, mode); } });
  const begin = () => { const d = site.world(...DESK); player.place(d.x, d.z, site.yaw); };
  function scene() {
    people?.remove('vera'); people?.remove('gerti'); people?.spawn({ id: 'gerti', role: 'resident', model: 'woman2', look: { face: 1 }, ...site.world(...GERTI_AT), facing: site.yaw, room: [1.0, 0.87, 0.69] });
    net.removeNode('kogel'); net.addNode({ id: 'kogel', x: node.x, z: node.z, h: 3, modes: ['mesh'] }); site.placeNode(node.x, node.z, Math.atan2(site.front.x - node.x, site.front.z - node.z)); site.growNode(1); site.nodeState('off', 0); sky.dawn = 0;
  }
  return {
    story, begin, get linked() { return true; },
    start() { scene(); begin(); story.start(p.memory()); },
    restore(save: SavedEvening) { scene(); return story.restore(save); },
    focus: (own: Offer): Offer => (own && ['in:board', 'in:phones'].includes(own[0]) ? own : null),
    update(dt: number) { p.asides.update(dt); p.root.toggleAttribute('data-night', story.state === 'finish'); people?.setHidden('gerti', !site.view.rooms); },
    /** The page at the end is saved too: it goes when the player leaves it. */
    save: () => story.snapshot(),
  };
}
