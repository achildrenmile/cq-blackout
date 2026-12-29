import fs from 'node:fs';
import path from 'node:path';
import { build as bundle, defineConfig, type Plugin, type UserConfig } from 'vite';
import { pages, speak } from './lang/plugin.ts';
import { pack } from './tools/pack.ts';
import { speechPlugin } from './tools/speech.ts';
import { build as version } from './tools/version.ts';
// The .bin files go out smaller than they lie in public/data; src/core/files.ts opens both kinds.
let out: string; const packBins: Plugin = { name: 'pack-bins', apply: 'build', configResolved(c) { out = path.resolve(c.root, c.build.outDir, 'data'); }, closeBundle() { if (fs.existsSync(out)) for (const f of fs.readdirSync(out)) if (f.endsWith('.bin')) { const p = path.join(out, f); fs.writeFileSync(p, pack(f, fs.readFileSync(p))); } } };
// CQ_TEST=1: a test build, src/core/flags.ts
// CQ_DAY3=1: a test build with the third day, which is not finished
// The page of a test build says so, is not for search engines and has a place of its own for saves (SHELF in src/core/flags.ts).
const DAY3 = process.env.CQ_DAY3 === '1', TRIAL = DAY3 || process.env.CQ_TEST === '1', testPage: Plugin = { name: 'test-page', transformIndexHtml: { order: 'post', handler: (html) => { if (!TRIAL) return html; const own = html.replace(/'cq-(lang|settings|view)'/g, "'cq-test-$1'").replace('<title>', '<meta name="robots" content="noindex,nofollow">\n<title>TEST '); if (own.split("'cq-test-").length !== 5 && !/noindex/.test(own)) throw new Error('index.html has changed'); return own; } } };
// The recordings of the third day lie in public-day3/: only a build with the third day copies them, the dev server serves them. When it is finished they move to public/voice.
const EXTRA = path.join(import.meta.dirname, 'public-day3'); let copy = ''; const day3Files: Plugin = {
  name: 'day3-files', configResolved(c) { copy = DAY3 && c.command === 'build' && c.build.copyPublicDir ? path.resolve(c.root, c.build.outDir) : ''; }, closeBundle() { if (copy && fs.existsSync(EXTRA)) fs.cpSync(EXTRA, copy, { recursive: true }); },
  configureServer(server) { server.middlewares.use((q, r, next) => { const f = path.join(EXTRA, new URL(q.url ?? '/', 'http://x').pathname); if (!f.startsWith(EXTRA + path.sep) || !f.endsWith('.mp3') || !fs.existsSync(f)) return next(); r.setHeader('Content-Type', 'audio/mpeg'); fs.createReadStream(f).pipe(r); }); },
};
/** Sounds that only day three has lie in public/day3. */
const noDay3: Plugin = { name: 'no-day3', apply: 'build', closeBundle() { if (!DAY3) fs.rmSync(path.join(out, '../day3'), { recursive: true, force: true }); } };
// CQ_SINGLE: one script without lazy chunks, for tools/build-site.sh
const config = (lang?: string): UserConfig => ({
  define: { __BUILD__: JSON.stringify(version(lang)), __TRIAL__: JSON.stringify(TRIAL), __DAY3__: JSON.stringify(DAY3) },
  plugins: [speak(lang), speechPlugin(bundle, speak, lang), testPage, day3Files, ...(lang ? [] : [packBins, noDay3]), pages(lang, (other, c) => bundle({ ...config(other), configFile: false, root: c.root, base: c.base, logLevel: c.logLevel, build: { ...config(other).build, outDir: c.build.outDir, assetsDir: c.build.assetsDir, emptyOutDir: false, copyPublicDir: false } }))],
  worker: { plugins: () => [speak(lang)] },
  build: { chunkSizeWarningLimit: 900, ...(process.env.CQ_SINGLE ? { rolldownOptions: { output: { codeSplitting: false } } } : {}) },
});
// Vite lets only one build of a project run at a time and keeps the lock in the cache folder they share. A build into a folder outside the project, as the tests make them, keeps it there: nothing is shared, so they may run side by side.
const ownLock: Plugin = { name: 'own-lock', apply: 'build', config({ build }) { const to = path.resolve(build?.outDir ?? 'dist'); return path.relative(import.meta.dirname, to).startsWith('..') ? { cacheDir: path.join(to, '.vite') } : undefined; } };
const main = config(process.env.CQ_LANG);
export default defineConfig({ ...main, plugins: [...main.plugins!, ownLock] });
