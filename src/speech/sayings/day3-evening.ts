// Day three, evening: how people say what has to be said there, see day2-midday.ts for how to write it. The ids begin with d3e-
// The two answers on the radio (to Frau Stromberger, and on the hill) are no part of this: there any words will do.
import type { Sayings } from '../understand.ts';
export const SAYINGS: Sayings = {
  /** "Ist die Mitte bereit?" A bare yes is neither of the two. wrong: not yet, another quarter, or a question; no choice of the window, so it is asked once more. ready stands before fine: "passt schon, die Mitte ist bereit" is a clear answer. */
  'd3e-ready': {
    parts: { choice: {
      '?': { de: ['passt noch ?', 'passt ? nicht'], en: ['should ? be'] },
      wrong: {
        de: ['nicht bereit', 'noch nicht', 'nicht fertig', 'nicht so weit', 'west stadt ist bereit', 'linden viertel ist bereit', 'spital viertel ist bereit', 'nein', 'passt nicht', 'passt noch nicht', 'sind sie bereit'],
        en: ['not ready', 'not yet', "aren't ready", "isn't ready", 'west side is ready', 'linden quarter is ready', 'hospital quarter is ready', 'not fine', 'are you ready'],
      },
      ready: {
        de: ['bereit', 'mitte ist bereit', 'wir sind bereit', 'wir sind so weit', 'sind so weit', 'ist so weit', 'fertig', 'kann losgehen', 'kanns losgehen', 'es kann los gehen'],
        en: ['ready', 'the centre is ready', "we're ready", 'all set', 'good to go', 'ready to go'],
      },
      fine: {
        de: ['passt schon', 'passt', 'wird schon', 'wird schon passen', 'wird schon gehen', 'geht schon', 'glaub schon', 'glaube schon', 'denk schon', 'schaut gut aus', 'sieht gut aus'],
        en: ['should be fine', 'fine', "it's fine", 'should be okay', 'okay', 'should be all right', 'i think so', 'i guess so', 'probably', 'looks good', 'good enough', 'that will work'],
      },
    } },
    words: {
      de: ['frau stromberger', 'die mitte ist bereit', 'mitte bereit', 'alle sind bereit', 'alles bereit', 'ja wir sind bereit', 'herd aus', 'boiler aus', 'lampen an', 'das passt schon', 'ja passt schon', 'das wird schon passen', 'ich glaube schon', 'hier ist funk brücke sieben'],
      en: ['the centre is ready', 'centre is ready', 'centre ready', 'everyone is ready', 'everything is ready', 'yes we are ready', 'cooker off', 'boiler off', 'lamps on', 'that should be fine', 'it should be fine', "it'll be fine", 'this is radio bridge seven'],
    },
  },
};
