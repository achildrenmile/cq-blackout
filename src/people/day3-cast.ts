// The people whom only day three has, one look for all four sections. Everybody else: day2-cast.ts. Pure, runs in Node; only day three may import this.
import { climate } from '../core/climate.ts';
import { MITZI } from './mitzi.ts';
import type { Spawn } from './people.ts';

export type Dress = Pick<Spawn, 'role' | 'model' | 'look' | 'scale'>;
export type Who3 = 'stromberger' | 'paul' | 'mitzi';
/** Functions: the season of a test is only known when they are asked for. */
export const CAST3: Record<Who3, () => Dress> = {
  stromberger: () => ({ role: 'patrol', model: 'woman2', look: { hair: 0x857f78, vest: 0xc7731a, word: '', ...(climate.season === 'winter' || climate.season === 'autumn' ? { coat: 0x24384f, quilt: 0.4 } : {}) } }), // grey hair, orange vest without a word on it
  mitzi: () => MITZI, // as on the first two days
  paul: () => ({ role: 'patrol', model: 'man2', look: { coat: 0x2f4a4d, quilt: 0.5 }, scale: 0.88 }),
};
