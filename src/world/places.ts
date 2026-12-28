// Mission spots. The buildings are ordinary footprints given an invented role.
// Checked with the radio model: from the yard to the dispatch centre about 19 dB are missing, over the hill about 50 dB are left.
export const PLACES = {
  leuchtturm: { id: 'leuchtturm', name: 'Leuchtturm Mitte', x: -1338, z: -62 },
  leitstelle: { id: 'leitstelle', name: 'Leitstelle', x: -1581, z: -3419 },
  kogel: { id: 'kogel', name: 'Föhrenkogel', x: -1427, z: -586 },
};
/** Where Gerti stands: round the corner from the yard. Between the houses she is weak, on the hill clear (test/moments.test.ts). */
export const GERTI = { x: -1280, z: 130 };
/** People who call on the radio: where they stand, and how much the building around them takes (dB). Used by REQUESTS[...].arrives.from. */
export const CALLERS = { sonnwendhof: { x: -1447, z: 58, loss: 42 }, kogelstrasse: { x: -1343, z: -640, loss: 34 }, kogelhof: { x: -1284, z: -568, loss: 36 } };
/** Meetings on the way up (src/story/moments.ts). yaw: where people look; away: the way down to the Leuchtturm. The third is found on the way itself, see woodSpot.
 * The first is so far away that a runner has heard the radio check before; the second stands where the two ways to the hill part. */
export const WAYSIDE = {
  street: [{ x: -1397, z: -269.5, yaw: -.14, away: { x: -.14, z: .99 } }, { x: -1432.5, z: -330, yaw: .6, away: { x: .5, z: .86 } }],
  home: { x: -1394.7, z: -135, yaw: -2.96, away: { x: .18, z: .98 } }, // on the way back: after the talk about the failed generator, and looking towards the hill
};
// No trees here: the yard, the lookout on the hill and the last bend before it, where the shortcut ends.
export const CLEARINGS = [[-1355, -37, 27], [-1430, -600, 19], [-1424, -572, 12], [-1418, -550, 10], [-1408, -520, 7], [-1485, -559, 9]];
/** The Kogelhof (farm.ts) stands in a clearing of the wood; behind the stable the trees begin. */
export const GLADE = [-1636, -497, 20];
// The lookout is one: no tree reaches into the view from the hill down to the lit yard of the Leuchtturm.
const EYE = { x: -1427, y: 81, z: -586 }, YARD = { x: -1353, y: 13, z: -45 }, LONG = Math.hypot(YARD.x - EYE.x, YARD.z - EYE.z), UX = (YARD.x - EYE.x) / LONG, UZ = (YARD.z - EYE.z) / LONG;
/** x, z: where the tree stands; top: height of its tip. */
export function inView(x: number, z: number, top: number) { const dx = x - EYE.x, dz = z - EYE.z, far = dx * UX + dz * UZ, side = Math.abs(dx * UZ - dz * UX); return far > 0 && far < 420 && side < 9 + far * .13 && top > EYE.y + (YARD.y - EYE.y) * far / LONG - 2; }

/** Where people warm themselves, in metres of the yard. The barrel burns at the far end, more than ten metres from both generators and all fuel; in summer it is only a table with a lantern, near the door. */
export const fireAt = (season: string): [number, number] => (season === 'summer' ? [4.2, 8.2] : [-14, 13.3]);
