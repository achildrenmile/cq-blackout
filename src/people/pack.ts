import { gunzip } from '../core/gunzip.ts';

/** Header of one body, written by tools/models.ts. g: which clips it uses, 'm' or 'f'. pad: the padding of the winter clothes follows as the last block. Rest pose: bindP x, y, z and bindQ x, y, z, w of every bone, offset to its parent. */
export type BodyHead = { verts: number; lods: number[]; g: string; tint: number; pad?: 1; pelvisY: number; walkSpeed: number; lift: Record<string, number>; bindP: number[]; bindQ: number[]; offset: number[] };
export type Clip = { name: string; offset: number; frames: number; fps: number; p0: number };
/** Header of anims.bin. carry: turns of upper arm, forearm and hand while something is carried. */
export type ClipsHead = { bones: string[]; parents: number[]; clips: Clip[]; carry: Record<string, Record<string, number[][]>> };
export type Packed<Head> = { head: Head; view<T extends ArrayBufferView>(Type: new (buf: ArrayBuffer, offset: number, count: number) => T, count: number): T };

// Reader for the gzip containers written by tools/build-models.ts.
export async function unpack<Head>(res: Response): Promise<Packed<Head>> {
  if (!res.ok) throw new Error(`model ${res.url}: ${res.status}`);
  const buf = await gunzip(await res.arrayBuffer());
  const n = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  let off = 4 + n;
  return { head, view(Type, count) { const a = new Type(buf, off, count); off += (a.byteLength + 3) & ~3; return a; } };
}

const files = new Map<string, Promise<Blob>>(); // one face is wanted twice at the same time, dressed and for its beard (body.ts)
const file = (url: string, priority?: RequestPriority) => { if (!files.has(url)) files.set(url, fetch(url, { priority }).then((res) => { if (!res.ok) throw new Error(`texture ${url}: ${res.status}`); return res.blob(); }).finally(() => files.delete(url))); return files.get(url)!; };
export async function loadBitmap(url: string, size?: number, priority?: RequestPriority) {
  const opt: ImageBitmapOptions = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  if (size) Object.assign(opt, { resizeWidth: size, resizeHeight: size, resizeQuality: 'medium' });
  return createImageBitmap(await file(url, priority), opt);
}
