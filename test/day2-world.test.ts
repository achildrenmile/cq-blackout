// The four stages of day two on a world of cardboard: what happens there when one section follows the other. How the stories are joined: day2-whole.test.ts.
import { play, type Game } from './play-day2-evening.ts';
import type { Events, SheetView } from '../src/core/events.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBus } from '../src/core/bus.ts';
import { climate, setClimate } from '../src/core/climate.ts';
import { MORNING } from '../src/story/day2-content.ts';
import { registerHooks } from 'node:module';
import type { SavedDay, Today } from '../src/day2-day.ts';
import { PARTS } from '../src/story/day2-whole.ts';

registerHooks({ load: (url, context, next) => (url.endsWith('ui/day2-sheet.ts') ? { format: 'module', source: 'export const createSheet = () => {}', shortCircuit: true } : url.includes('.css') ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(url, context)) }); // the stages bring their styles along
const { createToday } = await import('../src/day2-day.ts');

function world(season: 'winter' | 'summer') {
  setClimate(season); climate.start = MORNING[season]!;
  const nothing: unknown = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? [][Symbol.iterator] : nothing), apply: () => nothing, construct: () => nothing as object, set: () => true });
  const page = globalThis as { document?: unknown; Node?: unknown; ResizeObserver?: unknown }; page.document ??= nothing; page.Node ??= class {}; page.ResizeObserver ??= nothing;
  const bus = createBus(), weather: string[] = [], lights: [string, number | undefined][] = [], tidy: string[] = [], shown = new Map<string, { at?: readonly [number, number]; room?: unknown }>(), traffic = { tank: false, fire: false }, storms: unknown[] = [], speaks: Record<string, string> = {}, guests: string[] = [], who = new Set<string>(); let dark: (() => void) | null = null, kept: SavedDay | null = null;
  const people = { spawn({ id }: { id: string }) { who.add(id); }, remove(id: string) { who.delete(id); }, has: (id: string) => who.has(id), position: () => ({ x: 0, z: 0 }), face() {}, setHidden() {}, setAway() {}, setAction() {}, walkTo() {} };
  const site = { inside: 0, view: { rooms: false, outdoors: true }, world: (x: number, z: number) => ({ x, z }), local: (x: number, z: number) => ({ x, z }), front: { x: 0, z: 2 }, door: { x: 0, z: 1 }, yaw: 0, lamp: nothing, node: { visible: true }, placeNode() {}, growNode() {}, nodeState() {} };
  const life = { knows(name: string, id: string) { speaks[name] ??= id; }, stands(name: string, id: string) { speaks[name] = id; }, };
  const lifeAll = new Proxy(life, { get: (t, k) => Reflect.get(t, k) ?? (() => {}) }); bus.on('story:cast', ({ first }) => guests.push(String(first && typeof first === 'object' ? first.arrives.how : first)));
  const car = (kind: 'tank' | 'fire') => ({ get here() { return traffic[kind]; }, moves: false, park() { traffic[kind] = true; }, arrive() { traffic[kind] = true; }, leave() { traffic[kind] = false; }, gone() { traffic[kind] = false; } });
  const more = { put(id: string, stand: { at?: [number, number] } | null) { if (stand) { shown.set(id, stand); who.add(id); } else { shown.delete(id); who.delete(id); } }, truck: car('tank'), crew: car('fire'), storm: { ask(name: unknown) { storms.push(name); }, rumble() { storms.push('rumble'); } }, brook: { flood() {} }, clean() { tidy.push(today?.part ?? ''); for (const id of [...shown.keys()]) more.put(id, null); traffic.tank = traffic.fire = false; } };
  const parts = { more, bus, site, people, life: lifeAll, player: { pos: { x: 0, y: 0, z: 0 }, yaw: 0, place(x: number, z: number) { this.pos.x = x; this.pos.z = z; } }, net: { link: () => ({ quality: 1 }), route: () => ({ ok: true, weakest: 1 }), addNode() {}, removeNode() {} }, sky: { dim: { fog: 1 }, dawn: 0, ask(name: string, seconds?: number) { if (lights.at(-1)?.[0] !== name) lights.push([name, seconds]); } }, stage: nothing, asides: { busy: false, now: null, update() {}, clear() {} }, audio: nothing, heightAt: () => 0, roofAt: () => 5, body() {}, blocked: () => false, onward: () => false, operator: () => 'free', speaks: () => false, last: () => ({ first: 'insulin', lift: false }), rounds: () => 0, lifted: () => false, root: nothing, town: nothing,
    outage: () => ({ on: false, start() {}, reset() {} }), fade(_: string, change: () => void) { dark = change; }, keep() { kept = JSON.parse(JSON.stringify(today.save())); }, settle(id: string) { weather.push(id); } };
  const today: Today = createToday(parts as never);
  /** The section has ended, the picture goes dark and comes back. */
  function next() { bus.emit(`${today.part}:end` as 'morning:end', {}); for (let i = 0; i < 4; i++) today.update(0.1); const change = dark; dark = null; change!(); today.update(0.1); }
  return { bus, today, who, shown, traffic, storms, lights, tidy, weather, speaks, guests, next, get kept() { return kept!; } };
}
test('the weather comes with the section, while the picture is dark, also when the day is played in one go', () => {
  for (const [season, want] of [['winter', ['cloudy', 'cloudy', 'wet', 'heavy']], ['summer', ['cloudy', 'cloudy', 'cloudy', 'cloudy']]] as const) {
    const w = world(season); w.today.start(); for (const [i, part] of PARTS.entries()) { assert.equal(w.today.part, part); assert.deepEqual(w.weather, want.slice(0, i + 1), part); const again = world(season); assert.ok(again.today.restore(JSON.parse(JSON.stringify(w.today.save())))); assert.equal(again.weather.at(-1), want[i]); if (i < 3) w.next(); }
  }
});
test('yesterday\'s guest stands in the yard in every section, also after a reload, and Frau Kofler is looked for where she is', () => {
  const w = world('winter'); w.today.start(); assert.deepEqual(w.guests, ['person']);
  for (const [i, part] of PARTS.entries()) {
    if (i) w.next(); assert.equal(w.today.part, part); assert.equal(w.guests.length, i + 1, part);
    const again = world('winter'); again.today.restore(JSON.parse(JSON.stringify(w.today.save()))); assert.deepEqual(again.guests, ['person'], `${part} after a reload`);
    if (i) for (const g of [w, again]) assert.equal(g.speaks.Kofler, part === 'afternoon' ? 'police1' : 'kofler');
  }
});
test('every section begins in its own light, in the dark of the title, also after a reload, and nothing of the one before is left', () => {
  for (const [season, last] of [['winter', 'dusk'], ['summer', 'gather']] as const) {
    const w = world(season); w.today.start(); const cleaned = w.tidy.length; assert.ok(cleaned);
    for (const [i, part] of PARTS.entries()) {
      if (i) { w.next(); assert.equal(w.tidy.length, cleaned + i); const at = w.lights.at(-1)!; assert.deepEqual(at, [{ midday: 'morning', afternoon: 'afternoon', evening: last }[part as 'midday'], 0], `${season} ${part}`); }
      const again = world(season); again.today.restore(JSON.parse(JSON.stringify(w.today.save()))); if (i) assert.deepEqual(again.lights.at(-1), w.lights.at(-1), `${part} after a reload`); assert.deepEqual([...again.shown.keys()].sort(), [...w.shown.keys()].sort()); assert.deepEqual(again.traffic, w.traffic);
    }
    assert.deepEqual([...w.shown.keys()].sort(), ['brandstaetter', 'kofler']); assert.deepEqual(w.traffic, { tank: false, fire: true }); assert.equal(w.storms.at(-1), 'first');
  }
});
test('hours later everybody is where he belongs before somebody speaks, also under the eyes of the player', () => {
  const w = world('winter'), seen: Record<string, string[]> = {}, light: Record<string, string> = {}, ears = { dialog: null as Events['dialog'] | null, radio: null as unknown as Events['radio:state'], sheet: null as SheetView | null, ends: 0 }; w.today.start(); w.next(); w.next();
  w.bus.on('dialog', (d) => { ears.dialog = d; if (w.today.part !== 'evening') return; const s = w.today.story.state; seen[s] ??= [...w.shown.keys()].sort(); light[s] ??= w.lights.at(-1)![0]; }); w.bus.on('dialog:close', () => { ears.dialog = null; }); w.bus.on('radio:state', (r) => { ears.radio = r; }); w.bus.on('sheet', (v) => { ears.sheet = v; }); w.bus.on('evening:end', () => { ears.ends++; }); w.next();
  const story = w.today.story as Game['story'], g = { bus: w.bus, story, pos: { x: 0, z: 0 }, seen: { get ends() { return ears.ends; } }, get dialog() { return ears.dialog; }, get radio() { return ears.radio; }, get sheet() { return ears.sheet; }, get id() { return story.snapshot().modal?.id ?? null; }, choose(id: string) { w.bus.emit('dialog:choice', { id }); }, put(house: string, column: string) { w.bus.emit('sheet:put', { house, column }); }, tick(seconds: number) { for (let t = 0; t < seconds; t += 0.1) { story.update(0.1); w.today.update(0.1); } } };
  play(g as never as Game, { running: true });
  assert.deepEqual(seen.order, ['brandstaetter', 'kofler']); assert.deepEqual(seen.door, []); assert.deepEqual(seen.quiet, ['brandstaetter', 'petek']); assert.deepEqual(seen.late, ['kofler', 'niko', 'petek', 'rudi', 'toni']); assert.deepEqual([light.door, light.quiet, light.late], ['night', 'night', 'night']); assert.ok(w.storms.includes('rumble') && w.traffic.tank);
});
