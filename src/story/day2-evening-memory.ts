// What the evening of day two needs to know of the day: day2-memory.ts, and the three answers that only the last page asks for. The names are those of `Remembered` in day2-midday.ts.
import { freshMemory, memoryFrom, memoryOf, type Day2Memory } from './day2-memory.ts';

export type EveningMemory = Day2Memory & {
  /** Midday: how Niko was waved back, how soon the rumour was put right, and when the light went out. */ niko: 'kind' | 'stern'; rumour: 'quick' | 'slow'; light: 'fish' | 'lost' | 'horn';
};
type Loose = { [K in keyof EveningMemory]?: unknown };
/** Any object: what is missing or unknown becomes the harmless answer. */
export const eveningMemoryOf = (data?: Loose | null): EveningMemory => ({ ...memoryOf(data), niko: data?.niko === 'stern' ? 'stern' : 'kind', rumour: data?.rumour === 'slow' ? 'slow' : 'quick', light: data?.light === 'fish' || data?.light === 'lost' ? data.light : 'horn' });
export const freshEveningMemory = (): EveningMemory => eveningMemoryOf(freshMemory());
/** For a test build that begins with the evening: ?part=evening&first=node&leak=honest&leak2=1&nodes=poor&niko=stern&rumour=slow&light=lost&petek=1 */
export const eveningMemoryFrom = (params: URLSearchParams, operator?: string | null) => eveningMemoryOf({ ...memoryFrom(params, operator), nodes: params.get('nodes') ?? 'good', leak2: params.has('leak2'), petekSeen: params.has('petek'), niko: params.get('niko'), rumour: params.get('rumour'), light: params.get('light') });
