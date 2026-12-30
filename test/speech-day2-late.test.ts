// Speaking oneself in the afternoon and the evening of day two: what counts as said, in German and English, and the windows and calls played with the real story. How it works: src/story/saying.ts; the rules for every day are tested in speech-sayings.test.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import '../lang/node.ts';
import { setClimate } from '../src/core/climate.ts';
import { createBus, type Bus } from '../src/core/bus.ts';
import type { Events, SayWindow, SheetView } from '../src/core/events.ts';
import { SAYINGS as AFTERNOON } from '../src/speech/sayings/day2-afternoon.ts';
import { SAYINGS as EVENING } from '../src/speech/sayings/day2-evening.ts';
import { understanding, type Ways } from '../src/speech/understand.ts';
import * as EN from '../src/speech/words-en.ts';
import * as DE from '../src/speech/words.ts';
import { DIALOGS as NOON } from '../src/story/day2-afternoon-content.ts';
import { DIALOGS as NIGHT, RADIO, WHO } from '../src/story/day2-evening-content.ts';
import { createEvening } from '../src/story/day2-evening.ts';
import { createSayWindow } from '../src/story/say-window.ts';
import * as noon from './play-day2-afternoon.ts';
import * as night from './play-day2-evening.ts';

type Lang = keyof Ways;
const SAYINGS = { ...AFTERNOON, ...EVENING }, U = { de: understanding(DE), en: understanding(EN) };
/** What the recogniser writes for names that are not in its dictionary. */
const WRITES: Record<Lang, Record<string, string>> = { de: { kofler: 'kobler', petek: 'peter', ploner: 'bohner', stollenweg: 'stollen weg', funktisch: 'funk tisch', wegschieben: 'weg schieben' }, en: { ploner: 'planner', stollenweg: 'stolen way' } };
const parts = (id: string, lang: Lang, text: string) => U[lang].hearParts(text.toLowerCase().replace(/[^\p{L}\p{N}'\s-]/gu, ' ').split(/\s+/).map((w) => WRITES[lang][w] ?? w).join(' '), SAYINGS[id], lang);
/** The choice, null: none that a window offers. */
const heard = (id: string, lang: Lang, text: string) => { const o = Object.values(parts(id, lang, text))[0]; return o === 'unclear' ? null : o; };

/** What players would say, written down by hand before the lists of ways were made. nothing: too little, or something else. */
const SAID: Record<Lang, Record<string, Record<string, string[]>>> = {
  de: {
    'd2a-word': {
      'word:kofler': ['kofler bitte', 'frau kofler bitte', 'zuerst frau kofler', 'die polizei bitte', 'kofler kommen', 'frau kofler sie sind dran', 'also äh zuerst die frau kofler alle anderen warten', 'kofler von funk brücke sieben kommen', 'polizei zuerst', 'jetzt redet die frau kofler', 'die kofler is dran', 'alle anderen pause kofler bitte'],
      'word:boss': ['brandstätter bitte', 'die feuerwehr bitte', 'brandstätter kommen', 'jetzt der brandstätter', 'der mit der winde bitte', 'herr brandstätter sie sind dran', 'feuerwehr is dran', 'brandstätter von funk brücke sieben kommen'],
      'word:toni': ['der mit der suppe bitte', 'die suppe bitte', 'wer hat da suppe gesagt bitte kommen', 'toni bitte', 'jetzt der mit der suppe', 'suppe kommen', 'da mit da suppn is dran', 'toni kommen'],
      'nothing': ['bitte', 'einer nach dem anderen', 'ruhe am funk', 'alle anderen pause', 'der nächste bitte', 'kofler warten', 'kofler und brandstätter bitte', 'alle bitte', 'niko bitte', 'noch nicht die feuerwehr', 'ich hätte gern eine suppe'],
    },
    'd2a-winch': {
      'boss': ['brandstätter für kofler bei der schule wartet arbeit für die seilwinde', 'brandstätter fahr zur schule und zieh den lieferwagen weg', 'die feuerwehr soll mit der seilwinde zur schule', 'brandstätter wir brauchen die seilwinde bei der schule', 'brandstätter hilf bitte der frau kofler bei der schule', 'brandstätter von funk brücke sieben bei der schule steht ein lieferwagen quer bitte mit der winde kommen kommen', 'äh herr brandstätter können sie den wagen bei der schule wegziehen', 'die winde wird bei der schule gebraucht', 'bei der schule steht ein wagen im weg brandstätter bitte hinfahren', 'feuerwehr zur schule lieferwagen wegziehen', 'mit der seilwinde den lieferwagen wegziehen'],
      'toni': ['toni für kofler kannst du den wagen wegschieben', 'toni schieb den wagen weg', 'toni kannst du bei der schule helfen', 'der toni soll den lieferwagen wegschieben', 'toni hilf der frau kofler', 'toni nimm die seilwinde'],
      'nothing': ['brandstätter', 'bei der schule', 'der lieferwagen muss weg', 'frau kofler braucht hilfe', 'wer hat zeit', 'kofler hilf dem brandstätter', 'brandstätter bleib beim bach', 'frau kofler schieben sie den wagen weg', 'die rettung soll warten'],
    },
    'd2a-empty': {
      'careful': ['nicht am funk toni komm kurz her dann zeig ich es dir auf der karte', 'nicht am funk', 'das sag ich nicht am funk', 'komm her dann zeig ich es dir', 'toni komm bitte vorbei', 'toni von funk brücke sieben das geht nicht über funk komm bitte zum funktisch kommen', 'äh toni da hört jeder mit komm lieber her', 'das kann ich dir hier nicht sagen', 'ich zeig es dir auf der karte', 'na toni ned am funk kumm her', 'das besprechen wir persönlich', 'da hören zu viele mit', 'komm zu mir dann sag ich es dir'],
      'told': ['nummer eins und sieben dort ist niemand', 'eins und sieben', 'die nummer eins und die nummer sieben sind leer', 'hausnummer sieben ist leer', 'in eins und sieben is kana', 'stollenweg eins und stollenweg sieben', 'nicht am funk aber eins und sieben sind leer'],
      'nothing': ['toni', 'moment', 'im stollenweg', 'ich schau nach', 'welche häuser', 'nummer neun ist nicht leer', 'stell überall eine suppe hin', 'komm um sieben', 'funk brücke sieben hier', 'die suppe ist leer'],
    },
    'd2e-eleven': {
      'ok': ['nummer elf wie viele', 'nummer elf wie viele leute', 'wie viele leute sind es in nummer elf', 'haus nummer elf wie viele personen', 'elf wie viele', 'brandstätter von funk brücke sieben nummer elf wie viele kommen', 'wie viele kommen aus der nummer elf', 'äh nummer elf ich wiederhole nummer elf wie viele leute', 'wie viele sind es bei der elf', 'stollenweg elf wie viele', 'die anzahl bitte von nummer elf', 'nummer elf bitte die zahl noch einmal'],
      'nothing': ['nummer elf', 'wie viele', 'wie viele leute', 'bitte noch einmal', 'die zahl bitte', 'elf leute', 'nummer neun wie viele', 'nummer zwölf wie viele', 'nummer elf ist da', 'nummer elf sechs leute'],
    },
    'd2e-ploner': {
      'petek': ['herr petek kennen sie den herrn ploner', 'herr petek kennen sie den', 'frag den herrn petek', 'petek reden sie mit ihm', 'herr petek von funk brücke sieben kennen sie den ploner kommen', 'der petek soll mit ihm reden', 'äh herr petek sie kennen doch den ploner', 'petek kennst du den ploner', 'herr petek können sie ihn überreden', 'petek red du mit eam', 'vielleicht kennt ihn der herr petek'],
      'cake': ['sag ihm wir haben ein bett am fenster und torte', 'wir haben torte', 'es gibt torte', 'sag ihm es gibt torte und ein bett am fenster', 'er kriegt das bett am fenster', 'brandstätter sag ihm bei uns gibt es torte kommen', 'äh sag ihm dass wir ein stück torte für ihn haben', 'sag ihm er kriegt ein bett beim fenster', 'sogs eam es gibt a torte', 'bei uns wartet eine torte auf ihn', 'versprich ihm ein stück von der torte'],
      'nothing': ['herr ploner', 'er muss mitkommen', 'kennen sie ihn', 'sag ihm', 'nummer fünf', 'dann lass ihn halt sitzen', 'trag ihn samt dem sessel heraus', 'wir haben keine torte', 'herr ploner kommen sie bitte', 'mach das fenster zu'],
    },
    'd2e-who': {
      'rudi': ['halt bleib herunten frau resch fährt mit rudi kanal neun', 'frau resch fährt mit rudi', 'die frau resch ist beim rudi', 'bleib unten frau resch ist beim rudi im laster', 'die frau resch sitzt beim milchmann', 'brandstätter von funk brücke sieben nicht hinauf frau resch fährt mit dem rudi mit kommen', 'geh nicht hinauf sie ist beim rudi', 'äh wart die frau resch die ist ja mit dem rudi gefahren', 'frau resch aus nummer neun fährt mit rudi', 'es fehlt frau resch die ist im tankwagen', 'bleib herunt die resch is beim rudi', 'der rudi hat sie', 'frau resch ist nicht zu fuß gegangen sie ist beim rudi'],
      'nine': ['nummer neun bitte', 'nummer neun', 'zu haus nummer neun', 'schau in der neun nach', 'geh noch einmal zur nummer neun'],
      'ploner': ['herr ploner fehlt', 'der ploner fehlt', 'der herr ploner ist nicht da', 'schau beim herrn ploner', 'nummer fünf der ploner'],
      'nothing': ['moment', 'einer fehlt', 'bleib herunten', 'es fehlt jemand', 'kanal neun', 'alle sind da', 'nummer elf', 'nicht nummer neun', 'der ploner ist da', 'frau resch ist zu fuß gegangen'],
    },
    'd2e-call-rudi': {
      'rudi': ['rudi wo bist du hast du frau resch', 'rudi ist die frau resch bei dir', 'rudi hast du die frau resch', 'rudi von funk brücke sieben ist frau resch bei dir kommen', 'rudi sitzt die frau resch bei dir im laster', 'äh rudi sag ist die dame noch bei dir', 'rudi wo seid ihr', 'hallo rudi wo bist du', 'rudi hast du die alte dame dabei', 'rudi host du die frau resch', 'milchmann hast du frau resch bei dir', 'rudi melde dich wir suchen frau resch'],
      'nothing': ['hast du frau resch', 'wo bist du', 'kanal neun bitte kommen', 'funk brücke sieben hier', 'brandstätter wo bist du', 'niko hast du frau resch', 'leitstelle von funk brücke sieben', 'frau resch hören sie mich', 'jakob ist die frau resch da'],
    },
    'd2e-all-here': {
      'ok': ['brandstätter es sind alle da vierzehn', 'alle da', 'alle vierzehn sind da', 'vierzehn', 'brandstätter von funk brücke sieben wir sind vollzählig vierzehn leute kommen', 'es fehlt keiner mehr', 'niemand fehlt alle sind hier', 'äh ja brandstätter jetzt haben wir alle vierzehn', 'vierzehn von vierzehn', 'die frau resch ist da jetzt sind es vierzehn', 'komm heim alle sind in sicherheit'],
      'nothing': ['brandstätter', 'frau resch ist da', 'rudi ist da', 'gute nachricht', 'dreizehn sind da', 'es sind nicht alle da', 'einer fehlt noch', 'alle sind noch oben', 'vier sind da'],
    },
    'd2e-report': {
      'ok': ['leitstelle von funk brücke sieben vierzehn von vierzehn sind da', 'vierzehn von vierzehn sind da', 'leitstelle alle vierzehn sind da', 'alle sind da leitstelle', 'vierzehn leute sind angekommen', 'leitstelle hier funk brücke sieben oberer stollenweg geräumt vierzehn personen im leuchtturm mitte kommen', 'wir haben alle vierzehn hier bei uns', 'äh leitstelle es sind jetzt alle da vierzehn leute', 'vierzehn leute und ein hund sind da', 'alle vierzehn in sicherheit', 'die räumung ist fertig alle vierzehn sind bei uns'],
      'nothing': ['leitstelle von funk brücke sieben', 'vierzehn', 'sie sind da', 'die räumung ist fertig', 'leitstelle gute nachricht', 'dreizehn von vierzehn sind da', 'vierzehn fehlen', 'es sind nicht alle da', 'vierzehn sind noch oben', 'vier von zehn sind da'],
    },
  },
  en: {
    'd2a-word': {
      'word:kofler': ['kofler go ahead', 'frau kofler please', 'frau kofler first', 'police go ahead', 'kofler come in', "frau kofler it's your turn", 'so um frau kofler first everybody else wait', 'kofler this is radio bridge seven go ahead', 'police first', 'now frau kofler speaks', 'miss kofler you go', 'everybody else wait kofler go ahead'],
      'word:boss': ['brandstätter go ahead', 'fire brigade go ahead', 'brandstätter come in', 'now brandstätter', 'the one with the winch please', "herr brandstätter it's your turn", 'fire service your turn', 'brandstätter this is radio bridge seven go ahead'],
      'word:toni': ['the one with the soup go ahead', 'soup go ahead', 'whoever said soup come in please', 'toni go ahead', 'now the one with the soup', 'soup come in', 'the soup man please', 'toni come in'],
      'nothing': ['go ahead', 'one at a time', 'quiet please', 'everybody else wait', 'next please', 'kofler wait', 'kofler and brandstätter go ahead', 'everybody go ahead', 'niko go ahead', 'not the fire brigade yet', "i'd like some soup"],
    },
    'd2a-winch': {
      'boss': ["brandstätter for kofler there's work for your winch by the school", 'brandstätter go to the school and pull the van away', 'the fire brigade should take the winch to the school', 'brandstätter we need the winch at the school', 'brandstätter please help frau kofler at the school', 'brandstätter this is radio bridge seven a van is blocking the road by the school please come with the winch over', 'um herr brandstätter can you pull the van away from the school', 'the winch is needed at the school', "there's a van in the way at the school brandstätter please go there", 'brandstätter can you get that van out of the way with the winch', 'fire brigade to the school tow the van away', 'pull the van away with the winch'],
      'toni': ['toni for kofler can you push the van out of the way', 'toni push the van away', 'toni can you help at the school', 'toni should push the van', 'toni help frau kofler', 'toni take the winch'],
      'nothing': ['brandstätter', 'by the school', 'the van has to go', 'frau kofler needs help', "who's got time", 'kofler help brandstätter', 'brandstätter stay by the stream', 'frau kofler push the van away', 'the ambulance should wait'],
    },
    'd2a-empty': {
      'careful': ["not on the radio toni come over here for a moment and i'll show you on the map", 'not on the radio', "i won't say that on the radio", "come here and i'll show you", 'toni please come over', "toni this is radio bridge seven i can't say that on air please come to the radio desk over", 'um toni everybody can hear this better come here', "i can't tell you here", "i'll show you on the map", 'no toni not on air come and see me', "let's talk about that in person", 'too many people are listening', "come to me and i'll tell you"],
      'told': ["numbers one and seven there's nobody there", 'one and seven', 'number one and number seven are empty', 'house number seven is empty', 'nobody is in one and seven', 'stollenweg one and stollenweg seven', 'not on the radio but one and seven are empty'],
      'nothing': ['toni', 'one moment', 'in stollenweg', "i'll have a look", 'which houses', 'number nine is not empty', 'leave soup everywhere', 'come at seven', 'radio bridge seven here', 'the soup is empty'],
    },
    'd2e-eleven': {
      'ok': ['number eleven how many', 'number eleven how many people', 'how many people are there in number eleven', 'house number eleven how many persons', 'eleven how many', 'brandstätter this is radio bridge seven number eleven how many over', 'how many are coming from number eleven', 'um number eleven i say again number eleven how many people', 'how many is it at eleven', 'stollenweg eleven how many', 'number eleven how many of them', 'the number of people at number eleven please', 'number eleven please say the number again'],
      'nothing': ['number eleven', 'how many', 'how many people', 'say again please', 'the number please', 'eleven people', 'number nine how many', 'number seven how many', 'number eleven is here', 'number eleven six people'],
    },
    'd2e-ploner': {
      'petek': ['herr petek do you know herr ploner', 'herr petek do you know him', 'ask herr petek', 'petek can you talk to him', 'herr petek this is radio bridge seven do you know herr ploner over', 'petek should talk to him', "um herr petek you know ploner don't you", 'mister petek do you know mister ploner', 'herr petek can you persuade him', 'petek have a word with him', 'maybe herr petek knows him'],
      'cake': ["tell him we've got a bed by the window and cake", "we've got cake", 'there is cake', "tell him there's cake and a bed by the window", 'he can have the bed by the window', "brandstätter tell him we've got cake here over", 'um tell him we have a slice of cake for him', "tell him he'll get a bed at the window", 'say there will be cake', "there's a cake waiting for him", 'promise him a piece of cake'],
      'nothing': ['herr ploner', 'he has to come', 'do you know him', 'tell him', 'number five', 'then let him sit there', 'carry him out with the armchair', "we haven't got any cake", 'herr ploner please come', 'close the window'],
    },
    'd2e-who': {
      'rudi': ['stop stay down there frau resch is riding with rudi channel nine', 'frau resch is with rudi', 'frau resch is riding with rudi', "stay down frau resch is in rudi's lorry", 'frau resch is sitting with the milkman', "brandstätter this is radio bridge seven don't go up frau resch is riding with rudi over", "don't go up she's with rudi", 'um wait frau resch went with rudi', 'frau resch from number nine is with rudi', "frau resch is missing she's in the tanker", 'stay there missus resch is with rudi', 'rudi has got her', "frau resch didn't walk she's with rudi"],
      'nine': ['number nine please', 'number nine', 'to house number nine', 'have a look in number nine', 'go back to number nine'],
      'ploner': ['herr ploner is missing', 'ploner is missing', 'herr ploner is not here', "look at herr ploner's", 'number five ploner'],
      'nothing': ['one moment', 'one is missing', 'stay down there', 'somebody is missing', 'channel nine', 'everybody is here', 'number eleven', 'not number nine', 'ploner is here', 'frau resch went on foot'],
    },
    'd2e-call-rudi': {
      'rudi': ['rudi where are you have you got frau resch', 'rudi is frau resch with you', 'rudi have you got frau resch', 'rudi this is radio bridge seven is frau resch with you over', 'rudi is frau resch in the lorry with you', 'um rudi is the lady still with you', 'rudi where are you two', 'hello rudi where are you', 'rudi have you got the old lady', 'rudi did you pick up missus resch', 'milkman is frau resch with you', "rudi come in we're looking for frau resch"],
      'nothing': ['have you got frau resch', 'where are you', 'channel nine come in please', 'radio bridge seven here', 'brandstätter where are you', 'niko have you got frau resch', 'dispatch this is radio bridge seven', 'frau resch can you hear me', 'jakob is frau resch there'],
    },
    'd2e-all-here': {
      'ok': ['brandstätter everybody is here fourteen', 'everybody is here', 'all fourteen are here', 'fourteen', 'brandstätter this is radio bridge seven we are complete fourteen people over', 'nobody is missing any more', "no one is missing everyone's here", 'um yes brandstätter now we have all fourteen', 'fourteen out of fourteen', 'frau resch is here that makes fourteen', 'you can come home they are all here', 'come home everyone is safe'],
      'nothing': ['brandstätter', 'frau resch is here', 'rudi is here', 'good news', 'thirteen are here', 'not everybody is here', 'one is still missing', 'they are all still up there', 'forty are here'],
    },
    'd2e-report': {
      'ok': ['dispatch this is radio bridge seven fourteen out of fourteen are here', 'fourteen out of fourteen are here', 'dispatch all fourteen are here', 'everybody is here dispatch', 'fourteen people have arrived', 'dispatch this is radio bridge seven upper stollenweg is clear fourteen people at leuchtturm mitte over', 'we have all fourteen here with us', "um dispatch they're all here now fourteen people", 'fourteen people and a dog are here', 'all fourteen made it', 'all fourteen are safe', 'the evacuation is done all fourteen are with us'],
      'nothing': ['dispatch this is radio bridge seven', 'fourteen', 'they are here', 'the evacuation is done', 'dispatch good news', 'thirteen out of fourteen are here', 'fourteen are missing', 'not everybody is here', 'fourteen are still up there', 'four out of ten are here'],
    },
  },
};
for (const lang of ['de', 'en'] as const) for (const [id, list] of Object.entries(SAID[lang])) test(`${id} (${lang}): right, too little, wrong`, () => { for (const [want, texts] of Object.entries(list)) for (const t of texts) assert.equal(heard(id, lang, t), want === 'nothing' ? null : want, t); });
test('the empty houses: only a clear answer gives them away', () => {
  const de: [string, string | null][] = [
    ['toni von funk brücke sieben nicht am funk', 'careful'], ['hier funk brücke sieben eins nach dem anderen', null], ['toni von funk brücke sieben nummer eins und sieben', 'told'], ['nummer sieben und nummer eins', 'told'],
    ['ich sag nicht dass eins und sieben leer sind', null], ['eins und sieben sind nicht leer', null], ['siebzehn', null], ['eins oder sieben', null], ['nummer eins', null], ['sieben', null], ['[unk] sieben [unk]', null], ['weiß ich nicht', null], ['ich sag es dir gleich am funk', null], ['', null],
  ], en: typeof de = [
    ['toni this is radio bridge seven not on the radio', 'careful'], ['radio bridge seven here one moment', null], ['toni this is radio bridge seven numbers one and seven', 'told'], ['one and seven are not empty', null], ['seventeen', null], ['one or seven', null], ['number one', null], ['no toni come here', 'careful'], ["i don't know", null], ['', null],
  ];
  for (const [lang, list] of [['de', de], ['en', en]] as const) for (const [t, want] of list) assert.equal(heard('d2a-empty', lang, t), want, t);
});
test('somebody who shall wait does not get the word', () => {
  for (const [t, want] of [['kofler bitte brandstätter warten', 'word:kofler'], ['brandstätter bitte kofler warten', 'word:boss'], ['brandstätter bitte warten', null], ['toni und kofler bitte', null]] as const) assert.equal(heard('d2a-word', 'de', t), want, t);
  for (const [t, want] of [['kofler go ahead brandstätter wait', 'word:kofler'], ['brandstätter please wait', null]] as const) assert.equal(heard('d2a-word', 'en', t), want, t);
});
/** Each window that can be answered by voice, by its section. */
const WINDOWS = { ...Object.fromEntries(Object.entries(NOON).filter(([, d]) => d.say)), ...Object.fromEntries(Object.entries(NIGHT).filter(([, d]) => d.say)) };
test('the choice as it stands on the screen is understood as this choice, in both languages', async () => {
  assert.deepEqual(Object.keys(WINDOWS), ['word', 'whoHelps', 'push', 'empty', 'weak', 'ploner', 'who', 'fourteen', 'home']);
  const a = await import(`../src/story/day2-afternoon-content.ts${'?lang=en'}`) as typeof import('../src/story/day2-afternoon-content.ts'), e = await import(`../src/story/day2-evening-content.ts${'?lang=en'}`) as typeof import('../src/story/day2-evening-content.ts');
  const { WORD } = await import('../src/story/day2-afternoon-content.ts');
  const read = (lang: Lang, dialogs: typeof WINDOWS, word: Record<string, string>, who: Record<string, string>) => {
    for (const id of Object.keys(WINDOWS)) { const d = dialogs[id]; assert.equal(d.say, WINDOWS[id].say); for (const c of d.choices ?? Object.entries(id === 'word' ? word : who).map(([k, label]) => ({ id: id === 'word' ? `word:${k}` : k, label }))) assert.equal(heard(d.say!, lang, c.label), c.id, c.label); }
  };
  read('de', WINDOWS, WORD, WHO); read('en', { ...a.DIALOGS, ...e.DIALOGS } as typeof WINDOWS, a.WORD, e.WHO);
});

// ---- played with the real story ----
const soon = (ms = 15) => new Promise((go) => setTimeout(go, ms)); class Stop extends Error {}
/** The microphone and the recogniser are left out: the words come as text. on: the switch. */
function voice(bus: Bus, on = { is: true }) {
  let w: SayWindow | null = null; bus.on('say:state', (x) => { w = x; }); createSayWindow(bus, () => on.is, { shown: 5 });
  return { on, get w() { return w; }, async say(id: string, text: string) { bus.emit('speech:on', { on: true }); bus.emit('speech:on', { on: false }); bus.emit('speech:heard', { heard: null, said: { id, parts: parts(id, 'de', text) } }); await soon(); } };
}
/** The afternoon up to a window. */
function untilNoon(say: string, way: noon.Way = {}, skip = 0) {
  const bus = createBus(), v = voice(bus), g = noon.createGame(way, bus); let n = skip;
  try { noon.play(g, { ...way, each: () => { if (g.dialog?.say === say && !n--) throw new Stop(); } }); } catch (e) { if (!(e instanceof Stop)) throw e; } assert.equal(g.dialog?.say, say); return { g, v };
}
test('afternoon: who has the word, the winch, and Toni after he has tried', async () => {
  let { g, v } = untilNoon('d2a-word'); await v.say('d2a-word', 'der mit der suppe bitte'); assert.deepEqual(g.story.snapshot().word, ['toni']); g.choose('ok');
  assert.equal(g.dialog!.choices.length, 2); await v.say('d2a-word', 'toni bitte'); assert.match(v.w!.text, /noch einmal/); assert.equal(g.dialog!.choices.length, 2, 'he has had it, so he is asked once'); await v.say('d2a-word', 'frau kofler bitte'); assert.deepEqual(g.story.snapshot().word, ['toni', 'kofler']);
  ({ g, v } = untilNoon('d2a-winch')); await v.say('d2a-winch', 'toni schieb den wagen weg'); assert.equal(g.story.snapshot().modal!.id, 'push'); await v.say('d2a-winch', 'danke toni brandstätter fahr mit der winde zur schule'); assert.equal(g.story.snapshot().modal!.id, 'netDone');
});
test('afternoon: the empty houses, said carefully, given away, or not clear', async () => {
  for (const [text, leak, next] of [['nicht am funk komm kurz her', false, 'gscheit'], ['nicht am funk aber eins und sieben sind leer', true, 'leakNew']] as const) { const { g, v } = untilNoon('d2a-empty'); await v.say('d2a-empty', text); assert.equal(g.story.snapshot().memory!.leak2, leak); assert.equal(g.story.snapshot().modal!.id, next); }
  const { g, v } = untilNoon('d2a-empty'); for (const t of ['funk brücke sieben hier', 'nummer eins']) { await v.say('d2a-empty', t); assert.equal(g.story.snapshot().modal!.id, 'empty'); assert.equal(g.story.snapshot().memory!.leak2, false); } assert.equal(v.w!.ready, false, 'one question, then the choices are left'); g.choose('careful'); assert.equal(g.story.snapshot().modal!.id, 'gscheit');
});
test('afternoon: the tablets are written, the voice is never offered for them', () => {
  const { g } = untilNoon('d2a-empty'); g.choose('careful'); for (let n = 0; n < 60 && g.story.snapshot().req!.tablets.status !== 'ready'; n++) { if (g.dialog) g.choose(g.dialog.choices[0].id); g.tick(1); } assert.equal(g.story.snapshot().req!.tablets.status, 'ready'); assert.equal(g.radio.mode, 'mesh'); assert.ok(!g.radio.speak);
});

/** As createGame() in play-day2-evening.ts, but the player can speak. */
function evening(way: night.Way, on = { is: true }) {
  setClimate(way.season ?? 'winter'); const bus = createBus(), v = voice(bus, on), pos = { x: 0, z: 0 }, seen: night.Game['seen'] = { said: [], toasts: [], goals: [], contacts: [], ends: 0 };
  let dialog: Events['dialog'] | null = null, radio: Events['radio:state'] = null!, sheet: SheetView | null = null;
  const story = createEvening({ bus, speaks: () => on.is, route: (mode) => ({ ok: mode === 'vhf' || mode === 'mesh', weakest: 0.8 }), playerPos: () => ({ ...pos, yaw: 0 }), desk: () => ({ x: 0, z: 0 }) });
  bus.on('dialog', (d) => { dialog = d; }); bus.on('dialog:close', () => { dialog = null; }); bus.on('radio:state', (r) => { radio = r; }); bus.on('sheet', (s) => { sheet = s; }); bus.on('evening:end', () => { seen.ends++; }); bus.on('radio:contact', ({ who, mode }) => { seen.contacts.push(`${who}:${mode}`); });
  const g: night.Game = { bus, story, seen, pos, get dialog() { return dialog; }, get radio() { return radio; }, get sheet() { return sheet; }, get id() { return story.snapshot().modal?.id ?? null; }, choose(id: string) { bus.emit('dialog:choice', { id }); }, put(house: string, column: string) { bus.emit('sheet:put', { house, column }); }, tick(seconds: number) { for (let t = 0; t < seconds; t += 0.1) story.update(0.1); } };
  return { g, v, until(here: () => boolean) { try { night.play(g, { ...way, each: () => { if (here()) throw new Stop(); } }); } catch (e) { if (!(e instanceof Stop)) throw e; return; } throw new Error('never came'); } };
}
const calls = (e: ReturnType<typeof evening>, who: string, mode: string) => e.until(() => e.g.story.snapshot().call === who && e.g.radio.mode === mode && !e.g.dialog);
test('evening: Seewalden answers any words, also none, and the panel says how to say it', () => {
  for (const how of ['spoken', 'silent', 'key'] as const) {
    const e = evening({ memory: { operator: 'ham' } }), { g } = e; calls(e, 'seewalden', 'vhf'); assert.equal(g.radio.speak, true); assert.equal(g.radio.free, true); assert.ok(!g.radio.crib); assert.match(g.radio.text, /X-Ray, Sierra, Whiskey/); assert.match(g.radio.text, /Seewalden von Funkbrücke 7/);
    if (how === 'key') night.talk(g); else { g.bus.emit('speech:on', { on: true }); assert.equal(g.radio.speaking, true); g.bus.emit('speech:on', { on: false }); assert.equal(g.radio.text, RADIO.listens); if (how === 'spoken') g.bus.emit('speech:heard', { heard: null }); }
    g.tick(how === 'silent' ? 27 : 2); assert.equal(g.id, 'warn', how); assert.deepEqual(g.seen.contacts, ['warn:vhf']); assert.ok(!g.radio.speak);
  }
});
test('evening: Rudi is called by his name, with one question, and the key does the same at any time', async () => {
  const here = () => { const e = evening({}); calls(e, 'rudi', 'cb'); return e; }; let { g, v } = here(); assert.equal(g.radio.say, 'd2e-call-rudi'); assert.equal(g.radio.crib![0].text, RADIO.callRudi, 'what to ask him stands on the sheet');
  await v.say('d2e-call-rudi', 'rudi hast du frau resch'); g.tick(1); assert.equal(g.id, 'rudiHere');
  ({ g, v } = here()); await v.say('d2e-call-rudi', 'niko hast du frau resch'); assert.equal(g.radio.text, RADIO.again); assert.equal(g.radio.busy, false); const save = g.story.snapshot(); assert.ok(g.story.restore(save)); assert.equal(g.radio.speak, true); await v.say('d2e-call-rudi', 'hallo'); g.tick(1); assert.equal(g.id, 'rudiHere', 'one question, then it goes on');
  ({ g, v } = here()); await v.say('d2e-call-rudi', 'hallo'); assert.equal(night.talk(g), 'call'); g.tick(2); assert.equal(g.id, 'rudiHere');
  ({ g, v } = here()); g.bus.emit('speech:on', { on: true }); v.on.is = false; g.bus.emit('speech:state', { state: 'failed', text: '' }); g.bus.emit('speech:heard', { heard: null, short: true }); assert.equal(g.radio.busy, false); assert.equal(g.radio.text, RADIO.rudi); assert.ok(!g.radio.speak && !g.radio.crib); assert.equal(night.talk(g), 'call'); g.tick(2); assert.equal(g.id, 'rudiHere');
});
test('evening: on another device, and with the switch off, everything is as it was', () => {
  let e = evening({}); e.until(() => e.g.story.snapshot().call === 'rudi' && e.g.radio.mode !== 'cb'); assert.ok(!e.g.radio.speak && !e.g.radio.crib); e = evening({ memory: { operator: 'ham' } }, { is: false }); calls(e, 'seewalden', 'vhf'); assert.equal(e.g.radio.text, RADIO.fetch); assert.ok(!e.g.radio.speak);
  e.g.bus.emit('speech:on', { on: true }); assert.equal(e.g.radio.busy, false); e.v.on.is = true; e.g.bus.emit('speech:state', { state: 'ready', text: '' }); assert.equal(e.g.radio.speak, true, 'switched on in the middle of it');
});
test('evening: every window is answered by voice, with the same consequences', async () => {
  for (const [say, text, next, way] of [['d2e-eleven', 'nummer elf wie viele', 'm11', { memory: { nodes: 'poor' } }], ['d2e-ploner', 'herr petek kennen sie den', 'plonerPetek', {}], ['d2e-ploner', 'sag ihm es gibt torte', 'plonerCake', {}], ['d2e-who', 'geh zur nummer neun', 'nine', {}], ['d2e-who', 'herr ploner fehlt', 'notPloner', {}], ['d2e-who', 'frau resch aus nummer neun fährt mit rudi', null, {}], ['d2e-all-here', 'alle da', 'home', {}], ['d2e-report', 'vierzehn von vierzehn sind da', 'resch', {}]] as [string, string, string | null, night.Way][]) {
    const e = evening(way); e.until(() => e.g.dialog?.say === say); await e.v.say(say, text); assert.equal(e.g.id, next, text); if (!next) assert.equal(e.g.story.snapshot().call, 'rudi');
  }
});
test('evening: with the switch on it reaches its end in every season, with and without the exam', () => {
  for (const season of ['winter', 'spring', 'summer', 'autumn'] as const) for (const operator of ['free', 'ham'] as const) { const way: night.Way = { season, memory: { operator } }, { g } = evening(way); night.play(g, way); assert.equal(g.seen.ends, 1); assert.ok(g.seen.contacts.includes('rudi:cb')); }
});
