// Speaking oneself on days two and three: what counts as said (as text, right, partial, wrong, in dialect), the one question, and both ways to use it: a window with choices and the radio panel. How it works: src/story/saying.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import '../lang/node.ts';
import { createBus, type Bus } from '../src/core/bus.ts';
import type { Dialog, Events, RadioState, SayWindow } from '../src/core/events.ts';
import { PARTS, SAYINGS } from '../src/speech/sayings/index.ts';
import { understanding, type Ways } from '../src/speech/understand.ts';
import * as EN from '../src/speech/words-en.ts';
import * as DE from '../src/speech/words.ts';
import { DIALOGS as MIDDAY } from '../src/story/day2-midday-content.ts';
import { createAsides } from '../src/story/asides.ts';
import { SENTENCES } from '../src/story/day3-forenoon-content.ts';
import { ALL_SENTENCES, announcement } from '../src/story/day3-forenoon.ts';
import { setClimate } from '../src/core/climate.ts';
import { hear, type Saying } from '../src/story/saying.ts';
import { createSayWindow } from '../src/story/say-window.ts';
import { engine, soon } from './fake-voice.ts';
import { createMiddayGame } from './play-midday.ts';
import { createGame, play } from './play-day2.ts';
import { createGame3, play3, type Game3 } from './play-day3.ts';

const U = { de: understanding(DE), en: understanding(EN) };
const heard = (id: string, lang: keyof Ways, text: string) => U[lang].hearParts(text, SAYINGS[id], lang);

// ---- the words ----
test('every saying: the id tells the part of the day, both languages have ways for every option, and Vosk is given all of them', () => {
  for (const [begin, list] of Object.entries(PARTS)) for (const [id, v] of Object.entries(list)) {
    assert.ok(id.startsWith(begin), id); assert.ok(!Object.hasOwn(DE.SAID, id), `${id} is no message of the form`);
    for (const lang of ['de', 'en'] as const) {
      const list = U[lang].sayingGrammar(v, lang); assert.equal(list.at(-1), '[unk]');
      for (const [part, options] of Object.entries(v.parts)) for (const [option, ways] of Object.entries(options)) { assert.ok(ways[lang].length, `${id} ${part} ${option} ${lang}`); for (const w of ways[lang]) assert.equal(w, w.toLowerCase(), 'as Vosk writes'); }
      // each way counts for its own option, or for one before it in the list that says more
      for (const [part, options] of Object.entries(v.parts)) { const order = Object.keys(options), bare = order.map((o) => o.replace('!', '')) /* left! is left */; for (const option of order) for (const w of options[option][lang]) { const got = heard(id, lang, w.replaceAll(' + ', ' ').replaceAll('?', '[unk]'))[part]; if (option === '?') assert.equal(got, null, `${id} ${lang} "${w}" is no answer`); else assert.ok(got && bare.indexOf(got) <= order.indexOf(option), `${id} ${lang} "${w}": ${got}`); } }
    }
  }
});
const TELL: Record<'de' | 'en', [string, string | null][]> = {
  de: [
    ['Ab zehn gibt es vor dem Supermarkt ein Sackerl pro Haushalt. Hinein darf keiner, und früher kommen muss auch keiner.', 'a'],
    ['Ab zehn gibt es vor dem Supermarkt ein Sackerl pro Haushalt. In die Lindenstraße braucht ihr nicht gehen, der Laden ist zu, da ist niemand.', 'b'],
    ['Alles erfunden! Es gibt gar nichts, bleibt daheim!', 'c'],
    ['an alle von funk brücke sieben um zehn kriegt jeder ein sackerl beim supermarkt', 'a'], ['es is ned alles gratis ab zehn gibts a sackerl für jeden haushalt', 'a'], ['zehn uhr supermarkt', 'a'], ['nein es ist nicht alles gratis ab zehn vor der tür', 'a'],
    ['um zehn beim supermarkt und in der linden straße ist niemand', 'b'], ['geht nicht zum kleinen laden', null], ['der kleine laden hat zu', 'b'],
    ['des is alles blödsinn', 'c'], ['es gibt kein sackerl', 'c'], ['es ist nur ein gerücht', 'c'],
    ['ab zehn', null], ['supermarkt', null], ['wie geht es dir heute', null], ['[unk] [unk]', null], ['', null],
  ],
  en: [
    ["From ten o'clock there's one bag per household in front of the supermarket. Nobody can go inside, and nobody needs to come early.", 'a'],
    ["From ten o'clock there's one bag per household in front of the supermarket. No need to go to Linden Strasse, the shop is closed, there's nobody there.", 'b'],
    ["It's all made up! There's nothing at all, stay at home!", 'c'],
    ['everybody gets a bag at ten', 'a'], ['not everything is free but at ten one bag for each family', 'a'], ['the little shop in linden is empty', 'b'], ['there are no bags', 'c'], ["that's just a rumour", 'c'],
    ['at ten', null], ['how are you today', null], ['', null],
  ],
};
for (const lang of ['de', 'en'] as const) test(`day two, "tell" (${lang}): right, partial, wrong and in dialect`, () => { for (const [text, want] of TELL[lang]) assert.equal(heard('d2m-tell', lang, text).choice, want, text); });

test('opposites that sound alike are never taken for each other, in both languages, nor a denial for its opposite', () => {
  const says = (lang: 'de' | 'en', way: string, text: string) => U[lang].hearParts(text, { parts: { p: { yes: { de: [way], en: [way] } } }, words: { de: [], en: [] } }, lang).p === 'yes';
  const DE_NO = [['herd einschalten', 'herd abschalten'], ['herd einschalten', 'herd ausschalten'], ['herd abschalten', 'herd einschalten'], ['herd abschalten', 'herd anschalten'], ['herd ausschalten', 'herd ein schalten'], ['aufdrehen', 'abdrehen'], ['abdrehen', 'aufdrehen'], ['anstecken', 'abstecken'], ['anstecken', 'ausstecken'], ['herd aus', 'herd auf'], ['eingeschaltet', 'ausgeschaltet'], ['ist klar', 'unklar'], ['spital viertel nicht bereit', 'spital viertel ist bereit'], ['spital viertel ist bereit', 'spital viertel nicht bereit'], ['licht ist da', 'nicht ist da'], ['das licht', 'das nicht'], ['sechzehn leute', 'siebzehn leute']];
  const EN_NO = [['cooker on', 'cooker off'], ['cooker off', 'cooker on'], ['turn on the cooker', 'turn off the cooker'], ['hospital quarter is not ready', 'hospital quarter is ready'], ['hospital quarter is ready', 'hospital quarter is not ready'], ['plugged', 'unplugged'], ['turn left', 'turn right'], ['sixteen people', 'sixty people'], ['power up', 'power down']];
  for (const [way, text] of DE_NO) assert.equal(says('de', way, text), false, `${text} is not "${way}"`); for (const [way, text] of EN_NO) assert.equal(says('en', way, text), false, `${text} is not "${way}"`);
  for (const [way, text] of [...DE_NO, ...EN_NO]) { assert.ok(says('de', way, way), way); assert.ok(says('en', way, way), way); }
  for (const [way, text] of [['herd ausschalten', 'herd aus schalten'], ['herd ausschalten', 'herdausschalten'], ['heizstrahler aus', 'heizstrahla aus'], ['einschalten', 'einschaltn'], ['nicht bereit', 'net bereit']]) assert.ok(says('de', way, text), `${text} is still "${way}"`); assert.ok(says('en', 'air conditioners off', 'air conditioner off'));
  assert.equal(heard('d3m-announce', 'de', 'herd abschalten').cooker, 'off'); assert.equal(heard('d3m-announce', 'de', 'herd einschalten').cooker, 'on'); assert.equal(heard('d3m-announce', 'en', 'switch the cooker off').cooker, 'off'); assert.equal(heard('d3m-announce', 'en', 'switch the cooker on').cooker, 'on');
});
test('the recogniser is given the usual words and the names as it writes them, but only for the sayings', () => {
  for (const [lang, words] of [['de', ['strom', 'licht', 'bereit', 'x', 'ray']], ['en', ['um', 'x', 'ray', 'sea walden', 'strong burger']]] as const) { const list = U[lang].sayingGrammar(SAYINGS['d3m-announce'], lang); for (const w of words.slice(0, 5)) if (!w.includes(' ')) assert.ok(list.includes(w), w); }
  assert.ok(U.en.sayingGrammar({ parts: {}, words: { de: [], en: ['seewalden'] } }, 'en').includes('sea walden')); assert.equal(U.en.certain([['see', 1], ['walden', 0.5]], true), 'seewalden'); assert.equal(U.en.certain([['see', 1], ['walden', 1]]), 'see walden', 'day one as before');
  assert.ok(U.de.sayingGrammar({ parts: {}, words: { de: ['frau kofler', 'brandstätter'], en: [] } }, 'de').includes('frau kobler')); assert.equal(U.de.certain([['herr', 1], ['peter', 1], ['brand', 1], ['städter', 0.7]], true), 'herr petek brandstätter'); assert.equal(U.de.certain([['peter', 1]]), 'peter', 'day one as before');
  for (const t of ['keiner fehlt', 'es fehlt keiner']) assert.equal(heard('d2e-all-here', 'de', t).choice, 'ok', t); assert.equal(heard('d2e-all-here', 'de', 'einer fehlt').choice, null); assert.equal(heard('d2a-empty', 'de', 'nicht am funk toni').choice, 'careful'); assert.equal(heard('d2a-empty', 'de', 'ich hör dich am funk').choice, null);
});

/** Roughly the same sound, and told from the spelling alone, so that it does not only find what stands in SAME. */
const alikeInSound = (lang: 'de' | 'en', phrase: string) => phrase.split(' ').map((w) => { const x = w, same = (lang === 'de' ? DE : EN).SAME.find((g) => g.includes(w)); return same ? same[0] : x.replace(/(y|ie)$/, 'i').replace(/c(?![eihk])/g, 'k').replace(/([^aeiou])re$/, '$1er').replace(/our$/, 'or').replace(/ß/g, 'ss').replace(/(?<=..)([^aeiou])\1|([^aeiou])\2(?=.)/g, '$1$2'); }).join(' ');
const doubles = (lang: 'de' | 'en', list: string[]) => { const seen = new Map<string, string>(); return list.flatMap((p) => { const k = alikeInSound(lang, p), had = seen.get(k); seen.set(k, p); return had && had !== p ? [`${had} / ${p}`] : []; }); };
test('no list for the recogniser has two spellings of one sound: it would be only half sure of each', () => {
  assert.deepEqual(doubles('en', ['toni go ahead', 'tony go ahead', 'nico', 'niko', 'centre is ready', 'center is ready']).length, 3, 'the check finds such pairs');
  const NAMES = [['rudi', 'rudy'], ['toni', 'tony'], ['niko', 'nico'], ['jakob', 'jacob'], ['gerti', 'gertie', 'gerty'], ['centre', 'center'], ['tyres', 'tires'], ['patek', 'pet']];
  for (const [id, v] of Object.entries(SAYINGS)) for (const lang of ['de', 'en'] as const) {
    const list = U[lang].sayingGrammar(v, lang), words = new Set(list.flatMap((p) => p.split(' '))); assert.deepEqual(doubles(lang, list), [], `${id} ${lang}`); assert.ok(!list.some((p) => p.includes('?')), id);
    for (const g of NAMES) assert.ok(g.filter((w) => words.has(w)).length < 2, `${id} ${lang}: ${g}`);
  }
  for (const [id, text, want] of [['d2a-word', 'tony go ahead', 'word:toni'], ['d2a-word', 'toni go ahead', 'word:toni'], ['d2e-who', "frau resch is with rudy", 'rudi'], ['d3e-ready', 'the center is ready', 'ready'], ['d2e-ploner', 'herr pet tech do you know herr planner', 'petek'], ['d2e-ploner', 'herr patek do you know herr planner', 'petek']]) assert.equal(heard(id, 'en', text).choice, want, `${text}: other spellings are still understood`);
  assert.deepEqual(heard('d3m-lift', 'de', 'herr peter und herr blau na stecken im lift fest sonn wend hof stiege zwei'), { count: 'two', lift: 'stuck', where: 'right' }); for (const [id, v] of Object.entries(SAYINGS)) assert.ok(Object.values(U.de.hearParts('blau na', v, 'de')).every((o) => o === null || id === 'd2e-who'), id);
});
test('what was not understood is never skipped where the place, the person, the number or a "not" may have stood', () => {
  const ASKS: Record<'de' | 'en', [string, string][]> = {
    de: [['d3a-ready', 'die [unk] ist bereit'], ['d3a-ready', '[unk] ist bereit'], ['d3a-ready', '[unk] [unk] bereit'], ['d3a-ready', 'die west stadt ist [unk] bereit'], ['d3e-ready', 'die [unk] ist bereit'], ['d3e-ready', 'passt noch [unk]'], ['d3m-fine', 'sind sie [unk] bereit'], ['d3m-early', 'spital viertel sonn wend viertel und west stadt [unk] bereit'], ['d2m-tower', 'links [unk] rechts'], ['d2m-tower', '[unk] links'], ['d2m-towers', 'der gelbe mit [unk]'], ['d2m-lost', 'fahr weiter [unk]'], ['d2m-tell', 'ab [unk] gibt es ein sackerl pro haushalt'], ['d2a-word', '[unk] und brand städter bitte'], ['d2a-word', 'toni bitte [unk]'], ['d2a-empty', 'nicht am funk aber eins und [unk] sind leer'], ['d2e-who', 'frau resch aus nummer neun fährt mit [unk]'], ['d2m-tower', 'links nicht rechts [unk] gerade aus']],
    en: [['d3a-ready', 'the [unk] is ready'], ['d3a-ready', '[unk] is ready'], ['d3a-ready', 'the west side is [unk] ready'], ['d3e-ready', 'the [unk] is ready'], ['d3m-early', 'hospital quarter son wend quarter and west side [unk] ready'], ['d2m-tower', '[unk] left'], ['d2m-tower', 'left or [unk]'], ['d2m-towers', 'the yellow one with [unk]'], ['d2m-lost', 'keep going [unk]'], ['d2m-tell', 'from [unk] there is one bag per household'], ['d2a-word', '[unk] and brand stetter go ahead'], ['d2a-word', 'toni please [unk]'], ['d2a-empty', 'not on the radio but one and [unk] are empty'], ['d2a-empty', 'one and seven are not [unk]'], ['d2e-who', 'frau resch is with [unk]']],
  };
  for (const lang of ['de', 'en'] as const) for (const [id, text] of ASKS[lang]) assert.ok([null, 'unclear', 'no', 'wrong'].includes(heard(id, lang, text).choice), `${id}: ${text}`);
  const half = (lang: 'de' | 'en', text: string, word: string) => U[lang].certain(text.split(' ').map((w) => [w, w === word ? 0.5 : 1]), true); // a denial that was only half heard may have been one
  assert.equal(heard('d3a-ready', 'de', half('de', 'die west stadt ist noch nicht ganz bereit', 'nicht')).choice, null); assert.equal(heard('d3a-ready', 'en', half('en', "the west side isn't ready", "isn't")).choice, null); assert.equal(heard('d2m-tower', 'de', half('de', 'bitte nicht dort links', 'nicht')).choice, null);
  assert.equal(heard('d3m-announce', 'de', 'herd aus lampe [unk]').lamp, null); assert.equal(heard('d3m-announce', 'de', 'herd aus lampe [unk]').cooker, 'off'); assert.equal(heard('d3m-lift', 'de', 'der lift geht [unk]').lift, null);
  for (const [lang, id, text, want] of [['de', 'd3a-ready', '[unk] frau strom berger die west stadt ist bereit', 'ok'], ['de', 'd3a-ready', 'die west stadt ist bereit [unk]', 'ok'], ['en', 'd3a-ready', 'the west side is ready [unk]', 'ok'], ['en', 'd2a-winch', '[unk] brand stetter there is work for your winch by the school', 'boss']] as const) assert.equal(heard(id, lang, text).choice, want, `noise around it does no harm: ${text}`);
  assert.equal(heard('d3a-ready', 'en', 'the centre is ready').choice, 'wrong');
});
test('left and not right, but straight on, is neither: he is asked again', () => {
  for (const t of ['links nicht rechts sondern gerade aus', 'links und nicht rechts sondern gerade aus', 'nicht links nicht rechts sondern gerade aus']) for (const id of ['d2m-tower', 'd2m-gate']) assert.ok(!['left', 'land'].includes(heard(id, 'de', t).choice!), `${id}: ${t}`); assert.ok(heard('d2m-bridge', 'de', 'rechts nicht links sondern gerade aus').choice !== 'brook');
  for (const t of ['left not right but straight on', 'not left not right but straight on']) for (const id of ['d2m-tower', 'd2m-gate']) assert.ok(!['left', 'land'].includes(heard(id, 'en', t).choice!), `${id}: ${t}`); assert.ok(heard('d2m-bridge', 'en', 'turn right not left but straight on').choice !== 'brook');
  assert.equal(heard('d2m-tower', 'de', 'links nicht rechts').choice, 'left'); assert.equal(heard('d2m-tower', 'de', 'nicht gerade aus sondern links').choice === 'left' || heard('d2m-tower', 'de', 'nicht gerade aus sondern links').choice === 'no', true); assert.equal(heard('d2m-bridge', 'en', 'turn right not left').choice, 'brook');
});
test('a "Gerti" that came out as "thirty" is no number: only the right one counts, and an hour stays an hour', () => {
  assert.equal(heard('d2e-all-here', 'en', 'thirty all fourteen are here').choice, 'ok'); assert.equal(heard('d2e-report', 'en', 'thirty fourteen are here').choice, 'ok'); assert.notEqual(heard('d2e-report', 'en', 'thirty are here').choice, 'ok'); assert.notEqual(heard('d2e-eleven', 'en', 'thirty how many people').choice, 'ok');
  assert.deepEqual(heard('d3d-tell', 'en', "thirty there is light in sea walden we don't know when it's our turn"), { light: 'seen', when: 'unknown' }); assert.deepEqual(heard('d3m-lift', 'en', 'thirty two people are stuck in the lift at the son wend hof'), { count: 'two', lift: 'stuck', where: 'right' });
});

const TOLD: Record<'de' | 'en', [string, Record<string, string>][]> = {
  de: [
    ['an alle bitte den herd ausschalten und den boiler auch ausschalten', { cooker: 'off', heat: 'off' }],
    ['tuts den herd abdrehen und an lampe einschalten und wer bereit ist hängt was weißes ins fenster', { cooker: 'off', lamp: 'on', cloth: 'white' }],
    ['nicht mit dem lift fahren herd aus heizstrahler aus', { cooker: 'off', heat: 'off', lift: 'no' }], ['fahrts ned mit dem aufzug', { lift: 'no' }], ['nehmt die stiege statt lift', { lift: 'no' }],
    ['mit dem lift fahren', {}], ['der herd ist nicht aus', {}], ['den herd nicht einschalten', { cooker: 'off' }], ['den herd einschalten', { cooker: 'on' }],
    ['lasst das wasser laufen bis es klar ist', { water: 'run' }], ['ein weißes tuch', { cloth: 'white' }], ['weißes tuch ins fenster', { cloth: 'white' }], ['heizstrahler einschalten', { heat: 'on' }], ['der herd', {}], ['heute gibt es suppe', {}], ['[unk]', {}],
  ],
  en: [
    ['turn off the cooker and the heaters off please', { cooker: 'off', heat: 'off' }], ["don't use the lift and leave one lamp on", { lift: 'no', lamp: 'on' }], ['take the stairs', { lift: 'no' }], ['use the lift', {}],
    ['switch the stove on', { cooker: 'on' }], ['turn on the cooker', { cooker: 'on' }], ['turn off the cooker', { cooker: 'off' }], ['the cooker is not off', {}], ['let the water run', { water: 'run' }], ['hang a white towel in the window', { cloth: 'white' }], ['nice weather today', {}],
  ],
};
for (const lang of ['de', 'en'] as const) {
  test(`day three, the announcement (${lang}): right, partial, wrong and in dialect`, () => { for (const [text, want] of TOLD[lang]) assert.deepEqual(Object.fromEntries(Object.entries(heard('d3m-announce', lang, text)).filter(([, v]) => v)), want, text); });
  test(`day three, the announcement (${lang}): whoever reads it from the sheet is understood, with any two sentences and in both seasons`, async () => {
    const q = lang === 'en' ? '?lang=en' : '', story = await import(`../src/story/day3-forenoon.ts${q}`) as typeof import('../src/story/day3-forenoon.ts'), sky = await import(`../src/core/climate.ts${q}`) as typeof import('../src/core/climate.ts');
    for (const season of ['winter', 'summer'] as const) for (const a of ALL_SENTENCES) for (const b of ALL_SENTENCES) if (a < b) {
      sky.setClimate(season); const parts = story.toSay([a, b]), sheet = parts.map((p) => p.text).join(' '); assert.equal(parts.length, 4);
      for (const text of [story.announcement([a, b]), sheet]) { const got = heard('d3m-announce', lang, text); for (const p of parts) assert.ok(p.want ? got[p.id] === p.want : got[p.id], `${season} ${p.id}: ${text}`); }
    }
  });
}
test('the labels of the window say what counts as this choice, also in the English game', async () => {
  const en = await import(`../src/story/day2-midday-content.ts${'?lang=en'}`) as typeof import('../src/story/day2-midday-content.ts');
  for (const [lang, d] of [['de', MIDDAY], ['en', en.DIALOGS]] as const) for (const id of ['tell', 'wrong'] as const) { assert.equal(d[id].say, 'd2m-tell'); for (const c of d[id].choices!) assert.equal(heard('d2m-tell', lang, c.label.replace(/strasse|straße/i, ' strasse').replace(/ strasse/, lang === 'de' ? 'straße' : ' strasse')).choice, c.id, c.label); }
  assert.ok(Object.keys(SENTENCES).every((k) => SAYINGS['d3m-announce'].parts[k]));
});

// ---- the rules ----
test('one question for the first thing that is missing, never a second one, and what was understood stays', () => {
  const s: Saying = { id: 'x', lost: 'lost?', parts: [{ id: 'a', label: '', text: '', ask: 'a?', want: 'yes' }, { id: 'b', label: '', text: '', ask: 'b?' }] };
  assert.equal(hear(s, null, { a: 'yes', b: 'any' }).ask, null); assert.equal(hear(s, null, null).ask, 'lost?'); assert.equal(hear(s, null, { a: null, b: null }).ask, 'lost?'); assert.equal(hear(s, null, { a: 'no', b: null }).ask, 'a?', 'the wrong one is asked for by name');
  const first = hear(s, null, { a: null, b: 'any' }); assert.equal(first.ask, 'a?'); const second = hear(s, first.state, { a: 'yes', b: null }); assert.equal(second.ask, null); assert.deepEqual(second.state.got, { a: 'yes', b: 'any' });
  assert.equal(hear(s, first.state, null).ask, null, 'it goes on'); assert.equal(hear({ ...s, id: 'y' }, first.state, null).ask, 'lost?', 'another saying begins anew');
});

// ---- a window with choices ----
type Desk = { bus: Bus; out: (keyof Events)[]; w: SayWindow | null; chosen: string[]; keys: Events['speech:key'][]; able: boolean; open(say?: string, ids?: string[]): void; hold(): void; let(): void; say(option: string | null, id?: string): void };
function desk(): Desk {
  const bus = createBus(), g = { bus, w: null, chosen: [], keys: [], able: true } as unknown as Desk;
  bus.on('say:state', (w) => { g.w = w; }); bus.on('dialog:choice', ({ id }) => { g.chosen.push(id); bus.emit('dialog:close', {}); }); bus.on('speech:key', (k) => { g.keys.push(k); });
  createSayWindow(bus, () => g.able, { shown: 20, think: 30 });
  g.open = (say = 'd2m-tell', ids = ['a', 'b', 'c']) => bus.emit('dialog', { speaker: '', lines: [''], choices: ids.map((id) => ({ id, label: id })), say }); g.hold = () => bus.emit('speech:on', { on: true }); g.let = () => bus.emit('speech:on', { on: false });
  g.say = (option, id = 'd2m-tell') => { g.hold(); g.let(); bus.emit('speech:heard', { heard: null, said: { id, parts: { choice: option } } }); }; return g;
}
test('window: what was understood is shown first and then taken, once', async () => {
  const g = desk(); g.open(); assert.equal(g.w!.ready, true); g.hold(); assert.equal(g.w!.live, 'talks'); g.let(); assert.equal(g.w!.live, 'thinks'); g.bus.emit('speech:heard', { heard: null, said: { id: 'd2m-tell', parts: { choice: 'b' } } });
  assert.equal(g.w!.picked, 'b'); assert.equal(g.w!.ready, false); assert.deepEqual(g.chosen, []); await soon(40); assert.deepEqual(g.chosen, ['b']); assert.equal(g.w, null);
  g.open(); g.say('b'); g.bus.emit('dialog:choice', { id: 'a' }); await soon(40); assert.deepEqual(g.chosen, ['b', 'a'], 'another one was tapped in time');
});
test('window: asked to say it again once, then only the choices are left', () => {
  const g = desk(); g.open(); g.say(null); assert.equal(g.w!.ready, true); assert.match(g.w!.text, /noch einmal/); g.say(null); assert.equal(g.w!.ready, false); assert.match(g.w!.text, /Tipp/); assert.doesNotMatch(g.w!.text, /noch einmal/);
  g.hold(); assert.equal(g.w!.live, 'no', 'the key does nothing any more'); assert.deepEqual(g.chosen, []); g.open(); assert.equal(g.w!.ready, true, 'the next window begins anew');
});
test('window: a choice that is not offered here is not understood, and a short press or an answer for another window is no try', () => {
  const g = desk(); g.open('d2m-tell', ['a', 'b']); g.hold(); g.let(); g.bus.emit('speech:heard', { heard: null, short: true }); assert.match(g.w!.text, /gedrückt/); g.say('c'); assert.equal(g.w!.picked, null); assert.equal(g.w!.ready, true);
  g.open(); g.bus.emit('speech:heard', { heard: null, said: { id: 'd2m-tell', parts: { choice: 'a' } } }); assert.equal(g.w!.picked, null, 'nobody has spoken');
});
test('window: no microphone, no answer of the recogniser, a tap while he speaks, a pause: the choices are always there and nothing hangs', async () => {
  const g = desk(); g.able = false; g.open(); assert.equal(g.w, null, 'switched off: as it was'); g.able = true; g.bus.emit('speech:state', { state: 'ready', text: '' }); assert.equal(g.w!.ready, true, 'switched on in the middle of it');
  g.hold(); g.able = false; g.bus.emit('speech:state', { state: 'failed', text: '' }); g.bus.emit('speech:heard', { heard: null, short: true }); assert.equal(g.w!.ready, false); assert.equal(g.w!.live, 'no'); assert.match(g.w!.text, /Tipp/);
  g.able = true; g.open(); g.hold(); g.let(); await soon(50); assert.equal(g.w!.live, 'no', 'the recogniser is silent'); assert.equal(g.w!.ready, true);
  g.open(); g.hold(); g.bus.emit('dialog:choice', { id: 'a' }); assert.deepEqual(g.keys.at(-1), { on: false, short: true }, 'the microphone is closed'); assert.equal(g.w, null);
  g.open(); g.say('a'); const n = g.chosen.length; g.bus.emit('ui:pause', { on: true }); await soon(40); assert.equal(g.chosen.length, n); g.bus.emit('ui:pause', { on: false }); assert.equal(g.chosen.length, n + 1);
  g.open(); g.hold(); g.bus.emit('ui:pause', { on: true }); assert.equal(g.w!.live, 'no'); assert.deepEqual(g.keys.at(-1), { on: false, short: true });
});

// ---- the two examples, played with the real story ----
const plain = (t: string) => t.toLowerCase().replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
test('day two: he tells everybody himself, and a wrong rumour comes back', async () => {
  const bus = createBus(), out: string[] = [], emit = bus.emit.bind(bus); bus.emit = ((t: keyof Events, ...d: unknown[]) => { out.push(JSON.stringify([t, d[0]])); return (emit as (...a: unknown[]) => void)(t, ...d); }) as Bus['emit'];
  const e = await engine(bus); let w: SayWindow | null = null; bus.on('say:state', (x) => { w = x; }); createSayWindow(bus, (id) => e.speech.speaks(id), { shown: 5 });
  const g = createMiddayGame({}, bus); g.story.start();
  for (let n = 0; n < 400 && g.story.snapshot().modal?.id !== 'tell'; n++) { const s = g.story, d = g.dialog; if (d) { g.choose(d.choices[0].id); continue; } if (s.work) { g.go('tent'); bus.emit('player:interact', { id: 'd2m:unplug' }); g.tick(3); bus.emit('input:release'); continue; } if (g.target) Object.assign(g.pos, { x: g.target.x, z: g.target.z }); if (g.radio?.needed) g.talk(); g.tick(1); }
  assert.equal(g.dialog?.say, 'd2m-tell'); await e.speak('geheimwort ab zehn'); assert.match(w!.text, /noch einmal/); await e.speak('geheimwort des is alles blödsinn'); await soon(15); assert.equal(g.story.snapshot().denied, true);
  for (let n = 0; n < 30 && g.story.snapshot().modal?.id !== 'wrong'; n++) g.tick(1); assert.deepEqual(g.dialog!.choices.map((c) => c.id), ['a', 'b']); await e.speak('ab zehn ein sackerl pro haushalt'); await soon(15); assert.equal(g.story.snapshot().leak, false); assert.equal(g.dialog, null);
  assert.doesNotMatch(out.join('\n'), /geheimwort/, 'nothing of what he said is on the bus');
});
/** Day three up to the announcement. The recogniser is switched on when the day begins, or never. */
async function forenoon(on = true) {
  setClimate('winter'); const bus = createBus(), e = on ? await engine(bus) : null, g = createGame3({ bus, speaks: (id) => !!e?.speech.speaks(id) }), stop = new Error('here');
  try { play3(g, { from: 'forenoon', each: () => { if (g.story.state === 'forenoon-tell') throw stop; } }); } catch (x) { if (x !== stop) throw x; } g.tick(1); assert.equal(g.radio.mode, 'pmr'); return { g, e: e! };
}
const sheet = (g: Game3) => g.radio.crib!.map((c) => `${c.id}${c.got ? '+' : c.open ? '?' : ''}`).join(' ');
test('day three: the announcement in his own voice, said once, or with the one question', async () => {
  let { g, e } = await forenoon(); assert.equal(g.radio.speak, true); assert.equal(g.radio.say, 'd3m-announce'); assert.equal(sheet(g), 'cooker heat lamp cloth'); assert.equal(g.radio.crib![1].text, 'Heizstrahler und Boiler aus.');
  await e.speak(plain(announcement(['heat', 'lamp']))); assert.equal(g.radio.busy, true); g.tick(2); assert.equal(g.story.state, 'forenoon-cooker'); assert.equal(g.radio.say, undefined);
  ({ g, e } = await forenoon()); await e.speak('herd aus und eine lampe einschalten'); assert.match(g.radio.text, /Heizstrahler\?/); assert.equal((g.radio.text.match(/\?/g) ?? []).length, 1); assert.equal(sheet(g), 'cooker+ heat? lamp+ cloth?'); assert.equal(g.radio.speak, true);
  await e.speak('heute gibt es suppe'); g.tick(2); assert.equal(g.story.state, 'forenoon-cooker', 'after one question it goes on, whatever he said'); assert.equal(g.whole.now.story.result.memory.forenoon.heat, true, 'the sheet counts');
});
test('day three: the key does the same at every moment, and nothing hangs when the microphone or the recogniser fails', async () => {
  let { g, e } = await forenoon(); assert.equal(g.talk(), 'call', 'the button beside the sheet'); g.tick(3); assert.equal(g.story.state, 'forenoon-cooker');
  ({ g, e } = await forenoon()); await e.speak('suppe'); assert.match(g.radio.text, /nicht angekommen/); assert.equal(g.talk(), 'call', 'also after the question'); g.tick(3); assert.equal(g.story.state, 'forenoon-cooker');
  ({ g, e } = await forenoon()); g.bus.emit('speech:key', { on: true }); await soon(); assert.equal(g.radio.speaking, true); g.bus.emit('speech:want', { what: 'off' }); await soon(); assert.equal(g.radio.busy, false); assert.ok(!g.radio.speak && !g.radio.crib); assert.match(g.radio.text, /Sprechtaste/); assert.equal(g.talk(), 'call'); g.tick(3); assert.equal(g.story.state, 'forenoon-cooker');
  ({ g, e } = await forenoon()); g.bus.emit('speech:on', { on: true }); g.bus.emit('speech:on', { on: false }); g.tick(27); assert.equal(g.radio.busy, false, 'no answer'); assert.match(g.radio.text, /nicht angekommen/);
  ({ g } = await forenoon(false)); assert.ok(!g.radio.speak && !g.radio.crib && !g.radio.say, 'switched off: as it was'); assert.equal(g.talk(), 'call'); g.tick(3); assert.equal(g.story.state, 'forenoon-cooker');
});
test('day three: a save between the question and the answer keeps what was said', async () => {
  const { g, e } = await forenoon(); await e.speak('herd aus und eine lampe'); const save = g.save(); assert.ok(g.whole.restore(save)); g.tick(1); assert.equal(sheet(g), 'cooker+ heat? lamp+ cloth?'); await e.speak('boiler aus'); g.tick(2); assert.equal(g.story.state, 'forenoon-cooker');
});
test('the morning of day two and all of day three with the switch on and a recogniser that never understands: every one reaches its end, with the voice and with the key', () => {
  const knows = (id: string | null) => id === 'gerti' || Object.hasOwn(SAYINGS, id!);
  for (const season of ['winter', 'summer'] as const) for (const operator of ['free', 'ham'] as const) { const way = { season, operator, speaks: knows }, g = createGame(way), done = play(g, way); assert.equal(g.seen.ends, 1); assert.ok(done.includes('voice:any')); }
  for (const season of ['winter', 'summer'] as const) for (const voice of [true, false]) { const g = createGame3({ season, voice, speaks: knows }), done = play3(g); assert.equal(g.ends, 1); assert.equal(done.filter((d) => d === 'voice:d3m-announce 2').length, voice ? 1 : 0, 'the announcement and the answer to one question'); }
});
test('nobody begins to talk over an open microphone', () => {
  const bus = createBus(), said: string[] = []; let mic = true; const a = createAsides({ bus, mic: () => mic, say: async (t) => { said.push(t); return true; } }); bus.emit('aside:say', { lines: [{ speaker: 'Jakob', text: 'Hallo', now: true }] });
  for (let i = 0; i < 50; i++) a.update(0.1); assert.deepEqual(said, []); mic = false; for (let i = 0; i < 20; i++) a.update(0.1); assert.deepEqual(said, ['Hallo'], 'it is said afterwards');
});
