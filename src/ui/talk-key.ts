// What the talk key does, by what the radio says of itself. Pure, so that the tests press the same key as the player (ui.ts).
import type { RadioState } from '../core/events.ts';
type Radio = Partial<RadioState> | null | undefined;
/** A message can go out, or its second part after the dispatch centre has answered. */
export const canSend = (r: Radio) => !!r && !r.busy && ['idle', 'message'].includes(r.phase ?? 'idle') && (r.messages ?? [{ status: 'ready' }]).some((m) => m.status === 'ready');
/** Nothing to send, but the key is alive: somebody may be listening. */
export const canCall = (r: Radio) => !!r && !r.busy && !!r.callable;
/** null: the key does nothing. */
export const talkKey = (r: Radio): 'call' | 'send' | null => (canCall(r) && (r!.callFirst || !canSend(r)) ? 'call' : canSend(r) ? 'send' : null);
