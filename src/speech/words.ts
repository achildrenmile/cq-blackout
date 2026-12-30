// German words around the first messages of all twelve cases. Only for recognising, nobody reads them. The English ones: words-en.ts, with the same names.
// The keys of who and what are the ids of the form (REQUESTS in src/story). When a message names several, the first one in the list counts: "das Aggregat braucht Diesel" asks for Diesel.

/** How people say the choices of the form: SAID[case][field][option]. */
import type { Nums, Words } from './understand.ts';
export const SAID: Words['SAID'] = {
  insulin: {
    who: { karl: ['vater', 'papa', 'opa'] },
    what: {
      insulin: ['insulin', 'zuckerspritze', 'insulinspritze'],
      medikamente: ['medikament', 'medikamente', 'medizin', 'tabletten', 'arznei'],
      transport: ['fahrt nach hause', 'heimfahrt', 'transport', 'heimbringen'],
    },
  },
  blankets: {
    who: {
      gaeste: ['leute', 'leuten', 'gäste', 'gästen', 'menschen', 'schlafgäste', 'personen', 'übernachten', 'schlafen'],
      team: ['funkteam', 'funk team', 'team', 'funker'],
      moser: ['familie moser', 'moser', 'familie aus der siedlung', 'familie'],
    },
    what: { decken: ['decken', 'decke', 'wolldecken'], betten: ['betten', 'feldbetten', 'matratzen'], heizung: ['heizgerät', 'heizgeräte', 'heizung', 'ofen'] },
  },
  lift: {
    who: {
      bewohner: ['bewohner', 'bewohnern', 'leute', 'leuten', 'personen', 'menschen', 'nachbarn', 'im lift', 'im aufzug'],
      petek: ['petek', 'herr petek', 'herr peter'],
      haus: ['ganze haus', 'das haus', 'alle im haus'],
    },
    what: {
      befreien: ['befreien', 'befreiung', 'aus dem lift', 'aus dem aufzug', 'herausholen', 'rausholen', 'heraus', 'stecken im lift', 'stecken im aufzug', 'stecken fest', 'sitzen fest', 'steckt fest', 'feststecken', 'stecken geblieben', 'eingeschlossen', 'eingesperrt', 'gefangen', 'lift steckt', 'der lift steckt', 'der aufzug steckt', 'stecken'],
      strom: ['strom', 'strom fürs haus', 'aggregat', 'notstromaggregat'],
      decken: ['decken', 'wolldecken'],
    },
  },
  oxygen: {
    who: { traudl: ['traudl', 'seine frau'] },
    what: {
      sauerstoff: ['sauerstoff', 'sauerstoffflasche', 'sauerstoffflaschen', 'flaschen sauerstoff'],
      strom: ['strom', 'strom fürs haus', 'aggregat', 'notstromaggregat'],
      medikamente: ['medikament', 'medikamente', 'medizin', 'tabletten'],
    },
  },
  missing: {
    who: { hermine: ['hermine', 'die mutter', 'ihre mutter', 'alte frau', 'ältere frau'], tochter: ['die tochter', 'tochter'] },
    what: {
      suche: ['suche', 'suchen', 'gesucht', 'sucht', 'suche nach einem menschen', 'vermisst', 'vermissen', 'abgängig', 'verschwunden', 'weggelaufen', 'verirrt', 'nicht heimgekommen'],
      fahrt: ['fahrt nach hause', 'heimfahrt', 'heimbringen'],
      arzt: ['arzt', 'einen arzt', 'ärztin', 'doktor'],
    },
  },
  carehome: {
    who: {
      bewohner: ['bewohner', 'bewohnern', 'bewohnerinnen', 'alte leute', 'leute', 'senioren', 'heim', 'pflegeheim', 'altersheim'],
      pflegerin: ['pflegerin', 'die pflegerin', 'schwester'],
      team: ['funkteam', 'funk team', 'team', 'funker'],
    },
    what: { diesel: ['diesel', 'dieselkanister', 'kanister', 'treibstoff', 'sprit'], aggregat: ['aggregat', 'notstromaggregat', 'neues aggregat'], decken: ['decken', 'wolldecken'] },
  },
  medicine: {
    who: { apotheke: ['apotheke', 'apothekerin', 'apotheker'], krankenhaus: ['für das krankenhaus', 'das krankenhaus braucht', 'krankenhaus braucht'], gaeste: ['leute', 'gäste', 'menschen'] },
    what: {
      transport: ['ins krankenhaus', 'in das krankenhaus', 'zum krankenhaus', 'fürs krankenhaus', 'kühltransport', 'transport', 'transportieren', 'abholen', 'abgeholt', 'holen', 'wegbringen'],
      kuehlschrank: ['kühlschrank', 'kühlschrank reparieren', 'reparieren'],
      medikamente: ['medikamente liefern', 'medikamente bringen', 'medikamente schicken', 'brauchen medikamente'],
    },
  },
  bus: {
    who: {
      fahrgaeste: ['leute', 'leuten', 'fahrgäste', 'fahrgästen', 'passagiere', 'passagieren', 'personen', 'menschen', 'insassen', 'im bus'],
      kinder: ['schulklasse', 'schulkinder', 'schüler'],
      sommer: ['frau sommer', 'sommer', 'fahrerin', 'busfahrerin'],
    },
    what: {
      raeumen: ['bäume', 'baum', 'bäumen', 'wegräumen', 'räumen', 'geräumt', 'freimachen', 'frei machen', 'freiräumen', 'wegschneiden', 'umgestürzte bäume'],
      treibstoff: ['treibstoff', 'sprit', 'diesel', 'benzin'],
      rettung: ['rettungswagen', 'rettung', 'krankenwagen', 'sanitäter'],
    },
  },
  farm: {
    who: { lackner: ['lackner', 'bauer lackner', 'bauern lackner', 'lechner', 'luckner', 'bauer', 'bauern', 'landwirt'], molkerei: ['molkerei'], team: ['funkteam', 'funk team', 'team', 'funker'] },
    what: { aggregat: ['aggregat', 'aggregate', 'notstromaggregat', 'generator'], tierarzt: ['tierarzt', 'tierärztin'], traktor: ['traktor', 'traktoren'] },
  },
  birth: {
    who: { lena: ['lena', 'die tochter', 'seine tochter', 'tochter', 'schwangere', 'schwangere frau', 'werdende mutter'] },
    what: {
      krankenhaus: ['fahrt ins krankenhaus', 'ins krankenhaus', 'krankenhaus', 'spital', 'entbindung', 'geburt', 'wehen', 'bekommt ihr kind', 'kriegt ihr kind', 'bekommt ein kind', 'kriegt ein kind', 'baby'],
      heim: ['fahrt nach hause', 'heimfahrt', 'heimbringen', 'nach hause'],
      medikamente: ['medikament', 'medikamente', 'medizin', 'tabletten'],
    },
  },
  interpreter: {
    who: { familie: ['familie aus polen', 'familie', 'polnische familie', 'leute', 'leuten', 'gäste', 'gästen', 'menschen', 'personen', 'urlauber', 'touristen'], jakob: ['jakob'], team: ['funkteam', 'funk team', 'team', 'funker'] },
    what: { zimmer: ['zimmer für die nacht', 'zimmer', 'hotelzimmer', 'unterkunft', 'quartier'], heim: ['fahrt nach hause', 'heimfahrt', 'heimbringen'], sprache: ['polnisch', 'dolmetscher', 'dolmetscherin', 'übersetzer', 'übersetzerin', 'übersetzen'] },
  },
  cellar: {
    who: { bewohner: ['bewohner', 'bewohnern', 'leute', 'leuten', 'personen', 'menschen', 'nachbarn', 'im haus'], fink: ['frau fink', 'fink'], team: ['funkteam', 'funk team', 'team', 'funker'] },
    what: {
      pumpen: ['wasser aus dem keller', 'wasser im keller', 'keller', 'auspumpen', 'abpumpen', 'pumpen', 'pumpe', 'überschwemmt', 'überflutet', 'unter wasser', 'hochwasser'],
      trinkwasser: ['trinkwasser', 'wasser zum trinken'],
      strom: ['strom', 'strom fürs haus', 'aggregat', 'notstromaggregat'],
    },
  },
  // day two
  water: {
    who: { stock: ['bewohner', 'bewohnern', 'leute', 'leuten', 'personen', 'menschen', 'nachbarn', 'dritter stock', 'dritten stock'], haus: ['das ganze haus', 'ganze haus', 'ganzes haus', 'alle im haus'], petek: ['herr petek', 'herrn petek', 'petek'] },
    what: { loesch: ['löschwasser', 'wasser zum löschen'], wasser: ['trinkwasser', 'wasser zum trinken', 'was zum trinken', 'etwas zu trinken', 'wasser'], pumpe: ['neue pumpe', 'pumpe'] },
  },
};
/** What counts in one message only. Herr Petek says "und zwar bald", over seventy are the years, and four are the bottles they have left. */
export const OWN: Words['OWN'] = {
  water: {
    urgent: ['bald', 'so bald wie möglich'], calm: ['nicht so bald', 'im lauf des tages', 'im laufe des tages', 'irgendwann heute'], before: /^über$/, after: /^(flaschen?|kübel|stock|stöcke|stockwerke?)$/,
    inside: { 'Sonnwendhof, dritter Stock': { of: 'Sonnwendhof', at: ['dritter stock', 'dritten stock', 'dritte stock', 'drittes stockwerk', 'dritten stockwerk'] }, 'Sonnwendhof, Keller': { of: 'Sonnwendhof', at: ['keller'] } },
  },
};
/** Cases with a family: its name, and which words beside it say who of them is meant. The name alone can be any of them. */
export const FAMILY: Words['FAMILY'] = {
  insulin: { name: 'moser', first: 'karl', ids: { karl: ['karl', 'herr', 'herrn', 'vater', 'papa', 'opa'], familie: ['familie'], moser: ['frau', 'tochter'] } },
  oxygen: { name: 'wallner', first: 'traudl', ids: { traudl: ['traudl', 'frau', 'gattin'], wallner: ['herr', 'herrn'], familie: ['familie'] } },
  missing: { name: 'kern', first: 'hermine', ids: { hermine: ['hermine', 'mutter', 'mama', 'oma'], tochter: ['tochter'], familie: ['familie'] } },
  birth: { name: 'berger', first: 'lena', ids: { lena: ['lena', 'frau', 'tochter'], berger: ['herr', 'herrn', 'vater', 'opa'], familie: ['familie'] } },
};
/** Places without a number, by the label of the form. */
export const PLACES: Words['PLACES'] = {
  'Leuchtturm Mitte': ['leuchtturm mitte', 'leuchtturm'], 'Föhrenkogel': ['föhrenkogel', 'föhren kochel'], 'Pflegeheim Lindenhof': ['lindenhof', 'pflegeheim lindenhof', 'pflegeheim'],
  'Apotheke am Stadtplatz': ['apotheke am stadtplatz', 'apotheke', 'stadtplatz'], 'Krankenhaus': ['krankenhaus', 'spital'], 'Sonnwendhof': ['sonnwendhof', 'sonn wend hof', 'sonnen hof'],
};
const HILL = ['ersten', 'zweiten', 'dritten', 'vierten', 'fünften'], NTH = { erste: 1, ersten: 1, erster: 1, zweite: 2, zweiten: 2, zweiter: 2, dritte: 3, dritten: 3, dritter: 3, vierte: 4, vierten: 4, vierter: 4, fünfte: 5, fünften: 5, fünfter: 5 };
/** Places of which there are several, and the word that says which. label(which) is written like the option of the form; without that word it is no address. */
export const SEVERAL: Words['SEVERAL'] = [
  { like: /Stiege \d/, heads: ['stiege', 'stiegen', 'stiegenhaus'], which: NTH, number: 'always', label: (n) => `Sonnwendhof, Stiege ${n}` },
  { like: /Kehre/, heads: ['kehre', 'kehren', 'kurve'], which: NTH, number: true, label: (n) => (HILL[+n - 1] ? `Kogelstraße, nach der ${HILL[+n - 1]} Kehre` : null) },
  { like: /Kogelhof/, heads: ['kogelhof', 'kochelhof'], loose: true, which: { oberer: 'Oberer', oberen: 'Oberer', obere: 'Oberer', oberem: 'Oberer', oben: 'Oberer', unterer: 'Unterer', unteren: 'Unterer', untere: 'Unterer', unterem: 'Unterer', unten: 'Unterer' }, label: (w) => `${w} Kogelhof` },
];
export const URGENT = ['dringend', 'dringende', 'dringender', 'dringendst', 'dringlich', 'eilig', 'eilt', 'sofort', 'schnell', 'schnellstens', 'rasch', 'pressiert', 'gschwind', 'notfall', 'ehestens'];
export const CALM = ['normal', 'im lauf der nacht', 'im laufe der nacht', 'hat zeit', 'keine eile', 'nicht so schnell', 'morgen reicht'];
export const NOT = ['nicht', 'net', 'ned', 'kein', 'keine', 'weniger'];
/** Between "nicht" and "dringend". With any other word "nicht" belongs to something else: der Bus kommt nicht weiter, schnell! */
export const VERY = ['so', 'sehr', 'ganz', 'besonders', 'unbedingt', 'allzu', 'mehr'];
/** What is counted: a number in front of one of these is the answer to "Wie viele?". */
export const UNITS = ['packung', 'packungen', 'packerl', 'schachtel', 'schachteln', 'stück', 'person', 'personen', 'mann', 'mal', 'dose', 'dosen', 'ampulle', 'ampullen', 'decke', 'decken', 'betten', 'leute', 'leuten', 'insulin',
  'flasche', 'flaschen', 'sauerstoffflaschen', 'kanister', 'kanistern', 'boxen', 'kühlboxen', 'kühlbox', 'bewohner', 'bewohnern', 'fahrgäste', 'fahrgästen', 'passagiere', 'menschen', 'aggregat', 'aggregate', 'generator'];
/** "eine" is a number only in front of these. Elsewhere it is an article: eine Frau braucht zwei Flaschen. */
export const ONE_OF: Words['ONE_OF'] = { insulin: UNITS, missing: ['person', 'frau', 'mensch', 'menschen', 'dame', 'mal'], oxygen: ['flasche', 'sauerstoffflasche'], carehome: ['kanister'], medicine: ['kühlbox', 'box'], blankets: ['decke'], lift: ['person', 'bewohner', 'mann', 'frau'], bus: ['person', 'mann'], farm: ['aggregat', 'notstromaggregat', 'generator', 'gerät', 'stück'], birth: ['person', 'frau'], interpreter: ['person'], cellar: ['person', 'bewohner'] };
export const ARTICLES: Words['ARTICLES'] = { ein: 1, eine: 1, einen: 1, einer: 1, einem: 1, a: 1 };
/** Letters spelt on the radio. A number among them belongs to a callsign and answers nothing. */
export const SPELT = ['alfa', 'alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrott', 'foxtrot', 'golf', 'hotel', 'india', 'juliett', 'kilo', 'lima', 'mike', 'november', 'oscar', 'oskar', 'papa', 'quebec', 'romeo', 'sierra', 'tango', 'uniform', 'victor', 'viktor', 'whiskey', 'whisky', 'yankee', 'zulu',
  'anton', 'berta', 'cäsar', 'dora', 'emil', 'friedrich', 'gustav', 'heinrich', 'ida', 'julius', 'konrad', 'ludwig', 'martha', 'nordpol', 'otto', 'paula', 'quelle', 'richard', 'samuel', 'siegfried', 'theodor', 'ulrich', 'wilhelm', 'xaver', 'ypsilon', 'zeppelin', 'strich', 'portabel', 'rufzeichen'];

const ONES = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const TENS = { zwanzig: 20, dreißig: 30, vierzig: 40, fünfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 };
/** Number words from 0 to 99, with those that are usual on the radio and in Austria. */
export const NUMBERS = new Map<string, number>([...ONES.map((w, i): [string, number] => [w, i]), ['zwo', 2], ['fünnef', 5], ['fuffzehn', 15], ['fuchzehn', 15], ['fuffzig', 50], ['fuchzig', 50]]);
for (const [w, n] of Object.entries(TENS)) { NUMBERS.set(w, n); ONES.slice(1, 10).forEach((o, i) => NUMBERS.set(`${o === 'eins' ? 'ein' : o}und${w}`, n + i + 1)); NUMBERS.set(`zwound${w}`, n + 2); }

/** What Vosk may expect in every message, and then in each one. Whole phrases, because it learns from them which word follows which. The wrong answers are in it too (SAID), else it could only hear the right one. */
export const PHRASES: Words['PHRASES'] = {
  all: ['leitstelle von funk brücke sieben', 'hier funk brücke sieben', 'leitstelle hier ist funk brücke sieben', 'da ist die funk brücke sieben', 'kommen', 'ende', 'meldung', 'wer', 'was', 'wo', 'wie viele', 'wie dringend', 'adresse', 'nummer', 'hausnummer',
    'wir brauchen', 'brauchen', 'braucht', 'wir haben', 'es ist dringend', 'dringend', 'so schnell wie möglich', 'sofort', 'es eilt', 'ganz schnell', 'bitte schnell', 'eilig', 'normal', 'nicht dringend', 'nicht eilig', 'im lauf der nacht', 'im lauf der nacht reicht', 'hat zeit', 'keine eile', 'heute noch', 'noch heute abend',
    'in der', 'im', 'am', 'für den', 'für die', 'für', 'bitte', 'und', 'leuchtturm mitte', 'zum leuchtturm', 'im leuchtturm mitte', 'eins', 'eine person', 'hier ist oscar echo null', 'von oscar echo'],
  insulin: ['karl moser', 'moser karl', 'herr moser', 'herr karl moser', 'frau moser', 'familie moser', 'der vater', 'achtundsiebzig jahre alt', 'moser', 'karl', 'braucht insulin', 'braucht eine packung insulin', 'braucht dringend eine packung insulin', 'eine packung insulin', 'hat kein insulin mehr', 'eine packung', 'ein mal', 'eine schachtel', 'zwei packungen', 'ein medikament', 'irgendein medikament', 'im erdgeschoss', 'er wohnt in der'],
  blankets: ['für die leute die im leuchtturm mitte schlafen', 'leute die im leuchtturm schlafen', 'für die leute im leuchtturm mitte', 'für unsere gäste', 'zwanzig decken', 'fünfzehn decken', 'wir brauchen decken', 'decken insgesamt', 'zwanzig stück', 'für das funk team'],
  lift: ['sonn wend hof stiege', 'im sonn wend hof', 'sonnen hof stiege', 'drei leute stecken im lift', 'drei bewohner stecken im lift fest', 'drei personen', 'bewohner im lift', 'aus dem lift befreien', 'sitzen im lift fest', 'im lift eingeschlossen', 'im aufzug', 'niemand verletzt', 'strom fürs haus', 'das ganze haus'],
  oxygen: ['traudl wallner', 'die traudl wallner', 'frau wallner', 'herr wallner', 'familie wallner', 'vierundsiebzig jahre alt', 'zwei flaschen sauerstoff', 'drei flaschen sauerstoff', 'sauerstoff in flaschen', 'zwei flaschen', 'braucht sauerstoff', 'irgendein medikament', 'strom fürs haus', 'beim gartentor'],
  missing: ['hermine kern', 'die hermine kern', 'frau kern', 'familie kern', 'einundachtzig jahre alt', 'blaue jacke', 'mit einer blauen jacke', 'wird vermisst', 'wir suchen', 'suche nach einem menschen', 'zuletzt daheim', 'zuletzt gesehen', 'eine frau', 'einen arzt', 'zu fuß unterwegs'],
  carehome: ['pflegeheim linden hof', 'im linden hof', 'das pflegeheim linden hof braucht', 'bewohner vom pflegeheim', 'für die bewohner', 'acht kanister diesel', 'zwölf kanister diesel', 'diesel in kanistern', 'kanister diesel', 'das aggregat braucht diesel', 'für das aggregat', 'ein neues aggregat', 'die pflegerin', 'das funk team'],
  medicine: ['die apotheke am stadtplatz', 'apotheke am stadtplatz', 'von der apotheke', 'sechs kühl boxen', 'neun kühl boxen', 'kühl boxen', 'boxen', 'abholen und kühl ins krankenhaus bringen', 'ins krankenhaus bringen', 'ins krankenhaus', 'bitte abholen', 'im leuchtturm mitte abholen', 'sie stehen im leuchtturm mitte', 'medikamente liefern', 'den kühlschrank reparieren'],
  bus: ['kochel straße nach der zweiten kehre', 'auf der kochel straße', 'nach der ersten kehre', 'nach der zweiten kehre', 'nach der dritten kehre', 'leute im bus', 'vierzehn leute im bus', 'siebzehn leute im bus', 'ein bus mit vierzehn leuten', 'bäume liegen auf der straße', 'bäume wegräumen und leute holen', 'die bäume wegräumen', 'umgestürzte bäume', 'niemand verletzt', 'treibstoff für den bus', 'frau sommer die fahrerin', 'am föhren kochel'],
  farm: ['oberer kochel hof', 'am oberen kochel hof', 'unterer kochel hof', 'am unteren kochel hof', 'bauer lechner', 'der bauer', 'bauer luckner', 'ein aggregat', 'ein aggregat zum anhängen', 'aggregat zum anhängen an den traktor', 'an den traktor', 'für den traktor', 'einen traktor', 'die melkmaschine steht', 'die kühe', 'kann nicht melken', 'einen tierarzt', 'am föhren kochel'],
  birth: ['lena berger', 'die lena berger', 'frau berger', 'herr berger', 'familie berger', 'seine tochter', 'neunundzwanzig jahre alt', 'bekommt ihr kind', 'kriegt ihr kind', 'ihr mann', 'mit ihrem mann', 'zwei leute', 'zwei personen', 'fahrt ins krankenhaus', 'muss ins krankenhaus', 'ins krankenhaus bringen', 'das gelbe haus', 'fahrt nach hause', 'irgendein medikament'],
  interpreter: ['eine familie aus polen', 'die familie aus polen', 'eine polnische familie', 'fünf leute', 'vier leute', 'fünf personen', 'vier personen', 'jemand der polnisch spricht', 'jemanden der polnisch spricht', 'jemand der polnisch kann', 'jemanden der polnisch kann', 'spricht polnisch', 'zum übersetzen', 'einen dolmetscher', 'eine dolmetscherin', 'niemand versteht sie', 'ein zimmer für die nacht', 'fahrt nach hause', 'das funk team'],
  cellar: ['sonn wend hof', 'im sonn wend hof', 'im keller vom sonn wend hof', 'bewohner vom sonn wend hof', 'zwölf bewohner', 'achtzehn bewohner', 'zwölf leute', 'achtzehn leute', 'wasser im keller', 'das wasser steigt', 'der keller steht unter wasser', 'wasser aus dem keller pumpen', 'den keller auspumpen', 'die pumpe hat keinen strom', 'eine pumpe', 'niemand im keller', 'niemand verletzt', 'strom fürs haus', 'frau fink', 'das pflegeheim linden hof'],
  water: ['sonn wend hof', 'sonn wend hof dritter stock', 'im sonn wend hof im dritten stock', 'im dritten stock vom sonn wend hof', 'die bewohner im dritten stock', 'bewohner im dritten stock', 'zwölf bewohner', 'zwölf leute', 'zwölf personen', 'zwanzig leute', 'brauchen trinkwasser', 'brauchen dringend trinkwasser', 'trinkwasser für zwölf leute', 'haben kein wasser', 'kein trinkwasser mehr', 'die meisten über siebzig', 'vier flaschen', 'und zwar bald', 'so bald wie möglich', 'im lauf des tages', 'die pumpe hat keinen strom', 'die pumpe geht nicht', 'im keller vom sonn wend hof', 'das ganze haus', 'ganz oben', 'löschwasser'],
};
/** The most usual words of any talk. Without them Vosk has to press whatever it hears into the words above, and finds an emergency in a chat about supper. */
export const CHAT = `ich du er sie es wir ihr mich dich sich uns mir dir ihm ihn ihnen mein meine dein deine sein seine unser unsere das dass die der den dem des ein eine einen ist bin bist sind war waren wird werden wurde hat habe haben hast hatte kann können könnte muss müssen soll will wollen möchte darf mag weiß wissen gibt geht gehen ging kommt kommen kam macht machen gemacht sagt sagen gesagt sieht sehen schau schauen hör hören stehen steht liegt sitzt bleibt bleiben fahren fährt nehmen nimmt geben finden glaube glaub denke denken heißt spielen essen trinken schlafen arbeiten kaufen warten wart
  ja nein doch also na äh ähm hallo danke gut besser schön groß klein neu alt lang kurz viel viele mehr wenig weniger alles nichts etwas jemand niemand man alle andere anderen ganz sehr so nur auch noch schon wieder immer nie oft jetzt dann heute morgen gestern abend früh spät später bald vorher nachher hier da dort oben unten draußen drinnen hinein hinaus herein heim zurück weg los
  nicht kein keine aber oder weil wenn als ob wie was wer wo warum wann wohin damit davon dazu darum mit ohne bei von zu zum zur nach vor über unter an auf aus durch gegen um bis seit während zwischen neben
  zeit tag nacht woche jahr stunde minute uhr leben welt land stadt haus wohnung zimmer tür fenster tisch auto straße weg hund katze kind kinder mama papa oma opa freund name hand kopf wasser brot kaffee bier geld arbeit schule buch musik telefon spiel ding sache frage problem ende anfang wetter regen sonne schnee wind berg wald garten farbe rot blau grün schwarz weiß erste letzte nächste halb`.split(/\s+/);

/** A word roughly as it sounds, so that spelling does not matter: Mooser, Mosa, Moser; Insulien, Insulin. An r behind a vowel and the e of a last syllable are hardly spoken in German. */
export function sound(word: string) {
  return word.toLowerCase().replace(/[^a-zäöüß]/g, '')
    .replace(/ph|v|w/g, 'f').replace(/sch/g, 'S').replace(/c[hk]|q|c/g, 'k').replace(/tz|z/g, 's').replace(/ß/g, 's').replace(/ä/g, 'e').replace(/ö/g, 'e').replace(/ü|y/g, 'i').replace(/ie/g, 'i').replace(/ai|ei/g, 'A')
    .replace(/([aeiouA])h/g, '$1').replace(/er$/, 'a').replace(/([aeiouA])r(?=[^aeiouA]|$)/g, '$1').replace(/e(?=[lnm]$)/, '').replace(/dt/g, 't').replace(/d/g, 't').replace(/b/g, 'p').replace(/g/g, 'k').replace(/(.)\1+/g, '$1');
}
/** What a street ends with, and what is no name in front of it. */
export const STREET = /^(.*?)-?(gasse|gassen|kasse|gase|straße|strasse|weg|platz|steig|steg)$/, EMPTY = new Set(['der', 'die', 'das', 'den', 'dem', 'in', 'einer', 'eine', 'diese', 'dieser', 'und']);
/** Puts names together that the recogniser writes in other words. German needs none. */
/** Names that the dictionary of the recogniser lacks, and what it is given instead: one list for all sayings of days two and three, so that everywhere else the name can be written as it is. Guesses that no recogniser has checked yet. Day one hears nothing of it. */
const HEARD_LATER: Record<string, string> = { petek: 'peter', kofler: 'kobler', ploner: 'bohner', brandstätter: 'brand städter', stromberger: 'strom berger', sonnwendhof: 'sonn wend hof' };
/** What else it has made of a name in clips with invented voices. Understood, but not offered: of two for one name it is only half sure of each. */
const ALSO: Record<string, string> = { ploner: 'blau na' };
const BACK_LATER = [...Object.entries(HEARD_LATER), ...Object.entries(ALSO)].map(([name, said]): [string[], string] => [said.split(' '), name]);
export function names<T>(words: T[], of: (w: T) => string = (w) => w as string, join: (part: T[], name: string) => T = (_, name) => name as T, later = false) {
  if (!later) return words; const out: T[] = [];
  for (let i = 0; i < words.length;) { const hit = BACK_LATER.find(([s]) => s.every((w, k) => i + k < words.length && of(words[i + k]) === w)); out.push(hit ? join(words.slice(i, i + hit[0].length), hit[1]) : words[i]); i += hit ? hit[0].length : 1; }
  return out;
}
export const written = (phrase: string, later = false) => [later ? phrase.split(' ').map((w) => HEARD_LATER[w] ?? w).join(' ') : phrase];
/** Words that sound the same. The recogniser is given only one of each, see sayingGrammar(). */
export const SAME = [['im', 'ihm'], ['das', 'dass'], ['seit', 'seid'], ['wieder', 'wider'], ['man', 'mann'], ['war', 'wahr'], ['mehr', 'meer'], ['statt', 'stadt'], ['ist', 'isst'], ['viel', 'fiel'], ['läute', 'leute'], ['mal', 'mahl'], ['niko', 'nico'], ['rudi', 'rudy'], ['toni', 'tony'], ['jakob', 'jacob']];
export const NOBODY = ['nein', 'nichts', 'niemand', 'niemals', 'keinem', 'keines'];
export const LINK = ['viertel', 'turm', 'ist', 'is', 'sind', 'san', 'war', 'auch', 'jetzt', 'schon', 'der', 'die', 'das', 'den', 'dem', 'von', 'mit', 'und'], STATES = ['ist', 'is', 'sind', 'san', 'mit'], QUARTER = ['viertel', 'stadt'];
/** What is often said in the sayings of days two and three and stands neither in PHRASES.all nor in CHAT. Only for them: day one expects what it always did. */
export const TALK = `achtung strom licht lampe lampen bereit fertig leute personen alle ab beim vom ins raus drauf drin dran weit weiter weiße klar sicher genau okay passt eh is hab ned servus grüß gott einmal zuerst gleich keiner verstanden gehört gesehen selber selbst wirklich stimmt hört hörst höre hör ruft rufen melden melde sag schaut schau siehst komm geh fahr halt nimm mach brauch brennt steckt stecken einschalten ausschalten abschalten aufdrehen abdrehen schaltet herr frau jakob rudi toni niko vera petek lift aufzug stiege viertel links rechts super leider ahnung danke funk gerät x ray`.split(/\s+/);
/** ein und vierzig -> einundvierzig */
export function compose(words: string[], nums: Nums) {
  for (let i = 0; i + 2 < words.length; i++) if (words[i + 1] === 'und' && nums[i + 2]! >= 20 && nums[i + 2]! % 10 === 0) { const one = ARTICLES[words[i]] ?? nums[i]!; if (one > 0 && one < 10) { nums[i] = nums[i + 2]! + one; nums[i + 1] = nums[i + 2] = undefined; words[i + 1] = words[i + 2] = '·'; } }
}
/** Behind a number these say that it is no house number. */
export const MEASURES = ['packung', 'packungen', 'packerl', 'schachtel', 'schachteln', 'flasche', 'flaschen', 'kanister', 'kühlboxen', 'decken', 'personen'];
export const LETTER = /^(oe|[b-zäöü])$/, OWN_CALL = 'funkbrücke', CHANNEL = 'kanal', NUMBER_WORD = 'nummer', NUMBER_FIRST = false, HOW = 'wie', ONCE = 'einmal', MANY = /^(wieviele?|viele|anzahl)$/, SOON: string[] = [], TONIGHT = /\b(heute nacht|noch heute nacht)\b/, TODAY = /\b(heute noch|noch heute)\b/;
/** Numbers that count nothing: ages, times, prices. */
export const NO_COUNT = { after: /^(jahre?|uhr|euro|grad|prozent|stunden?|minuten?|meter|kilometer|liter)$/, before: /^(um|halb|viertel)$/ };
export const PRONOUN = () => false;
/** For the list of words that Vosk expects: numbers, a street in parts, the radio alphabet. */
export const SPOKEN = [...NUMBERS.keys()].filter((w) => !/^(fünnef|fuchz|fuffz|zwound)/.test(w)), saidStreet = (s: string) => [s.toLowerCase().replace(/(gasse|straße|weg|platz|steig|steg)$/, ' $1')], SPELL = SPELT.filter((w) => !/^(alfa|foxtrot|oskar|viktor|whisky)$/.test(w));
