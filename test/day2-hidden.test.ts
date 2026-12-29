// What a normal build carries and what only a test build has. The second day is in both since 0.6.0. A day that is not finished stays out of the normal one: put its sentences and names into `hidden`.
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
import { DAY2, SHELF, TRIAL } from '../src/core/flags.ts';
import { RECORDED, GENDER2, day2Lines } from '../src/audio/day2-lines.ts';
import { GENDER, PENDING } from '../src/audio/voice-lines.ts';
import english1 from '../lang/en/day2.ts';
import english3 from '../lang/en/day2-midday.ts';
import english2 from '../lang/en/day2-afternoon.ts';
import english4 from '../lang/en/day2-evening.ts';

const day2 = { morning, midday, afternoon, evening, SAY: { ...morning.SAY, ...midday.SAY, ...afternoon.SAY, ...evening.SAY } }, english = { ...english1, ...english3, ...english2, ...english4 };
const root = path.resolve(import.meta.dirname, '..');
/** Of a day that hangs on TRIAL (src/core/flags.ts): sentences, ids, names in the menu. Third day: not begun. */
const hidden: string[] = ['Dritter Tag', 'Third day', 'd3-', 'save3'], trial = ['Testversion', 'Test version', 'cq-test-', 'noindex', '<title>TEST '];
const build = (on: boolean) => { const out = mkdtempSync(path.join(tmpdir(), 'cq-day2-')); try { execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', out, '--emptyOutDir', '--logLevel', 'error'], { cwd: root, env: { ...process.env, CQ_TEST: on ? '1' : '', CQ_DAY3: '', CQ_SINGLE: '1', NODE_ENV: 'production' }, stdio: 'pipe' });
  const files = readdirSync(out, { recursive: true, encoding: 'utf8' }).filter((f) => /\.(js|html|css|mp3)$/.test(f)); return files.map((f) => (f.endsWith('.mp3') ? f /* of a recording the name */ : readFileSync(path.join(out, f), 'utf8'))).join('\n'); } finally { rmSync(out, { recursive: true }); } };
const strings = (v: unknown): string[] => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
/** Every sentence of day two that stands nowhere else in the game, in both languages. */
const src = path.join(root, 'src'), others = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.includes('day2')).map((f) => readFileSync(path.join(src, f), 'utf8')).join('\n'), said = [...new Set(strings([{ ...day2 }]))].filter((t) => /\s/.test(t) && t.length > 14 && !t.includes('OE0') /* a callsign is put in while the game runs */ && !others.includes(`'${t}'`)), texts = [...said, ...Object.values(english as Record<string, string>).filter((t) => t.length > 24 && !t.includes('{'))];
const holds = (code: string, t: string) => [t, JSON.stringify(t).slice(1, -1), t.replaceAll("'", "\\'")].some((e) => code.includes(e));

test('a normal build has the whole second day in both languages, and nothing that is for a test build only', () => {
  const code = build(false); assert.ok(said.length > 100, String(said.length)); assert.deepEqual(texts.filter((t) => !holds(code, t)), []);
  for (const t of ['Zweiter Tag', 'Second day', 'save2', 'd2-wake', 'd2m:', 'd2a-', 'd2e-', 'sheet:put', 'storm-snow', 'wall by day', 'd2:tank', ...RECORDED.flatMap((id) => [`voice/${id}.mp3`, `voice/en/${id}.mp3`])]) assert.ok(code.includes(t), t);
  assert.deepEqual([...trial, ...hidden].filter((t) => code.includes(t)), []);
});
test('a test build says that it is one, stays away from search engines and has saves of its own', () => {
  const code = build(true); assert.deepEqual(trial.filter((t) => !code.includes(t)), []);
  assert.ok(!/['"`]cq-(lang|settings|view|page|save|last)['"`]/.test(code), 'a name from the normal game');
});
test('nobody hears silence in the normal game: every line of both days is recorded', () => {
  assert.equal(TRIAL, false); assert.equal(DAY2, true); assert.equal(SHELF, 'cq-'); assert.deepEqual(PENDING, []); assert.deepEqual(day2Lines().filter((l) => l.pending).map((l) => l.id), []);
  assert.deepEqual(RECORDED.filter((id) => !day2.SAY[id]), []); for (const l of day2Lines()) assert.ok(GENDER[l.voice] ?? GENDER2[l.voice], l.voice);
});
