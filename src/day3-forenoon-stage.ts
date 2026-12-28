// Day three, section 2, late morning, "Noch einmal", in the world. The story is story/day3-forenoon.ts, what all sections share is day3-stage.ts.
// PLACEHOLDER: the player stands at the radio desk; nobody and nothing of the script is there yet.
import { createStage3, type Parts3 } from './day3-stage.ts';
import { createForenoon } from './story/day3-forenoon.ts';

export function createForenoonStage(p: Parts3) {
  const { site } = p;
  return createStage3(p, createForenoon, {
    spots: { desk: site.world(2.2, -3.5) }, begin: { ...site.world(2.2, -2.4), yaw: site.yaw },
    weather: { winter: 'cloudy', summer: 'clear' }, light: { 'forenoon-call': { winter: 'morning', summer: 'morning' } },
  });
}
