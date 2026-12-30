// Morning and midday of day two in every season and every weather: no sentence contradicts what is seen, a sentence once chosen stays, and both sections reach their end.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lang/node.ts';
import { LIVE, WEATHER, bySeason, climate, setClimate, weatherChoices } from '../src/core/climate.ts';
import { air, createWeather, kind } from '../src/core/weather.ts';
import { MORNING, SAY } from '../src/story/day2-content.ts';
import { SCENE } from '../src/story/day2-midday-content.ts';
import type { SavedDay2 } from '../src/story/day2.ts';
import type { SavedMidday } from '../src/story/day2-midday.ts';
import type { Season, WeatherId } from '../src/core/events.ts';
import { createGame, play, type Way } from './play-day2.ts';
import { createMiddayGame, playMidday, type Noon } from './play-midday.ts';

const SEASONS: Season[] = ['winter', 'spring', 'summer', 'autumn'];
/** What can be chosen, and what changing weather can become. */
const ALL = SEASONS.flatMap((season) => [...weatherChoices(season).filter(([id]) => id !== LIVE).map(([id]) => ({ season, weather: id as WeatherId, live: false })), ...(Object.keys(WEATHER[season]) as WeatherId[]).map((weather) => ({ season, weather, live: true }))]);
type Sky = { season: Season; weather: WeatherId; live?: boolean };
/** The weather as main.ts makes it: chosen, or changing and just now like this. The clock belongs to day two. */
function under({ season, weather, live }: Sky) { setClimate(season, live ? LIVE : weather); climate.start = bySeason(MORNING); const w = createWeather({ random: () => 0 }); if (live) w.settle(weather); else w.settleDay(); return w; }
// the players of the tests know their season by its name only
const morning = (sky: Sky, way: Way = {}) => { const g = createGame(way); under(sky); return g; }, midday = (sky: Sky, way: Noon = {}) => { const g = createMiddayGame(way); under(sky); return g; };
const run = (sky: Sky, way: Way = {}) => { const g = morning(sky, way); play(g, way); return g.seen.said.map((l) => l.slice(l.indexOf(': ') + 2)); };
const scenes = (sky: Sky, way: Noon = {}) => { const g = midday(sky, way); playMidday(g, way); assert.equal(g.seen.ends, 1); return g.seen.asides; };
const say = (id: string) => SAY[id].text, name = (s: Sky) => `${s.season}, ${s.weather}${s.live ? ', live' : ''}`;
const CUT = Object.values(SCENE.cut), END = Object.values(SCENE.end), WAYS = ['d2-way-winter', 'd2-way-summer', 'd2-way-warn'].map(say), ENDS = ['d2-end-sky', 'd2-end-dark'].map(say), PACKS = ['d2-pack-winter', 'd2-pack-summer'].map(say);

test('every season and weather: one sentence each, and none against the picture', () => {
  const used = new Set<string>(); assert.ok(ALL.length > 28);
  for (const sky of ALL) for (const operator of ['free', 'ham'] as const) {
    const at = name(sky), said = run(sky, { operator }), look = kind(), warm = air.temp >= 15, asides = scenes(sky, { operator, vhf: operator === 'ham' });
    const all = [WAYS, ENDS, PACKS].map((some) => said.filter((l) => some.includes(l))).concat([CUT, END].map((some: string[]) => asides.filter((l) => some.includes(l)))); assert.deepEqual(all.map((l) => l.length), [1, 1, 1, 1, 1], at); const [[way], [end], [pack], [cut], [far]] = all; for (const [l] of all) used.add(l);
    const text = [...said, ...asides].join('\n'), dry = look === 'dry';
    if (sky.season !== 'winter') assert.doesNotMatch(text, /Schnee|schnei/, at); if (look !== 'dry' || !warm) assert.doesNotMatch(text, /schwitz|Hitze|Fliegen|wie ein Turm/, at);
    assert.equal(end === say('d2-end-sky'), dry, at); assert.equal(pack === say('d2-pack-summer'), sky.season === 'summer', at);
    assert.equal(way === say('d2-way-winter'), sky.season === 'winter' && look !== 'snow', at); assert.equal(way === say('d2-way-summer'), sky.season === 'summer' && dry, at);
    assert.equal(cut === SCENE.cut.snowfall, look === 'snow', at); assert.equal(cut === SCENE.cut.rain, look === 'rain', at); assert.equal(/Donner|donnert/.test(far), sky.season === 'spring' || sky.season === 'summer', at);
  }
  assert.deepEqual([...WAYS, ...ENDS, ...PACKS, ...CUT, ...END].filter((l) => !used.has(l)), [], 'never chosen');
});
test('all of it is there in English', async () => {
  const { SAY: en } = await import(`../src/story/day2-content.ts${'?lang=en'}`) as typeof import('../src/story/day2-content.ts'), { SCENE: scene } = await import(`../src/story/day2-midday-content.ts${'?lang=en'}`) as typeof import('../src/story/day2-midday-content.ts');
  for (const id of ['d2-way-warn', 'd2-end-dark']) assert.notEqual(en[id].text, say(id)); for (const part of ['cut', 'end'] as const) for (const [k, l] of Object.entries(SCENE[part])) assert.notEqual((scene[part] as Record<string, string>)[k], l, k);
});

/** The game at the first moment that fits, under this sky. */
function until<G, W>(g: G, go: (g: G, way: W) => unknown, fits: () => boolean) { const stop = new Error('here'); try { go(g, { each: () => { if (fits()) throw stop; } } as W); } catch (e) { if (e === stop) return g; throw e; } throw new Error('this moment never comes'); }
const onTheWay = (sky: Sky) => { const g = morning(sky); return until(g, play, () => WAYS.some((l) => g.seen.said.some((s) => s.endsWith(l)))); };
const inScene = (sky: Sky, part: 'cut' | 'end') => { const g = midday(sky); return until(g, playMidday, () => g.story.snapshot().told!.includes(part)); };

test('changing weather: what Jakob has said about it is said once, and is known again when it is over', () => {
  const g = onTheWay({ season: 'summer', weather: 'clear', live: true }), w = under({ season: 'summer', weather: 'clear', live: true }); assert.ok(g.story.snapshot().due!.includes('d2-way-summer'));
  w.settle('storm'); g.tick(3); assert.equal(g.seen.said.filter((s) => WAYS.some((l) => s.endsWith(l))).length, 1);
  g.bus.emit('aside', { text: say('d2-way-summer'), signal: true }); g.bus.emit('aside', { text: null }); assert.ok(!g.story.snapshot().due!.includes('d2-way-summer'));
});
test('changing weather: the scene of midday keeps its text, and is known again when it was read', () => {
  const sky: Sky = { season: 'spring', weather: 'clear', live: true }, g = midday(sky), due = () => g.story.snapshot().due!, shows = (text: string | null) => g.bus.emit('aside', text ? { text, signal: false } : { text: null }); until(g, playMidday, () => g.story.state === 'cut');
  g.tick(3); assert.ok(g.seen.asides.includes(SCENE.cut.cool)); const save = g.story.snapshot(); save.due = ['cut:cool']; const w = under(sky); g.state.blocked = true; assert.ok(g.story.restore(save));
  w.settle('storm'); assert.equal(kind(), 'rain'); shows(SCENE.cut.cool); shows(null); assert.deepEqual(due(), ['cut:cool'], 'a window has hidden it'); g.state.blocked = false; shows(SCENE.cut.cool); shows(null); assert.deepEqual(due(), []);
});
test('a save under the same sky brings the same sentence again, under another one the one that fits', () => {
  for (const from of ALL) for (const to of ALL.filter((s) => !s.live)) {
    const at = `${name(from)} -> ${name(to)}`, base = name(from) === name(to), save: SavedMidday = { ...inSceneOnce(from) }, h = midday(to); assert.ok(h.story.restore(save), at);
    const asides = h.seen.asides, cut = asides.filter((l) => CUT.includes(l)); assert.equal(cut.length, 1, at); if (base) assert.equal(cut[0], sceneText(from), at);
    if (to.season !== 'winter') assert.doesNotMatch(cut[0], /Schnee|schnei/, at); if (kind() === 'rain') assert.equal(cut[0], SCENE.cut.rain, at);
  }
});
const saves = new Map<string, SavedMidday>(), texts = new Map<string, string>();
/** A save in which the scene after the time cut has not been read to the end. */
function inSceneOnce(sky: Sky) {
  const k = name(sky); if (!saves.has(k)) { const g = inScene(sky, 'cut'), save = g.story.snapshot(), text = g.seen.asides.find((l) => (CUT as string[]).includes(l))!, id = Object.entries(SCENE.cut).find(([, l]) => l === text)![0]; save.due = [`cut:${id}`]; saves.set(k, save); texts.set(k, text); }
  return saves.get(k)!;
}
const sceneText = (sky: Sky) => texts.get(name(sky));

test('the morning goes on under another sky and in another season', () => {
  const winter = onTheWay({ season: 'winter', weather: 'clear' }).story.snapshot(); assert.ok(winter.due!.includes('d2-way-winter'));
  for (const sky of ALL) { const g = morning(sky); g.pos.x = 100; assert.ok(g.story.restore(winter)); const said = g.seen.said.filter((s) => WAYS.some((l) => s.endsWith(l))); assert.equal(said.length, 1, name(sky)); if (sky.season !== 'winter') assert.doesNotMatch(said[0], /Schnee/); play(g, {}, g.story.snapshot()); assert.equal(g.story.state, 'pause', name(sky)); }
  const red = morning({ season: 'autumn', weather: 'clear' }); until(red, play, () => red.story.snapshot().modal?.id === 'sky'); const save: SavedDay2 = red.story.snapshot();
  for (const sky of ALL) { const g = morning(sky); g.pos.x = 700; assert.ok(g.story.restore(save)); assert.deepEqual(g.dialog!.lines, [say(kind() === 'dry' ? 'd2-end-sky' : 'd2-end-dark')], name(sky)); g.choose('ok'); assert.equal(g.story.snapshot().modal!.id, 'rumour'); }
});
test('a save of midday from before the scenes had variants still works', () => {
  for (const sky of ALL) { const save = { ...inSceneOnce(sky), due: ['cut'] }, g = midday(sky); assert.ok(g.story.restore(save)); assert.equal(g.seen.asides[0], sceneText(sky), name(sky)); }
});
