// Vosk (Kaldi) in its own worker. It listens while the player still speaks, so the answer is there when the key goes up.
import type { KaldiRecognizer, Model } from 'vosk-browser';
import { drop, fetchAll, forget, idOf, remember, tidy, unpacked } from './files.ts';
import type { SpeechFile } from './files.ts';

declare global { var Vosk: { Model: typeof Model } | undefined; }
type Word = { word: string; conf: number };
/** What Vosk has heard of one message. open: pieces it has not answered yet. */
type Take = { r: KaldiRecognizer; rate: number; words: string[] | null; open: number; said: Word[]; done: ((said: Word[]) => void) | null; fail: ((e: Error) => void) | null };
export type SpeechFiles = { code: SpeechFile; model: SpeechFile[]; unpacked?: number };
export type Engine = { prepare(rate: number, list?: string[] | null): void; start(rate: number): void; feed(samples: Float32Array): void; stop(): Promise<[string, number][]>; close(): void };
/** files: { code, model: [parts] }. -> { prepare(rate, words), start(rate), feed(samples), stop() -> [[word, how sure Vosk is, 0 to 1]], close() } */
export async function createVosk({ files, base, progress, signal }: { files: SpeechFiles; base: string | URL; progress: (k: number) => void; signal?: AbortSignal }): Promise<Engine> {
  const { code, model: parts } = files, id = idOf(parts), all = [code, ...parts]; await tidy(all, base);
  const old = await unpacked(), known = old?.id === id ? old!.url : null;
  const [script, ...archive] = await fetchAll(known ? [code] : all, { base, progress: known ? (k: number) => progress(k < 1 ? k * 0.99 : 1) : progress, signal });
  if (!globalThis.Vosk) { const at = URL.createObjectURL(new Blob([script], { type: 'text/javascript' })); try { await import(/* @vite-ignore */ at); } finally { URL.revokeObjectURL(at); } }
  // The worker unpacks the archive into the browser's database, under the name of the address it came from. With the same name again it takes what lies there and asks for nothing.
  const start = (url: string) => new Promise<Model>((go, no) => { const m = new globalThis.Vosk!.Model(url, -2), fail = (why: string) => { m.terminate(); no(new Error(why)); }; m.on('load', (e) => ((e as { result?: boolean }).result ? go(m) : fail('vosk'))); m.on('error', (m) => { const e = m as { recognizerId?: string; error: string }; if (!e.recognizerId) fail(e.error); }); });
  let model: Model;
  if (known) try { model = await start(known); } catch { await forget(); return createVosk({ files, base, progress, signal }); } // the browser has cleared it away
  else {
    await forget(); const url = URL.createObjectURL(new Blob(archive));
    try { model = await start(url); } finally { URL.revokeObjectURL(url); }
    await remember({ id, url }); if (await unpacked()) await drop(parts, base);
  }
  let spare: Take | null = null, now: Take | null = null, words: string[] | null = null;
  const make = (rate: number) => {
    const r = new model.KaldiRecognizer(rate, ...(words ? [JSON.stringify(words)] : [])), e: Take = { r, rate, words, open: 0, said: [], done: null, fail: null }; r.setWords(true);
    const next = (list?: Word[]) => { if (list) e.said.push(...list); if (e.open > 0) e.open--; else e.done?.(e.said); }; // one answer for every piece, the last one belongs to stop()
    r.on('partialresult', () => next()); r.on('result', (m) => next((m as { result: { result: Word[] } }).result.result)); r.on('error', () => e.fail?.(new Error('vosk')));
    return e;
  };
  return {
    /** list: the phrases that may come, null = every word it knows. Building them into a graph takes a moment, so it is done before the key goes down. */
    prepare(rate, list = words) { if (spare && spare.rate === rate && spare.words === list) return; words = list; spare?.r.remove(); spare = make(rate); },
    start(rate) { now?.r.remove(); this.prepare(rate); now = spare; spare = null; },
    feed(samples) { now!.open++; now!.r.acceptWaveformFloat(samples.slice(), now!.rate); },
    async stop() { const e = now!; now = null; const list = await new Promise<Word[]>((go, no) => { e.done = go; e.fail = no; e.r.retrieveFinalResult(); }); e.done = e.fail = null; e.r.remove(); this.prepare(e.rate); return list.map((w) => [w.word, w.conf]); },
    close() { model.terminate(); },
  } satisfies Engine;
}
