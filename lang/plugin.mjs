// Vite: the same game in another language. `vite build` makes index.html (German) and then en.html with its own script, so that nobody loads texts they do not read.
// While working on it: CQ_LANG=en npm run dev
import path from 'node:path';
import { LANGUAGES } from './languages.mjs';
import { translate } from './texts.mjs';

/** Puts the texts of `lang` into every file under src/. Also needed for the workers, they paint signs and papers. */
export function speak(lang) {
  const words = LANGUAGES[lang]; let root = process.cwd();
  return {
    name: 'cq-lang', enforce: 'pre', configResolved(c) { root = c.root; },
    transform(code, id) {
      const file = path.relative(root, id.split('?')[0]).split(path.sep).join('/'); if (!words || !/^src\/.*\.[jt]s$/.test(file)) return null;
      return { code: translate(code, file, words), map: null };
    },
    transformIndexHtml: { order: 'pre', handler: (html, { server, path: at }) => (at.endsWith('/index.html') ? page(server ? html.replace('if (want !== here)', 'if (false)') : html, words) : html) } // the dev server knows only one language,
  };
}
export function page(html, words) {
  for (const [from, to] of Object.entries(words?.['index.html'] ?? {})) { if (!html.includes(from)) throw new Error(`index.html: "${from}" not found, see lang/en/page.js`); html = html.replaceAll(from, to); }
  return html;
}
/** Names the page after its language and builds the other languages into the same folder. */
export function pages(lang, build) {
  let config;
  return {
    name: 'cq-pages', apply: 'build', enforce: 'post', configResolved(c) { config = c; },
    generateBundle: { order: 'post', handler(_, bundle) { const html = bundle['index.html']; if (!lang || !html) return; delete bundle['index.html']; this.emitFile({ type: 'asset', fileName: `${lang}.html`, source: html.source }); } },
    async closeBundle() { if (!lang) for (const other of Object.keys(LANGUAGES)) await build(other, config); },
  };
}
