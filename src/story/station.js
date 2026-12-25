// The amateur radio station on the radio desk in the Leuchtturm, for players with a licence. Pure data.
// Every contact shows one way to get a message through without mobile network and internet. Places are real, people are not.
// signal: what the receiver plays. voice: who speaks the line. Lines without a voice are only read.
export const GROUPS = [
  { id: 'voice', label: 'Sprechen', contacts: ['relais', 'dmr', 'ssb', 'qo100'] },
  { id: 'morse', label: 'Morsen', contacts: ['cw'] },
  { id: 'data', label: 'Daten und Text', contacts: ['js8', 'winlink', 'aprs', 'rtty'] },
  { id: 'image', label: 'Bilder', contacts: ['sstv'] },
];
export const CONTACTS = {
  relais: {
    label: 'Relais auf der Gerlitzen (FM)', speaker: 'Leuchtturm Villach, über Relais', signal: 'voice',
    lines: [{ text: 'Das Relais am Berg empfängt dich und sendet dich stärker weiter. Es läuft auf Batterie, also fass dich kurz.' }, { voice: 'villach', text: 'Hier Leuchtturm Villach. Bei uns ist alles ruhig, und das Wasser läuft. Wenn ihr was braucht, ruft uns.' }],
    note: 'Villach ist ruhig, das Wasser läuft',
  },
  dmr: {
    label: 'Digitaler Sprechfunk (DMR)', speaker: 'Leuchtturm St. Veit, digital', signal: 'data',
    lines: [{ text: 'Die Sprache reist als Daten. Sie klingt klar bis zum Schluss, und dann ist sie auf einmal ganz weg.' }, { voice: 'stveit', text: 'Hier Leuchtturm Sankt Veit. Wir haben noch zehn Feldbetten frei. Sagt es der Leitstelle.' }],
    note: 'St. Veit hat zehn Feldbetten frei',
  },
  ssb: {
    label: 'Kurzwelle, 80 Meter (SSB)', speaker: 'Station in Wien, 80 Meter', signal: 'hf',
    lines: [{ text: 'Auf 80 Metern geht die Welle steil hinauf und kommt in ganz Österreich wieder herunter. Kein Berg steht ihr im Weg.' }, { voice: 'wien', text: 'Hier ist Wien. Bei uns ist es auch finster. Die Kraftwerke fahren Stück für Stück wieder hoch, aber das dauert.' }],
    note: 'Auch Wien ist ohne Strom, das Netz wird aufgebaut',
  },
  qo100: {
    label: 'Satellit QO-100', speaker: 'Station in Hamburg, über Satellit', signal: 'voice',
    lines: [{ text: 'Der Satellit steht immer am selben Platz über Afrika. Die Schüssel am Dach braucht nur freie Sicht nach Süden.' }, { voice: 'hamburg', text: 'Hier ist Hamburg. Bei uns brennt Licht. Wir hören euch und geben eure Nachrichten weiter.' }],
    note: 'Hamburg hat Strom und gibt Nachrichten weiter',
  },
  cw: {
    label: 'Kurzwelle, 80 Meter (CW)', speaker: 'Morsezeichen', signal: 'cw', morse: 'CQ CQ',
    lines: [{ text: 'Eine einzelne Station, ganz leise. Lang kurz lang kurz, lang lang kurz lang. Und noch einmal.' }],
    quiz: { ask: 'Was heißt das?', options: [{ id: 'sos', label: 'SOS, ein Notruf' }, { id: 'cq', label: 'CQ, ein Ruf an alle' }, { id: 'ok', label: 'OK, alles gut' }], right: 'cq',
      wrong: 'Noch einmal hinhören: — · — ·   — — · —. SOS wäre dreimal kurz, dreimal lang, dreimal kurz.',
      done: 'Genau, CQ: ein Ruf an alle. Du antwortest, und Lienz meldet: „Alles in Ordnung.“ Morsen kommt durch, wenn sonst nichts mehr geht.' },
    note: 'Lienz meldet: alles in Ordnung',
  },
  js8: {
    label: 'Tastfunk am Laptop (JS8)', speaker: 'JS8, Graz', signal: 'js8',
    lines: [{ text: 'Der Text kommt langsam, Wort für Wort. Der Laptop hört ihn noch, wenn dein Ohr nur Rauschen hört.' }, { text: '„GRAZ: KRANKENHAUS HAT NOTSTROM. ALLES LÄUFT.“' }],
    note: 'Graz: Das Krankenhaus hat Notstrom',
  },
  winlink: {
    label: 'E-Mail über Funk (Winlink)', speaker: 'Winlink', signal: 'data',
    lines: [{ text: 'Eine E-Mail ohne Internet: Eine Station im Ausland nimmt sie über Kurzwelle an und stellt sie zu.' }, { text: 'Herr Reiter schreibt seiner Mutter in Linz: „Uns geht es gut. Wir sind im Leuchtturm.“ Zugestellt.' }],
    note: 'Nachricht der Familie Reiter ist zugestellt',
  },
  aprs: {
    label: 'Standorte auf der Karte (APRS)', speaker: 'APRS', signal: 'aprs',
    lines: [{ text: 'Kleine Sender melden, wo sie gerade sind. Auf der Karte wandert ein Punkt über die Völkermarkter Straße.' }, { text: 'Das ist der Versorgungswagen. Jetzt weißt du, dass er kommt, ohne zu fragen.' }],
    note: 'Versorgungswagen ist auf der Karte',
  },
  rtty: { label: 'Fernschreiber (RTTY)', speaker: 'RTTY, Wetterbericht', signal: 'rtty', lines: [{ text: 'Zwei Töne, hin und her, seit hundert Jahren. Es kommt der Wetterbericht für den Funkdienst.' }], forecast: true, note: 'Wetterbericht empfangen' },
  sstv: {
    label: 'Ein Bild senden (SSTV)', speaker: 'SSTV', signal: 'sstv',
    lines: [{ text: 'Das Bild wird zu Ton, Zeile für Zeile. Du schickst ein Foto von der Anschlagtafel nach Villach.' }, { text: 'Dort schreibt jemand die Namen ab. Drei Familien wissen jetzt, wo ihre Leute sind.' }],
    note: 'Anschlagtafel ist in Villach, drei Familien wissen Bescheid',
  },
};
/** Weather report in the style of a teleprinter. next: what may follow, as in climate.js. */
export function forecast({ label, temperature, next }) {
  const soon = next.length ? ` SPAETER ${next.join(' ODER ')} MOEGLICH.` : '';
  return `„KLAGENFURT: ${label}, ${temperature} GRAD.${soon}“`.toUpperCase();
}
