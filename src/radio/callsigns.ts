// Every callsign of the game, in one place. All of them are invented: OE0 and three letters is given to no ordinary station in Austria,
// where the figure stands for the state (1 to 9). As in reality an X after the figure marks relays, clubs and other shared stations, a single person has none.
// Amateur radio only: on PMR, CB and mesh there are no callsigns, only names like "Funkbrücke 7".
/** The ids of the stations; the player has one as well. */
export const CALLS = {
  player: 'OE0KTF',
  leitstelle: 'OE0XLS',
  mitte: 'OE0XLM', // Leuchtturm Mitte
  relais: 'OE0XBR',
  seewalden: 'OE0XSW',
  hochau: 'OE0XHA',
  wien: 'OE0WMK',
  hamburg: 'DL/OE0HBK', // an Austrian visiting Germany
  lienz: 'OE0TLR',
  graz: 'OE0GZN',
  winlink: 'OE0XWG',
  wetter: 'OE0XWB',
  wagen: 'OE0LVW-9', // 9: a set in a vehicle
};
const REPORTS = ['Sie kommen mit fünf neun.', 'Sie kommen mit fünf sieben.', 'Sie kommen nur mit vier drei.']; // readability 1 to 5, strength 1 to 9
/** How the dispatch centre answers on an amateur band. Spoken in one piece each, see voice-lines.js. */
export const ANSWER = { call: `${CALLS.player} von ${CALLS.leitstelle}.`, reports: REPORTS, bye: `73, ${CALLS.leitstelle}, Ende.`, report: (quality: number) => REPORTS[quality >= 0.7 ? 0 : quality >= 0.45 ? 1 : 2] };

const WORDS = 'Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-Ray Yankee Zulu'.split(' ');
/** Writes the callsigns in a text the way they are said: OE0KTF -> Oscar Echo Null, Kilo, Tango, Foxtrot. The commas keep the words apart in the recordings. */
export const phonetic = (text: string) => text.replace(/(DL\/)?OE0([A-Z]{3})/g, (_, abroad: string | undefined, own: string) => `${abroad ? 'Delta Lima, Schrägstrich, ' : ''}Oscar Echo Null, ${[...own].map((c) => WORDS[c.charCodeAt(0) - 65]).join(', ')}`);
