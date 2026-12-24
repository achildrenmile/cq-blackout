// Mission spots. The buildings are ordinary footprints given an invented role.
// Checked with the radio model: from the yard to the dispatch centre about 19 dB are missing, over the hill about 50 dB are left.
export const PLACES = {
  leuchtturm: { id: 'leuchtturm', name: 'Leuchtturm Mitte', x: -1338, z: -62 },
  leitstelle: { id: 'leitstelle', name: 'Leitstelle', x: -1581, z: -3419 },
  kreuzbergl: { id: 'kreuzbergl', name: 'Kreuzbergl', x: -1430, z: -600 },
};
// No trees here: the yard and the lookout on the hill.
export const CLEARINGS = [[-1355, -37, 27], [-1430, -600, 19], [-1424, -572, 12], [-1418, -550, 10], [-1408, -520, 7]];
