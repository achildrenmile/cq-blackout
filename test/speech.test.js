import assert from 'node:assert/strict';
import test from 'node:test';
import { REQUESTS } from '../src/story/day1-content.js';
import { NAMES } from '../src/world/street-names.js';
import { alike, grammar, numberOf, understand } from '../src/speech/understand.js';

const hear = (text, asked) => { const u = understand(text, REQUESTS.insulin, 'insulin', { streets: NAMES, asked }); return Object.fromEntries(Object.entries(u).map(([k, v]) => [k, v && (v.id ?? v.label ?? (v.vague ? 'vague' : null))])); };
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
  assert.equal(hear('Nebelgasse vier').where, 'nebelgasse4');
  assert.equal(hear('in der Finkengasse 14').where, 'Finkengasse 14');
  assert.equal(hear('in der Nadelgasse 14').where, 'Nadelgasse 14');
  assert.equal(hear('Frau Moser braucht Insulin').who, 'moser');
  assert.equal(hear('Karl Huber braucht Insulin').who, null);
  assert.equal(hear('Es ist nicht dringend').urgency, 'normal');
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
  assert.ok(grammar(NAMES).includes('nebel gasse einundvierzig') && grammar(NAMES).includes('finken gasse') && grammar(NAMES).includes('[unk]'));
});
