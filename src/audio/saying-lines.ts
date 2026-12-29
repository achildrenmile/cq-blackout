// What somebody asks back on the radio panel when the player has spoken himself on days two and three and something was missing (story/saying.ts). On the panel the same words stand behind a name: `Jakob: „…“`.
// A new one: put the id into RECORDED_SAYINGS as soon as both files are there (public/voice/<id>.mp3 and public/voice/en/<id>.mp3). Until then a question is only read.
// Not in here: what the windows with choices say (say-window.ts), that is a notice and no voice, and the questions of the dispatch centre about a message with five fields, they are put together while the game runs.
import { LANG } from '../core/lang.ts';
import type { VoiceLine } from './voice-lines.ts';

/** who: the voice, a key of GENDER in voice-lines.ts, GENDER2 or GENDER3. They come over the radio, except those of `near`. */
export type SayingLine = { id: string; who: string; de: string; en: string };
export const RECORDED_SAYINGS: string[] = ['d2m-ask-lost', 'd2m-ask-shop', 'd2m-ask-free', 'd3m-ask-lost', 'd3m-ask-cooker', 'd3m-ask-heat-winter', 'd3m-ask-heat-summer', 'd3m-ask-lamp', 'd3m-ask-lift', 'd3m-ask-water', 'd3d-ask-lost', 'd3d-ask-light', 'd3d-ask-when', 'd3m-ask-report-lost', 'd3m-ask-report-count', 'd3m-ask-report-lift', 'd3m-ask-report-where', 'd3m-ask-cloth'];
export const SAYING_LINES = (): SayingLine[] => [ // a function, so that the bundler can leave it out where the day is missing
  // day two, midday: the question to the dispatch centre on 2 m
  { id: 'd2m-ask-lost', who: 'leitstelle', de: 'Wir haben Sie nicht verstanden. Was wollen Sie wissen? Kommen.', en: 'We did not understand you. What would you like to know? Over.' },
  { id: 'd2m-ask-shop', who: 'leitstelle', de: 'Wo soll das sein? Kommen.', en: 'Where is that supposed to be? Over.' },
  { id: 'd2m-ask-free', who: 'leitstelle', de: 'Und was ist mit dem Supermarkt? Kommen.', en: 'And what about the supermarket? Over.' },
  // day three, forenoon: the announcement
  { id: 'd3m-ask-lost', who: 'jakob', de: 'Das ist nicht angekommen. Sag es noch einmal, und fang mit dem Herd an.', en: "That didn't come through. Say it again, and start with the cooker." },
  { id: 'd3m-ask-cooker', who: 'jakob', de: 'Und der Herd? Sag ihnen, der Herd muss aus sein.', en: 'And the cooker? Tell them the cooker has to be off.' },
  { id: 'd3m-ask-heat-winter', who: 'jakob', de: 'Und die Heizstrahler?', en: 'And the electric heaters?' },
  { id: 'd3m-ask-heat-summer', who: 'jakob', de: 'Und die Klimageräte?', en: 'And the air conditioners?' },
  { id: 'd3m-ask-lamp', who: 'jakob', de: 'Und wie merken sie, dass der Strom da ist?', en: 'And how will they know the power is back?' },
  { id: 'd3m-ask-lift', who: 'jakob', de: 'Und der Lift?', en: 'And the lift?' },
  { id: 'd3m-ask-water', who: 'jakob', de: 'Und das erste Wasser?', en: 'And the first water?' },
  { id: 'd3d-ask-lost', who: 'gerti', de: 'Das hat hinten keiner verstanden. Sag es noch einmal: Wo brennt Licht, und was ist mit uns?', en: 'Nobody at the back caught that. Say it again: where is there light, and what about us?' },
  { id: 'd3d-ask-light', who: 'gerti', de: 'Und wo brennt jetzt Licht?', en: 'So where is there light now?' },
  { id: 'd3d-ask-when', who: 'gerti', de: 'Und wir? Weißt du wirklich, wann wir drankommen?', en: "And us? Do you really know when it's our turn?" },
  { id: 'd3m-ask-report-lost', who: 'jakob', de: 'Das hab ich nicht verstanden. Sag es noch einmal: Wie viele sind es, und wo?', en: "I didn't catch that. Say it again: how many are there, and where?" },
  { id: 'd3m-ask-report-count', who: 'jakob', de: 'Und wie viele sind es?', en: 'And how many are there?' },
  { id: 'd3m-ask-report-lift', who: 'jakob', de: 'Und was ist passiert? Wo stecken sie fest?', en: 'And what happened? Where are they stuck?' },
  { id: 'd3m-ask-report-where', who: 'jakob', de: 'Und in welchem Haus? Auf welcher Stiege?', en: 'And in which house? Which staircase?' },
  { id: 'd3m-ask-cloth', who: 'jakob', de: 'Und das weiße Tuch? Wie sagen sie uns, dass sie bereit sind?', en: "And the white cloth? How do they tell us they're ready?" },
];
/** Asked by somebody who stands beside the player, not over the radio: Gerti in the yard, early on day three. */
const near = (id: string) => id.startsWith('d3d-');
export const sayingLines = (recorded = RECORDED_SAYINGS): VoiceLine[] => SAYING_LINES().map((l) => ({ id: l.id, text: LANG === 'de' ? l.de : l.en, voice: l.who, radio: !near(l.id), asks: true, ...(recorded.includes(l.id) ? {} : { pending: true }) }));
