// The big files of the recogniser: loaded in parts, each one checked, and kept until Vosk has unpacked them. What is there already is not loaded again, so a broken connection goes on where it stopped.
/** A file as tools/speech.mjs lists it. */
export type SpeechFile = { name: string; bytes: number; sha256: string };
/** The unpacked model: of which parts, and the address it had. */
type Note = { id: string; url: string };
const STORE = 'cq-speech', NOTE = '/speech-unpacked'; // NOTE: under which name the unpacked model lies in the browser, no address anybody asks for
const store = (): Promise<Cache | null | undefined> => Promise.resolve(globalThis.caches?.open(STORE)).catch(() => null); // only on https and localhost
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');

/** files: [{ name, bytes, sha256 }]. -> Blobs in the same order. Throws when one is missing or not what it should be. */
export async function fetchAll(files: SpeechFile[], { base, progress = () => {}, signal }: { base: string | URL; progress?: (k: number) => void; signal?: AbortSignal }) {
  const total = files.reduce((n, f) => n + f.bytes, 0), box = await store(), out: Blob[] = []; let done = 0;
  for (const f of files) {
    const url = new URL(f.name, base).href, have = await box?.match(url); if (have) { done += f.bytes; progress(done / total); out.push(await have.blob()); continue; }
    const r = await fetch(url, { signal }); if (!r.ok || !r.body) throw new Error(`${f.name}: ${r.status}`);
    const reader = r.body.getReader(), body = new Uint8Array(f.bytes); let at = 0;
    for (;;) { const { done: end, value } = await reader.read(); if (end) break; if (at + value.length > f.bytes) throw new Error(`${f.name}: too long`); body.set(value, at); at += value.length; progress((done + at) / total); }
    if (at !== f.bytes || hex(await crypto.subtle.digest('SHA-256', body)) !== f.sha256) throw new Error(`${f.name}: damaged`);
    const blob = new Blob([body]); await box?.put(url, new Response(blob)).catch(() => {}); done += f.bytes; out.push(blob); // no room: it is loaded again next time
  }
  return out;
}
export async function drop(files: SpeechFile[], base: string | URL) { const box = await store(); for (const f of files) await box?.delete(new URL(f.name, base).href); }
/** Files of an older version of the game. */
export async function tidy(files: SpeechFile[], base: string | URL) { const box = await store(), mine = new Set([NOTE, ...files.map((f) => f.name)].map((n) => new URL(n, base).href)); for (const q of await box?.keys() ?? []) if (!mine.has(q.url)) await box!.delete(q); }

export async function unpacked(): Promise<Note | null | undefined> { return (await store())?.match(new URL(NOTE, location.href)).then((r) => r?.json()).catch(() => null); }
/** Is the model of these parts there, unpacked? */
export const idOf = (parts: SpeechFile[]) => parts.map((p) => p.sha256).join(' '), lies = async (parts: SpeechFile[]) => (await unpacked())?.id === idOf(parts);
export async function remember(note: Note) { await (await store())?.put(new URL(NOTE, location.href), new Response(JSON.stringify(note))).catch(() => {}); }
/** The unpacked model lies in a database of Vosk's own. */
export const forget = async () => { await (await store())?.delete(new URL(NOTE, location.href)); await new Promise((go) => { const r = indexedDB.deleteDatabase('/vosk'); r.onsuccess = r.onerror = r.onblocked = go; }); };
