import { gunzip } from '../core/gunzip.js';
// Reader for the gzip containers written by tools/build-models.mjs.
export async function unpack(res) {
  if (!res.ok) throw new Error(`model ${res.url}: ${res.status}`);
  const buf = await gunzip(await res.arrayBuffer());
  const n = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  let off = 4 + n;
  return { head, view(Type, count) { const a = new Type(buf, off, count); off += (a.byteLength + 3) & ~3; return a; } };
}

const files = new Map(); // one face is wanted twice at the same time, dressed and for its beard (body.js)
const file = (url, priority) => { if (!files.has(url)) files.set(url, fetch(url, { priority }).then((res) => { if (!res.ok) throw new Error(`texture ${url}: ${res.status}`); return res.blob(); }).finally(() => files.delete(url))); return files.get(url); };
export async function loadBitmap(url, size, priority) {
  const opt = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  if (size) Object.assign(opt, { resizeWidth: size, resizeHeight: size, resizeQuality: 'medium' });
  return createImageBitmap(await file(url, priority), opt);
}
