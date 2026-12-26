// For tests and tools: import this file, then import('../src/story/day1.js?lang=en') gives the module, and everything it imports, in English.
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGUAGES } from './languages.mjs';
import { translate } from './texts.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
registerHooks({
  resolve(name, context, next) {
    const r = next(name, context), lang = /\?lang=(\w+)$/.exec(context.parentURL ?? '')?.[1];
    return lang && r.url.startsWith('file:') && r.url.includes('/src/') && !r.url.includes('?') ? { ...r, url: `${r.url}?lang=${lang}` } : r;
  },
  load(url, context, next) {
    const lang = /\?lang=(\w+)$/.exec(url)?.[1], r = next(url, context); if (!lang) return r;
    return { ...r, source: translate(String(r.source), path.relative(root, fileURLToPath(url)).split(path.sep).join('/'), LANGUAGES[lang]) };
  },
});
