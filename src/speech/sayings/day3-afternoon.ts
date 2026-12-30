// Day three, afternoon: how people say what has to be said there, see day2-midday.ts for how to write it. The ids begin with d3a-
// Not here: "jetzt" at the needle, where the moment counts and the microphone opens too late, and the request over mesh, which is typed.
import type { Sayings } from '../understand.ts';
const LIFT = { de: ['lift', 'aufzug'], en: ['lift', 'lifts', 'elevator'] }, pairs = (things: string[], what: string[]) => things.flatMap((t) => what.map((w) => `${t} + ${w}`));
export const SAYINGS: Sayings = {
  /** For the dispatch centre: the lift, and where. Herr Petek stands for the house only when it is clear that he is stuck in the lift. wrong: it is running again. */
  'd3a-lift': {
    parts: { choice: {
      wrong: { de: pairs(LIFT.de, ['geht wieder', 'fährt wieder', 'funktioniert wieder']), en: pairs(LIFT.en, ['is working', 'is running', 'works again', 'working again']) },
      ok: {
        de: [...pairs(LIFT.de, ['sonnwendhof', 'sonnen hof']), ...pairs(pairs(LIFT.de, ['petek']), ['steckt', 'stecken', 'fest', 'gefangen', 'eingesperrt'])],
        en: [...pairs(LIFT.en, ['sonnwendhof']), ...pairs(pairs(LIFT.en, ['petek']), ['stuck', 'trapped'])],
      },
    } },
    words: {
      de: ['an die leitstelle', 'leitstelle', 'noch einmal der lift im sonn wend hof', 'schon wieder der lift', 'der gleiche lift', 'steckt schon wieder', 'im lift stecken geblieben', 'im aufzug stecken geblieben', 'stiege zwei', 'herr petek', 'hängt wieder', 'bitte'],
      en: ['to dispatch', 'the lift at the sonnwendhof again', 'the same lift again', 'stuck in the lift again', 'stuck in the elevator again', 'is stuck again', 'once more', 'staircase two', 'please'],
    },
  },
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
      de: ['frau stromberger', 'die west stadt ist bereit', 'west stadt bereit', 'west stadt', 'alles bereit', 'alle haben ja gesagt', 'alle häuser sind bereit', 'der westen ist bereit', 'im westen'],
      en: ['the west side is ready', 'west side ready', 'west side', 'everything is ready', 'the west is ready', 'all the houses are ready', 'everybody said yes', 'they are ready'],
    },
  },
  /** To Frau Kofler: have they switched on a lamp at all? One lamp: "alle Lampen ausschalten" is something else, and the beginning of the verb is easily misheard. */
  'd3a-lamp': {
    parts: { choice: { ok: {
      de: ['lampe', 'keine lampe', 'eine lampe eingeschaltet', 'eine lampe aufgedreht', 'eine lampe einschalten', 'licht an', 'licht + eingeschaltet', 'licht + aufgedreht', 'licht + einschalten', 'licht + aufdrehen', 'licht + angemacht', 'schalter', 'licht schalter'],
      en: ['lamp', 'no lamp', 'switch on a lamp', 'switched on a lamp', 'turn on a lamp', 'light + on', 'lights + on', 'light switch'],
    } } },
    words: {
      de: ['haben sie eine lampe eingeschaltet', 'haben sie überhaupt eine lampe eingeschaltet', 'hat wer eine lampe eingeschaltet', 'hat jemand eine lampe eingeschaltet', 'ist eine lampe eingeschaltet', 'frau kofler', 'haben sie das licht aufgedreht', 'sie sollen eine lampe einschalten'],
      en: ['did they switch on a lamp', 'have they switched on a lamp', 'did anyone switch on a lamp', 'did they turn on a lamp', 'have they turned a light on', 'is a lamp switched on', 'tell them to switch on a lamp'],
    },
  },
};
