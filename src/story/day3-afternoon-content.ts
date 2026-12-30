// Day three, section 3, afternoon, "Der Zeiger": all texts, no logic (that is in day3-afternoon.ts). docs/day3/script.md tells the scenes in order.
// At the top level only plain values: no spread, no property of another object, no call. Otherwise the normal build keeps the texts (docs/day3/technical-plan.md).
import type { ByHeating } from './day3-section.ts';
import type { BySeason } from '../core/climate.ts';
import type { AfternoonAction3, AfternoonState3 } from './day3-afternoon.ts';
import type { StepId } from './day3-afternoon-needle.ts';
import type { Bed } from '../audio/music.ts';
import type { Line } from './day2-content.ts';
import type { Talk } from './types.ts';

/** On the black picture before the section. */
export const TITLE = 'Tag 3, Nachmittag';
/** The clock when the section begins, and after "Eine Weile später", in minutes. */
export const BEGINS: BySeason<number> = { winter: 15 * 60 + 15, spring: 17 * 60, summer: 17 * 60, autumn: 17 * 60 + 15 };
export const LATER: BySeason<number> = { winter: 17 * 60 + 15, spring: 20 * 60, summer: 20 * 60 + 30, autumn: 18 * 60 + 45 };
export const MUSIC: Record<AfternoonState3, Bed> = { 'afternoon-order': ['hope', 0.2], 'afternoon-way': ['hope', 0.24], 'afternoon-hut': ['dark', 0.2], 'afternoon-needle': ['dark', 0.16], 'afternoon-drop': ['dark', 0.32], 'afternoon-hold': ['dark', 0.26], 'afternoon-tremble': ['dark', 0.1], 'afternoon-back': ['hope', 0.32], 'afternoon-hall': ['hope', 0.24], 'afternoon-bars': ['hope', 0.12] };

/** Every spoken line under the name of its recording. */
export const SAY: Record<string, Line> = {
  // Zweiter Versuch
  'd3-end-0': { who: 'jakob', text: 'Fünfter? Die Mitte, das sind ja wir! Warum sind wir die Letzten?' },
  'd3-end-1a': { who: 'mitzi', text: 'Weil wir einen Generator haben, du Held. Die anderen nicht.' },
  'd3a-linden-toni': { who: 'air2', radio: true, text: 'Lindenviertel! Ich war an jeder Tür, und ich hab alles vorgelesen. Sogar „Bitte beidseitig drucken“. Bereit!' },
  'd3a-linden-kofler': { who: 'kofler', radio: true, text: 'Lindenviertel: bereit. Und auf der Kreuzung steht der Toni und dirigiert, als wär\'s die Oper. Es funktioniert.' },
  'd3a-strom-0': { who: 'stromberger', radio: true, text: 'Lindenviertel ... hält. Sonnwendviertel ... hält auch. So langsam war ich in meinem ganzen Leben noch nicht.' },
  'd3a-lift-2': { who: 'petek', radio: true, text: 'Petek noch einmal. Derselbe Lift. Er hat so einladend geleuchtet. Dann hat das Licht einmal gezuckt.' },
  // Das graue Häuschen
  'd3a-strom-1': { who: 'stromberger', text: 'Da gehst du jeden Tag vorbei, gell? Das ist ein Trafo. Da steckt die ganze Weststadt drin.' },
  'd3a-strom-2': { who: 'stromberger', text: 'Und das ist mein Zeiger. Links ist wenig, rechts ist zu viel. Sagst du einer Straße „jetzt“, springt er.' },
  'd3a-strom-3': { who: 'stromberger', text: 'Dann heißt es warten, bis er wieder ruhig steht. Den Strom schalte ich. Aber die Leute, die schaltest du.' },
  'd3a-strom-on': { who: 'stromberger', text: 'Weststadt ist am Netz. Nur die Lampen. Schau, da liegt er wie eine Katze.' },
  'd3a-heat': { who: 'stromberger', text: 'Weststadt ist am Netz. Hoppla. Da laufen schon Boiler, die noch gar nicht dran sind. Wir warten.' },
  'd3a-lamp-0': { who: 'kofler', radio: true, text: 'Die Zirbengasse sagt, bei ihnen ist nichts angekommen.' },
  'd3a-lamp-1': { who: 'kofler', radio: true, text: 'Lampe eingeschaltet hat auch keiner. ... Jetzt schon. Die haben längst Strom und sitzen bei der Kerze.' },
  // Viermal jetzt
  'd3a-wait-0': { who: 'neighbour3', radio: true, text: 'Schulstraße. Dürfen wir noch was? Meine Tiefkühltruhe schaut mich so traurig an.' },
  'd3a-calm': { who: 'stromberger', text: 'Hörst, wie er ruhiger wird? Reden können viele am Funk. Warten können die wenigsten.' },
  'd3a-wait-1': { who: 'kofler', radio: true, text: 'Zirbengasse. Hier sind alle brav. Fast alle. Herr Gruber, ich seh Sie.' },
  'd3a-fast-0': { who: 'stromberger', text: 'Halt! Finger weg von der Taste! ... So. Er hat sich\'s noch einmal überlegt.' },
  'd3a-fast-1': { who: 'stromberger', text: 'Weg ist er. Macht nichts. Einmal durchatmen, und dann von vorn, mit den Lampen.' },
  'd3a-strom-4': { who: 'stromberger', text: 'Da steht er. Und weißt, was du die meiste Zeit gemacht hast? Nichts. Genau richtig.' },
  // Eine Lampe
  'd3a-drop-0': { who: 'stromberger', text: 'In den Bergen ist grad ein Kraftwerk ausgefallen. Der Strom reicht nicht mehr für alle.' },
  'd3a-drop-1': { who: 'stromberger', text: 'Entweder ich schalt die ganze Weststadt ab. Oder sie geht sofort herunter, auf eine Lampe pro Haus. Sonst reißt es das Spital mit.' },
  'd3a-drop-2': { who: 'kofler', radio: true, text: 'Die schalten ab! Freiwillig! Ein Haus nach dem anderen! Sogar der Herr Gruber!' },
  'd3a-drop-niko': { who: 'niko', radio: true, text: 'Da hinten sind noch ein paar Häuser voll hell, da schaut keiner aufs Kästchen! Ich lauf schon! Ich klopf!' },
  'd3a-drop-ask-0': { who: 'neighbour3', radio: true, text: 'Schulstraße. Die Tiefkühltruhe hab ich auch abgesteckt. Darf ich sie wieder anstecken?' },
  'd3a-drop-ask-1': { who: 'neighbour4', radio: true, text: 'Zirbengasse. Eine Lampe haben wir. Dürften wir vielleicht eine zweite?' },
  'd3a-drop-3': { who: 'stromberger', text: 'Noch nicht ... noch nicht ... Jetzt. Er geht zurück. Das Spital hat nicht einmal geflackert.' },
  'd3a-drop-4': { who: 'stromberger', text: 'Ich hab schon viele Straßen abgeschaltet. Dass sich eine selber abschaltet, weil wer höflich fragt, das seh ich heut zum ersten Mal.' },
  // Zahl ich
  'd3a-shop-0': { who: 'kofler', text: 'Hier hat sich jemand Batterien genommen und einen Zettel dagelassen: „Zahl ich, wenn wieder Strom ist.“ Mit Telefonnummer.' },
  'd3a-shop-1': { who: 'kofler', text: 'Der Strom ist da, das Telefon nicht. Und wer kommt gerade gelaufen, mit der Geldbörse in der Hand?' },
  'd3a-shop-2': { who: 'kofler', text: 'Bar. Mit Trinkgeld. Zwanzig Jahre bin ich bei der Polizei, dafür hab ich kein Formular.' },
  // Ein Kollege
  'd3a-jakob-0': { who: 'jakob', text: 'Schau, Veras Karte. Gestern haben wir gezählt, wer uns hört. Heut zählen wir, wer Licht hat.' },
  'd3a-boss-0': { who: 'brandstaetter', text: 'Die Fachleute haben Ja gesagt, wir waren oben. Alle vier Häuser stehen. Der Zaun von Nummer neun nicht.' },
  'd3a-boss-1': { who: 'brandstaetter', text: 'Und Pauls Kasten ist vom Fensterbrett gefallen. Antenne locker, Akku leer. Sonst fehlt ihm nichts.' },
  'd3a-boss-2': { who: 'brandstaetter', text: 'Heim könnt ihr heut trotzdem noch nicht. Zuerst muss der Weg frei sein und der Mast wieder stehen.' },
  'd3a-petek-beds': { who: 'petek', radio: true, text: 'Petek noch einmal. Ich hab im Haus gefragt. Wir haben elf Betten, zwei Sofas und eine Badewanne. Schickt sie herüber, die vom Stollenweg.' },
  // Ein Strich
  'd3a-end-0': { who: 'jakob', text: 'Ein Strich! Ich hab einen Strich! ... Jetzt ist er wieder weg. ... Da ist er!' },
  'd3a-end-1': { who: 'stromberger', radio: true, text: 'Funkbrücke 7? ... Die Mitte wär jetzt dran. ... Ist da noch wer?' },
};

const STROM = 'Frau Stromberger', STROM_AIR = 'Frau Stromberger, über Funk', KOFLER = 'Frau Kofler, Polizei', KOFLER_AIR = 'Frau Kofler, über Funk', BOSS = 'Brandstätter, Feuerwehr';
/** Who speaks without a window. */
export const VOICES = { strom: STROM, stromAir: STROM_AIR, kofler: KOFLER_AIR, niko: 'Niko, über Funk', school: 'Nachbar aus der Schulstraße, über Funk', pine: 'Nachbarin aus der Zirbengasse, über Funk' };
const ON = 'Weiter', TO_WEST = 'In die Schulstraße', READY = 'Weststadt ist bereit.', BY_MESH = 'Über Mesh, in jedes Haus';
/** lines: names of SAY, or a text that is only read. */
export const DIALOGS = {
  order: { speaker: 'Leitstelle', role: 'mesh', lines: ['„Der Krisenstab hat die Reihenfolge festgelegt: 1. Spitalviertel, schon am Netz. 2. Lindenviertel. 3. Sonnwendviertel. 4. Weststadt. 5. Mitte.“'], choices: [{ id: 'ok', label: ON, do: 'why' }] },
  why: { speaker: 'Jakob', role: 'helper', lines: ['d3-end-0'], choices: [{ id: 'ok', label: ON, do: 'because' }] },
  because: { speaker: 'Mitzi', role: 'helper', lines: ['d3-end-1a'], choices: [{ id: 'ok', label: ON, do: 'linden' }] },
  lindenToni: { speaker: 'Toni, über Funk', role: 'radio-call', lines: ['d3a-linden-toni'], choices: [{ id: 'ok', label: ON, do: 'holds' }] },
  lindenKofler: { speaker: KOFLER_AIR, role: 'radio-call', lines: ['d3a-linden-kofler'], choices: [{ id: 'ok', label: ON, do: 'holds' }] },
  holds: { speaker: STROM_AIR, role: 'radio-call', lines: ['d3a-strom-0'], choices: [{ id: 'ok', label: ON, do: 'rudi' }] },
  rudi: { speaker: 'Rudi, über CB', role: 'notice', lines: ['„Der Fisch leuchtet. Ich sag nichts mehr. Ich schau ihn nur an.“'], choices: [{ id: 'ok', label: TO_WEST, do: 'west' }] },
  rudiLift: { speaker: 'Rudi, über CB', role: 'notice', lines: ['„Der Fisch leuchtet. Ich sag nichts mehr. Ich schau ihn nur an.“'], choices: [{ id: 'ok', label: ON, do: 'lift' }] },
  /** Said over PMR to Jakob, who writes it on, as in the morning; the answer is a text. */ lift: { speaker: 'Herr Petek, über Funk', role: 'radio-call', say: 'd3a-lift', lines: ['d3a-lift-2'], choices: [{ id: 'ok', label: 'Über PMR an Jakob, für die Leitstelle: noch einmal der Lift im Sonnwendhof.', do: 'liftSent' }] },
  liftSent: { speaker: 'Leitstelle, über Mesh', role: 'mesh', lines: ['„Feuerwehr: Wir kennen den Weg.“'], choices: [{ id: 'ok', label: TO_WEST, do: 'west' }] },
  // Das graue Häuschen
  hut: { speaker: STROM, role: 'resident', say: 'd3a-ready', lines: ['Im Umspannwerk steht jetzt ihr Kollege.', 'd3a-strom-1', 'd3a-strom-2', 'd3a-strom-3'], choices: [{ id: 'ok', label: READY, do: 'on' }] },
  hutThumb: { speaker: STROM, role: 'resident', say: 'd3a-ready', lines: ['Im Umspannwerk steht jetzt ihr Kollege.', 'd3a-strom-1', 'd3a-strom-2', 'd3a-strom-3', 'Frau Kofler hält den Daumen hoch. Jetzt hat auch das letzte Haus Ja gesagt.'], choices: [{ id: 'ok', label: READY, do: 'on' }] },
  cat: { speaker: STROM, role: 'resident', lines: ['d3a-strom-on'], choices: [{ id: 'ok', label: ON, do: 'lamps' }] },
  heat: { speaker: STROM, role: 'resident', lines: ['d3a-heat'], choices: [{ id: 'ok', label: ON, do: 'lamps' }] },
  lamp: { speaker: KOFLER_AIR, role: 'radio-call', say: 'd3a-lamp', lines: ['d3a-lamp-0'], choices: [{ id: 'ok', label: 'Haben sie eine Lampe eingeschaltet?', do: 'candle' }] },
  candle: { speaker: KOFLER_AIR, role: 'radio-call', lines: ['d3a-lamp-1'], choices: [{ id: 'ok', label: ON, do: 'needle' }] },
  stands: { speaker: STROM, role: 'resident', lines: ['d3a-strom-4'], choices: [{ id: 'ok', label: ON, do: 'drop' }] },
  // Eine Lampe
  drop: { speaker: STROM, role: 'resident', lines: ['d3a-drop-0', 'd3a-drop-1'], choices: [{ id: 'mesh', label: BY_MESH, do: 'mesh' }, { id: 'pmr', label: 'Über PMR, an Frau Kofler', do: 'few' }] },
  few: { speaker: 'PMR', role: 'notice', lines: ['Ein PMR-Gerät haben hier nur ein paar Leute. Bis die es weitersagen, ist es zu spät. Die Nodes erreichen fast jedes Haus sofort.'], choices: [{ id: 'mesh', label: BY_MESH, do: 'mesh' }] },
  polite: { speaker: STROM, role: 'resident', lines: ['d3a-drop-4'], choices: [{ id: 'ok', label: ON, do: 'later' }] },
  later: { speaker: 'Schulstraße', role: 'notice', lines: ['Eine Weile später läuft das Kraftwerk wieder. Die Fenster gehen an, eins nach dem anderen. Diesmal wartet jeder auf den Nachbarn.'], choices: [{ id: 'ok', label: ON, do: 'back' }] },
  // Zahl ich
  shop: { speaker: KOFLER, role: 'resident', lines: ['d3a-shop-0', 'd3a-shop-1'], choices: [{ id: 'arrest', label: 'Verhaften Sie ihn jetzt?', do: 'cash' }, { id: 'card', label: 'Zahlt er mit Karte?', do: 'cash' }] },
  cash: { speaker: KOFLER, role: 'resident', lines: ['d3a-shop-2'], choices: [{ id: 'ok', label: 'Zurück zum Leuchtturm', do: 'home' }] },
  // Ein Kollege
  map: { speaker: 'Jakob', role: 'helper', lines: ['d3a-jakob-0'], choices: [{ id: 'ok', label: ON, do: 'boss' }] },
  boss: { speaker: BOSS, role: 'helper', lines: ['d3a-boss-0', 'd3a-boss-1', 'd3a-boss-2'], choices: [{ id: 'ok', label: ON, do: 'beds' }] },
  beds: { speaker: 'Herr Petek, über Funk', role: 'radio-call', lines: ['d3a-petek-beds', 'glass'], choices: [{ id: 'ok', label: ON, do: 'resch' }] },
  resch: { speaker: 'Am Tisch der vierzehn', role: 'notice', lines: ['Frau Resch, 81, zieht schon den Mantel an und räumt ihre Sachen vom Tisch in die Taschen. „Die Badewanne nehm ich nicht“, sagt sie.'], choices: [{ id: 'ok', label: ON, do: 'paul' }] },
  paul: { speaker: 'Paul', role: 'notice', lines: ['Paul schreibt: „Antenne fest. Akku voll. Dann erst einschalten.“ Und darunter: „Aber nicht hier. Er braucht einen besseren Platz.“'], choices: [{ id: 'ok', label: ON, do: 'bars' }] },
  // Ein Strich
  bar: { speaker: 'Jakob', role: 'helper', lines: ['d3a-end-0'], choices: [{ id: 'ok', label: ON, do: 'phones' }] },
  phones: { speaker: 'Im Leuchtturm', role: 'notice', lines: ['Vierzig Leute, vierzig Handys. Alle schauen hinunter. Niemand redet.', 'Toni hat zweihundert Nachrichten. Anrufen geht nicht: „Bitte versuchen Sie es später.“'], choices: [{ id: 'ok', label: ON, do: 'quiet' }] },
} satisfies Record<string, Talk<AfternoonAction3>>;
/** What Herr Petek adds, by what was done first on day two. */
export const GLASS = { water: '„Und für Funkbrücke 7 steht ein Glas da.“', node: '„Tragen tu ich heut aber nichts.“' };
/** Read in passing. */
export const NOTES = { node: 'Die Kästchen, die das weitergeben, heißen Nodes. Zwei davon stehen seit gestern im Westen.', pressed: 'Kaum hören sie dich, gehen drei Lampen an. Der Zeiger springt. Also noch einmal warten.' };

/** The needle and the four times "jetzt". The last one differs with the season. */
export const STEPS: Record<StepId, ByHeating<string>> = {
  school: { winter: 'Schulstraße, Kühlschränke: jetzt.', summer: 'Schulstraße, Kühlschränke: jetzt.' }, pine: { winter: 'Zirbengasse, Kühlschränke: jetzt.', summer: 'Zirbengasse, Kühlschränke: jetzt.' },
  tunnel: { winter: 'Stollenweg, Kühlschränke: jetzt.', summer: 'Stollenweg, Kühlschränke: jetzt.' }, heat: { winter: 'Schulstraße, Heizungen: jetzt.', summer: 'Schulstraße, Boiler: jetzt.' },
};
export const NEEDLE = { hint: 'Halt die Sprechtaste und sag: „Jetzt.“ Dann warte, bis der Zeiger ruhig steht.', high: 'Zeiger: hoch', sinks: 'Zeiger: sinkt', still: 'Zeiger: ruhig', low: 'wenig', much: 'zu viel', next: 'Andere Straße', map: 'Veras Karte' };
export const RADIO = { ask: '„Bitte sofort alles aus bis auf eine Lampe. Fürs Spital. Weitersagen!“', want: 'Zwei wollen eine Antwort. Der Zeiger zittert noch.', here: '„Hier Funkbrücke 7 …“', crackle: 'Es knackst nur.' };
export const GOALS = { order: 'Bleib am Funktisch', way: 'Geh in die Schulstraße', hut: 'Bleib beim grauen Häuschen', now: 'Sag einer Straße: „Jetzt.“', wait: 'Warte, bis der Zeiger ruhig steht', drop: 'Schick die Bitte über Mesh', hold: 'Schau auf die Fenster', back: 'Geh zu Frau Kofler', hall: 'Geh in den Leuchtturm zu Jakob' };
/** name: on the pin. go: the goal while somebody waits there. */
export const PLACES = {
  desk: { indoors: true, name: 'Funktisch', go: 'Geh zu Jakob an den Funktisch' }, hut: { indoors: false, name: 'Graues Häuschen', go: 'Geh zum grauen Häuschen in der Schulstraße' },
  shop: { indoors: false, name: 'Frau Kofler', go: 'Geh zu Frau Kofler beim Elektrogeschäft' }, boss: { indoors: true, name: 'Brandstätter', go: 'Geh zu Brandstätter' },
};
