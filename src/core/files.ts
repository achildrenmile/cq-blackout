import type { Texture } from 'three';
import { gunzip } from './gunzip.ts';
import { packed, unpackBin } from './unpack.ts';
// Fetches files. index.html has asked for most of them long before (`early`); what is missing there or failed is asked for here, twice if need be.
declare global { var early: Record<string, Promise<ArrayBuffer | Blob>> | undefined; }
const early = globalThis.early ?? {}, key = (url: string) => url.replace(/^\.?\//, '');
type Kinds = { arrayBuffer: ArrayBuffer; blob: Blob };
async function get<K extends keyof Kinds>(url: string, as: K, tries = 2): Promise<Kinds[K]> {
  const had = early[key(url)]; delete early[key(url)]; if (had) try { return await had as Kinds[K]; /* index.html asks for a .bin as a buffer and for the rest as a blob */ } catch { /* once more below */ }
  for (;;) try { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return await r[as]() as Kinds[K]; } catch (e) { if (!--tries) throw e; await new Promise((ok) => setTimeout(ok, 600)); }
}
/** As it comes through the net, for the workers. */
export const loadBytes = (url: string) => get(url, 'arrayBuffer'), loadBlob = (url: string) => get(url, 'blob');
/** -> ArrayBuffer as the tools wrote it, whether the build has packed the file (tools/pack.mjs) or not. */
export async function loadBin(url: string) { const b = await gunzip(await get(url, 'arrayBuffer')); return packed(b) ? unpackBin(b) : b; }

const UA = typeof navigator === 'undefined' ? '' : navigator.userAgent, safari = /^((?!chrome|android).)*safari/i.test(UA) ? +(UA.match(/Version\/(\d+)/)?.[1] ?? 0) : 99, fox = +(UA.match(/Firefox\/(\d+)/)?.[1] ?? 199);
const bitmaps = typeof createImageBitmap !== 'undefined' && safari >= 17 && fox >= 98; // older ones ignore the options; the same limits as in three's GLTFLoader
/** Puts the picture into the texture. It is decoded beside the page, not while it goes to the graphics card; upside down as three wants it. */
export async function loadPicture(tex: Texture, url: string) {
  if (bitmaps) { tex.image = await createImageBitmap(await get(url, 'blob'), { imageOrientation: tex.flipY ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); tex.flipY = false; return; }
  const i = new Image(), src = URL.createObjectURL(await get(url, 'blob')); await new Promise<unknown>((ok, no) => { i.onload = ok; i.onerror = () => no(new Error(url)); i.src = src; }); URL.revokeObjectURL(src); tex.image = i;
}
