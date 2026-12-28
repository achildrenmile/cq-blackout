import assert from 'node:assert/strict';
import type { FieldId } from '../src/core/events.ts';
import test from 'node:test';
import { REQUESTS } from '../src/story/day1-content.ts';
import { NAMES } from '../src/world/street-names.ts';
import { tell, versions } from '../src/story/draw.ts';
import { understanding } from '../src/speech/understand.ts';
import * as WORDS from '../src/speech/words.ts';

const { FAMILY, PLACES, SAID, SEVERAL } = WORDS, { alike, grammar, numberOf, understand } = understanding(WORDS);

const hear = (text: string, asked?: FieldId[]) => { const u = understand(text, REQUESTS.insulin, 'insulin', { streets: NAMES, asked }); return Object.fromEntries(Object.entries(u).map(([k, v]) => [k, v && (v.id ?? v.label ?? (v.vague ? 'vague' : null))])); };
const all = { who: 'karl', what: 'insulin', where: 'nebelgasse', count: 1, urgency: 'dringend' }, none = { who: null, what: null, where: null, count: null, urgency: null };

test('one message in many wordings, spellings and numbers', () => {
  for (const text of [
    'Leitstelle von Funkbrücke 7. Karl Moser, 78, braucht eine Packung Insulin. Nebelgasse 14, im Erdgeschoß. Dringend, so schnell wie möglich.',
    'leitstelle von funk brücke sieben karl moser achtundsiebzig braucht eine packung insulin nebel gasse vierzehn dringend kommen',
    'Wer: Karl Moser. Was: Insulin. Wo: Nebelgasse vierzehn. Wie viele: eins. Wie dringend: dringend.',
    'Insulin für Karl Moser, eine Packung, sofort. Adresse Nebelgasse 1 4.',
    'Insulin für Karl Moser, 1 Packung, sofort. Adresse Nebelgasse eins vier',
    'Der Mooser Karl in der Nebengasse 14 hat kein Insulien mehr. Eine Schachtel bitte, und es eilt.',
    'der herr moser braucht gschwind a packerl in sulin nebelgasse nummer vier zehn',
    'Hier vom Präk 7. Wer Karl Moser, was Insulin, wo Nebelgasse 14, wie viele eins, wie dringend, dringend.', 'Der Moser Karl, Nebelgasse 14, hat kein Insulin mehr, eine Schachtelbitte, und es eilt.',
    'Für den Vater von der Frau Moser, 1x Insulin, dringend, Nebel-Gasse 14',
  ]) assert.deepEqual(hear(text), all, text);
});
test('what was not said stays empty', () => {
  assert.deepEqual(hear('Leitstelle von Funkbrücke 7. Nebelgasse 14, Karl Moser braucht Insulin, dringend.'), { ...all, count: null });
  assert.deepEqual(hear('Wir brauchen eine Packung Insulin in der Nebelgasse 14, dringend.'), { ...all, who: null });
  assert.deepEqual(hear('Karl Moser, Nebelgasse 14, eine Person, braucht dringend Hilfe.'), { ...all, what: null });
  assert.deepEqual(hear('Karl Moser braucht dringend eine Packung Insulin. Er wohnt in der Nebelgasse.'), { ...all, where: null });
  assert.deepEqual(hear('Karl Moser in der Nebelgasse 14 braucht eine Packung Insulin. Kommen.'), { ...all, urgency: null });
  for (const text of ['', '[unk]', 'Gestern war ich mit dem Hund im Wald spazieren.', 'Eins, zwei, drei, Test, Test. Hört mich jemand?', 'Untertitel der Amara.org-Community', 'Vielen Dank.']) assert.deepEqual(hear(text), none, text);
});
test('another answer comes out as another answer', () => {
  assert.equal(hear('Nebelgasse 41').where, 'Nebelgasse 41');
  assert.equal(hear('nebel gasse ein und vierzig').where, 'Nebelgasse 41');
  assert.equal(hear('Nebelgasse vier eins').where, 'Nebelgasse 41');
  assert.equal(hear('Nebelgasse vier').where, 'nebelgasse4'); assert.deepEqual([hear('Nebelgasse zwei Packungen').where, hear('Nebelgasse zwei Packungen').count], [null, 2]);
  assert.equal(hear('in der Finkengasse 14').where, 'Finkengasse 14');
  assert.equal(hear('in der Nadelgasse 14').where, 'Nadelgasse 14');
  assert.equal(hear('Frau Moser braucht Insulin').who, 'moser');
  assert.equal(hear('Karl Huber braucht Insulin').who, null);
  assert.equal(hear('Es ist nicht dringend').urgency, 'normal');
  assert.equal(hear('nicht so dringend').urgency, 'normal'); assert.equal(hear('er kommt nicht weiter schnell bitte').urgency, 'dringend');
  assert.equal(hear('Im Lauf der Nacht reicht').urgency, 'normal');
  assert.equal(hear('zwei Packungen Insulin').count, 2);
});
test('a short answer to a question', () => {
  assert.equal(hear('eine', ['count']).count, 1);
  assert.equal(hear('Eine Packung.', ['count']).count, 1);
  assert.equal(hear('In der Nebelgasse vierzehn.', ['where']).where, 'nebelgasse');
  assert.equal(hear('eine').count, null);
});
test('numbers and sounds', () => {
  assert.equal(numberOf('einundvierzig'), 41); assert.equal(numberOf('virzehn'), 14); assert.equal(numberOf('zwo'), 2); assert.equal(numberOf('nebel'), null);
  assert.equal(alike('Mooser', 'moser'), 1); assert.ok(alike('vierzehn', 'einundvierzig') < 0.6);
  const g = grammar('insulin', REQUESTS.insulin, NAMES); assert.ok(g.includes('nebel gasse einundvierzig') && g.includes('finken gasse') && g.includes('[unk]'));
});

const FIELDS = ['who', 'what', 'where', 'count', 'urgency'] as const, NUMBER: Record<number, string> = { 1: 'eins', 2: 'zwei', 3: 'drei', 4: 'vier', 5: 'fünf', 6: 'sechs', 8: 'acht', 9: 'neun', 12: 'zwölf', 14: 'vierzehn', 15: 'fünfzehn', 17: 'siebzehn', 18: 'achtzehn', 20: 'zwanzig' };
/** -> the five answers as plain values; a label for something that is not on the form */
const heard = (text: string, id: string, { version = 0, asked }: { version?: number; asked?: FieldId[] } = {}) => { const r = tell([id], { [id]: version }).REQUESTS[id], u = understand(text, r, id, { streets: NAMES, asked }); return Object.fromEntries(FIELDS.map((f) => [f, u[f] && (u[f].id ?? u[f].label ?? 'vague')])) as Record<FieldId, unknown>; };
test('every choice of every form in both versions of a case, read out as it stands there', () => {
  for (const id of Object.keys(REQUESTS)) for (const version of versions(id)) {
    const r = tell([id], { [id]: version }).REQUESTS[id], say = { who: 'Wer', what: 'Was', where: 'Wo', count: 'Wie viele', urgency: 'Wie dringend' };
    for (const f of ['who', 'what', 'where', 'urgency'] as const) for (const o of r.options[f]) assert.equal(heard(`${say[f]}: ${o.label}`, id, { version })[f], o.id, `${id}, ${f}: ${o.label}`);
    const sheet = (n: number | string) => FIELDS.map((f) => `${say[f]}: ${f === 'count' ? n : r.options[f].find((o) => o.id === r.answer[f])!.label}.`).join(' ');
    for (const n of [r.answer.count, NUMBER[r.answer.count]]) assert.deepEqual(heard(sheet(n), id, { version }), r.answer, sheet(n));
  }
});
test('every choice has words to recognise it, and nothing else has', () => {
  for (const [id, r] of Object.entries(REQUESTS)) for (const f of ['who', 'what'] as const) { const ids = r.options[f].map((o) => o.id), mine = Object.keys({ ...SAID[id][f], ...(f === 'who' ? FAMILY[id]?.ids : {}) }); assert.deepEqual(ids.filter((i) => !mine.includes(i)), [], id); assert.deepEqual(mine.filter((i) => !ids.includes(i)), [], id); }
  for (const r of Object.values(REQUESTS)) for (const o of r.options.where) assert.ok(PLACES[o.label] || /(gasse|weg) \d+$/.test(o.label) || SEVERAL.some((s) => s.like.test(o.label)), o.label);
});
const five = (id: string, ...v: unknown[]): [string, object] => [id, Object.fromEntries(FIELDS.map((f, i) => [f, v[i]]))];
const TOLD: [text: string, [id: string, want: object]][] = [
  ['Wir brauchen zwanzig Decken für die Leute, die im Leuchtturm Mitte schlafen. Im Lauf der Nacht reicht.', five('blankets', 'gaeste', 'decken', 'leuchtturm', 20, 'normal')],
  ['Zwanzig Decken für die Leute, die bei uns schlafen. Hat Zeit bis später.', five('blankets', 'gaeste', 'decken', null, 20, 'normal')],
  ['Wir brauchen zwanzig Betten für das Funkteam im Leuchtturm Mitte, dringend.', five('blankets', 'team', 'betten', 'leuchtturm', 20, 'dringend')],
  ['im sonn wend hof stiege zwei stecken drei bewohner im lift fest dringend so schnell wie möglich', five('lift', 'bewohner', 'befreien', 'stiege2', 3, 'dringend')],
  ['Im Sonnwendhof stecken drei Bewohner im Lift, bitte dringend befreien.', five('lift', 'bewohner', 'befreien', null, 3, 'dringend')],
  ['Sonnwendhof, Stiege 5, Bewohner im Lift eingeschlossen, dringend.', five('lift', 'bewohner', 'befreien', 'Sonnwendhof, Stiege 5', null, 'dringend')],
  ['Sonnwendhof Stiege zwei drei Leute stecken im Lift', five('lift', 'bewohner', 'befreien', 'stiege2', 3, null)],
  ['Der Herr Petek im Sonnwendhof, Stiege eins, braucht Strom fürs Haus. Nicht eilig.', five('lift', 'petek', 'strom', 'stiege1', null, 'normal')],
  ['traudl wallner vierundsiebzig braucht zwei flaschen sauerstoff ahorn weg sechs dringend', five('oxygen', 'traudl', 'sauerstoff', 'ahornweg', 2, 'dringend')],
  ['Eine Frau im Ahornweg 6 braucht dringend Sauerstoff: die Traudl Wallner.', five('oxygen', 'traudl', 'sauerstoff', 'ahornweg', null, 'dringend')],
  ['Der Herr Wallner braucht Sauerstoff, zwei Flaschen, Ahornweg neun, es eilt.', five('oxygen', 'wallner', 'sauerstoff', 'ahornweg9', 2, 'dringend')],
  ['Der Herr Wallner braucht für seine Frau Sauerstoff, zwei Flaschen, Ahornweg sechs, es eilt.', five('oxygen', 'traudl', 'sauerstoff', 'ahornweg', 2, 'dringend')],
  ['hermine kern einundachtzig blaue jacke wird vermisst zuletzt daheim im birken weg neun eine person dringend', five('missing', 'hermine', 'suche', 'birkenweg', 1, 'dringend')],
  ['Die Tochter braucht einen Arzt in den Leuchtturm Mitte, normal.', five('missing', 'tochter', 'arzt', 'leuchtturm', null, 'normal')],
  ['Hermine Kern wird vermisst, eine Person, zuletzt Birkenweg sechs, dringend.', five('missing', 'hermine', 'suche', 'birkenweg6', 1, 'dringend')],
  ['Das Pflegeheim Lindenhof braucht acht Kanister Diesel für die Bewohner. Das Aggregat läuft nicht mehr lang. Dringend.', five('carehome', 'bewohner', 'diesel', 'lindenhof', 8, 'dringend')],
  ['Die Bewohner brauchen acht Kanister Diesel, Lindengasse acht, dringend.', five('carehome', 'bewohner', 'diesel', 'lindengasse', 8, 'dringend')],
  ['die apotheke am stadtplatz hat sechs kühl boxen im leuchtturm mitte bitte abholen und kühl ins krankenhaus bringen im lauf der nacht', five('medicine', 'apotheke', 'transport', 'leuchtturm', 6, 'normal')],
  ['Sechs Kühlboxen von der Apotheke ins Krankenhaus bringen, im Lauf der Nacht.', five('medicine', 'apotheke', 'transport', null, 6, 'normal')],
  ['auf der kochel straße nach der zweiten kehre steht ein bus mit vierzehn leuten bitte die bäume wegräumen und die leute holen dringend', five('bus', 'fahrgaeste', 'raeumen', 'kehre2', 14, 'dringend')],
  ['Kogelstraße vierzehn Leute im Bus, zwei Kinder dabei, Bäume wegräumen', five('bus', 'fahrgaeste', 'raeumen', null, 14, null)],
  ['Frau Sommer, die Fahrerin, braucht Treibstoff am Föhrenkogel. Nicht eilig.', five('bus', 'sommer', 'treibstoff', 'kogel', null, 'normal')],
  ['der bauer lechner am oberen kochel hof braucht ein aggregat zum anhängen an den traktor im lauf der nacht reicht', five('farm', 'lackner', 'aggregat', 'oben', 1, 'normal')],
  ['Bauer Lackner vom Kogelhof, einen Traktor hat er, ein Aggregat fehlt ihm. Normal.', five('farm', 'lackner', 'aggregat', null, 1, 'normal')],
  ['Bauer Lackner, Unterer Kogelhof, zwei Aggregate, dringend.', five('farm', 'lackner', 'aggregat', 'unten', 2, 'dringend')],
  ['Leitstelle, hier Funkbrücke 7. Lena Berger, neunundzwanzig, kriegt ihr Kind und muss ins Krankenhaus. Zwei Leute, Lindengasse fünfzehn, dringend.', five('birth', 'lena', 'krankenhaus', 'lindengasse', 2, 'dringend')],
  ['der herr berger braucht einen rettungswagen für seine tochter linden gasse fünfzehn sie muss ins spital so schnell wie möglich', five('birth', 'lena', 'krankenhaus', 'lindengasse', null, 'dringend')],
  ['Frau Berger und ihr Mann, zwei Personen, Lindengasse fünf, Fahrt ins Krankenhaus, es eilt.', five('birth', 'lena', 'krankenhaus', 'lindengasse5', 2, 'dringend')],
  ['Herr Berger, Lindengasse eins fünf, Fahrt nach Hause.', five('birth', 'berger', 'heim', 'lindengasse', null, null)],
  ['Eine Familie aus Polen, fünf Leute, im Leuchtturm Mitte. Wir brauchen jemanden, der Polnisch spricht. Im Lauf der Nacht reicht.', five('interpreter', 'familie', 'sprache', 'leuchtturm', 5, 'normal')],
  ['wir brauchen einen dolmetscher für eine familie im leuchtturm mitte fünf personen nicht dringend', five('interpreter', 'familie', 'sprache', 'leuchtturm', 5, 'normal')],
  ['Die Familie aus Polen braucht ein Zimmer für die Nacht.', five('interpreter', 'familie', 'zimmer', null, null, null)],
  ['im sonn wend hof steht das wasser im keller zwölf bewohner bitte auspumpen dringend', five('cellar', 'bewohner', 'pumpen', 'sonnwendhof', 12, 'dringend')],
  ['Frau Fink vom Sonnwendhof hat Wasser im Keller, es steigt weiter, so schnell wie möglich. Zwölf Leute sind im Haus.', five('cellar', 'bewohner', 'pumpen', 'sonnwendhof', 12, 'dringend')],
  ['Zwanzig Leute, Pflegeheim Lindenhof, Wasser aus dem Keller pumpen, dringend.', five('cellar', 'bewohner', 'pumpen', 'lindenhof', 20, 'dringend')],
];
test('the other eleven cases in the words of a player', () => { for (const [text, [id, want]] of TOLD) assert.deepEqual(heard(text, id), want, `${id}: ${text}`); });
test('in the second version of a case the numbers and the farms are the other way round', () => {
  assert.equal(heard('Unterer Kogelhof', 'farm', { version: 1 }).where, 'oben'); assert.equal(heard('Oberer Kogelhof', 'farm', { version: 1 }).where, 'unten');
  assert.equal(heard('Stiege drei', 'lift', { version: 1 }).where, 'stiege2'); assert.equal(heard('Nebelgasse 41', 'insulin', { version: 1 }).where, 'nebelgasse'); assert.equal(heard('siebzehn Leute', 'bus', { version: 1 }).count, 17);
});
test('a number in a callsign is no answer, spelt in any way', () => {
  for (const call of ['Leitstelle, hier ist Oscar Echo null Alfa Bravo Charlie.', 'hier oscar echo null null zulu zulu', 'o e null a b c', 'Otto Emil null Anton Berta', 'leitstelle hier ist was oscar echo acht finken nummer', 'Rufzeichen Oscar Echo drei November Oscar Delta portabel', 'leitstelle hier funk brücke hier ist was [unk] acht finken nummer'])
    for (const id of Object.keys(REQUESTS)) { const { count, where } = heard(call, id); assert.deepEqual([count, where], [null, null], `${id}: ${call}`); }
  assert.deepEqual(heard('Hier Oscar Echo null Alfa Bravo Charlie. Karl Moser, Nebelgasse 14, zwei Packungen Insulin, dringend.', 'insulin'), { ...REQUESTS.insulin.answer, count: 2 });
  assert.equal(heard('In der Nebelgasse, hier ist Oscar Echo null Alfa.', 'insulin').where, null);
  assert.equal(heard('Hier Oscar Echo null acht Kanister Diesel', 'carehome').count, 8);
});
test('chatter is no message', () => {
  for (const text of ['Kannst du mir bitte noch ein Stück Kuchen geben?', 'Äh, was muss ich jetzt da sagen?', 'Das Auto braucht neue Reifen, das kostet vierhundert Euro.', 'Heute um halb acht kommt die Oma.', 'eine', 'null'])
    for (const id of Object.keys(REQUESTS)) { const n = Object.values(heard(text, id)).filter((v) => v !== null).length; assert.ok(n <= 1, `${id}: ${text}`); }
});
