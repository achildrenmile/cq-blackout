// The sounds of day three: each ends and leaves nothing behind, loops stay in their scenes, and the three silences are silent. How loud they are is measured by tools/dev/day2-sounds.ts with CQ_SOUNDS=3 in a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createAudio } from '../src/audio/audio.ts';
import { createDay3Sound } from '../src/audio/day3-cues.ts';
import { isSound, createSoundboard, type Plug } from '../src/audio/day2-sounds.ts';
import { isSound3, SOUNDS3, type Sound3 } from '../src/audio/day3-sounds.ts';
import { createBus, type Bus } from '../src/core/bus.ts';
import { setClimate } from '../src/core/climate.ts';
import { air } from '../src/core/weather.ts';
import { clockwork, type Param } from './sound-clock.ts';
import { createGame3, play3 } from './play-day3.ts';

const NAMES = Object.keys(SOUNDS3) as Sound3[], isLoop = (n: Sound3) => !!SOUNDS3[n].loop;
function setup(o: { speaking?: () => boolean } = {}) {
  const w = clockwork(), node = () => (w.c.createGain as () => AudioNode)(), plug: Plug = { ctx: w.context, white: {} as AudioBuffer, outside: node(), room: node(), radio: node() }, board = createSoundboard<Sound3>({ plug: () => plug, sounds: SOUNDS3, ...o });
  const run = (seconds: number) => { const end = w.c.currentTime + seconds; while (w.c.currentTime < end) { w.go(Math.min(end, w.c.currentTime + 0.1)); board.update(); } }; return { w, plug, board, run };
}
/** The cues beside a story. */
function listen(bus: Bus, state: () => string, inside = 0, ear = { x: 0, z: 0, yaw: 0 }) {
  let engine = true; bus.on('sound:play', ({ name }) => { if (name === 'generator-ends') engine = false; }); // as the hands do it in world/day3-power.ts
  const { w, plug } = setup(), day = createDay3Sound({ bus, audio: { plug: () => plug as ReturnType<ReturnType<typeof createAudio>['plug']>, speaking: false }, ear: () => ear, inside: () => inside, engine: () => engine, state, local: (x, z) => ({ x, z }) });
  return { w, plug, day, names: () => [...day.board.names].sort(), run(seconds: number) { for (let t = 0; t < seconds; t += 0.1) { w.go(w.c.currentTime + 0.1); day.update(0.1); } } };
}
const roar = (bus: Bus) => { for (const name of ['town-cheers', 'music-window', 'vacuum', 'washing-machine'] as const) bus.emit('sound:play', { name, level: 0.5 }); };

test('every name the sections ask for exists, and none is taken by day two', () => {
  for (const n of ['town-cheers', 'music-window', 'vacuum', 'washing-machine', 'grid-bang', 'vacuum-stops', 'd3-bowl', 'd3-knob', 'd3-cloths', 'clack', 'hum', 'fridges', 'switches', 'pings', 'switch-rotary', 'mains-on', 'clap-indoors', 'town-hum', 'zip', 'generator-ends']) assert.ok(isSound3(n), n); assert.deepEqual(NAMES.filter(isSound), []);
});
test('single sounds: heard at once, over when they should be, and nothing is left', () => {
  for (const name of NAMES.filter((n) => !isLoop(n))) {
    const { w, board, run } = setup(), { length } = SOUNDS3[name]; assert.ok(board.play(name), name); assert.ok(w.alive.every((s) => s.to < Infinity), name); run(length + 0.5); assert.ok(w.sources.length > 0, name); assert.deepEqual(board.names, [], name); assert.equal(w.alive.length, 0, name); assert.ok(w.sources.every((s) => s.to <= length + 0.15), `${name}: nothing is built beyond its end`);
    const n = w.sources.length; run(5); assert.equal(w.sources.length, n, `${name}: nothing new`); assert.deepEqual(w.bad, [], name);
  }
});
test('loops: go on without piling up, end when they are stopped, and then nothing starts any more', () => {
  for (const name of NAMES.filter(isLoop)) {
    const { w, board, run } = setup(); board.play(name); run(60); assert.deepEqual(board.names, [name]); assert.ok(w.alive.length < 130, `${name}: ${w.alive.length} at once`); board.stop(name); assert.ok(w.alive.every((s) => s.to < Infinity), name); run(4); assert.equal(w.alive.length, 0, name); const n = w.sources.length; run(20); assert.equal(w.sources.length, n, name); assert.deepEqual(w.bad, [], name);
  }
});
test('every sound can be cut off in the middle; a pause ends it, and a loop comes back', () => {
  for (const name of NAMES) { const { w, board, run } = setup(); board.play(name); run(0.4); board.stop(); run(0.6); assert.equal(w.alive.length, 0, name); }
  for (const name of NAMES.filter(isLoop)) { const { w, board, run } = setup(); board.play(name); run(1); board.pause(true); run(1); assert.equal(w.alive.length, 0, name); assert.equal(board.play('zip'), false); board.pause(false); assert.deepEqual(board.names, [name]); }
});
test('while somebody speaks every sound steps back, and all go through the one way out of the game', async () => {
  let speaking = false; const { w, plug, board } = setup({ speaking: () => speaking });
  for (const name of NAMES) { speaking = false; board.play(name); const place = [...w.links].filter(([, to]) => to.has(plug[SOUNDS3[name].to])).at(-1)![0] as { gain: Param }; assert.ok(Math.abs(place.gain.value - SOUNDS3[name].level) < 1e-9, name); speaking = true; w.go(w.c.currentTime + 0.2); board.update(); assert.ok(Math.abs(place.gain.aims.at(-1)! - SOUNDS3[name].level * 0.22) < 1e-9, name); board.stop(); w.go(w.c.currentTime + 9); board.update(); }
  const c = clockwork(), audio = createAudio({ context: c.context }), real = createSoundboard<Sound3>({ plug: () => audio.plug(), sounds: SOUNDS3 }); assert.equal(real.play('zip'), false, 'nothing before the first touch'); await audio.unlock(); for (const n of NAMES) assert.ok(real.play(n)); assert.equal([...c.links].filter(([, to]) => to.has(c.c.destination as object)).length, 1);
});

test('first silence: with the bang the roar is over at once, whoever asks, and only the vacuum cleaner runs down', () => {
  const bus = createBus(); let state = 'dawn-light'; const e = listen(bus, () => state); roar(bus); e.run(3); assert.deepEqual(e.names(), ['music-window', 'town-cheers', 'vacuum', 'washing-machine']); assert.ok(e.day.still); assert.ok(!e.day.silent); state = 'dawn-plugs'; e.run(2); assert.equal(e.names().length, 4, 'the brown light does not stop them');
  const before = [...e.w.alive]; state = 'dawn-dark'; bus.emit('sound:stop', {}); bus.emit('sound:play', { name: 'grid-bang', level: 0.8 }); bus.emit('sound:play', { name: 'vacuum-stops', level: 0.5 }); const t = e.w.c.currentTime; assert.ok(before.every((s) => s.to <= t + 0.14), 'a tenth of a second'); assert.ok(e.day.silent); assert.ok(e.day.hush < 0.2);
  e.run(0.1); assert.deepEqual(e.names(), ['grid-bang', 'vacuum-stops']); e.run(2.9); assert.equal(e.w.alive.length, 0); const n = e.w.sources.length; roar(bus); e.run(4); assert.equal(e.w.sources.length, n, 'not even if it is asked for');
  const late = listen(createBus(), () => state); late.run(1); assert.equal(late.w.sources.length, 0, 'nor after a reload');
  const two = createBus(); state = 'dawn-plugs'; const f = listen(two, () => state); roar(two); f.run(1); const all = [...f.w.alive]; state = 'dawn-dark'; f.run(0.1); assert.ok(all.every((s) => s.to <= f.w.c.currentTime + 0.14), 'also if the stage forgets to stop them');
});
test('second silence: zero. The generator is heard until it is stopped, then nothing until the mains', () => {
  const bus = createBus(); let state = 'evening-zero'; const e = listen(bus, () => state, 1); bus.emit('sound:play', { name: 'switch-rotary' }); state = 'evening-dark'; e.run(2); assert.equal(e.day.hush, 1, 'it still runs'); bus.emit('sound:play', { name: 'generator-ends' }); assert.ok(e.day.hush < 0.5); assert.ok(e.day.silent); e.run(3); assert.equal(e.w.alive.length, 0); const n = e.w.sources.length; e.run(20); assert.equal(e.w.sources.length, n);
  bus.emit('sound:play', { name: 'mains-on' }); state = 'evening-light'; e.run(1); assert.deepEqual(e.names(), ['fridge-home', 'mains-on']); assert.equal(e.day.hush, 1); state = 'evening-way'; e.run(4); assert.equal(e.w.alive.length, 0);
});
test('third silence: before the last sentence the town is quiet, then only the zip, then nothing', () => {
  const bus = createBus(); let state = 'evening-call'; const e = listen(bus, () => state); bus.emit('sound:play', { name: 'town-hum', level: 0.5 }); e.run(5); assert.deepEqual(e.names(), ['town-hum']); state = 'evening-quiet'; e.run(3); assert.equal(e.w.alive.length, 0, 'gone before he speaks, five seconds later');
  state = 'evening-vest'; bus.emit('sound:play', { name: 'zip' }); assert.deepEqual(e.names(), ['zip']); e.run(1.2); state = 'evening-page'; const n = e.w.sources.length; e.run(20); assert.equal(e.w.alive.length, 0); assert.equal(e.w.sources.length, n); assert.equal(e.day.hush, 0);
});
test('the hum follows the needle, and it is only heard at the hut', () => {
  const bus = createBus(); let state = 'afternoon-needle'; const e = listen(bus, () => state); setClimate('winter'); for (const level of [0.3, 1, 0.5]) { bus.emit('sound:play', { name: 'hum', level }); e.run(1); assert.deepEqual(e.names(), ['hum']); } assert.deepEqual(e.w.bad, []); state = 'afternoon-back'; e.run(2); assert.equal(e.w.alive.length, 0);
});
test('summer: the street comes back with every "jetzt" and is gone when it was too soon twice', () => {
  setClimate('summer'); const bus = createBus(); let state = 'afternoon-hut'; const e = listen(bus, () => state); bus.emit('sound:play', { name: 'clack' }); state = 'afternoon-needle'; e.run(1.5); assert.deepEqual(e.names(), []); bus.emit('sound:play', { name: 'fridges' }); e.run(5); assert.deepEqual(e.names(), ['summer-street']);
  bus.emit('sound:play', { name: 'clack' }); e.run(1.5); assert.deepEqual(e.names(), []); bus.emit('sound:play', { name: 'fridges' }); e.run(5); assert.deepEqual(e.names(), ['summer-street']); state = 'afternoon-hold'; e.run(2); assert.deepEqual(e.names(), []); setClimate('winter'); state = 'afternoon-drop'; e.run(1); assert.deepEqual(e.names(), []);
});
test('the street with its power back: a fan only in summer, none of it in autumn and winter, and less of it in the rain', () => {
  const heard = (season: string) => { setClimate(season); const e = listen(createBus(), () => 'afternoon-drop', 0, { x: -1815, z: -218, yaw: 0 }); e.run(1); return e; };
  for (const [season, names] of [['winter', []], ['spring', ['spring-street']], ['summer', ['summer-street']], ['autumn', []]] as const) assert.deepEqual(heard(season).names(), names, season);
  const loud = () => { const { w, plug, day, run } = heard('summer'); run(3); assert.ok(day.board.names.length); const before = (node: unknown) => [...w.links].filter(([, to]) => to.has(node as object)).at(-1)![0]; return (before(before(plug.outside)) as unknown as { gain: Param }).gain.value; /* the volume stands before the direction */ };
  const dry = loud(); try { air.fall = 1; const wet = loud(); assert.ok(Math.abs(wet / dry - 0.4) < 0.01, `${wet} instead of ${dry}`); } finally { air.fall = 0; }
});
test('a pause ends all of it, a new game and the end of a section too', () => {
  const bus = createBus(), e = listen(bus, () => 'dawn-light'); roar(bus); e.run(1); bus.emit('ui:pause', { on: true }); e.day.update(0.1, false); assert.deepEqual(e.names(), []); bus.emit('ui:pause', { on: false }); e.run(0.3); assert.equal(e.names().length, 4); bus.emit('day3:end', { part: 'dawn' }); e.run(1); assert.equal(e.w.alive.length, 0); roar(bus); e.run(1); bus.emit('ui:restart', {}); e.run(1); assert.equal(e.w.alive.length, 0);
});
test('the whole day in one go: nothing sounds on from one section into the next', () => {
  for (const season of ['winter', 'summer'] as const) { const g = createGame3({ season }), e = listen(g.bus, () => g.story.state); play3(g, { each: () => { if (g.whole.turning) { e.run(3); assert.equal(e.w.alive.length, 0, `after ${g.whole.part}`); } else e.run(0.5); } }); e.run(4); assert.equal(e.w.alive.length, 0); assert.deepEqual(e.w.bad, []); }
});
test('no siren far away in a silence, nor in the scene before one; the generator is asked, not remembered', () => {
  let state = 'evening-ready'; const e = listen(createBus(), () => state); assert.ok(!e.day.still); for (state of ['dawn-light', 'dawn-plugs', 'dawn-dark', 'evening-zero', 'evening-dark', 'evening-town', 'evening-call', 'evening-quiet', 'evening-vest', 'evening-page']) assert.ok(e.day.still, state);
  const bus = createBus(), after = listen(bus, () => 'evening-dark'); bus.emit('sound:play', { name: 'generator-ends' }); bus.emit('ui:start', { continue: true }); assert.ok(after.day.hush < 0.5, 'a reload does not start it');
});
test('the two sounds from a file: fetched once, played round and round, and never begun after the bang', async () => {
  for (const f of ['town-cheers', 'washing-machine']) assert.ok(existsSync(new URL(`../public/day3/${f}.mp3`, import.meta.url)), f);
  const real = globalThis.fetch, asked: string[] = []; let answer = () => {}; const gate = new Promise<void>((done) => { answer = done; }); globalThis.fetch = (async (f: string) => { asked.push(f); await gate; return new Response(new Uint8Array(8)); }) as unknown as typeof fetch; const soon = () => new Promise((done) => setTimeout(done, 5));
  try {
    const bus = createBus(); let state = 'dawn-later'; const e = listen(bus, () => state); e.w.c.decodeAudioData = async () => ({ duration: 33 }); e.run(1); assert.deepEqual(asked, ['day3/town-cheers.mp3', 'day3/washing-machine.mp3'], 'before they are needed');
    state = 'dawn-light'; bus.emit('sound:play', { name: 'town-cheers' }); e.run(1); assert.equal(e.w.alive.length, 0, 'not there yet'); state = 'dawn-dark'; bus.emit('sound:stop', {}); e.run(0.3); answer(); await soon(); assert.equal(e.w.sources.length, 0, 'too late: it stays silent');
    state = 'dawn-light'; bus.emit('sound:play', { name: 'town-cheers' }); e.run(0.2); await soon(); assert.equal(e.w.alive.length, 1); e.run(60); assert.equal(e.w.alive.length, 1); assert.equal(asked.length, 2); state = 'dawn-dark'; bus.emit('sound:stop', {}); assert.ok(e.w.alive[0].to <= e.w.c.currentTime + 0.14, 'it breaks off'); e.run(0.3); assert.equal(e.w.alive.length, 0);
  } finally { globalThis.fetch = real; }
});
