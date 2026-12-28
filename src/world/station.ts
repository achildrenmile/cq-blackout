import type { Bus } from '../core/bus.ts';
import type { Desk, OperatorId, WeatherId } from '../core/events.ts';
import type { Contact, ContactLine } from '../story/types.ts';
import type { Ask } from './interior-life.ts';
import { CONTACTS, GROUPS, forecast } from '../story/station.ts';
import { CALLS } from '../radio/callsigns.ts';
import { WEATHER, climate } from '../core/climate.ts';
// The amateur radio station at the radio desk: a tree of dialogs. Only for players with a licence, and never in a thunderstorm.
const BACK = { id: 'back', label: 'Zurück' }, END = { id: 'end', label: 'Funkgerät weglegen' }, LEAVE = { id: 'leave', label: 'Abbrechen' }, WHO = 'Amateurfunkstation';
export type Station = ReturnType<typeof createStation>;
export function createStation({ bus, story, weather, air, wait = setTimeout }: { bus: Bus; story: { operator: OperatorId; contact(id: string): void }; weather: { state: WeatherId; label: string; temperature: number }; air: { thunder: number }; wait?: (fn: () => void, ms: number) => unknown }) {
  const done = new Set<string>(); let ask: Ask = null!; // from open() on
  const storm = () => air.thunder > 0.3, tick = (id: string, label: string) => ({ id, label: done.has(id) ? `${label} ✓` : label });
  for (const t of ['log:reset', 'ui:restart'] as const) bus.on(t, () => done.clear());
  function unplugged() { ask(WHO, 'notice', ['Draußen blitzt es. Die Antennen sind abgesteckt und geerdet, so wie es sich gehört.', 'Sobald das Gewitter durch ist, geht es weiter.'], [END], () => {}); }
  function menu() {
    if (storm()) return unplugged();
    ask(WHO, 'notice', [`Kein Handynetz, kein Internet, aber Antennen am Dach. Hier meldest du dich mit dem Rufzeichen vom Leuchtturm, ${CALLS.mitte}. Wie willst du funken?`], [...GROUPS.map((g) => ({ id: g.id, label: g.label })), END], (id: string) => { const g = GROUPS.find((e) => e.id === id); if (g) group(g); });
  }
  function group(g: typeof GROUPS[number]) {
    if (g.contacts.length === 1) return call(g.contacts[0], menu);
    ask(WHO, 'notice', [`${g.label}: Wen rufst du?`], [...g.contacts.map((id: string) => tick(id, CONTACTS[id].label)), BACK], (id: string) => (CONTACTS[id] ? call(id, () => group(g)) : menu()));
  }
  // The desk shows what the contact needs beside the words: the tuned receiver, or a screen for text and pictures (src/ui/desk.js). `desk` opens it, kind null puts it away.
  const SCREENS = ['cw', 'js8', 'rtty', 'aprs', 'sstv']; let shown: string | null = null, own = false, paused = false, late: (() => void) | null = null, waiting = 0;
  function show(c: Contact | null, id?: string) {
    const kind = c?.tune ? 'receiver' : SCREENS.includes(id!) ? 'screen' : null; if (!kind && !shown) return; shown = kind;
    const said = c?.turns.flatMap((t) => t.lines.filter((l) => l.voice).map((l) => l.text));
    bus.emit('desk', kind === 'receiver' ? { kind, band: c!.tune!.band, says: said!, loop: c!.tune!.loop } : { kind, mode: kind && id } as Desk);
  }
  function away() { turn = null; found = null; late = null; waiting++; show(null); }
  const say: Ask = (...a) => { own = true; ask(...a); own = false; };
  /** Later, but not while the game stands still, and not if the player has left the desk meanwhile. */
  const soon = (fn: () => void, ms: number) => { const mine = ++waiting; wait(() => { if (mine !== waiting) return; if (paused) late = fn; else fn(); }, ms); };
  bus.on('ui:pause', ({ on }) => { paused = on; if (!on && late) { const fn = late; late = null; fn(); } });
  for (const t of ['dialog:close', 'log:reset', 'ui:restart', 'ui:start', 'form:open', 'end'] as const) bus.on(t, away);
  bus.on('dialog', () => { if (!own && shown) away(); }); // the story has something to say
  let found: (() => void) | null = null; bus.on('receiver:clear', () => { const go = found; found = null; go?.(); });

  // One exchange, turn by turn. Lines may bring their own signal; the ones after the first start when they are shown.
  const receive = (l: ContactLine | undefined) => { if (l?.signal) bus.emit('station:signal', { signal: l.signal, morse: l.morse, screen: l.screen, image: l.image, veiled: l.veiled }); }; let turn: { lines: ContactLine[] } | null = null;
  bus.on('dialog:line', ({ text }) => { const i = turn?.lines.findIndex((l) => l.text === text) ?? -1; if (i > 0) receive(turn!.lines[i]); });
  function call(id: string, after: () => void) {
    if (storm()) return unplugged(); const c = CONTACTS[id], leave = () => { away(); after(); }; show(c, id);
    if (!c.tune) return exchange(id, leave, 0);
    found = () => exchange(id, leave, 0); say(c.label, 'notice', [c.tune.text], [LEAVE], leave);
  }
  function exchange(id: string, leave: () => void, k: number) {
    if (storm()) { away(); return unplugged(); }
    const c = CONTACTS[id], t = c.turns[k], last = k === c.turns.length - 1, heard = k && !t.quiet, lines = [...t.lines];
    if (t.forecast) lines.push({ signal: 'rtty', text: t.forecast, screen: forecast({ label: weather.label, temperature: weather.temperature, next: (Object.keys(WEATHER[climate.season][weather.state]!.next) as WeatherId[]).map((n) => WEATHER[climate.season][n]!.label) }).slice(1, -1) });
    if (last) { done.add(id); story.contact(id); }
    const choices = last ? [{ id: 'next', label: 'Weiter' }] : [...t.options!.map(({ id: o, label }) => ({ id: o, label })), LEAVE];
    const speak = (text: string[]) => say(heard ? c.speaker : c.label, heard ? 'radio' : 'notice', text, choices, (pick: string) => {
      const o = last ? null : t.options!.find((e) => e.id === pick);
      if (last || !o) leave(); else if (o.wrong) { speak([o.wrong]); receive(t.lines.find((l) => l.morse)); } else if (c.tune) transmit(o.label, () => exchange(id, leave, k + 1)); else { sent(o.label); exchange(id, leave, k + 1); }
    });
    turn = { lines }; speak(lines.map((l) => l.text)); receive(lines[0]); // after the dialog: a new one stops the old signal
  }
  const words = (label: string) => /[„“](.+)[“”]/.exec(label)?.[1];
  const sent = (label: string) => { if (words(label)) bus.emit('desk:sent', { text: words(label)! }); };
  /** Voice: while the player speaks nothing is heard, then the noise is back, and after a moment somebody answers. */
  function transmit(label: string, then: () => void) {
    turn = null; say('Du', 'radio', [label], [{ id: 'wait', label: '…' }], () => {}); bus.emit('receiver:tx', { on: true });
    soon(() => { bus.emit('receiver:tx', { on: false }); soon(then, 900); }, 1900);
  }
  return { label: () => (story.operator === 'ham' ? 'Amateurfunkstation benutzen' : null), open(f: Ask) { ask = f; menu(); }, restore(ids: string[]) { ids.forEach((id) => done.add(id)); } };
}
