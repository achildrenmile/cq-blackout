// Reader for the gzip containers written by tools/build-models.mjs.
export async function unpack(res) {
  if (!res.ok) throw new Error(`model ${res.url}: ${res.status}`);
  let buf = await res.arrayBuffer();
  const sig = new Uint8Array(buf, 0, 2); // some servers already undo the gzip
  if (sig[0] === 0x1f && sig[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  let off = 4 + n;
  return { head, view(Type, count) { const a = new Type(buf, off, count); off += (a.byteLength + 3) & ~3; return a; } };
}

export async function loadBitmap(url, size, priority) {
  const res = await fetch(url, { priority }); if (!res.ok) throw new Error(`texture ${url}: ${res.status}`);
  const opt = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  if (size) Object.assign(opt, { resizeWidth: size, resizeHeight: size, resizeQuality: 'medium' });
  return createImageBitmap(await res.blob(), opt);
}
