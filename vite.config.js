import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import { pack } from './tools/pack.mjs';
import { build } from './tools/version.mjs';
// The .bin files go out smaller than they lie in public/data; src/core/files.js opens both kinds.
let out; const packBins = { name: 'pack-bins', apply: 'build', configResolved(c) { out = path.resolve(c.root, c.build.outDir, 'data'); }, closeBundle() { if (fs.existsSync(out)) for (const f of fs.readdirSync(out)) if (f.endsWith('.bin')) { const p = path.join(out, f); fs.writeFileSync(p, pack(f, fs.readFileSync(p))); } } };
// CQ_SINGLE: one script without lazy chunks, for tools/build-site.sh
export default defineConfig({ define: { __BUILD__: JSON.stringify(build()) }, plugins: [packBins], build: { chunkSizeWarningLimit: 900, ...(process.env.CQ_SINGLE ? { rolldownOptions: { output: { codeSplitting: false } } } : {}) } });
