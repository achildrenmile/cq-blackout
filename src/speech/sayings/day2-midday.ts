// Day two, midday: how people say what has to be said there. The ids begin with d2m-
// { saying: { parts: { part: { option: { de: [ways], en: [ways] } } }, words } }
// A way is a word or a phrase ("ein sackerl"), or several of them that all have to come, in any order and with others in between ("zehn + supermarkt"). Small letters, numbers as words, as Vosk writes them.
// When a message fits several options, the first one in the list counts, so what says more stands first. A "not" in front or in between spoils a way, unless it belongs to the way.
// words: what else people say here. Without it Vosk has to press everything into the ways.
// An option `no` is never offered in a window: it stands first and takes what must not count, above all the wrong side, a denial that comes after its word, and the wrong place. Then the player is asked again.
// `left!` stands before it: whoever guides says the right side and rules out the wrong one in the same breath, "links, nicht rechts". Only the whole phrase counts for that.
// `?` as an option is never an answer, the player is asked again. `?` in a way stands for a word that the recogniser has not understood: "fahr weiter ?" may have been "fahr weiter weg".
import type { Sayings } from '../understand.ts';
/** Denials that hold for the whole sentence, wherever the word stands that is denied. */
const NEVER = { de: ['niemals', 'nie', 'auf keinen fall', 'bloß nicht', 'ist falsch', 'wäre falsch', 'ist es nicht', 'nicht beim', 'nicht bei', 'weder'], en: ['never', 'is wrong', "isn't right", "mustn't", "shouldn't", "don't you", 'neither'] };
export const SAYINGS: Sayings = {
  /** To everybody on PMR. b: it also tells that nobody watches the small shop. It says everything that a says, so it stands before it. c: there is nothing at all. no: the rumour itself, another time, or that people may go inside. */
  'd2m-tell': {
    parts: { choice: {
      '?': { de: ['alles ?', 'ab ?', '? acht', '? sieben gibt', 'in der ? ist', 'laden ist ?', 'andere ? ist', 'in den supermarkt ?'], en: ['everything is ?', 'everything ? free', 'from ?', '? eight', 'in ? street', 'shop is ?', 'other ? is', 'everybody ? go', 'everybody can ?', 'everyone ? go', 'everyone can ?'] },
      no: {
        de: ['alles gratis', 'alles umsonst', 'dürfen + hinein', 'dürft + hinein', 'dürfen + hineingehen', 'ab sieben', 'ab acht', 'ab neun', 'ab elf', 'ab zwölf', 'um sieben', 'um acht', 'um neun', 'um elf', 'um zwölf'],
        en: ['everything is free', "everything's free", 'everything for free', 'everybody can go', 'everyone can go', 'you can go inside', 'you can go in', 'everybody may go', 'everyone may go', 'from seven', 'from eight', 'from nine', 'from eleven', 'from twelve', 'at seven', 'at eight', 'at nine', 'at eleven', 'at twelve'],
      },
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
  /** To the dispatch centre on 2 m: is everything at the supermarket free? */
  'd2m-question': {
    parts: {
      shop: { shop: { de: ['supermarkt', 'markt', 'geschäft'], en: ['supermarket', 'market', 'store', 'shop'] } },
      free: {
        no: { de: ['nichts gratis', 'nichts umsonst'], en: ['nothing is free', "nothing's free", 'nothing free'] },
        free: { de: ['gratis', 'umsonst', 'verschenkt', 'verschenken', 'geschenkt', 'kostenlos', 'nicht alles gratis'], en: ['free', 'giving everything away', 'gives everything away', 'giving it away', 'giving away', 'for nothing', 'not everything is free'] },
      },
    },
    words: {
      de: ['stimmt das', 'stimmt es', 'ist das wahr', 'ist da was dran', 'was ist dran', 'eine frage', 'am funk heißt es', 'die leute sagen', 'beim supermarkt', 'im supermarkt', 'der supermarkt', 'ist alles gratis', 'ist wirklich alles gratis', 'gibt es alles umsonst', 'soll alles gratis sein', 'das gerücht'],
      en: ['is it true', 'is that true', 'is there any truth in it', 'a question', 'people say', 'they say', 'people on the radio say', 'at the supermarket', 'the supermarket', 'everything is free', 'is everything free', 'is everything really free', 'handing out everything for free', 'the rumour', 'can you confirm'],
    },
  },
  /** Niko in front of the crowd. back protects him, so it wins when both are said. */
  'd2m-crowd': {
    parts: { choice: {
      no: {
        de: ['geh hinein', 'geh rein', 'niemand + verletzt', 'niemand + passiert', 'nichts passiert'],
        en: ['go in and', 'go in there', 'go inside', 'nobody + hurt', 'nobody + injured', 'no one + hurt'],
      },
      back: {
        de: ['am rand', 'an den rand', 'geh nicht hinein', 'nicht hinein', 'nicht hineingehen', 'geh nicht rein', 'nicht rein', 'nicht eini', 'bleib draußen', 'bleib heraußen', 'bleib weg', 'bleib da weg', 'bleib dort weg', 'geh weg', 'halt dich fern', 'halt dich raus', 'misch dich nicht ein', 'nicht einmischen', 'nicht zu nahe', 'nicht zu nah', 'abstand', 'bleib zurück', 'pass auf dich auf'],
        en: ['the edge', "don't go in", "don't go in there", "don't you go in", "don't go inside", 'do not go in', 'do not go inside', 'not go in', 'stay outside', 'stay out', 'stay away', 'stay back', 'keep away', 'keep back', 'keep out', 'your distance', "don't get involved", "don't go near", "don't get too close"],
      },
      ask: {
        de: ['was passiert', 'etwas passiert', 'wem + passiert', 'jemand + passiert', 'verletzt', 'verletzte', 'weh getan', 'in ordnung', 'allen gut', 'braucht + hilfe', 'brauchen + hilfe', 'rettung', 'einen arzt'],
        en: ['hurt', 'injured', 'injuries', 'anything happened', 'happened to anyone', 'happened to anybody', 'everyone okay', 'everybody okay', 'everyone all right', 'everybody all right', 'need help', 'needs help', 'ambulance', 'a doctor'],
      },
    } },
    words: {
      de: ['ist wem was passiert', 'ist jemand verletzt', 'ist wer verletzt', 'gibt es verletzte', 'hat sich wer weh getan', 'sind alle in ordnung', 'geht es allen gut', 'braucht jemand hilfe', 'brauchen wir die rettung', 'geh da nicht hinein', 'bleib am rand', 'komm nicht zu nahe hin', 'schau nur zu', 'niko'],
      en: ['is anybody hurt', 'is anyone hurt', 'did somebody get hurt', 'is anyone injured', 'are there any injuries', 'is everyone okay', 'does anyone need help', 'has anything happened to anyone', 'do we need an ambulance', "don't go in there", 'stay at the edge', 'keep away from there', 'just watch', 'be careful', 'niko'],
    },
  },
  // ---- Rudi and Vera's map. A wrong side must never be taken for the right one: whoever says both is asked again. ----
  /** The roundabout: where the fish is looking, into town. An exit has no first one, and streets he does not know. */
  'd2m-fish': {
    parts: { choice: {
      no: {
        de: [...NEVER.de, 'falsche richtung', 'hinschaut nicht', 'nicht hinschaut', 'nicht wo der fisch', 'nicht dorthin', 'nicht dahin', 'nicht dem fisch nach', 'nicht in die stadt', 'nicht hin', 'zurück', 'umdrehen', 'dreh um', 'kehr um', 'hinter dem fisch', 'hinter den fisch', 'gegenteil', 'gegenüber', 'andere richtung', 'anderen richtung'],
        en: [...NEVER.en, "don't go", "isn't looking", 'not looking', "isn't facing", 'not facing', "isn't pointing", 'not pointing', 'not where', 'not the way', 'not into town', "don't follow", 'go back', 'turn back', 'turn around', 'turn round', 'behind the fish', 'other way', 'other direction', 'opposite', 'away from the fish'],
      },
      look: {
        de: ['fisch + hinschaut', 'fisch + hin schaut', 'fisch + hinsieht', 'fisch + hin zeigt', 'der fisch schaut', 'fisch schaut in die stadt', 'der fisch zeigt', 'dem fisch nach', 'fisch hinterher', 'folge dem fisch', 'folg dem fisch', 'blick + fisch', 'nase + fisch', 'kopf + fisch', 'maul + fisch', 'fisch kopf', 'in die stadt', 'richtung stadt'],
        en: ['fish is looking', 'fish looks', "fish's looking", 'fish is facing', 'fish faces', 'fish is pointing', 'fish points', 'follow the fish', "fish's nose", "fish's head", 'nose of the fish', 'head of the fish', 'into town', 'towards town', 'into the town'],
      },
      second: { de: ['zweite ausfahrt', 'zweiten ausfahrt', 'zweite', 'zweiten', 'ausfahrt zwei', 'ausfahrt nummer zwei'], en: ['second exit', 'second one', 'second turning', 'second turn', 'the second', 'exit two', 'exit number two'] },
      street: { de: ['stern straße', 'ahorn straße'], en: ['stern strasse', 'horn strasse'] },
    } },
    words: {
      de: ['rudi', 'fahr dorthin wo der fisch hinschaut', 'fahr in die richtung in die der fisch schaut', 'wo der fisch hinschaut', 'dem fisch nach', 'in die stadt hinein', 'nimm die zweite ausfahrt', 'nimm die ausfahrt', 'die erste ausfahrt', 'die dritte ausfahrt', 'beim fisch', 'beim kreisverkehr', 'in die stern straße', 'ecke ahorn straße', 'links', 'rechts', 'gerade aus'],
      en: ['rudi', 'go the way the fish is looking', 'where the fish is looking', 'in the direction the fish is facing', 'the fish looks into town', 'follow the fish', 'take the second exit', 'take the exit', 'the first exit', 'the third exit', 'at the fish', 'at the roundabout', 'to stern strasse', 'corner of a horn strasse', 'left', 'right', 'straight on'],
    },
  },
  /** The underpass: right before it, along the brook. In English a bare "right" is no direction. */
  'd2m-bridge': {
    parts: { choice: {
      '?': { de: ['links ? gerade', 'rechts nicht links sondern', 'rechts und nicht links sondern', 'sondern gerade aus', 'sondern gerade', 'langsam ?'], en: ['left ? straight', 'right not left but', 'right and not left but', 'but straight', 'turn ?'] },
      'brook!': { de: ['rechts nicht links', 'rechts und nicht links', 'rechts aber nicht links', 'rechts bitte nicht links', 'nicht links sondern rechts'], en: ['turn right not left', 'go right not left', 'right and not left', "right don't turn left", "right don't go left"] },
      no: {
        de: [...NEVER.de, 'nicht vorher', 'nicht davor', 'durch und rechts', 'durch und dann', 'durch dann rechts', 'durch und bieg', 'durch die unterführung und', 'durch die unterführung dann', 'links', 'linke', 'linken', 'nicht rechts', 'rechts nicht', 'nicht am bach', 'danach rechts', 'dahinter', 'hinter der unterführung', 'hinter der brücke', 'nach der unterführung', 'nach der brücke', 'gerade aus'],
        en: [...NEVER.en, "can't turn right", "can't go right", 'under the bridge and', 'under the bridge then', 'under it and', 'under it then', 'through it and', 'through it then', 'through the underpass and', 'through the underpass then', 'left', 'not right', "don't turn right", "don't go right", "don't follow", 'through and then right', 'through then right', 'through and right', 'through and turn right', 'through and then turn right', 'after the underpass', 'after the bridge', 'after it', 'after that', 'behind the bridge', 'straight on', 'straight ahead', 'stop right before', 'right through'],
      },
      brook: {
        de: ['rechts', 'rechte straße', 'rechten straße', 'rechte seite', 'nicht durch rechts', 'nicht durchfahren rechts', 'nicht weiter rechts', 'nicht links rechts', 'nicht gerade aus rechts', 'bach entlang', 'am bach', 'beim bach', 'dem bach', 'zum bach', 'neben dem bach'],
        en: ['turn right', 'go right', 'drive right', 'take a right', 'bear right', 'keep right', 'right turn', 'not left turn right', 'not left go right', 'no turn right', 'no go right', 'right before', 'to the right', 'on the right', 'right along', 'right at the stream', 'right by the stream', 'right at the brook', 'along the stream', 'by the stream', 'beside the stream', 'follow the stream', 'along the brook', 'by the brook', 'follow the brook', 'along the river', 'by the river', 'follow the river', 'along the water'],
      },
      slow: { de: ['langsam', 'vorsichtig'], en: ['slowly', 'slow', 'careful', 'carefully'] },
      air: { de: ['luft aus', 'luft raus', 'luft auslassen', 'luft ablassen', 'luft + reifen', 'reifen flacher', 'weniger luft'], en: ['air out', 'let + air', 'less air', 'tyres flatter', 'tires flatter', 'air + tyres', 'air + tires'] },
    } },
    words: {
      de: ['rudi', 'halt', 'stopp', 'warte', 'halt vorher rechts', 'vorher rechts', 'davor rechts', 'vorher links', 'fahr rechts', 'bieg rechts ab', 'rechts abbiegen', 'den bach entlang', 'vor der unterführung', 'vor der brücke', 'da passt du nicht durch', 'nicht durchfahren', 'fahr durch', 'fahr langsam', 'fahr halt langsam', 'lass luft aus den reifen'],
      en: ['rudi', 'stop', 'wait', 'turn right before it', 'turn left before it', 'before the underpass', 'before the bridge', 'along the stream', "you won't fit", "don't go through", "you can't get through", 'go through', "that's right", 'just go slowly', 'very slowly', 'let some air out of the tyres'],
    },
  },
  /** The church tower: left, as the map says. Or the player asks what it looks like. */
  'd2m-tower': {
    parts: { choice: {
      '?': { de: ['rechts ? gerade', 'links nicht rechts sondern', 'links und nicht rechts sondern', 'sondern gerade aus', 'sondern gerade'], en: ['right ? straight', 'left or ?', 'left not right but', 'left and not right but', 'but straight'] },
      'left!': { de: ['links nicht rechts', 'links und nicht rechts', 'links aber nicht rechts', 'links bitte nicht rechts', 'nicht rechts sondern links'], en: ['left not right', 'left and not right', 'left there not right', "left don't turn right", "left don't go right"] },
      no: {
        de: [...NEVER.de, 'rechts', 'rechte', 'rechten', 'nicht links', 'links nicht', 'gerade aus', 'zurück', 'umdrehen', 'dreh um', 'kehr um', 'vorbei', 'leuchtturm ist links'],
        en: [...NEVER.en, "can't turn left", "can't go left", 'a right turn', 'turn right', 'go right', 'drive right', 'take a right', 'bear right', 'keep right', 'right at the', 'to the right', 'on the right', 'then right', 'right then', 'not left', "don't turn left", "don't go left", 'straight on', 'straight ahead', 'go back', 'turn around', 'turn round', 'past the tower', 'time is left', 'is left', 'left or right', 'right or left', 'leuchtturm is on the left'],
      },
      left: { de: ['links', 'linke', 'linken', 'nicht rechts links'], en: ['left', 'no left', 'no turn left', 'no go left', 'not right left'] },
      more: {
        de: ['siehst du noch', 'was siehst du', 'siehst denn', 'wie viele zwiebeln', 'wie viele', 'welche farbe', 'farbe', 'wie schaut', 'wie sieht', 'beschreib', 'beschreibe', 'erzähl', 'weiß oder gelb', 'gelb oder weiß', 'was noch'],
        en: ['can you see of', 'else can you see', 'else do you see', 'what do you see', 'what can you see', 'how many onions', 'how many', 'what colour', 'which colour', 'look like', 'describe', 'white or yellow', 'yellow or white', 'tell me more'],
      },
    } },
    words: {
      de: ['rudi', 'beim turm links', 'beim turm rechts', 'beim kirchturm', 'bei der kirche', 'dort links', 'nach links', 'nach rechts', 'links abbiegen', 'bieg links ab', 'was siehst du noch vom turm', 'wie schaut der turm aus', 'welche farbe hat der turm', 'ich seh den turm', 'zwiebeln'],
      en: ['rudi', 'left at the tower', 'right at the tower', 'at the church tower', 'at the church', 'turn left there', 'go left', 'take a left', 'to the left', 'what else can you see of the tower', 'what does the tower look like', 'what colour is the tower', 'i can see the tower', 'onions'],
    },
  },
  /** The minigolf course: he is driving away. "On" stands before "away", so that nobody who sends him on is taken for somebody who has noticed it. A bare no is too little. */
  'd2m-lost': {
    parts: { choice: {
      '?': { de: ['fahr weiter ?'], en: ['keep going ?'] },
      no: { de: ['fahr weiter weg', 'immer lauter', 'sei leiser', 'ruf + zurück', 'gleich zurück', 'keine ahnung'], en: ['keep going away', 'louder', 'be quiet', 'be quieter', 'call you back', 'no idea'] },
      on: {
        de: ['fahr weiter', 'fahr nur weiter', 'fahr ruhig weiter', 'fahr einfach weiter', 'weiter fahren', 'passt schon', 'passt eh', 'stimmt schon', 'ist richtig', 'bist richtig', 'gerade aus'],
        en: ['keep going', 'no problem', "that's fine", "that's right", 'drive on', 'carry on', 'go on', 'all good', "you're fine", 'you are right', "you're right", 'straight on', 'keep driving'],
      },
      golf: { de: ['eine runde', 'spiel halt', 'spiel + golf', 'spiel eine'], en: ['play a round', 'round of', 'have a game', 'have a go', 'play golf', 'play + golf'] },
      away: {
        de: ['leiser', 'schlechter', 'schwächer', 'kaum noch', 'ich hör dich kaum', 'falsch', 'falscher', 'falsche', 'von uns weg', 'weg von uns', 'zu weit weg', 'weit weg', 'fährst weg', 'entfernst dich', 'verfahren', 'dreh um', 'umdrehen', 'kehr um', 'umkehren', 'fahr zurück', 'zurück', 'nicht weiter', 'nicht richtig', 'stimmt nicht', 'das passt nicht'],
        en: ['fainter', 'faint', 'quieter', 'weaker', 'less and less', 'hardly hear', 'barely hear', "can't hear you", 'away from us', 'driving away', 'moving away', 'going away', 'too far', 'wrong', 'turn around', 'turn round', 'go back', 'come back', 'turn back', 'drive back', 'not right', "isn't right", "don't keep going", "don't go on", "don't carry on", "no that's wrong", 'no wrong', "no you're wrong", 'no turn around', 'no turn round', 'no turn back', 'no go back'],
      },
    } },
    words: {
      de: ['rudi', 'du wirst immer leiser', 'du fährst von uns weg', 'du fährst weg von uns', 'ich hör dich kaum noch', 'ich hör dich immer schlechter', 'das ist der falsche weg', 'das war der falsche turm', 'die falsche richtung', 'das ist nicht richtig', 'das ist richtig', 'das signal wird schwächer', 'du entfernst dich', 'passt schon fahr weiter', 'spiel halt eine runde', 'golf', 'warte kurz'],
      en: ['rudi', "you're getting fainter and fainter", "you're driving away from us", "you're getting quieter", 'i can hardly hear you', 'i can hear you less and less', 'the wrong way', 'that was the wrong tower', "that isn't right", "that's right", 'the signal is getting weaker', "that's fine keep going", 'play a round then', 'a round of mini golf', 'hold on'],
    },
  },
  /** Two towers: he stands at the white one, the yellow one is his. */
  'd2m-towers': {
    parts: { choice: {
      '?': { de: ['gelbe ist es ?', 'gelben ?', 'gelben turm ?', 'gelb oder ?', 'beim ?', 'sondern gerade aus', 'sondern gerade'], en: ['yellow one ?', 'yellow or ?', 'white or ?', 'at the ?', 'but straight'] },
      'yellow!': { de: ['weiße ist falsch + gelben', 'weiße ist falsch + gelbe', 'gelbe nicht der weiße', 'gelben nicht den weißen', 'gelben nicht beim weißen', 'nicht der weiße sondern der gelbe', 'nicht beim weißen sondern beim gelben'], en: ['white one is wrong + yellow', 'yellow one not the white one', 'not the white one but the yellow one', 'not the white one the yellow one'] },
      no: {
        de: [...NEVER.de, 'vorbei am gelben', 'nicht der mit', 'rechts', 'nicht links', 'gerade aus', 'zurück', 'gelbe mit zwei', 'gelben mit zwei', 'gelbe turm mit zwei', 'weiße mit drei', 'weißen mit drei', 'weiße turm mit drei', 'gelbe nicht', 'gelben nicht', 'gelbe ist es nicht', 'gelbe ist falsch', 'gelben vorbei', 'gelben turm vorbei', 'ich weiß', 'weiß nicht', 'weiß ich', 'weiß oder gelb', 'gelb oder weiß'],
        en: [...NEVER.en, "don't take", 'turn right', 'go right', 'take a right', 'to the right', 'on the right', 'right at the', 'then right', 'not left', 'straight on', 'go back', 'yellow one with two', 'yellow tower with two', 'yellow with two', 'white one with three', 'white tower with three', 'white with three', "yellow one isn't", 'yellow one is wrong', 'yellow is wrong', 'past the yellow', 'white or yellow', 'yellow or white'],
      },
      yellow: {
        de: ['gelbe', 'gelben', 'gelber', 'gelb', 'drei zwiebeln', 'mit drei', 'mit den drei', 'weiter vorn', 'weiter vorne', 'der nächste', 'zum nächsten', 'der hintere', 'der andere', 'nicht weiß gelb'],
        en: ['yellow', 'no yellow', 'no the yellow one', 'not white yellow', 'three + onions', 'further on', 'the next one', 'the next tower', 'the other one', 'the other tower'],
      },
      white: { de: ['weiße', 'weißen', 'weißer', 'zwei zwiebeln', 'mit zwei', 'mit den zwei'], en: ['white', 'no the white one', 'two onions', 'with two', 'with the two'] },
    } },
    words: {
      de: ['rudi', 'der gelbe', 'der gelbe mit drei zwiebeln', 'der gelbe turm', 'beim gelben turm links', 'der weiße', 'der weiße mit zwei zwiebeln', 'der weiße turm', 'nicht der weiße', 'nicht der gelbe', 'am weißen vorbei', 'fahr weiter', 'zwei türme', 'der große'],
      en: ['rudi', 'the yellow one', 'the yellow one with three onions', 'the yellow tower', 'left at the yellow one', 'the white one', 'the white one with two onions', 'the white tower', 'not the white one', 'not the yellow one', 'past the white one', 'go on to', 'two towers', 'the big one'],
    },
  },
  /** The gate. Both answers let him in, only the side has to be right. */
  'd2m-gate': {
    parts: { choice: {
      '?': { de: ['rechts ? gerade', 'links nicht rechts sondern', 'links und nicht rechts sondern', 'sondern gerade aus', 'sondern gerade'], en: ['right ? straight', 'left or ?', 'left not right but', 'left and not right but', 'but straight'] },
      'left!': { de: ['links nicht rechts', 'links und nicht rechts', 'nicht rechts sondern links'], en: ['left not right', 'left and not right'] },
      no: { de: [...NEVER.de, 'nicht frei', 'nicht herein', 'rechts', 'nicht links', 'links nicht', 'nicht landen', 'keine landung', 'nicht hupen', 'vorbei'], en: [...NEVER.en, "can't land", "can't come in", "don't come in", 'on the right', 'turn right', 'go right', 'to the right', 'take a right', 'then right', 'not left', "don't turn left", "don't go left", "don't land", 'not land', "don't sound", "don't honk", 'drive past', 'go past'] },
      left: { de: ['links', 'linke einfahrt', 'nicht rechts links'], en: ['left', 'not right left'] },
      land: { de: ['landung', 'landen', 'lande', 'landebahn', 'komm herein', 'komm rein', 'hup', 'hupen', 'hupe', 'ja'], en: ['land', 'landing', 'runway', 'come in', 'come on in', 'honk', 'horn', 'yes', 'permission'] },
    } },
    words: {
      de: ['rudi', 'landung frei', 'du darfst landen', 'du kannst landen', 'bitte landen', 'hup einmal', 'einmal hupen', 'und hup einmal', 'links hinein', 'fahr links rein', 'bieg links ab', 'in die einfahrt', 'dann wissen wir dass du es bist', 'rechts hinein', 'gleich bist du da', 'ich seh dich', 'ein flugzeug'],
      en: ['rudi', 'cleared to land', 'you may land', 'you can land', 'please land', 'sound your horn once', 'honk once', 'turn in on the left', 'turn left here', 'into the yard', 'into the drive', "then we'll know it's you", 'turn in on the right', "you're nearly there", 'i can see you', 'a plane'],
    },
  },
};
