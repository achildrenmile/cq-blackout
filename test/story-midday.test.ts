// Midday of day two, played without a browser: every way reaches the end, a save goes on from everywhere, and what the player has decided counts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ASKS, DIALOGS, MESH, NOON, SAY, SCENE, THANKS } from '../src/story/day2-midday-content.ts';
import { createMiddayGame, morningOf, playMidday, type MiddayGame, type Noon } from './play-midday.ts';
import { createGame, play } from './play-day2.ts';
import { NOON_STATES, type Remembered, type SavedMidday } from '../src/story/day2-midday.ts';
import { gate, isMidday } from '../src/day2-day.ts';
import { createBus } from '../src/core/bus.ts';

const run = (way: Noon = {}) => { const g = createMiddayGame(way), done = playMidday(g, way); return { g, done, all: g.seen.dialogs.flatMap((d) => d.lines) }; };
const cross = <A extends object, B extends object>(a: A[], b: B[]) => a.flatMap((x) => b.map((y) => ({ ...x, ...y })));
/** Everything the player can bring along, and everything he can answer. */
const WAYS: Noon[] = [
  cross([{ season: 'winter' }, { season: 'summer' }] as const, [{ operator: 'free' }, { operator: 'ham' }, { operator: 'ham', vhf: true }] as Noon[]),
  [{ first: 'water' }, { first: 'node' }] as Noon[], [{ niko: 'kind' }, { niko: 'stern' }] as Noon[], [{ begin: 'generator' }, { begin: 'rumour' }] as Noon[],
  [{ tell: ['a'] }, { tell: ['b'] }, { tell: ['c', 'a'] }, { tell: ['c', 'b'] }] as Noon[], [{ kofler: 'honest' }, { kofler: 'evasive' }] as Noon[], [{ detours: false }, { detours: true, hurt: true, stray: true }] as Noon[],
].reduce<Noon[]>((all, more) => cross(all, more), [{}]);

test('every way through midday reaches the end card, and is remembered as it was played', () => {
  const heard = new Set<string>(), names = new Map(Object.entries(SAY).map(([id, l]) => [l.text, id])); assert.equal(WAYS.length, 768);
  for (const way of WAYS) {
    const at = JSON.stringify(way), { g, done } = run(way), r = g.story.remembered!, points = +(way.first === 'node') + +(way.begin === 'generator'), leak = way.tell!.at(-1) === 'b'; assert.equal(g.seen.ends, 1, at);
    const want: Remembered = { rumour: way.begin === 'generator' || way.tell![0] === 'c' ? 'slow' : 'quick', leak, kofler: leak ? way.kofler! : 'trusts', light: (['fish', 'lost', 'horn'] as const)[points], niko: way.niko!, first: way.first! }; assert.deepEqual(r, want, at);
    assert.deepEqual(g.seen.lights, [true, false, true], `${at}: the light goes out once and comes back`); assert.equal(g.seen.horns, 1, at); assert.equal(done.at(-1), 'card:ok'); assert.equal(done.filter((d) => d.startsWith('koflerShop')).length, +leak, at);
    assert.deepEqual(g.seen.dialogs.at(-1), { id: 'card', speaker: 'Tag 2, Nachmittag', lines: ['Fortsetzung folgt.'] });
    for (const l of g.seen.dialogs.flatMap((d) => d.lines)) { const id = names.get(l); if (id) heard.add(id); }
  }
  const weak = Object.keys(SAY).filter((id) => SAY[id].weak); assert.deepEqual(Object.keys(SAY).filter((id) => !heard.has(id)), weak, 'only what is said far away is never complete');
});
test('at most ten spoken lines in a row before the player decides something', () => {
  for (const way of WAYS.filter((w) => w.season === 'winter' && w.operator === 'ham')) {
    const g = createMiddayGame(way); let row = 0, most = 0; const count = new Set(Object.values(SAY).map((l) => l.text.slice(0, 12)));
    g.bus.on('dialog', (d) => { row += d.lines.filter((l) => l.includes('·') || count.has(l.slice(0, 12))).length; most = Math.max(most, row); if (d.choices!.length > 1) row = 0; }); g.bus.on('radio:contact', () => { row = 0; }); g.bus.on('work', (w) => { if (w?.held) row = 0; });
    playMidday(g, way); assert.ok(most <= 10, `${most} lines: ${JSON.stringify(way)}`);
  }
});
/** Where somebody is in the story, to be compared after a reload. */
const place = (g: MiddayGame) => { const s = g.story.snapshot(); return { state: s.state, modal: s.modal, light: s.light, key: s.key, ride: s.ride, plugs: s.plugs, map: s.map, timers: s.timers!.map((t) => t.action), log: s.notes, leak: s.leak, due: s.due }; };
test('a save goes on at once from every single moment, in the same place, and still reaches the end', () => {
  const states = new Set<string>(), windows = new Set<string>(); let n = 0;
  for (const way of [{ first: 'node', niko: 'kind', begin: 'generator', tell: ['c', 'b'], detours: true, hurt: true }, { first: 'water', niko: 'stern', begin: 'rumour', tell: ['b'], kofler: 'evasive', operator: 'ham', vhf: true, season: 'summer' }, { first: 'water', niko: 'kind', begin: 'generator', tell: ['a'], stray: true }] as Noon[]) {
    const saves: { save: SavedMidday; x: number; z: number; was: ReturnType<typeof place>; dialog: string | null }[] = [], g = createMiddayGame(way);
    playMidday(g, { ...way, each: () => saves.push({ save: JSON.parse(JSON.stringify(g.story.snapshot())), ...g.pos, was: place(g), dialog: g.dialog && JSON.stringify([g.dialog.speaker, g.dialog.lines, g.dialog.choices]) }) }); const end = g.story.remembered;
    for (const { save, x, z, was, dialog } of saves) {
      n++; states.add(save.state!); if (save.modal) windows.add(save.modal.id); const h = createMiddayGame(way); Object.assign(h.pos, { x, z }); assert.ok(h.story.restore(save), save.state);
      assert.deepEqual(place(h), was); assert.equal(h.dialog && JSON.stringify([h.dialog.speaker, h.dialog.lines, h.dialog.choices]), dialog); assert.equal(h.seen.lights.at(-1), save.light !== 'off'); if (save.state === 'drive') assert.ok(h.seen.guides.length, 'the map lies there again'); assert.equal(h.seen.logs.length, save.notes!.length);
      const i = createMiddayGame(way); Object.assign(i.pos, { x, z }); playMidday(i, way, save); assert.equal(i.seen.ends, 1); if (['noon', 'over'].includes(save.state!)) assert.deepEqual(i.story.remembered, end);
    }
  }
  assert.deepEqual(NOON_STATES.filter((s) => !states.has(s)), []); assert.ok(n > 150, String(n)); assert.ok(windows.size > 35, String(windows.size));
});
test('what was read half comes again after a reload, and is not lost', () => {
  const g = createMiddayGame({ begin: 'rumour' }), again: string[] = []; let save: SavedMidday | null = null;
  playMidday(g, { begin: 'rumour', each: (h) => { if (!save && h.seen.asides.includes(MESH.euro)) save = { ...h.story.snapshot(), due: ['euro'] }; } }); assert.ok(save);
  const h = createMiddayGame(); h.bus.on('aside:say', ({ lines }) => again.push(...lines.map((l) => l.text))); h.story.restore(save); assert.deepEqual(again, [MESH.euro]); assert.deepEqual(h.story.snapshot().due, [], 'read to the end, so it is done');
});
test('a save holds ids and numbers, no sentence, and a broken or foreign one is refused', () => {
  const g = createMiddayGame(); playMidday(g, { tell: ['c', 'b'], each: (h) => { const { morning, ...own } = h.story.snapshot(); assert.ok(morning); assert.doesNotMatch(JSON.stringify(own), /[äöüß„“]|[a-z]+ [a-z]+ [a-z]+/); } });
  for (const bad of [null, {}, { v: 1, day: 2, state: 'way' }, { ...g.story.snapshot(), state: 'nowhere' }, { ...g.story.snapshot(), morning: undefined }, { ...g.story.snapshot(), state: 'drive', ride: null }]) assert.equal(createMiddayGame().story.restore(bad as never), false);
  assert.ok(isMidday(g.story.snapshot())); assert.ok(!isMidday(morningOf({})));
});

test('the choices of the morning count: tankers first keeps the light longer, a scolded Niko has to be called', () => {
  const at = (way: Noon) => { const g = createMiddayGame(way); let step = ''; g.bus.on('midday:light', ({ on }) => { if (!on && !step) step = g.story.snapshot().ride?.step ?? '?'; }); playMidday(g, way); return step; };
  assert.equal(at({ first: 'water', begin: 'rumour' }), 'fish'); assert.equal(at({ first: 'node', begin: 'rumour' }), 'lost'); assert.equal(at({ first: 'water', begin: 'generator' }), 'lost'); assert.equal(at({ first: 'node', begin: 'generator' }), 'gate');
  const kind = run({ niko: 'kind' }), stern = run({ niko: 'stern' }); assert.ok(kind.done.includes('nikoBack:ok') && !kind.done.includes('nikoWhere:ok')); assert.ok(stern.done.includes('nikoWhere:ok') && stern.done.includes('nikoShy:ok') && !stern.done.includes('nikoBack:ok'));
  const thanks = (way: Noon) => { let labels: string[] = []; const g = createMiddayGame(way); g.bus.on('dialog', (d) => { if (g.story.snapshot().modal!.id.startsWith('shop') && d.choices!.some((c) => c.id === 'niko')) labels = d.choices!.map((c) => c.label); }); playMidday(g, way); return labels; };
  assert.deepEqual(thanks({ niko: 'kind' }), [THANKS.adler, THANKS.niko]); assert.deepEqual(thanks({ niko: 'stern' }), [THANKS.niko], 'he never said that he is called Adler');
});
test('the clock: before ten in the first half, later after the cut, and it never runs backwards', () => {
  for (const [first, elapsed] of [['node', 300], ['water', 300], ['node', 1900], ['water', 9000]] as const) for (const season of ['winter', 'summer'] as const) {
    const way: Noon = { first, elapsed, season }, g = createMiddayGame(way), times: string[] = []; g.bus.on('clock', ({ text }) => { if (g.seen.ends === 0) times.push(text); }); playMidday(g, way);
    const minutes = times.map((t) => +t.slice(0, 2) * 60 + +t.slice(3)); for (let i = 1; i < minutes.length; i++) assert.ok(minutes[i] >= minutes[i - 1], `${times[i - 1]} -> ${times[i]}`); assert.equal(g.seen.cuts.length, 1); assert.equal(g.seen.cuts[0], NOON[first].text); assert.ok(minutes[0] < 9 * 60 + 25, 'people still wait for ten');
    if (elapsed === 300) { assert.equal(g.seen.cuts[0], NOON[first].text); assert.ok(minutes.some((m) => m >= NOON[first].clock && m < NOON[first].clock + 3)); assert.ok(minutes[0] < 600); }
  }
});
test('nothing is dead on the way: a wrong device says so, a wrong answer goes, and the last one left is right', () => {
  const g = createMiddayGame({ niko: 'stern' }), told: string[] = []; let tried = false;
  playMidday(g, { niko: 'stern', detours: true, each: (h) => { const s = h.story.snapshot(); if (!h.dialog && s.key && ['air', 'eyes', 'cb'].includes(s.state!) && !told.includes(s.state!)) { told.push(s.state!); h.bus.emit('radio:mode', { mode: s.state === 'cb' ? 'pmr' : 'cb' }); h.talk(); h.tick(3); assert.ok(h.story.snapshot().key, 'he can try again'); assert.match(h.radio.text!, /Stell auf/); tried = true; } } });
  assert.ok(tried && told.length === 3); assert.equal(g.seen.dialogs.filter((d) => d.id === 'bridge').length, 3, 'the question and two answers that do not help');
  for (const [id, d] of Object.entries(DIALOGS)) assert.ok(d.pick || d.choices!.length, id); assert.equal(Object.keys(ASKS).length, 5);
});
test('while he drives nobody has to stay, but he only asks at the desk, and the map helps after a while', () => {
  const way: Noon = { stray: true }, g = createMiddayGame(way); playMidday(g, way); assert.ok(g.seen.goals.includes('Bleib beim Funktisch'));
  const h = createMiddayGame(); let glow: string | null = null; playMidday(h, { each: (i) => { if (i.story.snapshot().modal?.id === 'bridge' && !glow) { assert.equal(i.seen.guides.at(-1)!.glow, null); i.tick(27); glow = i.seen.guides.at(-1)!.glow; } } }); assert.equal(glow, 'bridge');
  assert.deepEqual([...new Set(h.seen.guides.map((e) => e.map))], ['first', 'fixed']); assert.ok(h.seen.guides.some((e) => e.bars === 1) && h.seen.guides.some((e) => e.bars === 3)); assert.ok(h.seen.guides.some((e) => e.bars === null && /fährt/.test(e.text)), 'no bars while he drives');
});
test('his words have gaps where he is far away, and the scenes fit the season', () => {
  const { all, g } = run({ season: 'summer' }); assert.equal(all.filter((l) => l.includes('·')).length, 2, 'the question at the minigolf course and his answer'); for (const s of ['cut', 'end'] as const) { assert.ok(g.seen.asides.includes(SCENE[s].summer!)); assert.ok(!g.seen.asides.includes(SCENE[s].winter!)); }
});
test('the police say "vom Funk", and nobody names the load on the air', () => {
  for (const [id, l] of Object.entries(SAY)) { if (l.who === 'kofler') assert.doesNotMatch(l.text, /der Funk\b/, id); if (l.radio) assert.doesNotMatch(l.text, /Diesel|Tankwagen|Treibstoff/, id); }
});
test('midday begins with what the morning really leaves behind', () => {
  for (const way of [{ pick: 'water', niko: 'stern' }, { pick: 'node', niko: 'kind' }] as const) {
    const m = createGame(way); play(m, way); assert.equal(m.story.state, 'pause'); const from = m.story.snapshot(), g = createMiddayGame(); playMidday(g, { from }); assert.equal(g.seen.ends, 1); assert.equal(g.story.remembered!.first, way.pick); assert.equal(g.story.remembered!.niko, way.niko);
    const again = createGame(way); assert.ok(again.story.restore(g.story.snapshot().morning), 'the world of the morning can be built from the save of midday'); assert.equal(again.dialog, null);
  }
});
test('a part that is not played hears nothing', () => {
  const bus = createBus(), heard: string[] = []; let on = true; const g = gate(bus, () => on), fn = ({ id }: { id: string }) => { heard.push(id); }; g.on('dialog:choice', fn); bus.emit('dialog:choice', { id: 'a' }); on = false; bus.emit('dialog:choice', { id: 'b' }); on = true; g.off('dialog:choice', fn); bus.emit('dialog:choice', { id: 'c' }); assert.deepEqual(heard, ['a']);
});
