// What is not translated yet, and what nobody needs any more. `node lang/check.ts` prints the list; test/language.test.ts fails on it.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LANGUAGES } from './languages.ts';
import { NO_TEXT, NO_TEXT_FILES } from './no-text.ts';
import { entry, texts, translate } from './texts.ts';

const root = new URL('../', import.meta.url);
export const sources = readdirSync(new URL('src/', root), { recursive: true, encoding: 'utf8' }).map((f) => `src/${f.replaceAll('\\', '/')}`).filter((f) => /\.[jt]s$/.test(f) && !f.includes('/tools/')).sort();
export const read = (file: string) => readFileSync(new URL(file, root), 'utf8');

const LOOKS_LIKE_CODE = /gl_|vec[234][( ]|^uniform |(?:roughness|metalness)Factor|paveAt|vTone|diffuseColor|reflectedLight|#ifdef|OffscreenCanvas|sans-serif|cursive|^#|rgba?\(|translate\(|px |^M\d|smoothstep|^[a-z-]+:(?:[a-z-]+|\{0\})?$|^--|^data\/|^https?:|^[LR]_|^\.|^\(|vnoise|\) \{|\.(?:html|bin)$/;
/** Would somebody read this? A capital word, an umlaut, or two words next to each other. Single small words cannot be told from ids: put them into files.ts by hand. */
export const isText = (key: string) => !LOOKS_LIKE_CODE.test(key) && (/[äöüÄÖÜß„“–…]/.test(key) || /^\W*[A-ZÄÖÜ][a-zäöüß]/.test(key) || /[A-Za-zäöüß]{2,}[ ,.:!?]+[A-Za-zäöüß{]/.test(key) || /^[A-ZÄÖÜ]{5,}/.test(key) || /[A-ZÄÖÜa-zäöüß]{2,}[,:!?]$/.test(key));
const known = (file: string, key: string) => NO_TEXT.has(key) || NO_TEXT_FILES.includes(file);

/** -> { missing: [[file, text]], unused: [[file or '*', text]] } */
export function check(lang: string) {
  const words = LANGUAGES[lang], used = new Set<string>(), missing = new Map<string, [file: string, key: string]>();
  for (const file of sources) {
    const code = read(file);
    for (const { key } of texts(code, file)) if (isText(key) && !known(file, key) && entry(words, file, key) === undefined) missing.set(`${file} ${key}`, [file, key]);
    translate(code, file, words, (f, key) => used.add(words[f] && Object.hasOwn(words[f], key) ? `${f} ${key}` : `* ${key}`));
  }
  const unused = Object.entries(words).filter(([f]) => f !== 'index.html').flatMap(([f, list]) => Object.keys(list).filter((key) => !used.has(`${f} ${key}`)).map((key): [file: string, key: string] => [f, key]));
  return { missing: [...missing.values()], unused };
}
export function report(lang: string) {
  const { missing, unused } = check(lang), show = (list: [file: string, key: string][]) => list.map(([f, key]) => `  ${f}: ${JSON.stringify(key)}`).join('\n');
  return [missing.length && `${missing.length} German texts without "${lang}", add them to lang/${lang}/ (or to lang/no-text.ts if nobody reads them):\n${show(missing)}`, unused.length && `${unused.length} entries in lang/${lang}/ whose German text is no longer in the source:\n${show(unused)}`].filter(Boolean).join('\n');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const lang of Object.keys(LANGUAGES)) console.log(report(lang) || `${lang}: complete`);
