import test from 'node:test';
import assert from 'node:assert/strict';
import '../lang/node.ts';
import { createGame, play, talk, type Way } from './play-day2-evening.ts';
import { DIALOGS, PAGE, SAY, SEEN, TOLD, WHO, RADIO } from '../src/story/day2-evening-content.ts';
import { EVENING_STATES, dayPage, type SavedEvening } from '../src/story/day2-evening.ts';
import { eveningMemoryFrom, eveningMemoryOf, type EveningMemory } from '../src/story/day2-evening-memory.ts';
import { freshSheet, sheetOf, STEPS, sums, told, wrongAt } from '../src/story/day2-list.ts';

const text = (id: string) => SAY[id].text, run = (way: Way, save?: SavedEvening) => { const g = createGame(way), done = play(g, way, save); return { g, done, end: g.story.snapshot(), said: g.seen.said.join('\n') }; };
/** Everything that can be remembered, 3072 days. */
const memories: EveningMemory[] = [];
for (const operator of ['free', 'ham'] as const) for (const first of ['water', 'node'] as const) for (const [leak, answer] of [[false, null], [true, 'honest'], [true, 'evasive'], [true, null]] as const) for (const nodes of ['good', 'medium', 'poor', null] as const) for (const leak2 of [false, true]) for (const petekSeen of [false, true]) for (const niko of ['kind', 'stern'] as const) for (const rumour of ['quick', 'slow'] as const) for (const light of ['fish', 'lost', 'horn'] as const) memories.push({ operator, first, leak, answer, nodes, leak2, petekSeen, niko, rumour, light });
const pageOf = (g: ReturnType<typeof createGame>) => { let lines: string[] = []; g.bus.on('sheet', (v) => { if (v?.kind === 'page') lines = v.lines; }); return () => lines; };

test('every day that can be remembered reaches the end in winter and summer, and its page tells exactly its choices', () => {
  const tries: Way['tries'][] = [[], ['nine'], ['ploner'], ['nine', 'ploner'], ['ploner', 'nine']]; let n = 0;
  for (const memory of memories) for (const season of ['winter', 'summer'] as const) {
    const way: Way = { season, memory, ploner: n % 2 ? 'petek' : 'cake', tries: tries[n % 5], paul: n % 3 ? 'brave' : 'new', bed: n % 7 < 4 ? 'now' : 'wake', wrong: n % 11 === 0, sharp: n % 4 === 0 }, g = createGame(way), page = pageOf(g); n++; play(g, way); const name = JSON.stringify(way), l = page().join('\n');
    assert.equal(g.seen.ends, 1, name); assert.equal(g.story.state, 'finish', name); assert.deepEqual(g.story.snapshot().sheet, { h3: 'here', h5: 'here', h9: 'here', h11: 'here' }, name);
    assert.ok(l.includes(PAGE.first[memory.first]) && l.includes(PAGE.niko[memory.niko]) && l.includes(PAGE.rumour[memory.rumour]) && l.includes(PAGE.all) && l.includes(PAGE.ploner[way.ploner!]), name);
    assert.equal(l.includes(PAGE.shop.safe), !memory.leak, name); assert.equal(l.includes(PAGE.leak2), memory.leak2, name); assert.equal(l.includes(PAGE.light.horn), memory.light === 'horn', name); assert.equal(l.includes(PAGE.nodes.good), memory.nodes === 'good', name); assert.equal(l.includes(PAGE.nodes.gaps), memory.nodes === 'medium' || memory.nodes === 'poor', name);
    if (memory.leak) assert.ok(l.includes(PAGE.shop[memory.answer ?? 'honest']), name);
  }
  assert.equal(n, 3072 * 2);
});
const short: Way[] = []; for (const season of ['winter', 'summer'] as const) for (const operator of ['free', 'ham'] as const) for (const nodes of ['good', 'medium', 'poor'] as const) for (const ploner of ['petek', 'cake'] as const) short.push({ season, memory: { operator, nodes }, ploner });
test('each answer in each combination of season, exam and nodes leads on', () => {
  for (const base of short) for (const tries of [[], ['nine'], ['ploner'], ['nine', 'ploner'], ['ploner', 'nine']] as Way['tries'][]) for (const paul of ['brave', 'new'] as const) for (const bed of ['now', 'wake'] as const) assert.equal(run({ ...base, tries, paul, bed }).end.state, 'finish');
});
test('with the exam the warning is fetched on 2 m and sent on, without it the dispatch centre writes: both hear the same', () => {
  for (const season of ['winter', 'summer'] as const) {
    const ham = run({ season, memory: { operator: 'ham' } }), free = run({ season }), own = `d2e-warn-${season}`, other = `d2e-warn-${season === 'winter' ? 'summer' : 'winter'}`;
    assert.ok(ham.said.includes(text(own)) && !ham.said.includes(text(other))); assert.ok(ham.g.seen.contacts.includes('warn:vhf')); assert.equal(ham.end.req![ham.end.cases![0]].status, 'done'); assert.ok(!ham.said.includes(SEEN.news[season]));
    assert.ok(free.said.includes(SEEN.news[season]) && !free.said.includes(text(own))); assert.ok(!free.end.used!.includes('vhf')); for (const r of [ham, free]) assert.ok(r.said.includes(SEEN.order[season]) && r.g.seen.contacts.includes('rudi:cb'));
    assert.ok(ham.said.includes(TOLD.sheetHam) && !ham.said.includes(DIALOGS.m3.lines[0]) && free.said.includes(DIALOGS.m3.lines[0]));
  }
});
test('nobody hears more than ten spoken sentences before a decision', () => {
  for (const way of short) { const g = createGame(way); let n = 0, most = 0; const spoken = new Set(Object.values(SAY).map((l) => l.text)); g.bus.on('dialog', (d) => { n += d.lines.filter((l) => spoken.has(l)).length; if (d.choices!.length > 1) { most = Math.max(most, n); n = 0; } }); play(g, way); assert.ok(most <= 10, `${most} ${JSON.stringify(way)}`); }
});
test('every sentence is heard in some way, and nothing in the texts is left over', () => {
  const ways: Way[] = [...short.map((w) => ({ ...w, tries: ['nine', 'ploner'] as Way['tries'] })), { memory: { petekSeen: true } }], all = ways.map((w) => run(w).said).join('\n');
  for (const id in SAY) assert.ok(all.includes(text(id)), id); for (const t of Object.values(TOLD)) assert.ok(all.includes(t.split('{0}')[0]), t); for (const [id, d] of Object.entries(DIALOGS)) for (const l of d.lines) { if (l.startsWith('d2e-')) assert.ok(SAY[l], l); else if (/\s/.test(l)) assert.ok(all.includes(l), `${id}: ${l}`); }
});
test('the text that Paul\'s node has sent last carries the time on the clock, also after closing the page', () => {
  for (const [season, at] of [['winter', '19:52'], ['summer', '20:52']] as const) for (const operator of ['free', 'ham'] as const) {
    let save: SavedEvening | null = null, clock = ''; const { said } = run({ season, memory: { operator }, each: (g) => { if (g.id === 'last' && !save) { save = g.story.snapshot(); clock = save.silent!; } } }); assert.equal(clock, at); assert.ok(said.includes(`zuletzt gehört ${at}`));
    const g = createGame({ season }); g.story.restore(save!); assert.ok(g.dialog!.lines[0].includes(at)); g.tick(120); g.story.restore(g.story.snapshot()); assert.ok(g.dialog!.lines[0].includes(at));
  }
});
test('a save from every step goes on in the same place and to the end', () => {
  const states = new Set<string>(), ids = new Set<string>();
  for (const way of [{ memory: { operator: 'ham', nodes: 'poor', leak: true, answer: 'evasive', leak2: true, niko: 'stern', rumour: 'slow', light: 'lost', first: 'node', petekSeen: true }, tries: ['nine', 'ploner'], ploner: 'petek', wrong: true }, { season: 'summer', memory: { nodes: 'medium' }, tries: ['ploner'], ploner: 'cake' }, { season: 'summer', memory: { operator: 'ham' }, sharp: true }] as Way[]) {
    const saves: { save: SavedEvening; dialog: unknown; sheet: unknown; goal: string; radio: unknown }[] = []; const full = run({ ...way, each: (g) => { states.add(g.story.state); if (g.id) ids.add(g.id); saves.push(JSON.parse(JSON.stringify({ save: g.story.snapshot(), dialog: g.dialog, sheet: g.sheet, goal: g.seen.goals.at(-1), radio: g.radio?.mode }))); } });
    for (const { save, dialog, sheet, goal, radio } of saves) {
      const g = createGame(way), why = `${save.state} ${save.modal?.id}`; g.story.restore(save); assert.deepEqual(JSON.parse(JSON.stringify(g.dialog)), dialog, why); assert.equal(g.seen.goals.at(-1), goal, why); assert.equal(g.radio.mode, radio, why);
      const strip = (v: unknown) => JSON.stringify(v, (k, e) => (k === 'note' || k === 'pointed' ? undefined : e)); assert.equal(strip(g.sheet), strip(sheet), why); // only Gerti's pencil is not saved
      assert.deepEqual(JSON.parse(JSON.stringify(g.story.snapshot())), save, why); const h = createGame(way), page = pageOf(h); play(h, { ...way, tries: way.tries?.filter((t) => !save.tried!.includes(t)), wrong: false }, save); assert.deepEqual(h.story.memory, full.g.story.memory, why); if (!['toni', 'tomorrow'].includes(save.modal?.id ?? '')) assert.deepEqual(page(), dayPage(full.g.story.memory, full.end.ploner!), why);
    }
  }
  assert.deepEqual([...states], EVENING_STATES); assert.deepEqual(Object.keys(DIALOGS).filter((d) => !ids.has(d) && !['news'].includes(d) && !ids.has(d)), []);
});
test('a save holds no sentences, and what is not a save of the evening is refused', () => {
  const saves: string[] = []; run({ memory: { operator: 'ham', nodes: 'poor' }, each: (g) => saves.push(JSON.stringify(g.story.snapshot())) }); for (const s of saves) { for (const id in SAY) assert.ok(!s.includes(text(id)), id); assert.ok(!/Stollenweg|Leitstelle|Ploner,/.test(s), s); }
  const g = createGame(); for (const bad of [null, {}, { v: 1, day: 2, state: 'way' }, { v: 1, day: 2, part: 'midday', state: 'list' }, { ...JSON.parse(saves[5]), state: 'nowhere' }, { ...JSON.parse(saves[5]), req: null }] as SavedEvening[]) assert.equal(g.story.restore(bad), false);
  const old = { ...JSON.parse(saves[20]), sheet: { h3: 'moon' }, memory: {}, call: 'moon' }; assert.equal(g.story.restore(old), true); assert.deepEqual(g.story.snapshot().sheet, freshSheet()); assert.equal(g.story.snapshot().call, null);
});

// ---- the list ---------------------------------------------------------
class Stop extends Error {}
function until(way: Way, id: string) { const g = createGame(way); try { play(g, { ...way, each: (e) => { if (e.id === id) throw new Stop(); } }); } catch (e) { if (!(e instanceof Stop)) throw e; return g; } throw new Error(`never came: ${id}`); }
const list = (g: ReturnType<typeof createGame>) => { if (g.sheet?.kind !== 'list') throw new Error('no list'); return g.sheet; };
test('the list: fourteen people, always, and a house on the wrong side is found', () => {
  assert.deepEqual(sums(freshSheet()), { up: 14, way: 0, here: 0 }); assert.deepEqual(sums(told('m9')), { up: 0, way: 14, here: 0 }); assert.deepEqual(sums(told('in2')), { up: 0, way: 0, here: 14 }); for (const s of STEPS) assert.equal(wrongAt(told(s), s), null);
  assert.equal(wrongAt(freshSheet(), 'm3'), 'h3'); assert.equal(wrongAt({ ...told('in2'), h9: 'way' }, 'in2'), null); assert.equal(wrongAt({ ...told('in2'), h9: 'up' }, 'in2'), 'h9'); assert.deepEqual(sheetOf({ h5: 'here', h9: 'x' }), { h3: 'up', h5: 'here', h9: 'up', h11: 'up' });
});
test('a wrong entry can be changed in every message, Gerti points at the house, then says the column', () => {
  for (const id of ['m3', 'm11', 'm5', 'm9', 'in1', 'in2']) {
    const g = until({}, id), step = id as 'm3'; for (const h of ['h3', 'h5', 'h9', 'h11']) for (const c of ['here', 'way', 'up']) { g.put(h, c); assert.equal(list(g).rows.find((r) => r.id === h)!.at, c); }
    g.choose('done'); assert.equal(g.id, id); assert.equal(list(g).rows.filter((r) => r.pointed).length, 1); assert.ok(!/unterwegs|„da“/.test(list(g).note)); g.choose('done'); assert.match(list(g).note, /„(unterwegs|da)“/);
    for (const [h, c] of Object.entries(told(step))) g.put(h, c); assert.equal(list(g).rows.some((r) => r.pointed), false); g.choose('done'); assert.notEqual(g.id, id);
  }
});
test('after 25 seconds Gerti points by herself, but never at somebody who has everything right', () => {
  const g = until({}, 'm3'); g.tick(20); assert.ok(!list(g).rows.some((r) => r.pointed)); g.tick(6); assert.deepEqual(list(g).rows.filter((r) => r.pointed).map((r) => r.id), ['h3']); g.put('h3', 'way'); g.tick(60); assert.ok(!list(g).rows.some((r) => r.pointed));
});
test('the list lies open only while a message is written down, and counts what it says', () => {
  const g = until({ sharp: true }, 'who'); assert.equal(list(g).open, false); assert.ok(g.dialog!.lines[0].includes('sind 11 da')); const was = g.story.snapshot().sheet; g.put('h3', 'up'); assert.deepEqual(g.story.snapshot().sheet, was); assert.ok(until({}, 'who').dialog!.lines[0].includes('sind 14 da'));
  assert.deepEqual(g.dialog!.choices!.map((c) => c.label), [WHO.nine, WHO.ploner, WHO.rudi]); g.choose('nine'); g.choose('ok'); assert.deepEqual(g.dialog!.choices!.map((c) => c.id), ['ploner', 'rudi']);
});

// ---- the radio --------------------------------------------------------
test('the wrong device never ends anything: it says where to call, as often as he likes', () => {
  for (const [way, call, right] of [[{ memory: { operator: 'ham' } }, 'seewalden', 'vhf'], [{}, 'rudi', 'cb']] as [Way, string, 'vhf' | 'cb'][]) {
    const g = createGame(way); try { play(g, { ...way, each: (e) => { if (e.story.snapshot().call === call) throw new Stop(); } }); } catch (e) { if (!(e instanceof Stop)) throw e; }
    assert.equal(g.radio.needed, true); for (let i = 0; i < 3; i++) for (const mode of ['pmr', 'mesh', right === 'vhf' ? 'cb' : 'pmr'] as const) { g.bus.emit('radio:mode', { mode }); assert.equal(talk(g), 'call', mode); g.tick(2); assert.equal(g.dialog, null); assert.ok(g.radio.text.includes(right === 'vhf' ? RADIO.fetch : RADIO.rudi), g.radio.text); }
    const h = createGame(way); g.bus.emit('radio:mode', { mode: right }); talk(g); h.story.restore(g.story.snapshot()); h.tick(2); assert.equal(h.id, right === 'vhf' ? 'warn' : 'rudiHere'); // closed while he was talking
  }
});
test('when no text gets out from the desk, Vera passes the warning on', () => { const { end, g } = run({ memory: { operator: 'ham' }, deaf: true }); assert.equal(end.state, 'finish'); assert.ok(g.seen.toasts.includes(RADIO.vera)); });
test('whatever is missing in the memory becomes the harmless answer', () => {
  const m = eveningMemoryOf(null); assert.deepEqual([m.niko, m.rumour, m.light, m.nodes, m.leak], ['kind', 'quick', 'horn', null, false]); assert.equal(run({ memory: {} }).end.state, 'finish');
  const p = eveningMemoryFrom(new URLSearchParams('part=evening&first=node&leak=evasive&leak2&nodes=poor&niko=stern&rumour=slow&light=lost&petek'), 'ham'); assert.deepEqual(p, { operator: 'ham', first: 'node', leak: true, answer: 'evasive', nodes: 'poor', leak2: true, petekSeen: true, niko: 'stern', rumour: 'slow', light: 'lost' });
});
test('the evening in English: the same story, no German sentence', async () => {
  const content: typeof import('../src/story/day2-evening-content.ts') = await import('../src/story/day2-evening-content.ts?lang=en' as string); for (const id in SAY) { assert.notEqual(content.SAY[id].text, text(id), id); assert.equal(content.SAY[id].who, SAY[id].who); }
  const { createEvening }: typeof import('../src/story/day2-evening.ts') = await import('../src/story/day2-evening.ts?lang=en' as string), { createBus } = await import('../src/core/bus.ts'), bus = createBus(), said: string[] = []; bus.on('dialog', (d) => said.push(...d.lines, ...d.choices!.map((c) => c.label))); bus.on('sheet', (v) => { if (v) said.push(JSON.stringify(v)); }); bus.on('objective', ({ text: t }) => said.push(t));
  const e = createEvening({ bus, route: () => ({ ok: true, weakest: 1 }) }); e.start({ operator: 'ham', nodes: 'poor' }); const s = e.snapshot(); for (const id of Object.keys(DIALOGS)) { bus.emit('dialog:close', {}); e.restore({ ...s, modal: { kind: 'dialog', id }, queue: [] }); } assert.ok(said.length > 150); for (const t of said) assert.doesNotMatch(t.replaceAll('Brandstätter', ''), /[äöüß„]|\b(der|die|das|und|ist|nicht|Liste)\b/, t);
});
