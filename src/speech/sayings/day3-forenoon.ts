// Day three, late morning: how people say what has to be said there, see day2-midday.ts for how to write it. The ids begin with d3m-
import type { Sayings } from '../understand.ts';
const each = (names: string[], says: string[]) => names.flatMap((n) => says.map((s) => `${n} ${s}`)), both = (a: string[], b: string[]) => a.flatMap((x) => b.map((y) => `${x} + ${y}`));
// ---- the announcement ----
const OFF = { de: ['aus', 'ab', 'ausschalten', 'abschalten', 'abdrehen', 'abstecken', 'aus stecken'], en: ['off', 'unplug'] };
const COOKER = { de: ['herd', 'herde', 'ofen', 'herdplatte', 'herdplatten'], en: ['cooker', 'cookers', 'stove', 'stoves', 'oven', 'ovens'] };
/** "Alles weg vom Herd und den Boiler aus" says nothing about the cooker being off, so "aus" stands beside it, or it is clear that the cooker is meant. */
const COOKER_OFF = {
  de: [...each(COOKER.de, ['aus', 'ab', 'bitte aus', 'bitte ab', 'muss aus', 'müssen aus', 'soll aus']), 'den herd und den boiler aus', 'den herd und die heizstrahler aus', 'den herd und die heizung aus', 'den herd und die klima geräte aus', ...both(COOKER.de, ['ausschalten', 'abschalten', 'abdrehen', 'abstecken']), 'stecker vom herd', 'herd + nicht + einschalten'],
  en: [...each(COOKER.en, ['off', 'has to be off', 'have to be off', 'must be off', 'and boiler off', 'and the boiler off', 'and heaters off', 'and the heaters off', 'switched off', 'turned off']), ...['turn off', 'switch off'].flatMap((v) => COOKER.en.flatMap((c) => [`${v} ${c}`, `${v} the ${c}`, `${v} your ${c}`, `${v} all ${c}`])), ...COOKER.en.flatMap((c) => [`unplug ${c}`, `unplug the ${c}`, `unplug your ${c}`]), "cooker + don't + on", "stove + don't + on"],
};
const HEAT = { de: ['heizstrahler', 'heizung', 'heizungen', 'boiler', 'klima geräte', 'klima gerät', 'klimaanlage', 'klimaanlagen'], en: ['heater', 'heaters', 'heating', 'boiler', 'boilers', 'air conditioner', 'air conditioners', 'air conditioning'] };
// ---- the quarters ----
/** How the names are said, and how the recogniser writes them. */
const Q = { de: { spital: ['spital', 'krankenhaus'], sonn: ['sonn wend', 'sonnen viertel'], west: ['weststadt', 'west'], linden: ['linden viertel', 'linden'] }, en: { spital: ['hospital'], sonn: ['sonnwend'], west: ['west'], linden: ['linden quarter', 'linden'] } };
const IS = { de: ['ist bereit', 'ist auch bereit', 'ist jetzt bereit', 'sind bereit', 'sind auch bereit', 'bereit', 'auch bereit', 'auch'], en: ['is ready', 'is ready too', 'is also ready', 'are ready', 'ready', 'ready too', 'too'] };
/** The name in the middle of a list of those that are ready. */
const AMONG = { de: ['und spital viertel', 'spital viertel', 'und sonn wend viertel', 'sonn wend viertel'], en: ['and hospital quarter', 'hospital quarter', 'and sonnwend quarter', 'sonnwend quarter'] };
const LINDEN = { de: [...each(Q.de.linden, IS.de), ...each(['linden viertel'], [...AMONG.de, 'und weststadt', 'weststadt'])], en: [...each(Q.en.linden, IS.en), ...each(['linden quarter'], [...AMONG.en, 'and west side', 'west side'])] };
const WEST = { de: [...each(['weststadt', 'west'], IS.de), ...each(['weststadt'], AMONG.de)], en: [...each(['west side', 'west'], IS.en), ...each(['west side'], AMONG.en)] };
/** All of them taken back at once. A single "nicht bereit" may belong to a quarter that really is not. */
const NONE = { de: ['sind nicht bereit', 'sind noch nicht bereit'], en: ['are not ready', 'are not ready yet'] };
const QUARTERS = { de: ['spital viertel ist bereit', 'sonn wend viertel ist bereit', 'spital viertel und sonn wend viertel sind bereit', 'spital viertel sonn wend viertel und weststadt sind bereit', 'weststadt ist bereit', 'linden viertel keine antwort', 'linden viertel antwortet nicht', 'weststadt noch nicht', 'frau', 'hier funk brücke sieben', 'bereit', 'sind bereit', 'und'], en: ['hospital quarter is ready', 'sonnwend quarter is ready', 'hospital quarter and sonnwend quarter are ready', 'hospital quarter sonnwend quarter and west side are ready', 'west side is ready', 'linden quarter no answer', "linden quarter doesn't answer", 'west side not yet', 'radio bridge seven here', 'ready', 'are ready', 'and'] };

export const SAYINGS: Sayings = {
  /** Who is stuck in the lift, for the dispatch centre. The staircase and how they are stand on the sheet and are not asked for; a wrong staircase is. */
  'd3m-lift': {
    parts: {
      count: {
        two: { de: ['petek + ploner', 'ploner + petek', 'zwei personen', 'zwei leute', 'zwei menschen', 'zwei mann', 'zwei männer', 'zwei herren', 'zwei bewohner', 'zwei stecken', 'stecken zwei', 'zwei sitzen', 'sitzen zwei', 'zwei stehen', 'zwei drin', 'zwei im lift', 'zwei im aufzug', 'sind zwei', 'zu zweit', 'alle zwei', 'alle beide'], en: ['petek + ploner', 'ploner + petek', 'two people', 'two persons', 'two men', 'two residents', 'two stuck', 'two are stuck', 'two inside', 'two in the lift', 'two in the elevator', 'two of them', 'both of them', 'there are two'] },
        other: { de: ['eine person', 'ein mann', 'drei personen', 'drei leute', 'vier personen', 'vier leute'], en: ['one person', 'one man', 'three people', 'three persons', 'four people'] },
      },
      lift: {
        '?': { de: ['lift ? wieder', 'lift geht ?', 'lift fährt ?', 'aufzug ? wieder', 'aufzug geht ?', 'aufzug fährt ?'], en: ['? again', 'working ?', 'works ?', 'running ?'] },
        works: { de: ['lift geht wieder', 'lift fährt wieder', 'aufzug geht wieder', 'aufzug fährt wieder'], en: ['working again', 'works again', 'running again'] },
        stuck: { de: ['lift', 'aufzug', 'fahrstuhl'], en: ['lift', 'elevator'] },
      },
      where: {
        other: { de: ['stiege eins', 'stiege drei', 'stiege vier', 'erste stiege', 'ersten stiege', 'dritte stiege', 'dritten stiege'], en: ['staircase one', 'staircase three', 'staircase four', 'first staircase', 'third staircase'] },
        right: { de: ['sonnwendhof', 'sonnen hof'], en: ['sonnwendhof'] },
      },
    },
    words: {
      de: ['an die leitstelle', 'zwei personen im lift', 'zwei personen stecken im lift fest', 'zwei leute stecken im lift', 'im lift eingeschlossen', 'im aufzug', 'der lift steht', 'im sonnwendhof', 'sonnwendhof stiege zwei', 'stiege zwei', 'zweite stiege', 'auf stiege zwei', 'wohlauf', 'beide wohlauf', 'es geht ihnen gut', 'beiden geht es gut', 'niemand verletzt', 'herr', 'die feuerwehr soll kommen', 'bitte feuerwehr schicken', 'bitte befreien', 'die tür ist einen spalt offen', 'mit eierlikör'],
      en: ['to dispatch', 'two people in the lift', 'two people stuck in the lift', 'two people are stuck in the elevator', 'in the lift', 'the lift is stuck', 'staircase two', 'second staircase', 'at the sonnwendhof', 'sonnwendhof staircase two', 'both well', "they're both fine", 'they are fine', 'nobody hurt', 'nobody is hurt', 'please send the fire brigade', 'please get them out', 'the door is open a crack', 'with egg liqueur'],
    },
  },
  /** To the neighbour who has heard of the bags for nothing yesterday. */
  'd3m-doubt': {
    parts: { choice: { no: { de: ['stimmt nicht', 'nicht gefragt', 'weiß ich nicht'], en: ['not true', "didn't ask", "don't know"] }, ok: {
      de: ['selber gefragt', 'selbst gefragt', 'selber nachgefragt', 'selbst nachgefragt', 'gefragt + selbst', 'gefragt + selber', 'habe gefragt', 'hab gefragt', 'hab ich gefragt', 'das stimmt', 'stimmt es', 'direkt von', 'vom netz betreiber', 'selber dabei', 'selbst dabei', 'steht neben mir', 'verlass dich'],
      en: ['asked myself', 'asked for myself', 'did ask myself', 'asked in person', 'asked her myself', 'i asked', "that's true", "it's true", 'straight from', 'checked it myself', 'checked myself', 'from the power grid', 'was there when', 'standing next to me', 'you can trust'],
    } } },
    words: { de: ['diesmal hab ich selber gefragt', 'diesmal', 'ja diesmal stimmt es', 'ja das stimmt', 'von der frau vom strom', 'die dame vom strom steht neben mir', 'hier funk brücke sieben'], en: ['this time i asked for myself', 'this time', "yes this time it's true", "yes that's true", 'the lady from the power company', 'radio bridge seven here'] },
  },
  /** The announcement before the power comes back. Only the sentences on the note are asked for. People act on it, so whatever says the opposite stands first and is asked for again. */
  'd3m-announce': {
    parts: {
      cooker: {
        mine: { de: ['mein herd ist'], en: ['my cooker is', 'my stove is'] },
        on: { de: each(['herd', 'herde', 'ofen'], ['ein', 'an', 'auf', 'einschalten', 'anschalten', 'aufdrehen']), en: ['cooker', 'stove', 'oven'].flatMap((c) => [`${c} on`, `turn on the ${c}`, `switch on the ${c}`]) },
        off: COOKER_OFF,
      },
      heat: {
        on: { de: each(HEAT.de, ['ein', 'an', 'einschalten', 'aufdrehen']), en: each(['heater', 'heaters', 'heating', 'boiler', 'boilers', 'conditioner', 'conditioners', 'conditioning'], ['on']) },
        off: { de: [...both(HEAT.de, OFF.de), 'stecker + heizstrahler', 'stecker + boiler'], en: both(HEAT.en, OFF.en) },
      },
      lamp: {
        '?': { de: ['lampe ?', 'lampen ?'], en: ['lamp ?', 'lamps ?'] },
        off: { de: each(['lampe', 'lampen', 'licht', 'lichter'], ['aus', 'ab', 'ausschalten', 'abdrehen', 'abschalten']), en: each(['lamp', 'lamps', 'light', 'lights'], ['off']) },
        on: { de: ['lampe', 'lampen', ...both(['licht'], ['einschalten', 'aufdrehen', 'brennen', 'anlassen', 'anmachen', 'einlassen'])], en: ['lamp', ...both(['light', 'lights'], ['on'])] },
      },
      lift: { no: {
        de: [...both(['lift', 'aufzug'], ['nicht', 'keiner', 'niemand', 'meiden']), 'weg vom lift', 'weg vom aufzug', 'kein lift', 'kein aufzug', 'statt lift', 'statt dem lift', 'statt dem aufzug', 'stiege nehmen', 'stiegen nehmen', 'nehmt die stiege', 'nehmt die stiegen', 'zu fuß gehen', 'über die stiege'],
        en: [...both(['lift', 'lifts', 'elevator', 'elevators'], ["don't", 'not', 'nobody', 'no one', 'avoid', 'stay out']), 'no lift', 'no elevator', 'take the stairs', 'use the stairs'],
      } },
      water: { run: { de: both(['wasser'], ['rinnen', 'laufen', 'klar']), en: both(['water', 'tap', 'taps'], ['run', 'running', 'clear']) } },
      cloth: {
        unready: { de: ['nicht bereit + tuch', 'nicht fertig + tuch'], en: ["isn't ready + cloth", "aren't ready + cloth", 'not ready + cloth'] },
        white: {
          de: ['weißes tuch', 'ein weißes tuch', 'weiße tuch', 'weißes handtuch', 'weiße fahne', 'tuch + fenster', 'tuch + bereit', 'handtuch + fenster', 'was weißes + fenster'],
          en: ['white cloth', 'a white cloth', 'white towel', 'white sheet', 'white flag', 'cloth + window', 'cloth + ready', 'towel + window', 'something white + window'],
        },
      },
    },
    words: {
      de: ['an alle von funk brücke sieben', 'an alle', 'bevor der strom kommt', 'wenn der strom kommt', 'der strom kommt', 'den herd ausschalten', 'herd aus', 'dreht den herd ab', 'schaltet den herd aus', 'die herde abdrehen', 'zieht den stecker vom herd', 'und alles weg was drauf steht', 'alles weg vom herd', 'heizstrahler und boiler aus', 'klima geräte und boiler aus', 'eine lampe einschalten', 'eine lampe', 'dann merkt ihr wann er da ist', 'nicht mit dem lift fahren', 'keiner fährt mit dem lift', 'bleibt weg vom lift', 'nehmt die stiege statt dem lift', 'mit dem lift', 'mit dem aufzug', 'das erste wasser rinnen lassen', 'bis es klar ist', 'wer bereit ist hängt ein weißes tuch ins fenster', 'wer bereit ist', 'ins fenster hängen', 'ins fenster', 'und', 'bitte'],
      en: ['to everyone this is radio bridge seven', 'to everyone', 'before the power comes back', 'when the power comes back', 'cooker off', 'turn off the cooker', 'turn the cooker off', 'switch off the stove', 'unplug the cooker', 'take away anything standing on it', 'take everything off the cooker', 'electric heaters and boilers off', 'air conditioners and boilers off', 'unplug the heaters', 'switch on one lamp', 'leave one lamp on', "then you'll know when it's back", "don't use the lift", "don't take the lift", 'nobody uses the lift', 'let the first water run', "until it's clear", "anyone who's ready", 'hang a white cloth in the window', 'in the window', 'and', 'please'],
    },
  },
  /** The first call for the Lindenviertel, after Frau Kofler. Whoever says that it is ready calls nobody. */
  'd3m-call': {
    parts: { choice: {
      claims: { de: ['linden viertel ist bereit', 'linden viertel ist auch bereit'], en: ['linden quarter is ready', 'linden quarter is ready too'] },
      ok: { de: ['linden viertel', 'linden bitte'], en: ['linden quarter', 'linden please', 'linden do you'] },
    } },
    words: { de: ['verstanden linden viertel bitte kommen', 'linden viertel von funk brücke sieben kommen', 'linden viertel bitte melden', 'linden viertel seid ihr bereit', 'hört mich wer', 'ist jemand im linden viertel', 'danke frau', 'danke'], en: ['understood linden quarter come in please', 'linden quarter this is radio bridge seven over', 'linden quarter please answer', 'linden quarter are you ready', 'can anybody hear me', 'is anybody there', 'thank you'] },
  },
  /** To Petek, who has said "Passt schon". Whoever asks may say "bereit" as well, so asking stands first. */
  'd3m-fine': {
    parts: { choice: {
      '?': { de: ['? ihr wirklich bereit', '? sie wirklich bereit', '? sie ? bereit', 'bereit oder ?', '? oder nicht'], en: ['? you really ready', 'ready or ?'] },
      ask: {
        de: ['was heißt das', 'was heißt passt', 'was heißt bereit', 'was soll das heißen', 'was soll des heißen', 'was bedeutet', 'was meinst du', 'was meinen sie', 'wie meinst du das', 'wie meinen sie das', 'ja oder nein', 'ist das ein ja', 'kein ja', 'ein klares ja', 'seid ihr bereit', 'seid ihr jetzt bereit', 'seid ihr wirklich bereit', 'sind sie bereit', 'sind sie wirklich bereit', 'sind alle bereit', 'bereit oder nicht', 'bereit oder nein', 'seid ihr sicher', 'sind sie sicher', 'bist du sicher', 'ist alles aus', 'ist der herd aus', 'alle herde aus', 'nicht verstanden', 'noch einmal bitte', 'bitte noch einmal', 'genauer bitte', 'bitte genauer'],
        en: ["what's that mean", 'what does that mean', 'what does + mean', 'what do you mean', 'how do you mean', 'meaning what', 'yes or no', 'is that a yes', 'not a yes', "isn't a yes", 'a clear yes', 'are you ready', 'are you really ready', 'is everyone ready', 'ready or not', 'are you sure', 'is everything off', 'is the cooker off', 'cookers off', 'cookers really off', "didn't understand", 'not understood', 'say again', 'say that again', 'once more please', 'more precise'],
      },
      ready: {
        de: ['bereit verstanden', 'verstanden', 'bereit', 'alles klar', 'ist notiert', 'super danke', 'gut danke', 'passt danke', 'passt schon danke', 'haken wir'],
        en: ['ready understood', 'understood', 'ready', 'all clear', 'got it', 'copy that', 'noted', 'great thanks', 'fine thanks', 'fine thank you', 'all right thanks', "that's done"],
      },
    } },
    words: { de: ['passt schon was heißt das', 'passt schon', 'herr', 'sonn wend viertel', 'seid ihr bereit ja oder nein', 'hier funk brücke sieben', 'sonn wend viertel bereit verstanden'], en: ['should be fine what does that mean', 'should be fine', "it'll do", 'sonnwend quarter', 'are you ready yes or no', 'radio bridge seven here', 'sonnwend quarter ready understood'] },
  },
  /** To Frau Stromberger. Both quarters have to be named; whoever adds one that has not said yes is asked again. */
  'd3m-early': {
    parts: { choice: { '?': { de: ['west stadt ? bereit', 'west stadt sind ?', 'weststadt ? bereit', 'weststadt sind ?'], en: ['west ? are', 'west side ? ready', 'west side are ?'] }, wrong: { de: [...LINDEN.de, ...WEST.de, ...NONE.de], en: [...LINDEN.en, ...WEST.en, ...NONE.en] }, ok: { de: both(Q.de.spital, Q.de.sonn), en: both(Q.en.spital, Q.en.sonn) } } },
    words: QUARTERS,
  },
  /** The same when the west has answered: all three. */
  'd3m-early-west': {
    parts: { choice: { wrong: { de: [...LINDEN.de, ...NONE.de], en: [...LINDEN.en, ...NONE.en] }, ok: { de: both(both(Q.de.spital, Q.de.sonn), Q.de.west), en: both(both(Q.en.spital, Q.en.sonn), Q.en.west) } } },
    words: QUARTERS,
  },
  /** "Und das Lindenviertel?" "Keine" and "nicht" are the content here, so they stand in the ways. A guess follows the player to the last page: it needs clear words. "Ja", "kein Problem" or "ich glaub schon" are none, and both in one sentence is none either; then he is asked again. */
  'd3m-linden': {
    parts: { choice: {
      both: { de: both(['keine antwort', 'antwortet nicht', 'meldet sich nicht', 'nichts gehört'], ['schon passen', 'passt schon']), en: both(['no answer', "doesn't answer", 'not answering', 'heard nothing'], ['be fine', 'be okay']) },
      honest: {
        de: ['keine antwort', 'antwortet nicht', 'antworten nicht', 'antwortet niemand', 'antwortet keiner', 'niemand antwortet', 'keiner antwortet', 'nicht geantwortet', 'keiner geantwortet', 'niemand geantwortet', 'meldet sich nicht', 'melden sich nicht', 'meldet sich niemand', 'meldet sich keiner', 'niemand meldet sich', 'keiner meldet sich', 'nicht gemeldet', 'nichts gehört', 'nix gehört', 'höre nichts', 'hör nichts', 'hör ich nichts', 'hör ich nix', 'nichts zu hören', 'nur rauschen', 'weiß ich nicht', 'weiß nicht', 'wissen wir nicht', 'weiß keiner', 'weiß niemand', 'keine ahnung', 'nicht bereit', 'noch nicht', 'niemand erreicht', 'nicht erreicht', 'kein funk gerät', 'niemand ein funk gerät', 'keiner ein funk gerät', 'keine rückmeldung', 'keine meldung'],
        en: ['no answer', 'no reply', 'no response', "doesn't answer", "don't answer", "didn't answer", "hasn't answered", "haven't answered", 'never answered', 'not answering', 'not responding', 'nobody answers', 'nobody is answering', 'no one answers', 'no one is answering', 'nobody answered', 'no one answered', 'heard nothing', 'nothing heard', "haven't heard", 'hear nothing', 'only static', 'just static', 'only noise', "don't know", 'do not know', 'nobody knows', 'no idea', 'not ready', 'not yet', "can't reach", 'no radio', 'nobody + has a radio', 'no one + has a radio', 'silence', 'silent'],
      },
      guess: {
        de: ['wird schon passen', 'wird schon gehen', 'passt schon', 'linden viertel passt', ...each(['linden viertel', 'linden'], IS.de), 'die sind bereit', 'die sind auch bereit', 'sicher bereit', 'sicher auch bereit', 'schalt nur ein', 'schalt es ein'],
        en: ['will be fine', "it'll be fine", "they'll be fine", 'should be fine', 'should be okay', 'linden quarter is fine', ...each(['linden quarter', 'linden'], IS.en), "they're ready", 'they are ready', 'just switch it on'],
      },
    } },
    words: { de: ['linden viertel keine antwort', 'das linden viertel antwortet nicht', 'linden viertel wird schon passen', 'das linden viertel', 'von dort', 'dort hat niemand ein funk gerät', 'kein problem', 'ich glaub schon', 'vielleicht', 'hier funk brücke sieben'], en: ['linden quarter no answer', "the linden quarter doesn't answer", 'linden quarter should be fine', 'the linden quarter', 'from there', 'nobody there has a radio', 'no problem', 'i think so', 'maybe', 'radio bridge seven here'] },
  },
};
