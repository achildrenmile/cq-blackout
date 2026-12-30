// English words around the first messages of all twelve cases, with the same names as words.ts. Only for recognising, nobody reads them.
// The names stay German in the English game. The recogniser does not know them and writes English words that sound like them: HEARD brings these back.

import type { Nums, Words } from './understand.ts';

/** How people say the choices of the form: SAID[case][field][option]. When a message names several, the first one in the list counts. */
const TEAM = ['radio team', 'radio crew', 'the team'], PEOPLE = ['people', 'guests', 'persons', 'folks'], GENERATOR = ['generator', 'generators'], BLANKETS = ['blankets', 'blanket'], POWER = ['power for the building', 'power', 'electricity'], MEDICINE = ['medicine', 'medicines', 'medication', 'tablets', 'pills', 'drugs'], HOME = ['lift home', 'ride home', 'drive home', 'transport home', 'transport'];
export const SAID: Words['SAID'] = {
  insulin: { who: { karl: ['father', 'dad', 'grandfather', 'grandad'] }, what: { insulin: ['insulin'], medikamente: MEDICINE, transport: HOME } },
  blankets: {
    who: { gaeste: [...PEOPLE, 'sleeping', 'staying the night', 'visitors'], team: TEAM, moser: ['moser family', 'family from the housing estate', 'family'] },
    what: { decken: BLANKETS, betten: ['beds', 'camp beds', 'mattresses'], heizung: ['heater', 'heaters', 'heating'] },
  },
  lift: {
    who: { bewohner: ['residents', 'resident', 'people', 'persons', 'neighbours', 'in the lift', 'in the elevator'], petek: ['petek', 'herr petek'], haus: ['whole building', 'whole house', 'entire building'] },
    what: {
      befreien: ['freed', 'free them', 'free', 'from the lift', 'from the elevator', 'out of the lift', 'out of the elevator', 'get them out', 'get out', 'rescue', 'rescued', 'stuck in the lift', 'stuck in the elevator', 'trapped', 'locked in', 'stuck', 'lift is stuck'],
      strom: [...POWER, ...GENERATOR], decken: BLANKETS,
    },
  },
  oxygen: { who: { traudl: ['his wife', 'my wife'] }, what: { sauerstoff: ['oxygen', 'oxygen bottles', 'oxygen cylinders', 'bottles of oxygen'], strom: [...POWER, ...GENERATOR], medikamente: MEDICINE } },
  missing: {
    who: { hermine: ['the mother', 'her mother', 'old lady', 'old woman', 'elderly lady', 'elderly woman'], tochter: ['the daughter', 'daughter'] },
    what: { suche: ['search', 'searching', 'missing', 'gone missing', 'looking for', 'look for', 'disappeared', 'vanished', 'find her', 'got lost'], fahrt: HOME, arzt: ['doctor', 'a doctor'] },
  },
  carehome: {
    who: { bewohner: ['residents', 'resident', 'old people', 'elderly people', 'people', 'care home', 'nursing home'], pflegerin: ['care worker', 'the carer', 'nurse'], team: TEAM },
    what: { diesel: ['diesel', 'fuel', 'cans of diesel', 'diesel cans', 'canisters'], aggregat: ['new generator', ...GENERATOR], decken: BLANKETS },
  },
  medicine: {
    who: { apotheke: ['pharmacy', 'pharmacist', 'chemist', 'the chemist'], krankenhaus: ['who the hospital', 'for the hospital', 'the hospital needs', 'hospital needs'], gaeste: PEOPLE },
    what: {
      kuehlschrank: ['repair a fridge', 'repair the fridge', 'fix the fridge', 'fridge', 'refrigerator'],
      transport: ['to the hospital', 'transport', 'collect', 'collected', 'pick up', 'picked up', 'pick them up', 'drive them', 'take them'],
      medikamente: ['deliver medicines', 'deliver medicine', 'bring medicine', 'send medicine', 'need medicine'],
    },
  },
  bus: {
    who: { fahrgaeste: ['people', 'passengers', 'passenger', 'persons', 'in the bus', 'on the bus'], kinder: ['school class', 'school children', 'pupils'], sommer: ['frau sommer', 'sommer', 'bus driver', 'the driver'] },
    what: { raeumen: ['trees', 'tree', 'clear the trees', 'clear the road', 'cleared', 'clear them', 'fallen trees', 'remove the trees'], treibstoff: ['fuel', 'diesel', 'petrol'], rettung: ['ambulance', 'paramedics'] },
  },
  farm: {
    who: { lackner: ['lackner', 'farmer lackner', 'farmer'], molkerei: ['dairy', 'the dairy'], team: TEAM },
    what: { aggregat: GENERATOR, tierarzt: ['vet', 'veterinarian'], traktor: ['tractor', 'tractors'] },
  },
  birth: {
    who: { lena: ['lena', 'his daughter', 'the daughter', 'daughter', 'pregnant woman', 'the mother'] },
    what: { krankenhaus: ['ride to the hospital', 'to the hospital', 'hospital', 'having her baby', 'having a baby', 'baby', 'in labour', 'in labor', 'giving birth'], heim: ['lift home', 'ride home', 'drive home', 'transport home'], medikamente: MEDICINE },
  },
  interpreter: {
    who: { familie: ['family from poland', 'polish family', 'family', 'tourists', ...PEOPLE], jakob: ['jakob', 'jacob'], team: TEAM },
    what: { zimmer: ['room for the night', 'a room', 'room', 'place to stay'], heim: HOME, sprache: ['speaks polish', 'speak polish', 'knows polish', 'someone who speaks polish', 'interpreter', 'translator', 'translate', 'polish'] },
  },
  cellar: {
    who: { bewohner: ['residents', 'resident', 'people', 'persons', 'neighbours', 'in the building'], fink: ['frau fink', 'fink'], team: TEAM },
    what: { pumpen: ['water out of the cellar', 'pump the water', 'pump out', 'pumped out', 'water in the cellar', 'cellar', 'basement', 'flooded', 'flooding', 'pump', 'pumps'], trinkwasser: ['drinking water', 'water to drink'], strom: [...POWER, ...GENERATOR] },
  },
  // day two
  water: {
    who: { stock: ['residents', 'resident', 'people', 'persons', 'neighbours', 'third floor'], haus: ['the whole building', 'whole building', 'whole house', 'entire building', 'everyone in the building'], petek: ['herr petek', 'petek'] },
    what: { loesch: ['water for a fire', 'water to put out', 'water for firefighting', 'fire water'], wasser: ['drinking water', 'water to drink', 'something to drink', 'water'], pumpe: ['new pump', 'pump'] },
  },
};
/** What counts in one message only. Herr Petek says "and soon", over seventy are the years, and four are the bottles they have left. */
export const OWN: Words['OWN'] = {
  water: {
    urgent: ['soon'], calm: ['not so soon', 'during the day', 'some time today', 'later today', 'in the course of the day'], before: /^(over|above)$/, after: /^(bottles?|buckets?|floors?|storeys?)$/,
    inside: { 'Sonnwendhof, third floor': { of: 'Sonnwendhof', at: ['third floor', 'third storey'] }, 'Sonnwendhof, cellar': { of: 'Sonnwendhof', at: ['cellar', 'basement'] } },
  },
};
/** Cases with a family: its name, and which words beside it say who of them is meant. The name alone can be any of them. */
const SIR = ['herr', 'her', 'mister', 'mr'], MADAM = ['frau', 'missus', 'mrs', 'misses', 'miss'], FAMILY_WORDS = ['family'];
export const FAMILY: Words['FAMILY'] = {
  insulin: { name: 'moser', first: 'karl', ids: { karl: ['karl', ...SIR, 'father', 'dad'], familie: FAMILY_WORDS, moser: [...MADAM, 'daughter'] } },
  oxygen: { name: 'wallner', first: 'traudl', ids: { traudl: ['traudl', ...MADAM, 'wife'], wallner: SIR, familie: FAMILY_WORDS } },
  missing: { name: 'kern', first: 'hermine', ids: { hermine: ['hermine', 'mother', 'mum', 'grandmother'], tochter: ['daughter'], familie: FAMILY_WORDS } },
  birth: { name: 'berger', first: 'lena', ids: { lena: ['lena', ...MADAM, 'daughter'], berger: [...SIR, 'father', 'grandfather'], familie: FAMILY_WORDS } },
};
/** Places without a number, by the label of the English form. */
export const PLACES: Words['PLACES'] = {
  'Leuchtturm Mitte': ['leuchtturm mitte', 'leuchtturm'], 'Föhrenkogel': ['föhrenkogel'], 'Lindenhof care home': ['lindenhof', 'care home', 'nursing home'], 'Pharmacy on Stadtplatz': ['pharmacy', 'chemist', 'stadtplatz'], 'Hospital': ['hospital'], 'Sonnwendhof': ['sonnwendhof'],
};
const HILL = ['first', 'second', 'third', 'fourth', 'fifth'], NTH = Object.fromEntries(HILL.map((w, i) => [w, i + 1])), UPPER = { upper: 'Upper', lower: 'Lower', top: 'Upper', bottom: 'Lower' };
/** Places of which there are several, and the word that says which. label(which) is written like the option of the form; without that word it is no address. */
export const SEVERAL: Words['SEVERAL'] = [
  { like: /Staircase \d/, heads: ['staircase', 'staircases', 'stairway', 'stairs', 'stairwell', 'stair'], which: NTH, number: 'always', label: (n) => `Sonnwendhof, Staircase ${n}` },
  { like: /bend$/, heads: ['bend', 'bends', 'curve', 'hairpin'], which: NTH, number: true, label: (n) => (HILL[+n - 1] ? `Kogelstraße, after the ${HILL[+n - 1]} bend` : null) },
  { like: /Kogelhof/, heads: ['kogelhof', 'farm'], which: UPPER, label: (w) => `${w} Kogelhof` },
];
export const URGENT = ['urgent', 'urgently', 'hurry', 'quick', 'quickly', 'fast', 'immediately', 'emergency'];
/** Several words that say the same as "urgent". */
export const SOON = ['as soon as possible', 'as fast as possible', 'as first as possible', 'first as possible', 'and fast', 'and first', 'as quickly as possible', 'as quickly as you can', 'right away', 'straight away', 'at once', 'top priority', 'high priority'];
export const CALM = ['normal', 'some time tonight', 'any time tonight', 'later tonight', 'during the night', 'no hurry', 'no rush', 'not in a hurry', 'not urgent', 'can wait', 'low priority', 'tomorrow is fine'];
export const NOT = ['not', 'no', 'isnt', 'never', 'less'], VERY = ['so', 'very', 'that', 'really', 'particularly', 'too', 'a'];
/** What is counted: a number in front of one of these is the answer to "How many?". */
export const UNITS = ['pack', 'packs', 'packet', 'packets', 'package', 'box', 'boxes', 'piece', 'pieces', 'person', 'persons', 'people', 'man', 'woman', 'lady', 'dose', 'doses', 'blanket', 'blankets', 'beds', 'guests', 'insulin', 'bottle', 'bottles', 'cylinder', 'cylinders', 'can', 'cans', 'canister', 'canisters', 'cool boxes', 'cool', 'resident', 'residents', 'passenger', 'passengers', 'generator', 'generators'];
/** Behind a number these say that it is no house number. */
export const MEASURES = ['pack', 'packs', 'packet', 'packets', 'box', 'boxes', 'bottle', 'bottles', 'cylinders', 'can', 'cans', 'canisters', 'cool', 'blankets', 'people', 'person', 'persons'];
/** "a" is a number only in front of these. */
export const ONE_OF: Words['ONE_OF'] = { insulin: ['pack', 'packet', 'box', 'package', 'dose'], missing: ['person', 'woman', 'lady'], oxygen: ['bottle', 'cylinder'], carehome: ['can', 'canister'], medicine: ['box'], blankets: ['blanket'], lift: ['person', 'resident', 'man', 'woman'], bus: ['person', 'passenger'], farm: ['generator'], birth: ['person', 'woman'], interpreter: ['person'], cellar: ['person', 'resident'] };
export const ARTICLES: Words['ARTICLES'] = { a: 1, an: 1 };
/** Letters spelt on the radio. A number among them belongs to a callsign and answers nothing. */
export const SPELT = ['alfa', 'alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf', 'hotel', 'india', 'juliet', 'juliett', 'kilo', 'lima', 'mike', 'november', 'oscar', 'papa', 'quebec', 'romeo', 'sierra', 'tango', 'uniform', 'victor', 'whiskey', 'whisky', 'yankee', 'zulu', 'stroke', 'portable', 'callsign'];

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export const NUMBERS = new Map<string, number>([...ONES.map((w, i): [string, number] => [w, i]), ...TENS.map((w, i): [string, number] => [w, 20 + 10 * i]), ['niner', 9], ['fourty', 40]]);
/** 0 to 99 as they are said, for the list of words that Vosk expects. */
export const SPOKEN = [...ONES, ...TENS.flatMap((t) => [t, ...ONES.slice(1, 10).map((o) => `${t} ${o}`)])];
const TWO = ['packs', 'packets', 'boxes', 'bottles', 'cylinders', 'cans', 'canisters', 'generators'];
/** forty one -> 41, and "to" where only "two" can be meant: staircase to, to bottles */
export function compose(words: string[], nums: Nums) {
  words.forEach((w, i) => { if (w === 'to' && (TWO.includes(words[i + 1]) || ['staircase', 'number', 'many'].includes(words[i - 1]))) nums[i] = 2; });
  for (let i = 0; i + 1 < words.length; i++) if (nums[i]! >= 20 && nums[i]! % 10 === 0 && nums[i + 1]! > 0 && nums[i + 1]! < 10 && !/^\d/.test(words[i])) { nums[i]! += nums[i + 1]!; nums[i + 1] = undefined; words[i + 1] = '·'; }
}

/** What the recogniser writes for the German names: { name: [words that sound like it] }. Never two that sound the same (carl, karl), or it is only half sure of each. Found with invented voices, see docs/architecture.md. */
export const HEARD: Record<string, string[]> = {
  nebelgasse: ['noble gas', 'nebula gas', 'nibble gas', 'neville gas', 'nebo gas'], ahornweg: ['a horn vague', 'a horn wig', 'a horn weg'], birkenweg: ['birch vague', 'birkin wig', 'birkin vague', 'birkin weg', 'burke weg'], lindengasse: ['linden gas'], kogelstraße: ['vogel strasse', 'cocoa strasse'],
  leuchtturm: ['lighthouse', 'load term', 'lloyds term', 'look term', 'like term', 'loiter'], mitte: ['mitte', 'mitty'], föhrenkogel: ['fur vogel', 'fern vogel', 'fern cocoa', 'fur cocoa'], sonnwendhof: ['son wend hof', 'sun wend hof', 'sun went half', 'sun went off'], kogelhof: ['vogel hof', 'cocoa hof'], lindenhof: ['linden hof', 'linden half'], stadtplatz: ['stat platz', 'state platz'],
  karl: ['carl'], traudl: ['trowel', 'trotta'], hermine: ['hermione', 'her mean'], petek: ['pet tech', 'patek'],
};
const back = (heard: typeof HEARD) => Object.entries(heard).flatMap(([name, list]) => list.map((s): [string[], string] => [s.split(' '), name])).sort((a, b) => b[0].length - a[0].length), BACK = back(HEARD);
/** The names of days two and three, only for the sayings: day one puts nothing else together than before. One spelling for each sound. Partly checked with invented voices. */
const HEARD_LATER: typeof HEARD = {
  ...HEARD, petek: ['patek'], sonnwendhof: ['son wend hof', 'sun went half', 'sun went off'], seewalden: ['sea walden', 'zay walden'], stromberger: ['strom burger', 'strong burger', 'storm burger'], brandstätter: ['brand stetter'], sonnwend: ['son wend'], schulstraße: ['school strasse', 'shoe strasse'], stollenweg: ['stolen way', 'stolen vague', 'stolen wig'], zirbengasse: ['serbian gas', 'turban gas'], ploner: ['planner'], gerti: ['gertie'], rudi: ['rudi'], toni: ['toni'], niko: ['niko'], jakob: ['jakob'],
};
/** Other spellings of these names. Understood, but not offered to the recogniser: of two for one sound it is only half sure of each. */
const ALSO: typeof HEARD = { petek: ['pet tech'], sonnwendhof: ['sun wend hof'], sonnwend: ['sun wend'], seewalden: ['see walden'], gerti: ['gerti', 'gerty'], rudi: ['rudy'], toni: ['tony'], niko: ['nico'], jakob: ['jacob'] };
/** Words that sound the same. The recogniser is given only one of each, see sayingGrammar(). */
export const SAME = [['mitte', 'mitty'], ['centre', 'center'], ['tyres', 'tires'], ['metre', 'meter'], ['metres', 'meters'], ['litre', 'liter'], ['colour', 'color'], ['rumour', 'rumor'], ['neighbour', 'neighbor'], ['grey', 'gray'], ['okay', 'ok'], ['to', 'too', 'two'], ['for', 'four'], ['here', 'hear'], ['there', 'their', "they're"], ['your', "you're"], ['no', 'know'], ['new', 'knew'], ['by', 'buy', 'bye'], ['herr', 'her'], ['right', 'write'], ['our', 'hour'], ['sea', 'see'], ['son', 'sun'], ['one', 'won'], ['eight', 'ate'], ['way', 'weigh'], ['wait', 'weight'], ['road', 'rode'], ['brake', 'break'], ['where', 'wear'], ['which', 'witch'], ['week', 'weak'], ['through', 'threw'], ['whether', 'weather'], ['would', 'wood'], ['stairs', 'stares'], ['whose', "who's"], ['mist', 'missed'], ['niko', 'nico'], ['rudi', 'rudy'], ['toni', 'tony'], ['jakob', 'jacob'], ['karl', 'carl'], ['gertie', 'gerty', 'gerti']];
export const NOBODY = ['nobody', 'nothing', 'none', 'neither', 'cannot'];
export const LINK = ['quarter', 'side', 'tower', 'one', 'is', 'are', 'was', 'also', 'now', 'the', 'of', 'with', 'and'], STATES = ['is', 'are', 'with'], QUARTER = ['quarter', 'side'];
/** What is often said in the sayings and stands neither in PHRASES.all nor in CHAT. */
export const TALK = `um uh yeah hi attention everybody everyone anybody somebody people power light lights lamp switch switched plug ready really sure clear sorry great understood course calling listening ahead speaking test keep hang true own yourself myself once too yet same else any anything enough already it'll we'll you'll we've you're who's quarter centre side lift elevator staircase herr frau left right boiler heaters cooker hospital x ray`.split(/\s+/);
const BACK_LATER = [...back(HEARD_LATER), ...back(ALSO)].sort((a, b) => b[0].length - a[0].length);
/** Puts the names back together. later: also those of days two and three. of: the word of an entry, join: what the entries of a name become. */
export function names<T>(words: T[], of: (w: T) => string = (w) => w as string, join: (part: T[], name: string) => T = (_, name) => name as T, later = false) { const out: T[] = []; for (let i = 0; i < words.length;) { const hit = (later ? BACK_LATER : BACK).find(([s]) => s.every((w, k) => i + k < words.length && of(words[i + k]) === w)); out.push(hit ? join(words.slice(i, i + hit[0].length), hit[1]) : words[i]); i += hit ? hit[0].length : 1; } return out; }

/** A word roughly as it sounds, so that spelling does not matter. */
export function sound(word: string) {
  return word.toLowerCase().replace(/[^a-zäöüß]/g, '').replace(/ph/g, 'f').replace(/c[hk]|q|c/g, 'k').replace(/wh/g, 'w').replace(/x/g, 'ks').replace(/z|ß/g, 's').replace(/ö/g, 'o').replace(/ä/g, 'e').replace(/ü/g, 'u').replace(/y/g, 'i').replace(/(.)\1+/g, '$1').replace(/e$/, '');
}
export const STREET = /^(.*?)-?(gasse|straße|strasse|weg|platz)$/, EMPTY = new Set(['the', 'in', 'at', 'on', 'of', 'to', 'and', 'this', 'that']);
export const LETTER = /^(oe|[b-hj-z])$/, OWN_CALL = 'radiobridge', CHANNEL = 'channel', NUMBER_WORD = 'number', NUMBER_FIRST = true, HOW = 'how', ONCE = 'once', MANY = /^(many|total)$/, TONIGHT = /\btonight\b/, TODAY = /\b(today|this evening)\b/;
/** Numbers that count nothing: ages, times, prices. */
export const NO_COUNT = { after: /^(years?|oclock|euros?|pounds?|dollars?|degrees|percent|hours?|minutes?|meters?|metres?|kilometers?|kilometres?|miles?|liters?|litres?)$/, before: /^(past|half|quarter|since|until|till)$/ };
/** "one" that counts nothing: the other one, this one, no one. */
export const PRONOUN = (words: string[], i: number) => words[i] === 'one' && (['the', 'other', 'this', 'that', 'no', 'any', 'which', 'another', 'every', 'each', 'some', 'last', 'next', 'new'].includes(words[i - 1]) || ['of', 'more', 'day', 'moment', 'second', 'minute'].includes(words[i + 1]));
/** The names as the recogniser writes them, for its list of words. */
export const written = (phrase: string, later = false) => phrase.split(' ').reduce((all, w) => all.flatMap((a) => ((later ? HEARD_LATER : HEARD)[w] ?? [w]).map((x) => [...a, x])), [[]] as string[][]).map((a) => a.join(' '));
export const saidStreet = (s: string) => (HEARD[s.toLowerCase()] ? written(s.toLowerCase()) : []), SPELL = SPELT.filter((w) => !/^(alfa|juliett|whisky|callsign)$/.test(w));

const PLAIN = {
  all: ['dispatch this is radio bridge seven', 'this is radio bridge seven', 'radio bridge seven here', 'dispatch', 'over', 'over and out', 'message', 'who', 'what', 'where', 'how many', 'how urgent', 'address', 'number', 'the address is', 'his name is', 'her name is',
    'we need', 'needs', 'need', 'we have', 'it is urgent', "it's urgent", 'urgent', 'urgently', 'urgently needs', 'as soon as possible', 'immediately', 'please hurry', 'quickly please', 'normal', 'normal priority', 'not urgent', 'no rush', 'no hurry', 'there is no hurry', 'some time tonight', 'some time tonight is fine', 'it can wait',
    'in the', 'at the', 'at', 'for the', 'for', 'please', 'and', 'leuchtturm mitte', 'at leuchtturm mitte', 'to leuchtturm mitte', 'at the leuchtturm', 'the leuchtturm', 'one', 'one person', 'this is oscar echo zero', 'from oscar echo',
    'nebelgasse', 'ahornweg', 'birkenweg', 'lindengasse', 'kogelstraße', 'on kogelstraße', 'föhrenkogel', 'at the föhrenkogel'],
  insulin: ['karl moser', 'karl moser seventy eight', 'herr moser', 'mister moser', 'frau moser', 'missus moser', 'the moser family', 'moser', 'karl', 'needs insulin', 'needs one pack of insulin', 'urgently needs insulin', 'one pack of insulin', 'a pack of insulin', 'has run out of insulin', 'insulin for karl moser', 'one pack', 'one box', 'two packs', 'some kind of medicine', 'some medicine', 'seventy eight years old', 'on the ground floor', 'he lives at', 'a lift home'],
  blankets: ['people sleeping at the leuchtturm', 'for the people sleeping at the leuchtturm mitte', 'the people at leuchtturm mitte need blankets', 'for our guests', 'twenty blankets', 'fifteen blankets', 'we need blankets', 'the radio team', 'a family from the housing estate', 'beds', 'a heater'],
  lift: ['sonnwendhof', 'at the sonnwendhof', 'sonnwendhof staircase', 'three residents are stuck in the lift', 'three people are trapped in the elevator', 'residents in the lift', 'to be freed from the lift', 'free them from the lift', 'are stuck in the lift', 'nobody is hurt', 'power for the building', 'the whole building', 'herr petek'],
  oxygen: ['traudl wallner', 'traudl wallner seventy four', 'frau wallner', 'missus wallner', 'herr wallner', 'mister wallner', 'the wallner family', 'seventy four years old', 'two bottles of oxygen', 'three bottles of oxygen', 'oxygen in bottles', 'two bottles', 'needs oxygen', 'some kind of medicine', 'some medicine', 'power for the building', 'at the garden gate'],
  missing: ['hermine kern', 'hermine kern eighty one', 'frau kern', 'missus kern', 'the kern family', 'eighty one years old', 'blue jacket', 'wearing a blue jacket', 'is missing', 'has gone missing', 'we are looking for', 'a search for a missing person', 'last seen at home', 'last seen at', 'one woman', 'a doctor', 'a lift home', 'the daughter'],
  carehome: ['lindenhof care home', 'the lindenhof', 'the lindenhof care home needs', 'care home residents', 'for the residents', 'eight cans of diesel', 'twelve cans of diesel', 'diesel in cans', 'cans of diesel', 'the generator needs diesel', 'for the generator', 'a new generator', 'the care worker', 'the radio team'],
  medicine: ['the pharmacy on stadtplatz', 'from the pharmacy', 'six cool boxes', 'nine cool boxes', 'cool boxes', 'boxes', 'collect and take to the hospital kept cold', 'please collect them and take them to the hospital', 'take them to the hospital', 'to the hospital', 'kept cold', 'the hospital', 'they are at leuchtturm mitte', 'deliver medicines', 'repair a fridge'],
  bus: ['kogelstraße after the second bend', 'on kogelstraße after the second bend', 'after the first bend', 'after the second bend', 'after the third bend', 'people in the bus', 'fourteen people in the bus', 'seventeen people in the bus', 'a bus with fourteen people', 'trees are lying across the road', 'clear the trees and fetch the people', 'please clear the trees', 'fallen trees', 'nobody is hurt', 'fuel for the bus', 'frau sommer the driver', 'an ambulance', 'a school class'],
  farm: ['upper kogelhof', 'at the upper kogelhof', 'lower kogelhof', 'at the lower kogelhof', 'farmer lackner', 'the farmer', 'one generator', 'a generator', 'generator to run off the tractor', 'one generator to run off the tractor', 'for the tractor', 'his tractor', 'a tractor', 'the milking machine', 'the cows', 'a vet', 'the dairy'],
  birth: ['lena berger', 'lena berger twenty nine', 'frau berger', 'missus berger', 'herr berger', 'mister berger', 'the berger family', 'his daughter', 'twenty nine years old', 'is having her baby', 'and her husband', 'with her husband', 'two people', 'a ride to the hospital', 'needs to go to the hospital', 'take her to the hospital', 'to the hospital', 'the yellow house', 'a lift home', 'some kind of medicine', 'some medicine', 'at lindengasse'],
  interpreter: ['a family from poland', 'the family from poland', 'a polish family', 'five people', 'four people', 'someone who speaks polish', 'somebody who speaks polish', 'someone who knows polish', 'speaks polish', 'an interpreter', 'a translator', 'nobody understands them', 'a room for the night', 'a lift home', 'the radio team'],
  cellar: ['sonnwendhof', 'at the sonnwendhof', 'sonnwendhof residents', 'residents of the sonnwendhof', 'twelve residents', 'eighteen residents', 'twelve people', 'eighteen people', 'water in the cellar', 'the water is rising', 'the cellar is flooded', 'the basement is flooded', 'pump the water out of the cellar', 'pump out the cellar', 'the pump has no power', 'a pump', 'nobody in the cellar', 'nobody is hurt', 'drinking water', 'power for the building', 'frau fink', 'lindenhof care home'],
  water: ['sonnwendhof', 'sonnwendhof third floor', 'at the sonnwendhof on the third floor', 'on the third floor of the sonnwendhof', 'residents on the third floor', 'twelve residents', 'twelve people', 'twenty people', 'need drinking water', 'urgently need drinking water', 'drinking water for twelve people', 'have no water', 'without drinking water', 'most of them over seventy', 'four bottles', 'and soon', 'soon please', 'during the day', 'the pump has no power', 'the pump is not working', 'in the cellar of the sonnwendhof', 'the whole building', 'water for a fire'],
};
export const PHRASES = Object.fromEntries(Object.entries(PLAIN).map(([id, list]) => [id, list.flatMap((p) => written(p))]));
/** The most usual words of any talk. Without them Vosk has to press whatever it hears into the words above, and finds an emergency in a chat about supper. */
export const CHAT = `i you he she it we they me him her us them my your his our their mine yours this that these those the a an is am are was were be been being have has had do does did done will would can could shall should may might must
  go goes going went gone come comes coming came get gets getting got make makes made say says said see seen look looks looking hear hears listen stand sit stay stayed give gave take took find found think thought know knew want wanted like liked play playing eat eating drink sleep work working buy bought wait turn put let bring leave start stop help tell ask talk try call run walk
  yes no not don't can't isn't didn't i'm i'll it's that's there's he's she's we're they're okay oh well hello thanks thank good better nice big small new old long short much many more most less all everything nothing something someone nobody every other another very so just only also still again always never often now then here there today tomorrow yesterday morning evening night early late soon before after back away up down in out off on over under
  and or but because if when while than as how what who where why which with without from to of at by for about into through between next last near
  time day week year hour minute life world house home room door window table car road way dog cat child children mum dad friend name hand head water bread tea coffee beer money school book music phone game thing question problem end weather rain sun snow wind garden film train food dinner cake party red blue green black white first half left right`.split(/\s+/);
