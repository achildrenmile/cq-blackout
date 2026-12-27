// Vosk (Kaldi) in its own worker. It listens while the player still speaks, so the answer is there when the key goes up.
import { drop, fetchAll, forget, remember, tidy, unpacked } from './files.js';

/** With a list of words Vosk hears one of them in every noise. Words it is less sure of than this count as not understood. */
export const SURE = 0.6;
/** files: { code, model: [parts] }. -> { prepare(rate, words), start(rate), feed(samples), stop() -> text, close() } */
export async function createVosk({ files, base, progress, signal }) {
  const { code, model: parts } = files, id = parts.map((p) => p.sha256).join(' '), all = [code, ...parts]; await tidy(all, base);
  const old = await unpacked(), known = old?.id === id ? old.url : null;
  const [script, ...archive] = await fetchAll(known ? [code] : all, { base, progress: known ? (k) => progress(k < 1 ? k * 0.99 : 1) : progress, signal });
  if (!globalThis.Vosk) { const at = URL.createObjectURL(new Blob([script], { type: 'text/javascript' })); try { await import(/* @vite-ignore */ at); } finally { URL.revokeObjectURL(at); } }
  // The worker unpacks the archive into the browser's database, under the name of the address it came from. With the same name again it takes what lies there and asks for nothing.
  const start = (url) => new Promise((go, no) => { const m = new globalThis.Vosk.Model(url, -2), fail = (why) => { m.terminate(); no(new Error(why)); }; m.on('load', (e) => (e.result ? go(m) : fail('vosk'))); m.on('error', (e) => { if (!e.recognizerId) fail(e.error); }); });
  let model;
  if (known) try { model = await start(known); } catch { await forget(); return createVosk({ files, base, progress, signal }); } // the browser has cleared it away
  else {
    await forget(); const url = URL.createObjectURL(new Blob(archive));
    try { model = await start(url); } finally { URL.revokeObjectURL(url); }
    await remember({ id, url }); if (await unpacked()) await drop(parts, base);
  }
  let spare = null, now = null, words = null;
  const make = (rate) => {
    const r = new model.KaldiRecognizer(rate, ...(words ? [JSON.stringify(words)] : [])), e = { r, rate, words, open: 0, said: [], done: null, fail: null }; r.setWords(true);
    const next = (list) => { if (list) e.said.push(...list); if (e.open > 0) e.open--; else e.done?.(e.said); }; // one answer for every piece, the last one belongs to stop()
    r.on('partialresult', () => next()); r.on('result', (m) => next(m.result.result)); r.on('error', () => e.fail?.(new Error('vosk')));
    return e;
  };
  return {
    last: null, // the words of the last message with how sure Vosk was of each
    /** list: the phrases that may come, null = every German word it knows. Building them into a graph takes a moment, so it is done before the key goes down. */
    prepare(rate, list = words) { if (spare && spare.rate === rate && spare.words === list) return; words = list; spare?.r.remove(); spare = make(rate); },
    start(rate) { now?.r.remove(); this.prepare(rate); now = spare; spare = null; },
    feed(samples) { now.open++; now.r.acceptWaveformFloat(samples.slice(), now.rate); },
    async stop() { const e = now; now = null; const list = await new Promise((go, no) => { e.done = go; e.fail = no; e.r.retrieveFinalResult(); }); e.done = e.fail = null; e.r.remove(); this.prepare(e.rate); this.last = list.map((w) => [w.word, +w.conf.toFixed(2)]); return list.map((w) => (w.conf < SURE ? '[unk]' : w.word)).join(' '); },
    close() { model.terminate(); },
  };
}
