// Day three, section 2, late morning: every combination of answers reaches the end, reads well and is remembered as it was played; and in the world nobody appears before the player's eyes. The rules all sections share: day3-whole.test.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import '../lang/node.ts';
import { createBus } from '../src/core/bus.ts';
import { climate, setClimate } from '../src/core/climate.ts';
import { AIR, CALL, DIALOGS, NAMES, NOTE, SAY, SENTENCES, TEXTS, WEAK } from '../src/story/day3-forenoon-content.ts';
import { ALL_SENTENCES, announcement, beatsOf, createForenoon, FORENOON_STATES, planOf, type ForenoonOwn, type Sentence } from '../src/story/day3-forenoon.ts';
import { memory3Of, type Loose3 } from '../src/story/day3-memory.ts';
import { areaAt } from '../src/world/day3-quarters.ts';
import { robe, sillsAround } from '../src/world/day3-forenoon-things.ts';
import { talkKey } from '../src/ui/talk-key.ts';
import { createDoors } from '../src/world/doors.ts';
import { createGame3, play3, type Game3, type Way3 } from './play-day3.ts';
import { city, terrain } from './real-map.ts';
import type { AsideLine, Events, RadioState } from '../src/core/events.ts';
registerHooks({ load: (url, context, next) => (url.includes('.css') ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(url, context)) });
const { before, createForenoonStage, DOOR, folkOf } = await import('../src/day3-forenoon-stage.ts');

/** What the player decides. */
type Plan = { season: 'winter' | 'summer'; operator?: 'free' | 'ham'; pair: [Sentence, Sentence]; fourth?: boolean; rumour?: 'quick' | 'slow'; nodes?: 'good' | 'medium' | 'poor'; plugs?: number; linden: 'honest' | 'guess'; walked: 'toni' | 'kofler'; easy?: boolean };
type Heard = { text: string; speaker?: string; aside: boolean; at: number; near: string | null };
const PAIRS: [Sentence, Sentence][] = ALL_SENTENCES.flatMap((a, i) => ALL_SENTENCES.slice(i + 1).map((b): [Sentence, Sentence] => [a, b]));
const spokenBy = new Map(Object.entries(SAY).map(([id, l]) => [l.text, id]));
function run(p: Plan, more: { way?: Way3; each?(g: Game3): void; until?: boolean } = {}) {
  const memory: Loose3 = { operator: p.operator ?? 'free', played: { two: true }, dawn: { plugs: p.plugs ?? 0 }, before: { rumour: p.rumour ?? 'quick', nodes: p.nodes ?? 'good' } }, heard: Heard[] = [], said: string[] = [], presses: number[] = []; let left = [...p.pair], fourth = !!p.fourth, now = 0, end: ReturnType<typeof memory3Of> | null = null;
  const pick = (id: string) => { const c = g.dialog!.choices, i = c.findIndex((e) => e.id === id); assert.ok(i >= 0, `${id} is not offered: ${c.map((e) => e.id)}`); return i / c.length + 0.001; };
  const g: Game3 = createGame3({ season: p.season, memory, ...more.way, roll: () => {
    if (!g.dialog || g.whole.part !== 'forenoon') return 0; /* the other sections are played too, by whoever takes the first answer */ const ids = g.dialog.choices.map((c) => c.id); now++; presses.push(heard.length);
    if (ids.includes('enough')) { if (fourth) { fourth = false; return pick(ids[1]); } return pick('enough'); } if (left.length && ids.includes(left[0])) return pick(left.shift()!);
    if (ids.includes('honest')) return pick(p.linden); if (ids.includes('kofler')) return pick(p.walked); if (ids.includes('ready')) return pick(p.easy ? 'ready' : 'ask'); return 0;
  } });
  const near = () => { for (const id of Object.keys(g.story.places)) { const was = { ...g.pos }, inside = g.world.inside; g.goTo(id); const same = g.pos.x === was.x && g.pos.z === was.z && g.world.inside === inside; Object.assign(g.pos, was); g.world.inside = inside; if (same) return id; } return null; };
  g.bus.on('aside:say', ({ lines }) => { for (const l of lines) if (g.whole.part === 'forenoon') heard.push({ text: l.text, speaker: l.speaker, aside: true, at: now, near: near() }); });
  g.bus.on('dialog', (d) => { if (g.whole.part === 'forenoon') for (const t of d.lines) heard.push({ text: t, speaker: d.speaker, aside: false, at: now, near: near() }); });
  g.bus.on('radio:state', (r) => { if (r.busy && r.text && said.at(-1) !== r.text) said.push(r.text); });
  g.bus.on('day3:end', ({ part }) => { if (part === 'forenoon') end = g.whole.sections.forenoon.result.memory; }); play3(g, { from: 'forenoon', each: more.each }); assert.ok(end, 'the section has ended');
  return { g, heard, said, end: end as ReturnType<typeof memory3Of>, ids: heard.map((h) => spokenBy.get(h.text) ?? h.text) };
}
const PLANS: Plan[] = (['winter', 'summer'] as const).flatMap((season) => PAIRS.flatMap((pair) => (['honest', 'guess'] as const).flatMap((linden) => (['toni', 'kofler'] as const).flatMap((walked) => (['good', 'medium', 'poor'] as const).flatMap((nodes) => ([[false, 'quick', 0, 'free'], [true, 'slow', 2, 'ham'], [false, 'slow', 0, 'ham'], [true, 'quick', 1, 'free']] as const).flatMap(([x, rumour, plugs, operator]) => [{ season, pair, linden, walked, nodes, fourth: x, easy: x, rumour, plugs, operator }]))))));

test('every combination reaches the end, and is remembered as it was played', () => {
  assert.equal(PLANS.length, 2 * 6 * 2 * 2 * 3 * 4); const all = new Set<string>();
  for (const p of PLANS) {
    const why = JSON.stringify(p), { end, ids, said } = run(p), m = end.forenoon; ids.forEach((id) => all.add(id));
    assert.deepEqual(ALL_SENTENCES.filter((k) => m[k]), ALL_SENTENCES.filter((k) => p.pair.includes(k)), why); assert.equal(m.linden, p.linden, why); assert.equal(m.walked, p.walked, why);
    const out = said.filter((t) => t.startsWith(CALL.begin)); assert.equal(out.length, 1, why); for (const k of ALL_SENTENCES) assert.equal(out[0].includes(SENTENCES[k][p.season]), p.pair.includes(k), why);
    const has = (id: string, is: boolean) => assert.equal(ids.includes(id), is, `${id}: ${why}`);
    has('d3-say-four', !!p.fourth); has('d3-echo-doubt', p.rumour === 'slow'); has('d3m-petek-ask', !!p.easy); has('d3m-kofler-poor', p.nodes === 'poor'); has('d3m-kofler-0', p.nodes !== 'poor'); has('d3m-linden-h2', p.linden === 'honest'); has('d3m-linden-g2', p.linden === 'guess');
    has('d3m-toni-0', p.walked === 'toni'); has('d3m-walk-toni', p.walked === 'toni'); for (const id of ['d3m-kofler-1', 'd3m-toni-cross', 'd3m-walk-kofler', TEXTS.ladle.text]) has(id, p.walked === 'kofler'); has(DIALOGS.minePlug.lines[2], !!p.plugs);
    assert.equal(new Set(ids.filter((i) => SAY[i])).size, ids.filter((i) => SAY[i]).length, `nothing is said twice: ${why}`);
  }
  for (const id of Object.keys(SAY)) assert.ok(all.has(id), `${id} is never heard`); for (const [k, t] of Object.entries(TEXTS)) assert.ok(all.has(t.text), `${k} is never read`);
});
test('the announcement reads well in every pair, in both languages', async () => {
  const en: typeof import('../src/story/day3-forenoon-content.ts') = await import('../src/story/day3-forenoon-content.ts?lang=en' as string);
  for (const season of ['winter', 'summer'] as const) { setClimate(season); for (const pair of PAIRS) { const t = announcement(pair); assert.match(t, /^„An alle von Funkbrücke 7\. [^„“]+“$/); assert.equal(t.split(/[.:!] /).length, 6, t); assert.equal(announcement([pair[1], pair[0]]), t, 'the order of choosing does not matter'); } }
  assert.match(en.CALL.begin, /^“To everyone/); assert.notEqual(en.NOTE.fixed, NOTE.fixed);
});
const usual: Plan = { season: 'winter', pair: ['heat', 'lamp'], linden: 'honest', walked: 'toni' };
test('the order of the script, at most ten spoken lines before the player does something, and who speaks in person speaks only to somebody beside him', () => {
  for (const p of [usual, { ...usual, linden: 'guess', walked: 'kofler', easy: true, fourth: true, rumour: 'slow', nodes: 'poor', plugs: 3 } as Plan]) {
    const { heard } = run(p, { way: { strays: true, clumsy: true } }), order = heard.map((h) => spokenBy.get(h.text)).filter((x) => !!x) as string[], script = Object.keys(SAY); let row = 0, last = -1;
    for (const h of heard) { const id = spokenBy.get(h.text); if (h.at !== last) { row = 0; last = h.at; } if (!id) continue; assert.ok(++row <= 10, h.text); if (!SAY[id].radio) assert.ok(h.near && ['hall', 'desk', 'kitchen', 'door', 'yard'].includes(h.near), `${id} is said to nobody`); }
    assert.deepEqual(order, [...order].sort((a, b) => script.indexOf(a) - script.indexOf(b)));
  }
  for (const l of Object.values(SAY)) assert.ok(l.radio ? AIR[l.who] ?? l.who === 'air1' : NAMES[l.who], l.who);
});
test('a call from the radio sets the right device, and too far away nobody calls', () => {
  const g = createGame3({ memory: { operator: 'ham' } }); g.whole.start('forenoon', memory3Of({ operator: 'ham' })); const go = (n: number) => { for (let i = 0; i < n; i++) { if (g.story.awaits) g.goTo(g.story.awaits); if (g.story.waitsAt) g.goTo(g.story.waitsAt); if (g.dialog) return; g.tick(0.5); } };
  go(20); assert.equal(g.dialog!.lines[0], DIALOGS.talk.lines[0]); g.bus.emit('radio:mode', { mode: 'cb' }); g.world.signal = 0; g.bus.emit('dialog:choice', { id: 'ok' }); g.bus.emit('radio:mode', { mode: 'cb' }); g.tick(5); assert.equal(g.dialog, null); assert.match(g.goals.at(-1)!, /nur Rauschen/); g.world.signal = 1; g.tick(1); assert.equal(g.dialog!.speaker, DIALOGS.lift.speaker); assert.equal(g.radio.mode, 'pmr');
});
test('she calls too early, whether the player presses the key or not', () => {
  for (const presses of [true, false]) {
    let seen = ''; const { said } = run(usual, { each(g) { if (g.story.state !== 'forenoon-again' || presses) return; for (let i = 0; i < 40 && g.story.state === 'forenoon-again'; i++) g.tick(0.5); seen = g.story.state; } }); assert.equal(said.some((t) => t.startsWith('„Lindenviertel von')), presses); if (!presses) assert.equal(seen, 'forenoon-early');
  }
});
test('who speaks himself says the announcement in his own words, whoever does not holds the key as always', () => {
  for (const speaks of [true, false]) {
    const g = createGame3(), bus = createBus(), said: string[] = []; g.whole.start('forenoon', memory3Of()); const save = (g.save().story as unknown) as { state: string }; save.state = 'forenoon-tell'; let radio: RadioState = null!; bus.on('radio:state', (r) => { radio = r; if (r.busy && r.text) said.push(r.text); });
    const story = createForenoon({ bus, route: () => ({ ok: true, weakest: 1 }), playerPos: () => ({ x: 0, z: 0, yaw: 0 }), inside: () => true, spot: () => ({ x: 0, z: 0 }), signal: () => 1, speaks: () => speaks }); assert.ok(story.restore(save as never)); const go = (n: number) => { for (let i = 0; i < n * 10; i++) story.update(0.1); };
    go(1); assert.equal(!!radio.speak, speaks); assert.equal(radio.say, speaks ? 'd3m-announce' : undefined);
    if (speaks) { bus.emit('speech:on', { on: true }); go(2); assert.equal(story.state, 'forenoon-tell', 'as long as he speaks'); bus.emit('speech:on', { on: false }); bus.emit('speech:heard', { heard: null, said: { id: 'd3m-announce', parts: { cooker: 'off', cloth: 'white' } } }); } else bus.emit('radio:call', {});
    go(9); assert.notEqual(story.state, 'forenoon-tell', `speaks: ${speaks}`); assert.equal(said.some((t) => t.startsWith(CALL.begin)), !speaks); story.dispose();
  }
});
/** What has been heard since the last look. */
const ears = new WeakMap<Game3, string[]>();
function listen(g: Game3) { let l = ears.get(g); if (!l) { const fresh: string[] = []; ears.set(g, l = fresh); g.bus.on('aside:say', ({ lines }) => { fresh.push(...lines.map((x) => x.text)); }); g.bus.on('dialog', (d) => { fresh.push(...d.lines); }); } return l.splice(0); }
/** The answers of a plan, for a game that begins in the middle. */
function choose(g: Game3, p: { pair: Sentence[]; linden: string; walked: string }) { if (!g.dialog || g.whole.part !== 'forenoon') return 0; const c = g.dialog.choices, want = [p.pair[0], p.linden, p.walked, 'water', 'ready'], i = c.findIndex((e) => (e.id === 'water' ? c.some((x) => x.id === 'enough') && !p.pair.length : want.includes(e.id))); if (c[i] && c[i].id === p.pair[0]) p.pair.shift(); return Math.max(0, i) / c.length + 0.001; }
test('a reload in the middle of every step leaves out no line and changes no answer', () => {
  const p: Plan = { ...usual, fourth: true, linden: 'guess', walked: 'kofler', rumour: 'slow', easy: true, nodes: 'poor' }, whole = run(p), all = Object.keys(SAY).filter((k) => whole.ids.includes(k)), sofar = new Set<string>(), saves: { before: Set<string>; s: ReturnType<Game3['save']>; pos: { x: number; z: number }; inside: boolean }[] = []; run(p, { each(g) { for (const t of listen(g)) sofar.add(t); if (g.whole.part === 'forenoon' && !g.whole.turning) saves.push({ before: new Set(sofar), s: g.save(), pos: { ...g.pos }, inside: g.world.inside }); } }); assert.ok(saves.length > 60);
  const states = new Set(saves.map(({ s }) => (s.story as { state: string }).state)); assert.deepEqual([...states], [...FORENOON_STATES]);
  for (const [i, { before: known, s, pos, inside }] of saves.entries()) { const left = { ...p, pair: p.pair.filter((k) => !(s.story as unknown as { own: ForenoonOwn }).own.chosen.includes(k)) }, texts: string[] = []; let end: ReturnType<typeof memory3Of> | null = null; const g: Game3 = createGame3({ season: i % 2 ? 'winter' : 'summer', roll: () => choose(g, left) }); Object.assign(g.pos, pos); g.world.inside = inside; g.bus.on('aside:say', ({ lines }) => { if (g.whole.part === 'forenoon') texts.push(...lines.map((l) => l.text)); }); g.bus.on('dialog', (d) => { if (g.whole.part === 'forenoon') texts.push(...d.lines); }); g.bus.on('day3:end', ({ part }) => { if (part === 'forenoon') end = g.whole.sections.forenoon.result.memory; }); play3(g, { save: s }); assert.equal(g.ends, 1); assert.deepEqual((end as unknown as typeof whole.end).forenoon, whole.end.forenoon);
    const again = new Set(texts.map((t) => spokenBy.get(t))); assert.deepEqual(all.filter((k) => !known.has(SAY[k].text) && !again.has(k)), [], `after ${(s.story as { state: string }).state}`); }
  const bad = saves[20].s; (bad.story as { own: unknown }).own = { done: 7, chosen: 'x' }; const g = createGame3(); assert.ok(g.whole.restore(bad)); assert.equal(g.story.state, 'forenoon-low', 'a broken save begins the section again');
});
test('Vera\'s plan says only what somebody has reported', () => {
  const own = (done: string[]): ForenoonOwn => ({ done, chosen: [], settled: true, four: false, easy: false, grips: 2, knocked: false }); assert.equal(planOf('forenoon-note', own([])), null);
  assert.deepEqual(planOf('forenoon-call', own([])), { spital: 'open', linden: 'open', sonnwend: 'open', west: 'open', mitte: 'last' }); assert.equal(planOf('forenoon-call', own(['fine']))!.sonnwend, 'fine'); assert.equal(planOf('forenoon-call', own(['westPoor']))!.west, 'notYet'); assert.equal(planOf('forenoon-early', own(['static']))!.linden, 'silent'); assert.equal(planOf('forenoon-light', own(['spital-lit']))!.spital, 'power');
  const m = memory3Of(); for (const s of FORENOON_STATES) for (const nodes of ['good', 'poor'] as const) { m.before.nodes = nodes; const names = beatsOf(s, own([]), m).map((b) => ('say' in b ? b.say : 'ask' in b ? b.ask : b.on)); assert.equal(new Set(names).size, names.length); }
});
test('how long it takes at reading speed', () => {
  // the formula of the script: 0.7 s and 66 ms per letter for each line, 3.5 s for each choice between several answers
  const time = (p: Plan) => { const { heard, g } = run(p); void g; const said = heard.reduce((s, h) => s + 0.7 + h.text.length * 0.066, 0); return (said + 3.5 * (5 + (p.easy ? 1 : 0)) + 100) / 60; }, a = time(usual), b = time({ ...usual, linden: 'guess', walked: 'kofler', easy: true, fourth: true, rumour: 'slow', nodes: 'poor', plugs: 3 });
  console.log(`   usual ${a.toFixed(2)} min, long ${b.toFixed(2)} min`); assert.ok(a < 8 && b < 9.2, `${a} ${b}`);
});

// ---- in the world ----
test('the door in the Lindenviertel is a real one, and there is room in front of it', () => {
  const doors = createDoors({ quality: { name: 'high' }, scene: { add() {} }, bus: { emit() {} } } as never, terrain as never, city as never); doors.update(DOOR); const d = doors.list[0]; assert.ok(Math.hypot(d.x - DOOR.x, d.z - DOOR.z) < 0.2, JSON.stringify(d)); assert.ok(Math.abs(d.nx - DOOR.nx) + Math.abs(d.nz - DOOR.nz) < 0.01); assert.notEqual(d.cls, 2);
  assert.equal(areaAt(DOOR.x, DOOR.z), 'linden'); for (const [out, side] of [[1.3, 0], [3.2, -0.6], [1.6, 1.7], [0.75, 0]]) { const q = before(out, side); assert.ok(!city.buildingAt(q.x, q.z), `${out} ${side}`); assert.ok(Math.abs(terrain.heightAt(q.x, q.z) - terrain.heightAt(DOOR.x, DOOR.z)) < 0.6); }
});
test('cloths hang on outer walls, a few opposite, two at the door, hundreds in the end', () => {
  const yard = { x: -1354, z: -34 }, all = sillsAround(city, yard, 260, 0.34, 420), few = sillsAround(city, yard, 90, 0.12, 8); assert.ok(all.length > 200, `${all.length}`); assert.ok(few.length > 2, `${few.length}`); for (const s of all) { assert.ok(!city.buildingAt(s.x + s.nx * 0.3, s.z + s.nz * 0.3)); assert.ok(s.y > terrain.heightAt(s.x, s.z) - 1); }
  assert.deepEqual(all, sillsAround(city, yard, 260, 0.34, 420), 'the same every time'); assert.ok(sillsAround(city, DOOR, 22, 1, 40).filter((s) => s.nx * DOOR.nx + s.nz * DOOR.nz > 0.9).length >= 2);
});

/** The stage with people who walk, a player who looks where he goes, and a picture that goes dark. Site coordinates are world coordinates, the house lies at z < 0. */
function world(memory: Loose3, season: 'winter' | 'summer') {
  setClimate(season); climate.start = 8 * 60; const bus = createBus(), log: string[] = [], folk = new Map<string, { x: number; z: number; room: boolean; to?: { x: number; z: number; then?: () => void } }>(), blamed: string[] = []; let dark = 0, change: (() => void) | null = null, dialog: Events['dialog'] | null = null, radio: RadioState = null!, line: AsideLine[] = [], over = false, lineFor = 0; const power: string[] = [];
  const nothing: unknown = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nothing), apply: () => nothing, set: () => true }), player = { pos: { x: 0, y: 0, z: 0 }, yaw: 0, place(x: number, z: number, yaw: number) { Object.assign(player.pos, { x, z }); player.yaw = yaw; } };
  const site = { get inside() { return player.pos.z < 0 && player.pos.x > -30 ? 1 : 0; }, get view() { return { rooms: site.inside > 0, outdoors: !site.inside }; }, world: (x: number, z: number) => ({ x, z }), local: (x: number, z: number) => ({ x, z }), front: { x: 0, z: 9 }, door: { x: 0, z: 0 }, yaw: 0, lamp: nothing, placeNode() {}, growNode() {}, nodeState() {} };
  const visible = (q: { x: number; z: number }) => { if (dark > 0.45) return false; const dx = q.x - player.pos.x, dz = q.z - player.pos.z, d = Math.hypot(dx, dz), room = q.z < 0 && q.x > -30; return room === site.inside > 0 && d < 90 && (d < 1.5 || (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d > 0.3); };
  const people = { spawn(s: { id: string; x: number; z: number; room?: unknown }) { if (visible(s)) blamed.push(`${s.id} appears in ${stage.story.state}`); folk.set(s.id, { x: s.x, z: s.z, room: !!s.room }); }, remove(id: string) { const f = folk.get(id); if (f && visible(f)) blamed.push(`${id} vanishes in ${stage.story.state}`); folk.delete(id); }, walkTo(id: string, x: number, z: number, then?: () => void) { folk.get(id)!.to = { x, z, then }; }, face() {}, setAway() {}, setHidden() {}, lookAt() {}, position: (id: string) => folk.get(id) };
  const p = { power: { set: (q: string, w: string, s: number) => { const e = `${q} ${w} ${s}`; if (power.at(-1) !== e) power.push(e); }, now: (q: string) => (power.some((e) => e.startsWith(`${q} on`)) ? 'on' : 'off'), restore() {} }, more: null, bus, site, people, life: { knows() {}, stands() {} }, player, net: { link: () => ({ quality: 1 }), route: () => ({ ok: true, weakest: 1 }), addNode() {}, removeNode() {} }, sky: { ask() {} }, stage: { glow() {}, update() {} }, audio: { setNoise() {}, squelch() {} }, asides: { get busy() { return lineFor > 0; }, now: null, update() {} }, heightAt: () => 0, body() {}, speaks: () => false, blocked: () => dark > 0 || !!dialog, fade(text: string, does: () => void) { log.push(text); assert.equal(dark, 0, 'one black picture at a time'); dark = 1.35; change = does; } };
  const stage = createForenoonStage(p as never); bus.on('dialog', (d) => { dialog = d; }); bus.on('dialog:close', () => { dialog = null; }); bus.on('radio:state', (r) => { radio = r; }); bus.on('aside:say', ({ lines }) => { line.push(...lines); lineFor += lines.length; }); bus.on('day3:end', () => { over = true; });
  const go = (q: { x: number; z: number }) => { const dx = q.x - player.pos.x, dz = q.z - player.pos.z, d = Math.hypot(dx, dz); if (d < 1) return; player.yaw = Math.atan2(-dx, -dz); const s = Math.min(d, 0.45); player.pos.x += dx / d * s; player.pos.z += dz / d * s; };
  function step(answer: (d: Events['dialog']) => string) {
    const dt = 0.1, black = dark > 0; if (black) { dark = Math.max(0, dark - dt); if (dark <= 0.9 && change) { const c = change; change = null; dark = Math.max(dark, 0.5); c(); } }
    lineFor = Math.max(0, lineFor - dt); for (const f of [...folk.values()]) if (f.to) { const dx = f.to.x - f.x, dz = f.to.z - f.z, d = Math.hypot(dx, dz); if (d < 0.2) { const { then } = f.to; f.to = undefined; then?.(); } else { f.x += dx / d * 0.14; f.z += dz / d * 0.14; } }
    if (!black && !dialog) { const at = stage.story as unknown as { waitsAt: string | null; awaits: string | null; places: Record<string, unknown> }, to = at.waitsAt ?? at.awaits ?? stage.story.job?.at, spot = to && SPOTS[to]; if (spot && !['forenoon-way', 'forenoon-back'].includes(stage.story.state)) go(spot); else if (stage.story.job) bus.emit('player:interact', { id: 'd3:work' }); if (stage.story.job && spot) bus.emit('player:interact', { id: 'd3:work' }); if (stage.story.key && !radio.busy && talkKey(radio)) bus.emit('radio:call', {}); }
    if (dialog && !black) bus.emit('dialog:choice', { id: answer(dialog) }); if (!black) stage.story.update(dt); stage.update(black ? 0 : dt);
  }
  const SPOTS: Record<string, { x: number; z: number }> = { hall: { x: 0.9, z: -2.7 }, desk: { x: 2.2, z: -3.5 }, kitchen: { x: -5, z: -4.6 }, door: before(1.3), yard: { x: 1.2, z: 9.4 } };
  return { stage, folk, blamed, log, power, player, step, start: () => { dark = 1; stage.start(memory3Of(memory), null); }, get over() { return over; }, get dark() { return dark; } };
}
for (const walked of ['toni', 'kofler'] as const) test(`in the world with ${walked}: nobody appears or vanishes before the player's eyes, and the light follows the story`, () => {
  const linden = walked === 'toni' ? 'guess' : 'honest', w = world({ before: { nodes: 'good' } }, walked === 'toni' ? 'winter' : 'summer'); w.start(); const seen = new Set<string>(); let n = 0;
  const answer = (d: Events['dialog']) => (d.choices.some((c) => c.id === 'honest') ? linden : d.choices.some((c) => c.id === 'kofler') ? walked : d.choices[0].id);
  while (!w.over && n++ < 9000) { w.step(answer); for (const id of w.folk.keys()) seen.add(id); } assert.ok(w.over, `stuck in ${w.stage.story.state}`);
  assert.deepEqual(w.blamed, []); assert.deepEqual([...seen].sort(), ['brandstaetter', 'gerti', 'girl', 'jakob-out', 'kofler', 'neighbour', 'stromberger', 'toni']); assert.deepEqual(w.log, ['Im Lindenviertel', 'Die Tür geht auf', 'Zurück beim Leuchtturm']);
  assert.deepEqual(w.power, linden === 'guess' ? ['spital on 6', 'linden tooMuch 5', 'spital on 6'] : ['spital on 6']); w.stage.leave(); assert.equal(w.folk.size, 0);
});
test('everybody has room to stand', () => {
  const own: ForenoonOwn = { done: [], chosen: [], settled: true, four: false, easy: false, grips: 0, knocked: true };
  for (const s of FORENOON_STATES) { const at = Object.values(folkOf(s, own, { walked: 'toni' })).map((w) => (w!.on ? { x: w!.on.x, z: w!.on.z } : { x: w!.at![0], z: w!.at![1] })); at.forEach((a, i) => at.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.7, s))); for (const a of at) assert.ok(Math.hypot(a.x - 2.2, a.z + 3.5) > 0.8 && Math.hypot(a.x - 0.9, a.z + 2.7) > 0.8 || s === 'forenoon-door', `${s}: where the player stands`); }
});
test('what the player reports early is what he has just heard: the west only when it has answered', () => {
  for (const [nodes, id] of [['poor', 'early'], ['medium', 'earlyWest'], ['good', 'earlyWest']] as const) assert.deepEqual(beatsOf('forenoon-early', { done: [], chosen: [], settled: false, four: false, easy: false, grips: 0, knocked: false }, memory3Of({ before: { nodes } }))[0], { ask: id, at: 'air' });
  assert.ok(!DIALOGS.early.choices[0].label.includes('Weststadt')); assert.ok(DIALOGS.earlyWest.choices[0].label.includes('Weststadt'));
});
test('out of reach before a call: the goal says so', () => {
  const g = createGame3(); let seen = false; try { play3(g, { from: 'forenoon', each: (e) => { if (e.story.state !== 'forenoon-tell' || seen) return; seen = true; e.world.signal = 0; e.tick(1); assert.equal(e.goals.at(-1), WEAK); e.world.signal = 1; e.tick(1); assert.notEqual(e.goals.at(-1), WEAK); throw new Error('enough'); } }); } catch (e) { if ((e as Error).message !== 'enough') throw e; } assert.ok(seen);
});
test('the bathrobe goes round the figure from the hips to below the knee; the girl has her back to the hall, with the table before her', () => {
  const g = robe().geometry; g.computeBoundingBox(); const b = g.boundingBox!; assert.ok(b.max.y > 1.05 && b.min.y < 0.45 && b.min.z < -0.15 && b.max.z > 0.2 && b.max.x > 0.21);
  const s = folkOf('forenoon-low', { done: [] } as unknown as ForenoonOwn, { walked: 'toni' }).girl!; assert.ok(s.to![1] < s.at![1]); assert.ok(s.at![1] + 5.225 < 0.4, 'nobody fits between her and the table');
});
