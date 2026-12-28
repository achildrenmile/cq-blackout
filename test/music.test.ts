import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createMusic } from '../src/audio/music.ts';
import { STATES } from '../src/story/day1.ts';

/** Only what music needs: play(). */
type Fake = Parameters<typeof createMusic>[1];
/** A piece is only its name here. */
type Load = NonNullable<NonNullable<Parameters<typeof createMusic>[2]>['load']>;
const flush = () => new Promise((r) => setTimeout(r, 5));
function setup() {
  const log: [what: string, name: string, level?: number][] = [];
  const audio = { async play(data: Promise<string>, o: { level: number }) { const name = await data; log.push(['play', name, o.level]); return { level: (v: number) => log.push(['level', name, v]), stop: () => log.push(['stop', name]) }; } };
  return { log, music: createMusic({ on: () => () => {} }, audio as unknown as Fake, { load: (async (n: string) => n) as unknown as Load }) };
}

test('every piece named in the code exists as a file', () => {
  for (const f of ['src/audio/music.ts', 'src/story/opening.ts', 'src/story/closing.ts']) {
    const code = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    for (const [, n] of code.matchAll(/(?:once|bed|file)\('(\w+)'/g)) assert.ok(existsSync(new URL(`../public/music/${n}.mp3`, import.meta.url)), n);
  }
});

test('music follows the mission and changes pieces only when needed', async () => {
  const { log, music } = setup();
  music.update(0.1, 'request'); await flush();
  assert.deepEqual(log.map((l) => l.slice(0, 2)), [['play', 'dark']]);
  music.update(0.1, 'compose'); await flush();
  assert.equal(log.at(-1)![0], 'level');
  music.update(0.1, 'return'); await flush();
  assert.ok(log.some((l) => l[0] === 'stop' && l[1] === 'dark') && log.some((l) => l[0] === 'play' && l[1] === 'hope'));
  for (const s of STATES) music.update(0.1, s);
});

test('music off means silence, and it comes back', async () => {
  const { log, music } = setup();
  music.update(0.1, 'climb'); await flush();
  music.set(false); await flush();
  assert.equal(log.at(-1)![2], 0);
  assert.equal(await music.once('hit'), null);
  music.set(true); await flush();
  assert.ok(log.at(-1)![2]! > 0);
});

test('the title music is loaded once, and the switch on the title works', async () => {
  const log: number[] = [], asked: string[] = [], audio = { async play(data: Promise<unknown>, o: { level: number }) { await data; log.push(o.level); return { level: (v: number) => log.push(v), stop() {} }; } };
  const music = createMusic({ on: () => () => {} }, audio as unknown as Fake, { load: (async (n: string) => { asked.push(n); return n; }) as unknown as Load });
  music.bed('dark', 0.34, 1.5); music.bed('dark', 0.34, 1.5); music.preload(); await flush(); assert.equal(asked.filter((n) => n === 'dark').length, 1);
  music.set(false); await flush(); assert.equal(log.at(-1), 0); music.set(true); await flush(); assert.equal(log.at(-1), 0.34);
});
test('music that could not be loaded is asked for again', async () => {
  let tries = 0; const audio = { play: async (data: Promise<unknown>) => ((await data) ? { level() {}, stop() {} } : null) }, music = createMusic({ on: () => () => {} }, audio as unknown as Fake, { load: (async () => (++tries > 1 ? 'x' : null)) as unknown as Load });
  music.bed('dark', 0.3); await flush(); music.bed('dark', 0.3); await flush(); assert.equal(tries, 2);
});
