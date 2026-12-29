// The four stages of day two on a world of cardboard: what happens there when one section follows the other. How the stories are joined: day2-whole.test.ts.
import { play, type Game } from './play-day2-evening.ts';
import type { Events, Season, SheetView } from '../src/core/events.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBus } from '../src/core/bus.ts';
import { city, coverAt, terrain } from './real-map.ts';
import { climate, setClimate } from '../src/core/climate.ts';
import { MORNING } from '../src/story/day2-content.ts';
import { registerHooks } from 'node:module';
import type { SavedDay, Today } from '../src/day2-day.ts';
import { PARTS } from '../src/story/day2-whole.ts';

registerHooks({ load: (url, context, next) => (url.endsWith('ui/day2-sheet.ts') ? { format: 'module', source: 'export const createSheet = () => {}', shortCircuit: true } : url.includes('.css') ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(url, context)) }); // the stages bring their styles along
const { byAir, createToday } = await import('../src/day2-day.ts');

function world(season: Season) {
  setClimate(season); climate.start = MORNING[season];
  const nothing: unknown = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? [][Symbol.iterator] : nothing), apply: () => nothing, construct: () => nothing as object, set: () => true });
  const page = globalThis as { document?: unknown; Node?: unknown; ResizeObserver?: unknown }; page.document ??= nothing; page.Node ??= class {}; page.ResizeObserver ??= nothing;
  const bus = createBus(), weather: string[] = [], calm: boolean[] = [], lights: [string, number | undefined][] = [], tidy: string[] = [], puts: string[] = [], away: string[] = [], shown = new Map<string, { at?: readonly [number, number]; room?: unknown }>(), traffic = { tank: false, fire: false }, storms: unknown[] = [], speaks: Record<string, string> = {}, guests: string[] = [], who = new Set<string>(); let dark: (() => void) | null = null, kept: SavedDay | null = null;
  const people = { spawn({ id }: { id: string }) { who.add(id); }, remove(id: string) { who.delete(id); }, has: (id: string) => who.has(id), position: () => ({ x: 0, z: 0 }), face() {}, setHidden() {}, setAway(ids: string[]) { away.splice(0, 9, ...ids); }, setAction() {}, walkTo() {} };
  const site = { inside: 0, view: { rooms: false, outdoors: true }, world: (x: number, z: number) => ({ x, z }), local: (x: number, z: number) => ({ x, z }), front: { x: 0, z: 2 }, door: { x: 0, z: 1 }, yaw: 0, lamp: nothing, node: { visible: true }, placeNode() {}, growNode() {}, nodeState() {} };
  const life = { knows(name: string, id: string) { speaks[name] ??= id; }, stands(name: string, id: string) { speaks[name] = id; }, };
  const lifeAll = new Proxy(life, { get: (t, k) => Reflect.get(t, k) ?? (() => {}) }); bus.on('story:cast', ({ first }) => guests.push(String(first && typeof first === 'object' ? first.arrives.how : first)));
  const car = (kind: 'tank' | 'fire') => ({ get here() { return traffic[kind]; }, moves: false, park() { traffic[kind] = true; }, arrive() { traffic[kind] = true; }, leave() { traffic[kind] = false; }, gone() { traffic[kind] = false; } });
  const more = { put(id: string, stand: { at?: [number, number] } | null) { puts.push(`${id} ${stand ? 'on' : 'off'}`); if (stand) { shown.set(id, stand); who.add(id); } else { shown.delete(id); who.delete(id); } }, truck: car('tank'), crew: car('fire'), storm: { ask(name: unknown) { storms.push(name); }, rumble() { storms.push('rumble'); } }, brook: { flood() {} }, clean() { tidy.push(today?.part ?? ''); for (const id of [...shown.keys()]) more.put(id, null); traffic.tank = traffic.fire = false; } };
  const parts = { more, bus, site, people, life: lifeAll, player: { pos: { x: 0, y: 0, z: 0 }, yaw: 0, place(x: number, z: number) { this.pos.x = x; this.pos.z = z; }, turn() {} }, net: { link: () => ({ quality: 1 }), route: () => ({ ok: true, weakest: 1 }), addNode() {}, removeNode() {} }, sky: { dim: { fog: 1 }, dawn: 0, ask(name: string, seconds?: number) { if (lights.at(-1)?.[0] !== name) lights.push([name, seconds]); } }, stage: nothing, asides: { busy: false, now: null, update() {}, clear() {} }, audio: nothing, heightAt: () => 0, roofAt: () => 5, body() {}, blocked: () => false, onward: () => false, operator: () => 'free', speaks: () => false, last: () => ({ first: 'insulin', lift: false }), rounds: () => 0, lifted: () => false, root: nothing, town: { data: city, heightAt: terrain.heightAt, coverAt, buildingHeightAt: city.heightAt },
    outage: () => ({ on: false, start() {}, reset() {} }), fade(_: string, change: () => void) { dark = change; }, keep() { kept = JSON.parse(JSON.stringify(today.save())); }, settleDay() { weather.push('set'); }, calm(on: boolean) { calm.push(on); } };
  const today: Today = createToday(parts as never);
  /** The section has ended, the picture goes dark and comes back. */
  function next() { bus.emit(`${today.part}:end` as 'morning:end', {}); for (let i = 0; i < 4; i++) today.update(0.1); const change = dark; dark = null; change!(); today.update(0.1); }
  return { bus, today, who, shown, traffic, storms, lights, tidy, puts, away, site, player: parts.player, weather, calm, speaks, guests, next, get kept() { return kept!; } };
}
test('the chosen weather is set in the dark before every section and after a reload, and nobody works above in lightning', () => {
  for (const season of ['winter', 'spring', 'summer', 'autumn'] as const) {
    const w = world(season); w.today.start(); for (const [i, part] of PARTS.entries()) { assert.equal(w.today.part, part); assert.equal(w.weather.length, i + 1, part); const again = world(season); assert.ok(again.today.restore(JSON.parse(JSON.stringify(w.today.save())))); assert.equal(again.weather.length, 1); if (i < 3) w.next(); }
  }
  const w = world('spring'), calm = (state: string) => { scene(w, state); w.today.update(0.1); return w.calm.at(-1); };
  w.today.start(); for (const [state, want] of [['desk', false], ['way', true], ['light', true], ['repair', true], ['live', true], ['sunrise', true]] as const) assert.equal(calm(state), want, state); Reflect.deleteProperty(w.today.story, 'state');
  w.next(); w.next(); for (const [state, want] of [['chart', false], ['carry', true], ['mount', true], ['net', false]] as const) assert.equal(calm(state), want, state);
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
/** Plays the evening on w. each: at every window. */
function evening(w: ReturnType<typeof world>, each: (state: string) => void) {
  const ears = { dialog: null as Events['dialog'] | null, radio: null as unknown as Events['radio:state'], sheet: null as SheetView | null, ends: 0 }, { bus } = w; bus.on('dialog', (d) => { ears.dialog = d; each(w.today.story.state); }); bus.on('dialog:close', () => { ears.dialog = null; }); bus.on('radio:state', (r) => { ears.radio = r; }); bus.on('sheet', (v) => { ears.sheet = v; }); bus.on('evening:end', () => { ears.ends++; });
  w.next(); const story = w.today.story as Game['story'], g = { bus, story, pos: { x: 0, z: 0 }, seen: { get ends() { return ears.ends; } }, get dialog() { return ears.dialog; }, get radio() { return ears.radio; }, get sheet() { return ears.sheet; }, get id() { return story.snapshot().modal?.id ?? null; }, choose(id: string) { bus.emit('dialog:choice', { id }); }, put(house: string, column: string) { bus.emit('sheet:put', { house, column }); }, tick(seconds: number) { for (let t = 0; t < seconds; t += 0.1) { story.update(0.1); w.today.update(0.1); } } };
  play(g as never as Game, { running: true });
}
test('hours later everybody is where he belongs before somebody speaks, also under the eyes of the player', () => {
  const w = world('winter'), seen: Record<string, string[]> = {}, light: Record<string, string> = {}; w.today.start(); w.next(); w.next();
  evening(w, (state) => { if (w.today.part !== 'evening') return; seen[state] ??= [...w.shown.keys()].sort(); light[state] ??= w.lights.at(-1)![0]; });
  assert.deepEqual(seen.order, ['brandstaetter', 'kofler']); assert.deepEqual(seen.door, []); assert.deepEqual(seen.quiet, ['brandstaetter', 'petek']); assert.deepEqual(seen.late, ['kofler', 'niko', 'petek', 'rudi', 'toni']); assert.deepEqual([light.door, light.quiet, light.late], ['night', 'night', 'night']); assert.ok(w.storms.includes('rumble') && w.traffic.tank);
});
test('who has gone to the Stollenweg is not in the hall, also under the eyes of the player, and Rudi stands there after a reload', () => {
  const w = world('winter'); w.today.start(); w.next(); w.next(); w.site.inside = 1; w.site.view = { rooms: true, outdoors: true }; let lists = 0, counts = 0;
  evening(w, (state) => {
    if (w.today.part !== 'evening') return; if (state === 'list') { lists++; assert.deepEqual([...w.shown.keys()], []); } if (state !== 'storm') assert.ok(w.away.includes('police1'), state);
    if (state === 'count') { counts++; w.today.update(0.1); const again = world('winter'); assert.ok(again.today.restore(JSON.parse(JSON.stringify(w.today.save())))); again.today.update(0.1); assert.equal(again.traffic.tank, w.traffic.tank, w.today.story.state); }
  });
  assert.ok(lists > 2 && counts > 3 && w.traffic.tank);
});
test('a voice on the radio is not looked at where its figure stands, in both languages', () => {
  for (const name of ['Brandstätter, über Funk', 'Rudi, über CB', 'Toni, ganz leise über PMR', 'Fuchs, über Mesh', 'Brandstätter, on the radio', 'Rudi, on CB', 'Fox, by mesh']) assert.ok(byAir(name), name);
  for (const name of ['Brandstätter', 'Brandstätter, Feuerwehr', 'Frau Kofler, Polizei', 'Frau Kofler', 'Gerti']) assert.ok(!byAir(name), name);
});
test('when Niko is said to be on his way he does not stand in the yard any more', () => {
  const w = world('winter'); w.today.start(); w.next(); let dialog: Events['dialog'] | null = null; w.bus.on('dialog', (d) => { dialog = d; }); w.bus.on('dialog:close', () => { dialog = null; }); w.next(); assert.ok(w.shown.has('niko'));
  w.site.inside = 1; const story = w.today.story as unknown as { state: string; waits: unknown; update(dt: number): void };
  for (let n = 0; n < 200 && story.state !== 'carry'; n++) { const d = dialog as Events['dialog'] | null; if (d) w.bus.emit('dialog:choice', { id: d.choices.map((c) => c.id).find((id) => id !== 'again')! }); else if (story.waits) w.bus.emit('player:interact', { id: 'd2:jakob' }); story.update(0.1); w.today.update(0.1); }
  assert.equal(story.state, 'carry'); w.today.update(0.1); assert.ok(!w.shown.has('niko') && w.shown.has('brandstaetter'));
});
/** The afternoon has come to this scene. */
const scene = (w: ReturnType<typeof world>, state: string) => Object.defineProperty(w.today.story, 'state', { value: state, configurable: true });
test('in the afternoon nobody jumps, and the fire engine only leaves when it is not seen', () => {
  const w = world('winter'); w.today.start(); w.next(); w.next(); assert.ok(w.traffic.fire); w.puts.length = 0;
  Object.assign(w.player.pos, { x: 0, z: 120 }); w.player.yaw = 0; scene(w, 'carry'); w.today.update(0.1); assert.ok(w.traffic.fire && w.shown.has('brandstaetter'), 'he looks at it from 100 m');
  w.player.yaw = Math.PI; w.today.update(0); assert.ok(w.traffic.fire, 'not while the picture is dark'); w.today.update(0.1); assert.ok(!w.traffic.fire && !w.shown.has('brandstaetter'));
  for (const state of ['mount', 'cover', 'net', 'hat']) { scene(w, state); w.today.update(0.1); }
  for (const who of ['petek', 'toni']) assert.equal(w.puts.filter((p) => p === `${who} on`).length, 1, who);
});
test('an afternoon begun anew does not remember the scene of the one before', () => {
  const w = world('winter'); w.today.start('afternoon'); const { story } = w.today; Object.assign(w.player.pos, { x: 0, z: 120 }); w.player.yaw = Math.PI; scene(w, 'net'); w.today.update(0.1); assert.ok(!w.traffic.fire); Reflect.deleteProperty(story, 'state');
  scene(w, 'crew'); w.today.start('afternoon'); Object.assign(w.player.pos, { x: 0, z: 120 }); w.player.yaw = Math.PI; assert.ok(w.traffic.fire); w.puts.length = 0; w.traffic.fire = false; w.today.update(0.1); assert.ok(!w.traffic.fire, 'nobody is set up a second time'); assert.deepEqual(w.puts, []);
});
