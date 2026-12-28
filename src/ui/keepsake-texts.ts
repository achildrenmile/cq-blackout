import { LANG } from '../core/lang.ts';
// Every word of the radio log, the card and the collection. The rest of them is data. Names of stations, messages and seasons come from the story.
export const WAYS: Record<string, string> = { pmr: 'PMR', mesh: 'Mesh', cb: 'CB', vhf: '2 Meter', uhf: '70 Zentimeter', relay: 'Relais', dmr: 'DMR', hf: 'Kurzwelle', sat: 'Satellit', cw: 'Morsen', js8: 'JS8', winlink: 'Winlink', aprs: 'APRS', rtty: 'RTTY', sstv: 'SSTV' };
export const BANDS: Record<string, string> = { pmr: '446 MHz', mesh: '868 MHz', cb: '27 MHz, 11 Meter', vhf: '145 MHz', uhf: '433 MHz', vhfuhf: 'UKW', m80: '80-Meter-Band', hf: 'Kurzwelle', sat: 'QO-100, 2,4 und 10 GHz' };
const number = (n: string) => String(n).replace('.', LANG === 'de' ? ',' : '.');
/** 340 m, 3,4 km, rund 230 km */
export const far = (m: number) => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : m < 20000 ? `${number((m / 1000).toFixed(1))} km` : `rund ${Math.round(m / 1e4) * 10} km`);
const signal = (q: number) => (q < 0.45 ? 'schwach' : q < 0.7 ? 'brauchbar' : 'gut'); // the same limits as on the radio

export const TEXT = {
  // the log
  contactsTab: 'Funkkontakte', saidTab: 'Alle Einträge',
  noContacts: 'Noch kein Kontakt. Wer dir antwortet, steht dann hier.',
  unknownWay: 'Gerät nicht notiert', farAway: 'Entfernung nicht bekannt', relayed: 'Gerti hat weitergegeben',
  signal: (q: number) => `Signal ${signal(q)}`, reports: (got: string | null, gave: string | null) => [got && `Rapport bekommen ${got}`, gave && `gegeben ${gave}`].filter(Boolean).join(', ').replaceAll('-', '−'),
  calls: (call: string | null, own: string | null) => (call && own ? `${call} von ${own}` : call ?? own ?? ''),
  // the end page and the sheet
  open: 'Dein Logbuch und deine Karte', openSub: (n: number) => `${n === 1 ? 'Ein Funkkontakt' : `${n} Funkkontakte`}, zum Behalten und Herzeigen`,
  heading: 'Dein Abend am Funk', shape: 'Format', wide: 'Quer', tall: 'Hoch', picture: 'Karte von deinem Abend',
  nameLabel: 'Name oder Rufzeichen auf der Karte', privacy: 'Alles bleibt auf deinem Gerät, auch dein Name.',
  save: 'Bild speichern', share: 'Teilen', copy: 'Text kopieren', copied: 'Text ist kopiert', notCopied: 'Kopieren geht hier nicht', saved: 'Bild ist gespeichert', noShare: 'Teilen hat nicht geklappt', failed: 'Die Karte lässt sich hier nicht zeichnen.', drawing: 'Die Karte wird gezeichnet …',
  file: 'cq-blackout-karte',
  // the card
  title: 'CQ BLACKOUT', address: 'cqblackout.oeradio.at', game: 'Ein Spiel über Funk ohne Strom, Handy und Internet',
  who: (name: string) => `Funktagebuch von ${name}`, when: (month: string, from: string, to: string) => `Tag 1 ${month}, ${from} bis ${to} Uhr`,
  contacts: (n: number) => (n === 1 ? 'Funkkontakt' : 'Funkkontakte'), farthest: (name: string) => `am weitesten: ${name}`, farthestNone: 'Entfernung nicht notiert', ways: (n: number) => (n === 1 ? 'Art zu funken' : 'Arten zu funken'),
  degrees: (t: number | string) => `${String(t).replace('-', '−')} °C`,
  sources: ['Karte: © OpenStreetMap-Mitwirkende (ODbL). Gelände: Copernicus WorldDEM-30 © DLR e.V. 2010–2014 und © Airbus Defence and Space GmbH 2014–2018,', 'bereitgestellt im Rahmen von COPERNICUS durch die EU und die ESA, alle Rechte vorbehalten. Stadt, Leute und OE0-Rufzeichen sind erfunden.'],
  more: (n: number) => `und ${n} weitere`,
  // one true sentence, the first that fits: see card-data.ts
  overHill: (hill: string) => `Durch den Berg ging nichts. Mein Node am ${hill} hat die Stadt mit der Leitstelle verbunden.`,
  heardIn: (town: string) => `Kein Telefon, kein Internet. Und trotzdem hat man mich in ${town} gehört.`,
  found: (n: number) => `${n === 1 ? 'Einen Fehler' : `${n} Fehler`} beim Zurücklesen gefunden, bevor die Hilfe losgefahren ist.`,
  copyText: ({ contacts, far: distance, ways }: { contacts: number; far: string | null; ways: string }) => `Mein Abend am Funk in CQ Blackout: ${contacts} ${contacts === 1 ? 'Kontakt' : 'Kontakte'}${distance ? `, der weiteste ${distance}` : ''}. Gefunkt mit ${ways}.`,
  // the collection
  collection: 'Was du schon kennst', collectionOpen: 'Alles, was es zu entdecken gibt', collectionNote: 'Du musst nichts davon. Es ist nur da, falls du neugierig bist.',
  groups: { missions: 'Notfälle', seasons: 'Jahreszeiten', operators: 'Wer du bist', radios: 'Funkgeräte', contacts: 'Am Funktisch, mit Amateurfunkprüfung', incidents: 'Zwischenfälle' },
  done: 'kennst du', open_: 'noch neu', surprises: (n: number) => (n === 1 ? 'und noch einer, den du nicht kennst' : `und noch ${n}, die du nicht kennst`),
};
export const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} und ${a.at(-1)}`);
