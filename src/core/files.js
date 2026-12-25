import { gunzipSync } from 'three/examples/jsm/libs/fflate.module.js';
import { packed, unpackBin } from './unpack.js';
// Fetches files. index.html has asked for most of them long before (`early`); what is missing there or failed is asked for here, twice if need be.
const early = globalThis.early ?? {}, key = (url) => url.replace(/^\.?\//, '');
async function get(url, as, tries = 2) {
  const had = early[key(url)]; delete early[key(url)]; if (had) try { return await had; } catch { /* once more below */ }
  for (;;) try { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return await r[as](); } catch (e) { if (!--tries) throw e; await new Promise((ok) => setTimeout(ok, 600)); }
}
/** Like fetch(), for a file that may be on its way already. */
export const request = async (url) => new Response(await get(url, url.endsWith('.bin') ? 'arrayBuffer' : 'blob'));
/** Undoes gzip if it is there: some servers already did. Safari before 16.4 has no DecompressionStream. */
export async function gunzip(buf) {
  const s = new Uint8Array(buf, 0, 2); if (s[0] !== 0x1f || s[1] !== 0x8b) return buf;
  if (typeof DecompressionStream === 'undefined') return gunzipSync(new Uint8Array(buf)).slice().buffer;
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
/** -> ArrayBuffer as the tools wrote it, whether the build has packed the file (tools/pack.mjs) or not. */
export async function loadBin(url) { const b = await gunzip(await get(url, 'arrayBuffer')); return packed(b) ? unpackBin(b) : b; }

const UA = typeof navigator === 'undefined' ? '' : navigator.userAgent, safari = /^((?!chrome|android).)*safari/i.test(UA) ? +(UA.match(/Version\/(\d+)/)?.[1] ?? 0) : 99, fox = +(UA.match(/Firefox\/(\d+)/)?.[1] ?? 199);
const bitmaps = typeof createImageBitmap !== 'undefined' && safari >= 17 && fox >= 98; // older ones ignore the options; the same limits as in three's GLTFLoader
/** Puts the picture into the texture. It is decoded beside the page, not while it goes to the graphics card; upside down as three wants it. */
export async function loadPicture(tex, url) {
  if (bitmaps) { tex.image = await createImageBitmap(await get(url, 'blob'), { imageOrientation: tex.flipY ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); tex.flipY = false; return; }
  const i = new Image(), src = URL.createObjectURL(await get(url, 'blob')); await new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error(url)); i.src = src; }); URL.revokeObjectURL(src); tex.image = i;
}
