// Day three, section 2, late morning, "Noch einmal": all texts, no logic (that is in day3-forenoon.ts). docs/day3/script.md tells the scenes in order.
// At the top level only plain values: no spread, no property of another object, no call. Otherwise the normal build keeps the texts (docs/day3/technical-plan.md).
import type { ByHeating } from './day3-section.ts';
import type { BySeason } from '../core/climate.ts';
import type { ForenoonAction3, ForenoonState } from './day3-forenoon.ts';
import type { Bed } from '../audio/music.ts';
import type { Line } from './day2-content.ts';
import type { Talk } from './types.ts';

/** On the black picture before the section. */
export const TITLE = 'Tag 3, Vormittag';
/** The clock when the section begins, in minutes. Somebody says that it is past eight, so it has to be. */
export const BEGINS: BySeason<number> = { winter: 8 * 60 + 30, spring: 8 * 60 + 30, summer: 8 * 60 + 30, autumn: 8 * 60 + 30 };
export const MUSIC: Record<ForenoonState, Bed> = {
  'forenoon-low': ['dark', 0.26], 'forenoon-why': ['dark', 0.18], 'forenoon-note': ['dark', 0.14], 'forenoon-tell': ['dark', 0.2], 'forenoon-cooker': ['dark', 0.14], 'forenoon-call': ['dark', 0.24], 'forenoon-again': ['dark', 0.3], 'forenoon-early': ['dark', 0.36],
  'forenoon-light': ['hope', 0.22], 'forenoon-send': ['hope', 0.18], 'forenoon-way': ['dark', 0.14], 'forenoon-door': ['dark', 0.14], 'forenoon-back': ['hope', 0.18], 'forenoon-cloths': ['hope', 0.34],
};
/** Every spoken line under the name of its recording. */
export const SAY: Record<string, Line> = {
  // Finsterer als vorher
  'd3m-low-0': { who: 'air2', text: 'Jetzt ist es finsterer als vorher. Geht das überhaupt?' },
  'd3m-low-1': { who: 'gerti', text: 'Ja. Weil wir\'s jetzt schon einmal gehabt haben.' },
  'd3m-lift-0': { who: 'petek', radio: true, text: 'Petek hier. Ich steh im Lift. Der Lift steht auch. Weit sind wir nicht gekommen.' },
  'd3a-lift-1': { who: 'petek', radio: true, text: 'Der Ploner ist bei mir auf Besuch, und der Eierlikör ist auch da. Lasst euch ruhig Zeit.' },
  // Das war ich
  'd3m-kofler-in': { who: 'kofler', text: 'Diese Dame wollt vom Umspannwerk zum Rathaus. Ich glaub, sie ist hier besser aufgehoben.' },
  'd3-strom-0': { who: 'stromberger', text: 'Stromberger, vom Netzbetreiber. Sagt jetzt nichts.' },
  'd3-boss-0': { who: 'brandstaetter', text: 'Ich sag nichts. Brandstätter, Feuerwehr.' },
  'd3m-why-0': { who: 'stromberger', text: 'Du hast nichts falsch gemacht. Das war ich. Die Leitung hat plötzlich Strom gehabt, und ich hab die ganze Stadt eingeschaltet, in einem Zug.' },
  'd3m-strom-3': { who: 'stromberger', text: 'Das war zu viel auf einmal. Jetzt will alles gleichzeitig laufen. Da schaltet der Schutz ab. Kaputt ist nichts.' },
  'd3m-why-1': { who: 'stromberger', text: 'Einen guten. In den Bergen fängt ein Kraftwerk ganz allein an, dann kommt Ort für Ort dazu. Nur gesagt hat ihn euch keiner.' },
  'd3m-kofler-why': { who: 'kofler', text: 'Dann sagen Sie es jetzt. Wann kommt der Strom?' },
  'd3m-why-2': { who: 'stromberger', text: 'Vielleicht in ein paar Minuten. Vielleicht erst am Abend. Ich weiß es auch erst, wenn die Leitung lebt.' },
  'd3m-why-3': { who: 'stromberger', text: 'Und dann schalt ich Viertel für Viertel. Fällt es uns noch einmal um, kommen zuerst andere dran, und ihr wartet.' },
  // Drei Sätze
  'd3-say-1': { who: 'air2', text: 'Drei Sätze merk ich mir. Beim vierten vergess ich den ersten. Das ist erforscht. An mir.' },
  'd3m-cloth': { who: 'jakob', text: 'Die Vera sagt, wer bereit ist, soll ein weißes Tuch ins Fenster hängen. Dann können auch die antworten, die kein Funkgerät haben.' },
  'd3-say-four': { who: 'air2', text: 'Den Herd in den Lift, die Lampe ins Wasser, und der Boiler darf nicht fahren. Hab ich\'s?' },
  'd3-echo-doubt': { who: 'air1', radio: true, text: 'Und das stimmt diesmal? Gestern war auch schon alles gratis.' },
  'd3-mitzi-0': { who: 'mitzi', text: 'Der Elektroherd? Der ist seit zwei Tagen aus. ... Nein. Der ist seit zwei Tagen ein.' },
  // Ein klares Ja
  'd3m-spital-0': { who: 'niko', radio: true, text: 'Spitalviertel, der Niko. Herde aus, Lampen an, Lifte stehen. Das hat die Mama kontrolliert. Bereiter geht\'s nicht!' },
  'd3m-petek-0': { who: 'petek', radio: true, text: 'Sonnwendviertel, Petek. Na ja. Passt schon.' },
  'd3m-petek-ask': { who: 'jakob', text: '„Passt schon“ ist kein Ja. Das ist ein Gefühl. Frag noch einmal.' },
  'd3m-petek-1': { who: 'petek', radio: true, text: 'Das heißt, die Frau Winkler im zweiten Stock dreht grad den Boiler auf. Frau Winkler! Aus, hab ich gesagt!' },
  'd3m-petek-2': { who: 'petek', radio: true, text: 'So. Jetzt sag ich\'s, wie sich\'s gehört: Sonnwendviertel ist bereit.' },
  'd3m-kofler-0': { who: 'kofler', radio: true, text: 'Weststadt. Schulstraße, Zirbengasse und der untere Stollenweg: bereit. Der obere bleibt weg. Dort liegt der Strommast.' },
  'd3m-kofler-poor': { who: 'kofler', radio: true, text: 'Weststadt: noch nicht bereit. Von jedem dritten Haus hör ich nichts. Ich schick die Freiwilligen klopfen.' },
  // Zu früh
  'd3m-early-0': { who: 'stromberger', radio: true, text: 'Funkbrücke 7! Die Leitung lebt! Jetzt, nicht später! Wer ist bereit?' },
  'd3m-strom-2': { who: 'stromberger', radio: true, text: 'Spitalviertel und Wasserwerk. Drei, zwei, eins.' },
  'd3m-spital-1': { who: 'niko', radio: true, text: 'Licht! In der ganzen Gasse! Und keiner schreit. Alle stehen nur da und schauen hinauf.' },
  'd3m-linden-h2': { who: 'stromberger', radio: true, text: 'Es hält. Das Lindenviertel lass ich weg, bis dort wer Ja sagt. „Keine Antwort“ war genau richtig.' },
  'd3m-linden-g2': { who: 'stromberger', radio: true, text: 'Und jetzt das Lindenviertel ... Nein. Wieder weg. Das Spital hält, Gott sei Dank. „Wird schon passen“ glaub ich dir heut nicht mehr.' },
  'd3m-hold': { who: 'stromberger', radio: true, text: 'Mehr gibt die Leitung grad nicht her. Die anderen müssen warten. Ich meld mich, und wieder ohne Vorwarnung.' },
  'd3m-toni-0': { who: 'air2', text: 'Ich? Mich kennen sie dort. Der mit dem Gratis. ... Gut. Ich les ihnen alles vor. Auch die Rückseite.' },
  'd3m-kofler-1': { who: 'kofler', radio: true, text: 'Mach ich. Aber dann steht an der großen Kreuzung keiner, und die Ampel ist finster.' },
  'd3m-toni-cross': { who: 'air2', text: 'Die Kreuzung nehm ich! Ich hab einen Schöpflöffel, der glänzt.' },
  // Eine Tür
  'd3m-jakob-1': { who: 'jakob', text: 'Geh mit, ich halt die Stellung. Und wenn wer ruft, sag ich: bitte warten. Das kann ich.' },
  'd3m-door-0': { who: 'neighbour2', text: 'Zuerst war Licht, dann war keins. Dabei hab ich nur die Sauna eingeschaltet! Auf der kleinsten Stufe!' },
  'd3m-door-1': { who: 'neighbour2', text: 'Jeder nur eine Kleinigkeit ... und alle zugleich. Oje. Ich geh und dreh sie ab.' },
  'd3m-walk-toni': { who: 'air2', text: 'Eine von vierzig. Die anderen mach ich allein. Mich lachen sie wenigstens an.' },
  'd3m-walk-kofler': { who: 'kofler', text: 'Eine von vierzig, und schon sagt der Erste: Ich war es nicht. Das kenn ich aus dem Dienst. Gehen Sie nur, ich mach weiter.' },
  // Weiße Tücher
  'd3m-gerti-0': { who: 'gerti', text: 'So, jetzt leg ich mich aber wirklich hin. Du brauchst mich ja nicht mehr. Weck mich, wenn das Licht da ist.' },
  'd3m-end-0': { who: 'stromberger', radio: true, text: 'Noch was, Funkbrücke 7. Wenn uns alles noch einmal zusammenbricht, fangen wir wieder bei null an. Ab jetzt geht\'s langsam.' },
  'd3m-end-1': { who: 'jakob', text: 'Langsam? Da draußen stehen hunderttausend Leute mit dem Finger am Schalter!' },
};
/** What stands over a line, by the voice; AIR when it comes through the radio. */
export const NAMES: Record<string, string> = { air2: 'Toni', gerti: 'Gerti', kofler: 'Frau Kofler', stromberger: 'Frau Stromberger', brandstaetter: 'Brandstätter', jakob: 'Jakob', mitzi: 'Mitzi', neighbour2: 'Nachbar im Lindenviertel' };
export const AIR: Record<string, string> = { petek: 'Herr Petek, über Funk', niko: 'Niko, über Funk', kofler: 'Frau Kofler, über Funk', stromberger: 'Frau Stromberger, über Funk' };
/** Only read, in passing. mesh: it has come as a text. */
export const TEXTS: Record<string, { text: string; speaker?: string; mesh?: true }> = {
  girl: { text: 'Ein Mädchen fragt, ob es etwas falsch gemacht hat. Es hat den Fernseher eingeschaltet.' },
  noted: { text: '„Verstanden. Feuerwehr kommt. Eierlikör notiert.“', speaker: 'Leitstelle, über Mesh', mesh: true },
  flat: { text: 'Im Umspannwerk sind nach zwei Tagen die Batterien leer. Darum muss dort jemand stehen und selbst schalten.' },
  bowl: { text: 'Der Elektroherd hängt nicht am Generator, darum ist die Platte kalt. Drauf steht eine Plastikschüssel mit Keksen. Sie hat es sehr gemütlich dort.' },
  freed: { text: '„Lift Sonnwendhof: zwei Personen befreit. Flasche leer.“', speaker: 'Leitstelle, über Mesh', mesh: true },
  static: { text: 'Rauschen. Im Lindenviertel hat niemand ein Funkgerät. Ob dort etwas angekommen ist, weiß keiner.' },
  mains: { text: 'Das Spital hängt wieder am Netz. Gerade rechtzeitig: Sein Diesel reicht nur mehr für ein paar Stunden. Im Wasserwerk laufen die Pumpen an.' },
  ladle: { text: 'Frau Kofler erklärt es ihm über Funk: Arm hoch, alle warten. Toni übt mit dem Schöpflöffel.' },
};
/** The note. fixed and last stand on it for everybody; two of the others go into the announcement. */
export const NOTE = { head: 'Frau Stromberger, hinten auf Tonis Zettel', fixed: 'Herd aus, und alles weg, was draufsteht.', last: 'Und danach eins nach dem anderen. BITTE.' };
export const SENTENCES: Record<'heat' | 'lamp' | 'lift' | 'water', ByHeating<string>> = {
  heat: { winter: 'Heizstrahler und Boiler aus.', summer: 'Klimageräte und Boiler aus.' },
  lamp: { winter: 'Eine Lampe einschalten, dann merkt ihr, wann er da ist.', summer: 'Eine Lampe einschalten, dann merkt ihr, wann er da ist.' },
  lift: { winter: 'Nicht mit dem Lift fahren.', summer: 'Nicht mit dem Lift fahren.' },
  water: { winter: 'Das erste Wasser rinnen lassen, bis es klar ist.', summer: 'Das erste Wasser rinnen lassen, bis es klar ist.' },
};
export const CHOOSE = { first: '„Herd aus“ ist fix. Such noch zwei Sätze aus', second: 'Einer noch', enough: 'Das reicht. Drei Sätze.' };
/** What goes out: the sentences between begin and cloth, so that "er" is the power, whichever two were chosen. */
/** Only when the player says the announcement himself: the names on the sheet, and what Jakob asks when something is missing. */
export const TELL = {
  lost: 'Jakob: „Das ist nicht angekommen. Sag es noch einmal, und fang mit dem Herd an.“',
  cooker: { label: 'Herd', ask: 'Jakob: „Und der Herd? Sag ihnen, der Herd muss aus sein.“' },
  heat: { label: 'Boiler', ask: { winter: 'Jakob: „Und die Heizstrahler?“', summer: 'Jakob: „Und die Klimageräte?“' } },
  lamp: { label: 'Lampe', ask: 'Jakob: „Und wie merken sie, dass der Strom da ist?“' },
  lift: { label: 'Lift', ask: 'Jakob: „Und der Lift?“' },
  water: { label: 'Wasser', ask: 'Jakob: „Und das erste Wasser?“' },
  cloth: { label: 'Tuch', text: 'Wer bereit ist, hängt ein weißes Tuch ins Fenster.', ask: 'Jakob: „Und das weiße Tuch? Wie sagen sie uns, dass sie bereit sind?“' },
};
export const CALL = { begin: '„An alle von Funkbrücke 7. Bevor der Strom kommt:', cloth: 'Und wer bereit ist, hängt ein weißes Tuch ins Fenster.“' };

const TONI = 'Toni', KOFLER = 'Frau Kofler, auf Sie hören die Leute.', PETEK_AIR = 'Herr Petek, über Funk', STROM_AIR = 'Frau Stromberger, über Funk', STROM = 'Frau Stromberger', TO_GIRL = 'Frau Stromberger, zu dem Mädchen', ASK_AGAIN = '„Passt schon“, was heißt das?', LINDEN = 'Verstanden. Lindenviertel, bitte kommen.', PLAN = 'Gibt es denn einen Plan?', HELPS = 'helper';
/** lines: names of SAY, or a text that is only read. note, chosen: put together in day3-forenoon.ts. */
export const DIALOGS = {
  talk: { speaker: 'Stimmen von draußen', role: 'notice', lines: ['„Das Umspannwerk ist explodiert.“ „Das kommt nie wieder.“ So reden sie im Hof.', '„Und acht ist es auch schon vorbei.“'], choices: [{ id: 'ok', label: 'Hat das jemand selber gesehen?', do: 'seen' }] },
  lift: { speaker: PETEK_AIR, role: 'radio-call', lines: ['Ein Lift ist ein Kasten aus Blech. Zum Glück ist die Tür einen Spalt offen geblieben.', 'd3m-lift-0', 'd3a-lift-1'], choices: [{ id: 'ok', label: 'An die Leitstelle: Zwei Personen im Lift, Sonnwendhof, Stiege 2. Wohlauf.', do: 'liftSent' }] },
  /** Instead of it for whoever speaks himself: he passes it on in his own words, see REPORT. */ liftSay: { speaker: PETEK_AIR, role: 'radio-call', lines: ['Ein Lift ist ein Kasten aus Blech. Zum Glück ist die Tür einen Spalt offen geblieben.', 'd3m-lift-0', 'd3a-lift-1'], choices: [{ id: 'ok', label: 'Verstanden. Ich geb es weiter.', do: 'passOn' }] },
  mine: { speaker: TO_GIRL, role: HELPS, lines: ['d3m-why-0', 'd3m-strom-3'], choices: [{ id: 'ok', label: PLAN, do: 'plan' }] },
  minePlug: { speaker: TO_GIRL, role: HELPS, lines: ['d3m-why-0', 'd3m-strom-3', 'Du hast noch immer den Stecker in der Hand. „Genau das“, sagt sie, „nur hunderttausendmal.“'], choices: [{ id: 'ok', label: PLAN, do: 'plan' }] },
  when: { speaker: STROM, role: HELPS, lines: ['d3m-why-2', 'd3m-why-3'], choices: [{ id: 'ok', label: 'Dann nimm das da. Es ist unser letztes Funkgerät.', do: 'lent' }] },
  choose: { speaker: 'Drei Sätze', role: 'notice', lines: ['how'], pick: true },
  enough: { speaker: 'Drei Sätze', role: 'notice', lines: ['chosen'], pick: true },
  doubt: { speaker: 'Nachbarin, über Funk', role: 'radio-call', lines: ['d3-echo-doubt'], say: 'd3m-doubt', choices: [{ id: 'ok', label: 'Diesmal hab ich selber gefragt.', do: 'trusted' }] },
  fine: { speaker: PETEK_AIR, role: 'radio-call', lines: ['d3m-petek-0'], say: 'd3m-fine', choices: [{ id: 'ready', label: 'Bereit, verstanden.', do: 'tooEasy' }, { id: 'ask', label: ASK_AGAIN, do: 'asked' }] },
  noYes: { speaker: 'Jakob', role: HELPS, lines: ['d3m-petek-ask'], say: 'd3m-fine', choices: [{ id: 'ask', label: ASK_AGAIN, do: 'askedAgain' }] },
  west: { speaker: 'Frau Kofler, über Funk', role: 'radio-call', lines: ['d3m-kofler-0'], say: 'd3m-call', choices: [{ id: 'ok', label: LINDEN, do: 'westDone' }] },
  westPoor: { speaker: 'Frau Kofler, über Funk', role: 'radio-call', lines: ['d3m-kofler-poor'], say: 'd3m-call', choices: [{ id: 'ok', label: LINDEN, do: 'westDone' }] },
  early: { speaker: STROM_AIR, role: 'radio-call', lines: ['d3m-early-0'], say: 'd3m-early', choices: [{ id: 'ok', label: 'Spitalviertel ist bereit. Sonnwendviertel ist bereit.', do: 'reported' }] },
  /** The west has answered as well, see west and westPoor. */ earlyWest: { speaker: STROM_AIR, role: 'radio-call', lines: ['d3m-early-0'], say: 'd3m-early-west', choices: [{ id: 'ok', label: 'Spitalviertel, Sonnwendviertel und Weststadt sind bereit.', do: 'reported' }] },
  linden: { speaker: STROM_AIR, role: 'radio-call', lines: ['„Und das Lindenviertel?“'], say: 'd3m-linden', choices: [{ id: 'honest', label: 'Lindenviertel: keine Antwort.', do: 'honest' }, { id: 'guess', label: 'Lindenviertel: wird schon passen.', do: 'guess' }] },
  who: { speaker: 'Lindenviertel', role: 'notice', lines: ['Jemand muss hin und es an den Türen sagen. Funkgeräte sind keine mehr da. Wer geht, nimmt das eigene mit.'], choices: [{ id: 'toni', label: 'Toni, geh du. Mit dem ganzen Zettel.', do: 'toni' }, { id: 'kofler', label: KOFLER, do: 'kofler' }] },
  along: { speaker: 'Jakob', role: HELPS, lines: ['d3m-jakob-1'], choices: [{ id: 'ok', label: 'Ins Lindenviertel', do: 'along' }] },
  sauna: { speaker: 'Nachbar im Lindenviertel', role: 'resident', lines: ['d3m-door-0'], choices: [{ id: 'all', label: 'Alle haben nur eine Kleinigkeit eingeschaltet.', do: 'sauna' }, { id: 'small', label: 'Ihre Nachbarn haben auch nur was Kleines eingeschaltet.', do: 'sauna' }] },
} satisfies Record<string, Talk<ForenoonAction3>>;
export const GOALS: Record<ForenoonState, string> = {
  'forenoon-low': 'Bleib bei den Leuten in der Halle', 'forenoon-why': 'Schau, wer da kommt', 'forenoon-note': 'Such am Funktisch zwei Sätze aus', 'forenoon-tell': 'Nimm PMR und sag es allen', 'forenoon-cooker': 'Hilf Mitzi beim Herd', 'forenoon-call': 'Hör zu, welches Viertel bereit ist', 'forenoon-again': 'Ruf das Lindenviertel noch einmal', 'forenoon-early': 'Sag Frau Stromberger, wer bereit ist',
  'forenoon-light': 'Bleib am Funk', 'forenoon-send': 'Entscheide, wer ins Lindenviertel geht', 'forenoon-way': 'Geh ins Lindenviertel', 'forenoon-door': 'Klopf an die Tür', 'forenoon-back': 'Geh zurück zum Leuchtturm', 'forenoon-cloths': 'Schau über die Dächer',
};
/** name: on the pin. go: the goal while somebody waits there. */
export const PLACES = {
  hall: { indoors: true, name: 'Halle', go: 'Geh in die Halle' }, desk: { indoors: true, name: 'Funktisch', go: 'Geh zum Funktisch' }, kitchen: { indoors: true, name: 'Mitzi', go: 'Geh zu Mitzi in die Küche' },
  door: { indoors: false, name: 'Lindenviertel', go: 'Geh zur Tür im Lindenviertel' }, yard: { indoors: false, name: 'Hof', go: 'Geh in den Hof' },
};
/** Too far away for PMR: nobody calls the player there. */
export const WEAK = 'Hier hörst du am PMR nur Rauschen. Geh näher zum Leuchtturm';
/** The talk key is the next step: what the panel says, and what the player says. The announcement itself is put together from the sentences. */
export const KEYS = { tell: 'Halt die Sprechtaste und sag die drei Sätze.', wrong: 'Nimm PMR, dort hören die Leute mit.', again: 'Ruf noch einmal, auf PMR.', linden: '„Lindenviertel von Funkbrücke 7, kommen.“', /** Whoever speaks himself: any words will do, and what he could say follows. */ like: 'Sag zum Beispiel:', silence: 'Du lässt die Taste los und horchst …' };
/** Only when the player passes on himself that Petek is stuck: what the panel says, the sheet, and what Jakob asks when something is missing. */
export const REPORT = {
  goal: 'Gib durch, wer im Lift steckt', hint: 'Halt die Sprechtaste und sag es Jakob auf PMR. Er schreibt es der Leitstelle.', wrong: 'Nimm PMR.', says: '„An die Leitstelle: Zwei Personen im Lift, Sonnwendhof, Stiege 2. Wohlauf.“',
  lost: 'Jakob: „Das hab ich nicht verstanden. Sag es noch einmal: Wie viele sind es, und wo?“',
  count: { label: 'Wer', text: 'Zwei Personen, beide wohlauf', ask: 'Jakob: „Und wie viele sind es?“' },
  lift: { label: 'Was', text: 'Stecken im Lift fest', ask: 'Jakob: „Und was ist passiert? Wo stecken sie fest?“' },
  where: { label: 'Wo', text: 'Sonnwendhof, Stiege 2', ask: 'Jakob: „Und in welchem Haus? Auf welcher Stiege?“' },
};
export const WORK = { bowl: 'Schüssel wegnehmen', knob: 'Herd abdrehen', knock: 'Klopfen' };
/** On a black picture, when the place changes or somebody comes who would be seen. */
export const CUTS = { there: 'Im Lindenviertel', opens: 'Die Tür geht auf', back: 'Zurück beim Leuchtturm', soon: 'Kurz darauf' };
/** Vera's plan with the five fields. */
export const PLAN5 = { title: 'Veras Plan', names: { spital: 'Spitalviertel', linden: 'Lindenviertel', sonnwend: 'Sonnwendviertel', west: 'Weststadt', mitte: 'Mitte' }, says: { open: 'noch offen', ready: 'bereit', fine: '„passt schon“', notYet: 'noch nicht bereit', silent: 'keine Antwort', power: 'hat Strom', cloths: 'weiße Tücher', last: 'am Generator' } };
