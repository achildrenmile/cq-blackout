import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, play, type Way } from './play-day2.ts';
import { DIALOGS, REQUESTS, SAY } from '../src/story/day2-content.ts';
import { STATES2, type SavedDay2 } from '../src/story/day2.ts';

const PLAYED = { played: true, first: 'insulin', lift: true };
const ways: Way[] = []; for (const season of ['winter', 'summer'] as const) for (const operator of ['free', 'ham'] as const) for (const yesterday of [undefined, PLAYED]) for (const pick of ['water', 'node'] as const) for (const niko of ['stern', 'kind'] as const) ways.push({ season, operator, yesterday, pick, niko });
const run = (way: Way, save?: SavedDay2) => { const g = createGame(way), done = play(g, way, save); return { g, done, end: g.story.snapshot(), said: g.seen.said.join('\n') }; };
const text = (id: string) => SAY[id].text;

test('all 32 ways through the morning lead to the end, and nobody is left without help', () => {
  assert.equal(ways.length, 32);
  for (const way of ways) {
    const { g, end } = run(way), name = JSON.stringify(way); assert.equal(end.state, 'pause', name); assert.equal(end.req!.water.status, 'done', name); assert.equal(end.req!.diesel.status, 'done', name); assert.equal(g.seen.dispatched, 1, name);
    assert.equal(end.first, way.pick, name); assert.equal(end.niko, way.niko); assert.equal(end.petek, way.pick === 'water' ? 'thankful' : 'reconciled', name); assert.equal(end.ran, true);
  }
});
test('between the desk and the decision nobody hears more than ten sentences', () => {
  for (const way of ways) { const { g } = run(way), i = g.seen.said.findIndex((l) => l.endsWith(text('d2-desk-0'))), j = g.seen.said.findIndex((l) => l.endsWith(text('d2-pick-2'))); assert.ok(i >= 0 && j - i + 1 <= 10, `${j - i + 1}`); }
});
test('every sentence is heard in some way, and only where it fits', () => {
  const all = [...ways, { ask: true, ready: true, order: ['battery', 'switch'], slip: true, pick: 'node' } as Way, { slip: true, yesterday: PLAYED } as Way].map((w) => run(w).said).join('\n');
  const g = createGame({}); play(g, {}); g.story.restore({ ...g.story.snapshot(), state: 'way', modal: null }); for (let i = 0; i < 2; i++) { g.bus.emit('radio:mode', { mode: 'pmr' }); g.bus.emit('radio:call', {}); g.tick(3); }
  for (const id in SAY) assert.ok((all + g.seen.said.join('\n')).includes(SAY[id].text), id);
  const winter = run({ season: 'winter', yesterday: PLAYED }).said, summer = run({ season: 'summer' }).said;
  assert.ok(winter.includes(text('d2-way-winter')) && !winter.includes(text('d2-way-summer'))); assert.ok(summer.includes(text('d2-pack-summer')) && !summer.includes(text('d2-pack-winter')));
  assert.ok(winter.includes(text('d2-wake-0')) && !winter.includes(text('d2-learn-0'))); assert.ok(summer.includes(text('d2-wake-new')) && summer.includes(text('d2-learn-2')));
});
test('without the exam nobody has to use 2 m, with it Vera is not needed', () => {
  const free = run({ operator: 'free' }), ham = run({ operator: 'ham' });
  assert.ok(!free.end.used!.includes('vhf') && free.said.includes('Vera')); assert.ok(ham.end.used!.includes('vhf') && !ham.said.includes('Die Vera steht'));
});
test('from the hill the water can be reported before the node works; what went out first counts, not what was planned', () => {
  const { end, said } = run({ pick: 'node', early: true }); assert.equal(end.pick, 'node'); assert.equal(end.first, 'water'); assert.equal(end.petek, 'reconciled'); assert.ok(said.includes('in der zweiten'));
  assert.ok(run({ pick: 'node' }).said.includes('in der ersten Runde für Diesel'));
});
test('how much diesel is left never goes out on open radio', () => {
  const g = createGame({ pick: 'node' }); g.bus.on('radio:contact', ({ id, mode }) => { if (id === 'diesel') assert.equal(mode, 'mesh'); }); play(g, { pick: 'node' }); assert.equal(g.story.snapshot().req!.diesel.status, 'done');
});
test('a wrong readback that is confirmed: Jakob stops it, and the right number arrives', () => {
  const { end, said } = run({ slip: true }); assert.ok(said.includes(text('d2-slip'))); assert.equal(end.stats!.missed, 1); assert.equal(end.req!.water.values.count, '12');
});
test('a wrong form does not end the morning: the dispatch centre calls back', () => { const { end } = run({ wrong: { where: 'keller' } }); assert.equal(end.req!.water.status, 'done'); assert.equal(end.state, 'pause'); assert.equal(end.stats!.returned, 1); });
test('a save from every moment goes on to the end, with the same consequences', () => {
  for (const way of [{ pick: 'water' }, { pick: 'node', operator: 'ham', season: 'summer', yesterday: PLAYED }, { pick: 'node', order: ['switch', 'battery', 'switch'] }] as Way[]) {
    const saves: SavedDay2[] = [], at: number[] = []; run({ ...way, each: (g) => { saves.push(JSON.parse(JSON.stringify(g.story.snapshot()))); at.push(g.pos.x); } });
    assert.deepEqual([...new Set(saves.map((s) => s.state))].filter((s) => s !== 'pause'), STATES2.filter((s) => s !== 'pause' && (s !== 'lesson' || !way.yesterday) && (s !== 'report' || way.pick === 'water')));
    saves.forEach((save, i) => { const g = createGame(way); g.pos.x = at[i]; if (save.linked) g.bus.emit('node:morning', { antenna: true, snow: false, on: true, works: true }); play(g, way, save); const end = g.story.snapshot(); assert.equal(end.state, 'pause'); assert.equal(end.first, way.pick, `${i} ${save.state}`); });
  }
});
test('a save of the evening, or a broken one, is refused', () => {
  const g = createGame(); for (const bad of [null, {}, { v: 1 }, { v: 1, day: 2, state: 'climb' }, { v: 1, day: 2, state: 'way' }] as SavedDay2[]) assert.equal(g.story.restore(bad), false);
});
test('the save holds no sentences', () => { const saves: string[] = []; run({ pick: 'node', each: (g) => saves.push(JSON.stringify(g.story.snapshot())) }); for (const s of saves) for (const id in SAY) assert.ok(!s.includes(SAY[id].text), id); });
test('all names in dialogs exist', () => {
  for (const d of Object.values(DIALOGS)) for (const l of d.lines) if (l.startsWith('d2-')) assert.ok(SAY[l], l); for (const r of Object.values(REQUESTS)) for (const q of r.questions) for (const l of q.lines) assert.ok(SAY[l], l);
});
