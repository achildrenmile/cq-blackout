import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, play, type Way } from './play-day2.ts';
import { createBus } from '../src/core/bus.ts';
import { air } from '../src/core/weather.ts';
import { talkKey } from '../src/ui/talk-key.ts';
import { DIALOGS, GOALS, REQUESTS, SAY } from '../src/story/day2-content.ts';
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
  const wet = createGame({}); let rain = ''; try { air.fall = 1; play(wet, {}); rain = wet.seen.said.join('\n'); } finally { air.fall = 0; }
  for (const id in SAY) assert.ok((all + g.seen.said.join('\n') + rain).includes(SAY[id].text), id);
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

// ---- found by the review of the first version --------------------------
/** Plays until the state is reached (or `when` is true), then stops there. */
class Stop extends Error {}
function until(way: Way, when: (g: ReturnType<typeof createGame>) => boolean) {
  const g = createGame(way); try { play(g, { ...way, each: (e) => { if (when(e)) throw new Stop(); } }); } catch (e) { if (!(e instanceof Stop)) throw e; return g; } throw new Error('never came');
}
const says = (g: ReturnType<typeof createGame>, id: string) => g.seen.said.some((l) => l.endsWith(text(id)));
const press = (g: ReturnType<typeof createGame>) => { const does = talkKey(g.radio); if (does) g.bus.emit(does === 'call' ? 'radio:call' : 'radio:send', (does === 'call' ? {} : { messageId: g.radio.current! }) as never); return does; };

test('the talk key calls Jakob in the lesson, on the way and in between, and the panel names no message before its time', () => {
  const g = until({}, (e) => e.story.state === 'lesson' && e.radio.reply); assert.deepEqual(g.radio.messages, []); assert.equal(press(g), 'call'); g.tick(2); assert.ok(says(g, 'd2-learn-2'));
  for (const state of ['way', 'repair', 'live']) {
    const h = until({ pick: 'water' }, (e) => e.story.state === state && !e.dialog); h.bus.emit('radio:mode', { mode: 'pmr' }); assert.equal(h.radio.helper, 'Jakob'); assert.equal(press(h), 'call', state); h.tick(2); assert.ok(says(h, 'd2-hail-0'), state);
  }
});
test('a wrong form, and the dispatch centre cannot reach the player: he learns how, or Vera helps', () => {
  const way: Way = { operator: 'ham', wrong: { where: 'keller' } }, checking = (g: ReturnType<typeof createGame>) => g.story.snapshot().req!.water.status === 'checking' && !g.dialog;
  const g = until(way, checking); g.bus.emit('radio:mode', { mode: 'pmr' }); g.tick(20); assert.equal(g.seen.goals.at(-1), GOALS.back); g.bus.emit('radio:mode', { mode: 'vhf' }); assert.notEqual(g.seen.goals.at(-1), GOALS.back); g.tick(4); assert.ok(g.dialog || g.form);
  const h = until(way, checking); h.pos.x = 300; h.tick(20); assert.equal(h.dialog?.lines[0], DIALOGS.relayAir.lines[0]); h.clear(); h.choose('ok'); h.tick(4); assert.equal(h.radio.relay, true); assert.ok(h.dialog || h.form);
});
test('water is never written, it is read back; after the diesel the goal leads to the other device', () => {
  const g = until({ pick: 'node' }, (e) => e.story.state === 'live' && e.story.snapshot().req!.diesel.status === 'done' && !e.dialog); assert.equal(g.radio.mode, 'mesh'); assert.deepEqual(g.radio.messages.filter((m) => m.status === 'ready'), []); assert.ok(g.seen.goals.at(-1)!.startsWith('Nimm das PMR-Gerät'));
  let read = 0; const h = createGame({ pick: 'node' }); h.bus.on('radio:state', (r) => { if (r.phase === 'readback') { read++; assert.notEqual(r.mode, 'mesh'); } }); play(h, { pick: 'node' }); assert.ok(read);
});
test('what was not heard to the end before the game was closed is said again, the rest is not', () => {
  const g = until({ pick: 'node' }, (e) => e.story.state === 'way' && says(e, 'd2-way-window')); g.bus.emit('aside', { text: text('d2-way-winter'), signal: true }); g.bus.emit('aside', { text: null }); g.bus.emit('aside', { text: text('d2-way-window'), signal: true }); // the second line is running
  const h = createGame({}); assert.ok(h.story.restore(g.story.snapshot())); assert.ok(!says(h, 'd2-way-winter')); assert.ok(says(h, 'd2-way-window'));
  for (const [state, id] of [['light', 'd2-light-1'], ['live', 'd2-live-0']] as const) { const a = until({}, (e) => e.story.state === state && says(e, id)), b = createGame({}); b.story.restore(a.story.snapshot()); assert.ok(says(b, id), id); }
  const late = until({}, (e) => e.story.state === 'repair').story.snapshot(); assert.deepEqual(late.due, ['d2-way-window']); // no weather report at the node, only the news waits: test/day2-spoken.test.ts
});
test('a winter morning that goes on in summer has no snow on the antenna', () => {
  const save = until({}, (e) => e.story.state === 'repair').story.snapshot(); assert.equal(save.repair!.snow, true); save.repair!.job = 'snow'; const g = createGame({ season: 'summer' }); g.pos.x = 700; assert.ok(g.story.restore(save)); assert.equal(g.story.snapshot().repair!.snow, false); play(g, { season: 'summer' }, g.story.snapshot()); assert.equal(g.story.state, 'pause');
});
test('no sentence names an hour the clock can contradict', () => { for (const id in SAY) assert.ok(!/nicht einmal|halb|Uhr/.test(SAY[id].text), id); });
test('with the exam the water goes out right after "wait": Herr Petek has carried nothing yet', () => {
  const way: Way = { pick: 'node', operator: 'ham' }, g = until(way, (e) => e.story.state === 'way' && !e.dialog); g.bus.emit('radio:mode', { mode: 'vhf' });
  for (let i = 0; i < 12 && !says(g, 'd2-water-thanks') && !says(g, 'd2-water-late'); i++) { if (g.dialog) { const c = g.dialog.choices![0].id; g.clear(); g.choose(c); } else if (g.radio.phase === 'readback') g.bus.emit('radio:readback', { ok: !g.radio.readback!.some((e) => e.sent !== e.heard) }); else press(g); g.tick(4); }
  assert.ok(says(g, 'd2-water-thanks')); assert.ok(!says(g, 'd2-water-late')); assert.ok(run({ pick: 'node' }).said.includes(text('d2-water-late')));
});
test('the node does not come alive in the middle of a contact', () => {
  const g = until({ pick: 'node' }, (e) => !!e.story.snapshot().repair!.on); g.bus.emit('radio:mode', { mode: 'pmr' }); press(g); g.tick(1.8); assert.notEqual(g.radio.phase, 'idle'); g.tick(6); assert.equal(g.radio.mode, 'pmr'); assert.equal(g.story.state, 'repair');
  play(g, { pick: 'node' }, g.story.snapshot()); assert.equal(g.story.state, 'pause');
});
test('Niko speaks only when the player is near, and the goal shows the way back to him', () => {
  const g = until({}, (e) => e.story.state === 'live' && e.story.snapshot().req!.diesel.status === 'done' && !e.dialog); g.pos.x = 640; g.tick(15); assert.equal(g.dialog, null); assert.equal(g.target?.label, GOALS.target); g.pos.x = 698; g.tick(3); assert.equal(g.dialog!.speaker, 'Niko');
  g.clear(); g.choose('ok'); g.pos.x = 640; g.tick(8); assert.equal(g.story.state, 'sunrise'); assert.equal(g.dialog, null); assert.equal(g.target?.label, GOALS.target); g.pos.x = 698; g.tick(3); assert.ok(says(g, 'd2-end-sky'));
});
test('the diesel message says what the script says, and the neighbour speaks only with water first', () => {
  const log: string[] = [], g = createGame({}); g.bus.on('log:add', (e) => log.push(e.text)); play(g, {}); const row = log.find((l) => l.includes('Diesel'))!; assert.ok(row.includes('Bitte Nachschub einplanen')); assert.ok(!row.includes('im Lauf des Tages'));
  assert.ok(until({ pick: 'water' }, (e) => e.story.state === 'way').story.yard('q2')); assert.equal(until({ pick: 'node' }, (e) => e.story.state === 'way').story.yard('q2'), null);
});
test('the evening and the morning do not read each other\'s saves', async () => {
  const { createDay1 } = await import('../src/story/day1.ts'), fs = await import('node:fs'), morning = until({}, (e) => e.story.state === 'way').story.snapshot();
  const found: { v: number; state: string }[] = []; const walk = (o: unknown) => { if (!o || typeof o !== 'object') return; const e = o as { v?: number; state?: string; req?: unknown }; if (e.v === 1 && e.state && e.req) found.push(e as never); else Object.values(o).forEach(walk); };
  for (const f of ['saves-2026-12-26', 'saves-live-b432df1']) walk(JSON.parse(fs.readFileSync(new URL(`fixtures/${f}.json`, import.meta.url), 'utf8'))); assert.ok(found.length > 5);
  const g = createGame(); for (const old of found) assert.equal(g.story.restore(old as never), false);
  const day = createDay1({ bus: createBus(), playerPos: () => ({ x: 0, z: 0, yaw: 0 }), places: [{ id: 'leuchtturm', x: 0, z: 0 }, { id: 'kogel', x: 700, z: 0 }], route: () => ({ ok: false }) } as never); assert.equal(day.restore(morning as never), false);
  const main = fs.readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8'); assert.ok(main.includes("DAY2 && second ? 'save2' : 'save')")); for (const m of main.matchAll(/store\.(set|drop)\('save'/g)) assert.ok(/today\) \{[^\n]*return; \}/.test(main.slice(main.lastIndexOf('\n', m.index), m.index)) || main.slice(m.index - 400, m.index).includes("bus.on('end'"), 'the evening writes its save only when no morning is played');
});
