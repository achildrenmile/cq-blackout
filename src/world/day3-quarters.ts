// Day three: the five quarters of Auenbruck, in which the power comes back one after the other. Pure data on the real map and no words for the player, so it also runs in Node. Only day three may import this.
import { inside, type Building, type CityData, type Pt } from './city-data.ts';
import { WEST, gap, westHouses } from './day2-places.ts';
import { PLACES } from './places.ts';

/** upper: the upper Stollenweg, where the pole is down. It has no light on day three. */
export const QUARTERS = ['spital', 'linden', 'sonnwend', 'west', 'mitte'] as const;
export type Quarter = (typeof QUARTERS)[number];
/** The three streets of the west that day two knows as well. */
export const STREETS = ['schulstrasse', 'zirbengasse', 'stollenweg'] as const;
export type Street = (typeof STREETS)[number];
export type Area = Quarter | 'upper' | 'house' | Street | `${Street} lamps`;
/** The number of an area in the picture that the shaders ask. house: the Leuchtturm itself, it hangs on its generator and not on its quarter.
 * The streets are parts of the west that can be held back: their houses in the picture, their lamps known to day3-lamps.ts only, because people can sit by candlelight in a street with power. */
export const AREAS: readonly Area[] = ['upper', ...QUARTERS, 'house', ...STREETS, ...STREETS.map((s) => `${s} lamps` as const)];
/** Borders as x, z. They run in the middle of streets; only at the wood, where nobody lives, and through the gardens below the upper Stollenweg they are straight lines.
 * Painted in this order, the later ones over the earlier ones, so only the last one that touches a border has to be exact. Lindenviertel is what is left: the east and the south-east. */
export const OUTLINES: readonly (readonly [Exclude<Quarter, 'linden'> | 'upper', Pt[]])[] = [
  ['spital', [[-4200, -4200], [4400, -4200], [4400, -588], [4069, -597], [3955, -605], [3897, -616], [3801, -638], [3747, -649], [3737, -650], [3715, -656], [3690, -659], [3617, -660], [3588, -658], [3542, -653], [3505, -646], [3338, -602], [3299, -589], [3269, -576], [3239, -564], [3215, -553], [3192, -541], [3103, -486], [3050, -455], [2935, -399], [2905, -385], [2878, -374], [2858, -364], [2845, -356], [2736, -304], [2542, -218], [2456, -188], [2385, -170], [2200, -137], [2164, -131], [2147, -130], [2052, -130], [2028, -133], [2016, -131], [1960, -144], [1930, -145], [1898, -143], [1751, -108], [1682, -87], [1648, -81], [1625, -81], [1609, -83], [1592, -86], [1413, -110], [1139, -152], [1039, -161], [851, -174], [778, -181], [670, -197], [617, -203], [592, -203], [553, -201], [492, -194], [468, -194], [0, -200], [-700, -250], [-1330, -150], [-1600, -200], [-4200, -200]]],
  ['sonnwend', [[-1338, -62], [-918, -80], [-902, -1], [-890, 0], [-870, 134], [-870, 146], [-863, 174], [-862, 181], [-980, 209], [-1061, 230], [-1068, 326], [-1078, 417], [-1080, 451], [-1103, 702], [-1102, 710], [-1102, 710], [-1053, 741], [-1039, 743], [-1037, 751], [-986, 752], [-969, 756], [-926, 760], [-687, 778], [-638, 783], [-537, 799], [-481, 813], [-484, 831], [-487, 891], [-487, 925], [-483, 1042], [-483, 1131], [-479, 1140], [-481, 1186], [-494, 1264], [-530, 1434], [-552, 1520], [-617, 1720], [-647, 1806], [-671, 1869], [-704, 1975], [-714, 2002], [-746, 2102], [-773, 2195], [-789, 2273], [-792, 2299], [-799, 2368], [-805, 2450], [-814, 2515], [-818, 2533], [-826, 2557], [-836, 2582], [-855, 2623], [-903, 2715], [-922, 2756], [-934, 2788], [-960, 2860], [-968, 2857], [-975, 2853], [-989, 2858], [-1001, 2858], [-1004, 2863], [-1102, 2865], [-1116, 2866], [-1147, 2871], [-1240, 2892], [-1288, 2907], [-1312, 2918], [-1369, 2952], [-1377, 2955], [-1393, 2961], [-1479, 2990], [-1447, 3176], [-1428, 3168], [-1423, 3167], [-1418, 3170], [-1413, 3176], [-1398, 3209], [-1390, 3400], [-4200, 3400], [-4200, -100]]],
  ['west', [[-1503, -334], [-1530, -336], [-1564, -330], [-1566, -324], [-1568, -299], [-1567, -289], [-1564, -280], [-1560, -273], [-1554, -267], [-1518, -245], [-1511, -239], [-1504, -231], [-1498, -220], [-1475, -107], [-1499, -102], [-1476, 32], [-1678, 75], [-1770, 90], [-1811, 98], [-1877, 115], [-1893, 116], [-1891, 124], [-1903, 125], [-1930, 132], [-1953, 141], [-1972, 150], [-1987, 159], [-2032, 190], [-2037, 196], [-2106, 188], [-2169, 178], [-2271, 167], [-2710, 120], [-2923, 97], [-2988, 88], [-3010, 81], [-3189, 44], [-3190, 49], [-3266, 45], [-3455, 17], [-3521, 12], [-3568, 9], [-4200, -9], [-4200, -600], [-2500, -600], [-1727, -430], [-1547, -397], [-1531, -395], [-1523, -388], [-1512, -377], [-1504, -361], [-1503, -334]]],
  ['mitte', [[-1476, 32], [-1499, -102], [-1475, -107], [-1498, -220], [-1504, -231], [-1511, -239], [-1518, -245], [-1554, -267], [-1560, -273], [-1564, -280], [-1567, -289], [-1568, -299], [-1566, -324], [-1564, -330], [-1530, -336], [-1469, -332], [-1449, -333], [-1438, -336], [-1400, -352], [-1377, -359], [-1312, -364], [-1276, -369], [-1245, -376], [-1213, -386], [-1189, -396], [-1164, -409], [-1152, -417], [-1139, -427], [-1127, -439], [-1113, -455], [-1085, -498], [-974, -468], [-483, -343], [-479, -344], [-411, -327], [-440, -418], [-443, -428], [-442, -436], [-440, -443], [-435, -450], [-436, -450], [-435, -450], [-428, -453], [-411, -453], [-344, -446], [-253, -442], [-82, -438], [38, -436], [109, -438], [300, -434], [309, -428], [318, -427], [364, -425], [375, -427], [398, -421], [399, -414], [410, -400], [415, -391], [419, -378], [427, -311], [439, -301], [446, -253], [450, -234], [460, -205], [478, -167], [480, -155], [481, -143], [480, -133], [467, -82], [465, -68], [465, -28], [467, -2], [467, 95], [470, 166], [474, 186], [499, 276], [512, 318], [516, 328], [526, 348], [535, 376], [544, 390], [294, 384], [55, 377], [24, 377], [8, 380], [-48, 381], [-92, 377], [-102, 372], [-273, 366], [-289, 365], [-289, 374], [-293, 282], [-297, 254], [-308, 197], [-328, 114], [-354, 51], [-364, 25], [-372, 12], [-373, 3], [-375, -35], [-375, -151], [-378, -183], [-383, -214], [-683, -128], [-904, -83], [-927, -77], [-1232, -14], [-1321, 5], [-1476, 32]]],
  ['upper', [[-1970, -430], [-1970, -234], [-1978, -231], [-1997, -224], [-2024, -200], [-2029, -193], [-2034, -184], [-2030, -167], [-2031, -160], [-2048, -98], [-2115, -98], [-2202, -114], [-2207, -120], [-2245, -150], [-2251, -160], [-2276, -230], [-2286, -240], [-2319, -260], [-2343, -273], [-2340, -430]]],
];

/** The area of a place on the map. A house belongs where its middle is, see areaOfHouse(). */
export function areaAt(x: number, z: number): Quarter | 'upper' {
  for (let i = OUTLINES.length - 1; i >= 0; i--) if (inside(OUTLINES[i][1], x, z)) return OUTLINES[i][0];
  return 'linden';
}
export const middle = (b: Pick<Building, 'pts'>): Pt => [b.pts.reduce((s, p) => s + p[0], 0) / b.pts.length, b.pts.reduce((s, p) => s + p[1], 0) / b.pts.length];
/** PLACES.leuchtturm is a spot in its yard, a few metres beside the wall. */
export const leuchtturmOf = (city: Pick<CityData, 'near'>): Building | null => { const { x, z } = PLACES.leuchtturm; return city.near(x, z, 12).sort((a, b) => { const [p, q] = [middle(a), middle(b)]; return Math.hypot(p[0] - x, p[1] - z) - Math.hypot(q[0] - x, q[1] - z); })[0] ?? null; };
/** Houses of the west that belong to one of the three streets, by Building.id, as day two counts them, together with whatever is built against them: a wall that two houses share can only be in one area. */
export function streetsOf(city: Pick<CityData, 'near'>): Map<number, { b: Building; street: Street }> {
  const homes = new Map(westHouses(city).map((h) => [h.id, h.street as Street])), all = city.near(-1870, -165, 340).filter((b) => areaAt(...middle(b)) === 'west'), owner = new Map<number, number>(), group = all.map((_, i) => i), out = new Map<number, { b: Building; street: Street }>();
  const top = (i: number): number => (group[i] === i ? i : (group[i] = top(group[i]))), grid = { w: 1e5, x0: BOUNDS.x0, z0: BOUNDS.z0, cell: CELL };
  all.forEach((b, i) => { for (const c of cellsOf(b, grid)) { const o = owner.get(c); if (o === undefined) owner.set(c, i); else group[top(i)] = top(o); } });
  const votes = new Map<number, Street[]>(); all.forEach((b, i) => { const s = homes.get(b.id); if (s) votes.set(top(i), [...(votes.get(top(i)) ?? []), s]); });
  all.forEach((b, i) => { const v = votes.get(top(i)); if (v) out.set(b.id, { b, street: STREETS.reduce((a, s) => (v.filter((o) => o === s).length > v.filter((o) => o === a).length ? s : a)) }); });
  return out;
}
/** The area of a street lamp. */
export function areaOfLamp(x: number, z: number): Area { const a = areaAt(x, z); if (a !== 'west') return a; const s = STREETS.map((n) => [gap(WEST[n], x, z), n] as const).sort((p, q) => p[0] - q[0])[0]; return s[0] < 14 ? `${s[1]} lamps` : a; }
export const areaOfHouse = (b: Building, leuchtturm: Building | null): Area => (b === leuchtturm ? 'house' : areaAt(...middle(b)));

const EYE = { x: -1434, z: -560, y: 80 }; // on the clearing of the Föhrenkogel
/** For the last look of the day: trees on the hill that would hide the west of the town from the clearing. Only the upper hundred metres of the wood, further down the crowns are below the view. */
export function hidesWest(x: number, z: number, ground: number) {
  const dx = EYE.x - x, dz = z - EYE.z, d = Math.hypot(dx, dz); if (d > 430 || dx < 0) return false; const turn = Math.atan2(dx, -dz) * 180 / Math.PI; // degrees to the left from north, 90 is west
  return turn > 100 && turn < 166 && ground + 21 > EYE.y - 0.075 * d;
}

/** The areas as a picture: one byte per square, the number from AREAS. x0, z0: its corner. */
export type AreaMap = { data: Uint8Array<ArrayBuffer>; w: number; h: number; x0: number; z0: number; cell: number };
const CELL = 5, BOUNDS = { x0: -4100, z0: -4100, x1: 4350, z1: 3300 }; // the town and a little more: houses at the edge reach out of it
export function paintAreas(city: Pick<CityData, 'near'>): AreaMap {
  const { x0, z0 } = BOUNDS, w = Math.ceil((BOUNDS.x1 - x0) / CELL), h = Math.ceil((BOUNDS.z1 - z0) / CELL), data = new Uint8Array(w * h).fill(AREAS.indexOf('linden'));
  /** Fills an outline line by line. */
  const fill = (l: Pt[], n: number) => {
    for (let j = 0; j < h; j++) {
      const z = z0 + (j + .5) * CELL, cuts: number[] = []; for (let i = 0, k = l.length - 1; i < l.length; k = i++) { const a = l[i], b = l[k]; if (a[1] > z !== b[1] > z) cuts.push((b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]); }
      cuts.sort((a, b) => a - b); for (let i = 0; i + 1 < cuts.length; i += 2) { const from = Math.max(0, Math.ceil((cuts[i] - x0) / CELL - .5)), to = Math.min(w, Math.ceil((cuts[i + 1] - x0) / CELL - .5)); if (to > from) data.fill(n, j * w + from, j * w + to); }
    }
  };
  for (const [area, l] of OUTLINES) fill(l, AREAS.indexOf(area));
  const m = { w, x0, z0, cell: CELL }, stamp = (b: Building, a: Area) => { for (const c of cellsOf(b, m)) data[c] = AREAS.indexOf(a); };
  for (const { b, street } of streetsOf(city).values()) stamp(b, street); const own = leuchtturmOf(city); if (own) stamp(own, 'house');
  return { data, w, h, x0, z0, cell: CELL };
}
/** Points along the edge of a footprint, at most `step` metres apart. */
function outline(l: Pt[], step: number) { const out: Pt[] = []; for (let i = 0, k = l.length - 1; i < l.length; k = i++) { const [ax, az] = l[k], [bx, bz] = l[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step)); for (let s = 0; s < n; s++) out.push([ax + (bx - ax) * s / n, az + (bz - az) * s / n]); } return out; }
/** The squares under every wall of a house and a metre around it. */
const cellsOf = (b: Building, m: Parameters<typeof index>[2]) => new Set(outline(b.pts, 1).flatMap(([x, z]) => [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].map(([u, v]) => index(x + u, z + v, m))));
const index = (x: number, z: number, m: Pick<AreaMap, 'w' | 'x0' | 'z0' | 'cell'>) => Math.floor((z - m.z0) / m.cell) * m.w + Math.floor((x - m.x0) / m.cell);
/** What the shader finds there. */
export const areaIn = (m: AreaMap, x: number, z: number): Area => AREAS[m.data[index(x, z, m)]];
