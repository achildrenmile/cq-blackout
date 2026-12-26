// Vosk (Kaldi) in its own worker. It listens while the player still speaks, so the answer is there when the key goes up.
// words: phrases that may come, null = every German word it knows.
import { fetchAll } from './files.js';

const MODEL = 'vosk/model.tar.gz';
/** With a list of words Vosk hears one of them in every noise. Words it is less sure of than this count as not understood. */
export const SURE = 0.6;
export const SIZE = 46500465 + 5804767;
/** -> { start(rate), feed(samples), stop() -> text, close() } */
export async function createVosk({ base, words = null, progress, signal }) {
  const url = new URL(base + MODEL, location.href).href;
  const [archive] = await fetchAll([{ url, bytes: 46500465 }], progress, signal);
  const { Model } = await import('vosk-browser');
  // The worker fetches by itself, from a blob here. It unpacks into IndexedDB under the name of the address, a new one each time: what lies there from before goes first.
  await new Promise((go) => { const r = indexedDB.deleteDatabase('/vosk'); r.onsuccess = r.onerror = r.onblocked = go; });
  const blob = URL.createObjectURL(await archive.blob()), model = new Model(blob, -2);
  await new Promise((go, fail) => { model.on('load', (m) => (m.result ? go() : fail(new Error('vosk')))); model.on('error', (m) => fail(new Error(m.error))); }).finally(() => URL.revokeObjectURL(blob));
  let spare = null, now = null;
  const make = (rate) => {
    const r = new model.KaldiRecognizer(rate, ...(words ? [JSON.stringify(words)] : [])), e = { r, rate, open: 0, said: [], done: null }; r.setWords(true);
    const next = (list) => { if (list) e.said.push(...list); if (e.open > 0) e.open--; else e.done?.(e.said); }; // one answer for every piece, the last one belongs to stop()
    r.on('partialresult', () => next()); r.on('result', (m) => next(m.result.result)); r.on('error', () => e.done?.(e.said));
    return e;
  };
  return {
    last: null, // the words of the last message with how sure Vosk was of each
    prepare(rate) { if (spare?.rate !== rate) { spare?.r.remove(); spare = make(rate); } }, // building the words into a graph takes a moment
    start(rate) { now?.r.remove(); this.prepare(rate); now = spare; spare = null; },
    feed(samples) { now.open++; now.r.acceptWaveformFloat(samples.slice(), now.rate); },
    async stop() { const e = now; now = null; const list = await new Promise((go) => { e.done = go; e.r.retrieveFinalResult(); }); e.done = null; e.r.remove(); this.prepare(e.rate); this.last = list.map((w) => [w.word, +w.conf.toFixed(2)]); return list.map((w) => (w.conf < SURE ? '[unk]' : w.word)).join(' '); },
    close() { model.terminate(); },
  };
}
