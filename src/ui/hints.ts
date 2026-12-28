// Short hints on the screen: what can I do now? Pure logic without DOM, ui.ts draws them.
// A hint comes when it is needed and not yet learned, one at a time, and goes when the player has done it.
// Text: [T] is a key. A text can be a function of the situation.
import type { RadioState } from '../core/events.ts';
import type { ModeId } from '../radio/propagation.ts';
import { LICENCE } from './help.ts';

/** Hint by hint: the text for the PC and the one for glass, see below. */
type Text = string | ((c: Situation) => string);
type Hint = { id: string; after: number; again?: boolean; info?: number; hold?: number; when(c: Situation): unknown; pc: Text; touch?: Text };
/**
 * The situation c, filled in by ui.ts:
 * touch, quiet (dialog, map, pause, film: no hints), moving, running, looked (pixels since the last call), idle (seconds without walking and looking),
 * locked, free (the player asked for the mouse pointer), pointer (there is a mouse), prompt, target, way (metres), skip,
 * radio (open), needed, canSend, reply (Gerti waits for an answer), busy, phase, mode, modes, quality, licensed, minimap (the small map is on the screen), fumble (keys without effect in the last seconds), covered (something lies over the hint),
 * back (walks backwards), stuck (wants to walk but does not get on)
 */
export type Situation = {
  touch: boolean; quiet: boolean; moving: boolean; running: boolean; looked: number; idle: number; locked: boolean; free: boolean; pointer: boolean; prompt: boolean; hold: boolean; target: boolean; way: number; skip: boolean;
  radio: boolean; needed: boolean; canSend: boolean; canCall: boolean; reply: boolean; busy: boolean; phase: RadioState['phase']; mode?: ModeId; modes: number; quality: number; licensed: boolean; minimap: boolean; fumble: number; covered: boolean;
  back?: boolean; stuck?: boolean;
};
/** What the pure part looks at: a test may leave out what does not matter. */
type Some = Partial<Situation>;
const reading = (c: Some) => c.phase === 'readback' && !c.busy;
const free = (c: Some) => !c.radio && !c.prompt;

// walk and look are drawn on glass, not written, see marks(): their touch texts are for screen readers.
// In order of importance. after: seconds the situation must last first. info: read once is enough, seconds. again: comes back every time, at most three times a visit.
export const HINTS: Hint[] = [
  { id: 'cursor', after: 1.2, again: true, when: (c) => !c.touch && c.pointer && !c.locked && !c.free && c.idle > 1 && !c.reply, pc: 'Klick ins Bild, dann schaust du dich mit der Maus um.' },
  { id: 'readback', after: 1.5, when: (c) => c.radio && reading(c), pc: 'Vergleich die zwei Spalten. Alles gleich: [J]. Etwas falsch: [N].', touch: 'Vergleich die zwei Spalten. Ist etwas falsch, tipp auf „Nein, berichtigen“.' },
  { id: 'message', after: 2.5, when: (c) => c.radio && c.canSend && c.phase === 'message', pc: (c) => (c.mode === 'mesh' ? 'Die Leitstelle liest mit. Drück noch einmal [T], dann geht die Meldung hinaus.' : 'Die Leitstelle hört zu. Halte [T], dann gibst du die Meldung durch.'), touch: (c) => (c.mode === 'mesh' ? 'Die Leitstelle liest mit. Tipp auf „Meldung senden“.' : 'Die Leitstelle hört zu. Halte die gelbe Taste, dann gibst du die Meldung durch.') },
  { id: 'talk', after: 1, when: (c) => c.radio && (c.canSend || c.reply) && c.phase !== 'message', pc: (c) => (c.mode === 'mesh' ? 'Drück [T], dann geht deine Nachricht hinaus.' : 'Halte [T] gedrückt, solange du sprichst.'), touch: (c) => (c.mode === 'mesh' ? 'Tipp auf „Leitstelle anschreiben“, dann geht deine Nachricht hinaus.' : 'Halte die gelbe Taste gedrückt, solange du sprichst.') },
  { id: 'licence', after: 2.4, info: 9, when: (c) => c.radio && !c.busy && !c.reply && c.phase !== 'readback', pc: (c) => LICENCE.hint[c.licensed ? 'ham' : 'free'] },
  { id: 'device', after: 2, when: (c) => c.radio && c.canSend && c.needed && c.quality < 0.2 && c.modes > 1, pc: (c) => `Mit diesem Gerät kommst du hier nicht durch. Probier ein anderes: [1] bis [${c.modes}].`, touch: 'Mit diesem Gerät kommst du hier nicht durch. Tipp auf ein anderes.' },
  { id: 'onward', after: 1.5, when: (c) => c.radio && !c.canSend && !c.reply && !c.busy && c.phase === 'idle', pc: 'Du kannst mit dem Funkgerät weitergehen. [R] steckt es ein.', touch: 'Fertig gefunkt? Tipp auf „Weitergehen“.' },
  { id: 'hold', after: 1.2, when: (c) => c.prompt && c.hold, pc: 'Halte [E] gedrückt, bis es fertig ist.', touch: 'Halte den gelben Knopf gedrückt, bis es fertig ist.' },
  { id: 'act', after: 3, when: (c) => c.prompt && !c.hold, pc: 'Drück [E], dann machst du, was da steht.', touch: 'Tipp auf den gelben Knopf, dann machst du, was da steht.' },
  { id: 'radio', after: 5, when: (c) => c.needed && !c.radio, pc: 'Zum Senden brauchst du dein Funkgerät: [R].', touch: 'Zum Senden tipp oben auf das Funkgerät.' },
  { id: 'walk', after: 2, when: (c) => free(c) && c.target && !c.touch, pc: 'Mit [W] [A] [S] [D] gehst du.', touch: 'Schieb den linken Daumen über das Bild, dann gehst du.' },
  { id: 'look', after: 1.5, when: (c) => free(c) && c.locked && !c.touch, pc: 'Mit der Maus schaust du dich um.', touch: 'Wisch mit dem rechten Daumen, dann schaust du dich um.' },
  { id: 'fumble', after: 0, again: true, when: (c) => !c.touch && c.fumble >= 3, hold: 8, pc: (c) => (c.radio ? '[T] sprechen, [R] Funkgerät einstecken, [Esc] Pause mit Hilfe' : '[W] [A] [S] [D] gehen, [E] reden und nehmen, [R] Funkgerät, [Esc] Pause mit Hilfe') },
  { id: 'lost', after: 15, again: true, when: (c) => free(c) && c.target && c.way > 8 && c.idle > 1, pc: 'Der gelbe Pfeil oben links zeigt dir den Weg. [M] öffnet die Karte.', touch: 'Der gelbe Pfeil oben links zeigt dir den Weg. Die Karte ist oben rechts.' },
  { id: 'run', after: 5, when: (c) => free(c) && c.moving && c.way > 40, pc: 'Halte [Umschalt], dann läufst du.', touch: 'Schieb den linken Daumen weiter hinaus, dann läufst du.' },
  { id: 'skip', after: 12, when: (c) => free(c) && c.moving && c.skip, pc: 'Ist dir der Weg zu weit? [G] bringt dich fast bis hin.', touch: 'Ist dir der Weg zu weit? Tipp oben links auf „Weg abkürzen“.' },
  { id: 'map', after: 25, when: (c) => free(c) && c.moving && c.way > 60, pc: (c) => (c.minimap ? 'Die kleine Karte zeigt dir, wo du bist. [M] macht sie groß.' : '[M] zeigt dir auf der Karte, wo du bist.'), touch: (c) => (c.minimap ? 'Tipp auf die kleine Karte, dann wird sie groß.' : 'Die Karte oben rechts zeigt dir, wo du bist.') },
];
const BY_ID: Partial<Record<string, Hint>> = Object.fromEntries(HINTS.map((e) => [e.id, e]));
const HOLD = 14, REST = 45, TIMES = 3, GAP = 1, SWIPE = 300, AGAIN = 2; // seconds on screen, seconds until the same one may come again, times a visit, seconds between two, how far a finger has to look around (pixels of the mouse), reminders in a game

/** The hints that are no longer needed: { id: 1 }. */
export type Learned = Partial<Record<string, number | boolean>>;
/** save(learned) is called with a plain object whenever something was learned. */
export type Hints = ReturnType<typeof createHints>;
export function createHints({ learned = {}, save = () => {} }: { learned?: Learned | null; save?(learned: Learned): void } = {}) {
  let known: Learned = learned && typeof learned === 'object' ? { ...learned } : {};
  let wait: Record<string, number> = {}, rest: Record<string, number> = {}, times: Record<string, number> = {}, cur: string | null = null, shown = 0, gap = 0, called: string | null = null, enabled = true;
  let ready = 0, seen = 0, far = 0, bad = 0, left = AGAIN, remind = 0; // for the marks
  const does: Record<string, number> = { walk: 0, look: 0, run: 0, onward: 0 };
  const drop = () => { if (cur) { rest[cur] = REST; cur = null; shown = 0; gap = GAP; } };
  function did(id: string) {
    if (!known[id] && BY_ID[id] && !BY_ID[id].again) { known[id] = 1; save({ ...known }); }
    if (cur === id) drop();
  }
  /** What the player does counts as learned, with or without a hint. */
  function watch(dt: number, c: Some) {
    const count = (id: string, on: unknown, much: number, need: number) => { if (on && !known[id] && (does[id] += much) >= need) did(id); };
    count('walk', c.moving, dt, 0.8); count('run', c.running && c.moving, dt, 0.8); count('look', !c.quiet, c.looked ?? 0, c.touch ? SWIPE : 150);
    count('onward', c.radio && c.moving && !c.busy, dt, 1.5);
  }
  return {
    did,
    /** Show this one now, even if it is known: for example somebody without a licence reaches for an amateur set. */
    call(id: string) { if (enabled && BY_ID[id]) { called = id; if (cur !== id) { cur = null; gap = 0; } } },
    get enabled() { return enabled; }, set enabled(v: boolean) { enabled = !!v; if (!v) { cur = called = null; } },
    /** Everything is new again. */
    reset() { known = {}; wait = {}; rest = {}; times = {}; for (const k in does) does[k] = 0; cur = called = null; gap = 0; save({}); },
    /** A new game: the reminders may come again. */
    begin() { ready = seen = far = bad = remind = 0; left = AGAIN; },
    /**
     * Glass: which half of the picture shows what the thumb does there. -> { walk, look }
     * Each stays until the player has done it. Later look comes back for somebody who has never looked around, runs into a wall or walks backwards.
     */
    marks(dt: number, c: Some) {
      if (!enabled || !c.touch || c.quiet || c.radio) { ready = bad = 0; return { walk: false, look: false }; }
      ready += dt; seen += c.looked ?? 0; if (c.moving) far += dt;
      if (c.looked) bad = 0; else if (c.moving && (c.back || c.stuck)) bad += dt; else bad = Math.max(0, bad - dt);
      if (remind > 0) { remind = seen >= SWIPE ? 0 : remind - dt; if (remind <= 0) seen = far = bad = 0; }
      else if (known.look && left && (bad > 3 || (far > 20 && seen < SWIPE && left === AGAIN))) { left--; remind = HOLD; seen = 0; }
      const on = ready > 0.6; return { walk: on && !known.walk, look: on && (!known.look || remind > 0) };
    },
    get learned() { return { ...known }; },
    /** Returns the id of the hint to show, or null. */
    update(dt: number, c: Situation) {
      if (!c.quiet) watch(dt, c);
      if (!enabled) return null;
      if (c.quiet) { cur = called = null; shown = 0; wait = {}; return null; }
      for (const id in rest) if ((rest[id] -= dt) <= 0) delete rest[id];
      for (const e of HINTS) wait[e.id] = e.when(c) ? (wait[e.id] ?? 0) + dt : 0;
      if (cur) {
        const e = BY_ID[cur]!; if (!c.covered) shown += dt;
        if (e.info && shown >= e.info) { called = null; did(cur); } // it has been read
        else if ((!wait[cur] && !(e.hold && shown < e.hold)) || shown >= (e.info ?? e.hold ?? HOLD)) { if (called === cur) called = null; drop(); }
      }
      const open = (e: Hint) => (called === e.id ? wait[e.id] > 0 : !known[e.id] && !rest[e.id] && (times[e.id] ?? 0) < TIMES && wait[e.id] > 0 && wait[e.id] >= e.after);
      const soon = (e: Hint) => e.after <= 3 && !known[e.id] && !rest[e.id] && (times[e.id] ?? 0) < TIMES && wait[e.id] > 0; // a lesser one does not flash up just before it
      const first = HINTS.find((e) => open(e) || soon(e));
      const next = (called && open(BY_ID[called]!) && BY_ID[called]) || (first && open(first) && first) || null;
      if (cur && next && next.id !== cur && (called === next.id || HINTS.indexOf(next) < HINTS.indexOf(BY_ID[cur]!)) && !(called === cur)) { cur = null; gap = 0; } // something more urgent
      if (!cur) { if ((gap -= dt) > 0 || !next) return null; cur = next.id; shown = 0; times[cur] = (times[cur] ?? 0) + 1; }
      return cur;
    },
  };
}

const say = (t: Text, c: Situation) => (typeof t === 'function' ? t(c) : t);
export const hintText = (id: string, c: Some) => { const e = BY_ID[id]!; return say((c.touch && e.touch) || e.pc, c as Situation); };
/** The line in the radio panel on the PC: what can I press now? A list of short parts. */
export function nowLine(c: Some) {
  const mouse = c.free ? 'Klick ins Bild: umsehen' : 'Klick: Mauszeiger', device = c.modes! > 1 ? [`[1]–[${c.modes}] Gerät`] : [];
  if (c.busy) return [mouse];
  if (c.phase === 'readback') return ['[J] stimmt', '[N] berichtigen', mouse];
  return [...(c.canSend || c.canCall ? [c.mode === 'mesh' ? '[T] senden' : c.canSend ? '[T] halten' : '[T] rufen'] : []), ...device, mouse];
}
/** Splits a text at its keys: [text, key, text, key, ...]. */
export const pieces = (text: string) => text.split(/\[([^\]]+)\]/);
