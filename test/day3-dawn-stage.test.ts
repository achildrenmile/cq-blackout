// Day three, section 1, on a stage of cardboard: who stands where when he speaks, nobody comes or goes before the player's eyes, and the power of the town follows the story, also after a reload.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { createBus } from '../src/core/bus.ts';
import { climate, setClimate } from '../src/core/climate.ts';
import { BEGINS, PLACES } from '../src/story/day3-dawn-content.ts';
import { TIME, type DawnSpot } from '../src/story/day3-dawn.ts';
import { memory3Of } from '../src/story/day3-memory.ts';
import { season, WORK_ID } from '../src/story/day3-section.ts';
import { createGrid } from '../src/world/day3-grid.ts';
import { QUARTERS } from '../src/world/day3-quarters.ts';
import { talkKey } from '../src/ui/talk-key.ts';
import type { Events, RadioState } from '../src/core/events.ts';
registerHooks({ load: (url, context, next) => (url.includes('.css') ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(url, context)) });
const { createDawnStage } = await import('../src/day3-dawn-stage.ts');
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)), D = Math.hypot;
type Stand = { x: number; z: number };

function world() {
  setClimate('winter'); climate.start = BEGINS[season()]; const nothing: unknown = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nothing), apply: () => nothing, set: () => true });
  const bus = createBus(), power = Object.assign(createGrid(), { relief() {}, ridge: 0, dawn: 0 }), here = new Map<string, Stand>(), sounds: string[] = [], jumps: string[] = [], fades: string[] = []; let veil: { t: number; change(): void } | null = null, dialog: Events['dialog'] | null = null, radio: RadioState = null!, pin: Stand | null = null, dark = true, ended = 0;
  const site = { inside: 1, view: { rooms: true, outdoors: false }, world: (x: number, z: number) => ({ x, z }), local: (x: number, z: number) => ({ x, z }), front: { x: 0, z: 9 }, door: { x: 0, z: 0 }, yaw: 0, lamp: null, placeNode() {}, growNode() {}, nodeState() {} };
  const player = { pos: { x: 0, y: 0, z: 0 }, yaw: 0, place(x: number, z: number, yaw: number) { Object.assign(player.pos, { x, z }); player.yaw = yaw; go(z < 0); } };
  function go(inside: boolean) { site.inside = +inside; site.view.rooms = inside; site.view.outdoors = !inside; }
  /** Everybody who comes or goes while the picture is bright and the player looks that way. */
  const change = (id: string, at: Stand | undefined, does: string) => { if (dark || !at || (at.z < 0) !== site.inside > 0.5) return; const dx = at.x - player.pos.x, dz = at.z - player.pos.z, d = D(dx, dz); if ((-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d > 0.3) jumps.push(`${id} ${does}`); };
  const spawn = (id: string, at: Stand) => { change(id, here.get(id), 'goes'); change(id, at, 'comes'); here.set(id, at); }, remove = (id: string) => { change(id, here.get(id), 'goes'); here.delete(id); };
  const people = { spawn: (s: Stand & { id: string }) => spawn(s.id, { x: s.x, z: s.z }), remove, position: (id: string) => here.get(id), setHidden() {}, face() {} }, more = { put(id: string, stand: { at: [number, number] } | null) { if (stand) spawn(id, { x: stand.at[0], z: stand.at[1] }); else remove(id); } };
  const blocked = () => !!veil || !!dialog;
  const stage = createDawnStage({ power, more, bus, site, people, life: { knows() {}, stands() {} }, player, net: { link: () => ({ quality: 1 }), route: (_a: string, _b: string, mode: string) => ({ ok: mode === 'mesh', weakest: 1 }), addNode() {}, removeNode() {} }, sky: { ask() {} }, stage: nothing, asides: { busy: false, now: null, update() {} }, audio: nothing, heightAt: () => 0, body() {}, blocked, fade(text: string, change: () => void) { fades.push(text); veil = { t: 0.45, change }; } } as never);
  bus.on('dialog', (d) => { dialog = d; }); bus.on('dialog:close', () => { dialog = null; }); bus.on('radio:state', (r) => { radio = r; }); bus.on('objective', ({ target }) => { pin = target ?? null; }); bus.on('sound:play', ({ name }) => sounds.push(name)); bus.on('sound:stop', () => sounds.push('silence')); bus.on('day3:end', () => { ended++; });
  const w = {
    bus, stage, power, here, jumps, fades, sounds, player, site, get dialog() { return dialog; }, get radio() { return radio; }, get ended() { return ended; }, get state() { return stage.story.state as string; },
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
  for (let i = 0; i < 900 && !w.ended; i++) w.step(); assert.equal(w.ended, 1, w.state); assert.equal(met.size, 3); assert.deepEqual(w.jumps, []); w.stage.leave(); assert.deepEqual([...w.here.keys()], []);
  assert.ok(w.fades.length <= 5, w.fades.join());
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
  const w = world().start(); w.to('dawn-plugs'); w.tick(0.1); const focus = () => w.stage.focus(null, () => 1); assert.equal(focus(), null); Object.assign(w.player.pos, { x: 5.9, z: 21.5 }); assert.deepEqual(focus()?.[0], WORK_ID); w.bus.emit('player:interact', { id: WORK_ID }); w.tick(0.6); assert.equal(w.stage.result.memory.dawn.plugs, 0);
});
