// "Speak yourself" in the English game: the same rules as in speech.test.ts with the words of words-en.ts.
import assert from 'node:assert/strict';
import type { FieldId } from '../src/core/events.ts';
import test from 'node:test';
import '../lang/node.ts';
import { understanding } from '../src/speech/understand.ts';
import * as DE from '../src/speech/words.ts';
import * as WORDS from '../src/speech/words-en.ts';

const { REQUESTS } = await import('../src/story/day1-content.ts?lang=en' as string) as typeof import('../src/story/day1-content.ts'), { tell, versions } = await import('../src/story/draw.ts?lang=en' as string) as typeof import('../src/story/draw.ts');
const { FAMILY, HEARD, PLACES, SAID, SEVERAL } = WORDS, { certain, grammar, numberOf, understand } = understanding(WORDS);
const FIELDS = ['who', 'what', 'where', 'count', 'urgency'] as const, NUMBER: Record<number, string> = { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 8: 'eight', 9: 'nine', 12: 'twelve', 14: 'fourteen', 15: 'fifteen', 17: 'seventeen', 18: 'eighteen', 20: 'twenty' };
/** -> the five answers as plain values; a label for something that is not on the form */
const heard = (text: string, id: string, { version = 0, asked }: { version?: number; asked?: FieldId[] } = {}) => { const r = tell([id], { [id]: version }).REQUESTS[id], u = understand(text, r, id, { asked }); return Object.fromEntries(FIELDS.map((f) => [f, u[f] && (u[f].id ?? u[f].label ?? 'vague')])) as Record<FieldId, unknown>; };
const five = (...v: unknown[]) => Object.fromEntries(FIELDS.map((f, i) => [f, v[i]]));

test('both languages have the same words to give', () => { assert.deepEqual(Object.keys(WORDS).filter((k) => k !== 'HEARD').sort(), Object.keys(DE).sort()); });
test('every choice of every form in both versions of a case, read out as it stands there', () => {
  const say = { who: 'Who', what: 'What', where: 'Where', count: 'How many', urgency: 'How urgent' };
  for (const id of Object.keys(REQUESTS)) for (const version of versions(id)) {
    const r = tell([id], { [id]: version }).REQUESTS[id];
    for (const f of ['who', 'what', 'where', 'urgency'] as const) for (const o of r.options[f]) assert.equal(heard(`${say[f]}: ${o.label}`, id, { version })[f], o.id, `${id}, ${f}: ${o.label}`);
    const sheet = (n: number | string) => FIELDS.map((f) => `${say[f]}: ${f === 'count' ? n : r.options[f].find((o) => o.id === r.answer[f])!.label}.`).join(' ');
    for (const n of [r.answer.count, NUMBER[r.answer.count]]) assert.deepEqual(heard(sheet(n), id, { version }), r.answer, sheet(n));
  }
});
test('every choice has words to recognise it, and nothing else has', () => {
  for (const [id, r] of Object.entries(REQUESTS)) for (const f of ['who', 'what'] as const) { const ids = r.options[f].map((o) => o.id).sort(), mine = Object.keys({ ...SAID[id][f], ...(f === 'who' ? FAMILY[id]?.ids : {}) }).sort(); assert.deepEqual(mine, ids, id); }
  for (const r of Object.values(REQUESTS)) for (const o of r.options.where) assert.ok(PLACES[o.label] || /(gasse|weg) \d+$/.test(o.label) || SEVERAL.some((s) => s.like.test(o.label)), o.label);
});
test('the names come back from the words that sound like them', () => {
  for (const [name, list] of Object.entries(HEARD)) for (const s of list) assert.ok(WORDS.names(s.split(' ')).includes(name), `${s}: ${name}`);
  for (const s of HEARD.nebelgasse) assert.equal(heard(`${s} fourteen`, 'insulin').where, 'nebelgasse', s);
  const g = grammar('insulin', REQUESTS.insulin); assert.ok(g.includes(`${HEARD.nebelgasse[0]} forty one`) && g.includes('[unk]')); assert.ok(!g.some((p) => /nebelgasse|leuchtturm/.test(p)), 'nothing the recogniser cannot know');
});
test('a word it is not sure of does not count, but a name may waver between its spellings', () => {
  assert.equal(certain([['noble', 0.4], ['gas', 1], ['fourteen', 0.4], ['please', 0.9]]), 'nebelgasse [unk] please');
});
const TOLD: [text: string, id: string, want: object][] = [
  ['Dispatch, this is Radio Bridge 7. Karl Moser, 78, needs one pack of insulin. Nebelgasse 14, on the ground floor. Urgent, as soon as possible.', 'insulin', five('karl', 'insulin', 'nebelgasse', 1, 'dringend')],
  ['One box of insulin for Mister Moser, number fourteen Nebelgasse, please hurry.', 'insulin', five('karl', 'insulin', 'nebelgasse', 1, 'dringend')],
  ["Karl Moser needs insulin, Nebelgasse one four. It's an emergency.", 'insulin', five('karl', 'insulin', 'nebelgasse', null, 'dringend')],
  ['Nebelgasse, two packs of insulin.', 'insulin', five(null, 'insulin', null, 2, null)],
  ['Karl Moser, Nebelgasse forty one, one pack of insulin, not urgent.', 'insulin', five('karl', 'insulin', 'Nebelgasse 41', 1, 'normal')],
  ['We need twenty blankets for the people sleeping at the Leuchtturm Mitte. Some time tonight is fine.', 'blankets', five('gaeste', 'decken', 'leuchtturm', 20, 'normal')],
  ["Twenty blankets for our guests, there's no hurry.", 'blankets', five('gaeste', 'decken', null, 20, 'normal')],
  ['three residents are stuck in the lift at the sonnwendhof staircase two urgent', 'lift', five('bewohner', 'befreien', 'stiege2', 3, 'dringend')],
  ['Three people are trapped in the elevator at the Sonnwendhof, second staircase, right away.', 'lift', five('bewohner', 'befreien', 'stiege2', 3, 'dringend')],
  ['Sonnwendhof, three residents stuck in the lift, urgent.', 'lift', five('bewohner', 'befreien', null, 3, 'dringend')],
  ['Traudl Wallner, seventy four, needs two bottles of oxygen, Ahornweg six, quickly please.', 'oxygen', five('traudl', 'sauerstoff', 'ahornweg', 2, 'dringend')],
  ['Mister Wallner needs oxygen for his wife, Ahornweg nine, two bottles.', 'oxygen', five('traudl', 'sauerstoff', 'ahornweg9', 2, null)],
  ['Hermine Kern, eighty one, blue jacket, is missing, last seen at home, Birkenweg nine, one person, urgent.', 'missing', five('hermine', 'suche', 'birkenweg', 1, 'dringend')],
  ['The daughter needs a doctor at Leuchtturm Mitte, normal.', 'missing', five('tochter', 'arzt', 'leuchtturm', null, 'normal')],
  ['The Lindenhof care home needs eight cans of diesel for the residents, the generator will not run much longer. Urgent.', 'carehome', five('bewohner', 'diesel', 'lindenhof', 8, 'dringend')],
  ['Eight cans of diesel, Lindengasse eight, for the residents.', 'carehome', five('bewohner', 'diesel', 'lindengasse', 8, null)],
  ['The pharmacy has six cool boxes at Leuchtturm Mitte, please take them to the hospital, kept cold, it can wait until tonight.', 'medicine', five('apotheke', 'transport', 'leuchtturm', 6, 'normal')],
  ['A bus with fourteen people is stuck on Kogelstraße after the second bend, please clear the trees, as soon as possible.', 'bus', five('fahrgaeste', 'raeumen', 'kehre2', 14, 'dringend')],
  ['Fourteen passengers are stuck on Kogelstraße, trees on the road.', 'bus', five('fahrgaeste', 'raeumen', null, 14, null)],
  ['Farmer Lackner at the Upper Kogelhof needs a generator for the tractor, no rush.', 'farm', five('lackner', 'aggregat', 'oben', 1, 'normal')],
  ['Farmer Lackner, Lower Kogelhof, two generators, urgent.', 'farm', five('lackner', 'aggregat', 'unten', 2, 'dringend')],
  ['Lena Berger, twenty nine, is having her baby and needs to go to the hospital. Two people, Lindengasse fifteen, urgent.', 'birth', five('lena', 'krankenhaus', 'lindengasse', 2, 'dringend')],
  ['mister berger needs an ambulance for his daughter linden gas fifteen take her to the hospital as soon as possible', 'birth', five('lena', 'krankenhaus', 'lindengasse', null, 'dringend')],
  ['Frau Berger and her husband, two people, Lindengasse five, a ride to the hospital, quickly.', 'birth', five('lena', 'krankenhaus', 'lindengasse5', 2, 'dringend')],
  ['A family from Poland, five people, at Leuchtturm Mitte. We need someone who speaks Polish. Some time tonight is fine.', 'interpreter', five('familie', 'sprache', 'leuchtturm', 5, 'normal')],
  ['we need an interpreter for a family at the leuchtturm mitte five people no rush', 'interpreter', five('familie', 'sprache', 'leuchtturm', 5, 'normal')],
  ['Water in the cellar at the Sonnwendhof, twelve residents, please pump it out, urgent.', 'cellar', five('bewohner', 'pumpen', 'sonnwendhof', 12, 'dringend')],
  ['the basement is flooded at the sun wend hof twelve people in the building as soon as possible', 'cellar', five('bewohner', 'pumpen', 'sonnwendhof', 12, 'dringend')],
];
test('all twelve cases in the words of a player', () => { for (const [text, id, want] of TOLD) assert.deepEqual(heard(text, id), want, `${id}: ${text}`); });
test('in the second version of a case the numbers and the farms are the other way round', () => {
  assert.equal(heard('Lower Kogelhof', 'farm', { version: 1 }).where, 'oben'); assert.equal(heard('staircase three', 'lift', { version: 1 }).where, 'stiege2'); assert.equal(heard('Nebelgasse 41', 'insulin', { version: 1 }).where, 'nebelgasse');
});
test('numbers, and a short answer to a question', () => {
  assert.equal(numberOf('fourteen'), 14); assert.equal(numberOf('for'), null); assert.equal(numberOf('to'), null);
  assert.equal(heard('one', 'insulin', { asked: ['count'] }).count, 1); assert.equal(heard('a pack', 'insulin', { asked: ['count'] }).count, 1); assert.equal(heard('Nebelgasse fourteen', 'insulin', { asked: ['where'] }).where, 'nebelgasse');
  assert.equal(heard('staircase to', 'lift').where, 'stiege2'); assert.equal(heard('to generators', 'farm').count, 2); assert.equal(heard('bring blankets to people at leuchtturm mitte', 'blankets').count, null);
  assert.equal(heard('forty people in the bus', 'bus').count, 40); assert.equal(heard('forty one people in the bus', 'bus').count, 41);
});
test('a number in a callsign is no answer', () => {
  for (const call of ['Dispatch, this is Oscar Echo zero Alfa Bravo Charlie.', 'this is oscar echo zero zero zulu zulu', 'o e zero a b c', 'oscar echo three november oscar delta portable'])
    for (const id of Object.keys(REQUESTS)) { const { count, where } = heard(call, id); assert.deepEqual([count, where], [null, null], `${id}: ${call}`); }
  assert.equal(heard('This is Oscar Echo zero, eight cans of diesel', 'carehome').count, 8); assert.equal(heard('Nebelgasse, this is Oscar Echo zero Alfa.', 'insulin').where, null);
});
test('chatter is no message', () => {
  for (const text of ['Could you give me another piece of cake, please?', 'Er, what am I supposed to say now?', 'The car needs new tyres, that will cost four hundred pounds.', 'Granny is coming at half past seven.', 'No, the other one.', 'a', 'zero', ''])
    for (const id of Object.keys(REQUESTS)) { const n = Object.values(heard(text, id)).filter((v) => v !== null).length; assert.ok(n <= 1, `${id}: ${text}`); }
});
