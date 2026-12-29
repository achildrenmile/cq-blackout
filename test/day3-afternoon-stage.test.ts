// Section 3 of day three in a world of cardboard, with the real power and the real map: the windows follow the story, the hospital stays lit, nobody vanishes before the player's eyes, and a reload shows the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import '../lang/node.ts';
import { createBus } from '../src/core/bus.ts';
import { climate, setClimate } from '../src/core/climate.ts';
import { BEGINS } from '../src/story/day3-dawn-content.ts';
import { memory3Of, type Loose3 } from '../src/story/day3-memory.ts';
import { createGrid } from '../src/world/day3-grid.ts';
import { city, terrain, coverAt } from './real-map.ts';
import type { Events, Point, RadioState, Season } from '../src/core/events.ts';
registerHooks({ load: (url, context, next) => (url.includes('.css') ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(url, context)) });
const { createAfternoon3Stage, MAP } = await import('../src/day3-afternoon-stage.ts'), { BEFORE, CRATE, HUT } = await import('../src/world/day3-hut.ts');

function world(season: Season) {
  setClimate(season); climate.start = BEGINS[season]; const nothing: unknown = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? [][Symbol.iterator] : nothing), apply: () => nothing, construct: () => nothing as object, set: () => true });
  const page = globalThis as { document?: unknown; Node?: unknown }; page.document ??= nothing; page.Node ??= class {};
  const bus = createBus(), power = createGrid(), here = new Map<string, Point>(), sounds: string[] = [], jumped: string[] = [], house = { x: -1353, z: -45 }; let dialog: Events['dialog'] | null = null, radio: RadioState = null!, ended = false, playing = false;
  const player = { pos: { x: 0, y: 0, z: 0 }, yaw: 0, place(x: number, z: number, yaw: number) { Object.assign(player.pos, { x, z }); player.yaw = yaw; } }, site = { get inside() { return Math.hypot(player.pos.x - house.x, player.pos.z - house.z) < 9 && player.pos.z < house.z ? 1 : 0; }, view: { rooms: true, outdoors: true }, world: (x: number, z: number) => ({ x: house.x + x, z: house.z + z }), local: (x: number, z: number) => ({ x: x - house.x, z: z - house.z }), front: { x: 0, z: 2 }, door: house, yaw: 0, lamp: nothing, placeNode() {}, growNode() {}, nodeState() {} };
  const near = (q?: Point) => !!q && Math.hypot(q.x - player.pos.x, q.z - player.pos.z) < 25 && site.inside === +(Math.hypot(q.x - house.x, q.z - house.z) < 9), set = (id: string, q: Point | null) => { if (playing && ((q && near(q)) || near(here.get(id)))) jumped.push(id); if (q) here.set(id, { x: q.x, z: q.z }); else here.delete(id); };
  const people = { group: { parent: null }, spawn(o: Point & { id: string }) { set(o.id, o); }, remove(id: string) { set(id, null); }, sit() {}, face() {}, setAway() {}, setHidden() {}, walkTo(id: string, x: number, z: number) { here.set(id, { x, z }); }, position: (id: string) => { const q = here.get(id); return q && { ...q, y: 0, facing: 0, walking: false }; } };
  const more = { collide: <P>(q: P) => q, put(id: string, s: { at?: [number, number]; on?: Point } | null) { set(id, s && (s.on ?? site.world(...s.at!))); } };
  const stage = createAfternoon3Stage({ power, more, bus, site, people, life: nothing, player, root: nothing, town: { data: city, heightAt: terrain.heightAt, coverAt, buildingHeightAt: city.heightAt }, net: { link: () => ({ quality: 1 }), route: () => ({ ok: true, weakest: 1 }), addNode() {}, removeNode() {} }, sky: { ask() {} }, stage: nothing, asides: { busy: false, now: null, update() {}, clear() {} }, audio: nothing, heightAt: terrain.heightAt, body() {}, blocked: () => false } as never);
  bus.on('dialog', (d) => { dialog = d; }); bus.on('dialog:close', () => { dialog = null; }); bus.on('radio:state', (r) => { radio = r; }); bus.on('sound:play', ({ name }) => { sounds.push(name); }); bus.on('day3:end', () => { ended = true; });
  const story = stage.story as unknown as { state: string; key: object | null; waitsAt: string | null; needle(): { reading: { mood: string } } | null }, spots: Record<string, Point> = { desk: site.world(2.2, -3.5), hut: BEFORE, shop: { x: MAP.shop.x + 1.6, z: MAP.shop.z + 1.6 }, boss: site.world(0.9, -2.6) };
  return {
    stage, story, power, here, sounds, jumped, more, player, get ended() { return ended; }, tick(s: number) { for (let t = 0; t < s && !ended; t += 0.1) { power.update(0.1); stage.story.update(0.1); if (!ended) stage.update(0.1); playing = true; } },
    /** One step of a patient player. He walks: 60 m between two looks. */ act() {
      if (dialog) { bus.emit('dialog:choice', { id: dialog.choices[0].id }); return; } const to = story.waitsAt && spots[story.waitsAt];
      if (to) { const dx = to.x - player.pos.x, dz = to.z - player.pos.z, d = Math.hypot(dx, dz), k = Math.min(1, 60 / (d || 1)); player.yaw = Math.atan2(-dx, -dz); player.pos.x += dx * k; player.pos.z += dz * k; return; }
      if (radio.busy || !story.key || story.state === 'afternoon-tremble' || (story.state === 'afternoon-needle' && story.needle()!.reading.mood !== 'still')) return; if (story.state === 'afternoon-drop' && radio.mode !== 'mesh') bus.emit('radio:mode', { mode: 'mesh' }); bus.emit('radio:call', {});
    },
  };
}
for (const [season, memory] of [['winter', { before: { nodes: 'poor' }, forenoon: { lamp: false, heat: false } }], ['summer', { before: { nodes: 'good' } }], ['spring', { before: { nodes: 'good' } }], ['autumn', { before: { nodes: 'poor' }, forenoon: { lamp: false } }]] as [Season, Loose3][]) test(`the whole section in ${season}: the west goes down to one lamp in a house and comes back, the hospital stays lit, nobody vanishes in sight`, () => {
  const w = world(season), saves: { state: string; save: string; here: string[]; west: number }[] = []; w.stage.start(memory3Of(memory), null); let low = 0, candles = false, seen = '';
  for (let n = 0; n < 2500 && !w.ended; n++) {
    w.act(); w.tick(0.5); assert.equal(w.power.now('spital'), 'on'); assert.ok(w.power.lit('spital') > 0.7); assert.equal(w.power.lit('mitte'), 0); const { state } = w.story; candles ||= w.power.now('west') === 'on' && w.power.snapshot().candles; if (state === 'afternoon-tremble') low = Math.max(low, w.power.look('west').saving);
    if (state !== seen) { seen = state; w.tick(12); saves.push({ state, save: JSON.stringify(w.stage.save()), here: [...w.here.keys()].sort(), west: w.power.lit('west') }); }
  }
  assert.ok(w.ended, seen); assert.equal(low, 1, 'one lamp in every house'); assert.equal(candles, memory.forenoon?.lamp === false, 'candles where nobody was told about the lamp'); assert.equal(w.power.snapshot().candles, false); assert.equal(w.power.look('west').saving, 0); assert.equal(w.power.lit('west'), 1); assert.equal(w.power.lit('linden'), 1); assert.equal(w.power.lit('sonnwend'), 1); assert.deepEqual(w.jumped, []); for (const s of ['clack', 'fridges', 'hum', 'switches', 'pings']) assert.ok(w.sounds.includes(s), s);
  for (const { state, save, west } of saves) { const again = world(season); assert.ok(again.stage.restore(JSON.parse(save) as never), state); again.tick(0.1); if (!['afternoon-hold', 'afternoon-tremble', 'afternoon-needle'].includes(state)) assert.ok(Math.abs(again.power.lit('west') - west) < 0.2, `${state}: ${again.power.lit('west')} instead of ${west}`); assert.ok(again.here.has('kofler') && again.here.has('stromberger')); for (let n = 0; n < 2500 && !again.ended; n++) { again.act(); again.tick(0.5); } assert.ok(again.ended, state); }
});
test('nobody walks through the hut, and it is gone with the section', () => {
  const w = world('winter'); w.stage.start(memory3Of(), null); const c = w.more.collide as unknown as (q: Point, r: number) => Point; for (const q of [{ x: HUT.x, z: HUT.z }, { x: HUT.x - 0.9, z: HUT.z }, { x: HUT.x + 0.3, z: HUT.z + 1 }]) { const o = c(q, 0.3); assert.ok(Math.abs(o.x - HUT.x) > 1.3 || Math.abs(o.z - HUT.z) > 1.3); } assert.deepEqual(c(CRATE, 0.3), CRATE); w.stage.leave(); assert.deepEqual((w.more.collide as unknown as typeof c)({ x: HUT.x, z: HUT.z }, 0.3), { x: HUT.x, z: HUT.z });
});
