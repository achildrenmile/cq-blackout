// Fetches the big files of a recogniser once and tells how far it is. The browser keeps them, so a second visit loads nothing.
export const MB = 1048576;
/** files: [{ url, bytes }], bytes only for the bar. -> Response objects in the same order. */
export async function fetchAll(files, progress = () => {}, signal) {
  const total = files.reduce((n, f) => n + f.bytes, 0); let got = 0; const out = [];
  const store = await globalThis.caches?.open('cq-speech').catch(() => null); // only on https and localhost
  for (const f of files) {
    const have = await store?.match(f.url); if (have) { got += f.bytes; progress(got / total); out.push(have); continue; }
    const r = await fetch(f.url, { signal }); if (!r.ok || !r.body || r.headers.get('content-type')?.includes('text/html')) throw new Error(`${f.url}: ${r.status}`);
    const reader = r.body.getReader(), parts = [];
    for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; progress(Math.min(1, got / total)); }
    const body = new Blob(parts); parts.length = 0;
    await store?.put(f.url, new Response(body)).catch(() => {}); // no room: it is loaded again next time
    out.push(new Response(body));
  }
  return out;
}
