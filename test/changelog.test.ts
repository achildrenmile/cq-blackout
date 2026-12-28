import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { notes, versions } from '../tools/release-notes.ts';

test('the change log knows the version of the game and tells it in both languages', () => {
  const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')), list = versions().filter((v) => v !== 'Next');
  assert.equal(list[0], version, 'the newest section of CHANGELOG.md and the version in package.json belong together');
  assert.equal(new Set(list).size, list.length);
  const order = (v: string) => v.split('.').reduce((n: number, x) => n * 1000 + +x, 0);
  list.forEach((v, i) => { assert.match(v, /^\d+\.\d+\.\d+$/); if (i) assert.ok(order(v) < order(list[i - 1]), `${v} comes after ${list[i - 1]}`); assert.match(notes(v), /\*\*Deutsch\*\*\n- [^]+\*\*English\*\*\n- /); });
  assert.ok(['Next', undefined].includes(versions().find((v) => !/^\d/.test(v)))); if (versions().includes('Next')) assert.equal(versions()[0], 'Next');
});

test('the notes of a version are its own section only', () => {
  const text = '# x\n\n## 0.2.0\n\n- b\n\n## 0.1.0\n\n- a\n';
  assert.equal(notes('0.2.0', text), '- b'); assert.equal(notes('0.1.0', text), '- a'); assert.throws(() => notes('0.2', text)); assert.throws(() => notes('0.3.0', text));
});
