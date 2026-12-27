// The files of "Selbst sprechen", see docs/architecture.md. They are too big for git and are not part of the page.
//   node tools/speech.mjs            gets the model once and keeps it in ~/.cache/cq-speech (or in the folder CQ_SPEECH)
// A build finds it there. Without it the site is built as well, only without the switch. CQ_SPEECH=off leaves it out on purpose.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

export const MODEL = {
  name: 'vosk-model-small-de-0.15', url: 'https://alphacephei.com/vosk/models/vosk-model-small-de-0.15.zip',
  zip: 'b7e53c90b1f0a38456f4cd62b366ecd58803cd97cd42b06438e2c131713d5e43', // as published
  archive: '0ee3ea4771ab7e61a334cc9afc3353f616d13f3011bd6928c430517a27ce6424', // the same files as .tar.gz, which is what Vosk opens in a browser
};
const CODE = '29504515526e974f4cb053cf08811c4de5fb2a74007c0a5a957db50eaa8d5d0c'; // vosk-browser 0.0.8, dist/vosk.js
export const PART = 24e6; // Cloudflare takes files up to 25 MiB
export const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const root = fileURLToPath(new URL('..', import.meta.url)), folder = () => path.join(process.env.CQ_SPEECH || path.join(os.homedir(), '.cache/cq-speech'), 'vosk');

/** The files of a zip: [{ name, data }]. */
export function unzip(b) {
  let end = b.length - 22; while (end >= 0 && b.readUInt32LE(end) !== 0x06054b50) end--; if (end < 0) throw new Error('no zip');
  const out = []; let at = b.readUInt32LE(end + 16);
  for (let i = b.readUInt16LE(end + 10); i > 0; i--) {
    if (b.readUInt32LE(at) !== 0x02014b50) throw new Error('zip is damaged'); const kind = b.readUInt16LE(at + 10), size = b.readUInt32LE(at + 20), n = b.readUInt16LE(at + 28), head = b.readUInt32LE(at + 42), name = b.toString('utf8', at + 46, at + 46 + n);
    const from = head + 30 + b.readUInt16LE(head + 26) + b.readUInt16LE(head + 28), raw = b.subarray(from, from + size); if (!name.endsWith('/')) out.push({ name, data: kind === 8 ? zlib.inflateRawSync(raw) : raw });
    at += 46 + n + b.readUInt16LE(at + 30) + b.readUInt16LE(at + 32);
  }
  return out;
}
/** The files as .tar.gz in one folder, always the same bytes. */
export function tarGz(files) {
  const parts = [], entry = (name, size, type) => { const h = Buffer.alloc(512), put = (text, at) => h.write(text, at, 'latin1'); if (name.length > 99) throw new Error(`name too long: ${name}`); put(name, 0); put(type === '5' ? '0000755' : '0000644', 100); put('0000000', 108); put('0000000', 116); put(size.toString(8).padStart(11, '0'), 124); put('00000000000', 136); put('        ', 148); put(type, 156); put('ustar\0' + '00', 257); put(`${h.reduce((n, x) => n + x, 0).toString(8).padStart(6, '0')}\0 `, 148); return h; };
  const dirs = new Set(); for (const f of files) { const steps = f.name.split('/').slice(0, -1); steps.forEach((_, i) => dirs.add(`${steps.slice(0, i + 1).join('/')}/`)); }
  for (const d of [...dirs].sort()) parts.push(entry(d, 0, '5'));
  for (const f of files) parts.push(entry(f.name, f.data.length, '0'), f.data, Buffer.alloc((512 - (f.data.length % 512)) % 512));
  return zlib.gzipSync(Buffer.concat([...parts, Buffer.alloc(1024)]), { level: 9 });
}
/** The model as Vosk wants it, from the folder; null when it is not there. A file with another content than expected is an error, not a "not there". */
export function localModel(dir = folder()) {
  const ready = path.join(dir, 'model.tar.gz'), zip = path.join(dir, `${MODEL.name}.zip`), check = (b, want, file) => { if (sha(b) !== want) throw new Error(`${file} is not the expected file, delete it and run node tools/speech.mjs`); return b; };
  if (fs.existsSync(ready)) return check(fs.readFileSync(ready), MODEL.archive, ready);
  return fs.existsSync(zip) ? tarGz(unzip(check(fs.readFileSync(zip), MODEL.zip, zip)).map((f) => ({ ...f, name: f.name.replace(/^[^/]+/, 'model') }))) : null;
}
async function get() {
  if (localModel()) { console.log(`the model is there: ${folder()}`); return; }
  console.log(`loading ${MODEL.url}`); const r = await fetch(MODEL.url, { signal: AbortSignal.timeout(600000) }); if (!r.ok) throw new Error(`${r.status} for ${MODEL.url}`);
  const b = Buffer.from(await r.arrayBuffer()); if (sha(b) !== MODEL.zip) throw new Error('the model has changed at its address, nothing was kept');
  fs.mkdirSync(folder(), { recursive: true }); fs.writeFileSync(path.join(folder(), `${MODEL.name}.zip`), b); console.log(`kept in ${folder()}`);
}

/** What the player loads: { list for the page, data by name }, or null. The names hold the hash, so a browser never mixes two versions. */
export function speechFiles() {
  if (process.env.CQ_SPEECH === 'off') return null; const model = localModel(); if (!model) return null;
  const code = fs.readFileSync(path.join(root, 'node_modules/vosk-browser/dist/vosk.js')); if (sha(code) !== CODE) throw new Error('vosk-browser is not the version that was tested, see tools/speech.mjs');
  const data = new Map(), file = (name, end, b) => { const f = { name: `${name}-${sha(b).slice(0, 8)}.${end}`, bytes: b.length, sha256: sha(b) }; data.set(f.name, b); return f; };
  const list = { code: file('speech-vosk', 'mjs', code), model: [] }; for (let at = 0; at < model.length; at += PART) list.model.push(file(`speech-model-${list.model.length + 1}`, 'bin', model.subarray(at, at + PART)));
  data.set('speech-licenses.txt', fs.readFileSync(path.join(root, 'docs/licenses/vosk.txt'))); return { list, data };
}
/** Vite: in the dev server the files come from here, in a build they lie beside the page, with speech.js as one script of its own. */
export function speechPlugin(bundle, lang) {
  let files, app = null, out;
  return {
    name: 'cq-speech',
    async config(c, { command }) {
      files = speechFiles(); if (!files) { if (!lang) console.warn('Built without "Selbst sprechen": no model. node tools/speech.mjs gets it.'); return { define: { __SPEECH__: 'null' } }; }
      const list = JSON.stringify(files.list); if (lang && command === 'build') return { define: { __SPEECH__: 'true' } }; // the other languages only say where it is
      if (command === 'serve') return { define: { __SPEECH__: '{}', __SPEECH_FILES__: list } };
      const made = await bundle({ configFile: false, root, logLevel: 'error', publicDir: false, define: { __SPEECH_FILES__: list }, build: { write: false, lib: { entry: path.join(root, 'src/speech/speech.js'), formats: ['es'] }, minify: true } });
      app = Buffer.from((Array.isArray(made) ? made[0] : made).output[0].code); const name = `speech-${sha(app).slice(0, 8)}.mjs`; files.data.set(name, app);
      return { define: { __SPEECH__: JSON.stringify({ name, integrity: `sha256-${crypto.createHash('sha256').update(app).digest('base64')}` }) } };
    },
    configResolved(c) { out = path.resolve(c.root, c.build.outDir); },
    configureServer({ middlewares }) { middlewares.use((q, r, next) => { const b = files?.data.get(decodeURIComponent(q.url.split('?')[0]).slice(1)); if (!b) { next(); return; } r.setHeader('Content-Length', b.length); r.setHeader('Content-Type', 'application/octet-stream'); r.end(b); }); },
    closeBundle() { if (app) for (const [name, b] of files.data) fs.writeFileSync(path.join(out, name), b); },
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await get();
