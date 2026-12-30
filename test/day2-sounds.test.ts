// The sounds of day two: each starts, ends and leaves nothing behind, and the four sections really ask for them. How loud they are is measured by tools/dev/day2-sounds.ts in a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../src/audio/audio.ts';
import { createDay2Sound } from '../src/audio/day2-cues.ts';
import { SOUNDS, createSoundboard, isLoop, type Plug, type SoundName } from '../src/audio/day2-sounds.ts';
import { createBus, type Bus } from '../src/core/bus.ts';
import { setClimate } from '../src/core/climate.ts';
import type { EventName, Season, StoryState } from '../src/core/events.ts';
import { air } from '../src/core/weather.ts';
import { SCENE } from '../src/story/day2-midday-content.ts';
import * as morning from './play-day2.ts';
import * as midday from './play-midday.ts';
import * as afternoon from './play-day2-afternoon.ts';
import * as evening from './play-day2-evening.ts';
import { createRng } from '../src/core/rng.ts';
import { createDay, dayByChance, playDay } from './play-whole-day.ts';
import { clockwork, type Param } from './sound-clock.ts';

const NAMES = Object.keys(SOUNDS) as SoundName[];
function setup(o: { speaking?: () => boolean } = {}) {
  const w = clockwork(), node = () => (w.c.createGain as () => AudioNode)(), plug: Plug = { ctx: w.context, white: {} as AudioBuffer, outside: node(), room: node(), radio: node() }, board = createSoundboard({ plug: () => plug, ...o });
  const run = (seconds: number) => { const end = w.c.currentTime + seconds; while (w.c.currentTime < end) { w.go(Math.min(end, w.c.currentTime + 0.1)); board.update(); } }; return { w, plug, board, run };
}

test('single sounds: heard at once, over when they should be, and nothing is left', () => {
  for (const name of NAMES.filter((n) => !isLoop(n))) {
    const { w, board, run } = setup(), { length } = SOUNDS[name]; assert.ok(board.play(name), name); assert.ok(w.alive.every((s) => s.to < Infinity), `${name}: everything has an end from the start`);
    assert.ok(Math.max(...w.sources.map((s) => s.to)) <= length + 0.1, `${name} ends in time`); run(length + 0.5); assert.ok(w.sources.length > 0, name); assert.deepEqual(board.names, [], name); assert.equal(w.alive.length, 0, name); assert.equal(board.sources, 0); assert.ok(w.sources.every((s) => s.to <= length + 0.15), `${name}: also what was built on the way`); const n = w.sources.length; run(5); assert.equal(w.sources.length, n, `${name}: nothing new`); assert.deepEqual(w.bad, [], name);
  }
});
test('loops: go on without piling up, end softly when they are stopped, and then nothing starts any more', () => {
  for (const name of NAMES.filter(isLoop)) {
    const { w, board, run } = setup(); board.play(name); run(30); const at30 = w.alive.length; run(60); assert.deepEqual(board.names, [name]); assert.ok(w.alive.length < at30 * 2 + 40, `${name}: ${at30} then ${w.alive.length}`); assert.ok(w.alive.length < 130, `${name}: ${w.alive.length} at once`);
    board.stop(name); assert.ok(w.alive.every((s) => s.to < Infinity), name); run(4); assert.equal(w.alive.length, 0, name); const n = w.sources.length; run(20); assert.equal(w.sources.length, n, `${name}: nothing new`); assert.deepEqual(w.bad, [], name);
  }
});
test('every sound can be cut off in the middle, one or all of them', () => {
  for (const name of NAMES) { const { w, board, run } = setup(); board.play(name); run(0.7); board.stop(); assert.deepEqual(board.names, []); run(0.6); assert.equal(w.alive.length, 0, name); }
  const { w, board, run } = setup(); for (const n of NAMES) board.play(n); run(1); board.stop(); run(1); assert.equal(w.alive.length, 0); assert.equal(board.sources, 0);
});
test('a pause ends everything; afterwards loops come back and what had only begun is played again', () => {
  const { w, board, run } = setup(); board.play('crowd'); board.play('roof-snow'); run(2); board.play('slope'); run(1); board.pause(true); assert.equal(board.play('horn'), false, 'nothing begins in a pause'); run(1); assert.equal(w.alive.length, 0); run(10); assert.equal(w.alive.length, 0);
  board.pause(false); assert.deepEqual(board.names.sort(), ['crowd', 'slope']); board.pause(true); board.stop(); board.pause(false); assert.deepEqual(board.names, [], 'the scene has changed meanwhile');
});
test('while somebody speaks every sound steps back as far as the ambience', () => {
  let speaking = false; const { board, run } = setup({ speaking: () => speaking }); const { w, plug } = setup(); const both = createSoundboard({ plug: () => plug, speaking: () => speaking }); board.play('horn'); run(0.1);
  for (const name of NAMES) { speaking = false; both.play(name); const place = [...w.links].filter(([, to]) => to.has(plug[SOUNDS[name].to])).at(-1)![0] as { gain: Param }, loud = place.gain.value; assert.ok(Math.abs(loud - SOUNDS[name].level) < 1e-9, name); speaking = true; w.go(w.c.currentTime + 0.2); both.update(); assert.ok(Math.abs(place.gain.aims.at(-1)! - loud * 0.22) < 1e-9, name); both.stop(); w.go(w.c.currentTime + 9); both.update(); }
});
test('place: to the right it comes from the right, far away it is quiet', () => {
  const { w, plug } = setup(), ear = { x: 0, z: 0, yaw: 0 }, board = createSoundboard({ plug: () => plug, ear: () => ear }); const at = (x: number, z: number) => { board.play('truck-reverse', { at: { x, z } }); const pan = [...w.links].filter(([, to]) => to.has(plug.outside)).at(-1)![0] as { pan: Param }, place = [...w.links].filter(([, to]) => to.has(pan)).at(-1)![0] as { gain: Param }; board.stop(); w.go(w.c.currentTime + 1); board.update(); return [pan.pan.value, place.gain.value]; };
  assert.ok(at(20, 0)[0] > 0.5); assert.ok(at(-20, 0)[0] < -0.5); assert.ok(Math.abs(at(0, -20)[0]) < 0.01); assert.ok(at(0, -80)[1] < at(0, -14)[1] * 0.2); ear.yaw = Math.PI / 2; /* looks to -x */ assert.ok(at(0, -20)[0] > 0.5);
});
test('all of it goes through the game\'s own graph, so volume and the own microphone silence it; without sound nothing happens', async () => {
  const w = clockwork(), audio = createAudio({ context: w.context }); const mute = createSoundboard({ plug: () => audio.plug() }); assert.equal(audio.plug(), null); assert.equal(mute.play('horn'), false); mute.update(); mute.pause(true); mute.pause(false); mute.stop();
  await audio.unlock(); const overall = [...w.links].find(([, to]) => to.has(w.c.destination as object))![0] as { gain: Param }; for (const n of NAMES) assert.ok(mute.play(n)); const ends = [...w.links].filter(([, to]) => to.has(w.c.destination as object)); assert.equal(ends.length, 1, 'one way out');
  audio.setVolume(0); assert.equal(overall.gain.aims.at(-1), 0); audio.setVolume(100); audio.mute(true); assert.equal(overall.gain.aims.at(-1), 0); audio.dispose(); mute.update(); mute.stop(); assert.equal(mute.play('horn'), false);
});

/** The cues beside a story that is played without a browser. -> what was heard in it */
function listen(bus: Bus, state: () => StoryState, inside = 0) {
  const { w, plug } = setup(), local = (x: number, z: number) => ({ x, z }), heard: SoundName[] = [], day = createDay2Sound({ bus, audio: { plug: () => plug as ReturnType<ReturnType<typeof createAudio>['plug']>, speaking: false }, ear: () => ({ x: 0, z: 0, yaw: 0 }), inside: () => inside, state, local, generator: local(9, 6), node: local(0, 5) });
  const note = () => { for (const n of day.board.names) if (heard.at(-1) !== n && !heard.includes(n)) heard.push(n); }; for (const type of ['dialog', 'node:morning', 'midday:light', 'midday:horn', 'midday:cast', 'scene:there', 'aside', 'sound:play', 'ui:pause'] as EventName[]) bus.on(type, note); bus.on('work', (d) => { if (d?.held) { day.update(0); note(); } }); // a frame while the key is held
  return { w, day, heard, each() { w.go(w.c.currentTime + 0.5); day.update(0.5); note(); }, run(seconds: number) { for (let t = 0; t < seconds; t += 0.1) { w.go(w.c.currentTime + 0.1); day.update(0.1); } } };
}
const sorted = (l: string[]) => [...l].sort();

test('the four sections ask for their sounds, in every season, and at the end it is silent', () => {
  const all = new Set<string>(), quiet = (e: ReturnType<typeof listen>, what: string) => { e.run(3); assert.equal(e.w.alive.length, 0, `${what} is over`); assert.deepEqual(e.w.bad, []); for (const n of e.heard) all.add(n); };
  const OWN: Record<Season, { early: SoundName[]; noon: SoundName; sign: SoundName; storm: SoundName; night: SoundName }> = {
    winter: { early: ['roof-drops'], noon: 'roof-snow', sign: 'far-thump', storm: 'storm-snow', night: 'slope' }, spring: { early: ['blackbird'], noon: 'thunder-far', sign: 'brook-high', storm: 'storm-rain', night: 'slope' },
    summer: { early: ['blackbird'], noon: 'thunder-far', sign: 'brook', storm: 'storm-rain', night: 'slope' }, autumn: { early: [], noon: 'roof-rattle', sign: 'tree-cracks', storm: 'storm-wind', night: 'trees-fall' },
  };
  for (const real of ['winter', 'spring', 'summer', 'autumn'] as const) {
    const own = OWN[real], season = real as 'winter' /* the helpers take every season */; Object.assign(air, { fall: 0, fog: 0 });
    { const way: morning.Way = { season }, g = morning.createGame(way), e = listen(g.bus, () => g.story.state, 1); morning.play(g, { ...way, each: () => e.each() }); assert.deepEqual(sorted(e.heard), sorted(['far-radio', ...own.early, 'node-wakes', 'mesh-storm']), season); quiet(e, 'the morning'); }
    for (const first of ['water', 'node'] as const) { const way: midday.Noon = { season, first, begin: 'generator' }, g = midday.createMiddayGame(way), e = listen(g.bus, () => g.story.state); midday.playMidday(g, { ...way, each: () => e.each() }); assert.deepEqual(sorted(e.heard), sorted(['crowd', 'truck-reverse', 'generator-stumble', 'generator-stop', 'generator-start', 'truck-comes', 'truck-idle', 'horn', 'horn-radio', 'air-brake', 'hose-pump', own.noon].filter((n) => (n !== 'truck-idle' && n !== own.noon) || e.heard.includes(n as SoundName)) /* it takes over when the coming is over, whoever is quick does not hear it */), `${season} ${first}`); quiet(e, 'midday'); }
    { const way: afternoon.Way = { season }, g = afternoon.createGame(way), e = listen(g.bus, () => g.story.state); afternoon.play(g, { ...way, each: () => e.each() }); assert.deepEqual(sorted(e.heard), sorted(['pmr-babble', 'winch', own.sign]), season); quiet(e, 'the afternoon'); }
    { const way: evening.Way = { season }, g = evening.createGame(way), e = listen(g.bus, () => g.story.state, 1); evening.play(g, { ...way, each: () => e.each() }); assert.deepEqual(sorted(e.heard.filter((n) => n !== 'thunder-far')), sorted([own.storm, 'door-people', own.night, 'cups']), season); if (real === 'winter' || real === 'autumn') assert.ok(!e.heard.includes('thunder-far'), `${real}: no thunder`); quiet(e, 'the evening'); }
    { setClimate(real); const bus = createBus(), e = listen(bus, () => 'noon'); bus.emit('aside', { text: Object.values(SCENE.end)[0] as string, signal: false }); assert.deepEqual(e.heard, [own.noon], `${real}: the end of midday`); e.run(9); quiet(e, 'the last sentence'); }
  }
  assert.deepEqual(NAMES.filter((n) => !all.has(n) && n !== 'truck-idle'), []);
});
test('in the rain it drips from the roof and no blackbird sings; in October none sings at all', () => {
  const early = (season: Season, fall: number) => { setClimate(season); Object.assign(air, { fall }); const e = listen(createBus(), () => 'desk'); e.each(); air.fall = 0; return e.heard; };
  for (const s of ['spring', 'summer'] as const) { assert.deepEqual(early(s, 0), ['blackbird']); assert.deepEqual(early(s, .5), ['roof-drops']); } assert.deepEqual(early('autumn', 0), []); assert.deepEqual(early('autumn', .5), ['roof-drops']); assert.deepEqual(early('winter', 0), ['roof-drops']);
});
test('by name: a section can ask for a sound and end it; a cut and a pause end it too', () => {
  setClimate('winter'); const bus = createBus(); let state: StoryState = 'net'; const e = listen(bus, () => state);
  bus.emit('sound:play', { name: 'winch' }); assert.deepEqual(e.day.board.names, ['winch']); bus.emit('sound:stop', { name: 'winch' }); assert.deepEqual(e.day.board.names, []);
  bus.emit('sound:play', { name: 'truck-idle' }); e.run(1); assert.deepEqual(e.day.board.names, ['truck-idle']); bus.emit('ui:pause', { on: true }); e.day.update(0.1, false); assert.deepEqual(e.day.board.names, []); bus.emit('ui:pause', { on: false }); e.run(0.3); assert.deepEqual(e.day.board.names, ['truck-idle']);
  bus.emit('scene:go', { to: 'desk', text: '' }); e.run(1); assert.deepEqual(e.day.board.names, []); assert.equal(e.w.alive.length, 0); state = 'storm'; e.run(0.3); assert.deepEqual(e.day.board.names, ['storm-snow']); state = 'net'; e.run(4); assert.equal(e.w.alive.length, 0);
});
test('a save does not repeat what has already happened', () => {
  const bus = createBus(), e = listen(bus, () => 'hose'); bus.emit('midday:light', { on: false, restored: true }); bus.emit('node:morning', { antenna: true, snow: false, on: true, works: true }); assert.deepEqual(e.day.board.names, []); bus.emit('midday:light', { on: true }); assert.deepEqual(e.day.board.names, ['generator-start']);
});
test('the whole day in one go: nothing sounds on from one section into the next, and each has its own sounds', () => {
  const SIGN: Record<Season, SoundName> = { winter: 'far-thump', spring: 'brook-high', summer: 'brook', autumn: 'tree-cracks' }, GALE: Record<Season, SoundName> = { winter: 'storm-snow', spring: 'storm-rain', summer: 'storm-rain', autumn: 'storm-wind' }, days = Object.keys(SIGN).map((s) => { for (let n = 1; ; n++) { const day = dayByChance(createRng(n)); if (day.season === s) return day; } });
  for (const day of days) {
    const d = createDay(day), e = listen(d.bus, () => d.games[d.whole.part].story.state), joints: string[] = [], of: Record<string, string[]> = {};
    playDay(d, day, { each: () => {
      if (d.whole.turning) { e.run(3); assert.equal(e.w.alive.length, 0, `after ${d.whole.part}`); joints.push(d.whole.part); }
      else { e.each(); (of[d.whole.part] ??= []).push(...e.day.board.names); }
    } });
    assert.deepEqual(joints, ['morning', 'midday', 'afternoon']); assert.ok(of.midday.includes('crowd')); assert.ok(of.afternoon.includes(SIGN[day.season]), `${of.afternoon}`); assert.ok(of.evening.includes(GALE[day.season])); e.run(3); assert.equal(e.w.alive.length, 0, 'the end');
  }
});
