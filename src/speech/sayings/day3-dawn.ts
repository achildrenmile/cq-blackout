// Day three, early morning: how people say what has to be said there, see day2-midday.ts for how to write it. The ids begin with d3d-
import type { Sayings } from '../understand.ts';
/** Vosk does not know "Seewalden"; these sound like it. */
const TOWN = { de: ['see walten', 'see walter', 'see wald', 'see wälder'], en: ['see walden', 'sea walden', 'sea wall den'] };
export const SAYINGS: Sayings = {
  /** To the yard: where the light is, and that nobody knows when it is our turn. "Das weiß ich nicht" may stand right before the town, and does not deny it. */
  'd3d-tell': {
    parts: {
      light: { seen: {
        de: [...TOWN.de, ...TOWN.de.map((t) => `nicht in ${t}`), 'licht + hinter dem berg', 'strom + hinter dem berg', 'licht + nachbarort', 'strom + nachbarort'],
        en: [...TOWN.en, ...TOWN.en.map((t) => `don't know in ${t}`), 'light + behind the mountain', 'power + behind the mountain', 'lights + behind the mountain', 'light + next town', 'power + next town'],
      } },
      when: {
        unknown: {
          de: ['weiß ich nicht', 'weiß nicht', 'weiß ich noch nicht', 'weiß es nicht', 'weiß ich auch nicht', 'wissen wir nicht', 'wissen wir noch nicht', 'wissen es nicht', 'weiß man nicht', 'weiß keiner', 'weiß niemand', 'weiß noch keiner', 'weiß noch niemand', 'keiner weiß', 'niemand weiß', 'keine ahnung', 'unbekannt', 'nicht bekannt', 'kann ich nicht sagen', 'kann ich euch nicht sagen', 'kann keiner sagen', 'kann niemand sagen', 'steht nicht fest', 'steht noch nicht fest'],
          en: ["don't know", 'do not know', "don't know yet", 'not known', 'nobody knows', 'no one knows', 'no idea', 'unknown', "can't say", 'cannot say', "can't tell you", 'nobody can say', 'no one can say', 'not sure when'],
        },
        /** An hour that nobody knows: Gerti asks. */ named: {
          de: ['um acht', 'acht uhr', 'in einer stunde', 'in einer halben stunde', 'gleich dran', 'bald dran', 'heute noch', 'als nächste dran', 'als nächstes dran', 'strom + gleich', 'strom + bald', 'strom + morgen'],
          en: ['at eight', "eight o'clock", 'in an hour', 'in half an hour', 'our turn soon', "we're next", 'we are next', 'power + soon', 'power + tomorrow', 'later today'],
        },
      },
    },
    words: {
      de: ['an alle von funk brücke sieben', 'an alle', 'in see walten brennt licht', 'in see walten gibt es strom', 'see walten hat wieder strom', 'see walten hat licht', 'dort brennt licht', 'da brennt licht', 'das licht hinter dem berg', 'der strom ist wieder da', 'wann wir drankommen weiß ich nicht', 'wann wir dran sind', 'wann wir strom kriegen', 'wann der strom zu uns kommt', 'wann er zu uns kommt', 'das weiß ich nicht', 'bei uns', 'und wir', 'der fahrer hat es selber gesehen', 'unser fahrer hat es gesehen', 'kein feuer', 'es brennt nicht'],
      en: ['to everyone from radio bridge seven', 'to everyone', "there's light in see walden", 'there is light in see walden', 'the lights are on in see walden', 'see walden has power', 'see walden has power again', 'the light behind the mountain', 'the power is back', "when it's our turn", "when it's our turn i don't know", "i don't know when it's our turn", "we don't know when", 'when we get power', 'when it comes to us', 'and us', 'our driver saw it himself', "it's not a fire"],
    },
  },
};
