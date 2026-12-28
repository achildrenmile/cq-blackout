import test from 'node:test';
import assert from 'node:assert/strict';
import type { Season, StoryState } from '../src/core/events.ts';
import type { Burst } from '../src/core/weather.ts';
import { SEASONS, setClimate } from '../src/core/climate.ts';
import { air, createWeather } from '../src/core/weather.ts';
import { createRng } from '../src/core/rng.ts';
import { INCIDENTS, byGerti, createIncidents, weatherLine, type IncidentId } from '../src/story/incidents.ts';
import { REPORTS } from '../src/story/seasons.ts';
import { createAsides } from '../src/story/asides.ts';
import { createBus } from '../src/core/bus.ts';
import { createVoice } from '../src/audio/voice.ts';
import { voiceLines } from '../src/audio/voice-lines.ts';
import * as content from '../src/story/day1-content.ts';

const run = (season: string | null | undefined, weather: string | null | undefined, { place = {}, seconds = 4000, seed = 3, state = 'climb' as StoryState } = {}) => {
  setClimate(season, weather); const said: string[] = [], seen = [], spells: unknown[] = [], w = { outdoors: true, onHill: false, wayAhead: 200, powered: true, fromHouse: 20, busy: false, ...place };
  const i = createIncidents({ random: createRng(seed), world: () => w, act: { ahead: () => true, say: (t) => said.push(t), weather: (x, s) => spells.push([x, s]), branch: () => { seen.push('branch'); return true; }, outage: () => seen.push('outage') } });
  let last = null; for (let t = 0; t < seconds; t += 0.5) { i.update(0.5, state); if (i.now && i.now !== last) seen.push(i.now); last = i.now; } setClimate(); return { said, seen: new Set(seen), order: seen, spells };
};

test('every season has its own troubles, and all of them come', () => {
  for (const s of Object.keys(SEASONS) as Season[]) { const { seen } = run(s, 'live'); assert.deepEqual([...seen].sort(), Object.keys(INCIDENTS).filter((k) => !INCIDENTS[k as IncidentId].story && INCIDENTS[k as IncidentId].seasons.includes(s)).sort(), s); }
  assert.ok(!INCIDENTS.hail.seasons.includes('winter')); assert.deepEqual(INCIDENTS.blizzard.seasons, ['winter']); assert.ok(!INCIDENTS.fogbank.seasons.includes('summer'));
});

test('two games are not the same', () => { const a = run('summer', 'live', { seed: 1 }).order.slice(0, 5).join(), others = [2, 3, 4, 5].map((seed) => run('summer', 'live', { seed }).order.slice(0, 5).join()); assert.ok(others.some((o) => o !== a)); });

test('a chosen clear night stays clear, a chosen storm may bring hail', () => {
  assert.equal(run('summer', 'clear').spells.length, 0); assert.ok(run('summer', 'storm').seen.has('hail')); assert.equal(run('winter', 'fog').spells.length, 0);
});

test('nothing happens in the opening, at the end, during a dialog or where it makes no sense', () => {
  for (const state of ['intro', 'compose', 'send1', 'done'] as const) assert.equal(run('winter', 'live', { state }).said.length, 0, state);
  assert.equal(run('winter', 'live', { place: { busy: true } }).said.length, 0);
  const inside = run('winter', 'live', { place: { outdoors: false, wayAhead: 0, powered: false } }).seen; assert.ok(!inside.has('branch') && !inside.has('outage'));
});

test('an incident takes over the weather and gives it back', () => {
  setClimate('summer', 'wet'); const w = createWeather({ random: createRng(1) }), go = (s: number) => { for (let i = 0; i < s * 10; i++) w.update(0.1); };
  w.burst(INCIDENTS.hail as Burst, 40); go(15); assert.ok(air.hail === 1 && air.thunder === 1); assert.equal(w.label, 'Hagel'); go(30); assert.ok(air.hail < 0.1); go(60); assert.deepEqual([air.thunder, air.hail], [0, 0]); assert.equal(w.label, 'Regen');
  w.burst(INCIDENTS.hail as Burst, 40); go(5); w.settle('clear'); assert.equal(air.hail, 0); setClimate();
});

test('a storm announces itself: first only the wind rises, and the temperature follows slowly', () => {
  setClimate('winter', 'live'); const w = createWeather({ random: createRng(2) }), said: string[] = [], place = { outdoors: true, onHill: false, wayAhead: 0, powered: false, fromHouse: 90, busy: false };
  const i = createIncidents({ random: createRng(3), world: () => place, act: { ahead: () => true, say: (t) => said.push(t), weather: (x, s) => w.burst(x, s), branch: () => false, outage: () => {} } }), go = (s: number) => { for (let k = 0; k < s * 10; k++) { w.update(0.1); i.update(0.1, 'climb'); } };
  w.settle('clear'); const { wind, temp } = air; assert.ok(i.begin('blizzard')); go(40); assert.equal(said.length, 1); assert.ok(air.wind > wind + 0.5); assert.ok(air.fall === 0 && air.fog === 0); assert.equal(w.label, 'Klar');
  go(25); assert.match(said[1], /Schneesturm!/); assert.ok(air.fall > 0.9); assert.equal(w.label, 'Schneesturm'); assert.ok(Math.abs(air.temp - temp) < 1.5); setClimate();
});

// The weather over the radio: the real list of lines, the real voice.ts and asides.ts, and a sound that ends when finish() is called.
const LINES = voiceLines(content), HAIL = INCIDENTS.hail.start;
function overAir() {
  const bus = createBus(), g = { blocked: false, contact: false, other: false }, said: string[] = [], shown: string[] = []; let end: ((ok: boolean) => void) | null = null;
  const audio = { hush() { end?.(false); end = null; }, async say(data: Promise<unknown>, { radio }: { radio?: boolean }) { audio.hush(); const id = await data; assert.equal(end, null, 'one voice at a time'); said.push(`${id}${radio ? ' radio' : ''}`); return new Promise<boolean>((r) => { end = r; }); } };
  const voice = createVoice(bus, audio as unknown as Parameters<typeof createVoice>[1], { lines: LINES, load: (async (id: string) => id) as unknown as (id: string) => Promise<ArrayBuffer> });
  const asides = createAsides({ bus, hold: () => g.contact, say: (text, quality) => voice.line(text, { quality }), stop: () => voice.stop(), speaking: () => g.other || !!end, blocked: () => g.blocked }); bus.on('aside', (a) => shown.push(a.text ?? '-'));
  return { bus, g, said, shown, asides, tell: (text: string) => bus.emit('aside:say', { lines: [weatherLine(text)!] }), get speaking() { return !!end; }, finish() { end?.(true); end = null; }, async run(s: number) { for (let i = 0; i < s * 10; i++) { asides.update(0.1); for (let k = 0; k < 6; k++) await null; } } };
}

test('everything Gerti says about the weather has a recording over the radio, notes without a person have none', () => {
  const all = [...Object.values(INCIDENTS).flatMap((i) => [i.warn, i.start, i.hill, (i as { end?: string }).end]), ...Object.values(REPORTS)].filter((t) => t !== undefined);
  const hers = all.filter((t) => t.includes('Gerti')); assert.equal(hers.length, 24);
  for (const t of hers) { const l = LINES.find((e) => e.text === weatherLine(t)!.text); assert.ok(l?.radio && l.voice === 'gerti' && !l.pending, t); }
  for (const t of all.filter((e) => !hers.includes(e))) { assert.equal(weatherLine(t), null); assert.ok(!LINES.some((l) => l.text === t)); }
  assert.equal(byGerti('Gerti: “Hail!”'), 'Hail!'); // the quotation marks of the English text
});

test('a weather line is heard over the radio, and its text stands there as long as she speaks', async () => {
  const t = overAir(); t.tell(HAIL); await t.run(20); assert.deepEqual(t.said, ['weather-hail-start radio']); assert.deepEqual(t.shown, ['Hagel! Stell dich unter, wenn du kannst.']);
  t.finish(); await t.run(1); assert.equal(t.shown.at(-1), '-');
});

test('it waits for another voice and for a dialog, and does not come after the storm', async () => {
  const t = overAir(); t.g.other = true; t.tell(HAIL); await t.run(5); assert.deepEqual(t.said, []); t.g.other = false; await t.run(1); assert.equal(t.said.length, 1);
  const d = overAir(); d.g.blocked = true; d.tell(HAIL); await d.run(5); d.g.blocked = false; await d.run(2); assert.equal(d.said.length, 1);
  const late = overAir(); late.g.blocked = true; late.tell(HAIL); await late.run(30); late.g.blocked = false; await late.run(5); assert.deepEqual(late.said, []); assert.deepEqual(late.shown, []);
});

test('nobody talks into a radio contact: she waits, and if it lasts, her words are only read', async () => {
  const t = overAir(); t.g.contact = true; t.tell(HAIL); await t.run(8); assert.deepEqual(t.shown, []); t.g.contact = false; await t.run(1); assert.equal(t.said.length, 1);
  const long = overAir(); long.g.contact = true; long.tell(HAIL); await long.run(15); assert.deepEqual(long.said, []); assert.equal(long.asides.now?.signal, false); await long.run(10); assert.deepEqual(long.shown, ['Hagel! Stell dich unter, wenn du kannst.', '-']);
});

test('pause, the talk key, a dialog and the end stop her', async () => {
  for (const stop of [['ui:pause', { on: true }], ['radio:ptt', { on: true }], ['dialog:line', { text: 'x' }], ['end', {}]] as const) { const t = overAir(); t.tell(HAIL); await t.run(1); assert.ok(t.speaking); (t.bus.emit as (type: string, data: unknown) => void)(stop[0], stop[1]); assert.ok(!t.speaking, stop[0]); }
});

test('walking away from a meeting ends the meeting, not the weather', async () => {
  const t = overAir(); t.bus.emit('aside:say', { lines: [{ text: 'Hallo?', quiet: true }] }); t.tell(HAIL); t.asides.clear(); await t.run(1); assert.deepEqual(t.said, ['weather-hail-start radio']); t.asides.clear(); assert.ok(t.asides.now); t.bus.emit('ui:restart', {}); assert.equal(t.asides.now, null);
});
