// The states of day three. Only types: each section lists its own states in its own file, so no two of them change the same line.
import type { Part3 } from './day3-memory.ts';
import type { DawnState } from './day3-dawn.ts';
import type { ForenoonState } from './day3-forenoon.ts';
import type { AfternoonState3 } from './day3-afternoon.ts';
import type { EveningState3 } from './day3-evening.ts';

/** States begin with the name of their section, because music and people look them up in one table with those of the other days: 'dawn-glow'. */
export type StateOf<P extends Part3> = `${P}-${string}`;
export type Day3State = DawnState | ForenoonState | AfternoonState3 | EveningState3;
