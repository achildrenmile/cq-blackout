// What stands on the card, from the log and the summary of the story. No DOM, so it can be tested; card.js draws it.
import { explain, farthest, waysOf } from '../radio/logbook.js';
import { CONTACTS } from '../story/station.js';
import { REQUESTS } from '../story/day1-content.js';
import { TEXT, WAYS, far, list } from './keepsake-texts.js';

/** How the other side is called: town, place or person. */
export const nameOf = (row) => explain(row).town?.name ?? (row.kind === 'desk' ? CONTACTS[row.mode]?.speaker.replace(/, (?:DL\/)?OE0[A-Z]{3}.*$/, '').replace(new RegExp(`^${WAYS[explain(row).way] ?? '-'}, `), '') : row.name) ?? '';
/** What it was about. */
export const aboutOf = (row) => (row.kind === 'desk' ? CONTACTS[row.mode]?.note : REQUESTS[row.id]?.title) ?? '';
export const wayName = (row) => WAYS[explain(row).way] ?? CONTACTS[row.mode]?.label ?? TEXT.unknownWay;

/** The sentence says only what has happened: a message really went over the node, a far town really answered, a mistake really was found. Otherwise the story has the last word. */
export function sentence({ rows, summary, places = [] }) {
  const hill = places.find((p) => p.id === 'kogel')?.name, over = rows.find((r) => r.kind === 'call' && r.mode === 'mesh' && !r.via && r.line?.length > 2), top = farthest(rows), found = summary.stats?.corrections ?? 0;
  if (top?.kind === 'desk') return TEXT.heardIn(nameOf(top));
  if (over && hill && (summary.stats?.noPath ?? 0) > 0) return TEXT.overHill(hill);
  if (found) return TEXT.found(found);
  return summary.closing;
}
/** What the player has decided, in short: the first sentence of each. */
export const choices = (summary) => (summary.decisions ?? []).map((t) => t.match(/^[^.]+\./)?.[0] ?? t).join(' ');
/** evening: { rows, summary, season: { label, month }, from, weather: { label, temperature }, places }, name: what the player has typed or the invented one */
export function cardData({ rows, summary, season, from, weather, places }, name) {
  const top = farthest(rows), ways = waysOf(rows).map((w) => WAYS[w] ?? CONTACTS[w]?.label ?? w);
  return {
    title: TEXT.title, stamp: summary.title, who: TEXT.who(name), when: TEXT.when(season.month, from, summary.time), sky: [season.label, weather.label, TEXT.degrees(weather.temperature)].join(', '),
    contacts: rows.length, contactsText: TEXT.contacts(rows.length), far: top ? far(top.m).replace(/^rund /, '') : '–', farText: top ? TEXT.farthest(nameOf(top)) : TEXT.farthestNone, ways, waysText: TEXT.ways(ways.length),
    sentence: sentence({ rows, summary, places }), choice: choices(summary), rows: rows.map((r) => ({ time: r.time, name: nameOf(r), way: wayName(r), about: aboutOf(r), far: r.m ? far(r.m) : '' })),
    copy: `${TEXT.copyText({ contacts: rows.length, far: top ? far(top.m) : null, ways: list(ways) })}\nhttps://${TEXT.address}`,
  };
}
/** A name for the card: one line, no control characters, at most 40 signs. Empty: the invented one. */
export const cleanName = (text, fallback) => [...String(text ?? '').replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, 40).join('').trim() || fallback;
