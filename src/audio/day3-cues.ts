// When the sounds of day three are heard. The sections ask for them by name (`sound:play`); this file knows where they come from, when they have to be over, and what nobody asks for because it is simply there: the street in summer and spring, the fridge.
// The silences belong to the story as much as the sounds: after the bang, at zero, before the last sentence. A loop is only heard in the scenes named for it (SCENES), however it was asked for, and `silent`, `still` and `hush` quieten what is not made here.
import { climate } from '../core/climate.ts';
import { air } from '../core/weather.ts';
import { createSoundboard } from './day2-sounds.ts';
import { isSound3, prepare, SOUNDS3, type Sound3 } from './day3-sounds.ts';
import type { Bus } from '../core/bus.ts';
import type { Point, Stand } from '../core/events.ts';
import type { Sound } from './audio.ts';

/** local(): site coordinates to the world. */
export type Scene3 = { bus: Bus; audio: Pick<Sound, 'plug' | 'speaking'>; ear(): Stand; inside(): number; /** The generator runs. */ engine(): boolean; state(): string | null; local(x: number, z: number): Point };
type Wish = { at: Point | null; level: number };
/** Where a loop may be heard at all. States as text: a section may name its scenes before they are built. */
const CHEERING = ['dawn-light', 'dawn-plugs'], HUT = ['afternoon-hut', 'afternoon-needle', 'afternoon-drop', 'afternoon-hold', 'afternoon-tremble'], BEFORE = [...CHEERING, 'evening-zero', 'evening-town', 'evening-call'], LIT = ['evening-light', 'evening-seven', 'evening-door'];
const SCENES: Partial<Record<Sound3, string[]>> = { 'town-cheers': CHEERING, 'music-window': CHEERING, vacuum: CHEERING, 'washing-machine': CHEERING, hum: HUT, 'town-hum': ['evening-way', 'evening-town', 'evening-call'] };
/** The silences, and how much is left in them of generator, wind and crickets. The generator runs on after the bang, but for a moment nobody hears it; before the last sentence there is hardly any wind. */
const HUSH: Record<string, number> = { 'dawn-dark': 0.12, 'evening-dark': 0.4, 'evening-quiet': 0.3, 'evening-vest': 0.3, 'evening-page': 0 };
/** Seconds in which everything breaks off with the bang; seconds the west is dark after the second "too soon" (DARK in day3-afternoon-needle.ts). */
const CUT = 0.08, DARK = 3;

export function createDay3Sound({ bus, audio, ear, inside, engine, state, local }: Scene3) {
  const board = createSoundboard<Sound3>({ plug: () => audio.plug(), ear, speaking: () => audio.speaking, sounds: SOUNDS3 }), loop = (name: Sound3) => !!SOUNDS3[name].loop, cabinet = local(7.4, 6);
  const from: Partial<Record<Sound3, Point>> = { 'fridge-home': local(-6.4, -5.4), 'clap-indoors': local(-3, -3), 'switch-rotary': cabinet, 'mains-on': cabinet, 'generator-ends': local(9.2, 6.9), 'summer-street': { x: -1815, z: -218 }, 'spring-street': { x: -1815, z: -218 } };
  const asked = new Map<Sound3, Wish>(), own = new Set<Sound3>(); let fetched = false, streets: number | null = null /* that are back; null: a save, nobody counted */, dark = 0;
  const now = () => state() ?? '', fits = (name: Sound3, s: string) => SCENES[name]?.includes(s) ?? true;

  /** The loops of this moment and how loud. */
  function wanted(): Map<Sound3, Wish> {
    const s = now(), w = new Map<Sound3, Wish>();
    for (const [name, o] of asked) if (fits(name, s)) w.set(name, o); else asked.delete(name);
    const street = climate.season === 'summer' ? 'summer-street' : climate.season === 'spring' ? 'spring-street' : null; // in autumn and winter it is dusk, and the windows are seen
    if (street && dark <= 0) { const level = s === 'afternoon-needle' ? (streets === null ? 0.6 : Math.min(1, streets / 4)) : s === 'afternoon-drop' || s === 'afternoon-back' ? 1 : 0; if (level) w.set(street, { at: from[street]!, level: level * (1 - 0.6 * Math.min(1, air.fall * 2)) }); } // in the rain most windows are shut
    if (LIT.includes(s) && inside() > 0.5) w.set('fridge-home', { at: from['fridge-home']!, level: 1 }); return w;
  }
  const seconds = () => (now() === 'dawn-dark' ? CUT : undefined);
  function cut() { board.stop(undefined, seconds()); own.clear(); asked.clear(); }

  bus.on('sound:play', ({ name, at, level = 1 }) => {
    if (!isSound3(name)) return; const o = { at: at ?? from[name] ?? null, level }; if (loop(name)) asked.set(name, o); else board.play(name, o);
    if (name === 'clack') { streets = 0; if (now() === 'afternoon-needle') dark = DARK; } else if (name === 'fridges') streets = (streets ?? 0) + 1;
  });
  bus.on('sound:stop', ({ name }) => { if (!name) { cut(); return; } if (isSound3(name)) { asked.delete(name); own.delete(name); board.stop(name); } });
  bus.on('ui:pause', (e) => board.pause(e.on));
  for (const type of ['ui:start', 'ui:restart', 'day3:end'] as const) bus.on(type, () => { cut(); streets = null; dark = 0; });

  return {
    board,
    /** A scene that begins in silence: the music breaks off instead of fading for seconds. */ get silent() { return now() in HUSH; },
    /** No siren may begin far away: in the silences, and just before them, because it sounds for a while. */ get still() { return now() in HUSH || BEFORE.includes(now()); },
    /** 0..1, for generator, wind and crickets. Whoever goes to zero first still hears the generator. */ get hush() { return now() === 'evening-dark' && engine() ? 1 : HUSH[now()] ?? 1; },
    /** Every frame, also while the game pauses. */
    update(dt: number, running = true) {
      if (running) { dark = Math.max(0, dark - dt); const w = wanted(), soon = seconds(); for (const name of own) if (!w.has(name)) { board.stop(name, soon); own.delete(name); } for (const [name, o] of w) if (board.play(name, o)) own.add(name); }
      if (!fetched && now().startsWith('dawn')) { const p = audio.plug(); if (p) { fetched = true; void prepare(p.ctx); } }
      board.update();
    },
  };
}
