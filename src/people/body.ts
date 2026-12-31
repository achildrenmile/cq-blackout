// One dressed body out of its two files: everything up to the upload, without three.js, so body-worker.ts can do it beside the main thread.
import type { Season } from '../core/events.ts';
import { unpack, loadBitmap, type BodyHead, type ClipsHead, type Packed } from './pack.ts';
import { WEAR, canvas, repaint, comb, slim, undress } from './wardrobe.ts';

const got = <Head>(url: string, priority?: RequestPriority) => fetch(url, { priority }).then((r) => unpack<Head>(r));
let anims: Promise<Packed<ClipsHead>> | null = null; const loadAnims = (base: string) => (anims ??= got<ClipsHead>(`${base}anims.bin`).catch((e) => { anims = null; throw e; }));

/** Bones, clips and the numbers of all clips in one array. */
export async function clips({ base }: { base: string }): Promise<{ head: ClipsHead; data: Int16Array }> {
  const { head, view } = await loadAnims(base); let len = 0; for (const c of head.clips) len = Math.max(len, c.offset + c.frames * (head.bones.length * 3 + 3));
  return { head, data: ((clips as typeof clips & { data?: Int16Array }).data ??= view(Int16Array, len)).slice() }; // a copy: the original stays here
}

export type BodyWish = { base: string; name: string; size: number; season: Season; priority?: RequestPriority };
/** size: edge of the texture, 0 as it is. */
export async function body({ base, name, size, season, priority }: BodyWish) {
  const [{ head: { bones } }, { head, view }, winter] = await Promise.all([loadAnims(base), got<BodyHead>(`${base}${name}.bin`, priority), loadBitmap(`${base}${name}.webp`, size, priority)]);
  const n = head.verts, own = <T extends Uint8Array | Uint16Array>(Type: new (buf: ArrayBuffer, offset: number, count: number) => T, count: number) => view(Type, count).slice() as T, wear = WEAR[season], snow = season === 'winter';
  const p16 = view(Int16Array, n * 3), uv = own(Uint16Array, n * 2), lods = head.lods.map((l) => own(Uint16Array, l)), nor = view(Int8Array, n * 3), si = own(Uint8Array, n * 4), sw = own(Uint8Array, n * 4), pad = head.pad ? view(Int8Array, n * 3) : null;
  const pos = Float32Array.from(p16, (v) => v * 1e-4), index = lods.map((ix) => comb(name, snow ? ix : undress(ix, uv, wear), uv)), image = await repaint(name, wear, winter, { uv, si, sw, index: index[0], bones });
  if (!snow) slim(name, wear, { pos, pad, si, sw, uv, bones, bindP: head.bindP });
  return { head, image, index, pos, uv, si, sw, nor: padded(nor), arm: armWeights(si, sw, bones) };
}

/** All heads share one layout, so one real beard fits every face: red hair, green full beard, blue moustache. */
export async function beard({ base }: { base: string }) {
  const im = await loadBitmap(`${base}man3.webp`), W = 256, H = 192, cv = canvas(W, H), g = cv.getContext('2d', { willReadFrequently: true })!, k = im.width / 1024;
  g.drawImage(im, 128 * k, 128 * k, W * k, H * k, 0, 0, W, H); const d = g.getImageData(0, 0, W, H), p = d.data, st = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, l = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11, X = x - 130, Y = y - 82; // from the middle of the mouth
    const hair = st(112, 42, l), shape = st(1.06, 0.86, Math.hypot(X / 118, (Y - 8) / 88)) * st(-46, -22, Y) * (1 - st(30, 22, Math.abs(X)) * st(-14, -20, Y)), lips = 1 - st(1.15, 0.85, Math.hypot(X / 29, (Y + 1) / 8.5)), a = hair * shape * lips;
    p[i] = Math.min(255, l * 2.6); p[i + 1] = 255 * a; p[i + 2] = 255 * a * st(50, 38, Math.abs(X)) * st(9, 2, Y); p[i + 3] = 255;
  }
  return { image: await createImageBitmap(d, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) };
}
export const JOBS = { clips, body, beard };
export type Jobs = typeof JOBS; export type JobKind = keyof Jobs;

// Share of the arm and of the hand in every vertex: where a vest and a sleeve end.
function armWeights(si: Uint8Array, sw: Uint8Array, bones: string[]) {
  const flags = new Uint8Array(256), out = new Uint8Array(si.length / 2); for (const s of ['L', 'R']) { for (const n of ['UpperArm', 'Forearm']) flags[bones.indexOf(`${s}_${n}`)] = 1; flags[bones.indexOf(`${s}_Hand`)] = 3; }
  for (let i = 0; i < si.length / 4; i++) { let t = 0, h = 0; for (let k = i * 4; k < i * 4 + 4; k++) { const f = flags[si[k]]; if (f) t += sw[k]; if (f === 3) h += sw[k]; } out[i * 2] = Math.min(255, t); out[i * 2 + 1] = Math.min(255, h); } return out;
}
function padded(a: Int8Array) { const n = a.length / 3, o = new Int8Array(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = a[i * 3]; o[i * 4 + 1] = a[i * 3 + 1]; o[i * 4 + 2] = a[i * 3 + 2]; } return o; }
