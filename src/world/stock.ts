// Which kind of house stands where in Auenbruck: read from footprint, height and distance to Hauptplatz (the origin), always the same for the same house. Pure.
// HISTORIC: Biedermeier and Gründerzeit fronts of the inner city; PLAIN: post-war blocks and simple houses; VILLA: hipped houses with shutters towards the Föhrenkogel.
import type { Building, Pt } from './city-data.ts';
/** shops: glass at the street; own: one of KNOWN; tall: how high the walls are drawn. */
export type Stock = { style: number; wall: string; tile: string; shops: boolean; tall?: number; own: boolean };
export const PLAIN = 0, HISTORIC = 1, VILLA = 2;
const area = (p: Pt[]) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(a / 2); };
const near = (b: Building, x: number, z: number, r: number) => Math.abs(b.pts[0][0] - x) < r && Math.abs(b.pts[0][1] - z) < r, rnd = (b: Building, k: number) => { const s = Math.sin(b.seed * 255 * 12.9898 + b.pts[0][0] * 0.37 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
// Plaster as painted there: cream, pale yellow, ochre, grey-green, warm grey in the old town; lighter and plainer outside
const WALLS: Record<number, string[]> = { [HISTORIC]: ['#e9dcae', '#e8d394', '#d9b878', '#b4bd9d', '#a5ae99', '#d3bca9', '#dfdacb', '#e2c691', '#c9c3b0'], [PLAIN]: ['#ddd9cd', '#d3cdbd', '#e2d8b6', '#c8c7bf', '#d9c7a6', '#cfd2ca', '#e0d2be'], [VILLA]: ['#e8d9a6', '#e3ddcb', '#dcc487', '#d8c3a4', '#c5cbb0', '#e6e2d6'] };
const TILES: Record<number, string[]> = { [HISTORIC]: ['#84402f', '#77382b', '#6c3a30', '#8d4a35', '#5a3a33'], [PLAIN]: ['#7a3e30', '#6d3a30', '#46444a', '#84503d', '#5b4037'], [VILLA]: ['#80402f', '#703a2e', '#5f3b33', '#8a4b38'] };
// Public buildings with a face of their own. tall: how high the walls are drawn, the radio model keeps the height of the data.
const KNOWN: { x: number; z: number; wall: string; roof: string; tall?: number }[] = [
  { x: -10, z: -233, wall: '#e6d59a', roof: '#4f4038' }, { x: 160, z: 210, wall: '#e2ddd0', roof: '#6d8579' }, { x: 156, z: 224, wall: '#e2ddd0', roof: '#6d8579' }, { x: 141, z: 224, wall: '#e2ddd0', roof: '#6d8579' }, // Town church, second church with its side wings
  { x: -146, z: -100, wall: '#dcd0c0', roof: '#7d3527' }, { x: -1196, z: -525, wall: '#e6cf8c', roof: '#7a3d30', tall: 11.5 }, // Town hall, church on the Föhrenkogel
];
/** { style, wall, tile, shops, tall? } */
export function stock(b: Building): Stock {
  if (b.look) return b.look; const [x0, z0, x1, z1] = b.box, x = (x0 + x1) / 2, z = (z0 + z1) / 2, d = Math.hypot(x, z), a = rnd(b, 1), size = area(b.pts); let style = PLAIN;
  if (near(b, -1338, -62, 30) && b.cls === 3) style = HISTORIC; // the Leuchtturm keeps its front
  else if (b.cls === 3) style = d < 430 ? (size > 1800 && a < .5 ? PLAIN : HISTORIC) : d < 1150 ? (b.roof && b.height < 19 && a < .62 ? HISTORIC : PLAIN) : b.roof && b.height > 8 && size < 700 && a < .28 ? HISTORIC : PLAIN;
  else if (b.cls === 1) style = b.roof === 2 && a < (x < -500 && z < 300 && z > -1100 ? .75 : .35) ? VILLA : PLAIN;
  const pick = (l: string[], k: number) => l[rnd(b, k) * l.length | 0], own = KNOWN.find((k) => x0 < k.x && x1 > k.x && z0 < k.z && z1 > k.z && b.height > 8.9), front = near(b, -1338, -62, 30);
  return (b.look = { style, wall: own?.wall ?? pick(WALLS[style], 2), tile: own?.roof ?? pick(TILES[style], 3), shops: b.cls === 3 && (front || (d < 430 ? a < .85 : d < 1000 ? rnd(b, 5) < .35 : rnd(b, 5) < .06)), tall: own?.tall, own: !!own });
}
