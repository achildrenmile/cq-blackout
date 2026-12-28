// What day two remembers from one section to the next: a plain object, ids and yes or no, no sentences. docs/day2/*-script.md list it under "Remembered".
// Every section starts from such an object and gives it back with its own answers added. Only what a later section really uses stands here.
import type { OperatorId } from '../core/events.ts';
import type { Quality } from '../radio/coverage.ts';

export type Day2Memory = {
  operator: OperatorId;
  /** Morning: what went out first, the water for the Sonnwendhof or the message that needed the node. */ first: 'water' | 'node';
  /** Midday: the address of the shop went out on open radio, and what the player said to Frau Kofler about it (null: there was nothing to say). */ leak: boolean; answer: 'honest' | 'evasive' | null;
  /** Afternoon: null and false until it has been played. nodes: how many houses the two nodes reach in the end. */ nodes: Quality | null; leak2: boolean; petekSeen: boolean;
};
export const freshMemory = (): Day2Memory => ({ operator: 'free', first: 'water', leak: false, answer: null, nodes: null, leak2: false, petekSeen: false });
/** Any object, for example an old save: what is missing or unknown becomes the harmless answer. */
export function memoryOf(data?: { [K in keyof Day2Memory]?: unknown } | null): Day2Memory {
  const leak = data?.leak === true;
  return {
    operator: data?.operator === 'ham' ? 'ham' : 'free', first: data?.first === 'node' ? 'node' : 'water', leak, answer: leak ? (data?.answer === 'evasive' ? 'evasive' : 'honest') : null,
    nodes: data?.nodes === 'good' || data?.nodes === 'medium' || data?.nodes === 'poor' ? data.nodes : null, leak2: data?.leak2 === true, petekSeen: data?.petekSeen === true,
  };
}
/** For a test build that begins in the middle of the day: ?first=node&leak=honest&operator=ham */
export const memoryFrom = (params: URLSearchParams, operator?: string | null) => { const leak = params.get('leak'); return memoryOf({ operator: params.get('operator') ?? operator, first: params.get('first'), leak: leak === 'honest' || leak === 'evasive', answer: leak }); };
