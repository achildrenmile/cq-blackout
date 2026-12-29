// Windows of the story: dialogs and the form. One at a time, the rest waits.
import { ANSWER, CALLS } from '../radio/callsigns.ts';
import { FIELDS } from './day1-content.ts';
import type { Bus } from '../core/bus.ts';
import type { Events } from '../core/events.ts';
import type { Exchange, Modal, Shared, Texts } from './exchange.ts';
import type { Talk } from './types.ts';

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
type Choice = { id: string; label: string };
export type WindowHost = {
  bus: Bus; exchange: Pick<Exchange, 'heardBy' | 'facts' | 'questionText'>; /** Who stands there when somebody passes the words on. */ passes: string;
  /** Choices of a dialog that are not written in it, and further ones. */
  picks(id: string): Choice[]; more(id: string): Choice[];
  /** Lines that are not told, or not here. */
  told(d: Talk, lines: string[]): string[];
};
export function createWindows({ bus, exchange: { heardBy, facts, questionText }, passes, picks, more, told }: WindowHost) {
  let s: Shared, script: Texts;
  function dialogData(id: string): Events['dialog'] {
    const d = script.DIALOGS[id];
    let { lines } = d;
    let choices: { id: string; label: string }[] = d.pick ? picks(id) : d.choices ?? [];
    if (d.hub) {
      const { asked } = s.req[d.hub];
      const last = s.modal?.answer && script.REQUESTS[d.hub].questions.find((q) => q.id === s.modal!.answer);
      if (last) lines = last.lines;
      choices = script.REQUESTS[d.hub].questions.filter((q) => !asked.includes(q.id)).map((q) => ({ id: `ask:${q.id}`, label: q.label }));
      choices.push({ id: 'write', label: script.REQUESTS[d.hub].write[asked.length ? 1 : 0] });
    }
    choices = [...choices, ...more(id)]; lines = told(d, lines);
    const via = d.role === 'dispatch' ? s.modal?.via ?? heardBy() : null;
    if (via === 'ham') lines = [...lines, ANSWER.bye];
    if (via === 'ham') choices = choices.map((c, i) => (i ? c : { ...c, label: `${c.label} 73, ${CALLS.player}.` }));
    const as = d.hub && script.REQUESTS[d.hub].arrives.how === 'text' && s.linked ? { speaker: `${d.speaker.split(',')[0]}, über Mesh`, role: 'mesh', silent: true } : via === 'mesh' ? { speaker: `${d.speaker}, über Mesh`, role: 'mesh', silent: true } : via === 'relay' ? { speaker: passes, role: 'relay', silent: true } : { speaker: via === 'ham' ? `${d.speaker}, ${CALLS.leitstelle}` : d.speaker, role: d.role };
    return { ...as, ...(d.say && !('silent' in as) ? { say: d.say } : {}), lines: via === 'relay' ? lines.map((l) => `„${l}“`) : [...lines], choices: choices.map(({ id: c, label }) => ({ id: c, label })) };
  }
  function show() {
    const m = s.modal;
    if (!m) return;
    if (m.kind === 'dialog') { bus.emit('dialog', dialogData(m.id)); return; }
    const r = s.req[m.id];
    bus.emit('form:open', {
      requestId: m.id, title: script.REQUESTS[m.id].title, facts: script.REQUESTS[m.id].heardOnly && !m.ask ? [] : [...facts(m.id)], ...(script.REQUESTS[m.id].heardOnly && !m.ask ? { empty: 'Beim Zuhören war keine Hand frei. Was hast du dir gemerkt?' } : script.REQUESTS[m.id].prefilled && !m.ask ? { empty: 'Was im Text stand, ist schon eingetragen.' } : {}), values: { ...r.values },
      fields: FIELDS.map(({ ask, ...f }) => ({ ...f, ...(f.id === 'count' && script.REQUESTS[m.id].each ? { hint: script.REQUESTS[m.id].each } : {}), type: f.type ?? 'choice', ...(script.REQUESTS[m.id].options[f.id] ? { options: clone(script.REQUESTS[m.id].options[f.id]) } : {}) })),
      ...(m.ask ? { question: questionText(m.ask, m.problems!, m.id), problems: [...m.problems!] } : {}),
    });
  }
  function open(modal: Modal, front = false) {
    if ([s.modal, ...s.queue].some((m) => m && m.kind === modal.kind && m.id === modal.id)) return;
    if (s.modal) { if (front) s.queue.unshift(modal); else s.queue.push(modal); return; }
    s.modal = modal;
    show();
  }
  const say = (id: string, front?: boolean) => open({ kind: 'dialog', id, ...(script.DIALOGS[id].role === 'dispatch' ? { via: heardBy() } : {}) }, front);
  function closeModal() {
    const was = s.modal;
    s.modal = null;
    if (was?.kind === 'dialog') bus.emit('dialog:close', {});
  }
  function pump() { if (!s.modal && s.queue.length) { s.modal = s.queue.shift()!; show(); } }
  return { use(state: Shared, texts: Texts) { s = state; script = texts; }, show, open, say, closeModal, pump };
}
