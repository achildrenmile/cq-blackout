import { climate } from '../core/climate.js';
import { gunzip } from '../core/gunzip.js';
import { packed, unpackBin } from '../core/unpack.js';
import { parseCity } from './city-data.js';
import { createMesher } from './city-mesh.js';
import { SHAPES, build } from './car-shapes.js';
import { drawPapers } from './interior-papers.js';
import { layHand } from './hand-mesh.js';
import { layLine } from './plot-line.js';
import { packRooms } from './rooms-pack.js';
import { parseTerrain } from './terrain-data.js';
import { layTowers } from './landmarks-mesh.js';
import { laySigns } from './signs-mesh.js';
import { createStreets } from './streets.js';
import { coverOf, layGround } from './terrain-mesh.js';
import { canvas } from './canvas.js';
import { paintYard } from './yard-paint.js';
import { layFar } from './far-mesh.js';
// What the workers of crew.js can do. Every job takes and returns plain data. Without workers the page does the same jobs itself.
const open = async (bytes) => { const b = await gunzip(bytes); return packed(b) ? unpackBin(b) : b; };
let gotLand, gotCity; const land = new Promise((ok) => (gotLand = ok)), city = new Promise((ok) => (gotCity = ok)); let mesher = null; // the chunks need both
/** Every point of a picture as one number, red in the lowest byte. */
async function points(blob) {
  let image, url = null; if (typeof document === 'undefined') image = await createImageBitmap(blob); else { image = new Image(); image.src = url = URL.createObjectURL(blob); await image.decode(); }
  const { width: N, height: M } = image, g = canvas(N, M).getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0); if (url) URL.revokeObjectURL(url); return { N, M, px: new Uint32Array(g.getImageData(0, 0, N, M).data.buffer) };
}
/** A painted canvas as a texture takes it. WebGL does not turn a bitmap upside down, so a worker hands it over painted that way. */
function picture(sheet) {
  if (typeof document !== 'undefined') return { image: sheet, flipY: true };
  const c = canvas(sheet.width, sheet.height), g = c.getContext('2d'); g.scale(1, -1); g.drawImage(sheet, 0, -sheet.height); return { image: c.transferToImageBitmap(), flipY: false };
}
export const JOBS = {
  async ground({ bytes, picture, low }) {
    const [buf, { N, M, px }] = await Promise.all([open(bytes), points(picture)]), t = parseTerrain(buf), made = layGround(t, px, N, M, { season: climate.season, low }); gotLand({ heightAt: t.heightAt, coverAt: coverOf({ ...made, cover: made.cover.slice() }) }); return { buf, ...made };
  },
  async city({ bytes }) { const buf = await open(bytes); gotCity(parseCity(buf.slice(0))); return { buf }; },
  /** Only for the page, when the worker has made ground and town but fails afterwards: then marks() can go on here. */
  async learn({ ground, buf }) { gotLand({ heightAt: parseTerrain(ground.buf).heightAt, coverAt: coverOf(ground) }); gotCity(parseCity(buf)); return {}; },
  /** One chunk of the town. doors: [house, wall] of walls that stay open; line: lay out the hedges too. */
  async chunk({ key, close, walls, line, doors, low }) {
    const ground = await land, data = await city; mesher ??= createMesher({ data, heightAt: ground.heightAt, snow: climate.snow, low });
    const c = data.chunks.get(key), d = data.read(c); for (const [id, i] of doors) for (const b of d.buildings) if (b.id === id) b.open = i;
    const work = mesher.chunk(c, close, walls); let r; do r = work.next(); while (!r.done); if (line) mesher.streets.around(c); return { ...r.value, line: line ? layLine(data, d, mesher.streets, ground) : null };
  },
  rooms: async () => packRooms(),
  hand: async () => layHand(),
  cars: async () => ({ shells: SHAPES.map((s) => [true, false].map((fine) => { const { position, normal, part } = build(s, fine).attributes; return { position: position.array, normal: normal.array, part: part.array }; })) }),
  papers: async ({ scale }) => picture(drawPapers(scale)),
  /** Towers, street signs and house numbers. */
  async marks() { const ground = await land, data = await city, { sheet, ...signs } = laySigns(ground, data, mesher?.streets ?? createStreets(data)); return { towers: layTowers(ground), signs: { ...picture(sheet), ...signs } }; },
  yard: async (o) => paintYard(o),
  far: async ({ bytes }) => layFar(await open(bytes)),
};
/** Everything in an answer that can be handed over instead of copied. */
export function parcels(v, out = new Set()) {
  if (ArrayBuffer.isView(v)) out.add(v.buffer); else if (v instanceof ArrayBuffer || (typeof ImageBitmap !== 'undefined' && v instanceof ImageBitmap)) out.add(v);
  else if (v && typeof v === 'object') for (const k in v) if (typeof v[k] === 'object') parcels(v[k], out); return [...out];
}
