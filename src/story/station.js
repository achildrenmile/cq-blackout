import { CALLS as C } from '../radio/callsigns.js';
// The amateur radio station on the radio desk in the Leuchtturm, for players with a licence. Pure data.
// Every contact shows one way to get a message through without mobile network and internet. Places are real, people and callsigns are not.
// A contact is a short exchange as it is usual for its mode: turns with lines from the air (voice: who speaks, without: only read; signal: what the receiver
// plays; morse: exactly what is keyed) and with what the player may answer. An option with `wrong` gets this friendly correction, the other one goes on. quiet: nobody has answered yet.
// The desk belongs to the Leuchtturm, so here the callsign of the Leuchtturm is used, on the handheld the player's own.
const yes = (label) => ({ id: 'yes', label }), no = (label, wrong) => ({ id: 'no', label, wrong });
export const GROUPS = [
  { id: 'voice', label: 'Sprechen', contacts: ['relais', 'dmr', 'ssb', 'qo100'] },
  { id: 'morse', label: 'Morsen', contacts: ['cw'] },
  { id: 'data', label: 'Daten und Text', contacts: ['js8', 'winlink', 'aprs', 'rtty'] },
  { id: 'image', label: 'Bilder', contacts: ['sstv'] },
];
export const CONTACTS = {
  relais: {
    label: 'Relais am Berg (FM)', speaker: `Leuchtturm Seewalden, ${C.seewalden}`,
    turns: [
      { lines: [{ signal: 'voice', text: 'Das Relais am Berg empfängt dich und sendet dich stärker weiter. Es läuft auf Batterie, also fass dich kurz. Gerade ist es still.' }],
        options: [no('„Hallo, hört mich wer?“', 'So weiß keiner, wer da ruft. Zuerst das andere Rufzeichen, dann deines.'), yes(`„${C.seewalden} von ${C.mitte} über das Relais, kommen.“`)] },
      { lines: [{ voice: 'seewalden', signal: 'voice', text: `${C.mitte} von ${C.seewalden}. Servus, du kommst mit fünf neun.` }, { voice: 'seewalden', text: 'Bei uns ist alles ruhig, und das Wasser läuft. Wie geht es euch? Kommen.' }],
        options: [yes(`Kurz warten, dann: „Verstanden, Wasser läuft. Bei uns ist es auch ruhig. 73, ${C.mitte}.“`), no('Gleich antworten, ohne Pause', 'Lass zwischen den Durchgängen eine kleine Pause. Dann kommt auch ein Notruf dazwischen.')] },
      { lines: [{ voice: 'seewalden', signal: 'voice', text: `Wenn ihr was braucht, ruft uns. 73, ${C.seewalden}, Ende.` }, { signal: 'cw', morse: C.relais, text: `Dann morst das Relais noch sein eigenes Rufzeichen: ${C.relais}.` }] },
    ],
    note: 'Seewalden ist ruhig, das Wasser läuft',
  },
  dmr: {
    label: 'Digitaler Sprechfunk (DMR)', speaker: `Leuchtturm Hochau, ${C.hochau}, digital`,
    turns: [
      { lines: [{ signal: 'data', text: 'Die Sprache reist als Daten: klar bis zum Schluss, und dann ist sie auf einmal ganz weg.' }, { text: 'Auf einer Frequenz haben zwei Gespräche Platz, jedes in seinem Zeitschlitz. Ihr habt den zweiten ausgemacht.' }],
        options: [yes(`Zeitschlitz 2: „${C.hochau} von ${C.mitte}, kommen.“`), no('Einfach reden, das Gerät sendet eine Nummer mit', 'Die Nummer sieht man nur am Display. Dein Rufzeichen sagst du trotzdem.')] },
      { lines: [{ voice: 'hochau', signal: 'data', text: `${C.mitte} von ${C.hochau}. Ich höre dich klar.` }, { voice: 'hochau', text: 'Wir haben noch zehn Feldbetten frei. Sagt es der Leitstelle. Kommen.' }],
        options: [no('„Roger, danke.“', 'Zahlen sagt man noch einmal. Dann stimmen sie sicher.'), yes(`„Zehn Feldbetten frei, das geb ich weiter. 73, ${C.mitte}.“`)] },
      { lines: [{ voice: 'hochau', signal: 'data', text: `Richtig, zehn. 73, ${C.hochau}, Ende.` }] },
    ],
    note: 'Hochau hat zehn Feldbetten frei',
  },
  ssb: {
    label: 'Kurzwelle, 80 Meter (SSB)', speaker: `Station in Wien, ${C.wien}`,
    turns: [
      { lines: [{ signal: 'hf', text: 'Auf 80 Metern geht die Welle steil zum Himmel und kommt weit hinter den Bergen wieder herunter. Das klappt nicht jeden Abend, im Winter reißt es oft ab.' }, { signal: 'hf', text: 'Auf 3,643 MHz rauscht es nur. Was sagst du?' }],
        options: [no('„CQ CQ CQ“', 'Erst fragen. Vielleicht hörst du nur eine Seite von einem Gespräch.'), yes(`„Ist die Frequenz frei? Hier ist ${C.mitte}.“`)] },
      { quiet: true, lines: [{ signal: 'hf', text: 'Niemand meldet sich, auch nicht beim zweiten Mal. Die Frequenz ist frei.' }],
        options: [yes(`„CQ 80 Meter, hier ist ${C.mitte} aus Auenbruck, bitte kommen.“`), no('„Leitstelle, bitte kommen.“', 'Hier rufst du nicht eine Station, sondern alle. Das heißt am Funk CQ.')] },
      { lines: [{ voice: 'wien', signal: 'hf', text: `${C.mitte} von ${C.wien} in Wien. Du kommst mit fünf sieben, aber es schwankt.` }, { voice: 'wien', text: 'Bei uns ist es auch finster. Das Netz wird erst wieder aufgebaut, Stück für Stück, und das dauert. Kommen.' }],
        options: [no('„Und wann ist es bei uns so weit?“', 'Das weiß in Wien auch keiner. Bleib bei dem, was sicher ist.'), yes(`„Verstanden. Du kommst mit fünf fünf und QRM, also Störungen. Danke, 73, ${C.mitte}.“`)] },
      { lines: [{ voice: 'wien', signal: 'hf', text: `73 aus Wien, und haltet durch. ${C.wien}, Ende.` }] },
    ],
    note: 'Auch Wien ist ohne Strom, das Netz wird aufgebaut',
  },
  qo100: {
    label: 'Satellit QO-100', speaker: `Station in Hamburg, ${C.hamburg}`,
    turns: [
      { lines: [{ signal: 'voice', text: 'Der Satellit steht immer am selben Platz über Afrika. Die Schüssel am Dach braucht nur freie Sicht nach Süden.' }, { text: 'Deine eigene Stimme kommt eine Viertelsekunde später zurück. So hörst du, wie laut du bist.' }],
        options: [no('Volle Leistung, sicher ist sicher', 'Nie lauter als die Bake vom Satelliten. Sonst werden alle anderen leiser.'), yes(`Mit wenig Leistung: „CQ, hier ist ${C.mitte} über QO-100, bitte kommen.“`)] },
      { lines: [{ voice: 'hamburg', signal: 'voice', text: `${C.mitte} von ${C.hamburg}. Ich bin auf Besuch in Hamburg, und hier brennt Licht.` }, { voice: 'hamburg', text: 'Du kommst mit fünf neun. Soll ich wem was ausrichten? Kommen.' }],
        options: [yes(`„Ja, bitte: Im Leuchtturm Auenbruck geht es allen gut. 73, ${C.mitte}.“`), no('Alle Namen von der Liste vorlesen', 'Hier hört halb Europa mit. Namen nur, wenn die Leute das wollen.')] },
      { lines: [{ voice: 'hamburg', signal: 'voice', text: `Das richte ich gern aus. 73, ${C.hamburg}, Ende.` }, { text: 'DL vor dem Rufzeichen heißt: eine Station aus Österreich, die gerade in Deutschland funkt.' }] },
    ],
    note: 'Hamburg hat Strom und gibt Nachrichten weiter',
  },
  cw: {
    label: 'Kurzwelle, 80 Meter (CW)', speaker: `Morsezeichen, ${C.lienz}`,
    turns: [
      { lines: [{ signal: 'cw', morse: `CQ CQ DE ${C.lienz} ${C.lienz} K`, text: 'Eine einzelne Station, ganz leise. Lang kurz lang kurz, lang lang kurz lang. Und noch einmal. Was heißt das?' }],
        options: [no('SOS, ein Notruf', 'Noch einmal hinhören: — · — ·   — — · —. SOS wäre dreimal kurz, dreimal lang, dreimal kurz.'), yes('CQ, ein Ruf an alle')] },
      { lines: [{ text: `Genau. Du schreibst mit: „CQ CQ DE ${C.lienz} ${C.lienz} K“. DE heißt „von“, K heißt „kommen“. Was morst du zurück?` }],
        options: [yes(`„${C.lienz} DE ${C.mitte} ${C.mitte} K“`), no(`„${C.mitte} DE ${C.lienz} K“`, 'Umgekehrt: zuerst, wen du rufst, dann DE, dann dein Rufzeichen.')] },
      { lines: [{ signal: 'cw', morse: `${C.mitte} DE ${C.lienz} = UR RST 579 = QTH LIENZ = ALLES OK K`, text: `„${C.mitte} DE ${C.lienz} = UR RST 579 = QTH LIENZ = ALLES OK K“` }, { text: '579 heißt: gut lesbar, mittelstark, sauberer Ton. QTH ist der Ort. In Lienz ist also alles in Ordnung.' }],
        options: [no('Noch einmal „CQ CQ“', 'Ihr habt euch ja schon. Jetzt sagst du, wie du Lienz hörst, und verabschiedest dich.'), yes(`„R = UR RST 559 = 73 = ${C.lienz} DE ${C.mitte} SK“`)] },
      { lines: [{ signal: 'cw', morse: `73 DE ${C.lienz} SK`, text: `„73 DE ${C.lienz} SK“: liebe Grüße, Ende. Morsen kommt oft noch durch, wenn man eine Stimme nicht mehr versteht.` }] },
    ],
    note: 'Lienz meldet: alles in Ordnung',
  },
  js8: {
    label: 'Text am Laptop (JS8)', speaker: `JS8, Graz, ${C.graz}`,
    turns: [
      { lines: [{ signal: 'js8', text: 'Der Text kommt langsam, Wort für Wort. Der Laptop liest ihn noch, wenn dein Ohr nur Rauschen hört.' }, { signal: 'js8', text: `„${C.graz}: HEARTBEAT JN77“ steht am Schirm: Graz ist da. Was tust du?` }],
        options: [no('Ins Mikrofon sprechen', 'JS8 kennt nur Text. Du tippst, und der Laptop macht Töne daraus.'), yes(`Tippen: „${C.mitte}: ${C.graz} WIE GEHT ES EUCH?“`)] },
      { lines: [{ signal: 'js8', text: `„${C.graz}: ${C.mitte} SNR -14 KRANKENHAUS HAT NOTSTROM. ALLES LÄUFT.“` }, { text: 'Minus 14 heißt: Du bist viel leiser als das Rauschen. Und trotzdem ist alles angekommen.' }],
        options: [yes(`„${C.mitte}: ${C.graz} RR SNR -11 DANKE 73“`), no('Gleich noch einmal fragen', 'Es ist ja alles da. Bestätigen, bedanken, Frequenz freimachen.')] },
      { lines: [{ signal: 'js8', text: `„${C.graz}: ${C.mitte} 73“` }] },
    ],
    note: 'Graz: Das Krankenhaus hat Notstrom',
  },
  winlink: {
    label: 'E-Mail über Funk (Winlink)', speaker: `Winlink, ${C.winlink}`,
    turns: [
      { lines: [{ signal: 'data', text: 'Eine E-Mail ohne Internet: Über Kurzwelle geht sie zu einer Station weit im Westen, die noch Netz hat. Die gibt sie ins Internet weiter.' }, { text: 'Herr Reiter schreibt seiner Schwester in Kiel: „Uns geht es gut. Wir sind im Leuchtturm.“' }],
        options: [yes(`Als ${C.mitte} mit ${C.winlink} verbinden und senden`), no('Noch schnell ein großes Foto anhängen', 'Das dauert auf Kurzwelle ewig. Zwei Sätze sind gleich drüben.')] },
      { lines: [{ signal: 'data', text: `„${C.mitte} DE ${C.winlink}: 1 NACHRICHT ERHALTEN. 73“` }, { text: 'Die Verbindung ist wieder frei, und die Nachricht ist unterwegs.' }] },
    ],
    note: 'Nachricht der Familie Reiter ist unterwegs',
  },
  aprs: {
    label: 'Standorte auf der Karte (APRS)', speaker: `APRS, ${C.wagen}`,
    turns: [
      { lines: [{ signal: 'aprs', text: `Kleine Sender melden, wo sie gerade sind. Auf der Karte wandert ein Punkt über die Uferstraße: ${C.wagen}. Die 9 steht für ein Auto.` }, { text: 'Das ist der Versorgungswagen. Am Steuer sitzt ein Funkamateur.' }],
        options: [no('Jede Minute fragen, wo er ist', 'Das zeigt dir ja schon die Karte. Und jede Frage belegt die Frequenz für alle.'), yes(`Kurzer Text an ${C.wagen}: „${C.mitte} WARTET. WAS HABT IHR DABEI?“`)] },
      { lines: [{ signal: 'aprs', text: `„${C.wagen} AN ${C.mitte}: WASSER UND FELDBETTEN. 73“` }, { text: 'Dass der Text angekommen ist, bestätigen die Geräte von selber.' }] },
    ],
    note: 'Versorgungswagen ist auf der Karte',
  },
  rtty: {
    label: 'Fernschreiber (RTTY)', speaker: `RTTY, Wetterbericht, ${C.wetter}`,
    turns: [
      { lines: [{ signal: 'rtty', text: 'Zwei Töne, hin und her, so schrieben schon die alten Fernschreiber. Umlaute kennen sie nicht.' }, { signal: 'rtty', text: `„CQ CQ DE ${C.wetter} ${C.wetter} = WETTERBERICHT“` }], forecast: true,
        options: [no('„DANKE“', 'Da fehlt, wer dankt. Zuerst das andere Rufzeichen, dann DE, dann deines.'), yes(`„${C.wetter} DE ${C.mitte} = UR RST 599 = TNX 73 SK“`)] },
      { lines: [{ signal: 'rtty', text: `„${C.mitte} DE ${C.wetter} = 73 SK“` }] },
    ],
    note: 'Wetterbericht empfangen',
  },
  sstv: {
    label: 'Ein Bild senden (SSTV)', speaker: `SSTV, Seewalden, ${C.seewalden}`,
    turns: [
      { lines: [{ signal: 'sstv', text: 'Das Bild wird zu Ton, Zeile für Zeile, und kommt in Seewalden wieder als Bild heraus.' }, { text: 'Drei Familien wollen, dass ihre Leute dort Bescheid wissen. Du schreibst die Namen groß auf ein Blatt und fotografierst es.' }],
        options: [no('Gleich senden', 'Es fehlt noch, wer da sendet. Ins Bild gehören beide Rufzeichen.'), yes(`„${C.seewalden} DE ${C.mitte}“ ins Bild schreiben und senden`)] },
      { lines: [{ signal: 'sstv', text: `Nach einer Minute kommt ein Bild zurück. Darauf steht: „${C.mitte} DE ${C.seewalden}, RSV 595, 73“.` }, { text: 'Daneben drei Namen, drei Häkchen.' }] },
    ],
    note: 'Drei Familiennamen sind in Seewalden, ihre Leute wissen Bescheid',
  },
};
const UMLAUT = { Ä: 'AE', Ö: 'OE', Ü: 'UE', ß: 'SS' };
/** Capitals as a teleprinter writes them: its five-bit code has no umlauts. (JS8 does have them.) */
export const teleprint = (text) => text.toUpperCase().replace(/[ÄÖÜß]/g, (c) => UMLAUT[c]);
/** Weather report in the style of a teleprinter. next: what may follow, as in climate.js. */
export function forecast({ label, temperature, next }) {
  const soon = next.length ? ` Später ${next.join(' oder ')} möglich.` : '';
  return `„${teleprint(`Auenbruck: ${label}, ${temperature} Grad.${soon}`)}“`;
}
