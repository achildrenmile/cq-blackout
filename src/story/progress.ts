import { SEASONS } from '../core/climate.ts';
import { INCIDENTS } from './incidents.ts';
import { CONTACTS } from './station.ts';
import { REQUESTS } from './day1-content.ts';
import { HANDHELD, OPERATORS } from '../radio/operators.ts';
import type { Bus } from '../core/bus.ts';
import type { Climate } from '../core/climate.ts';
import type { OperatorId, Season } from '../core/events.ts';
import type { ModeId } from '../radio/propagation.ts';
// What somebody has already seen of the game, over all rounds. Stays in this browser, no account. The end page makes a short list of the rest.
type Kind = 'seasons' | 'operators' | 'contacts' | 'incidents' | 'radios' | 'missions';
/** What lies in the browser: for each kind the ids that were seen. Read with care, it may be old. */
export type Kept = Partial<Record<Kind, string[]>> & { rounds?: number };
const KINDS: Record<Kind, string[]> = { seasons: Object.keys(SEASONS), operators: ['free', 'ham'], contacts: Object.keys(CONTACTS), incidents: Object.keys(INCIDENTS), radios: Object.keys(HANDHELD), missions: Object.keys(REQUESTS) };
const NAMES: Record<string, string> = { branch: 'ein Ast am Weg', outage: 'das Aggregat fällt aus', blizzard: 'Schneesturm', hail: 'Hagel', cloudburst: 'Wolkenbruch', gale: 'Sturmböen', fogbank: 'eine Nebelbank' };
const NUMBER = ['', 'einer', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
const RADIO: Record<string, string> = { qo100: 'Satellit', cw: 'Morsen', sstv: 'Bilder über Funk', ssb: 'Kurzwelle' };
const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} und ${a.at(-1)}`);

export type Progress = ReturnType<typeof createProgress>;
/** store: { get(key), set(key, value) } */
export function createProgress(bus: Bus, store: { get(key: 'progress'): Kept | null | undefined; set(key: 'progress', value: Kept): void }, climate: Pick<Climate, 'season'>) {
  const old = store.get('progress') ?? {}, seen = Object.fromEntries((Object.entries(KINDS) as [Kind, string[]][]).map(([k, all]) => [k, all.filter((id) => Array.isArray(old[k]) && old[k].includes(id))])) as Record<Kind, string[]>;
  let rounds = Number.isInteger(old.rounds) && old.rounds! > 0 ? old.rounds! : 0;
  const save = () => store.set('progress', { ...seen, rounds });
  function note(kind: Kind, id: string) { if (!KINDS[kind].includes(id) || seen[kind].includes(id)) return; seen[kind].push(id); save(); }
  bus.on('contact', ({ id }) => note('contacts', id));
  bus.on('radio:contact', ({ mode }) => note('radios', mode));
  bus.on('help:arrived', ({ requestId }) => note('missions', requestId));
  bus.on('incident', ({ id }) => note('incidents', id));
  bus.on('end', ({ summary }) => { rounds++; note('seasons', climate.season); note('operators', summary.operator); save(); });
  const open = (kind: Kind) => KINDS[kind].filter((id) => !seen[kind].includes(id));
  return {
    seen, note, open, get rounds() { return rounds; },
    /** The season to try next: the first new one after the present, or simply the following one. */
    nextSeason(): Season { const all = KINDS.seasons, i = all.indexOf(climate.season), turn = [...all.slice(i + 1), ...all.slice(0, i)]; return (turn.find((s) => !seen.seasons.includes(s)) ?? turn[0]) as Season; },
    /** Everything there is, for whoever wants to see it: [{ id, items: [{ name, done }] }]. An emergency nobody has met yet stays a surprise: it has no name. */
    collection() {
      const names: Record<Kind, (id: string) => string | null> = { seasons: (id) => SEASONS[id as Season].label, operators: (id) => OPERATORS[id as OperatorId].label, radios: (id) => HANDHELD[id as ModeId].name, contacts: (id) => CONTACTS[id].label, missions: (id) => (seen.missions.includes(id) ? REQUESTS[id].title : null), incidents: (id) => NAMES[id] ?? id };
      return (['missions', 'seasons', 'operators', 'radios', 'contacts', 'incidents'] as const).map((kind) => ({ id: kind, items: KINDS[kind].map((id) => ({ name: names[kind](id), done: seen[kind].includes(id) })) }));
    },
    /** -> [[name, text]], at most three, nothing that has been done. */
    untried() {
      const rows: [name: string, text: string][] = [], seasons = open('seasons'), radios = open('radios'), contacts = open('contacts'), troubles = open('incidents'), missions = open('missions');
      if (missions.length) rows.push([missions.length > 1 ? 'Notfälle' : 'Notfall', missions.length > 1 ? `${NUMBER[missions.length] ?? missions.length}, die noch niemand gemeldet hat` : 'einer, den noch niemand gemeldet hat']);
      if (seasons.length) rows.push([seasons.length > 1 ? 'Jahreszeiten' : 'Jahreszeit', list(seasons.map((s) => SEASONS[s as Season].label))]);
      if (radios.length) rows.push([radios.length > 1 ? 'Funkgeräte' : 'Funkgerät', list(radios.map((id) => HANDHELD[id as ModeId].name))]);
      if (contacts.length) { const best = [...Object.keys(RADIO), ...contacts].filter((id, i, a) => contacts.includes(id) && a.indexOf(id) === i).slice(0, 2).map((id) => RADIO[id] ?? CONTACTS[id].label), rest = contacts.length - best.length; rows.push(['Funkstation', list(rest ? [...best, `${rest} weitere`] : best)]); }
      if (troubles.length) { const best = [...troubles.filter((id) => !['branch', 'outage'].includes(id)), ...troubles].filter((id, i, a) => a.indexOf(id) === i).slice(0, 2).map((id) => NAMES[id]), rest = troubles.length - best.length; rows.push(['Zwischenfälle', list(rest ? [...best, `${rest} weitere`] : best)]); }
      return rows.slice(0, 3);
    },
  };
}
