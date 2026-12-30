import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, play, press, WEST, type Game, type Way } from './play-day2-afternoon.ts';
import { AFTERNOON, DIALOGS, GOALS, NEAR_JAKOB, NIKOS, OWN, REQUESTS, SAY, WAIT } from '../src/story/day2-afternoon-content.ts';
import { AFTERNOON_STATES, type NikoPlace, type OwnPlace, type SavedAfternoon } from '../src/story/day2-afternoon.ts';
import { freshMemory, memoryFrom, memoryOf, type Day2Memory } from '../src/story/day2-memory.ts';
import { neighbourMargin } from '../src/radio/coverage.ts';
import { westHouses, woodland } from '../src/world/day2-places.ts';
import { city, coverAt, terrain } from './real-map.ts';

const text = (id: string) => SAY[id].text;
const run = (way: Way, save?: SavedAfternoon) => { const g = createGame(way), done = play(g, way, save); return { g, done, end: g.story.snapshot(), memory: g.story.result.memory, said: g.seen.said.join('\n') }; };
class Stop extends Error {}
function until(way: Way, when: (g: Game) => boolean) { const g = createGame(way); try { play(g, { ...way, each: (e) => { if (when(e)) throw new Stop(); } }); } catch (e) { if (!(e instanceof Stop)) throw e; return g; } throw new Error('never came'); }
const MEMORIES: Partial<Day2Memory>[] = []; for (const first of ['water', 'node'] as const) for (const operator of ['free', 'ham'] as const) for (const kofler of ['trusts', 'honest', 'evasive'] as const) MEMORIES.push({ first, operator, kofler });
/** Everything that can be remembered, chosen on the map and answered. */
const ways: Way[] = [];
for (const memory of MEMORIES) for (const season of ['winter', 'summer'] as const /* the other two: day2-late-seasons.test.ts */) for (const mine of OWN) for (const niko of NIKOS) for (const move of niko === 'laterne' ? [undefined] : [undefined, 'laterne' as const, ...OWN.filter((o) => o !== mine)]) for (const leak2 of [false, true]) for (const toni of [false, true]) for (const praise of [false, true]) for (const ham of memory.operator === 'ham' ? [false, true] : [false]) ways.push({ memory, season, mine, niko, move, leak2, toni, praise, ham });

test('every combination of what is remembered, of the places and of the answers reaches the end', () => {
  assert.equal(ways.length, 2 * 3 * 2 * 3 * (4 + 1) * 8 * 1.5 * 2);
  for (const way of ways) {
    const { g, memory, end } = run(way), name = JSON.stringify(way), mine = way.move && way.move !== 'laterne' ? way.move : way.mine!, niko = way.move === 'laterne' ? 'laterne' : way.niko!;
    assert.equal(end.state, 'dusk', name); assert.equal(end.req!.tablets.status, 'done', name); assert.equal(g.seen.dispatched, 1, name); assert.equal(g.seen.cuts, 2, name);
    assert.deepEqual(memory, { ...freshMemory(), ...way.memory, nodes: WEST.reached([mine, niko]).quality, leak2: way.leak2, petekSeen: way.mine === 'sonnwendhof' }, name);
  }
});
test('the three may speak in any order, each of them once, and the others wait', () => {
  for (const order of [['kofler', 'boss', 'toni'], ['kofler', 'toni', 'boss'], ['boss', 'kofler', 'toni'], ['boss', 'toni', 'kofler'], ['toni', 'kofler', 'boss'], ['toni', 'boss', 'kofler']] as Way['order'][]) {
    const { g } = run({ order }), at = order!.map((t) => g.seen.said.findIndex((l) => l.endsWith(text(`d2a-net-${t}`)))); assert.deepEqual(at, [...at].sort((a, b) => a - b)); assert.ok(at[0] >= 0); assert.equal(g.seen.toasts.filter((t) => t === WAIT).length, 2);
  }
});
test('what was remembered decides the words of Frau Kofler and Herr Petek', () => {
  const said = (memory: Partial<Day2Memory>, more: Way = {}) => run({ memory, ...more }).said, has = (s: string, id: string) => s.includes(text(id));
  assert.ok(has(said({}), 'd2a-kofler-good')); assert.ok(has(said({ kofler: 'honest' }), 'd2a-kofler-honest')); assert.ok(has(said({ kofler: 'evasive' }), 'd2a-kofler-cool'));
  assert.ok(has(said({ first: 'water' }, { mine: 'sonnwendhof' }), 'd2a-petek-glad')); assert.ok(has(said({ first: 'node' }, { mine: 'sonnwendhof' }), 'd2a-petek-gruff'));
  assert.ok(said({}).includes('Gscheit')); assert.ok(has(said({ kofler: 'honest' }), 'd2a-leak-learned')); assert.ok(has(said({}, { leak2: true }), 'd2a-leak-new')); assert.ok(has(said({ kofler: 'honest' }, { leak2: true }), 'd2a-leak-again'));
  assert.ok(!has(said({ kofler: 'honest' }, { leak2: true }), 'd2a-leak-new'));
});
test('only somebody with the exam is offered amateur radio', () => {
  const at = (operator: 'free' | 'ham') => until({ memory: { operator } }, (g) => !!g.dialog?.choices.some((c) => c.id === 'mesh')).dialog!.choices.map((c) => c.id); assert.deepEqual(at('free'), ['mesh']); assert.deepEqual(at('ham'), ['mesh', 'ham']);
});
test('every sentence is heard in some way, and each has its season', () => {
  const some: Way[] = [{ memory: { operator: 'ham', kofler: 'evasive' }, ham: true, mine: 'sonnwendhof', toni: true, leak2: true }, { memory: { kofler: 'honest', first: 'node' }, mine: 'sonnwendhof', season: 'summer' }, { niko: 'laterne', leak2: true, mine: 'bruecke' }, { mine: 'schuldach', move: 'laterne' }, { mine: 'sonnwendhof', leak2: true, season: 'autumn' }];
  const called = until({ mine: 'bruecke' }, (e) => e.story.state === 'carry' && !e.dialog); called.pos.x = 100; for (let i = 0; i < 2; i++) { press(called); called.tick(2); if (called.dialog) called.choose('walk'); called.tick(2); } const said = some.map((w) => run(w).said), all = [...said, ...called.seen.said].join('\n'); for (const id in SAY) assert.ok(all.includes(text(id)), id); assert.equal(Object.keys(SAY).length, 37);
  assert.ok(said[0].includes('WUMM') && !said[0].includes('ganz braun')); assert.ok(said[1].includes('ganz braun') && !said[1].includes('WUMM')); assert.ok(said[4].includes('laut geknackt') && !/WUMM|ganz braun/.test(said[4]));
});
test('nobody hears more than ten spoken lines before he can decide', () => {
  const spoken = new Set(Object.values(SAY).map((l) => l.text));
  for (const way of [{ memory: { operator: 'ham' }, ham: true }, { mine: 'sonnwendhof', leak2: true, toni: true }, { niko: 'laterne' }] as Way[]) {
    const g = createGame(way); let since = 0, most = 0, counted = 0;
    play(g, { ...way, each: (e) => { const said = e.seen.said.slice(counted); counted = e.seen.said.length; since += said.filter((l) => spoken.has(l.slice(l.indexOf(': ') + 2))).length; most = Math.max(most, since); if ((e.dialog?.choices.length ?? 0) > 1) since = 0; } }); assert.ok(most <= 10, `${most}`);
  }
});
test('a save from every moment goes on to the same end', () => {
  const some: Way[] = [{ mine: 'schuldach', move: 'laterne', memory: { kofler: 'honest' }, leak2: true, toni: true }, { mine: 'schuldach', season: 'summer', memory: { operator: 'ham', first: 'node' }, ham: true, praise: true, again: true }, { mine: 'sonnwendhof', niko: 'laterne', walk: true, hail: true }, { mine: 'bruecke', move: 'sonnwendhof' }];
  for (const way of some) {
    const saves: { save: SavedAfternoon; x: number }[] = [], keep = (g: Game) => saves.push({ save: JSON.parse(JSON.stringify(g.story.snapshot())), x: g.pos.x }), whole = run({ ...way, each: keep }); assert.deepEqual([...new Set(saves.map((s) => s.save.state))], AFTERNOON_STATES.slice(0, -1)); assert.ok(saves.length > 40);
    saves.forEach(({ save, x }, i) => { const g = createGame(way); g.pos.x = x; play(g, { ...way, again: false }, save); assert.deepEqual(g.story.result.memory, whole.memory, `${i} ${save.state}`); assert.equal(g.story.state, 'dusk'); const { mine, niko } = g.story.snapshot(); assert.deepEqual([mine, niko], [whole.end.mine, whole.end.niko]); });
  }
});
test('a save in the middle of the handwork, of the black picture and of a transmission goes on', () => {
  const g = until({}, (e) => e.story.state === 'mount' && !!e.story.work); g.bus.emit('player:interact', { id: 'd2a:node' }); g.tick(0.5); const k = g.story.snapshot().k!; assert.ok(k > 0.2 && k < 0.8); const h = createGame({}); h.pos.x = g.pos.x; assert.ok(h.story.restore(g.story.snapshot())); h.tick(0.3); assert.ok(Math.abs(h.work!.k - k) < 0.01);
  const cut = until({}, (e) => !!e.story.snapshot().going), c = createGame({}); c.story.restore(cut.story.snapshot()); assert.equal(c.seen.cuts, 1); assert.equal(play(createGame({}), {}, cut.story.snapshot()).at(-1), 'ok');
  const send = until({}, (e) => e.story.state === 'hat' && e.radio.phase === 'idle' && e.radio.current === 'tablets' && !e.dialog); press(send); send.tick(0.5); assert.equal(send.radio.busy, true); const s = run({}, send.story.snapshot()); assert.equal(s.end.req!.tablets.status, 'done'); assert.equal(s.g.seen.dispatched, 1);
});
test('what Niko was saying when the game was closed is said again', () => {
  const g = until({ niko: 'laterne' }, (e) => e.seen.said.some((l) => l.endsWith(text('d2a-niko-street')))), h = createGame({}); h.story.restore(g.story.snapshot()); assert.ok(h.seen.said.some((l) => l.endsWith(text('d2a-niko-street'))));
  g.bus.emit('aside', { text: text('d2a-niko-street'), signal: true }); g.bus.emit('aside', { text: null }); assert.deepEqual(g.story.snapshot().due, []);
});
test('no way is blocked when the world does not answer, or the mesh does not get through', () => {
  assert.equal(run({ mute: true }).end.state, 'dusk'); const { end, g } = run({ dead: true }); assert.equal(end.state, 'dusk'); assert.equal(end.relay, true); assert.ok(g.seen.keys.length >= 3);
});
test('a node is moved at most once, and not when nearly every house is reached', () => {
  const g = createGame({}); let offers = 0; play(g, { move: 'sonnwendhof', each: (e) => { if (e.dialog?.choices.some((c) => c.id === 'move')) offers++; } }); assert.equal(offers, 1); assert.equal(g.seen.said.filter((l) => l.endsWith(text('d2a-cover-poor'))).length, 1); assert.ok(g.seen.said.some((l) => l.endsWith(text('d2a-cover-medium'))));
  assert.ok(!run({ niko: 'laterne' }).done.includes('keep'));
});
test('the key calls Jakob on the way and not while a message waits; far away there is only noise', () => {
  const g = until({ mine: 'bruecke' }, (e) => e.story.state === 'carry'); g.pos.x = 100; assert.equal(press(g), 'call'); g.tick(2); assert.ok(g.radio.text.includes('Jakob antwortet')); if (g.dialog) g.choose('walk'); g.pos.x = 540; assert.equal(press(g), 'call'); g.tick(2); assert.ok(g.radio.text.includes('Nur Rauschen'));
  const h = until({}, (e) => e.story.state === 'hat' && !e.dialog && e.radio.current === 'tablets'); assert.equal(h.radio.mode, 'mesh'); assert.equal(press(h), 'send'); const i = until({}, (e) => e.story.state === 'hat' && !e.dialog && e.radio.current === 'tablets'); i.bus.emit('radio:mode', { mode: 'pmr' }); assert.equal(press(i), 'call'); assert.equal(i.seen.goals.at(-1), GOALS.mesh);
});
test('whoever stands beside Jakob needs no radio, and none of his answers is one of the morning', () => {
  const g = until({ mine: 'bruecke' }, (e) => e.story.state === 'carry' && !e.dialog); g.pos.x = 5; press(g); g.tick(2); assert.equal(g.radio.text, NEAR_JAKOB); assert.ok(!g.seen.said.some((l) => l.includes(text('d2a-hail-0')))); if (g.dialog) g.choose('walk'); g.pos.x = 100; press(g); g.tick(2); if (g.dialog) g.choose('walk'); g.tick(2); assert.ok(g.seen.said.some((l) => l.endsWith(text('d2a-hail-0'))));
});
test('the boy lives in the last house but one: a node reaches it, or the box of a neighbour passes his words on, table to table in the radio model', () => {
  const land = woodland({ heightAt: terrain.heightAt, coverAt, buildingHeightAt: city.heightAt }), houses = westHouses(city), upper = WEST.houses.filter((h) => h.street === 'stollenweg').sort((a, b) => a.x - b.x); assert.equal(WEST.home, upper[1].id);
  for (const season of ['winter', 'spring', 'summer', 'autumn'] as const) for (const mine of OWN) for (const niko of NIKOS) {
    const maps: Game['cover'][] = [], way: Way = { season, mine, niko }, g = createGame(way); g.bus.on('cover', (c) => maps.push(c)); play(g, way); const last = maps.filter((m) => m !== null).at(-1)!, trees = season === 'winter' ? 'winter' : 'summer' /* bare only with snow, as in day2-west.ts */, chain = [WEST.home, ...last.via], heard = new Set(last.reached);
    assert.equal(last.home, WEST.home); assert.equal(heard.has(WEST.home), !last.via.length); assert.ok(heard.has(chain.at(-1)!)); assert.equal(last.via.length > 0, mine === 'schuldach' && niko === 'hochstand');
    for (let i = 1; i < chain.length; i++) { const at = (id: number) => houses.find((h) => h.id === id)!; assert.ok(neighbourMargin(at(chain[i - 1]), at(chain[i]), land, trees) >= 0); assert.ok(neighbourMargin(at(chain[i]), at(chain[i - 1]), land, trees) >= 0); }
  }
});
test('the clock never goes back: a slow midday moves the afternoon', () => {
  const at = (clock?: number) => { const g = createGame({}); g.story.start({}, clock === undefined ? null : { clock, used: ['cb'], cells: { pmr: 61 } }); return g.story.result.handed; };
  assert.equal(at().clock, AFTERNOON.winter); assert.equal(at(700).clock, AFTERNOON.winter); assert.equal(Math.round(at(1000).clock), 1000); assert.deepEqual([at(700).cells.pmr, at(700).used], [61, ['cb']]);
});
test('a name, an age and an address never go out by voice', () => { const g = createGame({ memory: { operator: 'ham' } }); let sent = 0; g.bus.on('radio:contact', ({ mode }) => { sent++; assert.equal(mode, 'mesh'); }); play(g, { memory: { operator: 'ham' } }); assert.equal(sent, 1); });
test('the map shows nothing before the nodes stand, then the houses, and at last the house of the boy', () => {
  const maps: Game['cover'][] = [], g = createGame({}); g.bus.on('cover', (c) => maps.push(c)); play(g, { move: 'laterne' }); const shown = maps.filter((m) => m !== null), first = shown[0];
  assert.equal(first.reached, null); assert.deepEqual(first.counts, []); const choice = shown.find((m) => m.places.some((p) => p.n)); assert.deepEqual(choice!.places.map((p) => p.n), [1, 2, 3, null, null]); const fills = shown.filter((m) => m.fill); assert.equal(fills.length, 2); assert.ok(fills[1].reached!.length > fills[0].reached!.length); assert.equal(fills[0].counts[2], 'Stollenweg: 11 von 17 Häusern');
  const last = shown.at(-1)!; assert.ok(last.home && last.reached!.includes(last.home)); assert.deepEqual(last.via, []); assert.equal(maps.at(-1), null);
});
test('the places are worth what the script says, in both seasons, and Jakob names the street with the holes', () => {
  const want: [OwnPlace, NikoPlace, string, string][] = [['schuldach', 'hochstand', 'poor', 'poor'], ['schuldach', 'laterne', 'good', 'good'], ['sonnwendhof', 'hochstand', 'medium', 'medium'], ['sonnwendhof', 'laterne', 'good', 'good'], ['bruecke', 'hochstand', 'poor', 'poor'], ['bruecke', 'laterne', 'medium', 'school']];
  for (const season of ['winter', 'summer'] as const) for (const [mine, niko, quality, line] of want) { const { g, memory, said } = run({ season, mine, niko }), { streets, houses } = WEST.reached([mine, niko]); assert.equal(memory.nodes, quality); assert.ok(said.includes(text(`d2a-cover-${line}`)), line); if (line === 'medium' || line === 'school') assert.equal(Object.entries(streets).sort((a, b) => a[1] - b[1])[0][0], line === 'school' ? 'schulstrasse' : 'zirbengasse'); if (quality === 'poor') assert.ok(Math.abs(houses.length / 87 - 2 / 3) < 0.05); assert.equal(g.story.state, 'dusk'); }
  assert.equal(WEST.houses.length, 87); const [w, h] = WEST.size; for (const e of [...WEST.houses, ...Object.values(WEST.places)]) assert.ok(e.x > 8 && e.x < w - 8 && e.z > 8 && e.z < h - 8, JSON.stringify(e));
  const at = Object.values(WEST.places); for (const a of at) for (const b of at) assert.ok(a === b || Math.hypot(a.x - b.x, a.z - b.z) > 44, 'two places under one finger');
});
test('Niko gets the time for the long way: the player waits, and the clock goes on', () => {
  const clock = (way: Way) => { let at = 0; const g = createGame(way); play(g, { ...way, each: (e) => { if (e.story.state === 'mount' && !at) at = e.story.snapshot().elapsed!; } }); return { at, waits: g.seen.windows.includes('Ein paar Minuten später') }; };
  const far = clock({ mine: 'schuldach', niko: 'hochstand' }), near = clock({ mine: 'schuldach', niko: 'laterne' }); assert.ok(far.waits && !near.waits); assert.ok(far.at - near.at > 100); assert.ok(clock({ mine: 'sonnwendhof', niko: 'laterne' }).waits);
});
test('a broken save, one of the morning or of the evening is refused', async () => {
  const morning = (await import('./play-day2.ts')).createGame(); morning.story.start(); const g = createGame(); for (const bad of [null, {}, { v: 1, day: 2, state: 'way' }, { v: 1, day: 2, part: 'afternoon', state: 'wake' }, { v: 1, day: 2, part: 'afternoon', state: 'net', memory: freshMemory() }, morning.story.snapshot()]) assert.equal(g.story.restore(bad as never), false);
  assert.equal(morning.story.restore(until({}, (e) => e.story.state === 'carry').story.snapshot() as never), false);
  const lost = until({}, (e) => e.story.state === 'net').story.snapshot(); lost.mine = 'nowhere' as never; assert.equal(g.story.restore(lost), false);
});
test('the save holds no sentences, and the memory only its own answers', () => {
  const saves: string[] = []; run({ leak2: true, each: (g) => saves.push(JSON.stringify(g.story.snapshot())) }); for (const s of saves) for (const id in SAY) assert.ok(!s.includes(text(id)), id);
  assert.deepEqual(memoryOf(null), freshMemory()); assert.deepEqual(memoryOf({ first: 'x', kofler: 1, nodes: 'best' }), freshMemory()); assert.deepEqual(memoryFrom(new URLSearchParams('first=node&kofler=evasive'), 'ham'), { ...freshMemory(), operator: 'ham', first: 'node', kofler: 'evasive' });
});
test('all names in dialogs exist, every dialog can be answered, no sentence names an hour', () => {
  const SPECIAL = ['d2a-kofler', 'd2a-petek', 'd2a-cover', 'd2a-end']; for (const [id, d] of Object.entries(DIALOGS)) { assert.ok(d.pick || d.choices!.length, id); for (const l of d.lines) if (l.startsWith('d2a-') && !SPECIAL.includes(l)) assert.ok(SAY[l], l); }
  assert.deepEqual(Object.keys(REQUESTS), ['tablets']); for (const id in SAY) assert.ok(!/halb|Uhr|der Funk\b/.test(text(id)), id);
});
