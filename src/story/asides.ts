// Sentences that are spoken while the player goes on: no window, no key. One after the other, never over a dialog or another voice.
// `aside:say` puts lines on the list, `aside` tells the UI what to show (text null: nothing).

// A line can carry: states (only then), keep (said again after a dialog, unless there was time to read it), when (a function: only while it is true), now (an answer: before all others, also into a voice that is speaking), quiet (only read), calm (waits while somebody else is looked for in the noise, see hold), signal (true: Gerti, or the id of a caller: her bars and noise), noise (0..1, a signal that does not change),
// wait (so many seconds it may wait for its turn, then nobody needs it any more; if `calm` keeps it back too long it is only read; clear() leaves it alone), full and q (the text on screen has gaps, the recording is the whole sentence with gaps of its own), tone (a text comes in).
import type { Bus } from '../core/bus.ts';
import type { AsideLine, StoryState } from '../core/events.ts';
/** The line that is being said. heard: null as long as the recording runs, false without one. least: seconds to read it. */
type Current = { l: AsideLine; t: number; heard: boolean | null; least: number };
const LATE = 12; // seconds before the end of `wait`
export type Asides = ReturnType<typeof createAsides>;
/** say(text, quality) -> Promise, true when the recording was heard to its end; speaking(), blocked(), state() of the game. */
export function createAsides({ bus, say, stop = null, hold = () => false, speaking = () => false, mic = () => false, blocked = () => false, state = () => null }: {
  bus: Bus; say(text: string, quality?: number): Promise<boolean>; stop?: (() => void) | null; hold?(): boolean; speaking?(): boolean; /** The player speaks himself: nobody begins to talk over his open microphone. */ mic?(): boolean; blocked?(): boolean; state?(): StoryState | null;
}) {
  let list: AsideLine[] = [], cur: Current | null = null, gap = 0;
  const early = () => !!cur && cur.heard !== true && cur.t < cur.least * 0.8; // not heard, and no time to read it
  const hide = () => { if (cur) { const cut = early(); cur = null; bus.emit('aside', { text: null, ...(cut ? { cut } : {}) }); } };
  const ready = (l: AsideLine) => !(l.calm && hold());
  const valid = (l: AsideLine) => (!l.states || l.states.includes(state()!)) && (!l.when || l.when());
  function add(lines: AsideLine[]) { // an answer to the player comes at once; what it interrupts is said afterwards
    if (!lines[0]?.now || (speaking() && !stop)) { list.push(...lines); return; }
    if (speaking()) stop!();
    const was = cur && !cur.l.now && cur.t < cur.least * 0.8 ? [cur.l] : []; hide(); gap = 0; list = [...lines, ...was, ...list.filter((l) => !l.now)];
  }
  /** What belongs to a meeting is over. News that may wait (the weather) has nothing to do with it and stays. */
  function clear() { list = list.filter((l) => l.wait); if (!cur?.l.wait) hide(); }
  function begin(l: AsideLine) {
    const mine: Current = { l, t: 0, heard: null, least: 1.4 + l.text.length * 0.055 }; cur = mine; // time to read it when there is no sound
    bus.emit('aside', { speaker: l.speaker, text: l.text, signal: !!l.signal, tone: l.tone });
    if (l.quiet) mine.heard = false; else say(l.full ?? l.text, l.q).then((ok) => { mine.heard = !!ok; }, () => { mine.heard = false; });
  }
  bus.on('aside:say', ({ lines }) => add(lines));
  for (const type of ['log:reset', 'ui:restart', 'ui:start', 'end'] as const) bus.on(type, () => { list = []; hide(); });
  return {
    add, clear, get busy() { return !!cur || list.some(ready); }, /** The line on screen or null. */ get now() { return cur?.l ?? null; },
    /** Every frame of the running game. */
    update(dt: number) {
      list = list.filter((l) => l.wait === undefined || (l.wait -= dt) > 0);
      if (blocked()) { // a dialog has come: what must be known is said again afterwards, the rest is dropped
        const was = cur && cur.t < cur.least * 0.8 ? cur.l : null; hide(); list = [...(was ? [was] : []), ...list].filter((l) => l.keep); gap = 0.6; return;
      }
      if (cur) { cur.t += dt; if (!valid(cur.l)) hide(); else if (cur.heard === true ? (gap += dt) > 0.35 : cur.heard === false && cur.t > cur.least) { hide(); gap = 0.25; } else if (cur.heard !== true) gap = 0; return; }
      if ((gap -= dt) > 0 || speaking() || mic()) return; list = list.filter(valid); const late = (l: AsideLine) => l.wait !== undefined && l.wait < LATE, i = list.findIndex((l) => ready(l) || late(l));
      if (i >= 0) { gap = 0; const [l] = list.splice(i, 1); begin(ready(l) ? l : { ...l, quiet: true, signal: false, calm: false }); }
    },
  };
}
