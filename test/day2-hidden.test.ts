// The second day is for a test build only: a normal build carries neither its menu nor one of its sentences.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import * as morning from '../src/story/day2-content.ts';
import * as midday from '../src/story/day2-midday-content.ts';
import * as afternoon from '../src/story/day2-afternoon-content.ts';
import * as evening from '../src/story/day2-evening-content.ts';
import { DAY2, SHELF } from '../src/core/flags.ts';
import { RECORDED, GENDER2, day2Lines } from '../src/audio/day2-lines.ts';
import { GENDER, PENDING } from '../src/audio/voice-lines.ts';
import english1 from '../lang/en/day2.ts';
import english3 from '../lang/en/day2-midday.ts';
import english2 from '../lang/en/day2-afternoon.ts';
import english4 from '../lang/en/day2-evening.ts';

const day2 = { morning, midday, afternoon, evening, SAY: { ...morning.SAY, ...midday.SAY, ...afternoon.SAY, ...evening.SAY } }, english = { ...english1, ...english3, ...english2, ...english4 };
const root = path.resolve(import.meta.dirname, '..');
const build = (on: boolean) => { const out = mkdtempSync(path.join(tmpdir(), 'cq-day2-')); try { execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', out, '--emptyOutDir', '--logLevel', 'error'], { cwd: root, env: { ...process.env, CQ_DAY2: on ? '1' : '', CQ_SINGLE: '1', NODE_ENV: 'production' }, stdio: 'pipe' });
  const files = readdirSync(out, { recursive: true, encoding: 'utf8' }).filter((f) => /\.(js|html|css)$/.test(f)); if (!on) assert.deepEqual(files.filter((f) => f.includes('day2')), []); return files.map((f) => readFileSync(path.join(out, f), 'utf8')).join('\n'); } finally { rmSync(out, { recursive: true }); } };
const strings = (v: unknown): string[] => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
/** Every sentence of day two that stands nowhere else in the game, in both languages. */
const src = path.join(root, 'src'), others = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.includes('day2')).map((f) => readFileSync(path.join(src, f), 'utf8')).join('\n'), said = [...new Set(strings([{ ...day2 }]))].filter((t) => /\s/.test(t) && t.length > 14 && !t.includes('OE0') /* a callsign is put in while the game runs */ && !others.includes(`'${t}'`)), texts = [...said, ...Object.values(english as Record<string, string>).filter((t) => t.length > 24 && !t.includes('{'))];
const holds = (code: string, t: string) => [t, JSON.stringify(t).slice(1, -1), t.replaceAll("'", "\\'")].some((e) => code.includes(e));

test('a normal build has no menu entry, no state and no sentence of the second day', () => {
  const code = build(false); assert.ok(said.length > 100, String(said.length)); assert.deepEqual(texts.filter((t) => holds(code, t)), []);
  for (const t of ['Zweiter Tag', 'Second day', 'Testversion', 'Test version', 'cq-test-', 'save2', 'd2-wake', 'd2:node', 'd2m:', 'M36 60V', 'guiding', 'd2a-', 'd2a:node', 'cover-map', 'Stollenweg 9', 'd2e-', 'evening:end', 'sheet:put', 'far-radio', 'mesh-storm', 'sound:play', '.paper', 'noindex', 'Sonnwendhof, dritter', 'wall by day', 'street by day', 'daySky', 'dayK', 'peakLit', 'sunup', 'AB 209 CQ', 'd2:tank', 'brandstaetter', 'uniform float flow']) assert.ok(!code.includes(t), t);
});
test('a test build has it, says that it is one, stays away from search engines and has saves of its own', () => {
  const code = build(true); assert.deepEqual(texts.filter((t) => !holds(code, t)), []); for (const t of ['Zweiter Tag', 'Second day', 'Testversion', 'Test version', 'content="noindex', '<title>TEST ', 'cq-test-']) assert.ok(code.includes(t), t);
  assert.ok(!/['"`]cq-(lang|settings|view|page|save|last)['"`]/.test(code), 'a name from the normal game');
});
test('nobody hears silence in the normal game: as long as it is off, day two may lack recordings', () => {
  assert.equal(DAY2, false); assert.equal(SHELF, 'cq-'); assert.deepEqual(PENDING, []); if (DAY2) assert.deepEqual(day2Lines().filter((l) => l.pending).map((l) => l.id), []);
  assert.deepEqual(RECORDED.filter((id) => !day2.SAY[id]), []); for (const l of day2Lines()) assert.ok(GENDER[l.voice] ?? GENDER2[l.voice], l.voice);
});
