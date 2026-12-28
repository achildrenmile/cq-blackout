// The files of "Selbst sprechen", see docs/architecture.md. They are too big for git and are not part of the page.
//   node tools/speech.ts            gets the models once and keeps them in ~/.cache/cq-speech (or in the folder CQ_SPEECH)
// A build finds them there. A language without its model is built as well, only without the switch. CQ_SPEECH=off leaves it out on purpose.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import type { build, Plugin, Rolldown } from 'vite';

type File = { name: string; data: Buffer };
type Model = { name: string; zip: string };
/** One model for each language of the game, as published. The page of a language loads only its own. */
export const MODELS: Record<string, Model> = {
  de: { name: 'vosk-model-small-de-0.15', zip: 'b7e53c90b1f0a38456f4cd62b366ecd58803cd97cd42b06438e2c131713d5e43' },
  en: { name: 'vosk-model-small-en-us-0.15', zip: '30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498' },
};
const from = (m: Model) => `https://alphacephei.com/vosk/models/${m.name}.zip`;
const CODE = '29504515526e974f4cb053cf08811c4de5fb2a74007c0a5a957db50eaa8d5d0c'; // vosk-browser 0.0.8, dist/vosk.js
export const PART = 24e6; // Cloudflare takes files up to 25 MiB
export const sha = (b: Buffer) => crypto.createHash('sha256').update(b).digest('hex');
const root = fileURLToPath(new URL('..', import.meta.url)), folder = () => path.join(process.env.CQ_SPEECH || path.join(os.homedir(), '.cache/cq-speech'), 'vosk');

/** The files of a zip: [{ name, data }]. */
export function unzip(b: Buffer) {
  let end = b.length - 22; while (end >= 0 && b.readUInt32LE(end) !== 0x06054b50) end--; if (end < 0) throw new Error('no zip');
  const out: File[] = []; let at = b.readUInt32LE(end + 16);
  for (let i = b.readUInt16LE(end + 10); i > 0; i--) {
    if (b.readUInt32LE(at) !== 0x02014b50) throw new Error('zip is damaged'); const kind = b.readUInt16LE(at + 10), size = b.readUInt32LE(at + 20), n = b.readUInt16LE(at + 28), head = b.readUInt32LE(at + 42), name = b.toString('utf8', at + 46, at + 46 + n);
    const from = head + 30 + b.readUInt16LE(head + 26) + b.readUInt16LE(head + 28), raw = b.subarray(from, from + size); if (!name.endsWith('/')) out.push({ name, data: kind === 8 ? zlib.inflateRawSync(raw) : raw });
    at += 46 + n + b.readUInt16LE(at + 30) + b.readUInt16LE(at + 32);
  }
  return out;
}
/** The files as .tar.gz in one folder, always the same bytes. */
export function tarGz(files: File[]) {
  const parts = [], entry = (name: string, size: number, type: string) => { const h = Buffer.alloc(512), put = (text: string, at: number) => h.write(text, at, 'latin1'); if (name.length > 99) throw new Error(`name too long: ${name}`); put(name, 0); put(type === '5' ? '0000755' : '0000644', 100); put('0000000', 108); put('0000000', 116); put(size.toString(8).padStart(11, '0'), 124); put('00000000000', 136); put('        ', 148); put(type, 156); put('ustar\0' + '00', 257); put(`${h.reduce((n, x) => n + x, 0).toString(8).padStart(6, '0')}\0 `, 148); return h; };
  const dirs = new Set<string>(); for (const f of files) { const steps = f.name.split('/').slice(0, -1); steps.forEach((_, i: number) => dirs.add(`${steps.slice(0, i + 1).join('/')}/`)); }
  for (const d of [...dirs].sort()) parts.push(entry(d, 0, '5'));
  for (const f of files) parts.push(entry(f.name, f.data.length, '0'), f.data, Buffer.alloc((512 - (f.data.length % 512)) % 512));
  return zlib.gzipSync(Buffer.concat([...parts, Buffer.alloc(1024)]), { level: 9 });
}
/** The model of a language as Vosk wants it, from the folder; null when it is not there. A file with another content than expected is an error, not a "not there". */
export function localModel(lang: string) {
  const m = MODELS[lang], zip = m && path.join(folder(), `${m.name}.zip`); if (!m || !fs.existsSync(zip)) return null;
  const b = fs.readFileSync(zip); if (sha(b) !== m.zip) throw new Error(`${zip} is not the expected file, delete it and run node tools/speech.ts`);
  const files = unzip(b).map((f) => ({ ...f, name: f.name.replace(/^[^/]+/, 'model') })); return { packed: tarGz(files), unpacked: files.reduce((n, f) => n + f.data.length, 0) };
}
async function get() {
  for (const [lang, m] of Object.entries(MODELS)) {
    if (localModel(lang)) { console.log(`${m.name} is there: ${folder()}`); continue; }
    console.log(`loading ${from(m)}`); const r = await fetch(from(m), { signal: AbortSignal.timeout(600000) }); if (!r.ok) throw new Error(`${r.status} for ${from(m)}`);
    const b = Buffer.from(await r.arrayBuffer()); if (sha(b) !== m.zip) throw new Error(`${from(m)} has changed, nothing was kept`);
    fs.mkdirSync(folder(), { recursive: true }); fs.writeFileSync(path.join(folder(), `${m.name}.zip`), b); console.log(`kept in ${folder()}`);
  }
}

/** What the player loads: { list for the page, data by name }, or null. The names hold the hash, so a browser never mixes two versions. */
export function speechFiles(lang = 'de') {
  if (process.env.CQ_SPEECH === 'off') return null; const found = localModel(lang); if (!found) return null; const model = found.packed;
  const code = fs.readFileSync(path.join(root, 'node_modules/vosk-browser/dist/vosk.js')); if (sha(code) !== CODE) throw new Error('vosk-browser is not the version that was tested, see tools/speech.ts');
  const data = new Map<string, Buffer>(), file = (name: string, end: string, b: Buffer) => { const f = { name: `${name}-${sha(b).slice(0, 8)}.${end}`, bytes: b.length, sha256: sha(b) }; data.set(f.name, b); return f; };
  const list = { code: file('speech-vosk', 'mjs', code), model: [] as { name: string; bytes: number; sha256: string }[], unpacked: found.unpacked }; for (let at = 0; at < model.length; at += PART) list.model.push(file(`speech-model-${lang}-${list.model.length + 1}`, 'bin', model.subarray(at, at + PART)));
  data.set('speech-licenses.txt', fs.readFileSync(path.join(root, 'docs/licenses/vosk.txt'))); return { list, data };
}
/** Vite: in the dev server the files come from here, in a build they lie beside the page, with speech.ts as one script of its own for each language. speak: the plugin that puts the texts into that language. */
export function speechPlugin(bundle: typeof build, speak: (lang: string) => Plugin, lang = 'de'): Plugin {
  let files: ReturnType<typeof speechFiles> = null, app: Buffer | null = null, out: string;
  const words: Plugin = { name: 'cq-speech-words', enforce: 'pre', resolveId: (id, by) => (lang !== 'de' && /^\.\/words\.[jt]s$/.test(id) && /src\/speech\/\w+\.([jt]s|html)/.test(by ?? '') ? path.join(root, `src/speech/words-${lang}.ts`) : null) };
  return {
    ...words, name: 'cq-speech',
    async config(c, { command }) {
      files = speechFiles(lang); if (!files) { console.warn(`Built without speaking oneself in "${lang}": no model. node tools/speech.ts gets it.`); return { define: { __SPEECH__: 'null' } }; }
      const define = { __SPEECH_FILES__: JSON.stringify(files.list) }; if (command === 'serve') return { define: { __SPEECH__: '{}', ...define } };
      const made = await bundle({ configFile: false, root, logLevel: 'error', publicDir: false, plugins: [words, speak(lang)], define, build: { write: false, lib: { entry: path.join(root, 'src/speech/speech.ts'), formats: ['es'] }, minify: true } });
      app = Buffer.from(((Array.isArray(made) ? made[0] : made) as Rolldown.RolldownOutput).output[0].code); const name = `speech-${lang}-${sha(app).slice(0, 8)}.mjs`; files.data.set(name, app);
      return { define: { __SPEECH__: JSON.stringify({ name, integrity: `sha256-${crypto.createHash('sha256').update(app).digest('base64')}` }) } };
    },
    configResolved(c) { out = path.resolve(c.root, c.build.outDir); },
    configureServer({ middlewares }) { middlewares.use((q, r, next) => { const b = files?.data.get(decodeURIComponent(q.url!.split('?')[0]).slice(1)); if (!b) { next(); return; } r.setHeader('Content-Length', b.length); r.setHeader('Content-Type', 'application/octet-stream'); r.end(b); }); },
    closeBundle() { if (app) for (const [name, b] of files!.data) fs.writeFileSync(path.join(out, name), b); },
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await get();
