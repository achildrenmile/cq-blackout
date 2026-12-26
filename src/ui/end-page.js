import { SEASONS } from '../core/climate.js';
import { h } from './dom.js';
import { ISSUES } from './help.js';
// The page after the closing scene: what was achieved, and three ways to play on.
/**
 * summary: from day1.js. next: { season, untried: [[name, text]] }.
 * act: { season(id), operator(id), again(), credits() }
 */
export function endPage(summary, next, act) {
  const { stats } = summary, ham = summary.operator === 'ham', ways = stats.modes ?? [], number = (n, one, many = one) => [n, n === 1 ? one : many];
  const figures = [[...number(stats.delivered, 'Meldung durchgebracht', 'Meldungen durchgebracht')], [1 + (stats.freed ?? 3), 'Leuten geholfen, und allen im Leuchtturm'], [...number(ways.length + (stats.contacts ? 1 : 0), 'Art zu funken', 'Arten zu funken')]];
  const names = [...ways, ...(stats.contacts ? [`Funkstation (${stats.contacts} ${stats.contacts === 1 ? 'Kontakt' : 'Kontakte'})`] : [])];
  const way = (label, small, fn, cls) => h('button', { type: 'button', class: `way ${cls ?? ''}`, onclick: fn }, label, h('small', {}, small));
  const found = stats.corrections ? `${stats.corrections === 1 ? 'Einen Fehler' : `${stats.corrections === 2 ? 'Zwei' : stats.corrections} Fehler`} hast du beim Zurücklesen gefunden. So ist die Hilfe gleich zur richtigen Tür gefahren.` : 'Du hast genau zugehört. So ist die Hilfe gleich zur richtigen Tür gefahren.';
  return [
    h('header', {}, h('h2', {}, summary.title), h('span', {}, `Tag 1, ${summary.time} Uhr`)),
    h('p', { class: 'last' }, summary.closing),
    h('div', { class: 'halves' },
      h('div', { class: 'scroll' },
        h('ul', { class: 'figures' }, figures.map(([n, text], i) => h('li', {}, h('b', {}, n), h('span', {}, text, i === 2 && names.length > 0 && h('small', {}, names.join(', ')))))),
        h('ul', { class: 'done' }, summary.lines.map((l) => h('li', {}, l))),
        h('p', {}, found),
        h('h3', {}, 'Das weißt du jetzt'), h('ul', { class: 'learned' }, summary.learned.map((l) => h('li', {}, l)))),
      h('div', { class: 'ways' },
        h('h3', {}, 'Und noch einmal, aber anders'),
        way('Andere Jahreszeit', `Weiter im ${SEASONS[next.season].label}`, () => act.season(next.season), 'primary'),
        ham ? way('Ohne Funklizenz spielen', 'Über den Berg geht es nur mit dem Node', () => act.operator('free')) : way('Mit Funklizenz spielen', 'Kurzwelle, Satellit und Morsen', () => act.operator('ham')),
        next.untried.length > 0 && h('div', { class: 'untried' }, h('h3', {}, 'Das kennst du noch nicht'), h('dl', {}, next.untried.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]))),
        h('p', { class: 'small' }, h('button', { type: 'button', class: 'link', onclick: act.again }, 'Genauso noch einmal'), h('button', { type: 'button', class: 'link', onclick: act.credits }, 'Quellen und Hinweise')))),
    h('footer', {}, h('p', {}, 'Beta: Was war gut, was hakt? ', h('a', { href: ISSUES, target: '_blank', rel: 'noopener' }, 'Schreib es uns')), h('p', {}, 'Im echten Notfall: 112 anrufen. Geht kein Telefon: zum Leuchtturm, zur Feuerwehr oder zur Polizei.')),
  ];
}
