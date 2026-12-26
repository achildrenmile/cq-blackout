// What a spoken message says, in the five answers of the form. Pure: text in, answers out. It never asks for a certain wording and never guesses:
// an answer that was not said stays empty, and a wrong one comes out as the wrong one.
import { ARTICLES, CALM, NOT, NUMBERS, PHRASES, SAID, UNITS, URGENT, WHO } from './words.js';

const EMPTY = new Set(['der', 'die', 'das', 'den', 'dem', 'in', 'einer', 'eine', 'diese', 'dieser', 'und']);
const STREET = /^(.*?)-?(gasse|gassen|kasse|gase|straße|strasse|weg|platz|steig|steg)$/;

/** A word roughly as it sounds, so that spelling does not matter: Mooser, Mosa, Moser; Insulien, Insulin. An r behind a vowel and the e of a last syllable are hardly spoken in German. */
export function sound(word) {
  return word.toLowerCase().replace(/[^a-zäöüß]/g, '')
    .replace(/ph|v|w/g, 'f').replace(/sch/g, 'S').replace(/c[hk]|q|c/g, 'k').replace(/tz|z/g, 's').replace(/ß/g, 's').replace(/ä/g, 'e').replace(/ö/g, 'e').replace(/ü|y/g, 'i').replace(/ie/g, 'i').replace(/ai|ei/g, 'A')
    .replace(/([aeiouA])h/g, '$1').replace(/er$/, 'a').replace(/([aeiouA])r(?=[^aeiouA]|$)/g, '$1').replace(/e(?=[lnm]$)/, '').replace(/dt/g, 't').replace(/d/g, 't').replace(/b/g, 'p').replace(/g/g, 'k').replace(/(.)\1+/g, '$1');
}
/** 1 = the same, 0 = nothing in common. */
export function alike(a, b) {
  const x = sound(a), y = sound(b); if (!x || !y) return 0;
  let row = Array.from({ length: y.length + 1 }, (_, i) => i);
  for (let i = 1; i <= x.length; i++) { const next = [i]; for (let j = 1; j <= y.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); row = next; }
  return 1 - row[y.length] / Math.max(x.length, y.length);
}
const bar = (word) => (word.length < 5 ? 1 : word.length < 8 ? 0.79 : 0.75); // short words have to fit exactly, one wrong letter makes another word of them

/** The number a word stands for, or null. A misspelt one counts if no other number is as near. */
export function numberOf(word) {
  if (/^\d{1,3}$/.test(word)) return +word;
  if (NUMBERS.has(word)) return NUMBERS.get(word);
  if (word.length < 6) return null;
  let best = 0, second = 0, value = null;
  for (const [w, n] of NUMBERS) { const a = alike(word, w); if (a > best) { if (n !== value) second = best; best = a; value = n; } else if (a > second && n !== value) second = a; }
  return best >= 0.84 && best - second > 0.05 ? value : null;
}

const split = (text) => text.toLowerCase().replace(/\[unk\]/g, ' · ').replace(/(\d+)\s*[x×](?!\w)/g, '$1 mal').replace(/(\d+)\s?([a-z])(?=[\s.,!?]|$)/g, '$1').replace(/[-–/]/g, ' ').replace(/[^\p{L}\p{N}·\s]/gu, ' ').split(/\s+/).filter(Boolean);

/** Where one of the phrases stands: { from, to } or null. Words may be torn apart or grown together. */
function find(words, phrases, free = () => true) {
  let best = null;
  for (const p of phrases) {
    const n = p.split(' ').length, target = p.replace(/ /g, '');
    for (let k = Math.max(1, n - 1); k <= n + 1; k++) for (let i = 0; i + k <= words.length; i++) {
      if (k !== n && target.length < 6 || !Array.from({ length: k }, (_, j) => i + j).every(free)) continue;
      const a = alike(words.slice(i, i + k).join(''), target); if (a >= bar(target) && a > (best?.score ?? 0)) best = { from: i, to: i + k, score: a };
    }
  }
  return best;
}

/**
 * text: what the recogniser has written. request: the case (REQUESTS in story/day1-content.js), id: its name.
 * asked: only these fields were asked for, so a bare "eine" is an answer. streets: names of the town, so that another street comes out by its name.
 * -> { who, what, where, count, urgency }, each null (not said) or { id } (an answer of the form) or { label } (something else)
 */
export function understand(text, request, id, { asked = null, streets = [] } = {}) {
  const words = split(text), used = new Set(), use = (from, to) => { for (let i = from; i < to; i++) used.add(i); }, out = { who: null, what: null, where: null, count: null, urgency: null };
  const nums = words.map(numberOf);
  // ein und vierzig -> einundvierzig
  for (let i = 0; i + 2 < words.length; i++) if (words[i + 1] === 'und' && nums[i + 2] >= 20 && nums[i + 2] % 10 === 0) { const one = ARTICLES[words[i]] ?? nums[i]; if (one > 0 && one < 10) { nums[i] = nums[i + 2] + one; nums[i + 1] = nums[i + 2] = undefined; words[i + 1] = words[i + 2] = '·'; } }

  // The callsign and the channel are numbers nobody has to count.
  for (let i = 0; i < words.length; i++) {
    const near = alike(words[i], 'funkbrücke') >= 0.75 ? 1 : alike(words[i] + (words[i + 1] ?? ''), 'funkbrücke') >= 0.75 ? 2 : words[i] === 'kanal' ? 1 : 0;
    if (near) use(i, i + near + (nums[i + near] != null ? 1 : 0));
    if (nums[i] === 78 || /^jahre?$/.test(words[i + 1] ?? '') && nums[i] != null) use(i, i + 1); // his age
  }

  // Where: a street with its number, else a place.
  const { options } = request, places = options.where.map((o) => ({ id: o.id, label: o.label, street: /^(.*?(?:gasse|straße|weg|platz)) (\d+)$/i.exec(o.label) })), known = [...new Set([...places.filter((p) => p.street).map((p) => p.street[1]), ...streets])];
  for (let i = 0; i < words.length && !out.where; i++) {
    const m = STREET.exec(words[i]); if (!m) continue;
    let from = i, stem = m[1]; if (stem.length < 3) { from = i - 1; stem = words[i - 1] ?? ''; }
    if (from < 0 || EMPTY.has(stem) || stem.length < 3 || m[2] === 'weg' && from < i || used.has(from)) continue;
    const street = known.map((name) => ({ name, a: alike(stem, STREET.exec(name.toLowerCase())?.[1] ?? '') })).sort((a, b) => b.a - a.a)[0], name = street?.a >= 0.75 ? street.name : stem[0].toUpperCase() + stem.slice(1) + m[2];
    let j = i + 1; while (j < words.length && j < i + 4 && nums[j] == null) j++;
    if (words.slice(i + 1, j).some((w) => UNITS.includes(w) || w in ARTICLES)) j = words.length; // "in der Nebelgasse eine Packung" is no house number
    let n = nums[j]; if (n == null) { use(from, i + 1); out.where = { id: null, street: name }; continue; }
    let to = j + 1; const next = nums[to], unit = UNITS.includes(words[to + 1]);
    if (n > 0 && n < 10 && next != null && !unit) { if (next < 10) { n = n * 10 + next; to++; } else if (next === 10 && n > 2) { n += 10; to++; } } // eins vier; vier zehn
    use(from, to); const hit = places.find((p) => p.street && p.street[1] === name && +p.street[2] === n); out.where = hit ? { id: hit.id } : { id: null, label: `${name} ${n}` };
  }
  if (!out.where) for (const p of places) if (!p.street) { const at = find(words, [p.label.toLowerCase(), p.label.toLowerCase().split(' ')[0]]); if (at) { use(at.from, at.to); out.where = { id: p.id }; } }
  if (out.where && !out.where.id && !out.where.label) out.where = null; // a street without its number is no address

  // Who: the family name, and which of them.
  const who = WHO[id];
  if (who) {
    const named = [], at = find(words, [`${who.first} ${who.name}`, `${who.name} ${who.first}`]); if (at) named.push(who.first);
    words.forEach((w, i) => { if (alike(w, who.name) < bar(who.name) || UNITS.includes(w)) return; const round = [words[i - 1], words[i - 2], words[i + 1]]; for (const [k, list] of Object.entries(who.ids)) if (list.some((x) => round.includes(x))) named.push(k); if (!named.length) named.push(null); });
    if (named.length) { const k = Object.keys(who.ids).find((e) => named.includes(e)); out.who = k ? { id: k } : { id: null, vague: true }; } // only the name: anybody of the family
  }

  // What
  for (const [k, list] of Object.entries(SAID[id]?.what ?? {})) { const at = find(words, list, (i) => !used.has(i)); if (at && at.score > (out.what?.score ?? 0)) out.what = { id: k, score: at.score }; }
  if (out.what) out.what = { id: out.what.id };

  // How urgent
  const calm = find(words, CALM), hot = words.findIndex((w) => URGENT.some((u) => alike(w, u) >= Math.max(0.8, bar(u))));
  if (calm) out.urgency = { id: 'normal' };
  else if (hot >= 0) out.urgency = { id: [words[hot - 1], words[hot - 2]].some((w) => NOT.includes(w)) ? 'normal' : 'dringend' };
  else if (/\b(heute noch|noch heute)\b/.test(words.join(' '))) out.urgency = { id: 'dringend' };

  // How many: a number in front of what is counted, else the only number that is left.
  const open = words.map((w, i) => (used.has(i) ? null : nums[i] ?? null));
  for (let i = 0; i < words.length && !out.count; i++) {
    const n = open[i] ?? (used.has(i) ? null : ARTICLES[words[i]]) ?? (/^einmal$/.test(words[i]) ? 1 : null); if (n == null) continue;
    if (words[i] === 'einmal' || /^(wieviele?|viele|anzahl)$/.test(words[i - 1] ?? '') || [1, 2].some((k) => UNITS.some((u) => words[i + k] === u || u.length > 5 && ((words[i + k] ?? '').startsWith(u) || alike(words[i + k] ?? '', u) >= 0.8)) && !(k === 2 && nums[i + 1] != null))) out.count = { id: n };
  }
  if (!out.count) { const left = open.filter((n) => n != null); if (left.length === 1) out.count = { id: left[0] }; }
  if (!out.count && asked?.includes('count') && words.length <= 3) { const a = words.map((w) => ARTICLES[w]).find(Boolean); if (a) out.count = { id: a }; }
  return out;
}

/** The words that can come, for a recogniser with a grammar. Compounds it does not know are given in their parts. */
export function grammar(streets = []) {
  const numbers = [...NUMBERS.keys()].filter((w) => !/^(fünnef|fuchz|fuffz|zwound)/.test(w)), part = (s) => s.toLowerCase().replace(/(gasse|straße|weg|platz|steig|steg)$/, ' $1');
  return [...new Set([...PHRASES, ...numbers, ...numbers.map((n) => `nebel gasse ${n}`), 'nebel gasse nummer', 'nebel gasse', ...streets.map(part)])];
}
