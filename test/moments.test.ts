// The meetings on the way up: when they happen, that nobody needs them, and that Gerti's signal is what the radio model says.
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Point, StoryState } from '../src/core/events.ts';
import fs from 'node:fs';
import { createBus } from '../src/core/bus.ts';
import { createRng } from '../src/core/rng.ts';
import { createAsides, type Asides } from '../src/story/asides.ts';
import { MOMENTS, choose, createMoments, woodSpot, type Plan } from '../src/story/moments.ts';
import { GERTI, PLACES, WAYSIDE } from '../src/world/places.ts';
import { parseCity, collideCity, inside } from '../src/world/city-data.ts';
import { parseTerrain } from '../src/world/terrain-data.ts';
import { createGuide, cityEnv } from '../src/core/guide.ts';
import { createNetwork } from '../src/radio/network.ts';
const load = (f: string) => { const b = fs.readFileSync(new URL('../public/data/' + f, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const city = parseCity(load('city.bin')), terrain = parseTerrain(load('terrain.bin')), HOME = { x: -1351, z: -43 }, K = PLACES.kogel;
const net = createNetwork({ groundAt: terrain.heightAt, clutterAt: city.heightAt }); net.addNode({ id: 'gerti', ...GERTI, h: 1.6, modes: ['pmr'], relay: false });
const hears = (p: Point) => { net.addNode({ id: 'player', x: p.x, z: p.z, h: 1.6, modes: ['pmr'] }); return net.link('player', 'gerti', 'pmr'); };
const guide = createGuide(cityEnv(city, inside, terrain), HOME, K), step = (p: Point, l: number) => { const q = guide.next(p)!, d = Math.hypot(q.x - p.x, q.z - p.z) || 1; return collideCity(city, { x: p.x + (q.x - p.x) / d * l, z: p.z + (q.z - p.z) / d * l }, 0.38); };
const house = (x: number, z: number) => !!city.buildingAt(x, z), wood = woodSpot(guide, HOME, (x, z) => (house(x, z) ? 0 : 5))!, SPOTS = { ...WAYSIDE, wood };
const PLANS: Way[] = [['neighbour', 'child'], ['child', 'radio'], ['radio', 'neighbour']].flatMap((street) => ['light', 'fox'].map((wood) => ({ street, wood })));

type Way = Omit<Plan, 'home'> & { home?: string };
type Climb = {
  said: string[]; began: string[]; shown: Set<string>; acts: string[]; pos: Point; t: number; at: Record<string, Point & { t: number }>; top?: number; signal: number;
  moments: ReturnType<typeof createMoments>; asides: Asides; run(s: number): Promise<void>;
};
type Options = { plan?: Way; speed?: number; from?: Point; answer?: boolean; blocked?(g: Climb): boolean; seconds?: number; rest?: number; saved?: unknown };
/** The real way up at 7.2 m/s (or walking), without sound. */
function climb({ plan, speed = 7.2, from = HOME, answer = false, blocked = () => false, seconds = 400, rest = 0, saved = null }: Options = {}) {
  const bus = createBus(), g = { said: [], began: [], shown: new Set(), acts: [], pos: { ...from }, t: 0, at: {} } as unknown as Climb; let state: StoryState = 'climb';
  const asides = createAsides({ bus, say: async () => false, blocked: () => blocked(g), state: () => state }); bus.on('aside', (a) => { if (a.text) g.said.push(a.text); });
  const moments = createMoments({ spots: SPOTS, asides, random: createRng(3), stage: { show: (id) => g.shown.add(id), hide: (id) => g.shown.delete(id), act: (id, what) => g.acts.push(what), at: () => null },
    world: () => ({ pos: g.pos, height: terrain.heightAt(g.pos.x, g.pos.z), gone: Math.hypot(g.pos.x - HOME.x, g.pos.z - HOME.z), signal: g.signal, busy: blocked(g) }) });
  moments.restore(saved ?? { plan, done: [] }); g.moments = moments; g.asides = asides; let n = 0;
  g.run = async (s: number) => { for (const end = g.t + s; g.t < end; g.t += 0.1) {
    if (n++ % 4 === 0) { g.signal = hears(g.pos)?.quality ?? 0; await null; }
    const top = Math.hypot(g.pos.x - K.x, g.pos.z - K.z) < 10; if (top) { state = 'place'; g.top ??= g.t; } else if (!blocked(g)) g.pos = step(g.pos, speed * 0.1);
    moments.update(0.1, state); asides.update(0.1); if (answer && moments.offer) moments.answer(); if (moments.now && g.began.at(-1) !== moments.now) { g.began.push(moments.now); g.at[moments.now] = { t: g.t, ...g.pos }; } if (g.top !== undefined && g.t > g.top + rest) return; } };
  return g;
}

test('who was not met on the way up waits on the way home, once', async () => {
  const bus = createBus(), said: string[] = [], shown = new Set(), pos = { x: K.x, z: K.z }; let state: StoryState = 'climb'; const asides = createAsides({ bus, say: async () => false, state: () => state }); bus.on('aside', (a) => { if (a.text) said.push(a.text); });
  const m = createMoments({ spots: SPOTS, asides, stage: { show: (id) => shown.add(id), hide: (id) => shown.delete(id), act() {}, at: () => null }, world: () => ({ pos, height: 0, gone: 300, signal: 1, busy: false }) });
  m.restore({ plan: { street: ['child', 'neighbour'], wood: 'fox' }, done: ['child', 'neighbour', 'fox', 'weak', 'clear'] }); assert.equal(m.plan!.home, 'radio'); state = 'arrival';
  m.update(0.1, state); assert.equal(shown.size, 0); Object.assign(pos, { x: SPOTS.home.x + 5, z: SPOTS.home.z }); for (let i = 0; i < 600; i++) { await null; m.update(0.1, state); asides.update(0.1); }
  assert.ok(shown.has('radio')); assert.equal(m.now, null); assert.equal(said.length, 2); Object.assign(pos, { x: K.x, z: K.z }); m.update(0.1, state); assert.equal(shown.size, 0);
});

test('Gerti is weak between the houses and clear on the hill', () => {
  const at: (Point & { q: number; y: number })[] = []; let p: Point = { ...HOME }; for (let l = 0; l < 720 && Math.hypot(p.x - K.x, p.z - K.z) > 10; l++) { p = step(p, 1); at.push({ ...p, q: hears(p)?.quality ?? 0, y: terrain.heightAt(p.x, p.z) }); }
  assert.ok(at[5].q > 0.9); assert.ok(Math.min(...at.filter((a) => a.y < 25).map((a) => a.q)) < 0.42, 'weak somewhere in the streets'); assert.ok(at.filter((a) => a.y > 38).every((a) => a.q > 0.9));
  const weak = at.find((a) => a.q < 0.42)!, d = Math.hypot(GERTI.x - weak.x, GERTI.z - weak.z); let wall = false; for (let s = 2; s < d; s++) wall ||= house(weak.x + (GERTI.x - weak.x) * s / d, weak.z + (GERTI.z - weak.z) * s / d); assert.ok(wall, 'a house is in between, as she says');
});

test('people stand on open ground beside the way', () => {
  const path: Point[] = []; let p: Point = { ...HOME }; for (let l = 0; l < 720 && Math.hypot(p.x - K.x, p.z - K.z) > 10; l++) path.push(p = step(p, 1));
  for (const [name, s] of [['first', WAYSIDE.street[0]], ['second', WAYSIDE.street[1]], ['home', WAYSIDE.home], ['wood', wood]] as [string, Point][]) {
    const d = Math.min(...path.map((q) => Math.hypot(q.x - s.x, q.z - s.z))); assert.ok(d > 1 && d < 16, `${name}: ${d.toFixed(1)} m from the way`);
    for (let a = 0; a < 6.28; a += 0.5) assert.ok(!house(s.x + Math.cos(a) * 1.2, s.z + Math.sin(a) * 1.2), name);
  }
});

test('every plan fills the way up, running or walking, and never stands in the way', async () => {
  for (const plan of PLANS) for (const speed of [7.2, 3.8]) {
    const g = climb({ plan, speed }); await g.run(400); const name = `${plan.street}+${plan.wood} ${speed}`; assert.ok(g.top, name);
    assert.ok(g.began.includes('weak') && g.began.includes('clear'), `${name}: ${g.began}`); assert.ok(g.began.includes(plan.wood), `${name}: ${g.began}`); assert.ok(plan.street.some((id) => g.began.includes(id)), `${name}: ${g.began}`); assert.ok(g.began.length >= 4, `${name}: ${g.began}`);
  }
});

test('no random incident begins right before a meeting, but there is time left for them', async () => {
  for (const plan of PLANS) {
    const g = climb({ plan }); let lead = 0, free = 0, was: string | null = null;
    while (g.top === undefined && g.t < 400) { await g.run(0.1); const m = g.moments; if (m.now && m.now !== was && MOMENTS[m.now].at) assert.ok(lead > 4, `${m.now}: ${lead.toFixed(1)} s`); was = m.now; lead = m.soon ? lead + 0.1 : 0; if (!m.soon && !m.now && !g.asides.busy) free += 0.1; }
    assert.ok(free > 15, `${plan.street}+${plan.wood}: ${free.toFixed(0)} s free`); await g.run(1); assert.equal(g.moments.soon, false, 'only on the way up');
  }
});

test('nobody talks to the back of the player', async () => {
  const bus = createBus(), asides = createAsides({ bus, say: async () => false, state: () => 'climb', blocked: () => false }); let seen = false; const at = SPOTS.street[0];
  const m = createMoments({ spots: SPOTS, asides, stage: { show() {}, hide() {}, act() {}, at: () => null }, world: () => ({ pos: { x: at.x + 5, z: at.z }, height: 0, gone: 200, signal: 1, busy: false, sees: () => seen }) }); m.restore({ plan: PLANS[0], done: ['weak', 'clear'] });
  for (let i = 0; i < 50; i++) m.update(0.1, 'climb'); assert.equal(m.now, null); seen = true; m.update(0.1, 'climb'); assert.equal(m.now, PLANS[0].street[0]);
});

test('the shortcut still has the meeting right before the top', async () => {
  for (const wood of ['light', 'fox']) { const g = climb({ plan: { street: ['child', 'radio'], wood }, from: guide.before(HOME, 86)! }); await g.run(200); assert.ok(g.began.includes(wood), `${g.began}`); assert.ok(!g.began.includes('child')); }
});

test('an answer goes on with the talk, no answer ends it', async () => {
  const stand = async (answer: boolean) => { const g = climb({ plan: { street: ['child', 'radio'], wood: 'fox' }, speed: 0, from: { x: -1400, z: -258 }, answer }); g.signal = 1; await g.run(60); return g; };
  const yes = await stand(true), no = await stand(false); assert.ok(yes.acts.includes('flash') && yes.moments.signed); assert.ok(yes.said.some((t) => t.includes('CQ')));
  assert.ok(!no.acts.includes('flash') && !no.moments.signed); assert.equal(no.moments.now, null); assert.equal(no.moments.offer, null);
});

test('CQ blinks as it is in morse code', async () => {
  const { BLINK } = await import('../src/story/moments.ts'); const marks = BLINK.join('').replace(/000/g, '/').split('/').map((l) => l.split('0').map((m) => (m.length === 3 ? '-' : '.')).join('')); assert.deepEqual(marks, ['-.-.', '--.-']);
});

test('a window or a dialog stops everything and nothing is said over it', async () => {
  const g = climb({ plan: PLANS[0], blocked: (e) => e.t > 40 && e.t < 60 }); await g.run(39); const before = g.said.length; g.t = 41; await g.run(18); assert.ok(g.said.length <= before + 1); await g.run(200); assert.ok(g.said.length > before + 1);
});

test('never the same plan twice in a row, and everything turns up', () => {
  const random = createRng(5), seen = new Set(); let last: Plan | null = null; for (let i = 0; i < 80; i++) { const p = choose(random, last); assert.notDeepEqual(p, last); assert.notEqual(p.street[0], p.street[1]); for (const id of [...p.street, p.wood]) seen.add(id); last = p; } assert.equal(seen.size, Object.values(MOMENTS).filter((m) => m.at).length);
});

test('a saved game goes on, an old or broken one starts a new plan', async () => {
  const a = climb({ plan: PLANS[1] }); await a.run(60); const s = JSON.parse(JSON.stringify(a.moments.snapshot())); assert.ok(s.done.length); const b = climb({ saved: s, from: a.pos }); await b.run(200); for (const id of s.done) assert.ok(!b.began.includes(id), `${id} again`);
  for (const bad of [undefined, null, {}, { plan: { street: ['gone', 'child'], wood: 'fox' } }, { plan: { street: ['child'], wood: 'fox' } }, { plan: PLANS[0], done: 'x' }]) { const g = climb({ saved: bad ?? {} }); await g.run(5); assert.ok(g.moments.plan!.street.length === 2); }
});

test('lines on the way wait for each other, for a voice and for a dialog', async () => {
  const bus = createBus(), shown: (string | null)[] = []; let speaking = true, blocked = false, state: StoryState = 'request'; bus.on('aside', (a) => shown.push(a.text));
  const a = createAsides({ bus, say: async () => false, speaking: () => speaking, blocked: () => blocked, state: () => state }), run = async (s: number) => { for (let i = 0; i < s * 10; i++) { a.update(0.1); await null; } };
  bus.emit('aside:say', { lines: [{ text: 'eins', keep: true }, { text: 'zwei' }, { text: 'drei', states: ['climb'] }] }); await run(1); assert.deepEqual(shown, []); speaking = false; await run(0.5); assert.deepEqual(shown, ['eins']);
  blocked = true; await run(1); assert.equal(shown.at(-1), null); blocked = false; await run(12); assert.deepEqual(shown.filter(Boolean), ['eins', 'eins'], 'what must be known comes again, the rest is dropped'); assert.equal(a.busy, false);
});

test('a kept line that could be read does not come back, and one whose reason is gone is dropped', async () => {
  const bus = createBus(), shown: (string | null)[] = []; let blocked = false, dark = true; bus.on('aside', (a) => a.text && shown.push(a.text));
  const a = createAsides({ bus, say: () => new Promise(() => {}), blocked: () => blocked }), run = async (s: number) => { for (let i = 0; i < s * 10; i++) { a.update(0.1); await null; } };
  bus.emit('aside:say', { lines: [{ text: 'gelesen', keep: true }, { text: 'finster', keep: true, when: () => dark }] });
  await run(5); blocked = true; await run(1); dark = false; blocked = false; await run(5); assert.deepEqual(shown, ['gelesen']); assert.equal(a.busy, false);
});

test('an answer to the player comes before the lines that wait', async () => {
  const bus = createBus(), shown: (string | null)[] = []; bus.on('aside', (a) => a.text && shown.push(a.text)); const a = createAsides({ bus, say: async () => false }), run = async (s: number) => { for (let i = 0; i < s * 10; i++) { a.update(0.1); await null; } };
  bus.emit('aside:say', { lines: [{ text: 'eins' }, { text: 'zwei' }] }); await run(0.3); bus.emit('aside:say', { lines: [{ text: 'Antwort', quiet: true, now: true }] }); await run(9); assert.deepEqual(shown, ['eins', 'Antwort', 'eins', 'zwei']);
});

test('an answer in the yard cuts off a running voice, and what was cut off is told again', async () => {
  const bus = createBus(), shown: (string | null)[] = []; let stops = 0, sounds = false; bus.on('aside', (a) => a.text && shown.push(a.text));
  const a = createAsides({ bus, speaking: () => sounds, stop: () => { stops++; sounds = false; }, say: () => { sounds = true; return new Promise((r) => setTimeout(() => { sounds = false; r(true); }, 30)); } }), run = async (n: number) => { for (let i = 0; i < n; i++) { a.update(0.1); await null; } };
  bus.emit('aside:say', { lines: [{ text: 'Ein langer Satz von Gerti über den ganzen langen Abend.' }] }); await run(5); bus.emit('aside:say', { lines: [{ text: 'Servus!', now: true }] }); await run(1);
  assert.equal(stops, 1); assert.equal(shown.at(-1), 'Servus!'); await new Promise((r) => setTimeout(r, 40)); await run(60); await new Promise((r) => setTimeout(r, 40)); await run(20); assert.match(shown.at(-1)!, /langer Satz/); assert.equal(shown.length, 3);
});
