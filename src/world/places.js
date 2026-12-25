// Mission spots. The buildings are ordinary footprints given an invented role.
// Checked with the radio model: from the yard to the dispatch centre about 19 dB are missing, over the hill about 50 dB are left.
export const PLACES = {
  leuchtturm: { id: 'leuchtturm', name: 'Leuchtturm Mitte', x: -1338, z: -62 },
  leitstelle: { id: 'leitstelle', name: 'Leitstelle', x: -1581, z: -3419 },
  kogel: { id: 'kogel', name: 'Föhrenkogel', x: -1430, z: -600 },
};
// No trees here: the yard and the lookout on the hill.
export const CLEARINGS = [[-1355, -37, 27], [-1430, -600, 19], [-1424, -572, 12], [-1418, -550, 10], [-1408, -520, 7]];
// The lookout is one: no tree reaches into the view from the hill down to the lit yard of the Leuchtturm.
const EYE = { x: -1427, y: 81, z: -586 }, YARD = { x: -1353, y: 13, z: -45 }, LONG = Math.hypot(YARD.x - EYE.x, YARD.z - EYE.z), UX = (YARD.x - EYE.x) / LONG, UZ = (YARD.z - EYE.z) / LONG;
/** x, z: where the tree stands; top: height of its tip. */
export function inView(x, z, top) { const dx = x - EYE.x, dz = z - EYE.z, far = dx * UX + dz * UZ, side = Math.abs(dx * UZ - dz * UX); return far > 0 && far < 420 && side < 9 + far * .13 && top > EYE.y + (YARD.y - EYE.y) * far / LONG - 2; }
