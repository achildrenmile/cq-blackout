import { gunzipSync } from 'three/examples/jsm/libs/fflate.module.js';
// On its own, because the workers use it too.
/** Undoes gzip if it is there: some servers already did. Safari before 16.4 has no DecompressionStream. */
export async function gunzip(buf: ArrayBuffer): Promise<ArrayBuffer> {
  const s = new Uint8Array(buf, 0, 2); if (s[0] !== 0x1f || s[1] !== 0x8b) return buf;
  if (typeof DecompressionStream === 'undefined') return gunzipSync(new Uint8Array(buf)).slice().buffer;
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
