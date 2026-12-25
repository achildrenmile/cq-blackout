import test from 'node:test';
import assert from 'node:assert/strict';
import { SEASONS, WEATHER, blackoutTime, climate, setClimate, weatherLabel } from '../src/core/climate.js';
import { SWAPS, dress } from '../src/story/seasons.js';
import * as day1 from '../src/story/day1-content.js';
import { DOORS, TALK } from '../src/world/talk.js';
import { voiceLines } from '../src/audio/voice-lines.js';

test('unknown choices fall back to snowfall in winter', () => {
  setClimate('monsoon', undefined);
  assert.deepEqual([climate.season, climate.weather, climate.snow, climate.rain], ['winter', 'wet', true, false]);
  assert.equal(blackoutTime(), '16:35');
});

test('it rains or snows, never both', () => {
  for (const s of Object.keys(SEASONS)) for (const w of Object.keys(WEATHER)) {
    const c = setClimate(s, w);
    assert.ok(!(c.rain && c.snow));
    assert.equal(c.snow, s === 'winter');
    assert.ok(weatherLabel(w, s));
  }
  setClimate();
});

const all = () => structuredClone({ dialogs: day1.DIALOGS, requests: day1.REQUESTS, TALK, DOORS });
const texts = (o) => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(texts) : []);

test('every winter sentence still exists and is replaced outside winter', () => {
  const base = texts(all());
  for (const s of SWAPS) assert.ok(base.includes(s.from), s.from);
  for (const season of Object.keys(SEASONS)) {
    const data = all(); dress(data, season); const now = texts(data);
    for (const s of SWAPS) assert.equal(now.includes(s.from), s.except.includes(season), `${season}: ${s.from}`);
  }
});

test('every sentence that can be spoken in any season has a line with its voice', () => {
  const known = new Map(voiceLines({ ...day1, TALK, DOORS }).map((l) => [l.text, l]));
  for (const season of Object.keys(SEASONS)) {
    const data = all(); dress(data, season);
    for (const d of Object.values(data.dialogs)) for (const text of d.lines ?? []) assert.ok(known.has(text), `${season}: ${text}`);
    for (const text of texts(data.TALK)) assert.ok(known.has(text), `${season}: ${text}`);
  }
});
