// Day two, morning: how people say what has to be said there, see day2-midday.ts for how to write it. The ids begin with d2d-
// The message about the water has the five fields of day one and stands in words.ts and words-en.ts under `water`.
import type { Sayings } from '../understand.ts';
export const SAYINGS: Sayings = {
  /** Herr Petek reports on PMR. Two questions, or he is told that it is written down: that ends the questions, so its ways are narrow. */
  'd2d-petek': {
    parts: { choice: {
      'ask:stairs': {
        de: ['nicht + herunterkommen', 'nicht + herunter', 'nicht + runter', 'nicht + hinunter', 'nicht + stiege', 'nicht + stufen'],
        en: ["can't they + down", "can't they + downstairs", "can't they + stairs", 'can they not + down', 'can they not + downstairs', "don't they + down", "don't they + downstairs", "don't they + stairs", 'not able to come down', 'could they + stairs', 'could they + down', 'can they + stairs'],
      },
      'ask:left': {
        de: ['was haben sie noch', 'haben sie noch', 'haben die noch', 'was habt ihr noch', 'habts ihr noch', 'habt ihr noch', 'was ist noch da', 'noch da', 'wie viel wasser', 'wie viele flaschen'],
        en: ['they got left', 'they have left', 'they still have', 'still got', 'anything to drink', 'how much water', 'how many bottles', 'any water left', 'water left', 'bottles left', 'anything left'],
      },
      write: {
        de: ['ich schreib + auf', 'ich schreibe + auf', 'ich schreib mit', 'ich schreibe mit', 'schreib es auf', 'schreib das auf', 'ich notiere', 'ich notier'],
        en: ["i'll write + down", 'i will write + down', 'let me write + down', 'writing + down', "i'll make a note", 'i will make a note', 'make a note'],
      },
    } },
    words: {
      de: ['herr petek', 'herr petek von funk brücke sieben', 'können sie nicht herunter kommen', 'können die leute nicht herunter kommen', 'schaffen sie die stiege nicht', 'über die stiege', 'was haben sie noch', 'haben sie noch wasser', 'etwas zu trinken', 'was zum trinken', 'verstanden', 'alles klar', 'moment', 'noch einmal bitte', 'wie viele leute sind oben', 'der lift', 'haben sie das aufgeschrieben', 'die leute', 'die bewohner'],
      en: ['herr petek', 'herr petek this is radio bridge seven', "can't they come downstairs", "can't they come down", "can't they take the stairs", 'what have they got left', 'do they have water', 'something to drink', 'got it', 'understood', 'all right', 'one moment', 'say again please', 'how many people are up there', 'the lift', 'did you write it down', 'the residents'],
    },
  },
};
