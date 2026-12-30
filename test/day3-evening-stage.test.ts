// The evening of day three in a world of cardboard with people who walk: nobody is waited for in vain, nobody appears in view, light and power follow the hands, and Jakob sits beside the player when he has the last word.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import '../lang/node.ts';
import * as THREE from 'three';
import { tuck } from '../src/people/day3-seated.ts';
import { createBus } from '../src/core/bus.ts';
import { climate, setClimate } from '../src/core/climate.ts';
import { createAsides } from '../src/story/asides.ts';
import { BEGINS, SAY } from '../src/story/day3-evening-content.ts';
import { memory3Of } from '../src/story/day3-memory.ts';
import { WORK_ID } from '../src/story/day3-section.ts';
import { createGrid } from '../src/world/day3-grid.ts';
import { PLACES } from '../src/world/places.ts';
import type { Events, Point, RadioState, Season } from '../src/core/events.ts';
import type { EveningOwn } from '../src/story/day3-evening.ts';
registerHooks({ load: (url, context, next) => (url.includes('.css') ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(url, context)) });
const { createEvening3Stage } = await import('../src/day3-evening-stage.ts');

type Man = { x: number; z: number; facing: number; to: Point | null; then?: () => void; sit: number; hidden: boolean };
function world(season: Season, { shortcut = false, stares = false } = {}) {
  setClimate(season); climate.start = BEGINS[season]; const nothing: unknown = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? [][Symbol.iterator] : nothing), apply: () => nothing, construct: () => nothing as object, set: () => true });
  const page = globalThis as { document?: unknown; Node?: unknown; requestAnimationFrame?: unknown; addEventListener?: unknown }; page.document ??= nothing; page.Node ??= class {}; page.requestAnimationFrame ??= () => 0; page.addEventListener ??= () => {};
  const bus = createBus(), power = createGrid(), men = new Map<string, Man>(), O = PLACES.leuchtturm, notes: string[] = [], popped: string[] = [], sounds: string[] = []; let dialog: Events['dialog'] | null = null, radio: RadioState = null!, goal: Events['objective'] = { text: '' }, muted = false;
  const site = { get inside() { return player.pos.z - O.z < 0 && Math.hypot(player.pos.x - O.x, player.pos.z - O.z) < 30 ? 1 : 0; }, get view() { return { rooms: site.inside > 0, outdoors: site.inside < 0.5 || true }; }, world: (x: number, z: number) => ({ x: O.x + x, z: O.z + z }), local: (x: number, z: number) => ({ x: x - O.x, z: z - O.z }), front: { x: O.x, z: O.z + 9 }, door: { x: O.x, z: O.z + 2.6 }, yaw: 0, lamp: nothing, node: { visible: true }, placeNode() {}, growNode() {}, nodeState() {} };
  const player = { pos: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, hands: 0, place(x: number, z: number, yaw: number) { Object.assign(player.pos, { x, z }); player.yaw = yaw; }, turn(y: number, p: number) { player.yaw = y; player.pitch = p; } };
  const inPicture = (q: Point) => { const dx = q.x - player.pos.x, dz = q.z - player.pos.z, d = Math.hypot(dx, dz), wall = (q.z - O.z < 0) !== (player.pos.z - O.z < 0) && Math.hypot(q.x - O.x, q.z - O.z) < 40; return !wall && d < 60 && (d < 1 || (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d > 0.6); };
  const people = {
    spawn({ id, x, z, facing = 0 }: { id: string; x: number; z: number; facing?: number }) { const was = men.get(id); if (inPicture({ x, z }) && !(was && Math.hypot(was.x - x, was.z - z) < 0.5) && !(id === 'jakob-out' && Math.hypot(x - O.x - 2.2, z - O.z + 4.28) < 0.1) && !(Math.hypot(x - O.x, z - O.z + 0.4) < 0.1)) popped.push(`${id} at ${stage.story.state}`); men.set(id, { x, z, facing, to: null, sit: 0, hidden: false }); },
    remove(id: string) { const m = men.get(id); if (m && inPicture(m) && !(id === 'jakob-out' && Math.hypot(m.x - O.x - 2.2, m.z - O.z + 4.28) < 0.5)) popped.push(`${id} gone at ${stage.story.state}`); men.delete(id); }, walkTo(id: string, x: number, z: number, then?: () => void) { const m = men.get(id); if (m) { m.to = { x, z }; m.then = then; } },
    position(id: string) { const m = men.get(id); return m && { x: m.x, y: 0, z: m.z, facing: m.facing, walking: !!m.to }; }, sit(id: string, h: number) { const m = men.get(id); if (m) m.sit = h; }, setAway() {}, setHidden(id: string, on: boolean) { const m = men.get(id); if (m) m.hidden = on; }, face() {}, setPose() {}, setAction() {},
  };
  const asides = createAsides({ bus, say: () => Promise.reject(new Error('silent')), blocked: () => !!dialog });
  bus.on('dialog', (d) => { dialog = d; }); bus.on('dialog:close', () => { dialog = null; }); bus.on('radio:state', (r) => { radio = r; }); bus.on('objective', (o) => { goal = o; }); bus.on('sound:play', ({ name }) => { sounds.push(name); }); bus.on('aside', ({ text }) => { if (text) notes.push(text); });
  const stage = createEvening3Stage({ bus, site, people, player, power, asides, life: { knows() {}, stands() {} }, net: { link: () => ({ quality: 1 }), route: () => ({ ok: true, weakest: 1 }), addNode() {}, removeNode() {} }, sky: { ask() {}, dim: { fog: 1 } }, stage: nothing, audio: { setNoise() {}, squelch() {}, mute(on: boolean) { muted = on; } }, heightAt: () => 0, body() {}, blocked: () => !!dialog, fade(_: string, change: () => void) { change(); }, root: nothing, last: () => ({ first: 'insulin', lift: false, cases: ['insulin', 'blankets', 'lift'], vary: {} }) } as never);
  function people1(dt: number) { for (const m of men.values()) if (m.to) { const dx = m.to.x - m.x, dz = m.to.z - m.z, d = Math.hypot(dx, dz), s = Math.min(d, 1.3 * dt); if (d > 0.1) { m.x += (dx / d) * s; m.z += (dz / d) * s; } else { m.to = null; const f = m.then; m.then = undefined; f?.(); } } }
  let press = 0; const log: string[] = []; let ended = 0; bus.on('day3:end', () => { ended++; });
  /** The player goes where the pin is, at his pace, and looks there. */
  async function run(seconds: number, stop: () => boolean = () => false) {
    for (let t = 0; t < seconds; t += 0.05) {
      await null; const { state } = stage.story; if (log.at(-1) !== state) log.push(state); if (ended || stop()) return;
      if (dialog?.choices.length) { if ((press += 0.05) > 0.6) { press = 0; bus.emit('dialog:choice', { id: dialog.choices[0].id }); } }
      else {
        const to = goal.target?.label === 'Tür zum Leuchtturm' ? { x: O.x, z: O.z - 1.5 } : goal.target, d = to ? Math.hypot(to.x - player.pos.x, to.z - player.pos.z) : 0;
        if (to && d > 1.2) { if (shortcut && d > 190) Object.assign(player.pos, { x: to.x + 8, z: to.z + 8 }); else { const side = Math.sign(player.pos.z - O.z) || 1, wall = side !== Math.sign(to.z - O.z) && Math.hypot(player.pos.x - O.x, player.pos.z - O.z) < 40, door = !wall ? to : Math.abs(player.pos.x - O.x) > 0.4 ? { x: O.x, z: O.z + side * 1.2 } : { x: O.x, z: O.z - side * 1.2 }, k = Math.hypot(door.x - player.pos.x, door.z - player.pos.z) || 1, s = Math.min(k, 3.8 * 0.05); player.pos.x += ((door.x - player.pos.x) / k) * s; player.pos.z += ((door.z - player.pos.z) / k) * s; if (!stares) player.yaw = Math.atan2(player.pos.x - door.x, player.pos.z - door.z); } }
        if (stares && state !== 'evening-vest') { const g = men.get('jakob-out') ?? { x: O.x + 2.2, z: O.z - 4.28 }; player.yaw = Math.atan2(player.pos.x - g.x, player.pos.z - g.z); }
        if (radio?.needed && !radio.busy && (press += 0.05) > 1.5 && !asides.busy) { press = 0; bus.emit('radio:call', {}); }
        const j = stage.story.job; if (j && stage.focus(null, () => 1)?.[0] === WORK_ID && Math.hypot((to?.x ?? 0) - player.pos.x, (to?.z ?? 0) - player.pos.z) < 2) bus.emit('player:interact', { id: WORK_ID });
      }
      people1(0.05); stage.story.update(0.05); stage.update(0.05);
    }
    throw new Error(`stuck at ${stage.story.state}: ${goal.text} | ${notes.slice(-2).join(' | ')} | ${JSON.stringify([...men].map(([id, m]) => [id, +(m.x - O.x).toFixed(1), +(m.z - O.z).toFixed(1), !!m.to]))} ${JSON.stringify((stage.story.snapshot() as { own: EveningOwn }).own)}`);
  }
  return { bus, stage, power, player, men, run, notes, popped, sounds, log, O, get ended() { return ended; }, get muted() { return muted; } };
}
for (const [season, shortcut, stares] of [['winter', false, false], ['summer', true, false], ['spring', true, false], ['autumn', true, false], ['winter', true, true]] as const) test(`from the first key to the last page, ${season}${shortcut ? ', with the shortcut' : ', on foot'}${stares ? ', never taking his eyes off Jakob' : ''}`, async () => {
  const w = world(season, { shortcut, stares }); w.stage.start(memory3Of({ played: { one: true, two: true } }), null);
  await w.run(200, () => w.stage.story.state === 'evening-zero'); await w.run(1, () => w.power.now('mitte') === 'on'); assert.equal(w.power.house, 'generator'); assert.ok(w.power.engine); assert.equal(w.power.now('mitte'), 'on'); await w.run(200, () => w.stage.story.state === 'evening-dark'); await w.run(1, () => w.power.house === 'none'); assert.equal(w.power.house, 'none');
  await w.run(200, () => w.stage.story.state === 'evening-light'); await w.run(5, () => w.power.house === 'mains'); assert.equal(w.power.house, 'mains'); assert.equal(w.power.engine, false, 'the generator stands still for good'); const gerti = w.men.get('gerti')!; assert.ok(Math.hypot(gerti.x - w.O.x, gerti.z - w.O.z - 2.7) < 0.3, 'she stands in the doorway');
  await w.run(900, () => w.stage.story.state === 'evening-call'); assert.ok(w.sounds.includes('town-hum' as never)); await w.run(200, () => w.stage.story.state === 'evening-vest'); const jakob = w.men.get('jakob-out')!; assert.ok(jakob.sit > 0, 'he sits'); assert.ok(Math.hypot(jakob.x - w.player.pos.x, jakob.z - w.player.pos.z) < 7.5);
  await w.run(60, () => w.notes.at(-1) === SAY['d3e-vest-end'].text); await w.run(9, () => w.stage.story.state === 'evening-page'); assert.ok((-Math.sin(w.player.yaw) * (jakob.x - w.player.pos.x) - Math.cos(w.player.yaw) * (jakob.z - w.player.pos.z)) / Math.hypot(jakob.x - w.player.pos.x, jakob.z - w.player.pos.z) > 0.9, 'Jakob is in the picture');
  assert.equal(w.notes.at(-1), SAY['d3e-vest-end'].text); await w.run(10); assert.equal(w.ended, 1); assert.deepEqual(w.popped, [], 'nobody appears or vanishes in view');
});
test('a reload in every scene puts everybody where he belongs, and the evening goes on to its end', async () => {
  const w = world('winter', { shortcut: true }); w.stage.start(memory3Of(), null); const saves: object[] = [];
  let was = ''; await w.run(900, () => { const s = w.stage.story.state; if (s !== was) { was = s; saves.push({ save: JSON.parse(JSON.stringify(w.stage.save())), pos: { ...w.player.pos }, state: s }); } return s === 'evening-page'; }); assert.equal(saves.length, 12);
  for (const { save, pos, state } of saves as { save: never; pos: { x: number; z: number }; state: string }[]) { const h = world('winter', { shortcut: true }); assert.ok(h.stage.restore(save), state); Object.assign(h.player.pos, pos); assert.equal(h.power.house, state === 'evening-ready' || state === 'evening-zero' ? 'generator' : state === 'evening-dark' ? 'none' : 'mains'); await h.run(900); assert.equal(h.ended, 1, state); }
});
test('whoever sits on the boulder gets a figure of his own, its trousers further in under the vest; the shared one stays as it is', () => {
  const shared = new THREE.BufferGeometry(); shared.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.92, -0.15, 0, 0.865, -0.16, 0, 1.053, -0.154, 0.1, 0.95, 0.1], 3)); const root = new THREE.Group(), mesh = new THREE.SkinnedMesh(shared, new THREE.MeshBasicMaterial()); root.add(mesh);
  tuck(null); tuck(root); const own = mesh.geometry as THREE.BufferGeometry, z = (g: THREE.BufferGeometry) => [0, 1, 2, 3].map((i) => +g.attributes.position.getZ(i).toFixed(3)); assert.notEqual(own, shared);
  assert.deepEqual(z(own), [-0.095, -0.16, -0.154, 0.1]); assert.deepEqual(z(shared), [-0.15, -0.16, -0.154, 0.1]); tuck(root); assert.equal(mesh.geometry, own); mesh.geometry = shared; tuck(root); assert.equal(mesh.geometry, own);
});
test('a reload after the last answer: the page comes back answered, and nothing is asked again', async () => {
  const w = world('winter', { shortcut: true }); w.stage.start(memory3Of(), null); await w.run(900); assert.equal(w.ended, 1); assert.ok(w.stage.story.over); const save = JSON.parse(JSON.stringify(w.stage.save()));
  const h = world('winter', { shortcut: true }), pages: boolean[] = []; let windows = 0; h.bus.on('day3:page', ({ asks }) => { pages.push(asks); }); h.bus.on('dialog', () => { windows++; });
  assert.ok(h.stage.restore(save as never)); await h.run(3).catch(() => {}); assert.deepEqual(pages, [false, true]); assert.equal(windows, 0); assert.equal(h.ended, 0);
});
