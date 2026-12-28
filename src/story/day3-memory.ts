// What day three remembers: what day two has left behind, and under the name of each section what the player has decided in it. Ids, numbers and yes or no, no sentences. docs/day3/script.md lists it under "What it takes over from day two".
// ANSWERS is the one place where an answer is written down: its type, its default, the check of a save and the address of a test build all come from there. So a wrong name does not compile, neither where it is written nor where it is read.
import { memoryOf, type Day2Memory, type Handed } from './day2-memory.ts';
import type { OperatorId } from '../core/events.ts';

export type Part3 = 'dawn' | 'forenoon' | 'afternoon' | 'evening';
export const PARTS3: Part3[] = ['dawn', 'forenoon', 'afternoon', 'evening'];
export const isPart3 = (id: unknown): id is Part3 => PARTS3.includes(id as Part3);

/** Everything an answer can be. The first one is the harmless one, it holds until the section has been played and for whoever begins later in the day. Each section changes only its own block. */
const ANSWERS = {
  dawn: {
    /** What the yard was told about when the power comes: that nobody knows, at eight, or nothing. */ news: ['true', 'eight', 'quiet'],
    /** Plugs pulled at the first light. */ plugs: [0, 1, 2, 3],
  },
  forenoon: {
    /** The sentences of the announcement. Two of the four are chosen. */ heat: [true, false], lamp: [true, false], lift: [false, true], water: [false, true],
    /** The wording that was tried first. */ wording: ['short', 'official', 'fine'],
    /** The quarter without an answer. */ linden: ['honest', 'guess'], /** Who has walked there with the player. */ walked: ['toni', 'kofler'],
  },
  afternoon: {
    /** How often "now" came too soon, 2: twice or more. */ hasty: [0, 1, 2],
    /** While the needle trembled two people asked: the player has waited, or pressed the key. */ rescue: ['waited', 'pressed'],
  },
  evening: {
    /** The player has done the washing-up. */ washed: [false, true], /** Where the radio lies at the end. */ radio: ['charger', 'pocket', 'bedside'],
  },
} as const satisfies Record<Part3, Record<string, readonly (string | number | boolean)[]>>;
type Answers = { -readonly [P in Part3]: { -readonly [K in keyof typeof ANSWERS[P]]: typeof ANSWERS[P][K] extends readonly (infer V)[] ? V : never } };
/** Answers of one section. */
export type AnswersOf<P extends Part3> = Answers[P];

export type Day3Memory = Answers & {
  operator: OperatorId;
  /** Which days were played to their end in this browser. Whoever has not played day two is told what happened, and the last page keeps silent about it. */ played: { one: boolean; two: boolean };
  /** The answers of day two; the harmless ones if it was not played. */ before: Omit<Day2Memory, 'operator'>;
};
/** A memory before it was looked at: from a save, an address or a test. */
export type Loose3 = { [P in Part3]?: { [K in keyof Answers[P]]?: unknown } } & { operator?: unknown; played?: { one?: unknown; two?: unknown }; before?: Partial<Record<keyof Day2Memory, unknown>> };

const object = (v: unknown) => (v && typeof v === 'object' ? v as Record<string, unknown> : {});
/** Compared as text, so that the address can hold numbers and yes or no too. */
function answersOf(part: Part3, data: unknown) { const given = object(data); return Object.fromEntries(Object.entries<readonly unknown[]>(ANSWERS[part]).map(([k, can]) => [k, can.find((v) => String(v) === String(given[k])) ?? can[0]])); }
/** Any object, for example a damaged save: what is missing or unknown becomes the harmless answer. */
export function memory3Of(data?: Loose3 | null): Day3Memory {
  const d = object(data), played = object(d.played), { operator: _, ...before } = memoryOf(object(d.before));
  return { operator: d.operator === 'ham' ? 'ham' : 'free', played: { one: played.one === true, two: played.two === true }, before, ...Object.fromEntries(PARTS3.map((p) => [p, answersOf(p, d[p])])) as Answers };
}
/** The end of day two becomes the beginning of day three. */
export const afterDayTwo = (two: Day2Memory, one: boolean): Day3Memory => memory3Of({ operator: two.operator, played: { one, two: true }, before: two });
/** The night lies in between: the clock begins anew and all batteries were charged. What has been used is still known. */
export const overnight = (from: Handed | null | undefined): Handed => ({ clock: 0, used: [...from?.used ?? []], cells: {} });
/** For a test build: ?day=3&part=afternoon&operator=ham&nodes=poor&forenoon.linden=guess&forenoon.lift=true. The answers of day two have the names they have there (memoryFrom in day2-memory.ts). */
export function memory3From(params: URLSearchParams, known: Day3Memory): Day3Memory {
  const before: Record<string, unknown> = { ...known.before }; for (const k of Object.keys(before)) if (params.has(k)) before[k] = params.get(k); if (params.has('leak2')) before.leak2 = true; if (params.has('petek')) before.petekSeen = true;
  return memory3Of({ operator: params.get('operator') ?? known.operator, played: known.played, before, ...Object.fromEntries(PARTS3.map((p) => [p, Object.fromEntries(Object.entries(known[p]).map(([k, v]) => [k, params.get(`${p}.${k}`) ?? v]))])) });
}
