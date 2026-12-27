import { LANG } from '../core/lang.ts';
// Every word on the receiver and on the screens of the radio desk, apart from the contacts themselves (station.ts). Pure data, one place for a translation.
const comma = (n: number, d: number) => n.toFixed(d).replace('.', LANG === 'de' ? ',' : '.');
export const DESK = {
  receiver: { shortwave: ['80 Meter', 'LSB'], satellite: ['QO-100', 'USB'] },
  knob: 'Frequenz einstellen',
  down: 'Tiefer', up: 'Höher',
  waterfall: 'Wasserfall: Jede Spur ist ein Sender. Ziehen verschiebt das Band, Antippen springt hin.',
  keys: 'Am Knopf drehen, Mausrad oder Pfeiltasten ← →. Klick in den Wasserfall springt hin.',
  touch: 'Am Knopf drehen. Antippen im Wasserfall springt hin.',
  assist: 'Hilf mir beim Einstellen',
  assisting: 'Die Funkerin neben dir dreht für dich weiter. Hör zu, wie die Stimme klar wird.',
  onAir: 'Auf Sendung',
  target: { wien: 'Wien', hamburg: 'Hamburg' },
  /** What lies at a frequency, for the voice of a screen reader. */
  value: (hz: number, heard: string) => `${comma(hz / 1e6, 4)} Megahertz. ${heard}`,
  // What is heard at the moment. Also for those who play without sound.
  heard: {
    none: 'Nur Rauschen.',
    cw: 'Morsezeichen.',
    digital: 'Trillern: Hier schicken Computer einander Text.',
    carrier: 'Ein Dauerton: Da stimmt wer sein Gerät ab.',
    beacon: 'Ein tiefes Schnarren: die Bake vom Satelliten.',
    foreign: 'Leise Stimmen in einer fremden Sprache.',
    gap: 'Gerade spricht niemand. Gleich geht es weiter.',
    high: 'Eine Stimme, viel zu hoch.', low: 'Eine Stimme, viel zu tief.',
    bitHigh: 'Fast! Noch etwas zu hoch.', bitLow: 'Fast! Noch etwas zu tief.',
    clear: 'Klar!',
  },
  // Hints while searching, by what is missing
  hints: {
    shortwave: {
      begin: 'Hier unten wird gemorst. Gesprochen wird ab 3,6 MHz, also dreh nach rechts.',
      far: { right: 'Weiter nach rechts, bis etwa 3,64 MHz. Schneller drehen springt weiter.', left: 'Du bist schon vorbei. Zurück nach links, bis etwa 3,64 MHz.' },
      look: 'Stimmen sind breite, zittrige Spuren. Morsezeichen und Dauertöne sind dünne Striche.',
      mark: 'Der Pfeil im Wasserfall zeigt auf Wien. Schieb die Spur genau in die Klammer.',
    },
    satellite: {
      begin: 'Die gleichmäßige Spur ist die Bake. Links und rechts davon wird gesprochen. Dreh nach rechts.',
      far: { right: 'Weiter nach rechts. Schneller drehen springt weiter.', left: 'Du bist schon vorbei. Zurück nach links.' },
      look: 'Stimmen sind breite, zittrige Spuren. Such eine und dreh langsam.',
      mark: 'Der Pfeil im Wasserfall zeigt auf Hamburg. Schieb die Spur genau in die Klammer.',
    },
    high: { [-1]: 'Zu hoch: ganz langsam nach links drehen.', 1: 'Zu hoch: ganz langsam nach rechts drehen.' }, // -1: lower sideband
    low: { [-1]: 'Zu tief: ganz langsam nach rechts drehen.', 1: 'Zu tief: ganz langsam nach links drehen.' },
  },
  screens: { cw: 'Morsezeichen', js8: 'JS8 am Laptop', rtty: 'Fernschreiber', sstv: 'Bild über Funk', aprs: 'APRS-Karte' },
  sent: 'Du',
  pictures: {
    hello: { title: 'CQ SSTV', words: ['Leuchtturm', 'Seewalden'] },
    out: { title: 'Es geht uns gut', names: ['REITER', 'STEINER', 'PICHLER'] },
    back: { title: 'Wissen Bescheid', names: ['REITER', 'STEINER', 'PICHLER'], note: 'RSV 595 · 73' },
  },
};
