import fs from 'node:fs';
import path from 'node:path';
import { build as bundle, defineConfig, type Plugin, type UserConfig } from 'vite';
import { pages, speak } from './lang/plugin.ts';
import { pack } from './tools/pack.ts';
import { speechPlugin } from './tools/speech.ts';
import { build as version } from './tools/version.ts';
// The .bin files go out smaller than they lie in public/data; src/core/files.ts opens both kinds.
let out: string; const packBins: Plugin = { name: 'pack-bins', apply: 'build', configResolved(c) { out = path.resolve(c.root, c.build.outDir, 'data'); }, closeBundle() { if (fs.existsSync(out)) for (const f of fs.readdirSync(out)) if (f.endsWith('.bin')) { const p = path.join(out, f); fs.writeFileSync(p, pack(f, fs.readFileSync(p))); } } };
// CQ_SINGLE: one script without lazy chunks, for tools/build-site.sh
const config = (lang?: string): UserConfig => ({
  define: { __BUILD__: JSON.stringify(version(lang)) },
  plugins: [speak(lang), speechPlugin(bundle, speak, lang), ...(lang ? [] : [packBins]), pages(lang, (other, c) => bundle({ ...config(other), configFile: false, root: c.root, base: c.base, logLevel: c.logLevel, build: { ...config(other).build, outDir: c.build.outDir, assetsDir: c.build.assetsDir, emptyOutDir: false, copyPublicDir: false } }))],
  worker: { plugins: () => [speak(lang)] },
  build: { chunkSizeWarningLimit: 900, ...(process.env.CQ_SINGLE ? { rolldownOptions: { output: { codeSplitting: false } } } : {}) },
});
export default defineConfig(config(process.env.CQ_LANG));
