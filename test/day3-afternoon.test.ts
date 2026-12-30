// Section 3 of day three, "Der Zeiger": from the desk to the first bar, in every combination of what was decided before, with patient, hasty and hopeless players. The rules of all sections: day3-whole.test.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lang/node.ts';
import { DIALOGS, LATER, NOTES, SAY, STEPS } from '../src/story/day3-afternoon-content.ts';
import { read, RED, restOf, SETTLES } from '../src/story/day3-afternoon-needle.ts';
import { STREET_ID, type createAfternoon3 } from '../src/story/day3-afternoon.ts';
import { memory3Of } from '../src/story/day3-memory.ts';
import { createGame3, type Game3, type Way3 } from './play-day3.ts';

type Story = ReturnType<typeof createAfternoon3>;
type Player = Way3 & { /** Presses too soon so many times. */ hasty?: number; /** Answers while the needle trembles, so many times. */ presses?: number; pmrFirst?: boolean };
const story = (g: Game3) => g.whole.now.story as unknown as Story, minutes = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
/** All that was said in passing, in order. */
function open(way: Player) { const g = createGame3(way), passing: string[] = []; g.bus.on('aside:say', ({ lines }) => { passing.push(...lines.map((l) => l.text)); }); return Object.assign(g, { passing, hasty: way.hasty ?? 0, presses: way.presses ?? 0, streets: [] as string[] }); }
type Open = ReturnType<typeof open>;
/** One step of the player. false: the section is over. */
function act(g: Open, way: Player): boolean {
  if (g.whole.turning || g.whole.part !== 'afternoon') return false; const s = story(g), d = g.dialog;
  if (d) { const pmr = way.pmrFirst && d.choices.find((c) => c.id === 'pmr'); g.bus.emit('dialog:choice', { id: (pmr || d.choices[0]).id }); return true; }
  if (s.waitsAt) { g.goTo(s.waitsAt); return true; } if (g.radio.busy) return true; const v = s.needle();
  if (s.state === 'afternoon-needle' && s.key) {
    const still = v!.reading.mood === 'still'; if (!still && !(g.hasty > 0 && v!.reading.mood === 'high')) return true; if (!still) g.hasty--; g.goTo('hut'); g.talk(); return true;
  }
  if (s.state === 'afternoon-drop' && s.key) { if (g.radio.mode !== 'mesh') g.bus.emit('radio:mode', { mode: 'mesh' }); g.talk(); return true; }
  if (s.state === 'afternoon-tremble' && s.key && g.presses > 0) { g.presses--; g.talk(); } return true;
}
function play(way: Player, each?: (g: Open) => void, g = open(way), begun = false) {
  if (!begun) g.whole.start('afternoon', memory3Of(way.memory)); for (let n = 0; n < 3000; n++) { each?.(g); if (!act(g, way)) return g; g.tick(0.5); } throw new Error(`stuck in ${story(g).state}: ${g.goals.at(-1)}`);
}
const both = [true, false], spoken = Object.fromEntries(Object.entries(SAY).map(([id, l]) => [l.text, id]));

test('the needle: up at once, down slowly, still at the end; too much stands in the red', () => {
  const all = SETTLES.step, rest = restOf(1, false), at = (t: number) => read('up', all - t, all, rest); assert.ok(at(1).at > rest + 0.4); assert.equal(at(1).mood, 'high'); assert.equal(at(6).mood, 'sinks'); assert.deepEqual(at(all), { at: rest, mood: 'still', shake: 0 });
  for (let t = 1; t < all; t += 0.5) assert.ok(at(t + 0.5).at <= at(t).at); assert.ok(read('red', 0, 0, rest).at > RED); assert.equal(read('gone', SETTLES.gone, SETTLES.gone, rest).at, 0); for (const early of both) for (let n = 0; n < 5; n++) assert.ok(restOf(n, early) < RED - 0.1);
});
test('every combination of what was decided before reaches the end, and hears the lines that belong to it', () => {
  let n = 0;
  for (const season of ['winter', 'summer'] as const) for (const heat of both) for (const lamp of both) for (const lift of both) for (const walked of ['toni', 'kofler'] as const) for (const nodes of ['good', 'medium', 'poor', null] as const) for (const first of ['water', 'node'] as const) {
    const presses = n % 4, pmrFirst = n % 3 === 0, way: Player = { season, presses, pmrFirst, memory: { operator: n % 2 ? 'ham' : 'free', forenoon: { heat, lamp, lift, walked }, before: { nodes, first } } }, g = play(way), all = [...g.said, ...g.passing], has = (id: string) => all.includes(SAY[id].text), why = JSON.stringify(way); n++;
    assert.equal(has('d3a-heat'), !heat, why); assert.equal(has('d3a-strom-on'), heat); assert.equal(has('d3a-lamp-0'), !lamp); assert.equal(has('d3a-lamp-1'), !lamp); assert.equal(has('d3a-lift-2'), !lift); assert.equal(has('d3a-linden-toni'), walked === 'toni'); assert.equal(has('d3a-linden-kofler'), walked === 'kofler');
    assert.equal(has('d3a-drop-niko'), nodes === 'medium' || nodes === 'poor'); assert.equal(all.includes(DIALOGS.hutThumb.lines[4]), nodes === 'poor'); assert.equal(all.some((t) => t.includes('steht ein Glas')), first === 'water'); assert.equal(all.some((t) => t.includes('Tragen tu ich')), first === 'node'); assert.equal(all.some((t) => t.startsWith('Ein PMR-Gerät')), pmrFirst);
    const { memory } = g.whole.now.result; assert.equal(memory.afternoon.rescue, presses ? 'pressed' : 'waited', why); assert.equal(memory.afternoon.hasty, 0); assert.equal(all.includes(NOTES.pressed), presses > 0);
    for (const id of ['d3a-wait-0', 'd3a-calm', 'd3a-wait-1', 'd3a-drop-2', 'd3a-drop-ask-0', 'd3a-drop-ask-1', 'd3a-drop-3', 'd3a-drop-4', 'd3a-end-0', 'd3a-end-1']) assert.equal(all.filter((t) => t === SAY[id].text).length, 1, `${id} ${why}`);
    const t = g.clocks.map(minutes); assert.ok(t.at(-1)! >= LATER[season] && t.at(-1)! < LATER[season] + 25, `${g.clocks.at(-1)}`);
  }
  assert.equal(n, 256);
});
test('too soon: the first time it is only put right, the second time the west starts again, after that never more', () => {
  for (const [hasty, noted] of [[0, 0], [1, 1], [2, 2], [3, 2], [6, 2]]) {
    let dark = 0, was = 1; const g = play({ hasty }, (e) => { if (e.whole.part !== 'afternoon' || e.whole.turning || story(e).state !== 'afternoon-needle') return; const share = +story(e).lights().quarters.west.on; if (share < was) dark++; was = share; }), said = g.passing, count = (id: string) => said.filter((t) => t === SAY[id].text).length;
    assert.equal(g.whole.now.result.memory.afternoon.hasty, noted, `${hasty}`); assert.equal(dark, hasty > 1 ? 1 : 0); assert.equal(count('d3a-fast-1'), hasty > 1 ? 1 : 0); assert.equal(count('d3a-fast-0'), hasty - (hasty > 1 ? 1 : 0));
  }
});
/** Stands at the needle, before the first "jetzt". */
function atNeedle(way: Player = {}) { const g = open(way); g.whole.start('afternoon', memory3Of(way.memory)); for (let n = 0; n < 400 && story(g).state !== 'afternoon-needle'; n++) { act(g, way); g.tick(0.5); } g.goTo('hut'); return g; }
test('the streets: any order, by button or action key, the heating last; without a colour each has a word', () => {
  for (const season of ['winter', 'spring', 'summer', 'autumn'] as const) {
    const g = atNeedle({ season }), s = story(g), picked = () => s.needle()!.steps.find((e) => e.picked)?.id; assert.equal(picked(), 'school'); g.bus.emit('player:interact', { id: STREET_ID }); assert.equal(picked(), 'pine'); g.bus.emit('player:interact', { id: `${STREET_ID}:tunnel` }); assert.equal(picked(), 'tunnel'); g.bus.emit('player:interact', { id: `${STREET_ID}:heat` }); assert.equal(picked(), 'tunnel', 'not before the fridges');
    assert.ok(s.key!.says.includes(STEPS.tunnel[season === 'summer' ? 'summer' : 'winter'])); g.talk(); g.tick(3); assert.deepEqual(s.needle()!.steps.filter((e) => e.done).map((e) => e.id), ['tunnel']); assert.equal(picked(), 'school');
    g.bus.emit('player:interact', { id: `${STREET_ID}:tunnel` }); assert.equal(picked(), 'school', 'it has had its turn');
  }
});
test('somebody who takes ten minutes has lost nothing, and nobody rushes him', () => {
  const g = atNeedle(), before = JSON.stringify(story(g).snapshot().own); g.tick(600); assert.equal(JSON.stringify(story(g).snapshot().own), before); assert.equal(story(g).state, 'afternoon-needle'); play({}, undefined, g, true); assert.equal(g.whole.now.result.memory.afternoon.hasty, 0);
});
test('another device, or far away: the key answers, nothing is counted, and she is heard by radio', () => {
  const g = atNeedle(), s = story(g); g.bus.emit('radio:mode', { mode: 'cb' }); g.tick(0.5); g.talk(); g.tick(3); assert.equal(s.needle()!.steps.filter((e) => e.done).length, 0); g.bus.emit('radio:mode', { mode: 'pmr' }); g.tick(0.5); g.away(); let who = ''; g.bus.on('aside:say', ({ lines }) => { if (lines[0].text === SAY['d3a-fast-0'].text) who = lines[0].speaker!; });
  g.talk(); g.tick(2); assert.equal(s.needle()!.steps.filter((e) => e.done).length, 1); g.talk(); g.tick(2); assert.match(who, /Funk/);
});
test('the rescue: the houses go down to one lamp, the hospital never flickers, better nodes are faster', () => {
  const took: Record<string, number> = {};
  for (const nodes of ['good', 'medium', 'poor'] as const) for (const presses of [0, 1, 2, 5]) {
    let t = 0, trembled = 0, low = 0; const g = play({ presses, memory: { before: { nodes } } }, (e) => { if (e.whole.part !== 'afternoon' || e.whole.turning) return; const s = story(e), l = s.lights(); assert.equal(l.quarters.spital.on, true); assert.equal(l.quarters.mitte.on, false); if (s.state !== 'afternoon-tremble') assert.equal(l.town > 0, ['afternoon-drop', 'afternoon-hold'].includes(s.state), s.state); if (s.state === 'afternoon-hold') { t += 0.5; low = Math.max(low, l.saving.now); assert.equal(l.saving.to, 1); } if (s.state === 'afternoon-tremble' && s.key) trembled += 0.5; });
    assert.ok(low > 0.9); assert.equal(g.whole.now.result.memory.afternoon.rescue, presses ? 'pressed' : 'waited'); took[nodes] = t; took[`${nodes}${presses}`] = trembled;
  }
  assert.ok(took.good < took.medium && took.medium < took.poor); assert.ok(took.good1 > took.good0 + 2 && took.good5 < took.good0 + 14, JSON.stringify(took));
});
test('a reload at every step, also while the needle moves: the same place, no words in the save, and on to the end', () => {
  for (const way of [{ hasty: 2, presses: 1, memory: { forenoon: { heat: false, lamp: false, lift: false }, before: { nodes: 'poor' } } }, { season: 'summer', presses: 3, memory: { before: { nodes: 'medium' } } }] satisfies Player[]) {
    const all: { save: ReturnType<Game3['save']>; needle: string; lights: string; pos: { x: number; z: number }; inside: boolean }[] = [];
    play(way, (g) => { if (g.whole.part !== 'afternoon' || g.whole.turning) return; const s = story(g); all.push({ save: g.save(), needle: JSON.stringify(s.needle()), lights: JSON.stringify(s.lights()), pos: { ...g.pos }, inside: g.world.inside }); });
    for (const [i, { save, needle, lights, pos, inside }] of all.entries()) {
      const g = open({ ...way, hasty: 0, presses: 0 }); Object.assign(g.pos, pos); g.world.inside = inside; assert.ok(g.whole.restore(save)); assert.deepEqual(g.save(), save); assert.equal(JSON.stringify(story(g).needle()), needle); assert.equal(JSON.stringify(story(g).lights()), lights);
      const { log: _, ...rest } = save.story as unknown as Record<string, unknown>; for (const text of Object.keys(spoken)) assert.ok(!JSON.stringify(rest).includes(text)); if (i % 5 === 0) play({ ...way, hasty: 0, presses: 0 }, undefined, g, true);
    }
  }
});
test('at most ten spoken lines before the player does something', () => {
  for (const nodes of ['good', 'poor'] as const) {
    let run = 0, most = 0; const way: Player = { memory: { forenoon: { heat: false, lamp: false, lift: false }, before: { nodes } } }, g = open(way), count = (texts: string[]) => { run += texts.filter((t) => t in spoken).length; most = Math.max(most, run); };
    g.bus.on('dialog', (d) => count(d.lines)); g.bus.on('aside:say', ({ lines }) => count(lines.map((l) => l.text))); g.bus.on('radio:call', () => { run = 0; }); g.bus.on('dialog:choice', () => { run = 0; }); play(way, undefined, g); assert.ok(most <= 10, `${most}`);
  }
});

// ---- on the real map ----
const { city, terrain, coverAt } = await import('./real-map.ts'), { createSpread } = await import('../src/world/day3-spread.ts'), { HUT, CRATE, BEFORE } = await import('../src/world/day3-hut.ts');
const { registerHooks } = await import('node:module'); registerHooks({ load: (url, context, next) => (url.includes('.css') ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(url, context)) });
const { MAP } = await import('../src/day3-afternoon-stage.ts');
test('Vera\'s map: every one of the 77 houses is reached in every case, with good nodes in one breath, otherwise in jumps with Niko at the end', () => {
  const town = { data: city, heightAt: terrain.heightAt, coverAt, buildingHeightAt: city.heightAt };
  for (const nodes of ['good', 'medium', 'poor'] as const) { const s = createSpread(town, nodes), jumps = new Set(s.houses.map((e) => e.at.toFixed(3))).size; assert.equal(s.houses.length, 77, nodes); assert.ok(s.houses.every((e) => e.at > 0 && e.at < 1)); assert.equal(s.runs.length > 0, nodes !== 'good'); assert.ok(nodes === 'good' ? jumps > 60 : jumps < 40, `${nodes}: ${jumps}`); }
});
test('hut, people and shop stand on free ground, and she sits before the hut, not in it', () => {
  for (const [name, q] of Object.entries({ ...MAP, crate: CRATE, before: BEFORE, hut: { x: HUT.x, z: HUT.z }, h1: { x: HUT.x + 1.05, z: HUT.z + 1.05 }, h2: { x: HUT.x + 1.05, z: HUT.z - 1.05 } })) assert.equal(city.heightAt(q.x, q.z), 0, name);
  assert.ok(Math.hypot(CRATE.x - BEFORE.x, CRATE.z - BEFORE.z) > 1.2); assert.ok(HUT.x - CRATE.x > HUT.half + 0.5);
});
