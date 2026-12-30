// The four sections of day three as one day: whatever the player does, he reaches the end, a reload goes on in the same place, and every section keeps the rules of docs/day3/technical-plan.md. It knows no scene, so it also watches the sections that are still to be built.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../lang/node.ts';
import { createRng } from '../src/core/rng.ts';
import { climate } from '../src/core/climate.ts';
import { NIGHT } from '../src/story/night-reason.ts';
import { freshMemory } from '../src/story/day2-memory.ts';
import { afterDayTwo, memory3From, memory3Of, overnight, PARTS3, type Loose3, type Part3 } from '../src/story/day3-memory.ts';
import { goesOn3 } from '../src/story/day3-whole.ts';
import { createDay, dayByChance, playDay, SKIES } from './play-whole-day.ts';
import { createGame3, play3, type Game3, type Way3 } from './play-day3.ts';

const DAYS = 200, minutes = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
function chance(seed: number): Way3 {
  const roll = createRng(seed), pick = <T>(...of: readonly T[]) => of[Math.floor(roll() * of.length)], yes = () => roll() < 0.5;
  return { ...pick(...SKIES), roll, strays: yes(), clumsy: yes(), memory: { operator: pick('free', 'ham'), played: { one: yes(), two: yes() }, before: { first: pick('water', 'node'), niko: pick('kind', 'stern'), rumour: pick('quick', 'slow'), light: pick('fish', 'lost', 'horn'), kofler: pick('trusts', 'honest', 'evasive'), nodes: pick('good', 'medium', 'poor', null), leak2: yes(), petekSeen: yes(), ploner: pick('petek', 'cake', null) } } };
}
test(`${DAYS} days by chance reach the end, and the clock never goes back`, () => {
  const linden = new Set<string>(), skies = new Set<string>();
  for (let i = 1; i <= DAYS; i++) {
    const way = chance(i), g = createGame3(way); play3(g); assert.equal(g.ends, 1); skies.add(`${way.season} ${way.weather}`); assert.deepEqual([climate.season, climate.weather], [way.season, way.weather]); assert.deepEqual(g.titles, PARTS3.slice(1)); const { memory } = g.whole.now.result; linden.add(memory.forenoon.linden); assert.deepEqual(memory.before, memory3Of(way.memory).before, 'nobody changes what day two has decided');
    const t = g.clocks.map(minutes); for (let k = 1; k < t.length; k++) assert.ok(t[k] >= t[k - 1], `day ${i}: from ${g.clocks[k - 1]} to ${g.clocks[k]}`);
  }
  assert.deepEqual([...linden].sort(), ['guess', 'honest']); for (const { season, weather } of SKIES) assert.ok(skies.has(`${season} ${weather}`), `no day in ${season} with ${weather}`);
});
/** The day with a save at every step. */
function steps(way: () => Way3) { const all: { save: ReturnType<Game3['save']>; dialog: string; logs: string[]; pos: { x: number; z: number }; inside: boolean }[] = []; const g = createGame3(way()); play3(g, { each: (e) => { all.push({ save: e.save(), dialog: JSON.stringify(e.whole.turning ? null : e.dialog), logs: [...e.logs], pos: { ...e.pos }, inside: e.world.inside }); } }); return all; }
for (const [seed, season] of [[3, 'winter'], [5, 'spring'], [8, 'summer'], [11, 'autumn']] as const) test(`a reload at every step of a day in ${season}: the same place, the same window, and on to the end`, () => {
  const way = () => ({ ...chance(seed), season }), all = steps(way); assert.deepEqual([...new Set(all.map((s) => s.save.part))], PARTS3); assert.equal(all.filter((s) => s.save.story === null).length, 3, 'closed while the picture was dark');
  all.forEach(({ save, dialog, logs, pos, inside }, i) => {
    const why = `${i} ${save.part}`, make = () => { const g = createGame3(way()); Object.assign(g.pos, pos); g.world.inside = inside; return g; }, g = make(); assert.ok(goesOn3(save)); assert.ok(g.whole.restore(save), why); assert.deepEqual(g.save(), save, why); assert.deepEqual(g.logs, logs, why); if (!g.whole.turning) assert.equal(JSON.stringify(g.dialog), dialog, why);
    if (save.story && i % 9 && all.length > 60) return; const h = make(); play3(h, { save }); assert.equal(h.ends, 1, why);
  });
});
test('another season in the middle of the day leaves the clock alone', () => {
  for (const part of PARTS3) for (const [from, to] of [['winter', 'summer'], ['summer', 'autumn'], ['autumn', 'spring'], ['spring', 'winter']] as const) {
    const g = createGame3({ season: from }); g.whole.start(part, memory3Of()); g.tick(20); const at = g.whole.now.result.handed.clock, save = g.save(), h = createGame3({ season: to }); assert.ok(h.whole.restore(save)); assert.ok(Math.abs(h.whole.now.result.handed.clock - at) < 0.01, `${part}: ${at} became ${h.whole.now.result.handed.clock}`);
  }
});
test('a test build begins with any section, and a damaged one begins again without losing the day', () => {
  for (const part of PARTS3) for (const operator of ['free', 'ham'] as const) {
    const g = createGame3({ memory: { operator } }); play3(g, { from: part }); assert.equal(g.ends, 1);
    const h = createGame3(); h.whole.start(part, memory3Of({ operator, before: { nodes: 'poor' } })); const save = h.save(); (save.story as { state: string }).state = 'nowhere'; const e = createGame3(); assert.ok(e.whole.restore(save)); assert.equal(e.whole.part, part); assert.equal(e.save().memory.before.nodes, 'poor'); assert.notEqual((e.save().story as { state: string }).state, 'nowhere');
  }
});
test('one check for the menu and the game: day two, other days and broken saves are not offered', () => {
  const g = createGame3(); g.whole.start(); const good = g.save(); assert.ok(goesOn3(good)); for (const bad of [null, undefined, {}, { ...good, day: 2 }, { ...good, part: 'morning' }, { ...good, story: null }, { ...good, v: 1 }]) { assert.equal(goesOn3(bad), false); assert.equal(createGame3().whole.restore(bad), false); }
});

// ---- the rules every section has to keep ----
const AIR = ['radio-call', 'mesh', 'dispatch', 'notice'];
/** Every moment of some days at which no window is open. */
const quiet = () => [4, 7].flatMap((seed) => steps(() => chance(seed)).filter((s) => s.save.story && s.dialog === 'null'));
test('whoever speaks in person has a place, and speaks only to a player who stands there, on his side of the wall', () => {
  const g = createGame3(); let n = 0; for (const part of PARTS3) for (const [id, d] of Object.entries(g.whole.sections[part].story.script.DIALOGS)) if (!AIR.includes(d.role)) assert.ok(g.whole.sections[part].story.person[id], `${part}: where does ${id} stand?`);
  for (const { save } of quiet()) { // the first window that opens now: far away, behind the wall, and before him
    const opened = (stand: (h: Game3, at: string) => void) => { const h = createGame3(); h.away(); assert.ok(h.whole.restore(save)); const at = h.story.waitsAt; if (!at) return null; stand(h, at); h.tick(1); return !!h.dialog; };
    const there = opened((h, at) => h.goTo(at)); if (there === null) continue; n++; assert.ok(there); assert.equal(opened((h) => h.away()), false); assert.equal(opened((h, at) => h.goTo(at, !h.story.places[at].indoors)), false);
  }
  assert.ok(n > 0);
});
test('the talk key always gets an answer, on every device', () => {
  for (const { save, pos, inside } of quiet()) for (const mode of ['pmr', 'cb', 'mesh'] as const) {
    const g = createGame3(); g.world.busy = true; Object.assign(g.pos, pos); g.world.inside = inside; assert.ok(g.whole.restore(save)); g.tick(4); if (g.dialog || g.whole.turning || g.radio.phase !== 'idle') continue; g.bus.emit('radio:mode', { mode }); g.tick(0.5); assert.ok(g.talk(), `${save.part} ${mode}`); const text = g.radio.text; g.tick(3); assert.ok(g.dialog || (g.radio.text && g.radio.text !== text), `${save.part} ${mode}: ${g.radio.text}`);
  }
});
test('no window opens over a black picture, the map or somebody\'s words', () => {
  for (const { save, pos, inside } of quiet()) { const g = createGame3(); g.world.busy = true; Object.assign(g.pos, pos); g.world.inside = inside; assert.ok(g.whole.restore(save)); g.tick(8); assert.equal(g.dialog, null, save.part); }
});
test('every section has its goal, and a pin that can be reached', () => {
  for (const part of PARTS3) { const g = createGame3(); g.whole.start(part, memory3Of()); g.tick(1); assert.ok(g.goals.at(-1), part); assert.ok(g.whole.now.story.tension >= 0 && g.whole.now.story.tension <= 1); }
});

// ---- what day two hands on ----
test('from day two straight into day three, in every season and weather: the night before was the one that is told, and nothing is lost', () => {
  assert.match(readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8'), /day: 3, season: climate\.season, weather: climate\.weather/);
  for (const [i, { season, weather }] of SKIES.entries()) {
    const any = dayByChance(createRng(i + 1)), day = { ...any, season, weather, morning: { ...any.morning, season }, midday: { ...any.midday, season }, afternoon: { ...any.afternoon, season }, evening: { ...any.evening, season } }, name = `${season} ${weather}`, d = createDay(day); playDay(d, day); assert.equal(d.ends, 1, name);
    const { memory: two, handed } = d.whole.now.result, sky = { season: climate.season, weather: climate.weather } /* what handOn() in main.ts writes into the settings */; assert.deepEqual(sky, { season, weather });
    const g = createGame3({ ...sky, roll: createRng(i + 1), memory: afterDayTwo(two, true), handed: overnight(handed) }); play3(g); assert.equal(g.ends, 1, name); assert.deepEqual([climate.season, climate.weather], [season, weather]); const { operator, ...before } = two, { memory } = g.whole.now.result; assert.equal(memory.operator, operator); assert.deepEqual(memory.before, before, name); assert.ok(memory.played.two);
    const said = g.said.join('\n'); assert.equal(/Hang/.test(said), ['avalanche', 'mud'].includes(NIGHT[season]), `${name}: the slope`);
  }
});
test('day three knows what was decided on day two, the night charges the batteries and sets the clock', () => {
  const two = { ...freshMemory(), operator: 'ham' as const, nodes: 'poor' as const, ploner: 'cake' as const, kofler: 'evasive' as const }, m = afterDayTwo(two, true); assert.equal(m.operator, 'ham'); assert.deepEqual(m.played, { one: true, two: true, early: false }); assert.equal(m.before.nodes, 'poor'); assert.equal(m.before.ploner, 'cake');
  const g = createGame3(); g.whole.start('dawn', m, overnight({ clock: 22 * 60, used: ['cb'], cells: { pmr: 40 } })); const { handed, memory } = g.whole.now.result; assert.ok(Math.abs(handed.clock - climate.start) < 1); assert.deepEqual(handed.used, ['cb']); assert.equal((g.save().story as { battery: number }).battery, 100); assert.deepEqual(memory.before, m.before);
});
test('a direct start, a damaged memory and the address of a test build', () => {
  const m = memory3Of(); assert.deepEqual(m.played, { one: false, two: false, early: false }); assert.deepEqual(m.dawn, { plugs: 0 }); assert.equal(m.forenoon.heat && m.forenoon.lamp && !m.forenoon.lift && !m.forenoon.water, true, 'two sentences');
  assert.deepEqual(memory3Of({ dawn: { plugs: 7 }, before: { nodes: 'gold' }, evening: 5 } as Loose3), m); assert.deepEqual(memory3Of(JSON.parse(JSON.stringify(m))), m);
  const f = memory3From(new URLSearchParams('operator=ham&nodes=poor&leak2&forenoon.linden=guess&forenoon.lift=true&afternoon.hasty=2&dawn.plugs=nonsense'), m); assert.equal(f.operator, 'ham'); assert.equal(f.before.nodes, 'poor'); assert.equal(f.before.leak2, true); assert.equal(f.forenoon.linden, 'guess'); assert.equal(f.forenoon.lift, true); assert.equal(f.afternoon.hasty, 2); assert.equal(f.dawn.plugs, 0);
  const part: Part3 = 'evening'; assert.ok(PARTS3.includes(part));
});
