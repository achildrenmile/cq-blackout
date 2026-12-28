// Day three, section 4, evening, "Null", in the world. The story is story/day3-evening.ts, what all sections share is day3-stage.ts.
// PLACEHOLDER: the player stands at the radio desk; nobody and nothing of the script is there yet.
import { createStage3, type Parts3 } from './day3-stage.ts';
import { createEvening3 } from './story/day3-evening.ts';

export function createEvening3Stage(p: Parts3) {
  const { site } = p;
  return createStage3(p, createEvening3, {
    spots: { desk: site.world(2.2, -3.5) }, begin: { ...site.world(2.2, -2.4), yaw: site.yaw },
    weather: { winter: 'clear', summer: 'clear' }, light: { 'evening-zero': { winter: 'night', summer: 'dusk' } },
  });
}
