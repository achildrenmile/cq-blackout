import { SHELF } from '../core/flags.ts';
import { LANG } from '../core/lang.ts';
import { h } from './dom.ts';
// The choice of the language. Every language is a page of its own (see lang/plugin.ts), so a change loads the other page; a running game is saved before and goes on there.
export const LANGUAGES = [['de', 'Deutsch', './'], ['en', 'English', 'en.html']]; // each in its own words: whoever is on the wrong page must find the way out

function goTo(id: string, page: string) {
  try { localStorage.setItem(`${SHELF}lang`, id); } catch { /* private window: the address says it too */ }
  const q = new URLSearchParams(location.search); q.set('lang', id); location.href = `${page}?${q}`;
}
export const languageButtons = (cls = '') => h('div', { class: `segment languages ${cls}`, role: 'group', 'aria-label': 'Sprache, Language' },
  LANGUAGES.map(([id, name, page]) => h('button', { type: 'button', lang: id, 'aria-pressed': String(id === LANG), onclick: () => { if (id !== LANG) goTo(id, page); } }, name)));
