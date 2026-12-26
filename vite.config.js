import fs from 'node:fs';
import path from 'node:path';
import { build as bundle, defineConfig } from 'vite';
import { pages, speak } from './lang/plugin.mjs';
import { pack } from './tools/pack.mjs';
import { build as version } from './tools/version.mjs';
// The .bin files go out smaller than they lie in public/data; src/core/files.js opens both kinds.
let out; const packBins = { name: 'pack-bins', apply: 'build', configResolved(c) { out = path.resolve(c.root, c.build.outDir, 'data'); }, closeBundle() { if (fs.existsSync(out)) for (const f of fs.readdirSync(out)) if (f.endsWith('.bin')) { const p = path.join(out, f); fs.writeFileSync(p, pack(f, fs.readFileSync(p))); } } };
// The speech test: models and the runtime of Whisper come from a folder outside the repo (CQ_SPEECH), only in the dev server. CQ_THREADS=1 isolates the page, so that Whisper may use more than one core.
const speech = { name: 'speech-files', apply: 'serve', configureServer({ middlewares }) {
  const ort = path.resolve('node_modules/onnxruntime-web/dist'), models = process.env.CQ_SPEECH && path.resolve(process.env.CQ_SPEECH);
  if (process.env.CQ_THREADS) middlewares.use((q, r, next) => { r.setHeader('Cross-Origin-Opener-Policy', 'same-origin'); r.setHeader('Cross-Origin-Embedder-Policy', 'require-corp'); next(); });
  middlewares.use('/speech', (q, r, next) => {
    const name = decodeURIComponent(q.url.split('?')[0]).slice(1), dir = name.startsWith('ort/') ? ort : models, file = dir && path.join(dir, name.replace(/^ort\//, ''));
    if (!file || !file.startsWith(dir + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { r.statusCode = 404; r.end(); return; }
    r.setHeader('Content-Type', { '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json' }[path.extname(file)] ?? 'application/octet-stream'); r.setHeader('Content-Length', fs.statSync(file).size); fs.createReadStream(file).pipe(r);
  });
} };
// CQ_SINGLE: one script without lazy chunks, for tools/build-site.sh
const config = (lang) => ({
  define: { __BUILD__: JSON.stringify(version(lang)) },
  plugins: [speak(lang), speech, ...(lang ? [] : [packBins]), pages(lang, (other, c) => bundle({ ...config(other), configFile: false, root: c.root, base: c.base, logLevel: c.logLevel, build: { ...config(other).build, outDir: c.build.outDir, assetsDir: c.build.assetsDir, emptyOutDir: false, copyPublicDir: false } }))],
  worker: { format: 'es', plugins: () => [speak(lang)] },
  optimizeDeps: { include: ['vosk-browser', '@huggingface/transformers'] }, // else the dev server reloads the page when the speech test asks for them
  build: { chunkSizeWarningLimit: 900, ...(process.env.CQ_SINGLE ? { rolldownOptions: { output: { codeSplitting: false } } } : {}) },
});
export default defineConfig(config(process.env.CQ_LANG));
