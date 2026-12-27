// The emergency generator of the Leuchtturm stops. Who looks after it finds the reason and gets it going again; otherwise the helpers do it after a while.
// The radios run on batteries, so the mission never depends on it.
import type { Bus } from '../core/bus.ts';
type Choice = { id: string; label: string };
export type Cause = 'fuel' | 'load' | 'damp';
/** why: what is wrong with an answer; then he may try again. */
export const CAUSES: Record<Cause, { text: string; right: Choice; wrong: (Choice & { why: string })[] }> = {
  fuel: { text: 'Der Tank ist fast leer, da hat sich der Motor selber abgeschaltet. Er ist noch heiß. Daneben stehen volle Kanister.', right: { id: 'cool', label: 'Abkühlen lassen, Feuer und Licht weg, dann nachfüllen' },
    wrong: [{ id: 'pour', label: 'Sofort nachfüllen, damit das Licht schnell wieder angeht', why: 'Halt! Treibstoff auf einem heißen Motor kann sich entzünden.' }, { id: 'crank', label: 'Noch einmal starten, vielleicht läuft er dann weiter', why: 'Der Motor schaltet gleich wieder ab. Der Tank ist fast leer.' }] },
  load: { text: 'Die Anzeige sagt „Überlast“. Im Zelt hängen zwei Wasserkocher und der Scheinwerfer an derselben Leitung.', right: { id: 'unplug', label: 'Einen Wasserkocher abstecken, dann einschalten' },
    wrong: [{ id: 'again', label: 'Einfach wieder einschalten und schauen, ob es hält', why: 'Der Schalter fällt sofort wieder. Es hängt noch immer zu viel daran.' }, { id: 'jam', label: 'Den Schalter festklemmen, damit er oben bleibt', why: 'Auf keinen Fall! Die Leitung wird heiß und kann brennen.' }] },
  damp: { text: 'Der FI-Schutzschalter hat ausgelöst. Eine Steckverbindung liegt im Nassen.', right: { id: 'dry', label: 'Aggregat ausschalten, Jakob holen, trockenes Kabel nehmen, dann FI einschalten' },
    wrong: [{ id: 'again', label: 'Den FI gleich wieder einschalten und schauen, ob er diesmal oben bleibt', why: 'Er fällt sofort wieder. Der Stecker ist noch nass.' }, { id: 'bridge', label: 'Den FI überbrücken, damit das Licht auf jeden Fall an bleibt', why: 'Auf keinen Fall! Der FI schützt vor einem tödlichen Stromschlag.' }] },
};
const HELPERS = 75; // seconds until the helpers have fixed it themselves

export function createOutage({ bus, random = Math.random, sound = () => {} }: { bus: Bus; random?: () => number; sound?: (what: 'start' | 'stop') => void }) {
  let on = false, level = 1, age = 9, cause: Cause | null = null, asking = false, tried: string[] = [], help = HELPERS;
  function ask(text: string) {
    const c = CAUSES[cause!], all = [c.right, ...c.wrong.filter((w) => !tried.includes(w.id))], k = Math.floor(random() * all.length); asking = true; // the right answer is not always the first
    bus.emit('dialog', { speaker: 'Notstromaggregat', lines: [text], choices: [...all.slice(k), ...all.slice(0, k)].map(({ id, label }) => ({ id: `outage:${id}`, label })) });
  }
  function repair(text: string) { on = false; age = 0; asking = false; sound('start'); bus.emit('toast', { text }); bus.emit('light:on', {}); }
  bus.on('dialog:choice', ({ id }) => {
    if (!asking || !id?.startsWith('outage:')) return; const c = CAUSES[cause!], pick = id.slice(7);
    if (pick === c.right.id) { bus.emit('dialog:close', {}); repair('Das Aggregat läuft wieder. Der Hof hat Licht!'); return; }
    const w = c.wrong.find((e) => e.id === pick); if (w) { tried.push(pick); ask(w.why); }
  });
  return {
    get on() { return on; }, get level() { return level; }, get asking() { return asking; }, get cause() { return cause; },
    /** why: the cause, or by chance. seconds until the helpers do it; restored: it has been dark before. */
    start(why?: Cause | null, { seconds = HELPERS, restored = false }: { seconds?: number; restored?: boolean } = {}) { help = seconds; if (on) return; on = true; age = restored ? 5 : 0; tried = []; const keys = Object.keys(CAUSES) as Cause[]; cause = why ?? keys[Math.floor(random() * keys.length)]; if (!restored) sound('stop'); },
    look() { if (on && !asking) ask(CAUSES[cause!].text); },
    reset() { on = asking = false; level = 1; age = 9; },
    /** Every frame. level: 1 = full light, 0 = dark, with a flicker in between. */
    update(dt: number, near = true) {
      if (!asking && (near || age < 5)) age += dt; if (on && age > help) repair('Die Helfer haben das Aggregat wieder in Gang gebracht.');
      const k = Math.min(1, age / 1.6), flicker = k < 1 && Math.sin(age * 31) * Math.sin(age * 13 + 1) > 0.15 ? 0.45 : 1; level = on ? (1 - k) * flicker : level === 1 && k === 1 ? 1 : k * flicker;
    },
  };
}
