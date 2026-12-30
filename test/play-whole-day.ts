// Plays the whole second day without a browser: the four players of the sections on one bus, joined by story/day2-whole.ts as in the game. For day2-whole.test.ts.
import { createBus } from '../src/core/bus.ts';
import { bySeason, climate, SEASONS, setClimate, weatherChoices } from '../src/core/climate.ts';
import { createRng } from '../src/core/rng.ts';
import { createWeather } from '../src/core/weather.ts';
import { MORNING } from '../src/story/day2-content.ts';
import { NIKOS, OWN } from '../src/story/day2-afternoon-content.ts';
import { createWhole, PARTS, type Part, type SavedDay, type Section } from '../src/story/day2-whole.ts';
import * as morning from './play-day2.ts';
import * as midday from './play-midday.ts';
import * as afternoon from './play-day2-afternoon.ts';
import * as evening from './play-day2-evening.ts';
import type { SheetView, Season } from '../src/core/events.ts';

export type Day = { morning: morning.Way; midday: midday.Noon; afternoon: afternoon.Way; evening: evening.Way; season: Season; /** As chosen in the menu; not given: changing weather. */ weather?: string };
/** Every season with every weather that the menu offers there, changing weather too. */
export const SKIES = (Object.keys(SEASONS) as Season[]).flatMap((season) => weatherChoices(season).map(([weather]) => ({ season, weather })));
const STEP = 8; // seconds of weather for each step of a player: about as long as he needs
type Any = Pick<Section, 'start' | 'restore'> & { snapshot(): object; readonly result: Section['result']; readonly log: unknown[]; rows: Section['rows'] };
/** A story as a section, without a world. */
const bare = (s: unknown): Section => { const { start, restore, snapshot, rows } = s as Any, story = s as Any; return { start, restore, save: snapshot, leave() {}, rows, get result() { return story.result; }, get log() { return story.log; } }; };
export type Whole = ReturnType<typeof createDay>;
export function createDay(day: Day) {
  const bus = createBus(), titles: Part[] = [], logs: string[] = [], clocks: string[] = []; let dark: (() => void) | null = null, kept: SavedDay | null = null, page: string[] = [], ends = 0;
  bus.on('sheet', (v: SheetView | null) => { if (v?.kind === 'page') page = v.lines; }); bus.on('evening:end', () => { ends++; }); bus.on('log:reset', () => { logs.length = 0; }); bus.on('log:add', (l) => { logs.push(`${l.time} ${l.from} ${l.to} ${l.text}`); }); bus.on('clock', ({ text }) => { clocks.push(text); });
  let weather: ReturnType<typeof createWeather> = null!, games: { morning: morning.Game; midday: midday.MiddayGame; afternoon: afternoon.Game; evening: evening.Game } = null!;
  const whole = createWhole({
    bus, title: (part, change) => { titles.push(part); dark = change; }, keep: () => { kept = JSON.parse(JSON.stringify(whole.save())); },
    make(of) {
      games = { morning: morning.createGame(day.morning, of('morning')), midday: midday.createMiddayGame(day.midday, of('midday')), afternoon: afternoon.createGame(day.afternoon, of('afternoon')), evening: evening.createGame(day.evening, of('evening')) };
      setClimate(day.season, day.weather); climate.start = bySeason(MORNING); weather = createWeather({ random: createRng(7) }); // as main.ts does, for the whole day
      return { morning: bare(games.morning.story), midday: bare(games.midday.story), afternoon: bare(games.afternoon.story), evening: bare(games.evening.story) };
    },
  });
  /** As ui.fade: what happens in the dark comes a moment later, and the game goes on asking meanwhile. */
  function pass() { d.whole.update(); d.whole.update(); const change = dark; dark = null; if (change) weather.settleDay(); change?.(); d.whole.update(); }
  /** The weather goes on, as in every frame of the game. */ const sky = () => weather.update(STEP);
  const d = { bus, whole, pass, sky, games, titles, logs, clocks, get kept() { return kept; }, get page() { return page; }, get ends() { return ends; }, dialog: () => games[whole.part].dialog }; return d;
}
export const saveOf = (d: Whole): SavedDay => JSON.parse(JSON.stringify(d.whole.save()));
/** From the beginning, or from where a save has put it, to the end. each: after every step. */
export function playDay(d: Whole, day: Day, { save, each }: { save?: SavedDay; each?(d: Whole): void } = {}) {
  if (save) { if (!d.whole.restore(save)) throw new Error('save refused'); } else d.whole.start(); const step = () => { d.sky(); each?.(d); };
  for (const part of PARTS) {
    d.pass(); if (d.whole.part !== part) continue; const g = d.games;
    if (part === 'morning') morning.play(g.morning, { ...day.morning, running: true, each: step }); if (part === 'midday') midday.playMidday(g.midday, { ...day.midday, running: true, each: step });
    if (part === 'afternoon') afternoon.play(g.afternoon, { ...day.afternoon, running: true, each: step }); if (part === 'evening') evening.play(g.evening, { ...day.evening, running: true, each: step }); step();
  }
}
/** A day with choices by chance. roll: 0..1 */
export function dayByChance(roll: () => number): Day {
  const pick = <T>(...of: readonly T[]): T => of[Math.floor(roll() * of.length)], yes = () => roll() < 0.5, { season, weather } = pick(...SKIES), operator = pick('free', 'ham'), ham = operator === 'ham', mine = pick(...OWN), niko = pick(...NIKOS);
  const first = pick('water', 'node'), kind = pick('kind', 'stern');
  return {
    season, weather, morning: { season, operator, pick: first, niko: kind, ask: yes(), ready: yes(), slip: yes(), walk: yes(), skipLesson: yes(), yesterday: pick({ played: false, first: null, lift: false }, { played: true, first: 'insulin', lift: false }, { played: true, first: 'oxygen', lift: true }), ...(roll() < 0.2 ? { wrong: { where: 'keller' } } : {}) },
    midday: { season, operator, vhf: ham && yes(), begin: pick('generator', 'rumour'), tell: [...pick<('a' | 'b' | 'c')[]>(['a'], ['b'], ['c', 'a'], ['c', 'b'])], kofler: pick('honest', 'evasive'), hurt: yes(), detours: yes(), stray: yes() },
    afternoon: { season, ham: ham && yes(), mine, niko, ...(niko === 'hochstand' ? { move: pick(undefined, 'laterne' as const, ...OWN.filter((o) => o !== mine)) } : {}), order: [...pick<('kofler' | 'boss' | 'toni')[]>(['kofler', 'boss', 'toni'], ['toni', 'boss', 'kofler'], ['boss', 'toni', 'kofler'])], toni: yes(), leak2: yes(), praise: yes(), walk: yes(), hail: yes() },
    evening: { season, ploner: pick('petek', 'cake'), tries: [...pick<('nine' | 'ploner')[]>([], ['nine'], ['ploner', 'nine'])], paul: pick('brave', 'new'), bed: pick('now', 'wake'), wrong: yes(), sharp: yes() },
  };
}
