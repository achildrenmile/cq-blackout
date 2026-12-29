// "Selbst sprechen" on every day: what a day hands over when something has to be said, and what it gets back. Pure, no DOM, no microphone.
// Two ways to use it:
// - On the radio panel: the day returns a Saying from `saying()` of its Host (exchange.ts; day three: `say` of a Key). When everything is said, or the one question is used up, `then` gets the answers and the call goes out as if the key had been held (`hailed`).
// - In a window with choices: the Talk gets `say: '<id>'`, nothing else (say-window.ts). What was understood is the choice, and `dialog:choice` comes as if it had been tapped.
// The accepted ways to say it are no part of this, they are only needed once somebody speaks: src/speech/sayings/, under the same ids of saying, part and option.
// Rules, kept here for all days: nothing is asked twice, there is one question for each saying, and what is still missing then comes from the sheet. The key or the choices stay in view the whole time.

/** One thing that has to be said. label, text: how it stands on the sheet. ask: the question when it is missing. want: the only right option; whoever says another one is asked as well. Without it every option counts. */
export type SayingPart = { id: string; label: string; text: string; ask: string; want?: string };
/** What has to be said. id: its words in src/speech/sayings/. lost: the question when nothing at all was understood. */
export type Saying = { id: string; parts: SayingPart[]; lost: string; /** What was said, and what was not (null). The day goes on in any case. */ then?(said: Said): void };
/** Option by part, null: not said. Never any words of the player. */
export type Said = Record<string, string | null>;
/** Between the question and the answer, plain JSON for the save. */
export type SayingState = { id: string; got: Said; tries: number };

/** The message and the answer to one question. */
export const SAYING_TRIES = 2;
/** What is still open after `got`. */
export const openParts = ({ parts }: Pick<Saying, 'parts'>, got: Said = {}) => parts.filter((p) => !got[p.id] || (p.want !== undefined && got[p.id] !== p.want));
/** Somebody has spoken. said: null when the recogniser has understood nothing or failed. -> what is known now, and the question; no question: it goes on. */
export function hear(saying: Saying, was: SayingState | null | undefined, said: Said | null): { state: SayingState; ask: string | null } {
  const before = was?.id === saying.id ? was : null, got: Said = Object.fromEntries(saying.parts.map((p) => [p.id, said?.[p.id] ?? before?.got[p.id] ?? null]));
  const state = { id: saying.id, got, tries: (before?.tries ?? 0) + 1 }, open = openParts(saying, got);
  return { state, ask: !open.length || state.tries >= SAYING_TRIES ? null : open.length === saying.parts.length && open.every((p) => !got[p.id]) ? saying.lost : open[0].ask };
}
