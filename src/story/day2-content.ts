// The morning of day two: all texts and facts, no logic (that is in day2.ts and repair.ts). docs/day2/morning-script.md tells the scenes in order.
// People, teams, callsigns, streets and buildings are invented.
import type { BySeason } from '../core/climate.ts';
import type { FieldId } from '../core/events.ts';
import type { Day2Action } from './day2.ts';
import type { Option, PlainCase, Talk } from './types.ts';

/** Gerti's note for a silent node, line by line. It also stands beside the node, with ticks. */
export const NOTE = { head: 'Wenn ein Node still ist:', antenna: '1. Antenne fest?', battery: '2. Akku voll?', on: '3. Dann erst einschalten.', joke: '4. Nicht hinhauen. (Hab ich probiert.)' };

/** Who hears or says a line only sometimes. played, new: day one was played or not. lift: Herr Petek was one of yesterday's cases. water, node: what the player does first. winter, summer: exactly this season. cold: not in summer. beforeSnow, sultry, worse: the weather on the way up, exactly one of them fits, see day2.ts. */
export type When = 'played' | 'new' | 'lift' | 'nolift' | 'winter' | 'summer' | 'cold' | 'beforeSnow' | 'sultry' | 'worse' | 'free' | 'ham';
/** One sentence to record: who (key of GENDER in audio/voice-lines.ts), radio: through the radio. */
export type Line = { who: string; text: string; radio?: boolean; when?: When };

/** The clock when the player wakes up, in minutes. The sun rises about 7:42 in December, 6:16 in April, 5:24 in July and 7:20 in October. */
export const MORNING: BySeason<number> = { winter: 6 * 60 + 50, spring: 5 * 60 + 30, summer: 4 * 60 + 35, autumn: 6 * 60 + 30 };

/** Every spoken line under the name of its recording. */
export const SAY: Record<string, Line> = {
  // Aufwachen
  'd2-wake-0': { who: 'gerti', when: 'played', text: 'Guten Morgen. Ja, ich bin\'s, die Gerti. In echt bin ich kleiner, gell?' },
  'd2-wake-new': { who: 'gerti', when: 'new', text: 'Guten Morgen. Ich bin die Gerti. Und du bist Funkbrücke 7, das steht auf deinem Funkgerät.' },
  'd2-wake-1': { who: 'gerti', text: 'Ich hab die ganze Nacht gefunkt. Jetzt kling ich selber wie ein altes Radio.' },
  'd2-wake-2': { who: 'gerti', text: 'Ich muss mich zwei Stunden hinlegen. Du übernimmst.' },
  'd2-wake-alone': { who: 'gerti', text: 'Allein ist da keiner. Der Jakob ist wach, und du kriegst meinen Zettel.' },
  'd2-wake-ok': { who: 'gerti', text: 'So schnell sagt da sonst keiner Ja. Da, nimm meinen Zettel.' },
  'd2-wake-3': { who: 'gerti', text: 'Und weck mich nur, wenn\'s brennt. Nein, dann auch zuerst die Feuerwehr.' },
  // Funk in einer Minute
  'd2-learn-0': { who: 'jakob', text: 'Servus, ich bin der Jakob. Eine Minute, dann kannst du funken.' },
  'd2-learn-1': { who: 'jakob', text: 'Mit dem da redest du. Taste halten, sprechen, loslassen. Probier\'s, ich geh kurz ums Eck.' },
  'd2-learn-2': { who: 'jakob', radio: true, text: 'Ich hör dich! Immer zuerst drücken, kurz warten, dann reden. Sonst fehlt das erste Wort.' },
  'd2-learn-3': { who: 'jakob', text: 'Und das da schreibt. Die Nachricht hüpft von Kasten zu Kasten, ganz ohne Handynetz. So ein Kasten heißt Node, und alle zusammen heißen Mesh.' },
  'd2-learn-4': { who: 'jakob', text: 'Losgeschickt wird niemand von uns. Wir geben weiter, und die Leitstelle entscheidet.' },
  // Zwei Nachrichten
  'd2-desk-0': { who: 'jakob', text: 'Gut, dass du da bist. Der Node am Föhrenkogel ist seit drei in der Früh still.' },
  'd2-desk-1': { who: 'jakob', text: 'Zwei Nachrichten warten. Eine hab ich da. Und die andere ruft dich gerade.' },
  'd2-water-0': { who: 'petek', radio: true, when: 'lift', text: 'Funkbrücke 7? Petek, vom Sonnwendhof. Ja, der mit dem Lift.' },
  'd2-water-new': { who: 'petek', radio: true, when: 'nolift', text: 'Hallo, hört mich wer? Petek, vom Sonnwendhof. Das ist das Funkgerät von meiner Enkelin.' },
  'd2-water-1': { who: 'petek', radio: true, text: 'Bei uns drückt eine Pumpe das Wasser hinauf. Ohne Strom kommt im dritten Stock kein Tropfen.' },
  'd2-water-2': { who: 'petek', radio: true, text: 'Zwölf Leute sind da oben, die meisten über siebzig. Sie brauchen Trinkwasser, und zwar bald.' },
  'd2-water-stairs': { who: 'petek', radio: true, text: 'Drei Stock, mit dem Rollator? Und der Lift ist auch nur noch ein Kasten.' },
  'd2-water-left': { who: 'petek', radio: true, text: 'Vier Flaschen. Und einen Eierlikör, aber den geben s\' nicht her.' },
  // Was zuerst?
  'd2-pick-0': { who: 'jakob', text: 'In meiner Nachricht geht\'s um den Diesel. Wie wenig wir noch haben, sag ich nicht am offenen Funk. Da hört jeder mit.' },
  'd2-pick-1': { who: 'jakob', text: 'Das geht nur geschrieben, und dafür brauchen wir den Node. In der Früh teilt der Krisenstab die Tankwagen ein.' },
  'd2-pick-vera': { who: 'jakob', when: 'free', text: 'Fürs Wasser könnt die Vera aufs Parkhausdach gehen und weitersagen, was du sagst. Das dauert halt.' },
  'd2-pick-ham': { who: 'jakob', when: 'ham', text: 'Fürs Wasser kommst du mit dem Amateurfunk hinüber, grad so. Das dauert halt.' },
  'd2-pick-2': { who: 'jakob', text: 'Zuerst das Wasser oder zuerst der Node? Falsch ist keins von beiden.' },
  'd2-pick-water': { who: 'jakob', text: 'Gut. Dann sparen wir halt beim Diesel, bis du oben bist.' },
  'd2-pick-node': { who: 'jakob', text: 'Gut. Aber sag\'s dem Herrn Petek selber. Das gehört sich.' },
  'd2-water-wait': { who: 'petek', radio: true, text: 'Warten? Na servas. Dann trag ich halt Kübel. Mit meinem Kreuz!' },
  'd2-pack-winter': { who: 'jakob', when: 'cold', text: 'Da, ein voller Akku und eine Kanne Tee. Den Akku innen in die Jacke, Kälte mag er nicht.' },
  'd2-pack-summer': { who: 'jakob', when: 'summer', text: 'Da, ein voller Akku und eine Flasche Saft. Der Saft ist für dich, der Akku für den Node.' },
  // Das Wasser melden
  'd2-water-sent': { who: 'leitstelle', radio: true, text: 'Trinkwasser für zwölf Personen, verstanden. Die Gemeinde bringt Kanister, Helfer tragen sie hinauf.' },
  'd2-water-thanks': { who: 'petek', radio: true, text: 'So schnell? Kommen S\' einmal vorbei. Dann rücken sie den Eierlikör vielleicht doch heraus.' },
  'd2-water-late': { who: 'petek', radio: true, text: 'Na endlich. Entschuldigung, dass ich so grantig war. Sechs Kübel, drei Stock, da wird man so.' },
  'd2-slip': { who: 'jakob', radio: true, text: 'Wart kurz. Lies noch einmal Zeile für Zeile. Da ist was anders angekommen.' },
  // Der Weg hinauf
  'd2-way-winter': { who: 'jakob', radio: true, when: 'beforeSnow', text: 'Du, das Wetter dreht. Von Süden kommt Schnee, nass und schwer. Am Abend soll\'s arg werden.' },
  'd2-way-summer': { who: 'jakob', radio: true, when: 'sultry', text: 'Du, das Wetter dreht. So früh ist es noch, und ich schwitz schon. Am Abend kracht\'s, sagt mein Knie.' },
  'd2-way-warn': { who: 'jakob', radio: true, when: 'worse', text: 'Du, wegen dem Wetter: Das Ärgste kommt erst am Abend. Sagt mein Knie.' },
  'd2-way-window': { who: 'jakob', radio: true, text: 'Und beim Elektrohändler ist die Auslage eingeschlagen. Das hat die Polizei schon, das ist nicht unser Bier.' },
  'd2-water-bucket': { who: 'petek', radio: true, text: 'Petek. Zweiter Kübel. Ich wollt\'s nur gesagt haben.' },
  'd2-hail-0': { who: 'jakob', radio: true, text: 'Ich hör dich gut. Geh nur, ich halt da herunten die Stellung.' },
  'd2-hail-1': { who: 'jakob', radio: true, text: 'Immer noch da. Und die Gerti schnarcht, das hört man bis ins Stiegenhaus.' },
  // Das weiße Licht
  'd2-light-0': { who: 'jakob', radio: true, text: 'Weiß? Unsere Lampe ist grün. Dann ist da oben wer.' },
  'd2-light-1': { who: 'jakob', radio: true, text: 'Geh langsam hin. Und wenn\'s dir komisch vorkommt, dreh um.' },
  'd2-niko-0': { who: 'niko', text: 'Nicht erschrecken! Ich bin der Niko. Ich stehl nichts, ich schwör\'s!' },
  'd2-niko-1': { who: 'niko', text: 'Ich hab nur mein Handy angesteckt. Die Mama hat Nachtdienst im Spital, und ich hör nichts von ihr.' },
  'd2-niko-2': { who: 'niko', text: 'Und dann ist die grüne Lampe ausgegangen. Da hab ich schnell abgeschaltet. War das ich?' },
  'd2-niko-sorry': { who: 'niko', text: 'Das hab ich nicht gewusst. Ehrlich. Kann ich\'s wieder gutmachen?' },
  'd2-niko-help': { who: 'niko', text: 'Echt? Sag, was ich tun soll. Ich halt alles, was man halten kann.' },
  // Fehlersuche
  'd2-fix-0': { who: 'jakob', radio: true, text: 'Der Kasten braucht fast nichts. Aber ein Handy dran, das sauft wie eine Kuh.' },
  'd2-fix-1': { who: 'jakob', radio: true, text: 'Schau auf Gertis Zettel. Und immer der Reihe nach.' },
  'd2-fix-antenna': { who: 'jakob', radio: true, text: 'Halt, zuerst die Antenne! Ohne die kann der Sender kaputtgehen.' },
  // Alles piepst
  'd2-live-0': { who: 'jakob', radio: true, text: 'Grün! Da herunten schreiben alle auf einmal. Wie am Christtag!' },
  'd2-niko-mama': { who: 'niko', text: 'Ihr geht\'s gut! Und sie schimpft schon wieder. Dann geht\'s ihr wirklich gut.' },
  // Alles gratis
  'd2-end-sky': { who: 'niko', text: 'Schau, der Himmel. Da rot und da drüben schwarz. Da kommt was, sagt die Oma immer.' },
  'd2-end-dark': { who: 'niko', text: 'Schau, der Himmel. Heut wird\'s gar nicht richtig hell. Da kommt noch was, sagt die Oma immer.' },
  'd2-end-rumour': { who: 'air2', radio: true, text: 'Leute, beim Supermarkt gibt\'s alles gratis! Weitersagen!' },
  'd2-end-run': { who: 'niko', text: 'Gratis? Das muss ich den anderen sagen!' },
  'd2-end-heard': { who: 'niko', text: 'Na, der im Funk! Hast ja selber gehört!' },
  'd2-end-0': { who: 'jakob', radio: true, text: 'Funkbrücke 7? Bei uns rennen grad die Ersten zur Tür hinaus. Was ist da los?' },
  'd2-end-1': { who: 'jakob', radio: true, text: 'Und du ... der Generator hat grad gehustet. Komm bitte herunter.' },
};
export type SayId = keyof typeof SAY;

export const JAKOB_AIR = 'Jakob, über Funk', PETEK_AIR = 'Herr Petek, über Funk';

const URGENCY: Option[] = [{ id: 'normal', label: 'Normal, im Lauf des Tages' }, { id: 'dringend', label: 'Dringend, so schnell wie möglich' }];
/** The two messages of the morning. */
export const REQUESTS: Record<'water' | 'diesel', PlainCase> = {
  water: {
    title: 'Trinkwasser für den Sonnwendhof', each: 'Personen', priority: 1, vehicle: 'car', arrive: '', result: '', helped: 12,
    arrives: { how: 'radio', from: 'sonnwendhof' }, dialogs: { ask: 'water', sent: 'waterSent' },
    write: ['Ich schreib es auf, Herr Petek.', 'Ich schreib es auf, Herr Petek.'],
    answer: { who: 'stock', what: 'wasser', where: 'dritter', count: 12, urgency: 'dringend' },
    options: {
      who: [{ id: 'petek', label: 'Herr Petek' }, { id: 'stock', label: 'Bewohner im dritten Stock' }, { id: 'haus', label: 'Das ganze Haus' }],
      what: [{ id: 'wasser', label: 'Trinkwasser' }, { id: 'loesch', label: 'Löschwasser' }, { id: 'pumpe', label: 'Eine neue Pumpe' }],
      where: [{ id: 'leuchtturm', label: 'Leuchtturm Mitte' }, { id: 'keller', label: 'Sonnwendhof, Keller' }, { id: 'dritter', label: 'Sonnwendhof, dritter Stock' }],
      urgency: URGENCY,
    },
    slip: { field: 'count', label: '20' },
    facts: ['Sonnwendhof, dritter Stock: kein Wasser, die Pumpe hat keinen Strom', '12 Leute, die meisten über siebzig', 'Sie brauchen Trinkwasser, und zwar bald'],
    questions: [
      { id: 'stairs', label: 'Können sie nicht herunterkommen?', fact: 'Der Lift steht, die Stiege schaffen sie nicht', lines: ['d2-water-stairs'] },
      { id: 'left', label: 'Was haben sie noch?', fact: 'Vier Flaschen für alle', lines: ['d2-water-left'] },
    ],
  },
  diesel: {
    title: 'Diesel für den Leuchtturm', each: 'Personen', priority: 1, vehicle: 'car', arrive: '', result: '', helped: 43,
    arrives: { how: 'radio', from: 'leuchtturm' }, dialogs: { ask: 'pick', sent: 'dieselSent' }, write: ['', ''],
    answer: { who: 'haus', what: 'diesel', where: 'leuchtturm', count: 43, urgency: 'normal' },
    options: { who: [{ id: 'haus', label: 'Leuchtturm Mitte' }], what: [{ id: 'diesel', label: 'Diesel, reicht nur mehr ein paar Stunden' }], where: [{ id: 'leuchtturm', label: 'Leuchtturm Mitte' }], urgency: [{ id: 'normal', label: 'Bitte Nachschub einplanen' }] },
    questions: [],
  },
};
/** What stands on a message that is already written when it reaches the player. */
export const WRITTEN: Partial<Record<FieldId, string>> = Object.fromEntries(Object.entries(REQUESTS.diesel.answer).map(([k, v]) => [k, String(v)]));

/** lines: names of SAY, or a text that is only read. choices without `do` of their own are put in by day2.ts where `pick` stands. */
export const DIALOGS: Record<string, Talk<Day2Action>> = {
  wake: {
    speaker: 'Gerti', role: 'helper', lines: ['d2-wake-0', 'd2-wake-new', 'd2-wake-1', 'd2-wake-2'],
    choices: [{ id: 'alone', label: 'Ich? Ganz allein?', do: 'wakeAlone' }, { id: 'ok', label: 'Leg dich hin. Ich mach das.', do: 'wakeOk' }],
  },
  wakeAlone: { speaker: 'Gerti', role: 'helper', lines: ['d2-wake-alone', 'd2-wake-3'], choices: [{ id: 'ok', label: 'Schlaf gut, Gerti.', do: 'note' }] },
  wakeOk: { speaker: 'Gerti', role: 'helper', lines: ['d2-wake-ok', 'd2-wake-3'], choices: [{ id: 'ok', label: 'Schlaf gut, Gerti.', do: 'note' }] },
  note: {
    speaker: 'Gertis Zettel', role: 'notice', lines: ['note'],
    choices: [{ id: 'ok', label: 'Einstecken', do: 'awake' }],
  },
  learn: {
    speaker: 'Jakob', role: 'helper', lines: ['d2-learn-0', 'd2-learn-1'],
    choices: [{ id: 'try', label: 'Probieren wir es.', do: 'practise' }, { id: 'skip', label: 'Kenn ich schon.', do: 'learned' }],
  },
  heard: { speaker: JAKOB_AIR, role: 'helper', lines: ['d2-learn-2'], choices: [{ id: 'ok', label: 'Geht ja ganz leicht.', do: 'more' }] },
  learnMore: { speaker: 'Jakob', role: 'helper', lines: ['d2-learn-3', 'd2-learn-4'], choices: [{ id: 'ok', label: 'Verstanden. Was liegt an?', do: 'learned' }] },
  desk: { speaker: 'Jakob', role: 'helper', lines: ['d2-desk-0', 'd2-desk-1'], choices: [{ id: 'ok', label: 'Funkbrücke 7 hört.', do: 'petek' }] },
  water: { speaker: PETEK_AIR, role: 'radio-call', air: 'sonnwendhof', say: 'd2d-petek', lines: ['d2-water-0', 'd2-water-new', 'd2-water-1', 'd2-water-2'], hub: 'water' },
  pick: {
    speaker: 'Jakob', role: 'helper', lines: ['d2-pick-0', 'd2-pick-1', 'd2-pick-vera', 'd2-pick-ham', 'd2-pick-2'],
    choices: [{ id: 'water', label: 'Zuerst das Wasser. Der Node bleibt noch still.', do: 'pickWater' }, { id: 'node', label: 'Zuerst der Node. Herr Petek muss warten.', do: 'pickNode' }],
  },
  pickWater: { speaker: 'Jakob', role: 'helper', lines: ['d2-pick-water'], choices: [{ id: 'ok', label: 'Ich ruf die Leitstelle.', do: 'report' }] },
  pickNode: { speaker: 'Jakob', role: 'helper', lines: ['d2-pick-node'], choices: [{ id: 'ok', label: 'Herr Petek, Sie müssen noch ein bissl warten.', do: 'tellPetek' }] },
  waterWait: { speaker: PETEK_AIR, role: 'radio-call', lines: ['d2-water-wait'], choices: [{ id: 'ok', label: 'Ich beeil mich, versprochen.', do: 'pack' }] },
  relay: { speaker: 'Jakob', role: 'helper', lines: ['Die Vera steht schon oben am Parkhausdach. Sie hört dich und die Leitstelle.'], choices: [{ id: 'ok', label: 'Danke, Vera. Ich sende.', do: 'relayOn' }] },
  relayAir: { speaker: JAKOB_AIR, role: 'helper', lines: ['Die Leitstelle sucht dich und kommt nicht durch. Die Vera steht am Parkhausdach und gibt weiter.'], choices: [{ id: 'ok', label: 'Danke, Vera. Ich höre.', do: 'relayOn' }] },
  waterSent: { speaker: 'Leitstelle', role: 'dispatch', lines: ['d2-water-sent'], choices: [{ id: 'ok', label: 'Danke, ich sag es Herrn Petek.', do: 'waterDone' }] },
  missedSlip: { speaker: JAKOB_AIR, role: 'helper', lines: ['d2-slip'], choices: [{ id: 'ok', label: 'Ich schau noch einmal.', do: 'close' }] },
  waterThanks: { speaker: PETEK_AIR, role: 'radio-call', lines: ['d2-water-thanks'], choices: [{ id: 'ok', label: 'Das merk ich mir.', do: 'pack' }] },
  waterLate: { speaker: PETEK_AIR, role: 'radio-call', lines: ['d2-water-late'], choices: [{ id: 'ok', label: 'Schon vergessen. Rasten Sie sich aus.', do: 'close' }] },
  pack: { speaker: 'Jakob', role: 'helper', lines: ['d2-pack-winter', 'd2-pack-summer'], choices: [{ id: 'go', label: 'Bis später. Ich geh los.', do: 'leave' }] },
  path: {
    speaker: 'Der Weg zum Föhrenkogel', role: 'notice', lines: ['Zu Fuß sind es gut 700 Meter durch die Siedlung und den Wald hinauf.'],
    choices: [{ id: 'skip', label: 'Weg abkürzen', do: 'skipWay' }, { id: 'walk', label: 'Den ganzen Weg gehen (1 bis 2 Minuten länger)', do: 'close' }],
  },
  niko: {
    speaker: 'Niko', role: 'resident', lines: ['d2-niko-0', 'd2-niko-1', 'd2-niko-2'],
    choices: [{ id: 'stern', label: 'Ja. Und die halbe Stadt hat auf diesen Kasten gewartet.', do: 'stern' }, { id: 'kind', label: 'Ja. Da, trink einen Schluck. Und dann hilfst mir.', do: 'kind' }],
  },
  nikoSorry: { speaker: 'Niko', role: 'resident', lines: ['d2-niko-sorry'], choices: [{ id: 'ok', label: 'Kannst du. Halt mir das Licht.', do: 'advice' }] },
  nikoHelp: { speaker: 'Niko', role: 'resident', lines: ['d2-niko-help'], choices: [{ id: 'ok', label: 'Dann halt mir das Licht.', do: 'advice' }] },
  fix: { speaker: JAKOB_AIR, role: 'helper', lines: ['d2-fix-0', 'd2-fix-1'], choices: [{ id: 'ok', label: 'Der Reihe nach. Mach ich.', do: 'repair' }] },
  box: { speaker: 'Mesh-Node am Föhrenkogel', role: 'notice', lines: [], pick: true },
  dieselSent: { speaker: 'Leitstelle', role: 'dispatch', lines: [], choices: [{ id: 'ok', label: 'Danke, verstanden.', do: 'dieselDone' }] },
  mama: { speaker: 'Niko', role: 'resident', lines: ['d2-niko-mama'], choices: [{ id: 'ok', label: 'Dann gib ihr die Taschenlampe zurück.', do: 'close' }] },
  sky: { speaker: 'Niko', role: 'resident', lines: ['d2-end-sky'], choices: [{ id: 'ok', label: 'Schön und unheimlich zugleich.', do: 'rumour' }] },
  /** Instead of `sky` in rain, snow and fog: nothing is red. */
  skyDark: { speaker: 'Niko', role: 'resident', lines: ['d2-end-dark'], choices: [{ id: 'ok', label: 'Unheimlich.', do: 'rumour' }] },
  rumour: { speaker: 'Unbekannte Stimme, über PMR', role: 'radio-call', lines: ['d2-end-rumour'], choices: [{ id: 'ok', label: 'Wer war denn das?', do: 'run' }] },
  run: {
    speaker: 'Niko', role: 'resident', lines: ['d2-end-run'],
    choices: [{ id: 'who', label: 'Wart! Wer sagt das überhaupt?', do: 'gone' }, { id: 'stay', label: 'Niko, bleib da!', do: 'gone' }],
  },
  gone: { speaker: 'Niko', role: 'resident', lines: ['d2-end-heard'], choices: [{ id: 'ok', label: 'Und weg ist er.', do: 'jakobCalls' }] },
  end: { speaker: JAKOB_AIR, role: 'helper', lines: ['d2-end-0', 'd2-end-1'], choices: [{ id: 'ok', label: 'Ich komm.', do: 'pause' }] },
};
/** Answer of the dispatch centre to the diesel message, by what went out first. */
export const DIESEL = { water: 'Der Krisenstab hat die erste Runde schon eingeteilt. Leuchtturm Mitte ist in der zweiten.', node: 'Der Krisenstab hat es. Leuchtturm Mitte ist in der ersten Runde für Diesel.' };

/** Looking at the node and working on it, see repair.ts. */
export const BOX = {
  ask: 'Wo schaust du nach?',
  parts: { antenna: 'Antenne', battery: 'Akku', switch: 'Schalter' }, done: 'erledigt', leave: 'Einen Schritt zurück',
  found: {
    snow: 'Unter dem Schnee: Die Antenne wackelt. Der Wind hat sie losgedreht.', antenna: 'Die Antenne wackelt. Der Wind hat sie losgedreht.', battery: 'Leer. Das Handy hat ihn ausgetrunken.', switch: 'Aus. So hat ihn Niko gelassen.',
    antennaOk: 'Die Antenne sitzt fest.', batteryOk: 'Der neue Akku ist voll.', dead: 'Du schaltest ein. Nichts. Kein Strom, kein Licht.',
  },
  jobs: { snow: 'Schnee abklopfen', antenna: 'Antenne festschrauben', battery: 'Akku tauschen', on: 'Node einschalten' },
  look: 'Node anschauen',
  hint: { antenna: 'Gertis Zettel: „1. Antenne fest?“', battery: 'Gertis Zettel: „2. Akku voll?“', on: 'Gertis Zettel: „3. Dann erst einschalten.“' },
  link: 'Die Lampe ist gelb. Niko hält die Luft an.',
};
/** Texts that pass by on the mesh device, only read. */
export const MESH = {
  town: ['„Oma, wir sind bei der Tante. Alle gesund.“', '„Wer hat eine Katze gesehen? Grau, beleidigt.“'], everybody: 'An alle, über Mesh',
  mama: '„An Niko, vom Spital: Mir geht\'s gut, war nur viel los. Und wo ist meine Taschenlampe? Mama“', hospital: 'Vom Spital, über Mesh',
};
export const LIGHT = { speaker: 'Du', text: '„Jakob, da oben ist ein weißes Licht.“' };
export const GOALS = {
  wake: 'Wach auf', lesson: 'Hör zu, was Jakob dir zeigt', press: 'Halt die Sprechtaste und sag etwas', desk: 'Geh zu Jakob', write: 'Schreib die Meldung', pick: 'Entscheide: Wasser oder Node?', call: 'Ruf die Leitstelle: {0}', voice: 'Nimm das PMR-Gerät und ruf die Leitstelle: {0}', back: 'Die Leitstelle sucht dich. Stell auf 2 Meter', ham: 'Nimm 2 Meter und ruf die Leitstelle: {0}', stay: 'Bleib am Funk',
  way: 'Bring den Akku auf den Föhrenkogel', light: 'Schau nach, wer da oben ist', repair: 'Find heraus, warum der Node still ist', job: 'Beim Node: {0}', link: 'Warte auf die grüne Lampe', diesel: 'Nimm das Mesh-Gerät und schick Jakobs Nachricht', live: 'Bleib beim Niko', sunrise: 'Schau über die Stadt', pause: 'Geh zu Jakob', target: 'Node', jakob: 'Jakob',
};
/** Said by people in the yard, only read. yesterday: the first person of day one, by case; anybody: everyone else who was helped. again: the second time. */
/** Over the black picture before the morning. */
export const WAKE_UP = 'Tag 2, früh am Morgen';
/** Over the black picture between two sections of the day. */
export const TITLES = { midday: 'Tag 2, Vormittag', afternoon: 'Tag 2, Nachmittag', evening: 'Tag 2, Abend' };
export const TALK_TO = 'Mit Jakob sprechen', SPEAK_TO = 'Ansprechen';
export const YARD: Record<string, { name: string; text: string; again?: string }> = {
  police1: { name: 'Frau Kofler, Polizei', text: 'Kofler, Polizei. Sie sind vom Funk? Na gut. Ich hab selber ein Funkgerät.', again: 'Beim Elektrohändler sind Batterien weg. Auf der Budel liegt ein Zettel: Zahl ich, wenn wieder Strom ist. Mit Telefonnummer.' },
  helper1: { name: 'Helfer beim Tee', text: 'Guten Morgen! Der Tee ist von gestern. Ich sag Eistee dazu.' },
  f1: { name: 'Nachbar', text: 'Ich hab auf einem Sessel geschlafen. Jetzt weiß ich, wo überall Knochen sind.' },
  q2: { name: 'Frau aus der Siedlung', text: 'Ich bin zu Fuß da, quer durch die Stadt. Auf meine Nachricht ist die ganze Nacht nichts gekommen.' },
};
export const YESTERDAY = {
  insulin: { name: 'Frau Moser', text: 'Der Papa schläft. Und schnarcht. So ein schönes Geräusch hab ich noch nie gehört.' },
  anybody: { text: 'Guten Morgen! Gestern haben Sie uns geholfen. Heut helf ich da mit, ich kann Suppe.' },
  new: { name: 'Frau vor dem Leuchtturm', text: 'Neu am Funk? Ich bin auch erst seit gestern da. Die Suppe ist gut.' },
};
