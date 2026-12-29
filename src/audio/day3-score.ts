// The music of day three: every section names its own (MUSIC in its content file), here they are only looked up.
import { MUSIC as DAWN } from '../story/day3-dawn-content.ts';
import { MUSIC as FORENOON } from '../story/day3-forenoon-content.ts';
import { MUSIC as AFTERNOON } from '../story/day3-afternoon-content.ts';
import { MUSIC as EVENING } from '../story/day3-evening-content.ts';
import type { StoryState } from '../core/events.ts';
import type { Day3State } from '../story/day3-states.ts';
import type { Bed } from './music.ts';
export const score3 = (state: StoryState): Bed | undefined => { const all: Record<Day3State, Bed> = { ...DAWN, ...FORENOON, ...AFTERNOON, ...EVENING }; return (all as Partial<Record<StoryState, Bed>>)[state]; };
