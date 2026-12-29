// Speaking oneself on the morning of day two: the message about the water with its five fields, the two questions to Herr Petek, and the calls in any words. In German and English, right, partial, wrong and in dialect, and played through.
import assert from 'node:assert/strict';
import test from 'node:test';
import '../lang/node.ts';
import { createBus } from '../src/core/bus.ts';
import type { FieldId, SayWindow } from '../src/core/events.ts';
import { SAYINGS } from '../src/speech/sayings/index.ts';
import { understanding } from '../src/speech/understand.ts';
import * as EN from '../src/speech/words-en.ts';
import * as DE from '../src/speech/words.ts';
import { REQUESTS } from '../src/story/day2-content.ts';
import { createSayWindow } from '../src/story/say-window.ts';
import { engine, soon } from './fake-voice.ts';
import { createGame, type Game } from './play-day2.ts';

const en = await import('../src/story/day2-content.ts?lang=en' as string) as typeof import('../src/story/day2-content.ts');
const U = { de: understanding(DE), en: understanding(EN) }, WATER = { de: REQUESTS.water, en: en.REQUESTS.water }, LANGS = ['de', 'en'] as const, RIGHT = REQUESTS.water.answer;
type Told = Record<FieldId, string | number | null>;
const hear = (lang: 'de' | 'en', text: string, asked?: FieldId[]) => { const u = U[lang].understand(text, WATER[lang], 'water', { asked }); return Object.fromEntries(Object.entries(u).map(([f, v]) => [f, v && (v.id ?? v.label ?? 'vague')])) as Told; };
const FIELDS = Object.keys(RIGHT) as FieldId[], open = (h: Told) => FIELDS.filter((f) => h[f] === null).sort().join(), other = (h: Told) => FIELDS.filter((f) => h[f] !== null && String(h[f]) !== String(RIGHT[f]));

const TEXTS = {
  de: {
    right: [
      'sonnwendhof dritter stock zwölf bewohner brauchen dringend trinkwasser',
      'zwölf leute im dritten stock vom sonnwendhof brauchen trinkwasser und zwar dringend',
      'leitstelle hier funk brücke sieben die bewohner im dritten stock im sonnwendhof brauchen trinkwasser zwölf personen dringend kommen',
      'trinkwasser für zwölf leute im sonnwendhof im dritten stock bitte so schnell wie möglich',
      'also äh im sonnwendhof ganz oben im dritten stock da sitzen zwölf leute ohne trinkwasser das ist dringend',
      'dringend trinkwasser sonnwendhof dritter stock zwölf personen',
      'im sonnwendhof geht die pumpe nicht zwölf bewohner im dritten stock brauchen sofort trinkwasser',
      'wer bewohner im dritten stock was trinkwasser wo sonnwendhof dritter stock wie viele zwölf wie dringend sehr dringend',
      'es ist dringend wir brauchen trinkwasser zwölf leute die meisten über siebzig sonnwendhof dritter stock',
      'im sonnwendhof im dritten stock is ka wasser zwölf leit brauchen dringend was zum trinken',
      'zwölf alte leute im dritten stock vom sonnwendhof haben kein wasser mehr bitte schnell',
      'bitte bringen sie rasch trinkwasser in den sonnwendhof dritter stock es sind zwölf bewohner',
      'sonnwendhof dritter stock zwölf leute trinkwasser bald bitte',
    ],
    partial: [['zwölf leute im sonnwendhof brauchen dringend trinkwasser', 'where'], ['im sonnwendhof im dritten stock brauchen sie dringend trinkwasser', 'count'], ['zwölf bewohner im sonnwendhof dritter stock dringend', 'what'], ['zwölf bewohner im sonnwendhof dritter stock brauchen trinkwasser', 'urgency'], ['dritter stock zwölf leute trinkwasser dringend', 'where'], ['trinkwasser bitte', 'who,where,count,urgency']],
    ask: {
      'ask:stairs': ['können sie nicht herunterkommen', 'können die leute nicht runter kommen', 'kommen sie nicht selber herunter', 'warum gehen sie nicht über die stiege', 'schaffen sie die stiege nicht', 'können s ned runter kommen'],
      'ask:left': ['was haben sie noch', 'wie viel wasser haben sie noch', 'haben sie noch etwas zu trinken', 'was ist noch da', 'wie viele flaschen sind noch da', 'habts ihr noch was zum trinken'],
      'write': ['ich schreib es auf herr petek', 'ich schreibe das auf', 'verstanden ich notiere', 'moment ich schreib mit', 'alles klar ich schreib es auf', 'i schreibs auf'],
      none: ['herr petek', 'können sie', 'noch einmal bitte', 'die stiege', 'wasser', 'wie viele leute sind oben', 'ist der lift schon repariert', 'haben sie das aufgeschrieben', 'kommen sie herunter herr petek', 'ich schreib ihnen später'],
    },
  },
  en: {
    right: [
      'sonnwendhof third floor twelve residents urgently need drinking water',
      'twelve people on the third floor of the sonnwendhof need drinking water and it is urgent',
      'dispatch this is radio bridge seven residents on the third floor of the sonnwendhof need drinking water twelve people urgent over',
      'drinking water for twelve people at the sonnwendhof third floor as soon as possible please',
      'so um at the sonnwendhof right up on the third floor there are twelve people without drinking water and it is urgent',
      'urgent drinking water sonnwendhof third floor twelve people',
      'the pump at the sonnwendhof is not working twelve residents on the third floor need drinking water immediately',
      'who residents on the third floor what drinking water where sonnwendhof third floor how many twelve how urgent very urgent',
      "it's urgent we need drinking water for twelve people most of them over seventy sonnwendhof third floor",
      "there's no water on the third floor of the sonnwendhof twelve people need something to drink urgently",
      'twelve old people on the third floor of the sonnwendhof have run out of water please hurry',
      'please bring drinking water to the sonnwendhof quickly third floor there are twelve residents',
      'sonnwendhof third floor twelve people drinking water soon please',
    ],
    partial: [['twelve people at the sonnwendhof urgently need drinking water', 'where'], ['they urgently need drinking water on the third floor of the sonnwendhof', 'count'], ['twelve residents sonnwendhof third floor urgent', 'what'], ['twelve residents on the third floor of the sonnwendhof need drinking water', 'urgency'], ['third floor twelve people drinking water urgent', 'where'], ['drinking water please', 'who,where,count,urgency']],
    ask: {
      'ask:stairs': ["can't they come downstairs", 'can they not come down', "why don't they come down", "can't they take the stairs", 'could they walk down the stairs', 'are they not able to come down'],
      'ask:left': ['what have they got left', 'how much water do they have left', 'have they got anything to drink', 'what do they still have', 'how many bottles are left', 'is there any water left'],
      'write': ["i'll write it down herr petek", "i'm writing it down", 'got it i will write that down', 'let me write that down', 'okay writing this down', "i'll make a note"],
      none: ['mister petek', 'can they', 'say again please', 'the stairs', 'water', 'how many people are up there', 'is the lift working again', 'did you write it down', 'come down herr petek', "i'll write to you later"],
    },
  },
};
for (const lang of LANGS) {
  test(`the water (${lang}): everything in one sentence, in many ways`, () => { for (const t of TEXTS[lang].right) { const h = hear(lang, t); assert.equal(open(h), '', t); assert.deepEqual(other(h), [], t); } });
  test(`the water (${lang}): what was not said stays open`, () => { for (const [t, gap] of TEXTS[lang].partial) { const h = hear(lang, t); assert.equal(open(h), gap.split(',').sort().join(), t); assert.deepEqual(other(h), [], t); } });
  test(`Herr Petek (${lang}): the two questions, and nothing else is taken for "I write it down"`, () => { for (const [id, list] of Object.entries(TEXTS[lang].ask)) for (const t of list) assert.equal(U[lang].hearParts(t, SAYINGS['d2d-petek'], lang).choice, id === 'none' ? null : id, t); });
}
test('the water: a wrong one comes out as the wrong one, and neither the years nor the bottles are people', () => {
  const de = (t: string, asked?: FieldId[]) => hear('de', t, asked), us = (t: string, asked?: FieldId[]) => hear('en', t, asked);
  for (const h of [de('zwanzig bewohner im sonnwendhof dritter stock'), us('twenty residents on the third floor of the sonnwendhof')]) assert.equal(h.count, 20);
  for (const h of [de('zwölf leute im sonnwendhof im keller'), us('twelve people in the cellar of the sonnwendhof')]) assert.equal(h.where, 'keller');
  for (const h of [de('zwölf leute im leuchtturm brauchen trinkwasser'), us('twelve people at the leuchtturm need drinking water')]) assert.equal(h.where, 'leuchtturm');
  for (const h of [de('sie brauchen dringend löschwasser'), us('they urgently need water for a fire')]) assert.equal(h.what, 'loesch');
  for (const h of [de('sie haben noch vier flaschen'), de('leute über siebzig'), us('they have four bottles left'), us('people over seventy')]) assert.equal(h.count, null);
  for (const t of ['im vierten stock vom sonnwendhof', 'im ersten stock vom sonnwendhof', 'im sonnwendhof']) assert.equal(de(t).where, null, t);
  for (const t of ['first floor of the sonnwendhof', 'at the sonnwendhof']) assert.equal(us(t).where, null, t);
  assert.equal(de('dritter stock').where, null); assert.equal(de('dritter stock', ['where']).where, 'dritter', 'asked where'); assert.equal(us('third floor', ['where']).where, 'dritter');
  for (const t of ['bald', 'und zwar bald', 'so bald wie möglich']) assert.equal(de(t).urgency, 'dringend', t); for (const t of ['nicht so bald', 'im lauf des tages', 'hat zeit']) assert.equal(de(t).urgency, 'normal', t);
  assert.equal(us('and soon').urgency, 'dringend'); assert.equal(us('during the day').urgency, 'normal');
});
test('the words of the water belong to it alone, and every answer of its form has some, in both languages', () => {
  for (const [lang, W] of [['de', DE], ['en', EN]] as const) {
    assert.deepEqual(Object.keys(W.OWN), ['water'], 'day one hears what it always did'); for (const f of ['who', 'what'] as const) assert.deepEqual(Object.keys(W.SAID.water[f]!).sort(), WATER[lang].options[f].map((o) => o.id).sort());
    for (const label of Object.keys(W.OWN.water.inside!)) assert.ok(WATER[lang].options.where.some((o) => o.label === label), label);
    assert.equal(U[lang].grammar('water', WATER[lang]).at(-1), '[unk]');
  }
});

/** The morning up to a moment. Microphone and recogniser are fakes, the rest is the game. */
async function morning(until: (g: Game) => boolean) {
  const bus = createBus(), e = await engine(bus, { request: () => REQUESTS.water }); let w: SayWindow | null = null; bus.on('say:state', (x) => { w = x; }); createSayWindow(bus, (id) => e.speech.speaks(id), { shown: 5 });
  const g = createGame({ operator: 'free', speaks: (id) => e.speech.speaks(id) }, bus); g.story.start();
  for (let n = 0; n < 200 && !until(g); n++) {
    if (g.form) { const f = g.form; g.clear(); bus.emit('form:submit', { requestId: f.requestId, values: Object.fromEntries(Object.entries(RIGHT).map(([k, v]) => [k, String(v)])) as Record<FieldId, string> }); continue; }
    if (g.dialog) { const ids = g.dialog.choices!.map((c) => c.id); g.choose(ids.find((id) => ['write', 'try', 'water'].includes(id)) ?? ids[0]); continue; }
    if (g.story.state === 'desk') bus.emit('player:interact', { id: 'd2:jakob' }); else if (g.radio?.reply) await e.speak('irgendetwas'); g.tick(1);
  }
  assert.ok(until(g), g.story.state); return { g, e, get w() { return w; } };
}
/** Without the exam nobody hears him from here: he calls until Vera passes it on. */
async function called(m: Awaited<ReturnType<typeof morning>>) { for (let n = 0; n < 12 && m.g.radio.phase !== 'message'; n++) { if (m.g.dialog) m.g.choose(m.g.dialog.choices![0].id); else if (m.g.radio.free) await m.e.speak('hallo'); m.g.tick(6); } assert.equal(m.g.radio.phase, 'message'); return m; }
const ready = (g: Game) => g.story.state === 'report' && !g.dialog && !!g.radio.speak;
test('the first words to Jakob: any will do, and the key does the same', async () => {
  for (const way of ['voice', 'key']) { const { g, e } = await morning((x) => !!x.radio?.reply && !x.dialog); assert.equal(g.radio.free, true); if (way === 'voice') await e.speak('test test'); else g.bus.emit('radio:call', {}); g.tick(2.5); assert.match(g.dialog!.speaker, /^Jakob/, way); }
});
test('Herr Petek is asked aloud, and the question is gone afterwards', async () => {
  const m = await morning((g) => g.dialog?.say === 'd2d-petek'), { g, e } = m; await e.speak('was haben sie noch'); await soon(15); assert.deepEqual(g.dialog!.choices!.map((c) => c.id), ['ask:stairs', 'write']);
  await e.speak('was haben sie noch'); assert.equal(m.w!.picked, null, 'no longer offered'); assert.equal(m.w!.ready, true); await e.speak('ich schreib es auf'); await soon(15); assert.equal(g.form?.requestId, 'water');
});
test('the call and the message about the water in his own voice: at once, with one question, or with the key', async () => {
  const at = async () => { const m = await morning(ready); assert.equal(m.g.radio.free, true); await called(m); assert.equal(m.g.radio.crib!.length, 5); return m; }, status = (g: Game) => g.story.snapshot().req!.water.status;
  let { g, e } = await at(); await e.speak(TEXTS.de.right[0]); assert.equal(g.radio.phase, 'readback'); assert.ok(g.radio.readback!.every((r) => r.sent === r.heard)); g.bus.emit('radio:readback', { ok: true }); g.tick(3); assert.equal(status(g), 'done');
  ({ g, e } = await at()); await e.speak('sonnwendhof dritter stock dringend trinkwasser sie haben noch vier flaschen'); assert.equal(g.radio.phase, 'message'); assert.equal(g.radio.crib!.filter((c) => c.open).map((c) => c.id).join(), 'count'); assert.equal((g.radio.text.match(/\?/g) ?? []).length, 1);
  await e.speak('äh'); assert.equal(g.radio.phase, 'readback', 'one question, then the sheet counts');
  ({ g, e } = await at()); await e.speak('zwanzig bewohner im sonnwendhof dritter stock brauchen dringend trinkwasser'); assert.equal(g.radio.readback!.find((r) => r.id === 'count')!.heard, '20'); g.bus.emit('radio:readback', { ok: false }); g.tick(3); g.bus.emit('radio:readback', { ok: true }); g.tick(3); assert.equal(status(g), 'done');
  ({ g, e } = await at()); g.bus.emit('radio:send', { messageId: 'water' }); g.tick(2.5); assert.equal(g.radio.phase, 'readback', 'the key');
});
test('any words to Jakob on the way, on PMR, and the key is there when the microphone fails', async () => {
  const { g, e } = await called(await morning(ready)); await e.speak(TEXTS.de.right[0]); g.bus.emit('radio:readback', { ok: true }); g.tick(3); for (let n = 0; n < 60 && g.story.state !== 'way'; n++) { if (g.dialog) g.choose(g.dialog.choices![0].id); g.tick(1); }
  assert.equal(g.story.state, 'way'); g.bus.emit('radio:mode', { mode: 'cb' }); g.bus.emit('radio:mode', { mode: 'pmr' }); g.tick(0.2); assert.equal(g.radio.free, true); await e.speak('jakob bist du da'); g.tick(1); assert.match(g.radio.text, /Jakob antwortet/);
  g.bus.emit('speech:want', { what: 'off' }); await soon(); g.tick(0.2); assert.ok(!g.radio.speak); assert.ok(g.radio.callable);
});
