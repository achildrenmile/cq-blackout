import { AutoProcessor, AutoTokenizer, Tensor, WhisperForConditionalGeneration, env } from '@huggingface/transformers';

let model, processor, tokenizer;
async function load({ load: base, threads, device }) {
  Object.assign(env, { allowRemoteModels: false, allowLocalModels: true, localModelPath: `${base}whisper/`, useBrowserCache: false, useWasmCache: false });
  env.useCustomCache = true; env.customCache = { async match(k) { return (await caches.open('cq-speech')).match(new URL(k, self.location.href).href); }, async put() {} };
  const w = env.backends.onnx.wasm; w.wasmPaths = device === 'webgpu' ? `${base}ort/` : { mjs: `${base}ort/ort-wasm-simd-threaded.mjs`, wasm: `${base}ort/ort-wasm-simd-threaded.wasm` }; w.numThreads = self.crossOriginIsolated ? threads || Math.min(4, Math.ceil((navigator.hardwareConcurrency || 2) / 2)) : 1; w.proxy = false;
  [processor, tokenizer, model] = await Promise.all([AutoProcessor.from_pretrained('whisper-base'), AutoTokenizer.from_pretrained('whisper-base'), WhisperForConditionalGeneration.from_pretrained('whisper-base', { dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' }, device })]);
  return { threads: w.numThreads, device };
}
async function hear({ audio, hint }) {
  const t0 = performance.now(), { input_features } = await processor(audio), t1 = performance.now(), id = (t) => tokenizer.convert_tokens_to_ids([t])[0];
  const before = hint ? [id('<|startofprev|>'), ...tokenizer.encode(` ${hint}`, { add_special_tokens: false })] : [], start = [...before, id('<|startoftranscript|>'), id('<|de|>'), id('<|transcribe|>'), id('<|notimestamps|>')];
  const out = await model.generate({ input_features, decoder_input_ids: new Tensor('int64', BigInt64Array.from(start.map(BigInt)), [1, start.length]), max_new_tokens: Math.min(90, 14 + Math.round(audio.length / 16000 * 8)), no_repeat_ngram_size: 0 });
  const text = tokenizer.decode(out.tolist()[0].slice(start.length).map(Number), { skip_special_tokens: true }).trim();
  return { text, features: t1 - t0, model: performance.now() - t1 };
}
self.onmessage = async ({ data }) => { try { self.postMessage(await (data.load ? load(data) : hear(data))); } catch (e) { self.postMessage({ error: String(e?.stack ?? e) }); } };
