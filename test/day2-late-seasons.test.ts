// The afternoon and the evening of day two in every season and every weather that can be chosen: what is said, what the air does, and saves that go on in another season.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lang/node.ts';
import * as noon from './play-day2-afternoon.ts';
import * as night from './play-day2-evening.ts';
import { climate, setClimate, SEASONS, weatherChoices } from '../src/core/climate.ts';
import { air, createWeather } from '../src/core/weather.ts';
import { AFTERNOON, LISTENS, SAY as DAY, THUMP } from '../src/story/day2-afternoon-content.ts';
import { DIALOGS, EVENING, LATER, REQUESTS, SAY, SEEN, WARNING } from '../src/story/day2-evening-content.ts';
import { NIGHT } from '../src/story/night-reason.ts';
import { STORM } from '../src/world/day2-ground.ts';
import type { Season } from '../src/core/events.ts';
import type { SavedEvening } from '../src/story/day2-evening.ts';

const ALL = Object.keys(SEASONS) as Season[], EVERY = ALL.flatMap((season) => weatherChoices(season).map(([weather]) => ({ season, weather }))), OPERATORS = ['free', 'ham'] as const;
/** What only one season may say. */
const ONLY: Record<Season, RegExp> = { winter: /schnee|schneit|lawine|snow|avalanche|WUMM/i, spring: /ufer|starkregen|unter wasser|burst its banks/i, summer: /gewitter|schlamm|abgerutscht|thunderstorm|\bmud\b/i, autumn: /schwerer sturm|der sturm|geknackt|ein krachen|baum ganz|bäume (auf|liegen|biegen)|\bgale\b/i };
const evening = (season: Season, weather: string, operator: 'free' | 'ham') => { const way: night.Way = { season, memory: { operator } }, g = night.createGame(way); setClimate(season, weather); night.play(g, way); return g; };

test('both parts reach their end in every season and weather, and nobody speaks of another season', () => {
  assert.equal(EVERY.length, 17); const heard = new Map<string, string>();
  for (const { season, weather } of EVERY) for (const operator of OPERATORS) {
    const name = `${season} ${weather} ${operator}`, way: noon.Way = { season, memory: { operator }, mine: 'bruecke' }, g = noon.createGame(way); setClimate(season, weather); assert.equal(climate.weather, weather); noon.play(g, way); assert.equal(g.story.state, 'dusk', name);
    const h = evening(season, weather, operator); assert.equal(h.story.state, 'finish', name); assert.equal(h.seen.ends, 1, name); const said = [...g.seen.said, ...h.seen.said].join('\n');
    assert.ok(said.includes(THUMP[season]) && said.includes(DAY[LISTENS[season]].text), name); for (const id of ['order', 'door', 'tea', 'rumble']) assert.ok(said.includes(SEEN[id][season]), `${name} ${id}`); assert.equal(said.includes(SEEN.news[season]), operator === 'free', name);
    for (const o of ALL) if (o !== season) assert.doesNotMatch(said, ONLY[o], name); assert.match(said, ONLY[season], name); assert.doesNotMatch(said, /undefined|Regenschirm|jeden Stein|Fahnen/, name);
    const key = `${season} ${operator}`; assert.equal(heard.get(key) ?? said, said, `${name}: the words hang on the season alone`); heard.set(key, said);
  }
});
test('the cut into the evening is read and belongs to the season', () => {
  for (const season of ALL) { const g = night.createGame({ season }), read: string[] = []; g.bus.on('aside:say', ({ lines }) => read.push(...lines.map((l) => l.text))); g.story.start({}); assert.deepEqual(read, [SEEN.cut[season]]); for (const o of ALL) if (o !== season) assert.doesNotMatch(read[0], ONLY[o]); }
});
test('the reason in the words is the one that day three finds in the morning', () => {
  assert.deepEqual(ALL.map((s) => [NIGHT[s], WARNING[s]]), [['avalanche', 'snow'], ['flood', 'water'], ['mud', 'mud'], ['gale', 'wind']]);
  for (const s of ALL) { const l = REQUESTS[WARNING[s]].options.what[0].label; assert.match(l, ONLY[s]); assert.match(SAY[`d2e-warn-${s}`].text, s === 'spring' ? /Ufer/ : ONLY[s]); assert.match(SAY[`d2e-warn-${s}`].text, /gesperrt, verletzt ist niemand/); }
  for (const t of [...Object.values(SEEN).flatMap((e) => Object.values(e)), ...Object.values(SAY).map((l) => l.text)]) assert.doesNotMatch(t, /\btot\b|gestorben|Tote|im Bach/);
});
test('every line of a season has one of its own in each place', () => {
  for (const s of ALL) for (const [id, d] of Object.entries(DIALOGS)) { const own = d.lines.filter((l) => !SAY[l]?.when || SAY[l].when!.includes(s)); assert.ok(own.length, `${id} is empty in ${s}`); if (d.lines.some((l) => SAY[l]?.when)) assert.equal(own.filter((l) => SAY[l]?.when).length, 1, `${id} ${s}`); }
});
test('the clocks go on from part to part', () => { for (const s of ALL) for (const o of OPERATORS) { const { door, quiet, late } = LATER[s], row = [AFTERNOON[s], EVENING[s][o], door, quiet, late]; assert.deepEqual(row, [...row].sort((a, b) => a - b)); assert.ok(EVENING[s][o] - AFTERNOON[s] >= 60 && door > EVENING[s].free + 30, s); } });

test('the storm comes whatever was chosen, with its own name and temperature, and grows', () => {
  for (const { season, weather } of EVERY) for (const now of [true, false]) {
    setClimate(season, weather); const w = createWeather(), name = `${season} ${weather}`; let last = -1;
    for (const step of ['first', 'strong', 'heavy', 'after'] as const) {
      const b = STORM[season][step]; w.burst(now ? { ...b, over: .01 } : b); for (let t = 0; t < (now ? 1 : b.over! * 1.5); t += .1) w.update(.1);
      assert.equal(w.label, b.label, name); assert.ok(b.label); assert.equal(w.temperature + 0 /* no -0 */, b.temp, `${name} ${step}`); for (const k of ['fall', 'wind', 'fog', 'thunder', 'cloud'] as const) assert.ok(Math.abs(air[k] - b.air[k]!) < .02, `${name} ${step} ${k}`); assert.equal(air.hail, 0);
      assert.equal(w.kind(), season === 'winter' ? 'snow' : 'rain', name); if (season === 'autumn' || season === 'winter') assert.equal(air.thunder, 0, name); if (season === 'winter') assert.ok(air.temp <= .6); else assert.ok(air.temp > 3, name);
      if (step !== 'after') { assert.ok(air.fall > last); last = air.fall; } else assert.ok(air.fall < last);
    }
  }
  for (const step of ['first', 'strong', 'heavy', 'after'] as const) assert.ok(STORM.autumn[step].air.wind! > STORM.winter[step].air.wind! + .2, step);
  for (const step of ['first', 'strong', 'heavy'] as const) assert.ok(STORM.autumn[step].air.wind! > STORM.spring[step].air.wind! && STORM.autumn[step].air.fall! < STORM.spring[step].air.fall!, step);
});

test('an evening that was begun in one season goes on in every other one, before and after the warning is out', () => {
  for (const from of ALL) for (const to of ALL) {
    const saves: SavedEvening[] = [], way: night.Way = { season: from, memory: { operator: 'ham' } }; night.play(night.createGame(way), { ...way, each: (g) => saves.push(JSON.parse(JSON.stringify(g.story.snapshot()))) });
    for (const save of saves) {
      const h = night.createGame({ season: to }), done = save.req![WARNING[from]]!.status === 'done', why = `${from} ${to} ${save.state} ${save.modal?.id}`; assert.ok(h.story.restore(save), why); assert.deepEqual(h.story.snapshot().cases, [WARNING[done ? from : to]], why); night.play(h, {}, save); assert.equal(h.story.state, 'finish', why); assert.equal(h.story.snapshot().req![WARNING[done ? from : to]].status, 'done', why);
      if (from !== to && save.state === 'storm') for (const o of ALL) if (o !== to && !(done && o === from)) assert.doesNotMatch(h.seen.said.join('\n'), ONLY[o], why);
    }
  }
});
test('an afternoon that was begun in one season ends with the words of the other', () => {
  for (const from of ALL) for (const to of ALL) {
    const saves: Parameters<typeof noon.play>[2][] = [], way: noon.Way = { season: from }; noon.play(noon.createGame(way), { ...way, each: (g) => { if (g.story.state === 'hat' || g.story.state === 'thump') saves.push(JSON.parse(JSON.stringify(g.story.snapshot()))); } });
    assert.ok(saves.length > 2); for (const save of saves) { const h = noon.createGame({ season: to }); noon.play(h, {}, save); assert.equal(h.story.state, 'dusk'); if (save!.state === 'hat') assert.ok(h.seen.said.some((l) => l.endsWith(THUMP[to]))); }
  }
});

test('the new words exist in English, and only winter speaks of snow', async () => {
  const day = await import('../src/story/day2-afternoon-content.ts?lang=en' as string) as typeof import('../src/story/day2-afternoon-content.ts'), eve = await import('../src/story/day2-evening-content.ts?lang=en' as string) as typeof import('../src/story/day2-evening-content.ts'), ground = await import('../src/world/day2-ground.ts?lang=en' as string) as typeof import('../src/world/day2-ground.ts');
  const german = /[äöüß„]|\b(der|die|das|und|ist|nicht|von|auf)\b/;
  for (const s of ALL) {
    const said = [day.THUMP[s], day.SAY[LISTENS[s]].text, eve.REQUESTS[WARNING[s]].options.what[0].label, ...Object.values(eve.SEEN).map((e) => e[s]), ...Object.values(eve.SAY).filter((l) => !l.when || l.when.includes(s)).map((l) => l.text), ...Object.values(ground.STORM[s]).flatMap((b) => b.label ?? [])];
    for (const t of said) { assert.doesNotMatch(t.replaceAll('Brandstätter', ''), german, t); if (s !== 'winter') assert.doesNotMatch(t, /snow|avalanche/i, t); }
  }
});
