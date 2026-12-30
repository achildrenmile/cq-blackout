// Day two, afternoon: how people say what has to be said there, see day2-midday.ts for how to write it. The ids begin with d2a-
// An option that no window offers (`unclear`) is never a choice, it leads to the question. It stands first and catches what would otherwise count as something else.
// Names stand here as they are; what the recogniser is given instead: HEARD_LATER in words.ts and words-en.ts.
import type { Sayings } from '../understand.ts';

/** Somebody is given the word. Tight phrases: "Brandstätter bitte, Kofler warten" names two, and only one of them has it. */
const turnDe = (names: string[], before: string[]) => names.flatMap((n) => [...['bitte', 'kommen', 'zuerst', 'dran', 'ist dran', 'is dran', 'sie sind dran', 'du bist dran', 'von funk brücke'].map((w) => `${n} ${w}`), ...['zuerst', 'jetzt', 'jetzt redet'].flatMap((w) => [`${w} ${n}`, ...before.map((b) => `${w} ${b} ${n}`)])]);
const turnEn = (names: string[], before: string[]) => names.flatMap((n) => [...['go ahead', 'please', 'come in', 'first', 'you go', 'your turn', "it's your turn", 'is next', 'this is radio bridge'].map((w) => `${n} ${w}`), `now ${n}`, ...before.map((b) => `now ${b} ${n}`)]);
/** Two at once, or somebody who shall wait. */
const pairs = (names: string[], and: string[]) => names.flatMap((a) => names.filter((b) => b !== a).flatMap((b) => and.map((w) => `${a} ${w} ${b}`)));
const WHO_DE = ['kofler', 'polizei', 'brandstätter', 'feuerwehr', 'toni'], WHO_EN = ['kofler', 'police', 'brandstätter', 'fire brigade', 'toni'];
const join = (names: string[], things: string[]) => names.flatMap((n) => things.map((t) => `${n} + ${t}`));

export const SAYINGS: Sayings = {
  /** Three speak at once: whose turn is it? */
  'd2a-word': {
    parts: { choice: {
      '?': { de: ['? und', ...WHO_DE.flatMap((n) => [`${n} ?`, `${n} bitte ?`])], en: ['? and', ...WHO_EN.flatMap((n) => [`${n} ?`, `${n} please ?`])] },
      unclear: { de: [...pairs(WHO_DE, ['und', 'und die', 'und der', 'und frau']), ...WHO_DE.map((n) => `${n} bitte warten`)], en: [...pairs(WHO_EN, ['and', 'and the', 'and frau']), ...WHO_EN.map((n) => `${n} please wait`)] },
      'word:kofler': { de: turnDe(['kofler', 'polizei'], ['die', 'frau', 'die frau']), en: turnEn(['kofler', 'police'], ['frau', 'the', 'miss']) },
      'word:boss': { de: turnDe(['brandstätter', 'feuerwehr', 'winde', 'seilwinde'], ['der', 'die', 'herr', 'der mit der']), en: turnEn(['brandstätter', 'fire brigade', 'fire service', 'winch'], ['herr', 'the', 'the one with the']) },
      'word:toni': { de: [...turnDe(['toni', 'suppe', 'suppen'], ['der', 'die', 'der mit der']), 'der mit der suppe', 'suppe gesagt'], en: [...turnEn(['toni', 'soup'], ['the', 'the one with the']), 'the one with the soup', 'soup man'] },
    } },
    words: {
      de: ['frau kofler', 'der mit der suppe', 'der mit der winde', 'alle anderen pause', 'alle anderen warten', 'einer nach dem anderen', 'der nächste bitte', 'ruhe am funk', 'bitte warten', 'warten', 'noch nicht', 'alle bitte', 'danke', 'niko'],
      en: ['frau kofler', 'the one with the soup', 'the one with the winch', 'everybody else wait', 'one at a time', 'next please', 'quiet please', 'please wait', 'wait', 'not yet', 'everybody', 'thank you', 'niko'],
    },
  },
  /** Who helps with the van at the school? A name alone is no job. In the window after Toni has tried only "boss" is left. */
  'd2a-winch': {
    parts: { choice: {
      boss: {
        de: [...join(['brandstätter', 'feuerwehr'], ['schule', 'seilwinde', 'winde', 'lieferwagen', 'wagen', 'wegziehen']), ...join(['seilwinde', 'winde'], ['schule', 'lieferwagen', 'wagen']), 'brandstätter für kofler', 'brandstätter hilf'],
        en: [...join(['brandstätter', 'fire brigade', 'fire service'], ['school', 'winch', 'van']), 'winch + school', 'winch + van', 'brandstätter for kofler', 'brandstätter help', 'brandstätter please help'],
      },
      toni: { de: [...join(['toni'], ['schule', 'lieferwagen', 'wagen', 'schieben', 'seilwinde', 'winde']), 'toni für kofler', 'toni schieb', 'toni hilf'], en: [...join(['toni'], ['school', 'van', 'push', 'winch']), 'toni for kofler', 'toni help'] },
    } },
    words: {
      de: ['bei der schule wartet arbeit für die seilwinde', 'fahr zur schule', 'zieh den lieferwagen weg', 'mit der seilwinde', 'wir brauchen die seilwinde', 'hilf bitte der frau kofler', 'der wagen steht quer', 'steht im weg', 'kannst du den wagen weg schieben', 'schieb den wagen weg', 'der lieferwagen muss weg', 'frau kofler braucht hilfe', 'bleib beim bach', 'danke toni', 'die rettung'],
      en: ["there's work for your winch by the school", 'go to the school', 'pull the van away', 'tow the van away', 'with the winch', 'we need the winch', 'please help frau kofler', 'the van is blocking the road', 'in the way', 'can you push the van out of the way', 'push the van away', 'the van has to go', 'frau kofler needs help', 'stay by the stream', 'thank you toni', 'the ambulance'],
    },
  },
  /** Which houses are empty? Whoever says it on the open radio has said it, also in the middle of careful words. But only what is clear counts for that: the seven in the own name is no house, and a number alone tells nothing. */
  'd2a-empty': {
    parts: { choice: {
      unclear: { de: ['eins und sieben sind nicht leer', 'eins ist nicht leer', 'sieben ist nicht leer', 'eins und sieben ?', 'eins und sieben sind nicht'], en: ['one and seven ?', 'seven are not ?', "seven aren't ?", 'one and seven are not empty', "one and seven aren't empty", 'one is not empty', 'seven is not empty'] },
      told: {
        de: [...['und', 'und die', 'und nummer', 'und die nummer', 'und haus', 'und stollen weg', 'nummer'].map((w) => `eins ${w} sieben`), ...['und', 'und die', 'und nummer', 'und die nummer'].map((w) => `sieben ${w} eins`), ...['eins', 'sieben'].flatMap((n) => [`nummer ${n} ist leer`, `hausnummer ${n} ist leer`, `nummer ${n} steht leer`, `haus ${n} ist leer`])],
        en: [...['and', 'and number', 'and house number', 'and house', 'and stollenweg'].map((w) => `one ${w} seven`), 'seven and one', 'seven and number one', ...['one', 'seven'].flatMap((n) => [`number ${n} is empty`, `house ${n} is empty`, `nobody in number ${n}`])],
      },
      /** Which numbers they were was not understood, but some were said. */ '?': { de: ['? und sieben', 'eins und ?', 'eins ? sieben', '? sieben sind'], en: ['? and seven', 'one and ?', 'one ? seven'] },
      careful: {
        de: ['nicht am funk', 'nicht über funk', 'nicht über den funk', 'sag ich nicht', 'sag ich dir nicht', 'sage ich nicht', 'hier nicht sagen', 'am funk nicht sagen', 'komm her', 'komm kurz her', 'komm lieber her', 'komm bitte her', 'komm vorbei', 'komm bitte vorbei', 'komm kurz vorbei', 'komm zu mir', 'komm zu uns', 'komm + funk tisch', 'auf der karte', 'zeig ich dir', 'zeig ich es dir', 'hört jeder mit', 'hören alle mit', 'jeder hört mit', 'alle hören mit', 'hören zu viele mit', 'mithören', 'persönlich'],
        en: ['not on the radio', 'not over the radio', 'not on air', 'not on the air', "won't say", "can't tell you here", "can't say that here", "can't say that on", 'come here', 'come over', 'come to me', 'come and see me', 'come to the radio desk', 'no toni come', 'no come here', 'no come over', 'show you', 'on the map', 'everybody can hear', 'everyone can hear', 'people are listening', 'people can hear', 'in person'],
      },
    } },
    words: {
      de: ['nicht am funk toni', 'dann zeig ich es dir auf der karte', 'dann sag ich es dir', 'das sag ich nicht am funk', 'das geht nicht über funk', 'da hört jeder mit', 'nummer eins und sieben', 'dort ist niemand', 'da ist niemand', 'sind leer', 'die nummer', 'hausnummer', 'im stollen weg', 'stollen weg', 'welche häuser', 'ich schau nach', 'moment', 'überall', 'die suppe', 'stell', 'toni'],
      en: ['not on the radio toni', "i'll show you on the map", "i'll tell you", "i won't say that on the radio", 'come over here for a moment', 'everybody can hear this', 'numbers one and seven', "there's nobody there", 'nobody is there', 'are empty', 'house number', 'in stollenweg', 'stollenweg', 'which houses', "i'll have a look", 'one moment', 'everywhere', 'the soup', 'leave', 'toni'],
    },
  },
};
