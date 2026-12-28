import type { HeightAt } from '../core/context.ts';
import { climate } from '../core/climate.ts';
import { gunzip } from '../core/gunzip.ts';
import { packed, unpackBin } from '../core/unpack.ts';
import { parseCity, type CityData } from './city-data.ts';
import { createMesher, type MadeChunk, type Mesher } from './city-mesh.ts';
import { SHAPES, build } from './car-shapes.ts';
import { drawPapers } from './interior-papers.ts';
import { layHand } from './hand-mesh.ts';
import { layLine } from './plot-line.ts';
import { packRooms } from './rooms-pack.ts';
import { parseTerrain } from './terrain-data.ts';
import { layTowers } from './landmarks-mesh.ts';
import { laySigns } from './signs-mesh.ts';
import { createStreets } from './streets.ts';
import { coverOf, layGround, type Ground } from './terrain-mesh.ts';
import { canvas, type Sheet } from './canvas.ts';
import { paintYard } from './yard-paint.ts';
import { layFar } from './far-mesh.ts';
// What the workers of crew.ts can do. Every job takes and returns plain data. Without workers the page does the same jobs itself.
const open = async (bytes: ArrayBuffer) => { const b = await gunzip(bytes); return packed(b) ? unpackBin(b) : b; };
type Land = { heightAt: HeightAt; coverAt: HeightAt };
let gotLand: (land: Land) => void, gotCity: (city: CityData) => void; const land = new Promise<Land>((ok) => (gotLand = ok)), city = new Promise<CityData>((ok) => (gotCity = ok)); let mesher: Mesher | null = null; // the chunks need both
/** Every point of a picture as one number, red in the lowest byte. */
async function points(blob: Blob) {
  let image: ImageBitmap | HTMLImageElement, url: string | null = null; if (typeof document === 'undefined') image = await createImageBitmap(blob); else { image = new Image(); image.src = url = URL.createObjectURL(blob); await image.decode(); }
  const { width: N, height: M } = image, g = canvas(N, M).getContext('2d', { willReadFrequently: true })!; g.drawImage(image, 0, 0); if (url) URL.revokeObjectURL(url); return { N, M, px: new Uint32Array(g.getImageData(0, 0, N, M).data.buffer) };
}
/** A painted canvas as a texture takes it. WebGL does not turn a bitmap upside down, so a worker hands it over painted that way. */
function picture(sheet: Sheet) {
  if (typeof document !== 'undefined') return { image: sheet, flipY: true };
  const c = canvas(sheet.width, sheet.height), g = c.getContext('2d')!; g.scale(1, -1); g.drawImage(sheet, 0, -sheet.height); return { image: (c as OffscreenCanvas).transferToImageBitmap(), flipY: false };
}
export const JOBS = {
  async ground({ bytes, picture, low }: { bytes: ArrayBuffer; picture: Blob; low: boolean }) {
    const [buf, { N, M, px }] = await Promise.all([open(bytes), points(picture)]), t = parseTerrain(buf), made = layGround(t, px, N, M, { season: climate.season, low }); gotLand({ heightAt: t.heightAt, coverAt: coverOf({ ...made, cover: made.cover.slice() }) }); return { buf, ...made };
  },
  async city({ bytes }: { bytes: ArrayBuffer }) { const buf = await open(bytes); gotCity(parseCity(buf.slice(0))); return { buf }; },
  /** Only for the page, when the worker has made ground and town but fails afterwards: then marks() can go on here. */
  async learn({ ground, buf }: { ground: Ground & { buf: ArrayBuffer }; buf: ArrayBuffer }) { gotLand({ heightAt: parseTerrain(ground.buf).heightAt, coverAt: coverOf(ground) }); gotCity(parseCity(buf)); return {}; },
  /** One chunk of the town. doors: [house, wall] of walls that stay open; line: lay out the hedges too. */
  async chunk({ key, close, walls, line, doors, low }: { key: number; close: boolean; walls: boolean; line: boolean; doors: [number, number][]; low: boolean }) {
    const ground = await land, data = await city; mesher ??= createMesher({ data, heightAt: ground.heightAt, snow: climate.snow, low });
    const c = data.chunks.get(key)!, d = data.read(c); for (const [id, i] of doors) for (const b of d.buildings) if (b.id === id) b.open = i;
    const work = mesher.chunk(c, close, walls); let r: IteratorResult<void, MadeChunk>; do r = work.next(); while (!r.done); if (line) mesher.streets.around(c); return { ...r.value, line: line ? layLine(data, d, mesher.streets, ground) : null };
  },
  rooms: async () => packRooms(),
  hand: async () => layHand(),
  cars: async () => ({ shells: SHAPES.map((s) => [true, false].map((fine) => { const { position, normal, part } = build(s, fine).attributes; return { position: position.array as Float32Array, normal: normal.array as Float32Array, part: part.array as Float32Array }; })) }),
  papers: async ({ scale }: { scale: number }) => picture(drawPapers(scale)),
  /** Towers, street signs and house numbers. */
  async marks() { const ground = await land, data = await city, { sheet, ...signs } = laySigns(ground, data, mesher?.streets ?? createStreets(data)); return { towers: layTowers(ground), signs: { ...picture(sheet), ...signs } }; },
  yard: async (o: Parameters<typeof paintYard>[0]) => paintYard(o),
  far: async ({ bytes }: { bytes: ArrayBuffer }) => layFar(await open(bytes)),
};
export type Jobs = typeof JOBS; export type JobKind = keyof Jobs;
/** Everything in an answer that can be handed over instead of copied. */
export function parcels(v: unknown, out = new Set<Transferable>()): Transferable[] {
  if (ArrayBuffer.isView(v)) out.add(v.buffer as ArrayBuffer); else if (v instanceof ArrayBuffer || (typeof ImageBitmap !== 'undefined' && v instanceof ImageBitmap)) out.add(v);
  else if (v && typeof v === 'object') for (const k in v) if (typeof (v as Record<string, unknown>)[k] === 'object') parcels((v as Record<string, unknown>)[k], out); return [...out];
}
