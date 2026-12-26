// Sentences that are spoken while the player goes on: no window, no key. One after the other, never over a dialog or another voice.
// `aside:say` puts lines on the list, `aside` tells the UI what to show (text null: nothing).

// A line can carry: states (only then), keep (said again after a dialog, unless there was time to read it), when (a function: only while it is true), now (an answer: before all others, also into a voice that is speaking), quiet (only read), calm (waits while somebody else is looked for in the noise, see hold), signal (true: Gerti, or the id of a caller: her bars and noise), noise (0..1, a signal that does not change),
// full and q (the text on screen has gaps, the recording is the whole sentence with gaps of its own), tone (a text comes in).
/** say(text, quality) -> Promise, true when the recording was heard to its end; speaking(), blocked(), state() of the game. */
export function createAsides({ bus, say, stop = null, hold = () => false, speaking = () => false, blocked = () => false, state = () => null }) {
  let list = [], cur = null, gap = 0;
  const hide = () => { if (cur) { cur = null; bus.emit('aside', { text: null }); } };
  const ready = (l) => !(l.calm && hold());
  const valid = (l) => (!l.states || l.states.includes(state())) && (!l.when || l.when());
  function add(lines) { // an answer to the player comes at once; what it interrupts is said afterwards
    if (!lines[0]?.now || (speaking() && !stop)) { list.push(...lines); return; }
    if (speaking()) stop();
    const was = cur && !cur.l.now && cur.t < cur.least * 0.8 ? [cur.l] : []; hide(); gap = 0; list = [...lines, ...was, ...list.filter((l) => !l.now)];
  }
  function clear() { list = []; hide(); }
  function begin(l) {
    const mine = { l, t: 0, heard: null, least: 1.4 + l.text.length * 0.055 }; cur = mine; // time to read it when there is no sound
    bus.emit('aside', { speaker: l.speaker, text: l.text, signal: !!l.signal, tone: l.tone });
    if (l.quiet) mine.heard = false; else say(l.full ?? l.text, l.q).then((ok) => { mine.heard = !!ok; }, () => { mine.heard = false; });
  }
  bus.on('aside:say', ({ lines }) => add(lines));
  for (const type of ['log:reset', 'ui:restart', 'ui:start', 'end']) bus.on(type, clear);
  return {
    add, clear, get busy() { return !!cur || list.some(ready); }, /** The line on screen or null. */ get now() { return cur?.l ?? null; },
    /** Every frame of the running game. */
    update(dt) {
      if (blocked()) { // a dialog has come: what must be known is said again afterwards, the rest is dropped
        const was = cur && cur.t < cur.least * 0.8 ? cur.l : null; hide(); list = [...(was ? [was] : []), ...list].filter((l) => l.keep); gap = 0.6; return;
      }
      if (cur) { cur.t += dt; if (!valid(cur.l)) hide(); else if (cur.heard === true ? (gap += dt) > 0.35 : cur.heard === false && cur.t > cur.least) { hide(); gap = 0.25; } else if (cur.heard !== true) gap = 0; return; }
      if ((gap -= dt) > 0 || speaking()) return; list = list.filter(valid); const i = list.findIndex(ready); if (i >= 0) { gap = 0; begin(list.splice(i, 1)[0]); }
    },
  };
}
