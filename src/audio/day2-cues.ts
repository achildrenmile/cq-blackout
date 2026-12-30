// When the sounds of day two are heard. Listens to what the four sections send anyway, so the stories know nothing of sound; what has no event yet can be asked for with `sound:play` and `sound:stop`.
// Loops belong to a state of the story (wanted()), like the music: they come and go with it, also after a cut, a pause or a save. Single sounds belong to one moment.
import { bySeason, climate, type BySeason } from '../core/climate.ts';
import { kind } from '../core/weather.ts';
import { DIALOGS as MIDDAY, SCENE } from '../story/day2-midday-content.ts';
import { DIALOGS as AFTERNOON } from '../story/day2-afternoon-content.ts';
import { DIALOGS as EVENING } from '../story/day2-evening-content.ts';
import { STOPS } from '../world/day2-ground.ts';
import { createSoundboard, isLoop, isSound, type SoundName } from './day2-sounds.ts';
import type { Bus } from '../core/bus.ts';
import type { Point, Stand, StoryState } from '../core/events.ts';
import type { Sound } from './audio.ts';

/** Where things stand. local(): site coordinates to the world. */
export type Scene = { bus: Bus; audio: Pick<Sound, 'plug' | 'speaking'>; ear(): Stand; inside(): number; state(): StoryState | null; local(x: number, z: number): Point; generator: Point; node: Point };
/** What the seasons change: the storm of the evening, what comes down in it, the sign in the afternoon, the end of midday. Autumn has a gale and trees, never thunder. */
const SOUND: BySeason<{ storm: SoundName; night: SoundName; sign: SoundName; noon: SoundName; thunder: boolean }> = {
  winter: { storm: 'storm-snow', night: 'slope', sign: 'far-thump', noon: 'roof-snow', thunder: false },
  spring: { storm: 'storm-rain', night: 'slope' /* stones in the brook */, sign: 'brook-high', noon: 'thunder-far', thunder: true },
  summer: { storm: 'storm-rain', night: 'slope', sign: 'brook', noon: 'thunder-far', thunder: true },
  autumn: { storm: 'storm-wind', night: 'trees-fall', sign: 'tree-cracks', noon: 'roof-rattle', thunder: false },
};
/** All sentences in a table, however it is divided. */
const sentences = (o: unknown): string[] => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(sentences) : []);
const NEAR = 90; // metres from the Leuchtturm; further away none of its loops is made at all
/** How much of the storm is heard in each scene of the evening. */
const STORM: Partial<Record<StoryState, number>> = { storm: 0.45, order: 0.55, list: 0.7, door: 0.9, count: 1, quiet: 0.8, late: 0.3, finish: 0.15 };
const CROWD: Partial<Record<StoryState, number>> = { down: 1, unplug: 1, question: 0.8, truth: 0.7, air: 0.5 };

export function createDay2Sound({ bus, audio, ear, inside, state, local, generator, node }: Scene) {
  const board = createSoundboard({ plug: () => audio.plug(), ear, speaking: () => audio.speaking }), now = () => bySeason(SOUND);
  const at = { desk: local(2.2, -4.3), eaves: local(-2.5, 1.2), roof: local(3, -1), street: local(-4, 30), tree: local(-14, 16), door: local(0, 0.4), drive: local(...STOPS.tank.at) };
  const from: Partial<Record<SoundName, Point>> = { 'far-radio': at.desk, 'roof-drops': at.eaves, blackbird: at.tree, 'node-wakes': node, 'mesh-storm': node, 'generator-stumble': generator, 'generator-stop': generator, 'generator-start': generator, crowd: at.street, 'truck-comes': at.drive, 'truck-idle': at.drive, 'truck-reverse': at.drive, 'air-brake': at.drive, horn: at.drive, 'hose-pump': generator, 'door-people': at.door, 'roof-snow': at.roof, 'roof-rattle': at.roof };
  let truck = false, pumping = false, water = false, light: boolean | null = null, on: boolean | null = null, works = false, shown = '', yard = false, over = false, thunderIn = 14;
  const asked = new Map<SoundName, { at: Point | null; level: number }>(), own = new Set<SoundName>();
  const play = (name: SoundName, level = 1) => board.play(name, { at: from[name] ?? null, level });

  /** The loops of this moment and how loud. */
  function wanted(): Map<SoundName, { at: Point | null; level: number }> {
    const s = state(), w = new Map<SoundName, { at: Point | null; level: number }>(), add = (name: SoundName, level = 1) => { if (level > 0) w.set(name, { at: from[name] ?? null, level }); }; if (!s || over) return w;
    const e = ear(), home = Math.hypot(at.door.x - e.x, at.door.z - e.z) < NEAR, morning = s === 'wake' || s === 'lesson';
    if (home) {
      if (morning && inside() > 0.5) add('far-radio'); if (morning || s === 'desk' || s === 'pick' || s === 'report') { if (climate.season === 'winter' || kind() === 'rain') add('roof-drops'); else if (climate.season !== 'autumn') add('blackbird'); } // no blackbird sings in October
      add('crowd', CROWD[s] ?? 0); if (truck && s === 'drive' && !board.has('truck-comes')) add('truck-idle'); if (pumping && s === 'hose') add('hose-pump'); add(now().storm, STORM[s] ?? 0);
    }
    if (water && s === 'thump') add(now().sign); for (const [name, o] of asked) w.set(name, o); return w;
  }
  /** Another place or time, or the end: everything fades. What belongs to the new scene comes by itself. */
  function cut() { board.stop(); own.clear(); asked.clear(); truck = pumping = water = false; shown = ''; }
  function fresh() { cut(); light = on = null; works = yard = over = false; thunderIn = 14; }

  bus.on('sound:play', ({ name, at: place, level = 1 }) => { if (!isSound(name)) return; const p = place ?? from[name] ?? null; if (isLoop(name)) asked.set(name, { at: p, level }); else board.play(name, { at: p, level }); });
  bus.on('sound:stop', ({ name }) => { if (!name) { cut(); return; } if (isSound(name)) { asked.delete(name); own.delete(name); board.stop(name); } });
  bus.on('ui:pause', (e) => board.pause(e.on));
  for (const type of ['ui:start', 'ui:restart'] as const) bus.on(type, fresh);
  for (const type of ['scene:go', 'midday:cut', 'travel:skip', 'morning:end', 'midday:end', 'afternoon:end'] as const) bus.on(type, cut);
  bus.on('evening:end', () => { cut(); over = true; }); // the other sections go on into the next one

  // the first message after a start or a save only says how things stand
  bus.on('node:morning', (e) => { if (on === false && e.on) play('node-wakes'); if (on !== null && !works && e.works) play('mesh-storm'); on = e.on; works = e.works; });
  bus.on('midday:light', (e) => { if (light !== null && !e.restored && light !== e.on) play(e.on ? 'generator-start' : 'generator-stop'); light = e.on; });
  bus.on('midday:horn', () => { truck = true; play('horn'); play('horn-radio'); });
  bus.on('midday:cast', (e) => { if (e.rudi && truck) { truck = false; play('air-brake'); } }); // he stands, and climbs out
  bus.on('work', (w) => { pumping = !!w?.held; });
  bus.on('scene:go', ({ to }) => { yard = to === 'yard'; });
  bus.on('scene:there', () => { if (!yard) return; yard = false; if (isLoop(now().sign)) water = true; else play(now().sign); });
  bus.on('aside', ({ text }) => { if (text && sentences(SCENE.end).includes(text)) play(now().noon, 0.8); });
  /** Windows that are a moment one hears, known by who speaks and what can be answered. The same window may be sent again, the sound is not. */
  const moments: [windowIs: { speaker: string; choices?: { label: string }[] } | undefined, does: () => void][] = [
    [MIDDAY.cough, () => play('generator-stumble')], [MIDDAY.gate, () => play('truck-comes')], [AFTERNOON.babble, () => play('pmr-babble')],
    [EVENING.door, () => play('door-people')], [EVENING.rumble, () => { play(now().night); play('cups'); }],
  ];
  bus.on('dialog', (d) => {
    const key = `${d.speaker}|${d.choices.map((c) => c.label).join('|')}`; if (key === shown) return; shown = key;
    moments.find(([w]) => w && `${w.speaker}|${w.choices?.map((c) => c.label).join('|')}` === key)?.[1]();
  });
  bus.on('dialog:close', () => { shown = ''; });

  return {
    board,
    /** Every frame, also while the game pauses. */
    update(dt: number, running = true) {
      if (running) {
        const w = wanted(); for (const name of own) if (!w.has(name)) { board.stop(name); own.delete(name); } for (const [name, o] of w) if (board.play(name, o)) own.add(name);
        const s = state(); if (!over && now().thunder && (s === 'order' || s === 'list' || s === 'door') && !audio.speaking && (thunderIn -= dt) < 0) { thunderIn = 28 + Math.random() * 30; play('thunder-far', 0.75); }
      }
      board.update();
    },
  };
}
