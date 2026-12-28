// Day three, section 3, afternoon, "Der Zeiger", in the world. The story is story/day3-afternoon.ts, what all sections share is day3-stage.ts.
// PLACEHOLDER: the player stands in the yard; the transformer house will stand in the Schulstraße; nobody and nothing of the script is there yet.
import { createStage3, type Parts3 } from './day3-stage.ts';
import { createAfternoon3 } from './story/day3-afternoon.ts';

export function createAfternoon3Stage(p: Parts3) {
  const { site } = p;
  return createStage3(p, createAfternoon3, {
    spots: { hut: site.world(-4, 9) }, begin: { ...site.world(0.8, 9), yaw: site.yaw + Math.PI / 2 },
    weather: { winter: 'cloudy', summer: 'clear' }, light: { 'afternoon-hold': { winter: 'dusk', summer: 'afternoon' } },
  });
}
