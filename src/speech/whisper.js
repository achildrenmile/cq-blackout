// Whisper (base, 8 bit) in a worker. It hears the whole message at once, after the key is up.
import { fetchAll } from './files.js';

const FILES = [['config.json', 2243], ['generation_config.json', 3832], ['preprocessor_config.json', 339], ['tokenizer.json', 2480466], ['tokenizer_config.json', 282682], ['onnx/encoder_model_quantized.onnx', 23201314], ['onnx/decoder_model_merged_quantized.onnx', 53693315]];
export const SIZE = FILES.reduce((n, [, b]) => n + b, 0) + 14264838;
/** The same shape as createVosk. hint: a sentence with the names that may come. */
export async function createWhisper({ base, hint = null, threads = 0, device = 'wasm', progress, signal }) {
  const at = new URL(base, location.href).href, names = FILES.map(([f, bytes]) => ({ url: `${at}whisper/whisper-base/${f}`, bytes }));
  await fetchAll(names, progress, signal); // now they are in the cache, the worker takes them from there
  const worker = new Worker(new URL('./whisper-worker.js', import.meta.url), { type: 'module' }); let answer = null, parts = [], rate = 0;
  const ask = (m, move) => new Promise((go, fail) => { answer = [go, fail]; worker.postMessage(m, move); });
  worker.onmessage = ({ data }) => { const [go, fail] = answer; if (data.error) fail(new Error(data.error)); else go(data); };
  worker.onerror = (e) => answer?.[1](new Error(e.message));
  const about = await ask({ load: at, threads, device });
  const me = {
    about, last: null, prepare() {}, start(r) { rate = r; parts = []; }, feed(s) { parts.push(s.slice()); },
    async stop() {
      const n = parts.reduce((k, p) => k + p.length, 0); if (!n) return ''; const all = new Float32Array(n); let i = 0; for (const p of parts) { all.set(p, i); i += p.length; } parts = [];
      const audio = await resample(all, rate); me.last = await ask({ audio, hint }, [audio.buffer]); return me.last.text;
    },
    close() { worker.terminate(); },
  };
  return me;
}
/** To the 16 kHz both engines were trained with. */
export async function resample(samples, rate) {
  if (rate === 16000) return samples;
  const c = new OfflineAudioContext(1, Math.max(1, Math.ceil(samples.length * 16000 / rate)), 16000), b = c.createBuffer(1, samples.length, rate); b.copyToChannel(samples, 0);
  const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(); return (await c.startRendering()).getChannelData(0);
}
