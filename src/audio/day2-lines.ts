// The sentences of day two that are spoken, in the form of voice-lines.ts. What has no recording yet is `pending`: it is shown and stays silent, and test/day2-hidden.test.ts does not let it out.
import type { VoiceLine } from './voice-lines.ts';
import { SAY as MORNING } from '../story/day2-content.ts';
import { SAY as MIDDAY } from '../story/day2-midday-content.ts';
import { SAY as AFTERNOON } from '../story/day2-afternoon-content.ts';
import { SAY as EVENING } from '../story/day2-evening-content.ts';
/** Ids whose recording is there. Before day two goes into the normal game all of them have to be here, test/day2-hidden.test.ts watches that. */
export const RECORDED: string[] = [];
/** Voices that day one does not have, see GENDER in voice-lines.ts. */
export const GENDER2: Record<string, 'm' | 'f'> = { niko: 'm', kofler: 'f', brandstaetter: 'm', rudi: 'm' };
export const day2Lines = (): VoiceLine[] => Object.entries({ ...MORNING, ...MIDDAY, ...AFTERNOON, ...EVENING }) /* put together in here: outside of a function the bundler keeps it in the normal game */.map(([id, { text, who, radio }]) => ({ id, text, voice: who, radio: !!radio, ...(RECORDED.includes(id) ? {} : { pending: true }) }));
