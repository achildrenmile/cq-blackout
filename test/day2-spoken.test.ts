// What is recorded for day two is also heard: the voice looks a sentence up by the text on the screen, so that text has to lead to the recording, in both languages. And what somebody says on the way is not lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import '../lang/node.ts';
import { createBus, type Bus } from '../src/core/bus.ts';
import { air } from '../src/core/weather.ts';
import { createRng } from '../src/core/rng.ts';
import { createAsides } from '../src/story/asides.ts';
import { SAY } from '../src/story/day2-content.ts';
import { createGame, play } from './play-day2.ts';
import type { StoryState } from '../src/core/events.ts';

registerHooks({ // the players of a whole day in English as well: what they import from src is translated by lang/node.ts, they themselves are not
  resolve(name, context, next) { const r = next(name, context), en = context.parentURL?.endsWith('?lang=en'); return en && r.url.includes('/test/play-') && !r.url.includes('?') ? { ...r, url: `${r.url}?lang=en` } : r; },
  load(url, context, next) { return next(url.includes('/test/play-') ? url.split('?')[0] : url, context); },
});
for (const [language, q] of [['German', ''], ['English', '?lang=en']]) test(`${language}: every recorded line of day two is found by the text that is really shown`, async () => {
  const { createDay, dayByChance, playDay } = await import(`./play-whole-day.ts${q}`) as typeof import('./play-whole-day.ts'), { day2Lines } = await import(`../src/audio/day2-lines.ts${q}`) as typeof import('../src/audio/day2-lines.ts'), { createVoice } = await import('../src/audio/voice.ts');
  const lines = day2Lines().filter((l) => !l.pending), shown = new Set<string>(), silent = new Set<string>();
  const say = async () => true, voice = createVoice(createBus(), { say, hush() {} }, { lines, load: async () => null });
  const is = (text: string, seen: string) => text.length === seen.length && [...text].every((c, i) => c === seen[i] || seen[i] === '·'), found = new Set<string>();
  const watch = (bus: Bus) => { bus.on('dialog', (e) => { if (!e.silent) for (const l of e.lines) shown.add(l); }); bus.on('aside:say', (e) => { for (const l of e.lines) if (!l.quiet) shown.add(l.full ?? l.text); }); };
  for (let i = 1; i <= 300; i++) { const day = dayByChance(createRng(i)), d = createDay(day); watch(d.bus); playDay(d, day); }
  // what nobody does there: the parts of the node in another order, and calling Jakob without a message
  const early = await import(`./play-day2.ts${q}`) as typeof import('./play-day2.ts'), late = await import(`./play-day2-afternoon.ts${q}`) as typeof import('./play-day2-afternoon.ts'), g = early.createGame({}), way = { order: ['battery', 'switch'] as ('battery' | 'switch')[] }, h = late.createGame({ walk: true }); watch(g.bus); watch(h.bus);
  early.play(g, way); g.story.restore({ ...g.story.snapshot(), state: 'way', modal: null }); for (let i = 0; i < 2; i++) { g.bus.emit('radio:mode', { mode: 'pmr' }); g.bus.emit('radio:call', {}); g.tick(3); } let calls = 0;
  late.play(h, { walk: true, each: () => { if (h.story.state === 'carry' && !h.dialog && calls < 2) { calls++; h.pos.x = 100; h.bus.emit('radio:mode', { mode: 'pmr' }); h.bus.emit('radio:call', {}); h.tick(3); } } });
  for (const seen of shown) for (const l of lines) if (is(l.text, seen)) { found.add(l.id); if (!voice.has(seen)) silent.add(l.id); }
  assert.deepEqual([...silent], [], 'shown, but the voice does not find the recording');
  assert.deepEqual(lines.map((l) => l.id).filter((id) => !found.has(id)), [], 'never shown');
});

/** A morning with the real list of what is said on the way, and a voice that takes its time. */
function morning() {
  Object.assign(air, { fall: 0, fog: 0 }); // a dry winter morning
  const g = createGame({}), said: string[] = [], over: string[] = []; let blocked = false, voice: { text: string; left: number; done(whole: boolean): void } | null = null; const stop = () => { voice?.done(false); voice = null; };
  const asides = createAsides({ bus: g.bus, say: (text) => { stop(); said.push(text); return new Promise((done) => { voice = { text, left: 6, done }; }); }, stop, speaking: () => !!voice, blocked: () => blocked || !!g.dialog, state: () => g.story.state as StoryState });
  /** story: does the game go on meanwhile? */
  const run = async (seconds: number, story = true) => { for (let t = 0; t < seconds; t += 0.1) { if (voice && (voice.left -= 0.1) <= 0) { over.push(voice.text); voice.done(true); voice = null; } await Promise.resolve(); await Promise.resolve(); if (story) g.story.update(0.1); asides.update(0.1); } };
  const until = async (done: () => boolean) => { for (let i = 0; i < 400 && !done(); i++) { if (g.story.state === 'light' && !g.dialog) g.pos.x = 700; if (g.dialog) { const ids = g.dialog.choices!.map((c) => c.id), b = g.story.snapshot().repair!; g.choose(ids.find((id) => ['work', 'water', 'kind'].includes(id)) ?? (ids.includes('part:antenna') ? !b.antenna ? 'part:antenna' : !b.battery ? 'part:battery' : 'part:switch' : ids[0])); } else if (g.story.work) { g.bus.emit('player:interact', { id: 'd2:node' }); await run(4); g.bus.emit('input:release'); } else await run(0.5); } assert.ok(done(), g.story.state); };
  return { g, said, over, run, until, stop, block(on: boolean) { blocked = on; } };
}
const [WINTER, WINDOW, GREEN] = ['d2-way-winter', 'd2-way-window', 'd2-live-0'].map((id) => SAY[id].text), count = (list: string[], text: string) => list.filter((t) => t === text).length;
/** On the way, Jakob has begun with the weather. */
async function under() {
  Object.assign(air, { fall: 0, fog: 0 }); let way: ReturnType<ReturnType<typeof createGame>['story']['snapshot']> | null = null; const first = createGame({}); play(first, { each: (g) => { if (g.story.state === 'way') way ??= g.story.snapshot(); } });
  const m = morning(); m.g.pos.x = 12; assert.ok(m.g.story.restore(way!)); await m.until(() => m.said.includes(WINTER)); await m.run(1.5); return m;
}
/** As travel:skip in main.ts. */
async function skip(m: Awaited<ReturnType<typeof under>>, x: number) { m.stop(); m.block(true); await m.run(1, false); m.g.pos.x = x; m.block(false); }

test('who takes the short way while Jakob talks about the weather still hears of the shop window, at the node at the latest, and only once', async () => {
  const near = await under(); await skip(near, 640); await near.until(() => near.g.story.state === 'live' && near.over.includes(WINDOW)); assert.ok(near.over.indexOf(GREEN) < near.over.indexOf(WINDOW), 'after the good news'); await near.run(20); assert.equal(count(near.said, WINDOW), 1);
  const far = await under(); await skip(far, 510); await far.run(16); assert.equal(far.g.story.state, 'way'); assert.deepEqual([WINTER, WINDOW].map((t) => count(far.over, t)), [1, 1]); far.g.pos.x = 640; await far.until(() => far.over.includes(GREEN)); await far.run(12); assert.equal(count(far.said, WINDOW), 1, 'heard on the way: not again');
});
test('the shop window is not lost when the light comes in the middle of it, nor by a reload on the way to the node', async () => {
  const m = await under(); await m.until(() => m.said.includes(WINDOW)); await m.run(1); m.g.pos.x = 640; await m.until(() => m.g.story.state === 'repair'); const save = m.g.story.snapshot();
  await m.until(() => m.g.story.state === 'live' && m.over.includes(WINDOW));
  const n = morning(); n.g.pos.x = 700; assert.ok(n.g.story.restore(save)); await n.run(3); assert.ok(!n.said.includes(WINDOW), 'not at the box'); await n.until(() => n.over.includes(WINDOW)); assert.equal(n.g.story.state, 'live');
});
test('a line that was only hidden is still to be said after a reload, one that was heard is not', async () => {
  const m = await under(); await skip(m, 510); await m.run(0.3, false); assert.ok(m.g.story.snapshot().due!.includes('d2-way-winter')); await m.run(8); assert.deepEqual(m.g.story.snapshot().due, ['d2-way-window']); await m.run(8); assert.deepEqual(m.g.story.snapshot().due, []);
});
test('Rudi far away is heard as badly as he is read, everybody else as before', async () => {
  const { day2Lines } = await import('../src/audio/day2-lines.ts'), { createVoice } = await import('../src/audio/voice.ts'), bus = createBus(), heard: unknown[] = [], weak = day2Lines().filter((l) => l.shown);
  createVoice(bus, { say: async (data, how) => { heard.push(await data, how); return true; }, hush() {} }, { lines: day2Lines(), load: async (id) => id as never }); assert.deepEqual(weak.map((l) => l.id), ['d2m-lost-0', 'd2m-lost-1', 'd2m-lost-golf', 'd2m-lost-on']);
  for (const l of [weak[0], day2Lines().find((e) => e.id === 'd2m-tower-ok')!]) { bus.emit('dialog:line', { text: l.shown ?? l.text }); await new Promise((go) => setTimeout(go)); }
  assert.deepEqual(heard, ['d2m-lost-0', { radio: true, door: undefined, quality: 0.8 }, 'd2m-tower-ok', { radio: true, door: undefined }]); assert.ok(weak.every((l) => l.shown!.includes('·')));
});
