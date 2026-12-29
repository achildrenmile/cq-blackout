// Day two, midday: how people say what has to be said there. The ids begin with d2m-
// { saying: { parts: { part: { option: { de: [ways], en: [ways] } } }, words } }
// A way is a word or a phrase ("ein sackerl"), or several of them that all have to come, in any order and with others in between ("zehn + supermarkt"). Small letters, numbers as words, as Vosk writes them.
// When a message fits several options, the first one in the list counts, so what says more stands first. A "not" in front or in between spoils a way, unless it belongs to the way.
// words: what else people say here. Without it Vosk has to press everything into the ways.
import type { Sayings } from '../understand.ts';
export const SAYINGS: Sayings = {
  /** To everybody on PMR. b: it also tells that nobody watches the small shop. It says everything that a says, so it stands before it. c: there is nothing at all. */
  'd2m-tell': {
    parts: { choice: {
      b: {
        de: ['linden straße', 'linden gasse', 'kleine laden', 'kleinen laden', 'kleine geschäft', 'kleinen geschäft', 'laden ist zu', 'laden bleibt zu', 'laden zu', 'laden + leer', 'da ist niemand', 'dort ist niemand'],
        en: ['linden street', 'linden strasse', 'linden', 'little shop', 'small shop', 'shop is closed', 'shop stays closed', 'shop + empty', 'nobody there', 'no one there', 'nobody is there', 'no one is there'],
      },
      a: {
        de: ['zehn + sackerl', 'zehn + tasche', 'zehn + tüte', 'zehn + supermarkt', 'zehn + haushalt', 'zehn + vor der tür', 'sackerl + haushalt', 'tüte + haushalt', 'tasche + haushalt', 'sackerl + familie', 'ein sackerl', 'ein sackerl pro haushalt', 'jeder + sackerl'],
        en: ['ten + bag', 'ten + supermarket', 'ten + household', 'ten + at the door', 'ten + outside', 'bag + household', 'bag + family', 'bag + each', 'one bag', 'a bag each'],
      },
      c: {
        de: ['erfunden', 'alles erfunden', 'gibt gar nichts', 'gibt nichts', 'gibt überhaupt nichts', 'kein sackerl', 'nicht gratis', 'nichts gratis', 'nur ein gerücht', 'ein gerücht', 'stimmt nicht', 'alles blödsinn', 'alles falsch', 'bleibt daheim', 'bleibt zu hause'],
        en: ['made up', 'nothing at all', 'there is nothing', "there's nothing", 'no bags', 'not free', 'nothing is free', 'just a rumour', 'only a rumour', 'a rumour', 'not true', 'all nonsense', 'stay at home', 'stay home'],
      },
    } },
    words: {
      de: ['an alle von funk brücke sieben', 'an alle', 'achtung an alle', 'ab zehn uhr', 'ab zehn', 'um zehn', 'gibt es vor dem supermarkt', 'vor dem supermarkt', 'beim supermarkt', 'vor der tür', 'ein sackerl pro haushalt', 'pro haushalt', 'pro familie', 'für jeden haushalt', 'hinein darf keiner', 'hinein darf niemand', 'niemand darf hinein', 'keiner muss früher kommen', 'früher kommen muss keiner', 'nicht früher kommen', 'in die linden straße braucht ihr nicht gehen', 'der laden ist zu', 'der laden bleibt zu', 'es ist nicht alles gratis', 'alles gratis', 'lebensmittel', 'essen', 'ruhig bleiben', 'bitte'],
      en: ['to everyone from radio bridge seven', 'to everyone', 'attention everyone', "from ten o'clock", 'from ten', 'at ten', "ten o'clock", 'in front of the supermarket', 'at the supermarket', 'outside the supermarket', 'one bag per household', 'per household', 'per family', 'nobody can go inside', 'nobody may go inside', 'no one goes in', 'no need to come early', "don't come early", 'no need to go to linden strasse', 'the shop is closed', 'not everything is free', 'everything for free', 'food', 'please'],
    },
  },
};
