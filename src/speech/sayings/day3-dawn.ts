// Day three, early morning: how people say what has to be said there, see day2-midday.ts for how to write it. The ids begin with d3d-
import type { Sayings } from '../understand.ts';
/** Vosk does not know "Seewalden"; these sound like it. The English ones stand in words-en.ts. */
const TOWN = { de: ['see walten', 'see walter', 'see wald', 'see wälder'], en: ['seewalden'] };
export const SAYINGS: Sayings = {
  /** To the neighbour and to Rudi: seen or only heard? One list for both. Whoever takes it as seen has asked nothing. */
  'd3d-ask': {
    parts: { choice: {
      states: { de: ['sie hat das + gesehen', 'sie hat es + gesehen'], en: ['she saw it herself', 'she saw that herself'] },
      ask: {
        de: ['selber gesehen', 'selbst gesehen', 'wirklich gesehen', 'eigenen augen', 'gesehen oder', 'gehört oder gesehen', 'wer + gesehen', 'jemand + gesehen', 'gesehen hat sie', 'hast du das gesehen', 'hat sie das gesehen', 'hat sie es gesehen', 'woher weiß', 'woher hat', 'von wem', 'siehst du das', 'siehst du es', 'siehst du des', 'siehst das wirklich', 'und siehst es', 'siehst + selber', 'siehst + selbst'],
        en: ['did she see', 'did she really see', 'did she actually see', 'did you see', 'has she seen', 'have you seen', 'anybody seen', 'anyone seen', 'seen it herself', 'seen it yourself', 'see that herself', 'see it herself', 'really see', 'own eyes', 'how does she know', 'who told her', 'who saw', 'where did she get', 'can you see', 'do you see', 'you see + yourself', 'you can see', 'seeing that', 'seeing it', 'just hear'],
      },
    } },
    words: {
      de: ['hat sie das selber gesehen', 'hat sie das selbst gesehen', 'hat sie das wirklich selber gesehen', 'hat sie das gesehen oder nur gehört', 'hast du das selber gesehen', 'mit eigenen augen', 'deine schwägerin', 'siehst du das selber rudi', 'siehst du das licht selber', 'von dort oben', 'rudi von funk brücke sieben', 'rudi', 'oder hat dir das wer erzählt', 'hier funk brücke sieben'],
      en: ['did she see that herself', 'did she see it herself', 'did she really see that herself', 'did she see it or just hear about it', 'with her own eyes', 'your sister in law', 'can you see that yourself rudi', 'can you see it yourself', 'do you see it with your own eyes', 'from up there', 'rudi this is radio bridge seven', 'rudi', 'or did somebody tell you', 'radio bridge seven here'],
    },
  },
  /** The end of the contact on 2 m: thanks, or understood, or the seventy three. Callsigns are never asked for. */
  'd3d-bye': {
    parts: { choice: {
      asks: { de: ['nicht verstanden', 'bitte wiederholen', 'siebzig jahre', 'dreiundsiebzig jahre', 'jahre alt'], en: ['not understood', "didn't understand", 'please repeat', 'say again', 'three years old'] },
      ok: {
        de: ['verstanden', 'danke', 'dreiundsiebzig', 'drei und siebzig', 'sieben drei', 'freuen uns', 'freut uns', 'freut mich', 'alles klar', 'schönen tag'],
        en: ['understood', 'thank you', 'thanks', 'seventy three', 'seven three', 'happy for you', 'so happy', 'glad for you', 'got it', 'have a nice day'],
      },
    } },
    words: { de: ['verstanden danke', 'wir freuen uns mit euch', 'danke für die info', 'verstanden danke dreiundsiebzig', 'oscar echo null', 'von oscar echo null', 'servus', 'schönen tag noch', 'hier funk brücke sieben'], en: ['understood thank you', "we're happy for you", 'thanks for the news', 'understood thanks seventy three', 'oscar echo zero', 'this is oscar echo zero', 'bye', 'have a nice day', 'radio bridge seven here'] },
  },
  /** To the yard: where the light is, and that nobody knows when it is our turn. "Weiß ich nicht" is the content here, and right before the town it does not deny it. */
  'd3d-tell': {
    parts: {
      light: {
        '?': { de: TOWN.de.flatMap((t) => [`${t} ist es ?`, `${t} ist es auch ?`]), en: TOWN.en.map((t) => `${t} is ?`) },
        /** No news of a light. */ doubts: { de: TOWN.de.flatMap((t) => [`nicht ob in ${t}`, `nicht ob ${t}`, `nicht ob es in ${t}`, `nicht ob licht in ${t}`, `nicht ob strom in ${t}`, `nicht ob das licht in ${t}`, `nicht ob der strom in ${t}`, `in ${t} ist es finster`, `in ${t} ist es auch finster`, `in ${t} ist es auch dunkel`]), en: TOWN.en.flatMap((t) => [`dark in ${t}`, ...['if', 'whether'].flatMap((w) => ["there's light", 'there is light', 'the light is on', 'the lights are on', "there's power", 'there is power'].map((l) => `don't know ${w} ${l} + ${t}`)), `don't know if ${t}`, `don't know whether ${t}`]) },
        seen: {
          de: [...TOWN.de, ...TOWN.de.map((t) => `nicht in ${t}`), 'licht + hinter dem berg', 'strom + hinter dem berg', 'licht + im westen', 'strom + im westen', 'licht + nachbarort', 'strom + nachbarort'],
          en: [...TOWN.en, ...TOWN.en.map((t) => `don't know in ${t}`), 'light + behind the mountain', 'power + behind the mountain', 'lights + behind the mountain', 'light + in the west', 'lights + in the west', 'power + in the west', 'light + next town', 'power + next town'],
        },
      },
      when: {
        unknown: {
          de: ['weiß ich nicht', 'weiß i nicht', 'weiß ich es nicht', 'weiß nicht', 'weiß noch nicht', 'weiß ich noch nicht', 'weiß es nicht', 'weiß ich auch nicht', 'wissen wir nicht', 'wissen wir noch nicht', 'wissen es nicht', 'wissen noch nicht', 'weiß man nicht', 'weiß keiner', 'weiß niemand', 'weiß noch keiner', 'weiß noch niemand', 'keiner weiß', 'niemand weiß', 'keine ahnung', 'keine uhrzeit', 'kein zeitpunkt', 'unbekannt', 'nicht bekannt', 'kann ich nicht sagen', 'kann ich euch nicht sagen', 'kann keiner sagen', 'kann niemand sagen', 'steht nicht fest', 'steht noch nicht fest'],
          en: ["don't know", 'do not know', "don't know yet", 'not known', 'nobody knows', 'no one knows', 'no idea', 'unknown', "can't say", 'cannot say', "can't tell you", 'nobody can say', 'no one can say', 'not sure when', 'no time for us', 'no time yet'],
        },
        /** An hour that nobody knows: Gerti asks. */ named: {
          de: ['um acht', 'acht uhr', 'in einer stunde', 'in einer halben stunde', 'gleich dran', 'bald dran', 'heute noch', 'als nächste dran', 'als nächstes dran', 'strom + gleich', 'strom + bald', 'strom + morgen'],
          en: ['at eight', "eight o'clock", 'in an hour', 'in half an hour', 'our turn soon', "we're next", 'we are next', 'power + soon', 'power + tomorrow', 'later today'],
        },
      },
    },
    words: {
      de: ['an alle von funk brücke sieben', 'an alle', 'in see walten brennt licht', 'in see walten gibt es strom', 'see walten hat wieder strom', 'see walten hat licht', 'dort brennt licht', 'da brennt licht', 'das licht hinter dem berg', 'das licht im westen', 'der strom ist wieder da', 'wann wir drankommen weiß ich nicht', 'wann wir dran sind', 'wann wir strom kriegen', 'wann der strom zu uns kommt', 'wann er zu uns kommt', 'das weiß ich nicht', 'bei uns', 'und wir', 'der fahrer hat es selber gesehen', 'unser fahrer hat es gesehen', 'kein feuer', 'es brennt nicht'],
      en: ['to everyone from radio bridge seven', 'to everyone', "there's light in seewalden", 'there is light in seewalden', 'the lights are on in seewalden', 'seewalden has power', 'seewalden has power again', 'the light behind the mountain', 'the light in the west', 'the power is back', "when it's our turn", "when it's our turn i don't know", "i don't know when it's our turn", "we don't know when", 'when we get power', 'when it comes to us', 'and us', 'our driver saw it himself', "it's not a fire"],
    },
  },
};
