// Speaking oneself at midday of day two: what counts at each moment, above all that a wrong side is never taken for the right one, and the radio panel with the calls to Niko and to the driver and the question on 2 m.
import assert from 'node:assert/strict';
import test from 'node:test';
import '../lang/node.ts';
import type { SayWindow } from '../src/core/events.ts';
import { HANDHELD } from '../src/radio/operators.ts';
import { SAYINGS } from '../src/speech/sayings/day2-midday.ts';
import { understanding } from '../src/speech/understand.ts';
import * as EN from '../src/speech/words-en.ts';
import * as DE from '../src/speech/words.ts';
import { ASKING, ASKS, DIALOGS, RADIO } from '../src/story/day2-midday-content.ts';
import type { SavedMidday } from '../src/story/day2-midday.ts';
import type { Step } from '../src/story/guide.ts';
import { createSayWindow } from '../src/story/say-window.ts';
import { createMiddayGame, playMidday, type MiddayGame, type Noon } from './play-midday.ts';

const U = { de: understanding(DE), en: understanding(EN) }, LANGS = ['de', 'en'] as const;
/** The choice of a window, 'all' when the question on 2 m is complete, and 'no' when he is asked again. */
function heard(id: string, lang: 'de' | 'en', text: string) { const r = U[lang].hearParts(text, SAYINGS[id], lang); return id === 'd2m-question' ? (r.shop && r.free === 'free' ? 'all' : 'no') : r.choice ?? 'no'; }

/** What people say, by what it has to count as. no: too little, or wrong. */
const SAID: Record<string, Record<'de' | 'en', Record<string, string[]>>> = {
  'd2m-question': {
    de: {
      all: ['stimmt das mit dem supermarkt ist da alles gratis', 'beim supermarkt soll alles gratis sein stimmt das', 'ist beim supermarkt wirklich alles gratis', 'leitstelle hier funk brücke sieben am funk heißt es beim supermarkt ist alles gratis stimmt das kommen', 'gibts beim supermarkt alles umsonst', 'die leute sagen der supermarkt verschenkt alles', 'gratis im supermarkt ist da was dran', 'ähm eine frage ist das wahr dass der supermarkt alles gratis hergibt', 'was ist dran an dem gerücht dass es im supermarkt alles gratis gibt', 'stimmt des mitn supermarkt dass alles gratis is'],
      no: ['stimmt das', 'stimmt das mit dem supermarkt', 'ist wirklich alles gratis', 'was ist mit dem gerücht', 'beim supermarkt ist nichts gratis', 'ist der supermarkt offen', 'wann kommt der diesel zum supermarkt'],
    },
    en: {
      all: ['is it true about the supermarket is everything free', 'they say everything is free at the supermarket is that true', 'is everything really free at the supermarket', 'dispatch this is radio bridge seven people say everything at the supermarket is free is that true over', 'is the supermarket giving everything away', 'people say the supermarket gives everything away for free', 'free stuff at the supermarket is there any truth in it', 'um a question is it true that the supermarket is handing out everything for free', 'what about the rumour that everything is free at the supermarket', 'can you confirm that the supermarket is free'],
      no: ['is that true', 'is it true about the supermarket', 'is everything really free', 'what about the rumour', 'nothing is free at the supermarket', 'is the supermarket open', 'when does the diesel get to the supermarket'],
    },
  },
  'd2m-tell': {
    de: {
      a: ['ab zehn gibt es vor dem supermarkt ein sackerl pro haushalt hinein darf keiner und früher kommen muss auch keiner', 'ab zehn uhr ein sackerl pro haushalt vor der tür', 'an alle von funk brücke sieben beim supermarkt gibt es ab zehn ein sackerl für jeden haushalt ende', 'es ist nicht alles gratis aber jeder haushalt kriegt ab zehn ein sackerl', 'ein sackerl pro haushalt beim supermarkt um zehn', 'also leute äh der supermarkt teilt um zehn sackerl aus eins pro haushalt', 'jeder kriegt ein sackerl ab zehn uhr vor dem supermarkt niemand darf hinein', 'pro familie eine tasche ab zehn beim supermarkt', 'um zehn gibts a sackerl für jeden haushalt vorm supermarkt', 'nicht rennen es gibt ab zehn für alle ein sackerl vor der tür', 'der supermarkt gibt ab zehn uhr vor der tür essen aus ein sackerl für jede familie', 'bitte nicht in den supermarkt hineingehen ab zehn bekommt jeder haushalt draußen ein sackerl', 'zehn uhr supermarkt ein sackerl pro haushalt'],
      b: ['ab zehn gibt es vor dem supermarkt ein sackerl pro haushalt in die lindenstraße braucht ihr nicht gehen der laden ist zu da ist niemand', 'ein sackerl pro haushalt beim supermarkt und der kleine laden in der lindenstraße bleibt zu', 'ab zehn beim supermarkt und in der lindenstraße ist keiner', 'geht nicht in die lindenstraße dort ist niemand sackerl gibts um zehn beim supermarkt', 'supermarkt ab zehn ein sackerl der andere laden ist leer', 'der kleine laden ist zu und dort ist niemand'],
      c: ['alles erfunden es gibt gar nichts bleibt daheim', 'das stimmt nicht es gibt nichts', 'leute das ist nur ein gerücht bleibt zu hause', 'es gibt überhaupt nichts gratis', 'des is alles a blödsinn bleibts daheim', 'es gibt kein sackerl'],
      no: ['an alle von funk brücke sieben', 'ab zehn uhr', 'beim supermarkt', 'hinein darf keiner', 'es ist nicht alles gratis', 'ruhig bleiben leute', 'beim supermarkt ist alles gratis', 'um zehn ist beim supermarkt alles gratis', 'ab zehn dürfen alle in den supermarkt hinein', 'ab acht gibt es ein sackerl pro haushalt'],
    },
    en: {
      a: ["from ten o'clock there's one bag per household in front of the supermarket nobody can go inside and nobody needs to come early", 'from ten one bag per household outside the door', 'to everyone from radio bridge seven the supermarket has one bag for each household from ten out', 'not everything is free but every household gets one bag from ten', 'one bag per household at the supermarket at ten', 'so um everybody the supermarket is handing out bags at ten one per household', 'everyone gets a bag from ten in front of the supermarket nobody is allowed in', 'one bag per family from ten at the supermarket', "there's a bag for every household at ten outside the supermarket", "don't run there will be a bag for everyone at the door from ten", "the supermarket gives out food at the door from ten o'clock one bag per family", "please don't go into the supermarket every household gets a bag outside from ten", "ten o'clock supermarket one bag per household"],
      b: ["from ten o'clock there's one bag per household in front of the supermarket no need to go to linden street the shop is closed there's nobody there", 'one bag per household at the supermarket and the little shop in linden street stays closed', 'from ten at the supermarket and there is no one in linden street', "don't go to linden street there's nobody there bags are at the supermarket at ten", 'supermarket from ten one bag the other shop is empty', "the little shop is closed and there's nobody there"],
      c: ["it's all made up there's nothing at all stay at home", "that's not true there is nothing", "it's only a rumour stay home", 'nothing is free at all', 'that is all nonsense everybody stay at home', 'there are no bags'],
      no: ['to everyone from radio bridge seven', "from ten o'clock", 'at the supermarket', 'nobody can go inside', 'not everything is free', 'stay calm everyone', 'everything is free at the supermarket', 'at ten everything is free at the supermarket', 'from ten everybody can go into the supermarket', 'from eight there is one bag per household'],
    },
  },
  'd2m-crowd': {
    de: {
      ask: ['ist wem was passiert', 'ist jemand verletzt', 'hat sich wer weh getan', 'gibt es verletzte', 'sind alle in ordnung', 'niko ist wer verletzt kommen', 'braucht jemand hilfe', 'äh ist da was passiert', 'is wem wos passiert', 'brauchen wir die rettung'],
      back: ['geh da nicht hinein bleib am rand', 'bleib am rand', 'geh nicht hinein', 'bleib draußen niko', 'halt dich fern', 'misch dich nicht ein', 'pass auf dich auf und bleib weg', 'niko bleib da weg', 'geh ned eini', 'komm nicht zu nahe hin', 'bleib heraußen und schau nur zu'],
      no: ['niko', 'pass auf', 'was', 'oje', 'geh hinein und hilf ihnen', 'geh hinein', 'ist wer drinnen', 'ist die scheibe kaputt', 'niemand ist verletzt'],
    },
    en: {
      ask: ['is anybody hurt', 'is anyone injured', 'did somebody get hurt', 'are there any injuries', 'is everyone okay', 'niko is anybody hurt over', 'does anyone need help', 'um has anything happened to anyone', 'is everybody all right', 'do we need an ambulance'],
      back: ["don't go in there stay at the edge", 'stay at the edge', "don't go in", 'stay outside niko', 'keep your distance', "don't get involved", 'be careful and stay away', 'niko keep away from there', "don't go near them", 'stay back', 'stay out of it and just watch'],
      no: ['niko', 'careful', 'what', 'oh dear', 'go in and help them', 'go in there', 'is anyone inside', 'is the window broken', 'nobody is hurt'],
    },
  },
  'd2m-fish': {
    de: {
      look: ['fahr dorthin wo der fisch hinschaut', 'wo der fisch hinschaut', 'dem fisch nach', 'fahr in die richtung in die der fisch schaut', 'der fisch schaut in die stadt dort fährst du hin', 'rudi von leuchtturm mitte fahr dem blick vom fisch nach kommen', 'immer der nase vom fisch nach', 'äh also schau wo der fisch hinschaut und da fahrst raus', 'nimm die ausfahrt wo der fisch hinzeigt', 'fohr do hin wo da fisch hischaut', 'richtung fischkopf', 'in die stadt hinein dorthin schaut der fisch'],
      second: ['nimm die zweite ausfahrt', 'die zweite ausfahrt', 'zweite raus', 'fahr bei der zweiten ausfahrt hinaus', 'die zweite rechts raus', 'beim fisch die zweite ausfahrt'],
      street: ['in die sternstraße ecke ahornstraße', 'fahr in die sternstraße', 'zur ahornstraße', 'sternstraße ecke ahornstraße bitte'],
      no: ['der fisch', 'fahr weiter', 'ich seh den fisch auf der karte', 'nimm die ausfahrt', 'beim kreisverkehr', 'fahr dorthin wo der fisch nicht hinschaut', 'fahr zurück beim fisch', 'schau dir den fisch an', 'beim fisch links', 'die erste ausfahrt'],
    },
    en: {
      look: ['go the way the fish is looking', 'where the fish is looking', 'follow the fish', 'drive in the direction the fish is facing', 'the fish looks into town go that way', 'rudi this is leuchtturm mitte go where the fish is looking over', "follow the fish's nose", 'um look where the fish is looking and go out there', 'take the exit the fish is pointing at', 'the way the fish faces', "towards the fish's head", 'into town the way the fish looks'],
      second: ['take the second exit', 'the second exit', 'second one out', 'leave at the second exit', 'second turning', 'second exit at the fish'],
      street: ['to sternstraße corner of ahornstraße', 'go to sternstraße', 'to ahornstraße', 'sternstraße at the corner of ahornstraße please'],
      no: ['the fish', 'keep going', 'i can see the fish on the map', 'take the exit', 'at the roundabout', "go where the fish isn't looking", 'go back at the fish', 'look at the fish', 'left at the fish', 'the first exit'],
    },
  },
  'd2m-bridge': {
    de: {
      brook: ['halt vorher rechts den bach entlang', 'vorher rechts', 'fahr rechts den bach entlang', 'rechts am bach entlang', 'nicht durchfahren bieg vorher rechts ab', 'stopp rudi rechts abbiegen und dem bach nach', 'rudi von leuchtturm mitte vor der unterführung rechts kommen', 'äh nein warte da passt du nicht durch fahr rechts beim bach', 'vor der brücke rechts', 'immer den bach entlang', 'foahr davor rechts obi zum bach', 'da kommst du nicht durch nimm die straße am bach', 'rechts', 'fahr langsam rechts'],
      slow: ['fahr halt langsam', 'langsam fahren', 'fahr ganz langsam durch', 'schön langsam', 'langsam dann geht das schon'],
      air: ['lass luft aus den reifen', 'luft auslassen', 'lass ein bisschen luft raus', 'mach die reifen flacher', 'luft aus die reifen lossn'],
      no: ['halt', 'nicht durchfahren', 'da passt du nicht durch', 'bieg vorher ab', 'bei der unterführung', 'links den bach entlang', 'vorher links', 'fahr durch und dann rechts', 'nicht rechts', 'du hast recht'],
    },
    en: {
      brook: ['stop turn right before it along the stream', 'turn right before it', 'go right along the stream', 'right by the stream', "don't go through turn right before that", 'stop rudi turn right and follow the stream', 'rudi this is leuchtturm mitte right before the underpass over', "um no wait you won't fit go right at the stream", 'right before the bridge', 'just follow the stream', 'take a right at the brook', "you can't get through take the road by the stream", 'turn right', 'go slowly and turn right'],
      slow: ['just go slowly', 'drive slowly', 'go through very slowly', 'nice and slow', "slowly then it'll be fine"],
      air: ['let some air out of the tyres', 'let the air out', 'let a bit of air out', 'make the tyres flatter', 'take some air out of your tires'],
      no: ['stop', "don't go through", "you won't fit", 'turn off before it', 'at the underpass', 'left along the stream', 'turn left before it', 'go through and then right', "don't turn right", "that's right go through"],
    },
  },
  'd2m-tower': {
    de: {
      left: ['beim turm links', 'links', 'dort links', 'beim kirchturm links abbiegen', 'jetzt links', 'rudi von leuchtturm mitte beim turm links kommen', 'fahr beim turm nach links', 'äh ja genau da musst du links', 'links beim zwiebelturm', 'do links eini', 'nach links bitte', 'bieg bei der kirche links ab'],
      more: ['was siehst du noch vom turm', 'wie viele zwiebeln hat der turm', 'welche farbe hat der turm', 'wie schaut der turm aus', 'beschreib mir den turm', 'ist der turm weiß oder gelb', 'wos siehst denn no'],
      no: ['beim turm', 'der kirchturm', 'ja genau', 'abbiegen', 'fahr weiter', 'beim turm rechts', 'nicht links', 'beim turm geradeaus', 'ich seh den turm', 'der leuchtturm ist links'],
    },
    en: {
      left: ['left at the tower', 'left', 'turn left there', 'turn left at the church tower', 'left now', 'rudi this is leuchtturm mitte left at the tower over', 'go left at the tower', 'um yes that is where you go left', 'left at the onion tower', 'to the left please', 'take a left at the church', 'hang a left there'],
      more: ['what else can you see of the tower', 'how many onions has the tower got', 'what colour is the tower', 'what does the tower look like', 'describe the tower to me', 'is the tower white or yellow', 'what else do you see'],
      no: ['at the tower', 'the church tower', 'yes exactly', 'turn there', 'keep going', 'right at the tower', "don't turn left", 'straight on at the tower', 'i can see the tower', 'how much time is left'],
    },
  },
  'd2m-lost': {
    de: {
      away: ['rudi du wirst immer leiser du fährst von uns weg', 'du fährst weg von uns', 'du wirst leiser', 'ich hör dich immer schlechter', 'nein das ist falsch dreh um', 'falscher weg rudi', 'rudi von leuchtturm mitte du entfernst dich kommen', 'äh nein rudi ich hör dich kaum noch du bist falsch', 'du bist zu weit weg', 'kehr um das war der falsche turm', 'na foisch rudi du wirst immer leiser', 'das ist nicht richtig fahr zurück', 'das signal wird schwächer du fährst in die falsche richtung', 'fahr nicht weiter'],
      golf: ['spiel halt eine runde', 'spiel eine runde minigolf', 'dann spiel halt', 'eine runde minigolf geht sich aus'],
      on: ['passt schon fahr weiter', 'fahr weiter', 'ja das ist richtig', 'einfach weiterfahren', 'passt eh fahr nur weiter'],
      no: ['rudi', 'minigolf', 'warte kurz', 'noch einmal bitte', 'leise', 'du wirst immer lauter', 'du bist nicht falsch', 'fahr weiter weg', 'sei leiser'],
    },
    en: {
      away: ["rudi you're getting fainter and fainter you're driving away from us", "you're driving away from us", "you're getting fainter", 'i can hear you less and less', "no that's wrong turn round", 'wrong way rudi', "rudi this is leuchtturm mitte you're moving away over", "um no rudi i can hardly hear you you've gone wrong", "you're too far away", 'turn around that was the wrong tower', "no rudi you're getting quieter", "that isn't right go back", "the signal is getting weaker you're going the wrong way", "don't keep going"],
      golf: ['play a round then', 'play a round of minigolf', 'well have a game', 'time for a round of minigolf', 'have a go at the golf'],
      on: ["that's fine keep going", 'keep going', "yes that's right", 'just drive on', 'all good carry on'],
      no: ['rudi', 'minigolf', 'hold on', 'say again please', 'quiet', "you're getting louder and louder", "you're not wrong", 'keep going away', 'go around the windmill'],
    },
  },
  'd2m-towers': {
    de: {
      yellow: ['der gelbe mit drei zwiebeln', 'der gelbe', 'drei zwiebeln', 'der mit den drei zwiebeln', 'beim gelben turm links', 'rudi von leuchtturm mitte der gelbe turm mit drei zwiebeln kommen', 'nicht der weiße der gelbe', 'äh der gelbe dort hat er drei zwiebeln drauf', 'fahr weiter zum gelben turm', 'der andere der gelbe', 'da göbe mit drei zwiebeln', 'der weiter vorn der gelbe', 'am weißen vorbei beim gelben links'],
      white: ['der weiße mit zwei zwiebeln', 'der weiße', 'zwei zwiebeln', 'der mit den zwei zwiebeln', 'da weiße turm', 'nicht der gelbe der weiße'],
      no: ['der turm', 'der mit den zwiebeln', 'beim turm links', 'der richtige', 'der große', 'nicht der gelbe', 'der gelbe mit zwei zwiebeln', 'zwei türme', 'drei türme'],
    },
    en: {
      yellow: ['the yellow one with three onions', 'the yellow one', 'three onions', 'the one with the three onions', 'left at the yellow tower', 'rudi this is leuchtturm mitte the yellow tower with three onions over', 'not the white one the yellow one', "um the yellow one it's got three onions on top", 'go on to the yellow tower', 'the other one the yellow one', 'yours is the yellow one', 'the one further on the yellow one', 'past the white one and left at the yellow one'],
      white: ['the white one with two onions', 'the white one', 'two onions', 'the one with the two onions', 'the white tower', 'not the yellow one the white one'],
      no: ['the tower', 'the one with the onions', 'left at the tower', 'the right one', 'the big one', 'not the yellow one', 'the yellow one with two onions', 'two towers', 'three towers'],
    },
  },
  'd2m-gate': {
    de: {
      land: ['landung frei und hup einmal', 'landung frei', 'ja du darfst landen', 'landen sie bitte', 'rudi von leuchtturm mitte landung ist frei bitte einmal hupen kommen', 'ja komm herein und hup einmal', 'äh ja landung frei und hup bitte', 'bitte landen', 'hup einmal', 'einmal hupen bitte', 'jo kannst landen', 'freie landebahn rudi'],
      left: ['links hinein und hup einmal dann wissen wir dass du es bist', 'links hinein', 'fahr links rein', 'da musst du links hinein und bitte einmal hupen', 'links eini und hup amoi', 'bieg links ab in die einfahrt'],
      no: ['rudi', 'ich seh dich', 'ein flugzeug', 'gleich bist du da', 'nein nicht landen', 'nicht hupen', 'rechts hinein', 'fahr vorbei', 'bring den diesel herein'],
    },
    en: {
      land: ['cleared to land and sound your horn once', 'cleared to land', 'yes you may land', 'please land', 'rudi this is leuchtturm mitte you are cleared to land sound your horn once over', 'yes come in and honk once', 'um yes cleared to land and honk please', 'permission to land granted', 'sound your horn once', 'honk once please', 'go ahead and land', 'the runway is clear rudi'],
      left: ["turn in on the left and sound your horn once then we'll know it's you", 'turn in on the left', 'go in on the left', 'you have to turn left here and honk once please', 'left into the yard and give us a honk', 'turn left into the drive'],
      no: ['rudi', 'i can see you', 'a plane', "you're nearly there", "no don't land", "don't sound your horn", 'turn in on the right', 'drive past', 'bring the diesel in'],
    },
  },
};
const CAREFUL: ['de' | 'en', string, string, string[]][] = [
  ['de', 'd2m-tower', 'no', ['rechts', 'beim turm nach rechts', 'bieg rechts ab beim turm', 'beim turm rechts dann links', 'links dann rechts', 'links nicht', 'nicht nach links', 'nicht beim turm links', 'fahr da nicht links', 'beim turm bitte nicht nach links abbiegen', 'auf keinen fall links', 'niemals links', 'bloß nicht links', 'links ist falsch', 'geradeaus', 'gerade aus beim turm', 'die rechte straße', 'nimm die rechte', 'am turm vorbei und dann links', 'links vorbei', 'mir ist es recht']],
  ['de', 'd2m-tower', 'left', ['nicht rechts links', 'nicht rechts sondern links', 'nicht geradeaus sondern links', 'die linke straße', 'nimm die linke', 'nach links beim weißen turm']],
  ['en', 'd2m-tower', 'no', ['turn right', 'turn right at the tower', 'right', 'at the tower right', 'right at the church', 'turn right there', 'at the tower turn right then left', 'turn left then right', "don't go left", 'never left', 'not left', 'go straight on', 'straight', 'right not left', "left isn't right", 'left is wrong', "no don't turn left", "you mustn't turn left", "don't you turn left at the tower"]],
  ['en', 'd2m-tower', 'left', ['left not right', "don't turn right turn left", 'no turn left', 'not right left', 'no left at the tower', 'all right left at the tower']],
  ['de', 'd2m-bridge', 'no', ['links', 'vorher links', 'links am bach', 'nicht rechts', 'nicht vorher rechts', 'rechts nicht', 'fahr nicht den bach entlang', 'nicht zum bach', 'fahr durch und dann rechts', 'nach der unterführung rechts', 'unter der brücke durch und rechts', 'rechts ist falsch', 'fahr geradeaus', 'nach der brücke am bach entlang', 'recht', 'auf keinen fall rechts', 'rechts oder links', 'erst links dann rechts']],
  ['de', 'd2m-bridge', 'brook', ['nicht links rechts', 'nicht links sondern rechts', 'nicht geradeaus rechts', 'fahr nicht durch fahr rechts', 'du kommst nicht unten durch bieg rechts ab', 'da kommst du nicht durch bieg vorher rechts ab', 'die straße rechts', 'nicht unter der brücke durch sondern rechts']],
  ['en', 'd2m-bridge', 'no', ['left', 'turn left', 'right', 'all right', "that's right", 'right through', 'go right through', "don't go right", 'not right', 'turn right after the bridge', 'go under the bridge then turn right', 'go through and turn right', 'drive through then go right', 'right then left', 'turn right is wrong', 'straight on', 'not along the stream', "don't go along the stream", 'never turn right', 'keep left at the stream']],
  ['en', 'd2m-bridge', 'brook', ["you can't go through turn right", 'not left turn right', "don't turn left turn right", 'turn right not left', 'no turn right', "don't go under it go right", 'follow the stream', 'stop turn right before the bridge']],
  ['de', 'd2m-fish', 'no', ['fahr nicht dorthin wo der fisch hinschaut', 'wo der fisch nicht hinschaut', 'der fisch schaut in die falsche richtung', 'gegenüber vom fisch', 'links beim fisch', 'beim fisch rechts', 'dorthin wo der fisch hinschaut nicht', 'nicht in die stadt', 'aus der stadt hinaus', 'die erste ausfahrt', 'die dritte ausfahrt', 'dem fisch nicht nach', 'nicht die zweite ausfahrt']],
  ['de', 'd2m-fish', 'look', ['nicht die zweite ausfahrt sondern wo der fisch hinschaut', 'fahr in die stadt', 'in richtung stadt', 'da wo der fisch hin schaut']],
  ['en', 'd2m-fish', 'no', ["don't go where the fish is looking", "where the fish isn't looking", 'where the fish is not looking', 'the first exit', 'the third exit', 'out of town', 'not the second exit', "don't follow the fish", 'left at the fish', 'not where the fish is looking']],
  ['en', 'd2m-fish', 'look', ['not the second exit go where the fish is looking', 'drive into town', 'where the fish looks']],
  ['de', 'd2m-lost', 'no', ['nein', 'du bist nicht falsch', 'leise', 'links', 'rechts', 'du bist nicht leiser', 'jetzt bist du lauter', 'kanal neun', 'fahr nicht zurück', 'dreh nicht um', 'ich bin gleich zurück']],
  ['de', 'd2m-lost', 'on', ['nein nein passt schon', 'du bist richtig', 'das ist richtig fahr weiter']],
  ['de', 'd2m-lost', 'away', ['nein falsch', 'fahr nicht weiter', 'du bist falsch', 'stopp nicht weiter fahren', 'das ist nicht richtig', 'wenn du weiter fährst wirst du noch leiser']],
  ['en', 'd2m-lost', 'no', ['no', 'quiet', 'no idea', "you're not wrong", 'left', "you're louder now", "don't turn around", "don't go back", 'channel nine', "you're not getting fainter"]],
  ['en', 'd2m-lost', 'on', ['no problem keep going', "you're right", 'yes go on']],
  ['en', 'd2m-lost', 'away', ["no that's wrong", "don't go on", "that's not right", "that isn't right", 'stop turn round', "you're not right"]],
  ['de', 'd2m-towers', 'no', ['nicht der gelbe', 'der gelbe nicht', 'der gelbe ist es nicht', 'am gelben vorbei', 'vorbei am gelben', 'der gelbe mit zwei zwiebeln', 'der weiße mit drei zwiebeln', 'ich weiß es nicht', 'beim gelben rechts', 'nicht der mit den drei zwiebeln', 'nicht drei zwiebeln', 'der mit einer zwiebel', 'links', 'kanal drei', 'weder der gelbe noch der weiße', 'nicht zum gelben']],
  ['de', 'd2m-towers', 'yellow', ['nicht der weiße der gelbe', 'nicht der weiße sondern der gelbe', 'der gelbe', 'der hat drei zwiebeln']],
  ['de', 'd2m-towers', 'white', ['nicht der gelbe der weiße', 'nicht der gelbe sondern der weiße']],
  ['en', 'd2m-towers', 'no', ['not the yellow one', "it isn't the yellow one", 'past the yellow one', 'the yellow one with two onions', 'the white one with three onions', 'right at the yellow one', 'turn right at the yellow one', "the yellow one is wrong", "don't take the yellow one", 'not three onions', 'the right one', 'two towers', 'neither']],
  ['en', 'd2m-towers', 'yellow', ['not the white one the yellow one', 'no the yellow one', 'not white yellow', 'the yellow one not the white one']],
  ['en', 'd2m-towers', 'white', ['not the yellow one the white one', 'no the white one', 'the white one not the yellow one']],
  ['de', 'd2m-gate', 'no', ['rechts hinein', 'rechts rein und hup einmal', 'nicht links', 'links nicht', 'landung nicht frei', 'du darfst nicht landen', 'fahr nicht links hinein', 'vorbei', 'kanal neun']],
  ['en', 'd2m-gate', 'no', ['turn in on the right and honk', 'right into the yard', 'not left', "don't come in", "you can't land"]],
  ['de', 'd2m-crowd', 'no', ['geh da hinein', 'geh jetzt hinein', 'geh hinein und trenn sie', 'niemand ist verletzt']],
  ['de', 'd2m-crowd', 'back', ['geh nicht hinein', 'geh da nicht hinein', 'geh ja nicht hinein', 'bleib am rand ist wem was passiert', 'ist wer verletzt bleib am rand']],
  ['en', 'd2m-crowd', 'no', ['go in there', 'go in there and help', 'nobody is hurt', 'go inside']],
  ['en', 'd2m-crowd', 'back', ["don't go in there", "don't you go in there", 'is anybody hurt stay at the edge']],
  ['de', 'd2m-tell', 'no', ['ab neun ein sackerl pro haushalt', 'um zehn ist alles gratis', 'kommt schon um acht ein sackerl pro haushalt', 'ab zehn dürft ihr hinein in den supermarkt', 'um halb zehn alles gratis']],
  ['de', 'd2m-tell', 'a', ['funk brücke sieben ab zehn ein sackerl pro haushalt', 'nicht um acht sondern ab zehn ein sackerl pro haushalt', 'es stimmt nicht dass alles gratis ist ab zehn gibt es ein sackerl pro haushalt', 'niemand darf hinein ab zehn ein sackerl vor der tür']],
  ['en', 'd2m-tell', 'no', ['from nine there is a bag for each household', 'at ten everything is free', 'at ten you can go inside the supermarket']],
  ['en', 'd2m-tell', 'a', ['radio bridge seven from ten one bag per household', 'not from eight but from ten one bag per household']],
  // the right side, and the wrong one ruled out in the same breath; the other way round, or neither, it is asked again
  ['de', 'd2m-tower', 'left', ['links nicht rechts', 'beim turm links und nicht rechts']], ['de', 'd2m-tower', 'no', ['rechts nicht links', 'nicht links nicht rechts', 'links rechts', 'links oder rechts', 'links nicht']], ['de', 'd2m-bridge', 'brook', ['rechts nicht links', 'halt vorher rechts nicht links']], ['de', 'd2m-bridge', 'no', ['links nicht rechts', 'nicht rechts nicht links']],
  ['de', 'd2m-towers', 'yellow', ['der weiße ist falsch nimm den gelben', 'der gelbe nicht der weiße']], ['de', 'd2m-towers', 'no', ['der gelbe ist falsch nimm den weißen']], ['de', 'd2m-gate', 'left', ['links nicht rechts']], ['de', 'd2m-gate', 'no', ['rechts nicht links']],
  ['en', 'd2m-tower', 'left', ['turn left not right']], ['en', 'd2m-tower', 'no', ['turn right not left', 'not left not right', 'neither left nor right', 'left or right']], ['en', 'd2m-bridge', 'no', ['turn left not right']], ['en', 'd2m-towers', 'yellow', ['the white one is wrong take the yellow one']], ['en', 'd2m-towers', 'no', ['the yellow one is wrong take the white one']],
];

// ---- the words ----
for (const [id, by] of Object.entries(SAID)) test(`${id}: what people say counts as what they mean`, () => { for (const lang of LANGS) for (const [want, list] of Object.entries(by[lang])) for (const text of list) assert.equal(heard(id, lang, text), want, `${lang}: ${text}`); });
test('denials, the wrong side, and both sides at once: rather asked again than sent the wrong way', () => { for (const [lang, id, want, list] of CAREFUL) for (const text of list) assert.equal(heard(id, lang, text), want, `${id} ${lang}: ${text}`); });
test('names, "Funkbrücke sieben" and "Kanal neun" around it change nothing', () => {
  for (const [id, by] of Object.entries(SAID)) for (const lang of LANGS) for (const [want, list] of Object.entries(by[lang])) if (want !== 'no') for (const text of list) {
    const all = lang === 'de' ? `rudi von funk brücke sieben auf kanal neun ${text} kommen` : `rudi this is radio bridge seven on channel nine ${text} over`; assert.equal(heard(id, lang, all), want, all);
  }
});
test('the label of every choice counts as this choice, in both languages', async () => {
  const en = await import(`../src/story/day2-midday-content.ts${'?lang=en'}`) as typeof import('../src/story/day2-midday-content.ts');
  for (const [lang, c] of [['de', { ASKS, DIALOGS }], ['en', en]] as const) {
    for (const id of ['fish', 'bridge', 'tower', 'lost', 'towers'] as Step[]) { assert.equal(c.DIALOGS[id].say, `d2m-${id}`); for (const a of c.ASKS[id]!.answers) assert.equal(heard(`d2m-${id}`, lang, a.label), a.id, a.label); }
    for (const [id, say] of [['shopSlow', 'd2m-crowd'], ['gate', 'd2m-gate']]) { assert.equal(c.DIALOGS[id].say, say); for (const a of c.DIALOGS[id].choices!) assert.equal(heard(say, lang, a.label), a.id, a.label); }
  }
  assert.equal(heard('d2m-question', 'de', `${ASKING.shop.text} ${ASKING.free.text}`), 'all'); assert.equal(heard('d2m-question', 'en', `${en.ASKING.shop.text} ${en.ASKING.free.text}`), 'all');
});

// ---- the game ----
const knows = (id: string | null) => id === 'gerti' || Object.hasOwn(SAYINGS, id!);
/** The game at the first moment that fits. */
function at(way: Noon, fits: (s: SavedMidday) => boolean): MiddayGame {
  const g = createMiddayGame(way), stop = new Error('here'); try { playMidday(g, { ...way, each: (h) => { if (fits(h.story.snapshot())) throw stop; } }); } catch (e) { if (e === stop) return g; throw e; } throw new Error('this moment never comes');
}
const key = (state: string) => (s: SavedMidday) => s.state === state && !!s.key && !s.modal;
/** Holds the key and speaks. parts: what is understood, null: nothing. */
function speak(g: MiddayGame, id: string, parts: Record<string, string | null> | null) { g.bus.emit('speech:on', { on: true }); assert.equal(g.radio.speaking, true); assert.equal(g.radio.busy, true); g.bus.emit('speech:on', { on: false }); assert.equal(g.radio.text, RADIO.listens); g.bus.emit('speech:heard', { heard: null, ...(parts ? { said: { id, parts } } : {}) }); }
const mode = (g: MiddayGame, m: 'pmr' | 'cb' | 'mesh' | 'vhf') => { g.bus.emit('radio:mode', { mode: m }); };

test('Niko and the driver are called in any words, and the panel says beforehand what to say', () => {
  let g = at({ niko: 'stern', speaks: knows }, key('eyes')); assert.equal(g.radio.text, RADIO.sayNiko); assert.equal(g.radio.speak, true); assert.equal(g.radio.free, true); assert.ok(!g.radio.crib, 'no empty table');
  mode(g, 'cb'); assert.ok(!g.radio.speak, 'he does not hear on CB'); mode(g, 'pmr'); assert.equal(g.radio.text, RADIO.sayNiko); speak(g, 'gerti', null); g.tick(1); assert.equal(g.story.snapshot().modal!.id, 'nikoShy');
  g = at({ speaks: knows }, key('cb')); assert.equal(g.radio.text, RADIO.sayDriver); assert.doesNotMatch(RADIO.sayDriver, /Rudi/, 'nobody has told his name yet'); speak(g, 'gerti', null); g.tick(2); assert.equal(g.story.snapshot().modal!.id, 'fish');
});
test('the key does the same: beside the voice, without a microphone, and when it fails in the middle', () => {
  for (const [state, way] of [['eyes', { niko: 'stern' }], ['cb', {}]] as [string, Noon][]) {
    const off = at(way, key(state)); assert.ok(!off.radio.speak && !off.radio.crib && !off.radio.say); assert.equal(off.radio.text, HANDHELD[off.radio.mode].about, 'as it was'); assert.equal(off.talk(), true); off.tick(3); assert.ok(off.dialog);
    const on = at({ ...way, speaks: knows }, key(state)); on.bus.emit('radio:call', {}); on.tick(3); assert.ok(on.dialog, 'the button beside it');
    let able = true; const g = at({ ...way, speaks: (id) => able && knows(id) }, key(state)); g.bus.emit('speech:on', { on: true }); able = false; g.bus.emit('speech:state', { state: 'failed', text: '' }); g.bus.emit('speech:heard', { heard: null, short: true });
    assert.equal(g.radio.busy, false); assert.ok(!g.radio.speak); assert.equal(g.story.snapshot().key, true); assert.equal(g.talk(), true); g.tick(3); assert.ok(g.dialog);
    const h = at({ ...way, speaks: knows }, key(state)); h.bus.emit('speech:on', { on: true }); h.bus.emit('speech:on', { on: false }); h.tick(29); assert.ok(h.dialog, 'the recogniser is silent, any words were enough');
  }
});
test('a short press is no call, and the switch may be turned on in the middle of it', () => {
  let able = false; const g = at({ niko: 'stern', speaks: (id) => able && knows(id) }, key('eyes')); assert.ok(!g.radio.speak); able = true; g.bus.emit('speech:state', { state: 'ready', text: '' }); assert.equal(g.radio.speak, true); assert.equal(g.radio.text, RADIO.sayNiko);
  g.bus.emit('speech:on', { on: true }); g.bus.emit('speech:on', { on: false }); g.bus.emit('speech:heard', { heard: null, short: true }); assert.match(g.radio.text, /gedrückt/); g.tick(2); assert.equal(g.dialog, null); assert.equal(g.radio.speak, true);
});
test('a save in the middle of a call goes on', () => {
  const g = at({ niko: 'stern', speaks: knows }, key('eyes')); g.bus.emit('speech:on', { on: true }); const h = createMiddayGame({ speaks: knows }); assert.ok(h.story.restore(JSON.parse(JSON.stringify(g.story.snapshot())))); h.tick(48); assert.equal(h.story.snapshot().modal!.id, 'nikoShy');
});
test('the call to everybody stays on the key, what he tells is said in the window', () => { const g = at({ speaks: knows }, key('air')); assert.ok(!g.radio.speak); assert.equal(g.talk(), true); g.tick(3); assert.equal(g.dialog!.say, 'd2m-tell'); });

const HAM: Noon = { operator: 'ham', vhf: true, speaks: knows };
test('the question: typed on mesh, spoken on 2 m, with one question for what is missing', () => {
  let g = at(HAM, key('question')); assert.equal(g.radio.mode, 'mesh'); assert.ok(!g.radio.speak && !g.radio.crib); mode(g, 'vhf'); assert.equal(g.radio.text, RADIO.sayQuestion); assert.equal(g.radio.say, 'd2m-question'); assert.deepEqual(g.radio.crib!.map((c) => c.text), [ASKING.shop.text, ASKING.free.text]);
  speak(g, 'd2m-question', { shop: 'shop', free: 'free' }); g.tick(2); assert.equal(g.story.snapshot().modal!.id, 'askHam');
  g = at(HAM, key('question')); mode(g, 'vhf'); speak(g, 'd2m-question', { shop: 'shop', free: null }); assert.equal(g.radio.text, ASKING.free.ask); assert.deepEqual(g.radio.crib!.map((c) => c.got), [true, false]); assert.equal(g.radio.speak, true); speak(g, 'd2m-question', null); g.tick(2); assert.equal(g.story.snapshot().modal!.id, 'askHam', 'after one question it goes on');
  g = at(HAM, key('question')); mode(g, 'vhf'); speak(g, 'd2m-question', { shop: 'shop', free: 'no' }); assert.equal(g.radio.text, ASKING.free.ask, 'a claim is no question'); g.bus.emit('radio:call', {}); g.tick(3); assert.equal(g.story.snapshot().modal!.id, 'askHam', 'the key also after the question');
  g = at(HAM, key('question')); mode(g, 'vhf'); speak(g, 'd2m-question', null); assert.equal(g.radio.text, ASKING.lost); mode(g, 'mesh'); assert.ok(!g.radio.speak); assert.equal(g.talk(), true); g.tick(5); assert.equal(g.story.snapshot().modal!.id, 'answer', 'typed instead');
});
test('the question is only offered where the dispatch centre hears it; elsewhere the key says so', () => {
  const g = at({ operator: 'ham', speaks: knows }, key('question')); for (const m of ['vhf', 'pmr', 'cb'] as const) { mode(g, m); assert.ok(!g.radio.speak, m); g.talk(); g.tick(3); assert.equal(g.story.snapshot().key, true); assert.match(g.radio.text, /Mesh/); }
});
test('Rudi is led by voice: a wrong side is asked again, a wrong answer goes, and the choices stay', async () => {
  const g = createMiddayGame(), wait = (ms: number) => new Promise((go) => setTimeout(go, ms)); let w: SayWindow | null = null; g.bus.on('say:state', (x) => { w = x; }); createSayWindow(g.bus, knows, { shown: 2 }); const stop = new Error('here');
  try { playMidday(g, { each: (h) => { if (h.story.snapshot().modal?.id === 'bridge') throw stop; } }); } catch (e) { if (e !== stop) throw e; }
  const says = async (id: string, text: string) => { g.bus.emit('speech:on', { on: true }); g.bus.emit('speech:on', { on: false }); g.bus.emit('speech:heard', { heard: null, said: { id, parts: U.de.hearParts(text, SAYINGS[id], 'de') } }); await wait(10); };
  await says('d2m-bridge', 'vorher links den bach entlang'); assert.equal(w!.picked, null); assert.match(w!.text, /noch einmal/); assert.equal(g.dialog!.choices.length, 3, 'nothing was taken');
  await says('d2m-bridge', 'fahr langsam'); assert.deepEqual(g.dialog!.choices.map((c) => c.id), ['brook', 'air']); assert.equal(w!.ready, true, 'he can say the next one too');
  await says('d2m-bridge', 'halt vorher rechts'); assert.equal(g.story.snapshot().modal!.id, 'bridgeOk');
});
test('all of midday with the switch on: the voice and the key reach the same end', () => {
  for (const season of ['winter', 'summer'] as const) for (const niko of ['kind', 'stern'] as const) for (const operator of ['free', 'ham'] as const) {
    const way: Noon = { season, niko, operator, vhf: operator === 'ham', begin: 'rumour' }, ends = [false, true].map((voice) => {
      const g = createMiddayGame({ ...way, speaks: voice ? knows : () => false }); let spoken = 0;
      playMidday(g, { ...way, each: (h) => { if (voice && h.radio?.speak && !h.radio.busy && !h.dialog) { spoken++; h.bus.emit('speech:on', { on: true }); h.bus.emit('speech:on', { on: false }); h.bus.emit('speech:heard', { heard: null }); } } });
      assert.equal(spoken, voice ? 1 + +(niko === 'stern') + +(operator === 'ham') : 0, 'the question of the dispatch centre is answered with the key'); return g.story.result.memory;
    }); assert.deepEqual(ends[0], ends[1]);
  }
});
