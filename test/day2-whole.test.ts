// The four sections of day two as one day: whatever the player does, it reaches the end, a reload goes on in the same place, and what he has decided is told on the last page.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lang/node.ts';
import { createRng } from '../src/core/rng.ts';
import { air } from '../src/core/weather.ts';
import { createDay, dayByChance, playDay, saveOf, SKIES, type Day, type Whole } from './play-whole-day.ts';
import { goesOn, PARTS, type Part, type SavedDay } from '../src/story/day2-whole.ts';
import { PAGE } from '../src/story/day2-evening-content.ts';
import { SAY as AFTERNOON } from '../src/story/day2-afternoon-content.ts';
import { dayPage } from '../src/story/day2-evening.ts';
import type { Season } from '../src/core/events.ts';
import type { Day2Memory } from '../src/story/day2-memory.ts';

const DAYS = 400, chance = (seed: number) => dayByChance(createRng(seed));
const wants = (day: Day): Partial<Day2Memory> => ({
  operator: day.morning.operator, niko: day.morning.niko, rumour: day.midday.begin === 'generator' || day.midday.tell![0] === 'c' ? 'slow' : 'quick', kofler: day.midday.tell!.at(-1) === 'b' ? day.midday.kofler : 'trusts',
  leak2: day.afternoon.leak2, petekSeen: day.afternoon.mine === 'sonnwendhof',
});
const some = (m: Day2Memory, keys: object) => Object.fromEntries(Object.keys(keys).map((k) => [k, m[k as keyof Day2Memory]]));
const minutes = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);

test(`${DAYS} days by chance reach the end, and the last page tells what was really decided since the morning`, () => {
  const seen = new Set<string>();
  for (let i = 1; i <= DAYS; i++) {
    const day = chance(i), d = createDay(day), name = `day ${i}`; let ploner: 'petek' | 'cake' | null = null; playDay(d, day); ploner = day.evening.ploner!;
    assert.equal(d.ends, 1, name); assert.deepEqual(d.titles, ['midday', 'afternoon', 'evening'], name); const { memory } = d.whole.now.result; assert.deepEqual(some(memory, wants(day)), wants(day), name);
    assert.equal(memory.first, d.games.morning.story.snapshot().first, name); assert.equal(memory.light, d.games.midday.story.result.memory.light, name); assert.equal(memory.nodes, d.games.afternoon.story.result.memory.nodes, name);
    assert.deepEqual(d.page, dayPage(memory, ploner), name); assert.ok(d.page.includes(PAGE.shop[wants(day).kofler!]), name); for (const v of Object.entries(memory)) seen.add(v.join()); seen.add(`${day.season} ${day.weather}`);
    assert.ok(d.games.afternoon.seen.said.some((l) => l.endsWith(AFTERNOON[{ trusts: 'd2a-kofler-good', honest: 'd2a-kofler-honest', evasive: 'd2a-kofler-cool' }[memory.kofler]].text)), name);
    const t = d.clocks.map(minutes); for (let k = 1; k < t.length; k++) assert.ok(t[k] >= t[k - 1], `${name}: the clock goes back from ${d.clocks[k - 1]} to ${d.clocks[k]}`);
  }
  assert.equal(SKIES.length, 17); for (const { season, weather } of SKIES) assert.ok(seen.has(`${season} ${weather}`), `no day in ${season} with ${weather}`);
  for (const v of ['operator,ham', 'operator,free', 'first,water', 'first,node', 'niko,kind', 'niko,stern', 'rumour,quick', 'rumour,slow', 'light,fish', 'light,lost', 'light,horn', 'kofler,trusts', 'kofler,honest', 'kofler,evasive', 'nodes,good', 'nodes,medium', 'nodes,poor', 'leak2,true', 'petekSeen,true']) assert.ok(seen.has(v), v);
});

/** All positions, so that a second game stands where the first one was. */
const move = (from: Whole, to: Whole) => { for (const p of PARTS) Object.assign(to.games[p].pos, from.games[p].pos); };
/** Which houses of the evening he asked about in vain is a set, its order says nothing. */
const plain = (s: SavedDay) => JSON.stringify(s, (k, v) => (k === 'tried' ? [...(v as string[])].sort() : v));
for (const [seed, season, weather, played] of [[11, 'winter', 'heavy', false], [4, 'summer', 'live', true], [8, 'autumn', 'fog', true], [21, 'spring', 'storm', false]] as const) test(`a reload at every step of a day in ${season} with ${weather}, day one ${played ? 'played' : 'skipped'}: the same place, the same window, the same end`, () => {
  const base = chance(seed), day: Day = { ...base, season, weather, morning: { ...base.morning, season, yesterday: played ? { played: true, first: 'insulin', lift: true } : { played: false, first: null, lift: false } }, midday: { ...base.midday, season }, afternoon: { ...base.afternoon, season }, evening: { ...base.evening, season } };
  const steps: { save: SavedDay; dialog: string; logs: string[]; pos: Record<Part, object>; sky: typeof air }[] = [], full = createDay(day);
  playDay(full, day, { each: (d) => { steps.push({ save: saveOf(d), dialog: JSON.stringify(d.whole.turning ? null : d.dialog()), logs: [...d.logs], sky: { ...air } /* main.ts keeps the weather beside the day */, pos: Object.fromEntries(PARTS.map((p) => [p, { ...d.games[p].pos }])) as Record<Part, object> }); } });
  const end = full.whole.now.result.memory; assert.ok(steps.length > 200, `${steps.length}`); assert.deepEqual([...new Set(steps.map((s) => s.save.part))], PARTS); assert.equal(steps.filter((s) => s.save.story === null).length, 3, 'closed while the picture was dark');
  steps.forEach(({ save, dialog, logs, pos, sky }, i) => {
    const d = createDay(day), was = Object.assign(air, sky), why = `${i} ${save.part} ${(save.story as { state?: string } | null)?.state}`; for (const p of PARTS) Object.assign(d.games[p].pos, pos[p]); assert.ok(d.whole.restore(JSON.parse(JSON.stringify(save))), why);
    assert.equal(plain(saveOf(d)), plain(save), why); assert.deepEqual(d.logs, logs, why); if (!d.whole.turning) assert.equal(JSON.stringify(d.dialog()), dialog, why);
    if (i % 9 && save.story) return; const e = createDay(day); Object.assign(was, sky); for (const p of PARTS) Object.assign(e.games[p].pos, pos[p]); playDay(e, day, { save }); assert.equal(e.ends, 1, why); for (const k of ['operator', 'first', 'niko', 'rumour', 'light', 'kofler', 'nodes', 'leak2', 'petekSeen'] as const) if (PARTS.indexOf(save.part) > 1) assert.equal(e.whole.now.result.memory[k], end[k], why); if (!['toni', 'tomorrow'].includes((save.story as { modal?: { id: string } } | null)?.modal?.id ?? '')) assert.ok(e.page.length > 5, why); // else the page has been read
  });
});
test('the next section is saved before the picture goes dark, and is not begun twice', () => {
  const day = chance(3), d = createDay(day); let kept = 0; playDay(d, day, { each: (e) => { if (e.whole.turning) { kept++; assert.equal(e.kept!.story, null); assert.equal(e.kept!.part, PARTS[PARTS.indexOf(e.whole.part) + 1]); } } }); assert.equal(kept, 3); assert.ok(goesOn(d.kept)); assert.equal(d.kept!.part, 'evening');
});
test('only the section that is played hears the player', () => {
  const day = chance(5), d = createDay(day); d.whole.start('afternoon'); const was = JSON.stringify([d.games.morning.story.snapshot(), d.games.midday.story.snapshot(), d.games.evening.story.snapshot()]); for (const id of ['ok', 'generator', 'done']) d.bus.emit('dialog:choice', { id }); d.bus.emit('radio:mode', { mode: 'cb' });
  assert.equal(JSON.stringify([d.games.morning.story.snapshot(), d.games.midday.story.snapshot(), d.games.evening.story.snapshot()]), was); assert.equal(d.games.afternoon.radio.mode, 'cb');
});
test('one check for the menu and the game: old test saves, other days and broken ones are not offered', () => {
  const day = chance(2), d = createDay(day); d.whole.start(); const good = saveOf(d); assert.ok(goesOn(good));
  for (const bad of [null, undefined, {}, { v: 1, day: 2, state: 'way' }, { v: 1, day: 2, part: 'evening', state: 'list' }, { ...good, part: 'night' }, { ...good, story: undefined }, { ...good, story: null }, { ...good, v: 1 }]) { assert.equal(goesOn(bad), false); assert.equal(createDay(day).whole.restore(bad), false); }
});
test('a test build begins with any section, and goes on from there to the end', () => {
  for (const from of PARTS) for (const operator of ['free', 'ham'] as const) { const day = chance(operator === 'ham' ? 6 : 7), d = createDay({ ...day }); d.whole.start(from, { ...full(), operator }); assert.equal(d.whole.part, from); const save = saveOf(d), e = createDay(day); playDay(e, day, { save }); assert.equal(e.ends, 1, from); }
});
const full = (): Day2Memory => ({ operator: 'free', first: 'node', niko: 'stern', rumour: 'slow', light: 'lost', kofler: 'evasive', nodes: null, leak2: false, petekSeen: false, ploner: null });
test('a section that cannot be read begins again, the day before it is kept', () => {
  const day = chance(9), d = createDay(day); playDay(d, day); for (const part of PARTS) { const e = createDay(day); e.whole.start(part, full()); const save = saveOf(e); (save.story as { state: string }).state = 'nowhere'; const h = createDay(day); assert.ok(h.whole.restore(save)); assert.equal(h.whole.part, part); if (part !== 'morning') assert.deepEqual(saveOf(h).memory, full()); assert.notEqual((saveOf(h).story as { state: string }).state, 'nowhere'); }
});
test('another season in the middle of the afternoon or the evening leaves the clock alone', () => {
  for (const part of ['midday', 'afternoon', 'evening'] as const) for (const [from, to] of [['winter', 'summer'], ['summer', 'autumn'], ['autumn', 'spring'], ['spring', 'winter']] as const) {
    const base = chance(12), day = (season: Season): Day => ({ season, morning: { ...base.morning, season }, midday: { ...base.midday, season }, afternoon: { ...base.afternoon, season }, evening: { ...base.evening, season } });
    const d = createDay(day(from)); d.whole.start(part, full()); d.games[part].tick(30); const at = d.whole.now.result.handed.clock, save = saveOf(d), e = createDay(day(to)); assert.ok(e.whole.restore(save)); assert.ok(Math.abs(e.whole.now.result.handed.clock - at) < 0.01, `${part}: ${at} became ${e.whole.now.result.handed.clock}`);
  }
});
test('every section begins with PMR in the hand and with the battery of this device', () => {
  const day = chance(14), d = createDay(day); playDay(d, day, { each: (e) => { if (e.whole.turning) { const { cells } = e.whole.now.result.handed; e.pass(); const s = e.games[e.whole.part].story.snapshot() as { mode: string; battery: number }; assert.ok(Math.abs(s.battery - (cells.pmr ?? 100)) < 0.1 || s.mode !== 'pmr', `${e.whole.part} ${s.battery} ${cells.pmr}`); } } });
});
