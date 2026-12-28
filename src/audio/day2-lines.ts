// The sentences of day two that are spoken, in the form of voice-lines.ts. None is recorded yet: a test build shows them and stays silent.
import type { VoiceLine } from './voice-lines.ts';
import { SAY as MORNING } from '../story/day2-content.ts';
import { SAY as MIDDAY } from '../story/day2-midday-content.ts';
/** Ids whose recording is there. Before day two goes into the normal game all of them have to be here, test/day2-hidden.test.ts watches that. */
export const RECORDED: string[] = [];
/** Voices that day one does not have, see GENDER in voice-lines.ts. */
export const GENDER2: Record<string, 'm' | 'f'> = { niko: 'm', rudi: 'm', kofler: 'f' };
/** The lists are joined in here: outside a function the normal build would keep every sentence. */
export const day2Lines = (): VoiceLine[] => Object.entries({ ...MORNING, ...MIDDAY }).map(([id, { text, who, radio }]) => ({ id, text, voice: who, radio: !!radio, ...(RECORDED.includes(id) ? {} : { pending: true }) }));
