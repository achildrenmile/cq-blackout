// German words around the one message that can be spoken so far. Only for recognising, nobody reads them. No English: the test speaks German only.

/** How people say the choices of the form. Keys: case, field, id of the option. */
export const SAID = {
  insulin: {
    what: {
      insulin: ['insulin', 'zuckerspritze', 'insulinspritze'],
      medikamente: ['medikament', 'medikamente', 'medizin', 'tabletten', 'arznei'],
      transport: ['fahrt nach hause', 'heimfahrt', 'transport', 'heimbringen'],
    },
  },
};
/** The family name of the case, and what in front of or behind it says which of them is meant. */
export const WHO = {
  insulin: { name: 'moser', first: 'karl', ids: { karl: ['karl', 'herr', 'herrn', 'vater', 'papa', 'opa'], familie: ['familie'], moser: ['frau', 'tochter'] } },
};
export const URGENT = ['dringend', 'dringende', 'dringender', 'dringendst', 'dringlich', 'eilig', 'eilt', 'sofort', 'schnell', 'schnellstens', 'rasch', 'pressiert', 'gschwind', 'notfall', 'ehestens'];
export const CALM = ['normal', 'im lauf der nacht', 'im laufe der nacht', 'hat zeit', 'keine eile', 'nicht so schnell', 'morgen reicht'];
export const NOT = ['nicht', 'net', 'ned', 'kein', 'keine', 'weniger'];
/** What is counted. */
export const UNITS = ['packung', 'packungen', 'packerl', 'schachtel', 'schachteln', 'stück', 'person', 'personen', 'mann', 'mal', 'dose', 'dosen', 'ampulle', 'ampullen', 'decke', 'decken', 'leute', 'insulin'];
export const ARTICLES = { ein: 1, eine: 1, einen: 1, einer: 1, einem: 1, a: 1 };

const ONES = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const TENS = { zwanzig: 20, dreißig: 30, vierzig: 40, fünfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 };
/** Number words from 0 to 99, with those that are usual on the radio and in Austria. */
export const NUMBERS = new Map([...ONES.map((w, i) => [w, i]), ['zwo', 2], ['fünnef', 5], ['fuffzehn', 15], ['fuchzehn', 15], ['fuffzig', 50], ['fuchzig', 50]]);
for (const [w, n] of Object.entries(TENS)) { NUMBERS.set(w, n); ONES.slice(1, 10).forEach((o, i) => NUMBERS.set(`${o === 'eins' ? 'ein' : o}und${w}`, n + i + 1)); NUMBERS.set(`zwound${w}`, n + 2); }

/** Whole phrases for a recogniser that wants to know what may come. The wrong answers are in it too, else it could only hear the right one. */
export const PHRASES = [
  'leitstelle von funk brücke sieben', 'hier funk brücke sieben', 'leitstelle hier ist funk brücke sieben', 'kommen', 'ende', 'meldung', 'wer', 'was', 'wo', 'wie viele', 'wie dringend', 'adresse', 'nummer', 'hausnummer',
  'karl moser', 'moser karl', 'herr moser', 'herr karl moser', 'frau moser', 'familie moser', 'der vater', 'achtundsiebzig jahre alt', 'moser', 'karl',
  'braucht insulin', 'braucht eine packung insulin', 'braucht dringend eine packung insulin', 'eine packung insulin', 'wir brauchen', 'hat kein insulin mehr', 'eine packung', 'eine person', 'ein mal', 'eine schachtel', 'zwei packungen', 'ein medikament', 'irgendein medikament', 'medikamente', 'eine fahrt nach hause',
  'es ist dringend', 'dringend', 'so schnell wie möglich', 'sofort', 'es eilt', 'ganz schnell', 'eilig', 'normal', 'nicht dringend', 'nicht eilig', 'im lauf der nacht', 'im lauf der nacht reicht', 'heute noch', 'noch heute abend', 'im erdgeschoss',
  'in der', 'für den', 'für', 'bitte', 'und', 'er wohnt in der', 'leuchtturm mitte', 'zum leuchtturm', '[unk]',
];
