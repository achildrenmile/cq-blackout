// What a spoken message says, in the five answers of the form. Pure: text in, answers out. It never asks for a certain wording and never guesses:
// an answer that was not said stays empty, and a wrong one comes out as the wrong one.
import { ARTICLES, CALM, CHAT, FAMILY, NOT, NUMBERS, ONE_OF, PHRASES, PLACES, SAID, SEVERAL, SPELT, UNITS, URGENT, VERY } from './words.js';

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

const near = (target) => Math.min(1, bar(target) + 0.05); // for whole phrases: "stecken" is not "Decken"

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
      const part = words.slice(i, i + k), a = alike(part.join(''), target); if (a < (k === n ? near(target) : Math.max(0.88, near(target))) || k === n && n > 1 && part.some((w, j) => alike(w, p.split(' ')[j]) < 0.5)) continue; if (a > (best?.score ?? 0)) best = { from: i, to: i + k, score: a };
    }
  }
  return best;
}

/** Which of the options is named: the first in the list that is there word for word, else the one that sounds most like it. */
function pick(words, options = {}, free) {
  let best = null;
  for (const [id, list] of Object.entries(options)) { const at = find(words, list, free); if (at?.score > 0.95) return { id, ...at }; if (at && at.score > (best?.score ?? 0)) best = { id, ...at }; }
  return best;
}
const isUnit = (word = '', units = UNITS) => units.some((u) => word === u || u.length > 5 && (word.startsWith(u) || alike(word, u) >= 0.86));
const SPELLING = new Set(SPELT), letter = (w) => SPELLING.has(w) || /^(oe|[b-zäöü])$/.test(w);

/**
 * text: what the recogniser has written. request: the case (REQUESTS in src/story, with the labels of this evening), id: its name.
 * asked: only these fields were asked for, so a bare "eine" is an answer. streets: names of the town, so that another street comes out by its name.
 * -> { who, what, where, count, urgency }, each null (not said) or { id } (an answer of the form) or { label } (something else)
 */
export function understand(text, request, id, { asked = null, streets = [] } = {}) {
  const words = split(text), used = new Set(), use = (from, to) => { for (let i = from; i < to; i++) used.add(i); }, out = { who: null, what: null, where: null, count: null, urgency: null };
  const nums = words.map(numberOf), { options } = request, places = options.where.map((o) => ({ id: o.id, label: o.label, street: /(\S+(?:gasse|straße|weg|platz)) (\d+)$/i.exec(o.label) })), known = places.filter((p) => p.street).map((p) => p.street[1]);
  // ein und vierzig -> einundvierzig
  for (let i = 0; i + 2 < words.length; i++) if (words[i + 1] === 'und' && nums[i + 2] >= 20 && nums[i + 2] % 10 === 0) { const one = ARTICLES[words[i]] ?? nums[i]; if (one > 0 && one < 10) { nums[i] = nums[i + 2] + one; nums[i + 1] = nums[i + 2] = undefined; words[i + 1] = words[i + 2] = '·'; } }

  // Numbers nobody has to count: in a callsign (own or spelt), the channel, somebody's age, the time.
  const old = Object.fromEntries(options.who.map((o) => [/, (\d\d)\b/.exec(o.label)?.[1], o.id]).filter(([n]) => n)), aged = [];
  for (let i = 0; i < words.length; i++) {
    const near = alike(words[i], 'funkbrücke') >= 0.75 ? 1 : alike(words[i] + (words[i + 1] ?? ''), 'funkbrücke') >= 0.75 ? 2 : words[i] === 'kanal' ? 1 : 0;
    if (near) use(i, i + near + (nums[i + near] != null ? 1 : 0));
    if (letter(words[i])) { let to = i + 1; while (nums[to] != null && !isUnit(words[to + 1])) to++; let from = i; while (nums[from - 1] != null) from--; use(from, to); }
    if (nums[i] != null && (old[nums[i]] || /^(jahre?|uhr|euro|grad|prozent|stunden?|minuten?|meter|kilometer|liter)$/.test(words[i + 1] ?? '') || /^(um|halb|viertel)$/.test(words[i - 1] ?? ''))) { use(i, i + 1); if (old[nums[i]]) aged.push(old[nums[i]]); }
  }

  // Where: one of several of a kind, a street with its number, else a place by its name.
  for (const s of SEVERAL) if (places.some((p) => s.like.test(p.label))) for (const at of words.keys()) {
    const n = out.where || used.has(at) ? 0 : s.heads.includes(words[at]) ? 1 : s.loose && s.heads.some((h) => alike(words[at], h) >= 0.75) ? 1 : s.loose && s.heads.some((h) => alike(words[at] + (words[at + 1] ?? ''), h) >= 0.75) ? 2 : 0; if (!n) continue;
    const before = [at - 1, at - 2].find((i) => s.which[words[i]]), after = at + n, next = nums[after] != null || words[after] !== 'nummer' ? after : after + 1, number = s.number && nums[next] > 0 && (s.number === 'always' || !isUnit(words[next + 1])) ? nums[next] : null;
    const which = before != null ? s.which[words[before]] : number ?? s.which[words[after]], label = which && s.label(which); if (!label) continue;
    use(Math.min(at, before ?? at), before == null ? next + 1 : at + n); out.where = { id: places.find((p) => p.label === label)?.id ?? null, label };
  }
  for (let i = 0; i < words.length && known.length && !out.where; i++) {
    const m = STREET.exec(words[i]); if (!m) continue;
    let from = i, stem = m[1]; if (stem.length < 3) { from = i - 1; stem = words[i - 1] ?? ''; }
    const score = (name) => alike(stem, STREET.exec(name.toLowerCase())?.[1] ?? ''), ours = known.some((name) => score(name) >= 0.75);
    if (from < 0 || EMPTY.has(stem) || stem.length < 3 || m[2] === 'weg' && from < i && !ours || used.has(from)) continue;
    const street = [...new Set([...known, ...streets])].map((name) => ({ name, a: score(name) + (known.includes(name) ? 0.01 : 0) })).sort((a, b) => b.a - a.a)[0], name = street?.a >= 0.75 ? street.name : stem[0].toUpperCase() + stem.slice(1) + m[2];
    let j = i + 1; while (j < words.length && j < i + 4 && (nums[j] == null || used.has(j))) j++;
    if (words.slice(i + 1, j).some((w) => UNITS.includes(w) || w in ARTICLES) || used.has(j)) j = words.length; // "in der Nebelgasse eine Packung" is no house number
    let n = nums[j]; if (!n) { use(from, i + 1); continue; } // a street without its number is no address
    let to = j + 1; const next = nums[to], unit = isUnit(words[to + 1]);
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
    for (const p of [...places].sort((a, b) => (b.id === right) - (a.id === right))) { // a name that has already said who or what says where only if it is the place of the case: the chemist's boxes stand in the Leuchtturm
      const at = !out.where && !p.street && find(words, PLACES[p.label] ?? [], (i) => p.id === right || !taken.has(i)); if (at) out.where = { id: p.id };
    }
  }

  // How urgent
  const calm = find(words, CALM), hot = words.findIndex((w, i) => words[i - 1] !== 'wie' && URGENT.some((u) => alike(w, u) >= Math.max(0.8, bar(u))));
  if (calm) out.urgency = { id: 'normal' };
  else if (hot >= 0) out.urgency = { id: NOT.includes(words[hot - 1]) || NOT.includes(words[hot - 2]) && VERY.includes(words[hot - 1]) ? 'normal' : 'dringend' };
  else if (/\b(heute nacht|noch heute nacht)\b/.test(words.join(' '))) out.urgency = { id: 'normal' };
  else if (/\b(heute noch|noch heute)\b/.test(words.join(' '))) out.urgency = { id: 'dringend' };

  // How many: a number in front of what is counted, else the only number that is left. Next to something not understood it may belong to anything.
  const open = words.map((w, i) => (used.has(i) || !nums[i] ? null : nums[i])), one = ONE_OF[id] ?? UNITS;
  for (let i = 0; i < words.length && !out.count; i++) {
    const n = open[i] ?? (used.has(i) ? null : ARTICLES[words[i]]) ?? (words[i] === 'einmal' ? 1 : null); if (n == null) continue; const units = open[i] == null ? one : UNITS;
    if (words[i] === 'einmal' || /^(wieviele?|viele|anzahl)$/.test(words[i - 1] ?? '') || [1, 2].some((k) => isUnit(words[i + k], units) && !(k === 2 && nums[i + 1] != null))) out.count = { id: n };
  }
  if (!out.count) { const left = [...open.keys()].filter((i) => open[i] != null); if (left.length === 1 && ![left[0] - 1, left[0] + 1].some((i) => words[i] === '·')) out.count = { id: open[left[0]] }; }
  if (!out.count && asked?.includes('count') && words.length <= 3) { const a = words.map((w) => ARTICLES[w]).find(Boolean); if (a) out.count = { id: a }; }
  return out;
}

/** The words that can come in the message of a case, for Vosk. What its dictionary lacks is given in parts or by a word that sounds the same (Kogel: kochel), sound() brings both together. */
export function grammar(id, request, streets = [], chat = true) {
  const numbers = [...NUMBERS.keys()].filter((w) => !/^(fünnef|fuchz|fuffz|zwound)/.test(w)), part = (s) => s.toLowerCase().replace(/(gasse|straße|weg|platz|steig|steg)$/, ' $1');
  const own = [...new Set(request.options.where.map((o) => /(\S+(?:gasse|straße|weg)) \d+$/i.exec(o.label)?.[1]).filter(Boolean))].map(part), said = Object.values(SAID[id]).flatMap((f) => Object.values(f).flat()), spelt = SPELT.filter((w) => !/^(alfa|foxtrot|oskar|viktor|whisky)$/.test(w));
  return [...new Set([...PHRASES.all, ...(PHRASES[id] ?? []), ...said, ...numbers, ...own.flatMap((s) => [s, `${s} nummer`, ...numbers.map((n) => `${s} ${n}`)]), ...(/Stiege/.test(request.options.where.map((o) => o.label)) ? numbers.slice(1, 13).map((n) => `stiege ${n}`) : []), ...(own.length ? streets.map(part) : []), ...spelt, ...(chat ? CHAT : []), '[unk]'])];
}
