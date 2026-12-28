// Midday of day two: who speaks where. People talk to somebody who stands in front of them, nobody appears before the player's eyes, and the key always gets an answer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMiddayGame, morningOf, playMidday, type MiddayGame, type Noon } from './play-midday.ts';
import { climate, setClimate } from '../src/core/climate.ts';
import { createBus } from '../src/core/bus.ts';
import { createMiddayStage, type MiddayParts } from '../src/day2-midday-stage.ts';
import { GOALS, RADIO, STILL_THERE } from '../src/story/day2-midday-content.ts';
import type { SavedMidday, Spot } from '../src/story/day2-midday.ts';
import { MORNING } from '../src/story/day2-content.ts';

const PLACE: Record<Spot, { x: number; z: number }> = { desk: { x: 0, z: 0 }, yard: { x: 9, z: 12 }, tent: { x: -8, z: 12 }, rudi: { x: 9, z: 13 }, kofler: { x: 6, z: 12 } }, FAR = { x: 700, z: 40 };
/** Who says this stands there in person. */
const SPOT: Record<string, Spot> = { cough: 'yard', nikoWhere: 'desk', truth: 'desk', cb: 'desk', vera: 'desk', blast: 'desk', dark: 'desk', milk: 'rudi', milkEnd: 'rudi', koflerFine: 'kofler', koflerShop: 'kofler', end: 'kofler', bridge: 'desk', lost: 'desk', cornerKind: 'desk' };
/** The game at the first moment that fits. */
function at(way: Noon, fits: (s: SavedMidday, g: MiddayGame) => boolean): MiddayGame {
  const g = createMiddayGame(way), stop = new Error('here'); try { playMidday(g, { ...way, each: (h) => { if (fits(h.story.snapshot(), h)) throw stop; } }); } catch (e) { if (e === stop) return g; throw e; } throw new Error('this moment never comes');
}
const inState = (state: string, key = false) => (s: SavedMidday) => s.state === state && !!s.key === key && !s.modal;
/** Every moment of a way at which no window is open. */
function moments(way: Noon) { const all: SavedMidday[] = []; playMidday(createMiddayGame(way), { ...way, each: (g) => { const s = g.story.snapshot(); if (!s.modal) all.push(structuredClone(s)); } }); return all; }
const WAYS: Noon[] = [{ first: 'node', niko: 'kind', begin: 'generator', tell: ['b'] }, { first: 'water', niko: 'stern', begin: 'rumour', tell: ['a'] }, { first: 'node', niko: 'stern', begin: 'rumour', tell: ['c', 'a'] }];

test('nobody speaks in person to a player who is far away or behind the wall, and the goal says where to go', () => {
  let n = 0; const goals = new Set<string>();
  for (const way of WAYS) for (const save of moments(way)) for (const flip of [false, true]) {
    const g = createMiddayGame(way), opened: string[] = []; g.bus.on('dialog', () => { opened.push(g.story.snapshot().modal!.id); });
    for (const spot of flip ? (['desk', 'yard', 'rudi', 'kofler'] as Spot[]) : [null]) { opened.length = 0; Object.assign(g.pos, spot ? PLACE[spot] : FAR); g.state.inside = spot ? spot !== 'desk' : false; assert.ok(g.story.restore(save)); g.tick(9); n++; const wrong = opened.filter((id) => SPOT[id]); assert.deepEqual(wrong, [], `${save.state}, ${spot ?? 'far'}`); }
    if (!flip) for (const goal of g.seen.goals) goals.add(goal);
  }
  assert.ok(n > 300, String(n)); for (const goal of [GOALS.toJakob, GOALS.toKofler]) assert.ok(goals.has(goal), goal);
});
test('Jakob calls the light on the radio, but Rudi only goes on when the player stands before him', () => {
  const g = at({}, (s) => s.modal?.id === 'lit'); Object.assign(g.pos, { x: 20, z: 13 }); g.choose('ok'); g.tick(5); assert.equal(g.dialog, null); assert.equal(g.seen.goals.at(-1), GOALS.toRudi); Object.assign(g.pos, PLACE.rudi); g.tick(1.2); assert.equal(g.story.snapshot().modal!.id, 'milkEnd');
});
test('they wait until everybody stands where he belongs', () => {
  const g = at(WAYS[0], inState('milk')); Object.assign(g.pos, PLACE.rudi); g.state.ready = false; g.tick(5); assert.equal(g.dialog, null); g.state.ready = true; g.tick(1); assert.equal(g.story.snapshot().modal!.id, 'milk');
});
test('another season after the time cut leaves the clock alone', () => {
  const g = at({ season: 'winter' }, inState('cb', true)), clock = (h: MiddayGame) => { let text = ''; h.bus.on('clock', (c) => { text = c.text; }); h.tick(10.3); return text; }, save = g.story.snapshot(), was = clock(g); assert.match(was, /^1[12]:/);
  const h = createMiddayGame({ season: 'summer' }); assert.equal(climate.start, MORNING.summer); assert.ok(h.story.restore(save)); assert.equal(clock(h), was); setClimate('winter');
});
test('Rudi is only heard at the desk, where the long antenna ends', () => {
  const g = at({}, inState('cb', true)); Object.assign(g.pos, FAR); g.bus.emit('radio:mode', { mode: 'cb' }); assert.ok(g.talk()); g.tick(3); assert.equal(g.radio.text, RADIO.noRoof); assert.ok(g.story.snapshot().key, 'he can try again');
  Object.assign(g.pos, PLACE.desk); assert.ok(g.talk()); g.tick(3); assert.equal(g.story.snapshot().modal!.id, 'fish');
});
test('who calls is heard on the device he calls on', () => {
  for (const way of WAYS) for (const save of moments(way)) {
    const g = createMiddayGame(way); g.bus.on('dialog', (d) => { const s = g.story.snapshot(); if (d.speaker === 'Rudi, über CB') assert.equal(s.mode, 'cb', s.modal!.id); else if (d.speaker === 'Niko, über Funk' && !s.modal!.id.startsWith('wave')) assert.equal(s.mode, 'pmr', s.modal!.id); });
    Object.assign(g.pos, PLACE.desk); assert.ok(g.story.restore({ ...save, mode: 'mesh' })); g.tick(12);
  }
});
test('in the dark Rudi does not tell everything again', () => {
  const g = createMiddayGame({ first: 'water', begin: 'generator' }); playMidday(g, { first: 'water', begin: 'generator' }); const lines = g.seen.dialogs.flatMap((d) => d.lines); assert.ok(lines.includes(STILL_THERE)); assert.equal(g.seen.dialogs.filter((d) => ['lost', 'lostDark'].includes(d.id)).length, 2);
});
test('plug and hose are let go when the player walks away', () => {
  for (const [state, spot] of [['unplug', 'tent'], ['hose', 'rudi']] as const) {
    const g = at({ begin: 'generator' }, inState(state)), k = () => g.story.snapshot().k!; Object.assign(g.pos, PLACE[spot]); g.bus.emit('player:interact', { id: `d2m:${state}` }); g.tick(0.5); const was = k(); assert.ok(was > 0); Object.assign(g.pos, FAR); g.tick(4); assert.equal(k(), was);
    Object.assign(g.pos, PLACE[spot]); g.tick(3); assert.equal(k(), was, 'and not taken again by itself'); Object.assign(g.pos, FAR); g.bus.emit('player:interact', { id: `d2m:${state}` }); g.tick(1); assert.equal(k(), was);
  }
});
test('no answer on the radio opens over the map or the diary', () => {
  for (const [way, state] of [[{ tell: ['c', 'a'] }, 'air'], [{ niko: 'stern' }, 'eyes'], [{ operator: 'ham', vhf: true }, 'question']] as [Noon, string][]) {
    const g = at(way, inState(state, true)); g.bus.emit('radio:mode', { mode: state === 'question' ? 'vhf' : 'pmr' }); g.state.busy = true; assert.ok(g.talk()); g.tick(6); assert.equal(g.dialog, null, state); g.state.busy = false; g.tick(2); assert.ok(g.dialog, state);
  }
});
test('a scene that a window hides is not lost', () => {
  const g = at({}, inState('eyes')), save = { ...g.story.snapshot(), due: ['euro'] }, h = createMiddayGame(), lines: string[] = []; h.state.blocked = true; h.bus.on('aside:say', ({ lines: l }) => lines.push(...l.map((e) => e.text)));
  assert.ok(h.story.restore(save)); assert.equal(lines.length, 1); assert.deepEqual(h.story.snapshot().due, ['euro']); h.state.blocked = false; h.bus.emit('aside', { text: lines[0], signal: false }); h.bus.emit('aside', { text: null }); assert.deepEqual(h.story.snapshot().due, []);
});
test('the talk key always gets an answer', () => {
  for (const state of ['down', 'unplug', 'truth', 'milk', 'hose', 'noon']) for (const mode of ['pmr', 'cb', 'mesh'] as const) {
    const g = at({ begin: 'generator' }, inState(state)); g.state.ready = false; g.bus.emit('radio:mode', { mode }); const before = JSON.stringify([g.story.state, g.story.snapshot().plugs]); assert.ok(g.talk(), `${state} ${mode}`); g.tick(3); assert.equal(g.radio.text, mode !== 'pmr' ? RADIO.nobody : state === 'down' ? RADIO.answers : RADIO.alive); assert.equal(JSON.stringify([g.story.state, g.story.snapshot().plugs]), before);
    if (mode === 'pmr') { g.state.signal = 0; assert.ok(g.talk()); g.tick(3); assert.equal(g.radio.text, RADIO.far); }
  }
});

/** The stage with stand-ins: site coordinates are world coordinates, the house is at z < 0. */
function stand() {
  const nothing: unknown = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nothing), apply: () => nothing, construct: () => nothing as object, set: () => true });
  const world = globalThis as { document?: unknown; Node?: unknown; ResizeObserver?: unknown }; world.document ??= nothing; world.Node ??= class {}; world.ResizeObserver ??= nothing;
  const bus = createBus(), who = new Map<string, { x: number; z: number }>(), speaks: Record<string, string> = {}, cuts: string[] = [], log: string[] = [], hidden = new Set<string>(); let blocked = false;
  const player = { pos: { x: 0, y: 0, z: 30 }, yaw: Math.PI, place(x: number, z: number, yaw: number) { player.pos.x = x; player.pos.z = z; player.yaw = yaw; } }, view = { rooms: false, outdoors: true };
  const site = { inside: 0, view, world: (x: number, z: number) => ({ x, z }), local: (x: number, z: number) => ({ x, z }), front: { x: 0, z: 2 }, door: { x: 0, z: 1 }, yaw: 0, lamp: nothing, placeNode() {}, growNode() {}, nodeState() {} };
  const people = { spawn(p: { id: string; x: number; z: number }) { who.set(p.id, { x: p.x, z: p.z }); log.push(`+${p.id}`); }, remove(id: string) { if (who.delete(id)) log.push(`-${id}`); }, position: (id: string) => who.get(id), face() {}, setAway(ids: string[]) { ids.forEach((id) => hidden.add(id)); }, setHidden(id: string, on: boolean) { if (on) hidden.add(id); else hidden.delete(id); }, walkTo(id: string, x: number, z: number, then?: () => void) { log.push(`walk ${id}`); who.set(id, { x, z }); then?.(); } };
  const parts = { bus, site, people, life: { knows() {}, stands(name: string, id: string) { speaks[name] = id; } }, player, net: { link: () => ({ quality: 1 }), route: () => ({ ok: true }), removeNode() {}, addNode() {} }, sky: { dim: { fog: 1 }, ask() {} }, stage: nothing, asides: { busy: false, now: null, update() {} }, audio: nothing, heightAt: () => 0, roofAt: () => 5, body() {}, blocked: () => blocked, onward: () => false, root: nothing, outage: () => ({ on: false, start() {}, reset() {} }), fade(text: string, change: () => void) { cuts.push(text); change(); } };
  const stage = createMiddayStage(parts as never as MiddayParts); stage.start(...morningOf({}));
  return { bus, who, speaks, cuts, log, hidden, player, view, site, stage, block(on: boolean) { blocked = on; }, cast(more: object) { bus.emit('midday:cast', { jakob: 'desk', vera: true, niko: 'gone', gerti: false, rudi: false, kofler: false, ...more }); }, run(s: number) { for (let t = 0; t < s; t += 0.1) stage.update(0.1); } };
}
test('nobody appears or vanishes before the eyes of the player', () => {
  const w = stand(); assert.ok(w.who.has('jakob-out'), 'he stands at the generator when midday begins'); assert.equal(w.speaks.Jakob, 'jakob-out', 'and it is he whom the camera looks for');
  w.player.place(8, 14, 0); w.cast({ jakob: 'desk' }); w.run(1); assert.ok(w.who.has('jakob-out'), 'he is looked at'); assert.equal(w.cuts.length, 0); w.player.yaw = Math.PI; w.run(0.2); assert.ok(!w.who.has('jakob-out'), 'he goes when nobody looks'); assert.equal(w.speaks.Jakob, 'jakob'); assert.equal(w.cuts.length, 0);
  w.player.yaw = 0; w.cast({ rudi: true, kofler: true }); w.run(1); assert.ok(!w.who.has('rudi')); w.block(true); w.run(6); assert.equal(w.cuts.length, 0, 'no cut over a window'); w.block(false); w.run(3); assert.deepEqual(w.cuts, ['Kurz darauf']); assert.ok(w.who.has('rudi') && w.who.has('kofler')); assert.ok(w.hidden.has('police1'), 'she is in one place only'); w.run(6); assert.equal(w.cuts.length, 1);
});
test('in the hall somebody comes through the door, and Niko runs out through it', () => {
  const w = stand(); w.cast({ vera: false }); w.run(0.2); assert.ok(w.hidden.has('vera')); Object.assign(w.view, { rooms: true, outdoors: false }); w.site.inside = 1; w.player.place(1.5, -2.6, -0.8); w.cast({ vera: true, niko: 'door' }); w.player.yaw = 0; w.hidden.clear(); w.run(1); assert.ok(w.hidden.has('vera')); w.run(3); w.hidden.clear(); w.run(0.1); assert.deepEqual(w.cuts, ['Die Tür geht auf']); assert.ok(!w.hidden.has('vera') && w.who.has('niko'));
  w.view.outdoors = true; w.player.yaw = Math.PI; w.cast({ niko: 'door', rudi: true, kofler: true }); w.run(0.2); assert.ok(w.who.has('rudi'), 'from the hall nobody sees the yard'); assert.equal(w.cuts.length, 1);
  w.cast({}); w.run(0.2); assert.ok(w.log.includes('walk niko')); assert.ok(!w.who.has('niko')); assert.equal(w.cuts.length, 1); w.stage.leave(); assert.equal(w.who.size, 0); assert.equal(w.speaks.Jakob, 'jakob');
});
test('from outside the arrow points to the door, not into the wall', () => {
  const w = stand(); let target: { x: number; z: number; label: string } | undefined; w.bus.on('objective', (o) => { target = o.target; }); const tick = () => { for (let i = 0; i < 12; i++) w.stage.story.update(0.1); }; w.player.place(8, 7, 0); tick(); w.bus.emit('dialog:choice', { id: 'rumour' }); w.bus.emit('dialog:choice', { id: 'ok' }); tick();
  assert.equal(w.stage.story.state, 'question'); assert.deepEqual([target!.x, target!.z], [0, 1]); w.site.inside = 1; tick(); assert.equal(target!.label, GOALS.table);
});
