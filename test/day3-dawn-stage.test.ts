// Day three, section 1, on a stage of cardboard: who stands where when he speaks, nobody comes or goes before the player's eyes, and the power of the town follows the story, also after a reload.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { createBus } from '../src/core/bus.ts';
import { bySeason, climate, setClimate } from '../src/core/climate.ts';
import { BEGINS, PLACES } from '../src/story/day3-dawn-content.ts';
import { TIME, type DawnSpot } from '../src/story/day3-dawn.ts';
import { memory3Of } from '../src/story/day3-memory.ts';
import { WORK_ID } from '../src/story/day3-section.ts';
import { createGrid } from '../src/world/day3-grid.ts';
import { QUARTERS } from '../src/world/day3-quarters.ts';
import { talkKey } from '../src/ui/talk-key.ts';
import type { Events, RadioState } from '../src/core/events.ts';
registerHooks({ load: (url, context, next) => (url.includes('.css') ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(url, context)) });
const THREE = await import('three'), { createFolk, embrace, handful } = await import('../src/day3-dawn-folk.ts'), { createReel } = await import('../src/day3-dawn-reel.ts');
const { createDawnStage } = await import('../src/day3-dawn-stage.ts');
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)), D = Math.hypot;
type Stand = { x: number; z: number };

function world() {
  setClimate('winter'); climate.start = bySeason(BEGINS); const nothing: unknown = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nothing), apply: () => nothing, set: () => true });
  const bus = createBus(), power = Object.assign(createGrid(), { relief() {}, ridge: 0, dawn: 0 }), here = new Map<string, Stand>(), sounds: string[] = [], jumps: string[] = [], fades: string[] = []; let veil: { t: number; change(): void } | null = null, dialog: Events['dialog'] | null = null, radio: RadioState = null!, pin: Stand | null = null, dark = true, ended = 0, quiet: string[] | null = null;
  const site = { inside: 1, view: { rooms: true, outdoors: false }, world: (x: number, z: number) => ({ x, z }), local: (x: number, z: number) => ({ x, z }), front: { x: 0, z: 9 }, door: { x: 0, z: 0 }, yaw: 0, lamp: null, group: new THREE.Group(), placeNode() {}, growNode() {}, nodeState() {} };
  const player = { pos: { x: 0, y: 0, z: 0 }, yaw: 0, nudge(dx: number, dz: number, d: number) { player.pos.x += dx * d; player.pos.z += dz * d; }, place(x: number, z: number, yaw: number) { Object.assign(player.pos, { x, z }); player.yaw = yaw; go(z < 0); } };
  function go(inside: boolean) { site.inside = +inside; site.view.rooms = inside; site.view.outdoors = !inside; }
  /** Everybody who comes or goes while the picture is bright and the player looks that way. */
  const change = (id: string, at: Stand | undefined, does: string) => { if (dark || !at || (at.z < 0) !== site.inside > 0.5) return; const dx = at.x - player.pos.x, dz = at.z - player.pos.z, d = D(dx, dz); if ((-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d > 0.3) jumps.push(`${id} ${does}`); };
  const spawn = (id: string, at: Stand) => { change(id, here.get(id), 'goes'); change(id, at, 'comes'); here.set(id, at); }, remove = (id: string) => { change(id, here.get(id), 'goes'); here.delete(id); };
  const people = { spawn: (s: Stand & { id: string }) => spawn(s.id, { x: s.x, z: s.z }), remove, position: (id: string) => { const q = here.get(id); return q ? { ...q, y: 0, facing: 0 } : undefined; }, setAway() {}, spare(ids: string[] | null) { quiet = ids; }, setHidden() {}, setAction() {}, setPose() {}, lookAt() {}, walkTo(id: string, x: number, z: number, there?: () => void) { here.set(id, { x, z }); there?.(); }, eyes: (id: string) => { const q = here.get(id); return q ? { ...q, y: 1.65 } : null; }, face() {} }, more = { put(id: string, stand: { at: [number, number] } | null) { if (stand) spawn(id, { x: stand.at[0], z: stand.at[1] }); else remove(id); } };
  const blocked = () => !!veil || !!dialog;
  const stage = createDawnStage({ power, more, bus, site, people, life: { knows() {}, stands() {} }, player, net: { link: () => ({ quality: 1 }), route: (_a: string, _b: string, mode: string) => ({ ok: mode === 'mesh', weakest: 1 }), addNode() {}, removeNode() {} }, sky: { ask() {} }, stage: nothing, asides: { busy: false, now: null, update() {} }, audio: nothing, heightAt: () => 0, body() {}, blocked, fade(text: string, change: () => void) { fades.push(text); veil = { t: 0.45, change }; } } as never);
  bus.on('dialog', (d) => { dialog = d; }); bus.on('dialog:close', () => { dialog = null; }); bus.on('radio:state', (r) => { radio = r; }); bus.on('objective', ({ target }) => { pin = target ?? null; }); bus.on('sound:play', ({ name }) => sounds.push(name)); bus.on('sound:stop', () => sounds.push('silence')); bus.on('day3:end', () => { ended++; });
  const w = {
    bus, stage, power, here, jumps, fades, sounds, player, site, get dialog() { return dialog; }, get radio() { return radio; }, get ended() { return ended; }, /** Who only stands there, so that a weak phone may spare its processor. */ get quiet() { return quiet; }, get state() { return stage.story.state as string; },
    start() { stage.start(memory3Of({ operator: 'ham' }), null); w.tick(0.1); dark = false; return w; }, restore(save: object) { dark = true; const ok = stage.restore(copy(save) as never); w.tick(0.1); dark = false; return ok; },
    tick(seconds: number) { for (let t = 0; t < seconds; t += 0.1) { if (veil && (veil.t -= 0.1) <= 0) { const v = veil; veil = null; const was = dark; dark = true; v.change(); dark = was; } stage.story.update(0.1); stage.update(0.1); power.update(0.1); } },
    /** Walks to the pin and looks at it. */ walk() { if (!pin) return; if (pin.x === site.door.x && pin.z === site.door.z) { go(true); Object.assign(player.pos, { x: 0, z: -1.5 }); player.yaw = 0; return; } const at = pin; if ((at.z < 0) !== site.inside > 0.5) go(at.z < 0); Object.assign(player.pos, { x: at.x + 1.6, z: at.z + (at.z < 0 ? 0.3 : 1.2) }); if (at.z < 0) player.pos.z = Math.min(-0.5, player.pos.z); player.yaw = Math.atan2(player.pos.x - at.x, player.pos.z - at.z); },
    step() { if (dialog) { const c = dialog.choices; bus.emit('dialog:choice', { id: (c.find((e) => e.id === (JSON.stringify(dialog).includes('Schürze') ? 'told' : 'other')) ?? c[0]).id }); } else if (!veil) { w.walk(); if (stage.story.key && !radio.busy) { bus.emit('radio:mode', { mode: radio.modes[turn++ % radio.modes.length] }); if (talkKey(radio)) bus.emit('radio:call', {}); } } w.tick(0.4); },
    /** Plays on until this scene. */ to(state: string) { for (let i = 0; i < 1500 && w.state !== state; i++) w.step(); assert.equal(w.state, state, `stuck: ${JSON.stringify([dialog, stage.story.key, radio?.text, pin, w.fades])}`); return w; },
  }; let turn = 0;
  return w;
}
const PERSON: Record<string, [DawnSpot, string]> = { Gerti: ['yard', 'gerti'], Toni: ['toni', 'toni'], 'Brandstätter, Feuerwehr': ['boss', 'brandstaetter'] };
test('whoever speaks in person stands there, and nobody comes or goes before the player\'s eyes', () => {
  const w = world().start(), met = new Set<string>(); w.bus.on('dialog', (d) => { const p = PERSON[d.speaker]; if (!p) return; met.add(d.speaker); const at = w.here.get(p[1]); assert.ok(at, `${d.speaker} is not there`); assert.ok(D(at.x - w.player.pos.x, at.z - w.player.pos.z) < 4.6, d.speaker); });
  for (let i = 0; i < 900 && !w.ended; i++) w.step(); assert.equal(w.ended, 1, w.state); assert.equal(met.size, 3); assert.deepEqual(w.jumps, []); w.stage.leave(); assert.deepEqual([...w.here.keys()], []); assert.equal(w.site.group.children.length, 0);
  assert.ok(w.fades.length <= 5, w.fades.join());
});
test('a weak phone is spared by those who only stand there, never by somebody who speaks, and not after the section', () => {
  const w = world().start(); w.to('dawn-glow'); w.tick(0.2); assert.ok(w.quiet?.some((id) => id.startsWith('d3w:'))); for (const state of ['dawn-glow', 'dawn-later', 'dawn-plugs']) { w.to(state); w.tick(0.2); assert.ok(w.quiet?.length); for (const id of ['gerti', 'jakob', 'jakob-out', 'toni', 'brandstaetter', 'paul', 'mitzi']) assert.ok(!w.quiet.includes(id), id); }
  w.stage.leave(); assert.equal(w.quiet, null);
});
test('everybody has a place on his side of the wall', () => { const w = world(); for (const [id, p] of Object.entries(PLACES)) { w.start(); const at = (w.stage.story as unknown as { places: object }).places; assert.ok(id in at); assert.equal(typeof p.indoors, 'boolean'); } });
test('the light runs through the whole town, goes brown and is gone at once; a reload finds it where it was', () => {
  const w = world().start(), all = (want: string) => QUARTERS.every((q) => w.power.now(q) === want); w.to('dawn-later'); assert.ok(all('off')); w.to('dawn-light');
  w.tick(0.2); assert.equal(w.power.now('mitte'), 'on'); assert.ok(w.power.lit('west') < 0.1); assert.ok(!w.sounds.includes('town-cheers'), 'two seconds nobody says a word'); w.tick(11); assert.ok(all('on')); assert.ok(QUARTERS.every((q) => w.power.lit(q) === 1)); assert.ok(w.sounds.includes('town-cheers'));
  const lit = copy(w.stage.save()) as object, h = world(); assert.ok(h.restore(lit)); assert.ok(QUARTERS.every((q) => h.power.lit(q) === 1)); assert.ok(h.sounds.includes('town-cheers'));
  w.to('dawn-plugs'); w.tick(0.2); assert.ok(all('on')); w.tick(2); const brown = w.power.look('mitte').level; assert.ok(brown < 0.9); const save = copy(w.stage.save()) as { timers: { t: number; action: string }[] }; assert.ok(save.timers.some((t) => t.action === 'bang' && t.t <= TIME.sag)); const r = world(); assert.ok(r.restore(save)); assert.ok(QUARTERS.every((q) => r.power.now(q) === 'on' && r.power.lit(q) > 0.5));
  for (const x of [w, r]) { for (let i = 0; i < 300 && x.state !== 'dawn-dark'; i++) { assert.ok(x.power.lit('mitte') > 0.05, 'not dark before the bang'); x.tick(0.1); } assert.ok(QUARTERS.every((q) => x.power.lit(q) === 0)); assert.ok(x.sounds.lastIndexOf('silence') > x.sounds.lastIndexOf('town-cheers')); assert.equal(x.sounds.filter((s) => s === 'grid-bang').length, 1); x.tick(8); assert.equal(x.ended, 1); }
});
test('the player pulls the plugs with the action key at the reel, and only there', () => {
  const w = world().start(); w.to('dawn-plugs'); w.tick(0.1); const focus = () => w.stage.focus(null, () => 1); Object.assign(w.player.pos, { x: 7, z: 8 }); assert.equal(focus(), null, 'from the yard'); Object.assign(w.player.pos, { x: 5.9, z: 21.5 }); assert.deepEqual(focus()?.[0], WORK_ID); w.bus.emit('player:interact', { id: WORK_ID }); w.tick(0.6); assert.equal(w.stage.result.memory.dawn.plugs, 0);
});

// ---- what stands there, with three.js but without a picture ----
test('after the hour has passed the player stands in reach of the reel, has it and the lamp at the gate in view, and Gerti beside them', () => {
  const w = world().start(); w.to('dawn-later'); const { pos, yaw } = w.player, off = (x: number, z: number) => { const a = Math.atan2(pos.x - x, pos.z - z) - yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
  const wall = [6.72, 23.33] as const, lamp = [2.26, 33.6] as const, g = w.here.get('gerti')!; assert.ok(D(wall[0] - pos.x, wall[1] - pos.z) < 4); assert.ok(off(...wall) < 0.55 && off(...lamp) < 0.55, `${off(...wall)} ${off(...lamp)}`); assert.ok(off(g.x, g.z) < 0.4 && D(g.x - pos.x, g.z - pos.z) < 4.5);
  for (let i = 0; i < 400 && w.state !== 'dawn-plugs'; i++) w.tick(0.1); w.tick(0.2); assert.equal(w.stage.focus(null, () => 1)?.[0], WORK_ID, 'without a step'); w.bus.emit('player:interact', { id: WORK_ID }); w.tick(1.5); assert.equal(w.stage.result.memory.dawn.plugs, 1);
});
test('all blankets are one draw call, they leave the head free, and two who hug touch and stay two', () => {
  const root = new THREE.Group(), f = createFolk(root), a = { x: 0, z: 0, look: 2 }, b = { x: 1, z: 0.4, look: -3 }, p = embrace(a, b), q = embrace(b, a), d = D(p.x - q.x, p.z - q.z); assert.ok(d > 0.4 && d < 0.6, `they touch, and are still two: ${d}`); for (const [s, o] of [[p, q], [q, p]]) assert.ok((Math.sin(s.look) * (o.x - s.x) + Math.cos(s.look) * (o.z - s.z)) / d > 0.95, 'he looks at her, a little past her head');
  const size = (g: { computeBoundingBox(): void; boundingBox: unknown }) => { g.computeBoundingBox(); return g.boundingBox as InstanceType<typeof THREE.Box3>; }; assert.ok(f.capes.geometry.attributes.position.count / 3 < 300); assert.ok(size(f.capes.geometry).max.y < 1.55, 'below the chin of somebody whose eyes are at 1.72'); let meshes = 0; root.traverse((o) => { if ((o as { isMesh?: boolean }).isMesh) { meshes++; const g = (o as InstanceType<typeof THREE.Mesh>).geometry; assert.ok([...g.attributes.position.array].every(Number.isFinite) && [...g.attributes.normal.array].every(Number.isFinite)); } }); assert.equal(meshes, 2); const c = size(f.apron.geometry); assert.ok(c.max.z > 0.2 && c.min.z > 0, 'the apron is in front');
  f.cover([{ x: 1, y: 0, z: 2, facing: 1, eyes: 1.6 }]); assert.equal(f.capes.count, 1); f.tie(null, null); assert.equal(f.apron.visible, false); f.remove(); assert.equal(root.children.length, 0); for (const k of ['blanket', 'notice', 'paul'] as const) assert.ok(handful(k).geometry.attributes.position.count > 0);
});
test('under the blankets are people, first in the yard, then in the street; they hug when the light is there, and nobody sees them come', () => {
  const w = world().start(), them = () => [...w.here].filter(([id]) => id.startsWith('d3w:')).map(([, at]) => at); w.tick(0.2); assert.equal(them().length, 4, 'a small yard has four'); assert.ok(them().every((at) => at.z < 14)); w.to('dawn-later'); assert.ok(them().every((at) => at.z > 24)); const apart = () => D(them()[0].x - them()[1].x, them()[0].z - them()[1].z); const before = apart(); assert.ok(before > 0.9); w.to('dawn-light'); w.tick(8); assert.ok(apart() < 0.6 && apart() > 0.4); assert.deepEqual(w.jumps, []);
  const r = world(); w.to('dawn-plugs'); assert.ok(r.restore(copy(w.stage.save()) as object)); r.tick(0.2); const at = [...r.here].filter(([id]) => id.startsWith('d3w:')).map(([, q]) => q); assert.ok(D(at[0].x - at[1].x, at[0].z - at[1].z) < 0.6, 'after a reload they still have each other in their arms'); w.stage.leave(); assert.equal(them().length, 0);
});
test('the reel is lit by its own lamp and dark without it', () => {
  const root = new THREE.Group(), r = createReel(root, { x: 1, y: 0, z: 2 }, 0.5), light = () => { let sum = 0; root.traverse((o) => { const m = (o as { material?: { color?: { r: number; g: number; b: number } } }).material; if (m?.color) sum += m.color.r + m.color.g + m.color.b; }); return sum; }; r.show(0, 0); const dark = light(); r.show(1, 0.75); const brown = light(); r.show(2, 0.88); assert.ok(dark < brown / 5 && light() > brown, 'a shade lighter with every plug'); r.remove(); assert.equal(root.children.length, 0);
});
