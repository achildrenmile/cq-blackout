// "Selbst sprechen" in a window with choices, on every day: the player says one of them in his own words instead of tapping it. The story knows nothing of it, it gets the same `dialog:choice`.
// In: dialog (with `say`), dialog:close, speech:*. Out: say:state for the window and the recogniser, dialog:choice.
// The choices can be tapped the whole time, also while he speaks or the recogniser thinks: that ends it at once. Nothing understood: he is asked to say it again, once, and after that only the choices are left.
import type { Bus } from '../core/bus.ts';
import { hear, SAYING_TRIES, type Saying, type SayingState } from './saying.ts';

/** The part of a saying that stands for the choices of a window. */
export const CHOICE = 'choice';
const TEXT = {
  short: 'Halt die Taste gedrückt, solange du sprichst.', again: 'Das war nicht zu verstehen. Sag es noch einmal, oder tipp deine Antwort an.', over: 'Das klappt gerade nicht. Tipp deine Antwort an.', got: 'Verstanden. Falls nicht, tipp die richtige Antwort an.',
};
const SHOWN = 1600 /* ms in which another choice can still be tapped */, THINK = 25000 /* ms, then the recogniser will not answer any more */;
type Window = { id: string; choices: string[]; saying: Saying; state: SayingState | null; live: 'no' | 'talks' | 'thinks'; text: string; picked: string | null };
export function createSayWindow(bus: Bus, speaks: (id: string) => boolean, { shown = SHOWN, think = THINK } = {}) {
  let w: Window | null = null, timer: ReturnType<typeof setTimeout> | undefined, paused = false, due = false;
  const can = () => !!w && (w.state?.tries ?? 0) < SAYING_TRIES && speaks(w.id);
  const show = () => bus.emit('say:state', w && (can() || w.text) ? { id: w.id, ready: can() && w.live === 'no' && !w.picked, live: w.live, text: w.text, picked: w.picked } : null);
  /** The key is still down, or the answer is not there yet: neither is wanted any more. */
  function stop() { clearTimeout(timer); due = false; if (!w || w.live === 'no') return; w.live = 'no'; bus.emit('speech:key', { on: false, short: true }); }
  function close() { if (!w) return; stop(); w = null; show(); }
  function choose() { if (!w?.picked) return; if (paused) { due = true; return; } bus.emit('dialog:choice', { id: w.picked }); }
  function heard(option: string | null) {
    const now = w!, { state, ask } = hear(now.saying, now.state, { [CHOICE]: option && now.choices.includes(option) ? option : null }); now.state = state; now.picked = state.got[CHOICE];
    now.text = now.picked ? TEXT.got : ask ?? TEXT.over; if (now.picked) timer = setTimeout(choose, shown); show();
  }
  bus.on('dialog', ({ say, choices }) => { stop(); const had = !!w; w = say ? { id: say, choices: choices.map((c) => c.id), saying: { id: say, lost: TEXT.again, parts: [{ id: CHOICE, label: '', text: '', ask: TEXT.again }] }, state: null, live: 'no', text: '', picked: null } : null; if (w || had) show(); });
  for (const t of ['dialog:close', 'ui:start', 'ui:restart', 'log:reset', 'end'] as const) bus.on(t, close);
  bus.on('speech:on', ({ on }) => {
    if (!w || (on ? !can() || w.live !== 'no' || !!w.picked : w.live !== 'talks')) return; w.live = on ? 'talks' : 'thinks'; w.text = '';
    clearTimeout(timer); if (!on) timer = setTimeout(() => { if (w?.live === 'thinks') { w.live = 'no'; heard(null); } }, think); show();
  });
  bus.on('speech:heard', ({ said, short }) => {
    if (!w || w.live === 'no') return; clearTimeout(timer); w.live = 'no'; // an answer to an older window finds nobody who waits for it
    if (short) { w.text = speaks(w.id) ? TEXT.short : TEXT.over; show(); return; } heard(said?.id === w.id ? said.parts[CHOICE] ?? null : null);
  });
  bus.on('speech:state', ({ state }) => { if (w && state !== 'loading') show(); });
  bus.on('ui:pause', ({ on }) => { paused = on; if (on && w && w.live !== 'no') { stop(); show(); } else if (!on && due) { due = false; choose(); } });
}
