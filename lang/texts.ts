// Finds the texts in a source file and puts another language in their place. Used by the build (vite.config.ts) and by the tests, never by the game itself.
//
// The German text in the source is the key: 'Karte' or, with values in it, `Noch ${n} Meter` as "Noch {0} Meter". So the German files need no marks and no ids.
// A catalogue is { 'src/ui/map.ts': { 'Karte': 'Map' }, '*': { ... } }: first the file's own entries, then those for all files.
import { parseSync } from 'vite';

/** The texts of one source file, German to the other language. */
export type Words = Record<string, string>;
/** All of one language: { file: words }, '*' holds for every file. */
export type Catalogue = Record<string, Words>;
export type Text = { key: string; start: number; end: number; parts: [from: number, to: number][] };
/** What this file reads of a node of the parsed source. */
type Node = { type: string; start: number; end: number; value?: unknown; computed?: boolean; expression?: Node; quasis?: { value: { cooked: string } }[]; expressions?: Node[] };

const SKIP = new Set(['ImportDeclaration', 'ExportAllDeclaration', 'ImportExpression', 'TaggedTemplateExpression']);
const WRAPS = new Set(['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression', 'TSTypeAssertion', 'TSInstantiationExpression']); // the value is in .expression, beside it only a type
const parsed = (code: string, file: string) => { const { program, errors } = parseSync(file, code, { lang: file.endsWith('.ts') ? 'ts' : 'js', sourceType: 'module' }); if (errors.length) throw new Error(`${file}: ${errors[0].message}`); return program; };

/** -> [{ key, start, end, parts }] in the order of the file; parts: the expressions of a template. Object keys and import paths are no texts, except keys with a space in them: these are sentences to be exchanged (VARIANTS in cases-content.ts). */
export function texts(code: string, file: string) {
  const found: Text[] = [];
  (function walk(at: unknown, slot: string | null) {
    if (!at || typeof at !== 'object') return;
    if (Array.isArray(at)) { for (const n of at) walk(n, slot); return; }
    const node = at as Node;
    if (typeof node.type !== 'string' || SKIP.has(node.type)) return;
    if (node.type.startsWith('TS')) { if (WRAPS.has(node.type)) walk(node.expression, slot); return; } // 'winter' | 'summer' is a type, no text
    if (node.type === 'Literal') { if (typeof node.value === 'string' && (slot !== 'key' || node.value.includes(' '))) found.push({ key: node.value, start: node.start, end: node.end, parts: [] }); return; }
    if (node.type === 'TemplateLiteral') found.push({ key: node.quasis!.map((q, i) => (i ? `{${i - 1}}` : '') + q.value.cooked).join(''), start: node.start, end: node.end, parts: node.expressions!.map((e) => [e.start, e.end]) });
    for (const [k, v] of Object.entries(node)) if (k !== 'type') walk(v, k === 'key' && !node.computed ? 'key' : k);
  })(parsed(code, file), null);
  return found;
}

/** The entry of a text in a catalogue, or undefined. */
export const entry = (words: Catalogue, file: string, key: string) => [words[file], words['*']].find((w) => w && Object.hasOwn(w, key))?.[key];

/** Replaces every text of the file that has an entry. onUse(file, key) hears about each one. */
export function translate(code: string, file: string, words: Catalogue, onUse: (file: string, key: string) => unknown = () => {}) {
  const list = texts(code, file).map((t) => ({ ...t, to: entry(words, file, t.key)! })).filter((t) => t.to !== undefined);
  const raw = (s: string) => s.replace(/[\\`]|\$(?=\{)/g, '\\$&');
  function range(from: number, to: number): string { // the source from..to with all outermost texts in it replaced
    let out = '', at = from;
    for (const t of list) {
      if (t.start < at || t.end > to) continue;
      onUse(file, t.key); out += code.slice(at, t.start); at = t.end;
      if (!t.parts.length) { out += JSON.stringify(t.to); continue; }
      out += '`' + t.to.split(/\{(\d+)\}/).map((s, i) => (i % 2 ? '${' + range(...t.parts[+s]) + '}' : raw(s))).join('') + '`';
    }
    return out + code.slice(at, to);
  }
  return range(0, code.length);
}
