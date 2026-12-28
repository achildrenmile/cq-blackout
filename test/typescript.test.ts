// Everything of our own is TypeScript. Node runs it as it is, so there is no reason for a new .js file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

/** Files that have to stay JavaScript, each with its reason: somebody else's code, or a tool that takes nothing else. */
const JAVASCRIPT: Record<string, string> = {};

const root = new URL('../', import.meta.url);
test('no JavaScript files, except those with a reason', () => {
  // also what is not committed yet; what .gitignore names is built or installed and does not count
  const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 }).split('\0').filter((f) => f && existsSync(new URL(encodeURI(f), root)));
  assert.ok(files.includes('src/main.ts'), 'the list of files is the one of this repository');
  const found = files.filter((f) => /\.[cm]?jsx?$/i.test(f));
  assert.deepEqual(found.filter((f) => !JAVASCRIPT[f]), [], 'write it in TypeScript, see "TypeScript" in docs/architecture.md');
  assert.deepEqual(Object.keys(JAVASCRIPT).filter((f) => !found.includes(f)), [], 'an exception that is no longer needed');
});
