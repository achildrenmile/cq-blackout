import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from '../tools/version.mjs';
import config from '../vite.config.js';

test('the build says which version it is', () => {
  const sha = '6e8e550'.padEnd(40, '0'), dateOf = () => '26.12.2026';
  assert.equal(build(undefined, { version: '0.2.1', sha, dateOf }), 'Beta 2.1 · 26.12.2026 · 6e8e550'); assert.equal(build(undefined, { version: '0.2.1', sha: '' }), 'Beta 2.1 · lokal'); assert.equal(build(undefined, { version: '1.0.0', sha: '' }), '1.0.0 · lokal');
  assert.equal(build(undefined, { version: '0.3.0', sha, dateOf }), 'Beta 3 · 26.12.2026 · 6e8e550'); assert.equal(build('en', { version: '0.3.0', sha, dateOf }), 'Beta 3 · 26 Dec 2026 · 6e8e550'); assert.equal(build('en', { version: '0.3.10', sha, dateOf: () => '05.01.2027' }), 'Beta 3.10 · 5 Jan 2027 · 6e8e550'); assert.equal(build('en', { version: '0.3.0', sha: '' }), 'Beta 3 · local');
  assert.match(JSON.parse(config.define.__BUILD__), /^Beta \d+(\.\d+)? · (\d\d\.\d\d\.\d{4} · [0-9a-f]{7}|lokal)$/);
  assert.match(readFileSync(new URL('../src/ui/ui.js', import.meta.url), 'utf8'), /__BUILD__/);
  const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')); assert.equal(read('package-lock.json').version, read('package.json').version);
});
