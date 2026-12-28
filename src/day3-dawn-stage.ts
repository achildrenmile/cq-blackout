// Day three, section 1, early morning, "Es leuchtet", in the world. The story is story/day3-dawn.ts, what all sections share is day3-stage.ts.
// PLACEHOLDER: the player stands at the radio desk; nobody and nothing of the script is there yet.
import { createStage3, type Parts3 } from './day3-stage.ts';
import { createDawn } from './story/day3-dawn.ts';

export function createDawnStage(p: Parts3) {
  const { site } = p;
  return createStage3(p, createDawn, {
    spots: { desk: site.world(2.2, -3.5) }, begin: { ...site.world(2.2, -2.4), yaw: site.yaw },
    weather: { winter: 'clear', summer: 'clear' }, light: { 'dawn-glow': { winter: 'night', summer: 'night' } },
  });
}
