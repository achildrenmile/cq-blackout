// Day three, section 4, evening, "Null": all texts, no logic (that is in day3-evening.ts). docs/day3/script.md tells the scenes in order; the ids there stand here behind the texts that are only read.
// At the top level only plain values: no spread, no property of another object, no call. Otherwise the normal build keeps the texts (docs/day3/technical-plan.md).
import type { BySeason } from '../core/climate.ts';
import type { EveningAction3, EveningState3 } from './day3-evening.ts';
import type { Bed } from '../audio/music.ts';
import type { Line } from './day2-content.ts';
import type { Talk } from './types.ts';

/** On the black picture before the section. */
export const TITLE = 'Tag 3, Abend';
/** The clock when the section begins, in minutes. */
export const BEGINS: BySeason<number> = { winter: 17 * 60 + 45, spring: 20 * 60 + 45, summer: 21 * 60 + 15, autumn: 19 * 60 + 15 };
/** From the moment of zero on it is silent, and so it is from the call on the hill to the end. */
export const MUSIC: Record<EveningState3, Bed> = {
  'evening-ready': ['hope', 0.3], 'evening-zero': ['hope', 0.22], 'evening-dark': ['dark', 0], 'evening-light': ['hope', 0.42], 'evening-seven': ['hope', 0.32], 'evening-door': ['hope', 0.3], 'evening-way': ['hope', 0.26],
  'evening-town': ['hope', 0.3], 'evening-call': ['hope', 0], 'evening-quiet': ['hope', 0], 'evening-vest': ['hope', 0], 'evening-page': ['hope', 0],
};
/** Every spoken line under the name of its recording. */
export const SAY: Record<string, Line> = {
  'd3e-strom-0': { who: 'stromberger', radio: true, text: 'Na Gott sei Dank. Ich hab schon geglaubt, ihr habt alle wieder ein Telefon. Ist die Mitte bereit?' },
  'd3e-jakob-0': { who: 'jakob', text: 'Herd aus, Boiler aus, Lampen an. Und das Waffeleisen hab ich eingesperrt.' },
  'd3e-strom-1': { who: 'stromberger', radio: true, text: 'Die Häuser rundherum haben gleich Licht. Aber ihr hängt noch am Generator. Erst weg von ihm, dann her zu mir. Nie beides zugleich.' },
  'd3e-jakob-1': { who: 'jakob', text: 'Das grüne Lamperl da heißt Netzspannungswiederkehranzeige. Ich hab\'s dreimal lesen müssen. Aber es leuchtet!' },
  'd3e-jakob-2': { who: 'jakob', text: 'Und da ist der Schalter. Links der Generator, rechts das Netz. Und dazwischen ist null. Da müssen wir durch.' },
  'd3e-gerti-0': { who: 'gerti', text: 'Weck mich, wenn das Licht da ist, hab ich gesagt. So viel hätt\'s nicht sein müssen.' },
  'd3e-water': { who: 'mitzi', text: 'Der Kaffee ist heut besonders kräftig, gell? ... Moment. Das ist kein Kaffee. Das ist das Wasser.' },
  'd3e-strom-2': { who: 'stromberger', text: 'Da, euer Funkgerät. Den ganzen Tag hat mir wer „bereit“ gesagt, und es hat gestimmt. Das kommt nicht oft vor.' },
  'd3e-strom-2b': { who: 'stromberger', text: 'Da, euer Funkgerät. Fast den ganzen Tag hat mir wer „bereit“ gesagt, und es hat gestimmt. Das kommt nicht oft vor.' },
  'd3e-kofler-0': { who: 'kofler', text: 'Mein eigenes geht wieder. Ich brauch das Kleine nicht mehr. ... Haben Sie noch welche? So, für daheim?' },
  'd3e-jakob-3': { who: 'jakob', text: 'Fünf, sechs, und eins nimmt die Frau Kofler gleich wieder mit: sieben. Acht hab ich hergegeben. Wer seines verloren hat, wäscht ab!' },
  'd3e-niko-3': { who: 'niko', text: 'Den tragen wir hinauf! Ich nehm die Taschenlampe von der Mama. Und mein Handy steck ich nirgends an, versprochen!' },
  'd3e-jakob-4': { who: 'jakob', text: 'Ich geh mit. Ein Funkgerät fehlt noch immer. Vielleicht liegt es am Weg.' },
  'd3e-niko-1': { who: 'niko', text: 'Schön. ... Aber die Sterne sind weg.' },
  'd3e-niko-2': { who: 'niko', text: 'Vorgestern hab ich gedacht, so viele kann\'s gar nicht geben.' },
  /** Instead of both when clouds or fog hide the stars anyway. */ 'd3e-niko-1b': { who: 'niko', text: 'Schön. ... Vorgestern war da unten alles schwarz.' },
  'd3e-resch-0': { who: 'resch', radio: true, text: 'Hallo? Hört mich jemand? Da ist so ein Kasterl in meiner Manteltasche.' },
  'd3e-net-petek': { who: 'petek', radio: true, text: 'Petek. Ich bin auch noch da.' },
  'd3e-net-kofler': { who: 'kofler', radio: true, text: 'Kofler. Nicht im Dienst.' },
  'd3e-net-toni': { who: 'air2', radio: true, text: 'Toni! Ich hab zwar nichts zu sagen, aber ich hör zu.' },
  'd3e-resch-1': { who: 'resch', radio: true, text: 'Jessas, da seid ja ihr alle! ... Nein, nein, passiert ist nichts. Ich wollt nur schauen, ob wer da ist.' },
  // The last spoken words of the game, in Michael's wording. Not to be changed.
  'd3e-vest-end': { who: 'jakob', text: 'Gut, jetzt kann ich die Zitronenfarbene wieder ausziehen.' },
};
/** Recordings of day one and day two that are heard again; found by their text, so they stand here and not in SAY. */
export const AGAIN = {
  /* d2m-dark-1 */ silence: 'Was ist los? Es ist auf einmal so still! Und wieso hat mich keiner geweckt?',
  /* hail-again */ still: 'Ich bin schon noch da. Das ist das Schöne am Funk, gell?',
};
/** Who speaks, as it stands on the screen. */
export const WHO = {
  jakob: 'Jakob', gerti: 'Gerti', mitzi: 'Mitzi', niko: 'Niko', strom: 'Frau Stromberger', kofler: 'Frau Kofler', stromAir: 'Frau Stromberger, über Funk', koflerAir: 'Frau Kofler, über Funk', petekAir: 'Herr Petek, über Funk', toniAir: 'Toni, über Funk', gertiAir: 'Gerti, über Funk',
  unknown: 'Unbekannte Stimme, über Funk', resch: 'Frau Resch, über Funk',
};
/** lines: names of SAY, or a text that is only read. */
export const DIALOGS = {
  ready: { speaker: 'Jakob', role: 'helper', say: 'd3e-ready', lines: ['d3e-jakob-0'], choices: [{ id: 'fine', label: 'Passt schon.' /* d3x-110 */, do: 'fine' }, { id: 'ready', label: 'Mitte ist bereit.' /* d3x-111 */, do: 'ready' }] },
  seven: { speaker: 'Jakob', role: 'helper', lines: ['d3e-jakob-3'], choices: [{ id: 'wash', label: 'Ich wasch ab.' /* d3x-120 */, do: 'wash' }, { id: 'later', label: 'Das taucht schon wieder auf.' /* d3x-121 */, do: 'later' }] },
  up: { speaker: 'Jakob', role: 'helper', lines: ['d3e-jakob-4'], choices: [{ id: 'up', label: 'Auf den Föhrenkogel' /* d3x-124 */, do: 'up' }] },
  /** Drawn on the page about the three days (ui/day3-page.ts). */
  radio: { speaker: 'Der Strom ist da.' /* d3x-135 */, role: 'notice', lines: ['Wohin mit dem Funkgerät?' /* d3x-166 */], pick: true },
} satisfies Record<string, Talk<EveningAction3>>;
/** Read, not heard. */
export const TEXTS = {
  shout: 'Dreißig Leute rufen gleichzeitig: „BEREIT!“', // d3x-112
  cabinet: 'GENERATOR – 0 – NETZ', // d3x-113
  enough: 'Diesel, Rest für heute: reicht.', // d3x-114
  just: 'Diesel, Rest für heute: reicht gerade.', // d3x-115
  again: 'Jemand sagt leise: „Nicht schon wieder.“', // d3x-119
  toni: 'Toni wäscht ab. Mit dem Schöpflöffel.', // d3x-122
  paul: 'Paul schreibt: „Ganz oben. Da sieht er unser Haus.“', // d3x-123
  shopLight: 'Im kleinen Laden brennt Licht. An der Tür ein Zettel: „Morgen ab acht. Nur bar.“', // d3x-125
  shopBoard: 'Statt der Auslage hat der kleine Laden ein Brett. Jemand hat draufgeschrieben: „Trotzdem offen.“', // d3x-126
  kind: '„Du hast mir gleich vertraut“, sagt Niko. „Das hab ich mir gemerkt.“', // d3x-127
  stern: '„Du hast mich zurückgeholt“, sagt Niko. „Das hab ich mir gemerkt.“', // d3x-128
  ahead: '„Ich geh voraus“, sagt Niko. „Die Mama hat gekocht. Mit Strom!“', // d3x-132
  fox: '„Fuchs, Föhrenkogel: gerade gehört“', // d3x-134
};
/** What the hands do: hold the action key. */
export const WORK = { zero: 'Auf null schalten' /* d3x-116 */, stop: 'Generator abstellen' /* d3x-117 */, grid: 'Auf Netz schalten' /* d3x-118 */, fox: 'Pauls Kasten aufstellen' /* d3x-129 */ };
/** The two answers on the radio, and the words of the panel around them. open: Frau Resch waits, and nobody tells the player what to do; late: only when somebody has waited for a long time. speak: for whoever says it himself; any words will do. listens: she has no name yet on the hill. */
export const RADIO = {
  here: '„Funkbrücke 7 hört.“', // d3x-109
  hear: '„Hier Funkbrücke 7. Ich hör Sie gut!“', // d3x-133
  calls: 'Frau Stromberger wartet auf dich.', speak: 'Frau Stromberger wartet auf dich. Sag zum Beispiel: „Funkbrücke 7 hört.“', open: 'Bereit.', late: 'Sie wartet auf eine Antwort.', desk: 'Gerti am Funktisch hört dich.', listens: 'Sie hört dir zu …',
};
export const GOALS: Record<EveningState3, string> = {
  'evening-ready': 'Antworte Frau Stromberger auf PMR', 'evening-zero': 'Schalt den Leuchtturm vom Generator aufs Netz um', 'evening-dark': 'Schalt den Leuchtturm vom Generator aufs Netz um', 'evening-light': 'Geh zu Gerti an die Tür', 'evening-seven': 'Geh hinein zum Funktisch', 'evening-door': 'Geh zu Niko und Paul',
  'evening-way': 'Bring Pauls Kasten „Fuchs“ auf den Föhrenkogel', 'evening-town': 'Schau auf die Stadt', 'evening-call': 'Bleib noch ein bissl', 'evening-quiet': 'Bleib noch ein bissl', 'evening-vest': 'Bleib noch ein bissl', 'evening-page': 'Bleib noch ein bissl',
};
/** name: on the pin. go: the goal while somebody waits there. */
export const PLACES = {
  desk: { indoors: true, name: 'Funktisch', go: 'Geh zu Jakob an den Funktisch' }, cabinet: { indoors: false, name: 'Schaltkasten', go: 'Geh zum Schaltkasten' }, engine: { indoors: false, name: 'Generator', go: 'Geh zum Generator' }, porch: { indoors: false, name: 'Gerti', go: 'Geh zu Gerti an die Tür' },
  door: { indoors: true, name: 'Niko und Paul', go: 'Geh zu Niko und Paul' }, shop: { indoors: false, name: 'Kleiner Laden', go: 'Geh zum kleinen Laden' }, hill: { indoors: false, name: 'Föhrenkogel', go: 'Geh auf den Föhrenkogel' }, rock: { indoors: false, name: 'Jakob', go: 'Geh zu Jakob' },
};
/** The page about the three days, after the last word. Which of them stand there: pageOf() in day3-evening.ts. */
export const PAGE = {
  head: 'Der Strom ist da.', lead: 'Drei Tage Auenbruck. Und du warst am Funk.', others: 'Das haben andere gemacht. Du kannst es nachholen.', // d3x-135 to 137
  one: 'Tag 1: Verbindung gebaut', fox: 'Am Föhrenkogel steht ein Node. Seit heute hat er einen Fuchs neben sich.', // 138, 139
  two: 'Tag 2: Verbindung gehalten', water: 'Zuerst das Wasser: Kein Kübel musste getragen werden.', node: 'Zuerst der Node: Herr Petek hat sechs Kübel getragen. Er erwähnt es noch heute gern.', // 140 to 142
  shop: 'Der kleine Laden ist heil geblieben.', board: 'Der kleine Laden hat ein Brett statt der Auslage. Offen hat er trotzdem.', // 143, 144
  reached: 'Deine Nodes haben fast jedes Haus im Westen erreicht. Darum hat heute der ganze Westen rechtzeitig abgeschaltet.', ran: 'Ein paar Häuser im Westen waren schwer zu erreichen. Darum ist Niko heute gelaufen.', fourteen: 'Vierzehn von vierzehn.', // 145 to 147
  three: 'Tag 3: Verbindung benutzt', unknown: 'Du hast gesagt, dass du es nicht weißt. Das hat gestimmt.', plugs: 'Als das Licht kam, hast du Stecker gezogen. Sonst keiner.', // 148, 149, 179
  lift: 'Vom Lift hast du nichts gesagt. Herr Petek war zweimal drin.', lamp: 'Von der Lampe hast du nichts gesagt. Die Zirbengasse saß mit Strom bei der Kerze.', heat: 'Von den Boilern hast du nichts gesagt. Der Zeiger hat es gemerkt.', coffee: 'Vom Wasser hast du nichts gesagt. Der Kaffee war sehr braun.', // 152 to 155
  honest: 'Vom Lindenviertel kam keine Antwort, und genau das hast du gemeldet.', guess: 'Beim Lindenviertel hast du geraten. Der Fisch ist zweimal finster geworden.', toni: 'Toni hat einen ganzen Zettel vorgelesen.', kofler: 'Toni hat eine Kreuzung geregelt. Mit einem Schöpflöffel.', // 156 to 159
  calm: 'Viermal gewartet, kein einziges Flackern.', hasty: 'Zuerst warst du zu schnell. Dann hast du gewartet.', quarter: 'Ein ganzes Viertel hat das Licht abgedreht, weil du gefragt hast.', // 160 to 162
  waited: 'Der Zeiger hat gezittert, und du hast nichts gesagt.', pressed: 'Zwei haben gefragt, und du hast geantwortet. Der Zeiger auch.', // 185, 186
  washed: 'Abgewaschen hast du.', ladle: 'Abgewaschen hat Toni.', bath: 'Vierzehn Leute schlafen im Sonnwendhof. Einer davon in der Badewanne.', // 163 to 165
};
/** Where the radio goes, d3x-167 to 169, and the last line of the page, d3x-170 to 172. */
export const LABELS = { charger: 'Ins Ladegerät', pocket: 'In die Jackentasche', bedside: 'Aufs Nachtkastl' };
export const LAST = { charger: 'Dein Funkgerät steht im Ladegerät. Es ist eingeschaltet.', pocket: 'Dein Funkgerät steckt in der Jackentasche. Es ist eingeschaltet.', bedside: 'Dein Funkgerät liegt auf dem Nachtkastl. Es ist eingeschaltet.' };
