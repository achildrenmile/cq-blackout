import test from 'node:test';
import assert from 'node:assert/strict';
import { LIVE, SEASONS, STATES, WEATHER, blackoutTime, climate, setClimate, weatherChoices, type WeatherKind } from '../src/core/climate.ts';
import { air, createWeather, wetness } from '../src/core/weather.ts';
import type { Season, WeatherId } from '../src/core/events.ts';
import { SWAPS, dress, report } from '../src/story/seasons.ts';
import * as day1 from '../src/story/day1-content.ts';
import { DOORS, TALK } from '../src/world/talk.ts';
import { voiceLines } from '../src/audio/voice-lines.ts';
import { createRng } from '../src/core/rng.ts';

test('unknown and impossible choices fall back to changing weather', () => {
  setClimate('monsoon', undefined); assert.deepEqual([climate.season, climate.weather, climate.snow], ['winter', LIVE, true]); assert.equal(blackoutTime(), '16:35');
  for (const [s, w] of [['summer', 'fog'], ['winter', 'storm'], ['summer', 'heavy'], ['spring', 'cloudy'], ['autumn', 'toString']]) assert.equal(setClimate(s, w).weather, LIVE, `${s} ${w}`);
  assert.equal(setClimate('toString').season, 'winter');
});

test('only weather that occurs in Auenbruck', () => {
  const has = (s: Season) => Object.keys(WEATHER[s]);
  assert.ok(!has('summer').includes('fog')); assert.ok(!has('winter').includes('storm')); assert.ok(has('autumn').includes('fog'));
  for (const s of Object.keys(SEASONS) as Season[]) {
    if (s !== 'winter') assert.ok(!has(s).includes('heavy'));
    for (const [id, w] of Object.entries(WEATHER[s]) as [WeatherId, WeatherKind][]) { assert.ok(STATES[id]); for (const n of Object.keys(w.next) as WeatherId[]) assert.ok(WEATHER[s][n], `${s}: ${id} -> ${n}`); assert.equal(w.temp > 1, s !== 'winter', `${s} ${id}`); }
    assert.equal(weatherChoices(s)[0][0], LIVE);
  }
});

test('changing weather visits storms, moves smoothly and follows the temperature', () => {
  for (const s of Object.keys(SEASONS) as Season[]) {
    setClimate(s, LIVE); const seen = new Set(), w = createWeather({ random: createRng(5), onChange: (e) => seen.add(e.to) }); seen.add(w.state); let last = { ...air };
    for (let i = 0; i < 4 * 3600 * 2; i++) { w.update(0.5); for (const k of ['cloud', 'fall', 'fog', 'wind', 'wet'] as const) { assert.ok(air[k] >= 0 && air[k] <= 1); assert.ok(Math.abs(air[k] - last[k]) < 0.03, `${s} ${k} jumps`); } assert.ok(Math.abs(air.temp - last.temp) < 0.3); last = { ...air }; }
    assert.deepEqual([...seen].sort(), Object.keys(WEATHER[s]).sort(), s);
    if (s === 'winter') assert.equal(wetness.value, 0);
  }
  setClimate();
});

test('chosen weather stays, and nothing turns while the game waits', () => {
  setClimate('summer', 'storm'); let w = createWeather({ random: createRng(1) }); for (let i = 0; i < 4000; i++) w.update(0.5); assert.equal(w.state, 'storm'); assert.equal(w.temperature, 16);
  setClimate('summer', LIVE); w = createWeather({ random: createRng(1) }); const s = w.state; for (let i = 0; i < 4000; i++) w.update(0.5, false); assert.equal(w.state, s); setClimate();
});

test('Gerti warns on the hill', () => {
  assert.match(report({ from: 'cloudy', to: 'storm' }, 'summer', true)!, /hinunter/); assert.doesNotMatch(report({ from: 'cloudy', to: 'storm' }, 'summer', false)!, /hinunter/);
  assert.equal(report({ from: 'clear', to: 'cloudy' }, 'summer'), null);
});

const all = () => structuredClone({ dialogs: day1.DIALOGS, requests: day1.REQUESTS, summary: day1.SUMMARY, closing: day1.CLOSING, TALK, DOORS });
const texts = (o: unknown): string[] => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(texts) : []);

test('every winter sentence still exists and is replaced in its seasons', () => {
  const base = texts(all());
  for (const s of SWAPS) assert.ok(base.includes(s.from), s.from);
  for (const season of Object.keys(SEASONS) as Season[]) {
    const data = all(); dress(data, season); const now = texts(data);
    for (const s of SWAPS) assert.equal(now.includes(s.from), s.except.includes(season), `${season}: ${s.from}`);
  }
  const summer = all(); dress(summer, 'summer'); for (const t of texts(summer)) assert.doesNotMatch(t, /Decke|durchgefroren|acht Grad|glatt/);
});

test('nobody talks as if the power had been gone for hours: it is 45 minutes when the game starts', () => {
  for (const season of Object.keys(SEASONS) as Season[]) { const data = all(); dress(data, season); for (const t of texts(data)) assert.doesNotMatch(t, /Nachmittag|gestern|seit (Stunden|Tagen)|nur mehr .* Grad/i, season); }
});

test('every sentence that can be spoken in any season has a line with its voice', () => {
  const known = new Map(voiceLines({ ...day1, TALK, DOORS }).map((l) => [l.text, l]));
  for (const season of Object.keys(SEASONS) as Season[]) {
    const data = all(); dress(data, season);
    for (const d of Object.values(data.dialogs)) for (const text of d.lines ?? []) assert.ok(known.has(text), `${season}: ${text}`);
    for (const r of Object.values(data.requests)) for (const q of r.questions ?? []) for (const text of q.lines) assert.ok(known.has(text), `${season}: ${text}`);
    for (const text of texts(data.TALK)) assert.ok(known.has(text), `${season}: ${text}`);
    for (const d of data.DOORS) if (d.voice) assert.ok(known.has(d.text), `${season}: ${d.text}`);
  }
});

test('a chosen storm stays, but its lightning pauses now and then', () => {
  setClimate('summer', 'storm'); const w = createWeather({ random: () => 0.5 }); let calm = 0, loud = 0;
  for (let i = 0; i < 1200; i++) { w.update(1); assert.equal(w.state, 'storm'); if (air.thunder < 0.3) calm++; else loud++; }
  assert.ok(calm > 200 && loud > 300, `${calm} calm, ${loud} loud`); setClimate();
});
