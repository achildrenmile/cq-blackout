// The third day is for its own test build: neither a normal build nor one with day two carries a piece of its light.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DAY3 } from '../src/core/flags.ts';

const root = path.resolve(import.meta.dirname, '..'), PARTS = ['areaMap', 'supplyAt', 'savingOf', 'town lights', 'rooms with mains', 'dayGlow', 'tooMuch', 'next place', 'day3'];
const build = (two: string, three: string) => { const out = mkdtempSync(path.join(tmpdir(), 'cq-day3-power-')); try { execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', out, '--emptyOutDir', '--logLevel', 'error'], { cwd: root, env: { ...process.env, CQ_DAY2: two, CQ_DAY3: three, CQ_SINGLE: '1', NODE_ENV: 'production' }, stdio: 'pipe' });
  const files = readdirSync(out, { recursive: true, encoding: 'utf8' }).filter((f) => /\.(js|html|css)$/.test(f)); return files.map((f) => f + readFileSync(path.join(out, f), 'utf8')).join('\n'); } finally { rmSync(out, { recursive: true }); } };
test('no flag, no third day', () => { assert.equal(DAY3, false); const code = build('', ''); assert.deepEqual(PARTS.filter((p) => code.includes(p)), []); });
test('the flag of day two does not bring it either', () => { const code = build('1', ''); assert.deepEqual(PARTS.filter((p) => code.includes(p)), []); });
test('its own flag does, and day two with it', () => { const code = build('', '1'); for (const p of ['areaMap', 'supplyAt', 'town lights', 'tooMuch', 'Zweiter Tag']) assert.ok(code.includes(p), p); });
