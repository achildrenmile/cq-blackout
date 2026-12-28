// What day two remembers from one section to the next: a plain object, ids and yes or no, no sentences. docs/day2/*-script.md list it under "Remembered".
// Every section starts from such an object and gives it back with its own answers added. Each answer stands here once, whoever needs it reads it here.
import { climate } from '../core/climate.ts';
import type { OperatorId } from '../core/events.ts';
import type { Quality } from '../radio/coverage.ts';
import type { ModeId } from '../radio/propagation.ts';
import type { Shared } from './exchange.ts';

export type Day2Memory = {
  operator: OperatorId;
  /** Morning: what went out first, the water for the Sonnwendhof or the message that needed the node, and how Niko was spoken to. */ first: 'water' | 'node'; niko: 'kind' | 'stern';
  /** Midday: how soon the rumour was put right; when the generator has stopped, see DarkAt; and the shop: not mentioned on open radio, or mentioned, and what the player said to Frau Kofler about it. */
  rumour: 'quick' | 'slow'; light: 'fish' | 'lost' | 'horn'; kofler: 'trusts' | 'honest' | 'evasive';
  /** Afternoon: null and false until it has been played. nodes: how many houses the two nodes reach in the end. */ nodes: Quality | null; leak2: boolean; petekSeen: boolean;
  /** Evening, for day three: how Herr Ploner was talked into coming. */ ploner: 'petek' | 'cake' | null;
};
type Loose = { [K in keyof Day2Memory]?: unknown };
const one = <T extends string>(value: unknown, known: readonly T[], or: T) => (known.includes(value as T) ? value as T : or);
/** Any object, for example a damaged save: what is missing or unknown becomes the harmless answer. */
export const memoryOf = (data?: Loose | null): Day2Memory => ({
  operator: data?.operator === 'ham' ? 'ham' : 'free', first: one(data?.first, ['water', 'node'], 'water'), niko: one(data?.niko, ['kind', 'stern'], 'kind'),
  rumour: one(data?.rumour, ['quick', 'slow'], 'quick'), light: one(data?.light, ['fish', 'lost', 'horn'], 'horn'), kofler: one(data?.kofler, ['trusts', 'honest', 'evasive'], 'trusts'),
  nodes: data?.nodes === 'good' || data?.nodes === 'medium' || data?.nodes === 'poor' ? data.nodes : null, leak2: data?.leak2 === true, petekSeen: data?.petekSeen === true,
  ploner: data?.ploner === 'petek' || data?.ploner === 'cake' ? data.ploner : null,
});
export const freshMemory = (): Day2Memory => memoryOf();
/** The shop was mentioned on open radio. */
export const leaked = (m: Pick<Day2Memory, 'kofler'>) => m.kofler !== 'trusts';
/** For a test build that begins in the middle of the day: ?part=evening&operator=ham&first=node&niko=stern&rumour=slow&light=lost&kofler=honest&nodes=poor&leak2&petek */
export const memoryFrom = (params: URLSearchParams, operator?: string | null) => memoryOf({ ...Object.fromEntries(['first', 'niko', 'rumour', 'light', 'kofler', 'nodes', 'ploner'].map((k) => [k, params.get(k)])), operator: params.get('operator') ?? operator, leak2: params.has('leak2'), petekSeen: params.has('petek') });

const SECONDS = 10; // real seconds for a minute of the game
/** What goes on through the whole day besides the memory: the clock in minutes, the batteries, and what has been used. */
export type Handed = { clock: number; used: ModeId[] } & Pick<Shared, 'cells'>;
export const handOver = (s: Shared, shift = 0): Handed => ({ clock: climate.start + s.elapsed / SECONDS + shift, used: [...s.used], cells: { ...s.cells } });
/** The state a section begins with. begins: the clock at the earliest; it never goes back. */
export const takeOver = (from: Handed | null | undefined, begins: number): Pick<Shared, 'elapsed' | 'battery' | 'cells' | 'used'> => ({ elapsed: (Math.max(begins, from?.clock ?? 0) - climate.start) * SECONDS, battery: from?.cells.pmr ?? 100 /* every section begins with PMR in the hand */, cells: { ...from?.cells }, used: [...from?.used ?? []] });
/** The clock counts from the morning of the season. A save says which one that was, so that another season leaves the clock alone. */
export function sameClock(s: Pick<Shared, 'elapsed'>, begun: unknown) { if (typeof begun === 'number') s.elapsed += (begun - climate.start) * SECONDS; }
