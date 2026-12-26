import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from '../tools/version.mjs';
import config from '../vite.config.js';

test('the build says which version it is', () => {
  const sha = '6e8e550'.padEnd(40, '0'), dateOf = () => '26.12.2026';
  assert.equal(build(undefined, { version: '2.2.0', sha, dateOf }), 'Version 2.2.0 Beta · 26.12.2026 · 6e8e550'); assert.equal(build('en', { version: '2.2.0', sha, dateOf }), 'Version 2.2.0 Beta · 26 Dec 2026 · 6e8e550');
  assert.equal(build('en', { version: '2.10.3', sha, dateOf: () => '05.01.2027' }), 'Version 2.10.3 Beta · 5 Jan 2027 · 6e8e550');
  assert.equal(build(undefined, { version: '2.2.0', sha: '' }), 'Version 2.2.0 Beta · lokal'); assert.equal(build('en', { version: '2.2.0', sha: '' }), 'Version 2.2.0 Beta · local');
  assert.match(JSON.parse(config.define.__BUILD__), /^Version \d+\.\d+\.\d+ Beta · (\d\d\.\d\d\.\d{4} · [0-9a-f]{7}|lokal)$/);
  assert.match(readFileSync(new URL('../src/ui/ui.js', import.meta.url), 'utf8'), /__BUILD__/);
  const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')); assert.equal(read('package-lock.json').version, read('package.json').version);
});
