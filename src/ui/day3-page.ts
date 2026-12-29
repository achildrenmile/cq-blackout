// Day three, section 4: the page about the three days, over a black picture. It draws what pageOf() says, asks the one last question, keeps the answer as its last line, and then offers the ways on that the page of day one has too. No speech, no sound.
// Keys: 1 to 3 or Tab and Enter; everything else that opens something in the game is dead here.
import css from './day3-page.css?inline';
import { SEASONS } from '../core/climate.ts';
import type { Bus } from '../core/bus.ts';
import type { Choice, Events, OperatorId } from '../core/events.ts';
import type { Page3 } from '../story/day3-evening.ts';
import { h } from './dom.ts';
import { HOBBY } from './end-page.ts';
import { ISSUES } from './help.ts';

export type LastPage = ReturnType<typeof createLastPage>;
/** now: for what is chosen next. The question belongs to the story: whichever way it is answered, the page hears it as `dialog:choice`. */
export function createLastPage(bus: Bus, ui: HTMLElement, { now, line }: { now: { season: 'winter' | 'summer'; operator: OperatorId }; /** The last line of the page, by the answer. */ line(id: string): string }) {
  const style = h('style', {}, css), title = h('h2', { tabindex: -1 }), lead = h('p', { class: 'last' }), days = h('div', { class: 'days' }), foot = h('div', { class: 'below' }), credits = h('div', { class: 'sheet', hidden: true });
  const page = h('div', { class: 'three-days', role: 'dialog', 'aria-modal': 'true', hidden: true }, h('div', { class: 'all' }, h('header', {}, title, lead), days, foot), credits);
  document.head.append(style); ui.append(page);
  let open: Choice[] = [], done = false, from = 0; // the question, and from when on it can be read
  /** A key, a click or a touch: none of them counts before the question can be read. */
  const choose = (id: string) => { if (performance.now() > from && open.some((c) => c.id === id)) bus.emit('dialog:choice', { id }); };
  /** The game hears no key any more; what the browser does with Tab, Enter and the arrows stays. */
  const deaf = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation(); if (e.key === 'Escape' && !credits.hidden) { credits.querySelector<HTMLElement>('.close')?.click(); return; }
    const c = open[+e.key - 1]; if (c && !e.repeat && credits.hidden) { e.preventDefault(); choose(c.id); }
  };
  const answered = ({ id }: Events['dialog:choice']) => { if (!open.some((c) => c.id === id)) return; open = []; answer(line(id)); };
  bus.on('dialog:choice', answered);
  const leave = (wish: Events['day3:leave']) => bus.emit('day3:leave', wish), way = (label: string, small: string, wish: Events['day3:leave'], cls = '') => h('button', { type: 'button', class: `way ${cls}`, onclick: () => leave(wish) }, label, h('small', {}, small));
  /** The ways on, with the words of the page of day one. */
  function ways() {
    const other = now.season === 'winter' ? 'summer' : 'winter';
    return h('div', { class: 'ways' }, h('h3', {}, 'Und noch einmal, aber anders'), way('Noch einmal, andere Notfälle', 'Neue Leute, neue Meldungen', { day: 1 }, 'primary'), way('Andere Jahreszeit', `Weiter im ${SEASONS[other].label}`, { season: other }),
      now.operator === 'ham' ? way('Ohne Prüfung spielen', 'Vom Leuchtturm aus geht es nur mit dem Node', { operator: 'free' }) : way('Mit Amateurfunkprüfung spielen', 'Kurzwelle, Satellit und Morsen', { operator: 'ham' }), h('button', { type: 'button', class: 'way', onclick: () => leave({}) }, 'Zum Menü'));
  }
  const hobby = () => h('div', { class: 'untried' }, h('h3', {}, 'Selber funken'), h('ul', { class: 'learned' }, HOBBY.map((l) => h('li', {}, l))), h('p', { class: 'small' }, h('button', { type: 'button', class: 'link', onclick: () => bus.emit('day3:credits', { into: credits }) }, 'Quellen und Hinweise')), h('p', { class: 'small' }, 'Beta: Was war gut, was hakt? ', h('a', { href: ISSUES, target: '_blank', rel: 'noopener' }, 'Schreib es uns')), h('p', { class: 'small' }, 'Im echten Notfall: 112 anrufen. Geht kein Telefon: zur Anlaufstelle deiner Gemeinde, zur Feuerwehr oder zur Polizei.'));
  function answer(text: string) { done = true; const last = h('p', { class: 'said', tabindex: -1 }, text); foot.classList.remove('asks'); foot.replaceChildren(last, h('div', { class: 'on' }, ways(), hobby())); requestAnimationFrame(() => { last.focus({ preventScroll: true }); last.scrollIntoView({ block: 'start', behavior: 'smooth' }); }); }
  return {
    get open() { return !page.hidden; },
    /** at once: the page was closed here and opened again, so nothing has to go dark first. */
    show(p: Page3, atOnce: boolean) {
      title.textContent = p.head; lead.textContent = p.lead; page.setAttribute('aria-label', p.head); days.replaceChildren(...p.days.map((d) => h('section', {}, h('h3', {}, d.title), h('ul', {}, d.lines.map((l) => h('li', {}, l))))));
      foot.replaceChildren(); page.classList.toggle('soft', !atOnce); from = performance.now() + (atOnce ? 300 : 2600); page.hidden = false; addEventListener('keydown', deaf, true);
    },
    ask(question: string, choices: Choice[]) { open = choices; foot.classList.add('asks'); foot.replaceChildren(h('div', { class: 'question', role: 'group', 'aria-label': question }, h('p', {}, question), h('div', { class: 'choices' }, choices.map((c) => h('button', { type: 'button', onclick: () => choose(c.id) }, c.label))))); requestAnimationFrame(() => title.focus({ preventScroll: true })); },
    /** It was answered before the page was loaded again. */ get done() { return done; }, answered(id: string) { answer(line(id)); },
    remove() { bus.off('dialog:choice', answered); removeEventListener('keydown', deaf, true); page.remove(); style.remove(); },
  };
}
