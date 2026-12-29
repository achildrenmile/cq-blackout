// Day three, late morning: how people say what has to be said there, see day2-midday.ts for how to write it. The ids begin with d3m-
import type { Sayings } from '../understand.ts';
const OFF = { de: ['aus', 'ausschalten', 'abschalten', 'abdrehen', 'abstecken', 'aus stecken'], en: ['off', 'unplug'] }, pairs = (things: string[], what: string[]) => things.flatMap((t) => what.map((w) => `${t} + ${w}`));
/** How the names of the quarters are said, and how the recogniser writes them. "weststadt" is one word to it, so three quarters fit into one way. */
const Q = { de: { spital: ['spital', 'spital viertel', 'krankenhaus'], sonn: ['sonn wend', 'sonn wend viertel', 'sonnen viertel'], west: ['weststadt'], linden: ['linden viertel', 'linden'] }, en: { spital: ['hospital', 'hospital quarter'], sonn: ['sun wend', 'son wend', 'sun wend quarter', 'son wend quarter'], west: ['west', 'west side'], linden: ['linden quarter', 'linden'] } };
const each = (names: string[], says: string[]) => names.flatMap((n) => says.map((s) => `${n} ${s}`)), both = (a: string[], b: string[]) => a.flatMap((x) => b.map((y) => `${x} + ${y}`));
/** Named in one breath with one that is ready. */
const beside = (names: string[], ready: string[], and: string) => names.flatMap((n) => ready.flatMap((r) => [`${r} ${n}`, `${r} ${and} ${n}`, `${n} ${r}`, `${n} ${and} ${r}`]));
const IS = { de: ['ist bereit', 'ist auch bereit', 'sind bereit', 'sind auch bereit', 'bereit', 'auch', 'auch bereit'], en: ['is ready', 'is ready too', 'is also ready', 'are ready', 'ready', 'too', 'as well'] }, NOT_YET = { de: ['ist nicht bereit', 'sind nicht bereit', 'nicht bereit', 'ist noch nicht bereit', 'noch nicht bereit', 'noch nicht'], en: ["isn't ready", 'is not ready', "aren't ready", 'are not ready', 'not ready', 'is not ready yet', 'not yet'] };
/** Whoever claims too much, or takes one back, is asked again: no quarter is ever reported ready by mistake. */
const tooMuch = (l: 'de' | 'en', more: 'west'[] = []) => { const q = Q[l], ready = [...q.spital, ...q.sonn], claimed = ['linden' as const, ...more].flatMap((k) => q[k]); return [...each(claimed, IS[l]), ...beside(claimed, ready, l === 'de' ? 'und' : 'and'), ...each([...ready, ...(more.length ? [] : q.west)], NOT_YET[l]), ...(l === 'de' ? ['alle viertel', 'alle sind bereit'] : ['all quarters', 'everyone is ready', "everybody's ready", 'all of them'])]; };
const QUARTERS = { de: ['spital viertel ist bereit', 'sonn wend viertel ist bereit', 'spital viertel und sonn wend viertel sind bereit', 'spital viertel sonn wend viertel und weststadt sind bereit', 'weststadt ist bereit', 'linden viertel keine antwort', 'linden viertel antwortet nicht', 'weststadt noch nicht', 'frau stromberg', 'hier funk brücke sieben', 'bereit', 'sind bereit', 'und'], en: ['hospital quarter is ready', 'sun wend quarter is ready', 'hospital quarter and sun wend quarter are ready', 'hospital quarter sun wend quarter and west side are ready', 'west side is ready', 'linden quarter no answer', "linden quarter doesn't answer", 'west side not yet', 'radio bridge seven here', 'ready', 'are ready', 'and'] };
export const SAYINGS: Sayings = {
  /** Who is stuck in the lift, for the dispatch centre. */
  'd3m-lift': {
    parts: {
      count: {
        two: { de: ['zwei personen', 'zwei leute', 'zwei menschen', 'zwei männer', 'zwei herren', 'zwei bewohner', 'zwei stecken', 'zwei sitzen', 'zwei stehen', 'zwei im lift', 'zwei im aufzug', 'sind zwei', 'sind zu zweit', 'zu zweit', 'alle zwei', 'alle beide'], en: ['two people', 'two persons', 'two men', 'two residents', 'two stuck', 'two are stuck', 'two in the lift', 'two in the elevator', 'two of them', 'both of them', 'there are two'] },
        other: { de: ['eine person', 'ein mann', 'drei personen', 'drei leute', 'vier personen', 'vier leute'], en: ['one person', 'one man', 'three people', 'three persons', 'four people'] },
      },
      house: { right: { de: ['sonn wend hof', 'sonnen hof', 'sonnwendhof'], en: ['sonnwendhof'] } },
      stairs: {
        two: { de: ['stiege zwei', 'stiege zwo', 'stiege nummer zwei', 'zweite stiege', 'zweiten stiege', 'zweier stiege', 'stiegenhaus zwei'], en: ['staircase two', 'staircase number two', 'second staircase', 'stairway two', 'stairwell two', 'stairs two', 'entrance two'] },
        other: { de: ['stiege eins', 'stiege drei', 'stiege vier', 'erste stiege', 'ersten stiege', 'dritte stiege', 'dritten stiege'], en: ['staircase one', 'staircase three', 'staircase four', 'first staircase', 'third staircase'] },
      },
      well: {
        yes: { de: ['wohlauf', 'wohl auf', 'geht + gut', 'geht es gut', 'niemand verletzt', 'niemand ist verletzt', 'keiner verletzt', 'keiner ist verletzt', 'nicht verletzt', 'unverletzt', 'gesund', 'alles in ordnung', 'alles okay', 'nichts passiert', 'gut gelaunt'], en: ['both well', 'are well', 'both fine', 'are fine', "they're fine", 'both okay', 'are okay', "they're okay", 'both ok', 'nobody hurt', 'nobody is hurt', 'no one hurt', 'no one is hurt', 'not hurt', 'not injured', 'unhurt', 'nobody injured', 'all right', 'alright', 'in good spirits'] },
        no: { de: ['verletzt', 'geht nicht gut', 'geht ihnen nicht gut', 'geht es nicht gut', 'schlecht'], en: ['hurt', 'injured', 'not well', 'not fine', 'not okay'] },
      },
    },
    words: {
      de: ['an die leitstelle', 'zwei personen im lift', 'zwei personen stecken im lift fest', 'zwei leute stecken im lift', 'im aufzug', 'im lift', 'der lift steht', 'im sonn wend hof', 'sonn wend hof stiege zwei', 'auf stiege zwei', 'beide wohlauf', 'es geht ihnen gut', 'beiden geht es gut', 'herr', 'sein besuch', 'die feuerwehr soll kommen', 'bitte feuerwehr schicken', 'die tür ist einen spalt offen', 'mit eierlikör'],
      en: ['to dispatch', 'two people in the lift', 'two people stuck in the lift', 'two people are stuck in the elevator', 'in the lift', 'the lift is stuck', 'staircase two', 'at the sonnwendhof', 'sonnwendhof staircase two', 'both well', "they're both fine", 'they are fine', 'nobody is hurt', 'please send the fire brigade', 'the door is open a crack', 'with egg liqueur'],
    },
  },
  /** To Petek, who has said "Passt schon". Whoever asks may say "bereit" as well, so asking stands first. */
  'd3m-fine': {
    parts: { choice: {
      ask: {
        de: ['was heißt das', 'was heißt', 'das heißt was', 'was soll das heißen', 'was bedeutet', 'was meinst du', 'was meinen sie', 'wie meinst du das', 'wie meinen sie das', 'ja oder nein', 'ist das ein ja', 'kein ja', 'ein klares ja', 'seid ihr bereit', 'seid ihr jetzt bereit', 'seid ihr wirklich bereit', 'sind sie bereit', 'sind sie wirklich bereit', 'sind alle bereit', 'bereit oder nicht', 'bereit oder nein', 'seid ihr sicher', 'sind sie sicher', 'bist du sicher', 'ist alles aus', 'ist der herd aus', 'nicht verstanden', 'noch einmal bitte', 'bitte noch einmal', 'genauer bitte', 'bitte genauer'],
        en: ["what's that mean", 'what does that mean', 'what does + mean', 'what do you mean', 'meaning what', 'yes or no', 'is that a yes', 'not a yes', 'a clear yes', 'are you ready', 'are you really ready', 'is everyone ready', 'ready or not', 'are you sure', 'is everything off', 'is the cooker off', "didn't understand", 'say again', 'say that again', 'once more please'],
      },
      ready: {
        de: ['bereit verstanden', 'verstanden', 'bereit', 'alles klar', 'ist notiert'],
        en: ['ready understood', 'understood', 'ready', 'all clear', 'got it', 'copy that', 'noted'],
      },
    } },
    words: { de: ['passt schon was heißt das', 'passt schon', 'herr', 'sonn wend viertel', 'seid ihr bereit ja oder nein', 'hier funk brücke sieben', 'sonn wend viertel bereit verstanden'], en: ['should be fine what does that mean', 'should be fine', "it'll do", 'sun wend quarter', 'are you ready yes or no', 'radio bridge seven here', 'sun wend quarter ready understood'] },
  },
  /** To Frau Stromberger. Both quarters have to be named; one that has not answered leads to the question. */
  'd3m-early': {
    parts: { choice: { wrong: { de: tooMuch('de', ['west']), en: tooMuch('en', ['west']) }, ok: { de: both(Q.de.spital, Q.de.sonn), en: both(Q.en.spital, Q.en.sonn) } } },
    words: QUARTERS,
  },
  /** The same when the west has answered: all three. */
  'd3m-early-west': {
    parts: { choice: { wrong: { de: tooMuch('de'), en: tooMuch('en') }, ok: { de: both(both(Q.de.spital, Q.de.sonn), Q.de.west), en: both(both(Q.en.spital, Q.en.sonn), Q.en.west) } } },
    words: QUARTERS,
  },
  /** "Und das Lindenviertel?" Whoever says that nobody has answered is honest, whatever he hopes besides. A guess needs clear words: a mere "ja" is none. */
  'd3m-linden': {
    parts: { choice: {
      honest: {
        de: ['keine antwort', 'antwortet nicht', 'antworten nicht', 'antwortet niemand', 'antwortet keiner', 'niemand antwortet', 'keiner antwortet', 'nicht geantwortet', 'meldet sich nicht', 'melden sich nicht', 'meldet sich niemand', 'meldet sich keiner', 'niemand meldet sich', 'keiner meldet sich', 'nicht gemeldet', 'nichts gehört', 'höre nichts', 'hör nichts', 'nichts zu hören', 'nur rauschen', 'weiß ich nicht', 'weiß nicht', 'wissen wir nicht', 'weiß keiner', 'weiß niemand', 'keine ahnung', 'nicht bereit', 'noch nicht', 'niemand erreicht', 'nicht erreicht', 'kein funkgerät', 'kein funk gerät', 'keine rückmeldung', 'keine meldung'],
        en: ['no answer', 'no reply', 'no response', "doesn't answer", "don't answer", "didn't answer", "hasn't answered", "haven't answered", 'not answering', 'not responding', 'nobody answers', 'nobody is answering', 'no one answers', 'no one is answering', 'nobody answered', 'no one answered', 'heard nothing', 'nothing heard', "haven't heard", 'hear nothing', 'only static', 'just static', 'only noise', "don't know", 'do not know', 'nobody knows', 'no idea', 'not ready', 'not yet', "can't reach", 'no radio', 'silence', 'silent'],
      },
      guess: {
        de: ['wird schon passen', 'wird schon', 'passt schon', 'wird passen', 'ist bereit', 'sind bereit', 'auch bereit', 'viertel bereit', 'sicher bereit'],
        en: ['will be fine', "it'll be fine", "they'll be fine", 'should be fine', 'be fine', 'be okay', 'be all right', 'is ready', 'are ready', "they're ready", 'also ready', 'quarter ready'],
      },
    } },
    words: { de: ['linden viertel keine antwort', 'das linden viertel antwortet nicht', 'linden viertel wird schon passen', 'das linden viertel', 'von dort', 'dort hat niemand ein funk gerät', 'hier funk brücke sieben'], en: ['linden quarter no answer', "the linden quarter doesn't answer", 'linden quarter will be fine', 'the linden quarter', 'from there', 'nobody there has a radio', 'radio bridge seven here'] },
  },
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
