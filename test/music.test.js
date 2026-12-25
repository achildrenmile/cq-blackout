import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createMusic } from '../src/audio/music.js';
import { STATES } from '../src/story/day1.js';

const flush = () => new Promise((r) => setTimeout(r, 5));
function setup() {
  const log = [];
  const audio = { async play(data, o) { const name = await data; log.push(['play', name, o.level]); return { level: (v) => log.push(['level', name, v]), stop: () => log.push(['stop', name]) }; } };
  return { log, music: createMusic({ on() {} }, audio, { load: async (n) => n }) };
}

test('every piece named in the code exists as a file', () => {
  for (const f of ['src/audio/music.js', 'src/story/opening.js', 'src/story/closing.js']) {
    const code = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    for (const [, n] of code.matchAll(/(?:once|bed|file)\('(\w+)'/g)) assert.ok(existsSync(new URL(`../public/music/${n}.mp3`, import.meta.url)), n);
  }
});

test('music follows the mission and changes pieces only when needed', async () => {
  const { log, music } = setup();
  music.update(0.1, 'request'); await flush();
  assert.deepEqual(log.map((l) => l.slice(0, 2)), [['play', 'dark']]);
  music.update(0.1, 'compose'); await flush();
  assert.equal(log.at(-1)[0], 'level');
  music.update(0.1, 'return'); await flush();
  assert.ok(log.some((l) => l[0] === 'stop' && l[1] === 'dark') && log.some((l) => l[0] === 'play' && l[1] === 'hope'));
  for (const s of STATES) music.update(0.1, s);
});

test('music off means silence, and it comes back', async () => {
  const { log, music } = setup();
  music.update(0.1, 'climb'); await flush();
  music.set(false); await flush();
  assert.equal(log.at(-1)[2], 0);
  assert.equal(await music.once('hit'), null);
  music.set(true); await flush();
  assert.ok(log.at(-1)[2] > 0);
});
