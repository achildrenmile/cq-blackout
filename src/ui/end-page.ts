import type { OperatorId, Season, Summary } from '../core/events.ts';
import { SEASONS } from '../core/climate.ts';
import { h } from './dom.ts';
import { ISSUES } from './help.ts';
import { TEXT } from './keepsake-texts.ts';
// The page after the closing scene: what was achieved, and three ways to play on.
export const HOBBY = [
  'PMR und CB darf jeder benutzen, ohne Prüfung. Zwei einfache Geräte reichen für den Anfang.',
  'Mesh: ein kleines LoRa-Gerät und freie Software. Mit dem zweiten Gerät wird ein Netz daraus.',
  'Amateurfunk braucht eine Prüfung und reicht um die ganze Welt. Funkklubs in deiner Nähe helfen dir.',
];
/** What the buttons do. second: on to the second day; teaser: the way to the card; ways: names from the radio log. */
type Act = { season(id: Season): void; operator(id: OperatorId): void; again(): void; credits(): void; second?(): void; collection?: (() => void) | null; teaser?: HTMLElement | null; ways?: string[] };
/**
 * summary: from day1.ts. next: { season, untried: [[name, text]] }.
 */
export function endPage(summary: Summary, next: { season: Season; untried: [name: string, text: string][] }, act: Act) {
  const { stats } = summary, ham = summary.operator === 'ham', ways = act.ways ?? stats.modes ?? [], desk = act.ways ? 0 : stats.contacts, number = (n: number, one: string, many = one): [number, string] => [n, n === 1 ? one : many];
  const figures = [[...number(stats.delivered, 'Meldung durchgebracht', 'Meldungen durchgebracht')], [stats.helped ?? 1 + (stats.freed ?? 3), 'Leuten geholfen, und allen im Leuchtturm'], [...number(ways.length + (desk ? 1 : 0), 'Art zu funken', 'Arten zu funken')]];
  const names = [...ways, ...(desk ? [`Funkstation (${desk} ${desk === 1 ? 'Kontakt' : 'Kontakte'})`] : [])];
  const way = (label: string, small: string, fn: () => void, cls?: string) => h('button', { type: 'button', class: `way ${cls ?? ''}`, onclick: fn }, label, h('small', {}, small));
  const times = (n: number) => (n === 1 ? 'Einmal' : n === 2 ? 'Zweimal' : `${n}-mal`);
  const asked = (stats.returned ?? 0) + (stats.questions ?? 0); // something was wrong, or it was missing
  const found = stats.missed ? `${times(stats.missed)} hat dich Gerti beim Zurücklesen gebremst. Beim nächsten Mal merkst du es selber.`
    : asked ? `${times(asked)} hat die Leitstelle nachgefragt. Du hast es berichtigt, und die Hilfe hat hingefunden.`
    : stats.corrections ? `${stats.corrections === 1 ? 'Einen Fehler' : `${stats.corrections === 2 ? 'Zwei' : stats.corrections} Fehler`} hast du beim Zurücklesen gefunden. So ist die Hilfe gleich zur richtigen Tür gefahren.` : 'Du hast genau zugehört. So ist die Hilfe gleich zur richtigen Tür gefahren.';
  return [
    h('header', {}, h('h2', {}, summary.title), h('span', {}, `Tag 1, ${summary.time} Uhr`)),
    h('p', { class: 'last' }, summary.closing),
    h('div', { class: 'halves' },
      h('div', { class: 'scroll' },
        h('ul', { class: 'figures' }, figures.map(([n, text], i) => h('li', {}, h('b', {}, n), h('span', {}, text, i === 2 && names.length > 0 && h('small', {}, names.join(', ')))))),
        h('ul', { class: 'done' }, summary.lines.map((l) => h('li', {}, l))),
        summary.decisions?.length > 0 && h('h3', {}, 'So hast du entschieden'), summary.decisions?.length > 0 && h('ul', { class: 'done decided' }, summary.decisions.map((l) => h('li', {}, l))),
        h('p', {}, found),
        h('h3', {}, 'Das weißt du jetzt'), h('ul', { class: 'learned' }, summary.learned.map((l) => h('li', {}, l)))),
      h('div', { class: 'ways' },
        act.teaser,
        act.second && way('Zum zweiten Tag', 'Am nächsten Morgen ist der Strom immer noch weg, und Gerti weckt dich.', act.second),
        h('h3', {}, 'Und noch einmal, aber anders'),
        way('Noch einmal, andere Notfälle', 'Neue Leute, neue Meldungen', act.again, 'primary'),
        way('Andere Jahreszeit', `Weiter im ${SEASONS[next.season].label}`, () => act.season(next.season)),
        ham ? way('Ohne Prüfung spielen', 'Vom Leuchtturm aus geht es nur mit dem Node', () => act.operator('free')) : way('Mit Amateurfunkprüfung spielen', 'Kurzwelle, Satellit und Morsen', () => act.operator('ham')),
        next.untried.length > 0 && h('div', { class: 'untried' }, h('h3', {}, 'Das kennst du noch nicht'), h('dl', {}, next.untried.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]))),
        act.collection && h('p', { class: 'small' }, h('button', { type: 'button', class: 'link', onclick: act.collection }, TEXT.collectionOpen)),
        h('div', { class: 'untried' }, h('h3', {}, 'Selber funken'), h('ul', { class: 'learned' }, HOBBY.map((l) => h('li', {}, l)))),
        h('p', { class: 'small' }, h('button', { type: 'button', class: 'link', onclick: act.credits }, 'Quellen und Hinweise')))),
    h('footer', {}, h('p', {}, 'Beta: Was war gut, was hakt? ', h('a', { href: ISSUES, target: '_blank', rel: 'noopener' }, 'Schreib es uns')), h('p', {}, 'Im echten Notfall: 112 anrufen. Geht kein Telefon: zur Anlaufstelle deiner Gemeinde, zur Feuerwehr oder zur Polizei.')),
  ];
}
