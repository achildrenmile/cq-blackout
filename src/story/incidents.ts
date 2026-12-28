import { LIVE, climate } from '../core/climate.ts';
import type { AsideLine, Season, StoryState, WeatherId } from '../core/events.ts';
import type { Burst, Weather } from '../core/weather.ts';
// What goes wrong on top of the mission: at random, and only what fits the season in Auenbruck. Nothing here can stop the mission.
// `air` replaces the weather for `time` seconds; `lead` comes before it with the words `warn`: the wind rises; `fixed` names the chosen weather in which it may still happen; `when(world)` limits the place; `story`: not by chance, the story brings it (suspense.ts).
export type IncidentId = 'blizzard' | 'hail' | 'cloudburst' | 'gale' | 'fogbank' | 'branch' | 'outage';
type Around = { outdoors: boolean; onHill: boolean; wayAhead: number; powered: boolean; fromHouse: number; busy: boolean };
type Incident = { seasons: Season[]; start: string; hill?: string; then?: IncidentId; when?: (w: Around) => boolean; story?: boolean }
  & ({ air: Burst['air']; time: [number, number]; label: string; temp?: number; over?: number; fixed: WeatherId[]; lead?: Burst['air']; warn?: string; end: string } | { air?: undefined; lead?: undefined; warn?: undefined });
type Actions = { weather: Weather['burst']; branch(): boolean; ahead(): boolean; outage(): void; say(text: string, when?: () => boolean): void; seen?(id: string): void };
export const INCIDENTS: Record<IncidentId, Incident> = {
  blizzard: { seasons: ['winter'], fixed: ['wet', 'heavy'], time: [60, 85], label: 'Schneesturm', temp: -6, air: { cloud: 1, fall: 1, fog: 1, wind: 1 }, lead: { cloud: 1, wind: 0.85 }, warn: 'Gerti: „Der Wind wird stärker. Da kommt gleich ein Schneesturm.“', start: 'Gerti: „Schneesturm! Kopf runter, bleib am Weg.“', hill: 'Gerti: „Schneesturm! Dort oben siehst du gleich nichts mehr. Bleib am Weg.“', end: 'Gerti: „Der Schneesturm ist durch.“' },
  hail: { seasons: ['spring', 'summer'], fixed: ['wet', 'storm'], time: [32, 48], label: 'Hagel', temp: 9, air: { cloud: 1, fall: 0.7, fog: 0.1, wind: 0.8, thunder: 1, hail: 1 }, lead: { cloud: 1, wind: 0.75 }, warn: 'Gerti: „Der Wind frischt auf, und im Westen ist es ganz schwarz. Da kommt was.“', start: 'Gerti: „Hagel! Stell dich unter, wenn du kannst.“', hill: 'Gerti: „Hagel! Weg von den hohen Bäumen und Kopf schützen.“', end: 'Gerti: „Der Hagel ist vorbei. Schau, ob die Antennen noch stehen.“' },
  cloudburst: { seasons: ['summer', 'autumn'], fixed: ['wet', 'storm'], time: [50, 75], label: 'Wolkenbruch', air: { cloud: 1, fall: 1, fog: 0.35, wind: 0.5 }, lead: { cloud: 1, wind: 0.6 }, warn: 'Gerti: „Der Wind frischt auf. Gleich schüttet es.“', start: 'Gerti: „Wolkenbruch! Die Unterführungen laufen voll, bleib auf der Straße.“', hill: 'Gerti: „Wolkenbruch! Bleib am Weg, daneben wird alles rutschig.“', end: 'Gerti: „Es lässt nach. Die Feuerwehr pumpt noch.“' },
  gale: { seasons: ['spring', 'autumn'], fixed: ['wet'], time: [45, 70], label: 'Sturmböen', air: { cloud: 0.9, fall: 0.35, wind: 1 }, then: 'branch', lead: { cloud: 0.9, wind: 0.6 }, warn: 'Gerti: „Hörst du den Wind? Er wird stärker.“', start: 'Gerti: „Sturmböen! Pass auf herabfallende Äste auf.“', end: 'Gerti: „Der Wind lässt nach.“' },
  fogbank: { seasons: ['autumn', 'winter'], fixed: [], time: [70, 100], label: 'Nebel', over: 45, air: { cloud: 0.6, fall: 0, fog: 1, wind: 0.05 }, start: 'Gerti: „Vom See zieht Nebel herein. Leucht auf den Weg.“', end: 'Gerti: „Der Nebel reißt auf.“' },
  branch: { seasons: ['winter', 'spring', 'summer', 'autumn'], when: (w) => w.outdoors && w.wayAhead > 60, start: 'Vor dir ist ein Ast auf den Weg gefallen. Zieh ihn zur Seite.' },
  outage: { story: true, seasons: ['winter', 'spring', 'summer', 'autumn'], when: (w) => w.powered && w.fromHouse < 60, start: 'Das Notstromaggregat ist ausgefallen! Es steht rechts vom Eingang.' },
};
/** The words of Gerti in `Gerti: „…“`, or null when nobody says it. They are recorded (audio/voice-lines.ts) and heard over the radio (main.ts). */
export const byGerti = (text: string) => /^Gerti: [„“](.+)[“”]$/.exec(text)?.[1] ?? null;
/** What she says about the weather, as a line on the way (asides.ts): it waits for whoever speaks, for a dialog and for a contact on the radio, but not until the storm is over. */
export const weatherLine = (text: string): AsideLine | null => { const words = byGerti(text); return words === null ? null : { speaker: 'Gerti, über Funk', text: words, voice: 'gerti', signal: true, keep: true, calm: true, wait: 25 }; };
const LEAD = 45; // seconds of rising wind before a storm
const FIRST: [number, number] = [45, 90], GAP: [number, number] = [75, 140], STATES: StoryState[] = ['request', 'climb', 'place', 'return', 'send2', 'dispatch', 'arrival'];

/**
 * world(): { outdoors, onHill, wayAhead, powered, fromHouse, busy }  where the player is; busy = a dialog is open
 * act: { weather(spec, seconds), branch() -> placed?, ahead() -> the branch still lies ahead, outage(), say(text, when) }
 */
export function createIncidents({ world, act, random = Math.random }: { world(): Around; act: Actions; random?: () => number }) {
  const between = ([a, b]: [number, number]) => a + (b - a) * random(), fits = (i: Incident) => !i.story && i.seasons.includes(climate.season) && (!i.air || climate.weather === LIVE || i.fixed.includes(climate.weather as WeatherId));
  let left = between(FIRST), used: IncidentId[] = [], spell: { id: IncidentId; left: number; lead?: boolean } | null = null, next: IncidentId | null = null;
  function strike(id: IncidentId) { const i = INCIDENTS[id]; if (i.air) { const time = between(i.time); spell = { id, left: time }; act.weather(i, time); } act.say(world().onHill && i.hill ? i.hill : i.start, id === 'branch' ? act.ahead : undefined); }
  function begin(id: IncidentId) {
    const i = INCIDENTS[id], w = world(); if (!i || (i.when && !i.when(w))) return false;
    if (id === 'branch' && !act.branch()) return false; if (id === 'outage') act.outage();
    if (i.lead) { spell = { id, left: LEAD, lead: true }; act.weather({ air: i.lead, over: LEAD }, LEAD + 1); act.say(i.warn!); } else strike(id);
    act.seen?.(id); used.push(id); left = between(GAP); return true;
  }
  return {
    get now() { return spell?.id ?? null; }, begin,
    reset() { left = between(FIRST); used = []; next = null; if (spell) act.weather(null); spell = null; },
    /** Every frame of the running game. */
    update(dt: number, state: StoryState) {
      if (spell?.lead) { if ((spell.left -= dt) < 0) strike(spell.id); }
      else if (spell && (spell.left -= dt) < 0) { const i = INCIDENTS[spell.id]; spell = null; act.say((i as { end: string }).end); next = i.then ?? null; if (next) left = Math.min(left, 12); }
      if (!STATES.includes(state) || spell || (left -= dt) > 0 || world().busy) return;
      let pool = (Object.keys(INCIDENTS) as IncidentId[]).filter((id) => fits(INCIDENTS[id])); const fresh = pool.filter((id) => !used.includes(id)); if (fresh.length) pool = fresh; else used = [];
      if (next && !used.includes(next)) pool = [next]; next = null;
      while (pool.length) { const [id] = pool.splice(Math.floor(random() * pool.length), 1); if (begin(id)) return; } left = 15; // nothing fits here, look again soon
    },
  };
}
