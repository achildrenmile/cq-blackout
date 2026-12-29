// Day three, late morning: how people say what has to be said there, see day2-midday.ts for how to write it. The ids begin with d3m-
import type { Sayings } from '../understand.ts';
const OFF = { de: ['aus', 'ausschalten', 'abschalten', 'abdrehen', 'abstecken', 'aus stecken'], en: ['off', 'unplug'] }, pairs = (things: string[], what: string[]) => things.flatMap((t) => what.map((w) => `${t} + ${w}`));
export const SAYINGS: Sayings = {
  /** The announcement before the power comes back. Only the sentences on the note are asked for. */
  'd3m-announce': {
    parts: {
      cooker: {
        on: { de: ['herd ein', 'herd einschalten'], en: ['cooker on', 'stove on', 'turn on the cooker', 'switch on the cooker', 'turn on the stove', 'switch on the stove'] },
        off: { de: pairs(['herd', 'ofen', 'herdplatte', 'herdplatten'], OFF.de).concat('herd + nicht + einschalten'), en: pairs(['cooker', 'cookers', 'stove', 'stoves', 'oven', 'ovens'], OFF.en).concat("cooker + don't + on", "stove + don't + on") },
      },
      heat: { off: {
        de: pairs(['heizstrahler', 'heizung', 'heizungen', 'boiler', 'klima geräte', 'klima gerät', 'klimaanlage', 'klimaanlagen'], OFF.de),
        en: pairs(['heater', 'heaters', 'heating', 'boiler', 'boilers', 'air conditioner', 'air conditioners', 'air conditioning'], OFF.en),
      } },
      lamp: { on: { de: ['lampe', 'lampen', ...pairs(['licht'], ['einschalten', 'aufdrehen', 'brennen', 'anlassen', 'anmachen', 'einlassen'])], en: ['lamp', ...pairs(['light', 'lights'], ['on'])] } },
      lift: { no: {
        de: [...pairs(['lift', 'aufzug'], ['nicht', 'keiner', 'niemand', 'meiden']), 'kein lift', 'kein aufzug', 'statt lift', 'stiege nehmen', 'stiegen nehmen', 'zu fuß gehen', 'über die stiege'],
        en: [...pairs(['lift', 'lifts', 'elevator', 'elevators'], ["don't", 'not', 'nobody', 'no one', 'avoid', 'stay out']), 'no lift', 'no elevator', 'take the stairs', 'use the stairs'],
      } },
      water: { run: { de: pairs(['wasser'], ['rinnen', 'laufen', 'klar']), en: pairs(['water', 'tap', 'taps'], ['run', 'running', 'clear']) } },
      cloth: { white: {
        de: ['weißes tuch', 'ein weißes tuch', 'weiße tuch', 'weißes handtuch', 'weiße fahne', 'tuch + fenster', 'tuch + bereit', 'handtuch + fenster', 'was weißes + fenster'],
        en: ['white cloth', 'a white cloth', 'white towel', 'white sheet', 'white flag', 'cloth + window', 'cloth + ready', 'towel + window', 'something white + window'],
      } },
    },
    words: {
      de: ['an alle von funk brücke sieben', 'an alle', 'bevor der strom kommt', 'wenn der strom kommt', 'der strom kommt', 'den herd ausschalten', 'herd aus', 'und alles weg was drauf steht', 'alles weg vom herd', 'heizstrahler und boiler aus', 'klima geräte und boiler aus', 'eine lampe einschalten', 'eine lampe', 'dann merkt ihr wann er da ist', 'nicht mit dem lift fahren', 'mit dem lift', 'mit dem aufzug', 'das erste wasser rinnen lassen', 'bis es klar ist', 'wer bereit ist hängt ein weißes tuch ins fenster', 'wer bereit ist', 'ins fenster hängen', 'ins fenster', 'und', 'bitte'],
      en: ['to everyone this is radio bridge seven', 'to everyone', 'before the power comes back', 'when the power comes back', 'cooker off', 'turn off the cooker', 'turn the cooker off', 'switch off the stove', 'take away anything standing on it', 'electric heaters and boilers off', 'air conditioners and boilers off', 'switch on one lamp', 'leave one lamp on', "then you'll know when it's back", "don't use the lift", "don't take the lift", 'let the first water run', "until it's clear", "anyone who's ready", 'hang a white cloth in the window', 'in the window', 'and', 'please'],
    },
  },
};
