// The four stages of day three on a world of cardboard: weather, light and power in the dark, reload, and nothing left over from the section before. How the stories are joined: day3-whole.test.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { createBus } from '../src/core/bus.ts';
import { climate, setClimate } from '../src/core/climate.ts';
import { memory3Of, overnight, PARTS3, type Part3 } from '../src/story/day3-memory.ts';
import { createGrid } from '../src/world/day3-grid.ts';
import type { Season } from '../src/core/events.ts';
import type { SavedDay3, Today3 } from '../src/day3-day.ts';
registerHooks({ load: (url, context, next) => (url.includes('.css') ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(url, context)) }); // the stages bring their styles along
const { createToday3, morning3 } = await import('../src/day3-day.ts');

function world(season: Season, at?: Record<string, { x: number; z: number; walking?: boolean }>) {
  setClimate(season); climate.start = morning3(); const nothing: unknown = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? [][Symbol.iterator] : nothing), apply: () => nothing, construct: () => nothing as object, set: () => true });
  const page = globalThis as { document?: unknown; Node?: unknown; ResizeObserver?: unknown }; page.document ??= nothing; page.Node ??= class {}; page.ResizeObserver ??= nothing;
  const bus = createBus(), power = Object.assign(createGrid(), { relief() {}, ridge: 0, dawn: 0, sight: 1 }), did: string[] = [], lights: [string, number | undefined][] = []; let quiet = false, dark: (() => void) | null = null, kept: SavedDay3 | null = null;
  const circles = new Map<string, unknown>(), site = { ...(at ? { interior: { covers: (_: number, z: number) => z <= 0, person: (id: string, q: unknown) => (q ? circles.set(id, q) : circles.delete(id)) } } : {}), inside: 0, view: { rooms: false, outdoors: true }, world: (x: number, z: number) => ({ x, z }), local: (x: number, z: number) => ({ x, z }), front: { x: 0, z: 2 }, door: { x: 0, z: 1 }, yaw: 0, lamp: nothing, node: { visible: true }, placeNode() {}, growNode() {}, nodeState() {} };
  const player = { pos: { x: 0, y: 0, z: 0 }, yaw: 0, place(x: number, z: number, yaw: number) { did.push('place'); Object.assign(player.pos, { x, z }); player.yaw = yaw; } };
  const today: Today3 = createToday3({ power, root: nothing, more: { clean() { did.push('clean'); } }, bus, site, people: at ? new Proxy({}, { get: (_, k) => (k === 'position' ? (id: string) => at[id] : nothing) }) : nothing, life: nothing, player, net: { link: () => ({ quality: 1 }), route: () => ({ ok: true, weakest: 1 }), addNode() {}, removeNode() {} }, sky: { ask(name: string, seconds?: number) { if (lights.at(-1)?.[0] !== name || seconds === 0) { lights.push([name, seconds]); did.push(`light ${seconds}`); } } }, stage: nothing, asides: { busy: false, now: null, update() {}, clear() { did.push('hush'); } }, audio: nothing, heightAt: () => 0, body() {}, blocked: () => false,
    fade(_: string, change: () => void) { dark = change; }, keep() { kept = JSON.parse(JSON.stringify(today.save())); }, settleDay() { did.push('weather'); }, calm(on: boolean) { quiet = on; }, burst() {}, nextSeason: () => 'spring' } as never);
  bus.on('sound:stop', () => did.push('silence'));
  return { circles, bus, today, power, player, did, lights, get quiet() { return quiet; }, get dark() { return !!dark; }, get kept() { return kept!; }, /** The section ends, the picture goes dark and comes back. */ end() { bus.emit('day3:end', { part: today.part }); for (let i = 0; i < 4; i++) today.update(0.1); }, change() { const c = dark; dark = null; c!(); today.update(0.1); } };
}
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
for (const season of ['winter', 'spring', 'summer', 'autumn'] as const) test(`one section after the other in ${season}: silence, then in the dark weather, light and place, and a reload shows the same`, () => {
  const w = world(season); w.today.start('dawn', memory3Of(), overnight(null)); w.today.update(0.1);
  for (const [i, part] of PARTS3.entries()) {
    if (i) {
      w.did.length = 0; w.end(); assert.deepEqual(w.did, ['silence'], 'nothing changes before it is dark'); assert.equal(w.kept.part, part); assert.equal(w.kept.story, null);
      const closed = world(season); assert.ok(closed.today.restore(copy(w.kept))); assert.equal(closed.lights.at(-1)?.[1], 0, 'closed while it was dark'); closed.today.update(0.1); assert.ok(closed.dark); closed.change(); assert.equal(closed.today.part, part);
      w.change(); assert.deepEqual(w.did.slice(1, 6), ['hush', 'clean', 'weather', 'place', 'light 0'], part);
    }
    assert.equal(w.today.part, part); const again = world(season); assert.ok(again.today.restore(copy(w.today.save()))); assert.deepEqual(again.lights.at(-1), w.lights.at(-1)); assert.deepEqual(again.power.snapshot(), w.power.snapshot()); assert.deepEqual(copy(again.today.save()), copy(w.today.save()));
  }
});
test('the menu and the game agree on a save, and a section nobody knows is refused', () => { const w = world('winter'); for (const bad of [null, undefined, { ...copy(empty()), part: 'x' as Part3 }]) assert.equal(w.today.restore(bad), false); });
function empty(): SavedDay3 { const w = world('winter'); w.today.start('dawn', memory3Of(), null); return w.today.save(); }
test('on the hill it is quiet and one sees the town, also after a reload; the early morning shows more of it than an ordinary day', () => {
  const w = world('autumn'); w.today.start('evening', memory3Of(), null); w.today.update(0.1); assert.equal(w.quiet, false); const save = copy(w.today.save()); (save.story as { state: string }).state = 'evening-way';
  const again = world('autumn'); assert.ok(again.today.restore(save)); again.today.update(0.1); assert.equal(again.quiet, true);
  const early = world('autumn'); early.today.start('dawn', memory3Of(), null); assert.equal(early.power.sight, 0.5); early.end(); early.change(); assert.equal(early.today.part, 'forenoon'); assert.equal(early.power.sight, 1);
});
test('nobody walks into the face of a guest who stands in the hall; who walks, stands in the door or outside is not in the way', () => {
  const at: Record<string, { x: number; z: number; walking?: boolean }> = { toni: { x: 0.1, z: -1.9 }, kofler: { x: 1.2, z: -2, walking: true }, paul: { x: 0.4, z: -0.9 }, gerti: { x: 2, z: 8 } }, w = world('winter', at);
  w.today.start('dawn', memory3Of(), null); w.today.update(0.1); assert.deepEqual([...w.circles.keys()], ['toni']); at.kofler.walking = false; delete at.toni; w.today.update(0.1); assert.deepEqual([...w.circles.keys()], ['kofler']);
});
