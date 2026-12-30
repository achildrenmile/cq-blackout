// The people of day two. Pure, runs in Node; only day two may import this.
import { bySeason } from '../core/climate.ts';
import type { Spawn } from './people.ts';

export type Who = 'niko' | 'kofler' | 'brandstaetter' | 'petek' | 'toni' | 'rudi';
type Dress = Pick<Spawn, 'role' | 'model' | 'look' | 'scale'>;
const DOWN = { coat: 0x6d1f22, quilt: 1 };
/** Niko's clothes: a quilted jacket, a light one in April, a cap in July. */
const NIKO = bySeason<Dress['look']>({ winter: DOWN, spring: { coat: 0x7d2426, quilt: .5 }, summer: { cap: 0x8a1c1c }, autumn: DOWN });
/** How the people of day two look. Heads that nobody else has (test/day2-world.test.ts), so each is known again at a glance, also from behind. */
export const CAST: Record<Who, Dress> = {
  niko: { role: 'patrol', model: 'man4', look: { hair: 0x94703c, ...NIKO } }, // 19, fair hair, red
  kofler: { role: 'police' },
  brandstaetter: { role: 'firefighter', look: { tache: 1, beard: .35, beardCol: 0x857f78, vest: 0xb9bdb6, word: '' }, scale: 1.02 }, // about 55, grey, white vest of the one who leads
  petek: { role: 'patrol', model: 'man3', look: { face: 4, coat: 0x2e3a2c, quilt: .3 } }, // loden and a grey beard
  toni: { role: 'patrol', model: 'man2', look: { tache: 1, beardCol: 0x231a14, vest: 0xc7731a, cap: 0x3b5a35 } }, // dark moustache, green cap, orange vest, and his wheelbarrow
  rudi: { role: 'patrol', model: 'man3', look: { hair: 0x857f78, tache: 1, beardCol: 0x857f78, coat: 0x2d4a63, quilt: .4, cap: 0x1d2a44 }, scale: .92 }, // short, grey moustache, blue
};
