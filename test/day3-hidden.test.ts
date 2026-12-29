// Day three is not finished: neither a normal build nor a test build without CQ_DAY3 carries anything of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import * as common from '../src/story/day3-content.ts';
import * as dawn from '../src/story/day3-dawn-content.ts';
import * as forenoon from '../src/story/day3-forenoon-content.ts';
import * as afternoon from '../src/story/day3-afternoon-content.ts';
import * as evening from '../src/story/day3-evening-content.ts';
import { DAY3 } from '../src/core/flags.ts';
import { parts } from '../lang/en/index.ts';

const root = path.resolve(import.meta.dirname, '..');
const build = (day: '' | 'test' | '3') => { const out = mkdtempSync(path.join(tmpdir(), 'cq-day3-')); try { execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', out, '--emptyOutDir', '--logLevel', 'error'], { cwd: root, env: { ...process.env, CQ_TEST: day === 'test' ? '1' : '', CQ_DAY3: day === '3' ? '1' : '', CQ_SINGLE: '1', NODE_ENV: 'production' }, stdio: 'pipe' });
  const files = readdirSync(out, { recursive: true, encoding: 'utf8' }).filter((f) => /\.(js|html|css)$/.test(f)); assert.equal(existsSync(path.join(out, 'day3')), day === '3', 'its sounds lie in the build only then'); if (day !== '3') assert.deepEqual(files.filter((f) => f.includes('day3')), []); return files.map((f) => readFileSync(path.join(out, f), 'utf8')).join('\n'); } finally { rmSync(out, { recursive: true }); } };
const strings = (v: unknown): string[] => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
const src = path.join(root, 'src'), others = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.includes('day3')).map((f) => readFileSync(path.join(src, f), 'utf8')).join('\n');
/** Every sentence of day three that stands nowhere else in the game, in both languages. */
const german = [...new Set(strings([{ ...common }, { ...dawn }, { ...forenoon }, { ...afternoon }, { ...evening }]))].filter((t) => /\s/.test(t) && t.length > 10 && !t.includes('OE0') && !others.includes(t) /* also as a part of a longer one */), english = Object.entries(parts as Record<string, Record<string, string>>).filter(([f]) => f.includes('day3-')).flatMap(([, l]) => Object.values(l)).filter((t) => t.length > 18 && !t.includes('{')), texts = [...german, ...english];
const holds = (code: string, t: string) => [t, JSON.stringify(t).slice(1, -1), t.replaceAll("'", "\\'")].some((e) => code.includes(e));
/** Names of its states, events, saves and shaders. */
const NAMES = ['Dritter Tag', 'Third day', 'save3', 'day3:end', 'd3:work', 'dawn-glow', 'forenoon-call', 'afternoon-hold', 'evening-zero', 'tooMuch', 'powerAt', 'with mains', 'town-cheers', 'grid-bang', 'vacuum-stops', 'd3-cloths', 'summer-street', 'generator-ends', 'town-hum'];

for (const [name, day] of [['a normal build', ''], ['a test build without it', 'test']] as const) test(`${name} has nothing of the third day`, () => { const code = build(day); assert.ok(texts.length > 20); assert.deepEqual([...texts, ...NAMES].filter((t) => holds(code, t)), []); });
test('a build with day three has it, and day two as well', () => { const code = build('3'); assert.deepEqual(texts.filter((t) => !holds(code, t)), []); for (const t of ['Zweiter Tag', 'Dritter Tag', 'Third day', 'save2', 'save3', 'cq-test-', 'content="noindex']) assert.ok(code.includes(t), t); });
test('it is off in the tests', () => { assert.equal(DAY3, false); });
