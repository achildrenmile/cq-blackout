// Day two, evening: how people say what has to be said there, see day2-midday.ts for how to write it. The ids begin with d2e-
// An option that no window offers (`unclear`) is never a choice, it leads to the question. It catches what would otherwise count as something else.
// Names the recogniser does not know stand here as it writes them: German "peter" is Petek, "bohner" Ploner, "brand städter" Brandstätter; English "planner" is Ploner, "brand stetter" Brandstätter.
// Seewalden is not here: that call may be made in any words.
import type { Sayings } from '../understand.ts';

const join = (names: string[], things: string[]) => names.flatMap((n) => things.map((t) => `${n} + ${t}`));
export const SAYINGS: Sayings = {
  /** The link is bad: number eleven once more, how many? Pauses do no harm, only the key ends the message. */
  'd2e-eleven': {
    parts: { choice: { ok: { de: join(['elf'], ['wie viele', 'wie viel', 'anzahl', 'die zahl']), en: join(['eleven'], ['how many', 'number of people', 'the number again']) } } },
    words: { de: ['nummer elf wie viele leute', 'haus nummer elf', 'wie viele personen', 'wie viele sind es', 'ich wiederhole', 'bitte noch einmal', 'brand städter', 'im stollen weg'], en: ['number eleven how many people', 'house number eleven', 'how many are there', 'how many are coming', 'i say again', 'say again please', 'brand stetter', 'in stolen way'] },
  },
  /** Herr Ploner does not want to leave: Herr Petek talks to him, or there is a bed and cake. The name Ploner alone is neither. */
  'd2e-ploner': {
    parts: { choice: {
      unclear: { de: ['ohne torte', 'ohne bett'], en: ["haven't got any", "haven't any", "don't have any", 'no cake', 'no bed'] },
      petek: { de: ['peter'], en: ['petek'] },
      cake: { de: ['torte', 'kuchen', 'bett am fenster', 'bett beim fenster', 'ein bett', 'das bett'], en: ['cake', 'bed by the window', 'bed at the window', 'bed near the window', 'a bed'] },
    } },
    words: {
      de: ['herr peter kennen sie den herrn bohner', 'herrn peter', 'herr bohner', 'kennen sie ihn', 'kennst du den', 'können sie ihn überreden', 'reden sie mit ihm', 'sag ihm', 'wir haben ein bett am fenster und torte', 'ein stück torte', 'für ihn', 'er muss mitkommen', 'nummer fünf', 'im sessel', 'brand städter'],
      en: ['herr petek do you know herr planner', 'herr planner', 'do you know him', 'talk to him', 'persuade him', 'tell him', "we've got a bed by the window and cake", 'a slice of cake', 'a piece of cake', 'for him', 'he has to come', 'number five', 'the armchair', 'brand stetter'],
    },
  },
  /** One is missing: to which house? Frau Resch lives in number nine, so Rudi stands before it, and channel nine is no house. */
  'd2e-who': {
    parts: { choice: {
      rudi: { de: ['beim rudi', 'bei rudi', 'mit rudi', 'mit dem rudi', 'rudi hat sie', ...join(['resch'], ['rudi', 'milchmann', 'laster', 'tankwagen', 'fehlt'])], en: ['with rudi', "rudy's lorry", 'rudi has got her', 'rudi has her', ...join(['resch'], ['rudi', 'milkman', 'lorry', 'tanker', 'missing'])] },
      unclear: { de: ['kanal neun'], en: ['channel nine'] },
      nine: { de: ['nummer neun', 'haus neun', 'in der neun', 'zur neun', 'neun bitte'], en: ['number nine', 'house nine', 'nine please'] },
      ploner: { de: ['bohner fehlt', 'bohner ist nicht da', 'beim bohner', 'beim herrn bohner', 'nummer fünf'], en: ['planner is missing', 'planner is not here', "planner isn't here", 'look at herr planner', 'number five'] },
    } },
    words: {
      de: ['halt bleib herunten', 'bleib unten', 'geh nicht hinauf', 'nicht hinauf', 'frau resch fährt mit rudi', 'die frau resch ist beim rudi', 'sitzt beim', 'im laster', 'nicht zu fuß gegangen', 'zu fuß gegangen', 'nummer neun bitte', 'schau in der neun nach', 'geh noch einmal', 'herr bohner fehlt', 'bohner', 'ist da', 'einer fehlt', 'es fehlt jemand', 'alle sind da', 'moment', 'brand städter'],
      en: ['stop stay down there', 'stay down', "don't go up", 'frau resch is riding with rudi', 'is with rudi', 'went with rudi', "didn't walk", 'went on foot', 'number nine please', 'have a look in number nine', 'go back to', 'herr planner is missing', 'planner', 'is here', 'one is missing', 'somebody is missing', 'everybody is here', 'one moment', 'brand stetter'],
    },
  },
  /** On the radio panel. The name is enough, the question for Frau Resch stands on the sheet. */
  'd2e-call-rudi': {
    parts: { who: { rudi: { de: ['rudi', 'milchmann'], en: ['rudi', 'milkman'] } } },
    words: {
      de: ['wo bist du', 'wo seid ihr', 'hast du frau resch', 'hast du die frau resch', 'ist die frau resch bei dir', 'sitzt', 'im laster', 'die dame', 'die alte dame', 'wir suchen frau resch', 'melde dich', 'kanal neun bitte kommen', 'brand städter', 'jakob', 'niko', 'hallo'],
      en: ['where are you', 'have you got frau resch', 'is frau resch with you', 'in the lorry', 'the lady', 'the old lady', 'did you pick up', "we're looking for frau resch", 'come in please', 'channel nine', 'brand stetter', 'jakob', 'niko', 'hello'],
    },
  },
  /** To Brandstätter: nobody has to go up again. */
  'd2e-all-here': {
    parts: { choice: {
      unclear: { de: ['da oben', 'noch oben', 'dreizehn von vierzehn'], en: ['still up there', 'thirteen out of'] },
      ok: { de: ['vierzehn', 'alle + da', 'alle hier', 'alle sind hier', 'vollzählig', /* never "keiner fehlt" alone, "einer fehlt" sounds the same */ 'fehlt keiner mehr', 'niemand fehlt', 'fehlt niemand', 'alle + sicherheit'], en: ['fourteen', 'everybody is here', "everybody's here", 'everyone is here', "everyone's here", 'all here', 'nobody is missing', 'no one is missing', 'everyone is safe', 'everybody is safe'] },
    } },
    words: { de: ['es sind alle da', 'wir sind vollzählig', 'vierzehn leute', 'dreizehn', 'dreizehn sind da', 'einer fehlt noch', 'nicht alle', 'komm heim', 'frau resch ist da', 'rudi ist da', 'gute nachricht', 'brand städter'], en: ['they are all here', 'we are complete', 'fourteen people', 'thirteen', 'thirteen are here', 'one is still missing', 'not everybody', 'come home', 'frau resch is here', 'rudi is here', 'good news', 'brand stetter'] },
  },
  /** To the dispatch centre: how many, and that they are here. */
  'd2e-report': {
    parts: { choice: {
      unclear: { de: ['da oben', 'noch oben', 'dreizehn von vierzehn'], en: ['still up there', 'thirteen out of'] },
      ok: { de: [...join(['vierzehn'], ['da', 'hier', 'angekommen', 'sicherheit', 'leuchtturm', 'bei uns']), 'alle + da', 'alle sind hier', 'alle + angekommen'], en: [...join(['fourteen'], ['here', 'arrived', 'safe', 'made it', 'with us', 'leuchtturm']), 'everybody is here', 'everyone is here', 'all here', 'everybody has arrived'] },
    } },
    words: { de: ['vierzehn von vierzehn sind da', 'alle vierzehn sind da', 'vierzehn leute', 'vierzehn personen', 'und ein hund', 'dreizehn', 'fehlen', 'nicht alle', 'sie sind da', 'die räumung ist fertig', 'oberer stollen weg', 'geräumt', 'gute nachricht'], en: ['fourteen out of fourteen are here', 'all fourteen are here', 'fourteen people', 'and a dog', 'thirteen', 'are missing', 'not everybody', 'they are here', 'the evacuation is done', 'upper stolen way', 'is clear', 'good news'] },
  },
};
