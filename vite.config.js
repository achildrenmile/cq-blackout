import { defineConfig } from 'vite';
// CQ_SINGLE: one script without lazy chunks, for tools/build-site.sh
export default defineConfig({ build: { chunkSizeWarningLimit: 900, ...(process.env.CQ_SINGLE ? { rolldownOptions: { output: { codeSplitting: false } } } : {}) } });
