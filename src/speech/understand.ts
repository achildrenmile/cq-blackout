// What a spoken message says, in the five answers of the form. Pure: text in, answers out. It never asks for a certain wording and never guesses:
// an answer that was not said stays empty, and a wrong one comes out as the wrong one.
// The rules are here, the words of a language in words.ts (German) and words-en.ts.

import type { FieldId, Heard } from '../core/events.ts';
import type { Case } from '../story/types.ts';

type Entry = { word: string; sure: number };
/** Ways to say something in each language, see sayings/day2-midday.ts for how they are written. */
export type Ways = { de: string[]; en: string[] };
/** The words around one saying of a day (src/story/saying.ts): the ways to say each option of each part, and what else may come. */
export type Vocabulary = { parts: Record<string, Record<string, Ways>>; words: Ways };
export type Sayings = Record<string, Vocabulary>;
/** What counts in one message only, so that no other one hears it. urgent, calm: said word for word. before, after: a number beside these is no answer to "how many". inside: a place that is named by its house (a key of PLACES) and a part of it, in any order; when only the place was asked for, the part is enough. */
export type OwnWords = { urgent?: string[]; calm?: string[]; before?: RegExp; after?: RegExp; inside?: Record<string, { of: string; at: string[] }> };
/** What a file with the words of a language offers. What each of them is for stands there. */
export type Words = {
  SAID: Record<string, { who?: Record<string, string[]>; what?: Record<string, string[]> }>;
  FAMILY: Record<string, { name: string; first: string; ids: Record<string, string[]> }>;
  PLACES: Record<string, string[]>;
  OWN: Record<string, OwnWords>;
  SEVERAL: { like: RegExp; heads: string[]; which: Record<string, string | number>; number?: 'always' | boolean; loose?: boolean; label(which: string | number): string | null }[];
  PHRASES: Record<string, string[]>; NUMBERS: Map<string, number>; ONE_OF: Record<string, string[]>; ARTICLES: Record<string, number>;
  URGENT: string[]; CALM: string[]; SOON: string[]; NOT: string[]; VERY: string[]; UNITS: string[]; MEASURES: string[]; SPELT: string[]; CHAT: string[]; SPOKEN: string[]; SPELL: string[]; EMPTY: Set<string>;
  STREET: RegExp; LETTER: RegExp; MANY: RegExp; TONIGHT: RegExp; TODAY: RegExp; NO_COUNT: { after: RegExp; before: RegExp };
  OWN_CALL: string; CHANNEL: string; NUMBER_WORD: string; NUMBER_FIRST: boolean; HOW: string; ONCE: string;
  sound(word: string): string; written(phrase: string, later?: boolean): string[]; TALK: string[]; saidStreet(street: string): string[]; /** Words that sound the same. */ SAME: string[][]; /** Denials that are not in NOT, only for the sayings. */ NOBODY: string[]; /** Little words that lie between a name and what is said of it. STATES: those behind which it follows. QUARTER: what a part of the town is called behind its name. */ LINK: string[]; STATES: string[]; QUARTER: string[]; PRONOUN(words: string[], i: number): boolean; compose(words: string[], nums: Nums): void;
  names<T>(words: T[], of?: (w: T) => string, join?: (part: T[], name: string) => T, later?: boolean): T[];
};
/** The number that stands at each word. Without one every comparison is false, so the rules ask `nums[i]! > 0` without looking first. */
export type Nums = (number | null | undefined)[];
type Fits<W extends Words> = W;
/** Only a check: tools/speech.ts exchanges one file for the other, so both have to offer the same. */
export type Languages = [Fits<typeof import('./words.ts')>, Fits<typeof import('./words-en.ts')>];

/** With a list of words Vosk hears one of them in every noise. Words it is less sure of than this count as not understood. */
export const SURE = 0.6;
/** So many words the pieces of a way may lie apart. */
const REACH = 12;
/** W: all of words.ts or words-en.ts. -> { certain, sound, alike, numberOf, understand, grammar } for the messages with five answers, { hearParts, sayingGrammar } for the sayings of days two and three */
export function understanding(W: Words) {
  const { ARTICLES, CALM, CHAT, EMPTY, FAMILY, MEASURES, NOT, NUMBERS, ONE_OF, OWN, PHRASES, PLACES, SAID, SEVERAL, SPELT, STREET, UNITS, URGENT, VERY, sound } = W;

  /** 1 = the same, 0 = nothing in common. */
  function alike(a: string, b: string) {
    const x = sound(a), y = sound(b); if (!x || !y) return 0;
    let row = Array.from({ length: y.length + 1 }, (_, i) => i);
    for (let i = 1; i <= x.length; i++) { const next = [i]; for (let j = 1; j <= y.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); row = next; }
    return 1 - row[y.length] / Math.max(x.length, y.length);
  }
  const bar = (word: string) => (word.length < 5 ? 1 : word.length < 8 ? 0.79 : 0.75); // short words have to fit exactly, one wrong letter makes another word of them

  const near = (target: string) => Math.min(1, bar(target) + 0.05); // for whole phrases: "stecken" is not "Decken"

  /** The number a word stands for, or null. A misspelt one counts if no other number is as near. */
  function numberOf(word: string) {
    if (/^\d{1,3}$/.test(word)) return +word;
    if (NUMBERS.has(word)) return NUMBERS.get(word)!;
    if (word.length < 6) return null;
    let best = 0, second = 0, value: number | null = null;
    for (const [w, n] of NUMBERS) { const a = alike(word, w); if (a > best) { if (n !== value) second = best; best = a; value = n; } else if (a > second && n !== value) second = a; }
    return best >= 0.84 && best - second > 0.05 ? value : null;
  }

  const DENY = new Set([...NOT.filter((w) => w !== 'weniger' && w !== 'less'), 'keiner', 'keinen', 'nie', 'dont']);
  /** What the recogniser has heard, [[word, how sure]], as text. The words of a name share their certainty: it may waver between several that all mean this name. */
  const DENIES = new Set([...DENY, ...W.NOBODY]), denies = (w: string) => DENIES.has(w.replace(/['’]/g, '')) || /n['’]t$/.test(w);
  /** later: for the sayings. Of a denial that was only half heard it stays known that one may have been there. */
  const certain = (list: [string, number][], later = false) => W.names<Entry>(list.map(([word, sure]) => ({ word, sure })), (e) => e.word, (part, word) => ({ word, sure: Math.max(...part.map((e) => e.sure)) }), later).map((e) => (e.sure < SURE ? (later && denies(e.word) ? '[not]' : '[unk]') : e.word)).join(' ');
  const split = (text: string, later = false) => W.names(text.toLowerCase().replace(/['’]/g, '').replace(/\[unk\]/g, ' · ').replace(/\[not\]/g, ' ¬ ').replace(/(\d+)\s*[x×](?!\w)/g, '$1 mal').replace(/(\d+)\s?([a-z])(?=[\s.,!?]|$)/g, '$1').replace(/[-–/]/g, ' ').replace(/[^\p{L}\p{N}·¬\s]/gu, ' ').split(/\s+/).filter(Boolean), undefined, undefined, later);

  type Found = { from: number; to: number; score: number };
  /** Where one of the phrases stands: { from, to } or null. Words may be torn apart or grown together. */
  function find(words: string[], phrases: string[], free: (i: number) => boolean = () => true, turned?: (part: string[], phrase: string[]) => boolean) {
    let best: Found | null = null;
    for (const p of phrases) {
      const n = p.split(' ').length, target = p.replace(/ /g, '');
      for (let k = Math.max(1, n - 1); k <= n + 1; k++) for (let i = 0; i + k <= words.length; i++) {
        if (k !== n && target.length < 6 || !Array.from({ length: k }, (_, j) => i + j).every(free)) continue;
        const part = words.slice(i, i + k), a = alike(part.join(''), target); if (a < (k === n ? near(target) : Math.max(0.88, near(target))) || k === n && n > 1 && part.some((w, j) => alike(w, p.split(' ')[j]) < 0.5) || turned?.(part, p.split(' '))) continue; if (a > (best?.score ?? 0)) best = { from: i, to: i + k, score: a };
      }
    }
    return best;
  }

  /** Which of the options is named: the first in the list that is there word for word, else the one that sounds most like it. */
  function pick(words: string[], options: Record<string, string[]> = {}, free?: (i: number) => boolean) {
    let best: Found & { id: string } | null = null;
    for (const [id, list] of Object.entries(options)) { const at = find(words, list, free); if (at && at.score > 0.95) return { id, ...at }; if (at && at.score > (best?.score ?? 0)) best = { id, ...at }; }
    return best;
  }
  const isUnit = (word = '', units = UNITS) => units.some((u) => word === u || u.length > 5 && (word.startsWith(u) || alike(word, u) >= 0.86));
  const SPELLING = new Set(SPELT), letter = (w: string) => SPELLING.has(w) || W.LETTER.test(w);

  /**
   * text: what the recogniser has written. request: the case (REQUESTS in src/story, with the labels of this evening), id: its name.
   * asked: only these fields were asked for, so a bare "eine" is an answer. streets: names of the town, so that another street comes out by its name.
   * -> { who, what, where, count, urgency }, each null (not said) or { id } (an answer of the form) or { label } (something else)
   */
  function understand(text: string, request: Pick<Case, 'options' | 'answer'>, id: string, { asked = null, streets = [] }: { asked?: FieldId[] | null; streets?: string[] } = {}) {
    const words = split(text), used = new Set<number>(), use = (from: number, to: number) => { for (let i = from; i < to; i++) used.add(i); }, out: Record<FieldId, Heard | null> = { who: null, what: null, where: null, count: null, urgency: null };
    const nums: Nums = words.map(numberOf), { options } = request, places = options.where.map((o) => ({ id: o.id, label: o.label, street: /(\S+(?:gasse|straße|weg|platz)) (\d+)$/i.exec(o.label) })), known = places.flatMap((p) => (p.street ? [p.street[1]] : []));
    W.compose(words, nums); const own = OWN[id] ?? {}, exact = (list: string[] = []) => list.some((p) => { const say = p.split(' ').map(sound); return words.some((_, i) => say.every((w, k) => w === sound(words[i + k] ?? ''))); });

    // Numbers nobody has to count: in a callsign (own or spelt), the channel, somebody's age, the time.
    const old: Record<string, string> = Object.fromEntries(options.who.map((o) => [/, (\d\d)\b/.exec(o.label)?.[1], o.id]).filter(([n]) => n)), aged: (string | null | undefined)[] = [];
    for (let i = 0; i < words.length; i++) {
      const near = alike(words[i], W.OWN_CALL) >= 0.75 ? 1 : alike(words[i] + (words[i + 1] ?? ''), W.OWN_CALL) >= 0.75 ? 2 : words[i] === W.CHANNEL ? 1 : 0;
      if (near) use(i, i + near + (nums[i + near] != null ? 1 : 0));
      if (letter(words[i])) { let to = i + 1; while (nums[to] != null && !isUnit(words[to + 1])) to++; let from = i; while (nums[from - 1] != null) from--; use(from, to); }
      if (nums[i] != null && (old[nums[i]!] || W.NO_COUNT.after.test(words[i + 1] ?? '') || W.NO_COUNT.before.test(words[i - 1] ?? '') || own.after?.test(words[i + 1] ?? '') || own.before?.test(words[i - 1] ?? ''))) { use(i, i + 1); if (old[nums[i]!]) aged.push(old[nums[i]!]); }
    }

    // Where: one of several of a kind, a street with its number, else a place by its name.
    for (const s of SEVERAL) if (places.some((p) => s.like.test(p.label))) for (const at of words.keys()) {
      const n = out.where || used.has(at) ? 0 : s.heads.includes(words[at]) ? 1 : s.loose && s.heads.some((h) => alike(words[at], h) >= 0.75) ? 1 : s.loose && s.heads.some((h) => alike(words[at] + (words[at + 1] ?? ''), h) >= 0.75) ? 2 : 0; if (!n) continue;
      const before = [at - 1, at - 2].find((i) => s.which[words[i]]), after = at + n, next = nums[after] != null || words[after] !== W.NUMBER_WORD ? after : after + 1, number = s.number && nums[next]! > 0 && (s.number === 'always' || !isUnit(words[next + 1])) ? nums[next] : null;
      const which = before != null ? s.which[words[before]] : number ?? s.which[words[after]], label = which && s.label(which); if (!label) continue;
      use(Math.min(at, before ?? at), before == null ? next + 1 : at + n); out.where = { id: places.find((p) => p.label === label)?.id ?? null, label };
    }
    for (let i = 0; i < words.length && known.length && !out.where; i++) {
      const m = STREET.exec(words[i]); if (!m) continue;
      let from = i, stem = m[1]; if (stem.length < 3) { from = i - 1; stem = words[i - 1] ?? ''; }
      const score = (name: string) => alike(stem, STREET.exec(name.toLowerCase())?.[1] ?? ''), ours = known.some((name) => score(name) >= 0.75);
      if (from < 0 || EMPTY.has(stem) || stem.length < 3 || m[2] === 'weg' && from < i && !ours || used.has(from)) continue;
      const street = [...new Set([...known, ...streets])].map((name) => ({ name, a: score(name) + (known.includes(name) ? 0.01 : 0) })).sort((a, b) => b.a - a.a)[0], name = street?.a >= 0.75 ? street.name : stem[0].toUpperCase() + stem.slice(1) + m[2];
      let j = i + 1; while (j < words.length && j < i + 4 && (nums[j] == null || used.has(j))) j++;
      if (words.slice(i + 1, j).some((w) => UNITS.includes(w) || w in ARTICLES) || used.has(j) || MEASURES.includes(words[j + 1])) j = words.length; // "in der Nebelgasse eine Packung" is no house number
      if (W.NUMBER_FIRST && nums[j] == null && nums[from - 1]! > 0 && !used.has(from - 1)) { j = from - 1; from = j; } // fourteen Nebelgasse
      let n = nums[j]; if (!n) { use(from, i + 1); continue; } // a street without its number is no address
      let to = Math.max(j, i) + 1; const next = j > i ? nums[to] : null, unit = isUnit(words[to + 1]);
      if (n > 0 && n < 10 && next != null && !unit && !used.has(to)) { if (next < 10) { n = n * 10 + next; to++; } else if (next === 10 && n > 2) { n += 10; to++; } } // eins vier; vier zehn
      use(from, to); const hit = places.find((p) => p.street && p.street[1] === name && +p.street[2] === n); out.where = hit ? { id: hit.id } : { id: null, label: `${name} ${n}` };
    }

    // Who: the family name and which of them, else what people call them.
    const family = FAMILY[id], said = SAID[id] ?? {};
    if (family) {
      const named = [...aged], at = find(words, [`${family.first} ${family.name}`, `${family.name} ${family.first}`]); if (at) named.push(Object.keys(family.ids).find((k) => family.ids[k].includes(family.first)));
      words.forEach((w, i) => { if (alike(w, family.name) < bar(family.name) || UNITS.includes(w)) return; const round = [words[i - 1], words[i - 2], words[i + 1]]; for (const [k, list] of Object.entries(family.ids)) if (list.some((x) => round.includes(x))) named.push(k); if (!named.length) named.push(null); });
      if (named.length) { const k = Object.keys(family.ids).find((e) => named.includes(e)); out.who = k ? { id: k } : { id: null, vague: true }; } // only the name: anybody of the family
    }
    let by = pick(words, said.who, (i) => !used.has(i)); if (out.who?.id && by?.id !== Object.keys(family.ids)[0]) by = null; if (by) out.who = { id: by.id }; // "für den Vater von der Frau Moser"

    // What
    const what = pick(words, said.what, (i) => !used.has(i)); if (what) out.what = { id: what.id };

    if (!out.where) {
      const taken = new Set([by, what].flatMap((e) => (e ? Array.from({ length: e.to - e.from }, (_, k) => e.from + k) : []))), right = request.answer.where;
      for (const p of [...places].sort((a, b) => +(b.id === right) - +(a.id === right))) { // a name that has already said who or what says where only if it is the place of the case: the chemist's boxes stand in the Leuchtturm
        const part = own.inside?.[p.label]; if (part && !out.where && exact(part.at) && (asked?.length === 1 && asked[0] === 'where' || find(words, PLACES[part.of]))) out.where = { id: p.id };
        const at = !out.where && !p.street && find(words, PLACES[p.label] ?? [], (i) => p.id === right || !taken.has(i)); if (at) out.where = { id: p.id };
      }
    }

    // How urgent
    const calm = find(words, CALM), hot = words.findIndex((w, i) => words[i - 1] !== W.HOW && URGENT.some((u) => alike(w, u) >= Math.max(0.8, bar(u))));
    const soon = hot < 0 && find(words, W.SOON); if (calm || exact(own.calm)) out.urgency = { id: 'normal' };
    else if (hot >= 0) out.urgency = { id: NOT.includes(words[hot - 1]) || NOT.includes(words[hot - 2]) && VERY.includes(words[hot - 1]) ? 'normal' : 'dringend' };
    else if (soon || exact(own.urgent)) out.urgency = { id: 'dringend' };
    else if (W.TONIGHT.test(words.join(' '))) out.urgency = { id: 'normal' };
    else if (W.TODAY.test(words.join(' '))) out.urgency = { id: 'dringend' };

    // How many: a number in front of what is counted, else the only number that is left. Next to something not understood it may belong to anything.
    const open = words.map((w, i) => (used.has(i) || !nums[i] ? null : nums[i])), one = ONE_OF[id] ?? UNITS;
    for (let i = 0; i < words.length && !out.count; i++) {
      const n = open[i] ?? (used.has(i) ? null : ARTICLES[words[i]]) ?? (words[i] === W.ONCE ? 1 : null); if (n == null) continue; const units = open[i] == null ? one : UNITS;
      if (words[i] === W.ONCE || W.MANY.test(words[i - 1] ?? '') || [1, 2].some((k) => isUnit(words[i + k], units) && !(k === 2 && nums[i + 1] != null))) out.count = { id: n };
    }
    if (!out.count) { const left = [...open.keys()].filter((i) => open[i] != null && !W.PRONOUN(words, i)); if (left.length === 1 && ![left[0] - 1, left[0] + 1].some((i) => words[i] === '·')) out.count = { id: open[left[0]] }; }
    if (!out.count && asked?.includes('count') && words.length <= 3) { const a = words.map((w) => ARTICLES[w]).find(Boolean); if (a) out.count = { id: a }; }
    return out;
  }

  /** The words that can come in the message of a case, for Vosk. What its dictionary lacks is given in parts or by words that sound the same, names() and sound() bring both together. */
  function grammar(id: string, request: Pick<Case, 'options'>, streets: string[] = [], chat = true) {
    const numbers = W.SPOKEN, where = request.options.where.map((o) => o.label), own = [...new Set(where.map((l) => /(\S+(?:gasse|straße|weg)) \d+$/i.exec(l)?.[1]).filter((s) => s !== undefined))].flatMap((s) => W.saidStreet(s)), said = Object.values(SAID[id]).flatMap((f) => Object.values(f).flat()).flatMap((s) => W.written(s));
    return [...new Set([...PHRASES.all, ...(PHRASES[id] ?? []), ...said, ...numbers, ...own.flatMap((s) => [s, `${s} ${W.NUMBER_WORD}`, ...numbers.map((n) => `${s} ${n}`), ...(W.NUMBER_FIRST ? numbers.map((n) => `${n} ${s}`) : [])]), ...(SEVERAL[0].like.test(String(where)) ? numbers.slice(1, 13).map((n) => `${SEVERAL[0].heads[0]} ${n}`) : []), ...(own.length ? streets.flatMap((s) => W.saidStreet(s)) : []), ...W.SPELL, ...(chat ? CHAT : []), '[unk]'])];
  }
  // ---- sayings of days two and three ----
  const pieces = (way: string) => way.split(' + ');
  /** Two that sound alike and mean the opposite: einschalten, abschalten; herd ein, herdaus. Somewhere in them stand two different particles, and what comes behind is the same. */
  const PARTICLES = ['ein', 'aus', 'ab', 'auf', 'an', 'zu', 'on', 'off', 'in', 'out', 'up', 'down'];
  function opposite(a: string, b: string) {
    if (a === b) return false;
    for (let i = 0; i <= Math.min(a.length, b.length) && (!i || a[i - 1] === b[i - 1]); i++) for (const p of PARTICLES) if (a.startsWith(p, i)) for (const q of PARTICLES) if (p !== q && b.startsWith(q, i)) { const x = a.slice(i + p.length), y = b.slice(i + q.length); if (x === y || x && y && alike(x, y) >= 0.75) return true; }
    const bare = (long: string, short: string) => ['un', ...PARTICLES].some((p) => long.startsWith(p) && long.slice(p.length) === short); return bare(a, b) || bare(b, a);
  }
  /** Something was said here that nobody has understood. */
  const dark = (w: string | undefined) => w === '·' || w === '¬', LINK = new Set(W.LINK), STATES = new Set(W.STATES), QUARTER = new Set(W.QUARTER);
  /** Beside this place stands something that was not understood, and it may have been the "not", the name or the number that turns it round: "the [unk] is ready", "links [not]", "die Gelbe mit den [unk]". Three words together say enough by themselves. At the end of the message it is taken for noise, unless a link leads to it. */
  function doubtful(words: string[], { from, to }: Found, far: number) {
    const few = to - from < 3, before = words.slice(Math.max(0, from - 5), from); if (before.includes('¬') || few && before.includes('·') && before.some((w) => DENY.has(w))) return true;
    for (let i = from - 1, n = 0; few && i >= 0 && n < far; i--) { if (words[i] === '·') return true; if (!LINK.has(words[i])) n++; }
    let i = to, says = false; for (; LINK.has(words[i]); i++) if (STATES.has(words[i])) says = true; return words[i] === '¬' || words[i] === '·' && (says || QUARTER.has(words[i + 1]) || few && i + 1 < words.length && !dark(words[i + 1]));
  }
  /** The words sound like the phrase, but say something else: only one of the two denies (ist, nicht; licht, nicht), a particle is another one, or a number is. */
  const turned = (part: string[], phrase: string[]) => part.some(dark) || part.some((w) => DENY.has(w)) !== phrase.some((w) => DENY.has(w)) || opposite(part.join(''), phrase.join(''))
    || part.length === phrase.length && part.some((w, i) => opposite(w, phrase[i]) || NUMBERS.has(phrase[i]) && NUMBERS.get(phrase[i]) !== (numberOf(w) ?? NUMBERS.get(phrase[i])) || w.length > 3 && NUMBERS.has(w) && w !== phrase[i] && !NUMBERS.has(phrase[i]));
  /** Every place where a phrase stands. The short words in it have to be the same: "cooker on" is not "cooker off". */
  function places(words: string[], phrase: string) {
    const out: Found[] = [], used = new Set<number>(), own = phrase.split(' ');
    for (;;) { const at = find(words, [phrase], (i) => !used.has(i), turned); if (!at) return out; for (let i = at.from; i < at.to; i++) used.add(i); if (at.to - at.from !== own.length || own.every((w, i) => w.length > 4 || w === words[at.from + i])) out.push(at); }
  }
  /** Every piece of the way is there, near the first one and not on top of another, and nothing denies it: "der Herd ist nicht aus" is no "Herd aus". A `?` in it stands for a word that was not understood. -> 2: said. 1: perhaps, see doubtful(). 0: not said. */
  function goes(words: string[], way: string): 0 | 1 | 2 {
    if (way.includes('?')) { const own = way.replace(/'/g, '').split(' '); return words.some((_, i) => own.every((w, k) => (w === '?' ? dark(words[i + k]) : alike(words[i + k] ?? '', w) >= 0.85))) ? 2 : 0; } let sure: 0 | 1 | 2 = 0;
    const [first, ...rest] = pieces(way.replace(/'/g, '')), own = way.replace(/'/g, '').split(' ').some((w) => DENY.has(w)), others = rest.map((p) => places(words, p));
    for (const at of places(words, first)) {
      const hits = [at]; for (const list of others) { const free = list.filter((e) => hits.every((x) => e.to <= x.from || e.from >= x.to)).sort((a, b) => Math.abs(a.from - at.from) - Math.abs(b.from - at.from)); if (free.length) hits.push(free[0]); } if (hits.length <= others.length) continue;
      const from = Math.min(...hits.map((e) => e.from)), to = Math.max(...hits.map((e) => e.to)); if (to - from > REACH || words.slice(Math.max(0, from - 2), own ? from : to).some((w) => DENY.has(w) && !(own && DENY.has(words[from])))) continue;
      if (own || !hits.some((e, i) => doubtful(words, e, i ? 1 : 2))) return 2; sure = 1;
    } return sure;
  }
  /** What was said of a saying: the option of each part, null when it was not said, or when it may have been the opposite. Of several options the first one in the list counts. `left!` is `left` once more, for ways that have to come before another option. `?` is no answer, it leads to the question. */
  function hearParts(text: string, { parts }: Vocabulary, lang: keyof Ways): Record<string, string | null> {
    const words = split(text, true).map((w) => (['net', 'ned'].includes(w) ? 'nicht' : w)); const first = (options: Record<string, Ways>) => { for (const id of Object.keys(options)) { let best = 0; for (const way of options[id][lang]) if ((best = Math.max(best, goes(words, way))) > 1) break; if (best) return best > 1 && !id.startsWith('?') ? id.replace('!', '') : null; } return null; };
    return Object.fromEntries(Object.entries(parts).map(([part, options]) => [part, first(options)]));
  }
  /** The words that can come in a saying, for Vosk. Of two that sound the same (W.SAME) only one, or it is only half sure of each: what belongs to the saying comes first, then the little words, the numbers last. */
  function sayingGrammar({ parts, words }: Vocabulary, lang: keyof Ways) {
    const ways = Object.values(parts).flatMap((o) => Object.values(o).flatMap((w) => w[lang].flatMap(pieces))), out = new Map<string, string>(), same = (w: string) => W.SAME.find((g) => g.includes(w))?.[0] ?? w;
    for (const p of [...[...words[lang], ...ways].filter((w) => !w.includes('?')).flatMap((w) => W.written(w, true)), ...CHAT, ...PHRASES.all, ...W.TALK.flatMap((w) => W.written(w, true)), ...W.SPOKEN, '[unk]']) { const key = p.split(' ').map(same).join(' '); if (!out.has(key)) out.set(key, p); } return [...out.values()];
  }
  return { certain, sound, alike, numberOf, understand, grammar, hearParts, sayingGrammar };
}
