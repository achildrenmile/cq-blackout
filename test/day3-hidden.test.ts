// Day three is in every build since 0.7.0, with its texts, light, recordings and sounds. The keys that switch its power are in a test build only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import * as common from '../src/story/day3-content.ts';
import * as dawn from '../src/story/day3-dawn-content.ts';
import * as forenoon from '../src/story/day3-forenoon-content.ts';
import * as afternoon from '../src/story/day3-afternoon-content.ts';
import * as evening from '../src/story/day3-evening-content.ts';
import { DAY3, TRIAL } from '../src/core/flags.ts';
import { RECORDED3, day3Lines } from '../src/audio/day3-lines.ts';
import { parts } from '../lang/en/index.ts';

const root = path.resolve(import.meta.dirname, '..');
const build = (trial: boolean) => { const out = mkdtempSync(path.join(tmpdir(), 'cq-day3-')); try { execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', out, '--emptyOutDir', '--logLevel', 'error'], { cwd: root, env: { ...process.env, CQ_TEST: trial ? '1' : '', CQ_SINGLE: '1', NODE_ENV: 'production' }, stdio: 'pipe' });
  const files = readdirSync(out, { recursive: true, encoding: 'utf8' }); return { files, code: files.filter((f) => /\.(js|html|css)$/.test(f)).map((f) => readFileSync(path.join(out, f), 'utf8')).join('\n') }; } finally { rmSync(out, { recursive: true }); } };
const strings = (v: unknown): string[] => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
const src = path.join(root, 'src'), others = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.includes('day3')).map((f) => readFileSync(path.join(src, f), 'utf8')).join('\n');
/** Every sentence of day three that stands nowhere else in the game, in both languages. */
const german = [...new Set(strings([{ ...common }, { ...dawn }, { ...forenoon }, { ...afternoon }, { ...evening }]))].filter((t) => /\s/.test(t) && t.length > 10 && !t.includes('OE0') && !others.includes(t) /* also as a part of a longer one */), english = Object.entries(parts as Record<string, Record<string, string>>).filter(([f]) => f.includes('day3-')).flatMap(([, l]) => Object.values(l)).filter((t) => t.length > 18 && !t.includes('{')), texts = [...german, ...english];
const holds = (code: string, t: string) => [t, JSON.stringify(t).slice(1, -1), t.replaceAll("'", "\\'")].some((e) => code.includes(e));
/** Names of its states, events, saves and shaders. */
const NAMES = ['Dritter Tag', 'Third day', 'save3', 'day3:end', 'd3:work', 'dawn-glow', 'forenoon-call', 'afternoon-hold', 'evening-zero', 'tooMuch', 'powerAt', 'with mains', 'town-cheers', 'grid-bang', 'vacuum-stops', 'd3-cloths', 'summer-street', 'generator-ends', 'town-hum', 'areaMap', 'supplyAt', 'town lights', 'dayGlow'];
/** Of src/day3-keys.ts. */
const KEYS = ['Rosenstrasse', ', engine runs', '6 house', '7 light'];

test('a normal build has the whole third day in both languages, and not the keys that switch its power', () => {
  const { code, files } = build(false); assert.ok(texts.length > 20); assert.deepEqual([...texts, ...NAMES].filter((t) => !holds(code, t)), []); assert.deepEqual([...KEYS, 'cq-test-', 'noindex'].filter((t) => code.includes(t)), []);
  for (const id of RECORDED3) for (const f of [`voice/${id}.mp3`, `voice/en/${id}.mp3`]) assert.ok(files.includes(path.normalize(f)), f);
  for (const f of ['town-cheers', 'washing-machine']) assert.ok(files.includes(path.join('day3', `${f}.mp3`)), f);
});
test('a test build has the keys', () => { const { code } = build(true); assert.deepEqual([...KEYS, 'Dritter Tag', 'cq-test-', 'content="noindex'].filter((t) => !code.includes(t)), []); });
test('nobody hears silence on the third day: every line is recorded', () => { assert.equal(DAY3, true); assert.equal(TRIAL, false); assert.deepEqual(day3Lines().filter((l) => l.pending).map((l) => l.id), []); });
