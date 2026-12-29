// Day three, afternoon: how people say what has to be said there, see day2-midday.ts for how to write it. The ids begin with d3a-
// Not here: "jetzt" at the needle, where the moment counts and the microphone opens too late, and the request over mesh, which is typed.
import type { Sayings } from '../understand.ts';
export const SAYINGS: Sayings = {
  /** To Frau Stromberger, before she switches the west on. ok: the only choice. wrong: not yet, or another quarter; no choice of the window, so it is asked once more. */
  'd3a-ready': {
    parts: { choice: {
      wrong: {
        de: ['nicht bereit', 'noch nicht', 'nicht fertig', 'nicht so weit', 'linden viertel ist bereit', 'spital viertel ist bereit', 'mitte ist bereit', 'nein'],
        en: ['not ready', 'not yet', "aren't ready", "isn't ready", 'linden quarter is ready', 'hospital quarter is ready', 'centre is ready', 'center is ready'],
      },
      ok: {
        de: ['bereit', 'west stadt ist bereit', 'alle sind bereit', 'wir sind so weit', 'sind so weit', 'ist so weit', 'fertig', 'kann losgehen', 'es kann los gehen', 'kannst einschalten', 'kannst du einschalten', 'können sie einschalten'],
        en: ['ready', 'west side is ready', 'everyone is ready', 'all set', 'good to go', 'ready to go', 'you can switch it on', 'you can turn it on', 'switch it on', 'turn it on'],
      },
    } },
    words: {
      de: ['frau strom berger', 'die west stadt ist bereit', 'west stadt bereit', 'west stadt', 'alles bereit', 'alle haben ja gesagt', 'alle häuser sind bereit', 'der westen ist bereit', 'im westen'],
      en: ['the west side is ready', 'west side ready', 'west side', 'everything is ready', 'the west is ready', 'all the houses are ready', 'everybody said yes', 'they are ready'],
    },
  },
  /** To Frau Kofler: have they switched on a lamp at all? */
  'd3a-lamp': {
    parts: { choice: { ok: {
      de: ['lampe', 'lampen', 'keine lampe', 'licht + eingeschaltet', 'licht + aufgedreht', 'licht + einschalten', 'licht + aufdrehen', 'licht + angemacht', 'schalter', 'licht schalter'],
      en: ['lamp', 'lamps', 'no lamp', 'light + on', 'lights + on', 'light switch'],
    } } },
    words: {
      de: ['haben sie eine lampe eingeschaltet', 'hat wer eine lampe eingeschaltet', 'hat jemand eine lampe eingeschaltet', 'ist eine lampe eingeschaltet', 'frau koffer', 'haben sie das licht aufgedreht', 'sie sollen eine lampe einschalten'],
      en: ['did they switch on a lamp', 'have they switched on a lamp', 'did anyone switch on a lamp', 'did they turn on a lamp', 'have they turned a light on', 'is a lamp switched on', 'tell them to switch on a lamp'],
    },
  },
};
