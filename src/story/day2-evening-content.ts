// The evening of day two: all texts, no logic (that is in day2-evening.ts and day2-list.ts). docs/day2/evening-script.md tells the scenes in order.
// People, teams, callsigns, streets and buildings are invented. Facts and law: docs/day2/facts.md. The mayor orders, the fire service carries it out, the player passes on and keeps the list.
import type { BySeason } from '../core/climate.ts';
import type { Season } from '../core/events.ts';
import { CALLS } from '../radio/callsigns.ts';
import type { EveningAction } from './day2-evening.ts';
import type { Column, House, Step } from './day2-list.ts';
import type { Line } from './day2-content.ts';
import type { Option, PlainCase, Talk } from './types.ts';

/** The clock when the evening begins, in minutes: with the exam the warning comes half an hour earlier. */
export const EVENING: BySeason<Record<'ham' | 'free', number>> = {
  winter: { ham: 17 * 60 + 5, free: 17 * 60 + 30 }, spring: { ham: 18 * 60 + 35, free: 19 * 60 }, summer: { ham: 19 * 60 + 5, free: 19 * 60 + 30 }, autumn: { ham: 17 * 60 + 45, free: 18 * 60 + 10 },
};
/** The clock is at least so far: people come through the door, it comes down in the Stollenweg, everybody goes to bed. */
export const LATER: BySeason<Record<'door' | 'quiet' | 'late', number>> = {
  winter: { door: 19 * 60 + 25, quiet: 19 * 60 + 52, late: 21 * 60 + 10 }, spring: { door: 20 * 60, quiet: 20 * 60 + 27, late: 21 * 60 + 45 },
  summer: { door: 20 * 60 + 25, quiet: 20 * 60 + 52, late: 22 * 60 + 10 }, autumn: { door: 19 * 60 + 40, quiet: 20 * 60 + 7, late: 21 * 60 + 25 },
};

/** Every spoken line under the name of its recording. when: only in these seasons; why the houses are cleared is another reason in each of them (night-reason.ts). */
export const SAY: Record<string, Omit<Line, 'when'> & { when?: Season[] }> = {
  // Die Warnung
  'd2e-warn-winter': { who: 'seewalden', radio: true, when: ['winter'], text: `${CALLS.player} von ${CALLS.seewalden}. Bei uns schneit es seit Mittag, nass und schwer. Eine Lawine ist auf die Straße abgegangen. Die Straße war gesperrt, verletzt ist niemand.` },
  'd2e-warn-spring': { who: 'seewalden', radio: true, when: ['spring'], text: `${CALLS.player} von ${CALLS.seewalden}. Bei uns schüttet es seit Mittag. Der Bach ist über die Ufer gegangen, das Wasser steht auf der Straße. Die war gesperrt, verletzt ist niemand.` },
  'd2e-warn-summer': { who: 'seewalden', radio: true, when: ['summer'], text: `${CALLS.player} von ${CALLS.seewalden}. Das Gewitter war grad bei uns. Der Hang ist abgerutscht, Schlamm und Steine liegen auf der Straße. Die war gesperrt, verletzt ist niemand.` },
  'd2e-warn-autumn': { who: 'seewalden', radio: true, when: ['autumn'], text: `${CALLS.player} von ${CALLS.seewalden}. Bei uns geht seit Mittag ein schwerer Sturm. Dächer hat es abgedeckt, Bäume liegen auf der Straße. Die war gesperrt, verletzt ist niemand.` },
  'd2e-warn-over': { who: 'seewalden', radio: true, text: 'Jetzt zieht es zu euch hinüber. Passt auf euch auf. 73.' },
  // Vierzehn
  'd2e-boss-0': { who: 'brandstaetter', text: 'Also. Das obere Ende, vier Häuser, vierzehn Leute. Wir gehen von Tür zu Tür.' },
  'd2e-boss-winter': { who: 'brandstaetter', when: ['winter', 'spring', 'autumn'], text: 'Wir räumen nicht, weil was passiert ist. Wir räumen, damit nichts passiert.' },
  'd2e-boss-summer': { who: 'brandstaetter', when: ['summer'], text: 'Jetzt haben wir noch Zeit. Wenn der Schlamm kommt, haben wir keine mehr.' },
  'd2e-boss-1': { who: 'brandstaetter', text: 'Du führst die Liste. Fertig ist einer erst, wenn er da bei euch durch die Tür geht.' },
  'd2e-kofler-0': { who: 'kofler', text: 'Ich stell mich jetzt unten an die Straße. Hinauf kommt mir keiner mehr, auch nicht wegen der Katze. Drum dürfen Sie die Hausnummern heut am Funk sagen.' },
  'd2e-gerti-0': { who: 'gerti', text: 'Und ich setz mich neben dich. Aber reden tust du.' },
  // Die Liste
  'd2e-weak': { who: 'brandstaetter', radio: true, text: 'Ich hör dich schlecht! Noch einmal, langsam!' },
  'd2e-list-11': { who: 'brandstaetter', radio: true, text: 'Nummer elf, sechs Leute, zu Fuß. Die Mutter hat heut Geburtstag. Die Torte kommt mit, da war nichts zu machen.' },
  'd2e-list-5': { who: 'brandstaetter', radio: true, text: 'Nummer fünf. Der Herr Ploner sitzt im Sessel und geht nicht. Er hat schon ärgeres Wetter gesehen, sagt er.' },
  'd2e-ploner-petek': { who: 'petek', radio: true, text: 'Ploner, alter Sturkopf! Ich komm auch hinüber, mit dem Eierlikör. Wennst nicht da bist, trink ich deinen mit!' },
  'd2e-ploner-cake': { who: 'brandstaetter', radio: true, text: 'Er fragt, was für eine. ... Nuss. ... Er hat schon einen Schuh an.' },
  'd2e-rudi-0': { who: 'rudi', radio: true, text: 'Da ist der Milchmann. Ich steh unten bei der Sperre. Eine Dame hat bei mir vorn Platz.' },
  // Dreizehn
  'd2e-count-0': { who: 'jakob', text: 'Dreizehn. Ich hab zweimal gezählt. Den Hund auch, aber extra.' },
  'd2e-count-1': { who: 'brandstaetter', radio: true, text: 'Dreizehn? Dann geh ich noch einmal hinauf. Sag mir, zu welchem Haus.' },
  'd2e-count-nine': { who: 'brandstaetter', radio: true, text: 'Neun hab ich selber zugesperrt, da ist keiner mehr. Denk nach: Wer ist nicht zu Fuß gegangen?' },
  'd2e-count-ploner': { who: 'jakob', text: 'Der Ploner? Der sitzt neben mir und erklärt mir, wie man zählt.' },
  'd2e-rudi-1': { who: 'rudi', radio: true, text: 'Ja freilich! Wir stehen schon bei euch im Hof. Sie erzählt mir nur noch die Geschichte fertig.' },
  'd2e-count-2': { who: 'jakob', text: 'Vierzehn!' },
  'd2e-boss-2': { who: 'brandstaetter', radio: true, text: 'Vierzehn. Da oben ist keiner mehr. Wir kommen heim.' },
  // Zuletzt gehört
  'd2e-silence-0': { who: 'brandstaetter', when: ['winter', 'summer'], text: 'Jetzt ist es herunten. Und keiner war dort.' },
  'd2e-silence-mild': { who: 'brandstaetter', when: ['spring', 'autumn'], text: 'Jetzt ist es passiert. Und keiner war dort.' },
  // Zwei Stunden
  'd2e-kofler-1': { who: 'kofler', text: 'In der Früh hätt ich noch gefragt, ob Sie vom Funk sind. Jetzt frag ich nicht mehr.' },
  'd2e-gerti-1': { who: 'gerti', text: 'So. Du legst dich jetzt zwei Stunden hin. Ich übernehm.' },
  'd2e-gerti-2': { who: 'gerti', text: 'Und wenn\'s brennt, weck ich zuerst die Feuerwehr. Ich weiß schon.' },
  'd2e-end-toni': { who: 'air2', radio: true, text: 'Leute! Morgen gibt\'s wieder Strom! ... Moment. Da steht noch was drunter.' },
};

/** Sentences that are only read and differ by season. */
const RAIN = 'Die Tür geht auf und zu, auf und zu. Regen weht herein, und mit ihm Leute. Jakob tippt jedem auf die Schulter und zählt.', DRIPS = 'Tee, nasse Jacken, und jemand schneidet die Torte an. Brandstätter kommt herein und tropft.';
const DEEP = 'Dann kommt es, von weit weg: ein tiefer, langer Ton. Die Häferl zittern. Die Lampe schwingt. Der Hund steht auf.';
export const SEEN: Record<string, BySeason<string>> = {
  cut: {
    winter: 'Der Schnee fällt dicht und gerade. Um die Hoflampe liegt ein weißer Schein.', spring: 'Der Regen fällt dicht und hört nicht auf. Im Hof steht das Wasser.',
    summer: 'Das Licht ist gelb und grau. Die erste Böe fährt durch den Hof.', autumn: 'Der Wind kommt vom Berg herunter. Er pfeift ums Haus, und die Bäume biegen sich.',
  },
  news: {
    winter: 'Meldung aus Seewalden: Schwerer, nasser Schnee, eine Lawine ist auf eine gesperrte Straße abgegangen. Das Wetter zieht zu Ihnen.',
    spring: 'Meldung aus Seewalden: Starkregen, ein Bach ist über die Ufer gegangen, Wasser steht auf einer gesperrten Straße. Das Wetter zieht zu Ihnen.',
    summer: 'Meldung aus Seewalden: Schweres Gewitter, ein Hang ist auf eine gesperrte Straße abgerutscht. Es zieht zu Ihnen.',
    autumn: 'Meldung aus Seewalden: Schwerer Sturm, Dächer abgedeckt, Bäume liegen auf einer gesperrten Straße. Er zieht zu Ihnen.',
  },
  order: {
    winter: 'Die Bürgermeisterin hat die Räumung des oberen Stollenwegs angeordnet. Die Lawinenkommission sagt: noch heute. Durchführung: Feuerwehr, Kommandant Brandstätter. Aufnahme: Leuchtturm Mitte.',
    spring: 'Die Bürgermeisterin hat die Räumung des oberen Stollenwegs angeordnet. Steht die Straße unter Wasser, kommt dort niemand mehr heraus. Durchführung: Feuerwehr, Kommandant Brandstätter. Aufnahme: Leuchtturm Mitte.',
    summer: 'Die Bürgermeisterin hat die Räumung des oberen Stollenwegs angeordnet, bevor das Gewitter da ist. Durchführung: Feuerwehr, Kommandant Brandstätter. Aufnahme: Leuchtturm Mitte.',
    autumn: 'Die Bürgermeisterin hat die Räumung des oberen Stollenwegs angeordnet, bevor der Sturm da ist. Dort können Bäume auf die Häuser fallen. Durchführung: Feuerwehr, Kommandant Brandstätter. Aufnahme: Leuchtturm Mitte.',
  },
  door: {
    winter: 'Die Tür geht auf und zu, auf und zu. Schnee weht herein, und mit ihm Leute. Jakob tippt jedem auf die Schulter und zählt.', spring: RAIN, summer: RAIN,
    autumn: 'Die Tür geht auf und zu, auf und zu. Wind und Regen wehen herein, und mit ihnen Leute. Jakob tippt jedem auf die Schulter und zählt.',
  },
  tea: { winter: 'Tee, nasse Mäntel, und jemand schneidet die Torte an. Brandstätter kommt herein, weiß vom Schnee.', spring: DRIPS, summer: DRIPS, autumn: DRIPS },
  /** What is heard of it in the hall. Nobody sees it, and nobody is there. */
  rumble: { winter: DEEP, spring: DEEP, summer: DEEP, autumn: 'Dann kommt es, von weit weg: ein Krachen, dann noch eines, dann viele. Die Böe ist da. Die Häferl zittern. Die Lampe schwingt. Der Hund steht auf.' },
};
export const TOLD = {
  /** The list lies ready. ham: whoever has fetched the warning himself has won time for the first door. */ sheetFree: 'Jakob steht mit dem Bleistift an der Tür. Vor dir liegt die Liste.', sheetHam: 'Jakob steht mit dem Bleistift an der Tür. Vor dir liegt die Liste. Die Warnung war früh da: Familie Lipp ist schon unterwegs.',
  /** {0}: on the list as arrived. */ count: 'Auf deiner Liste sind {0} da. Im Saal sind es 13. Es ist ganz still.',
  last: '„Fuchs, Stollenweg 9: zuletzt gehört {0}“',
  night: 'Der Saal bei Nacht. Toni schöpft Suppe, Niko und Paul reparieren eine Taschenlampe, Rudi schläft im Sitzen.', petekSeen: 'Herr Petek schenkt Herrn Ploner einen Eierlikör ein.', petekNew: 'Und der Herr da? Die Stimme kennst du: Herr Petek. Er schenkt Herrn Ploner einen Eierlikör ein.',
};

const BOSS = 'Brandstätter, Feuerwehr', BOSS_AIR = 'Brandstätter, über Funk', RUDI = 'Rudi, über CB', FIRE = 'Feuerwehr, über Mesh', FOX = 'Fuchs, über Mesh', HALL = 'Im Leuchtturm', SHEET = 'Die Liste';
export const SEEWALDEN = `Leuchtturm Seewalden, ${CALLS.seewalden}`;

const NONE: Option[] = [{ id: 'normal', label: 'Zur Kenntnis' }];
const news = (id: string, what: string): PlainCase => ({
  title: 'Unwetterwarnung aus Seewalden', each: '', priority: 1, vehicle: 'fire', arrive: '', result: '', helped: 14, arrives: { how: 'radio', from: 'seewalden' }, dialogs: { ask: 'warn', sent: 'sent' }, write: ['', ''],
  answer: { who: 'seewalden', what: id, where: 'hierher', count: 0, urgency: 'dringend' },
  options: { who: [{ id: 'seewalden', label: 'Leuchtturm Seewalden, verletzt ist niemand' }], what: [{ id, label: what }], where: [{ id: 'hierher', label: 'Zieht von Seewalden zu uns' }], urgency: [...NONE, { id: 'dringend', label: 'Dringend, noch heute Abend' }] }, questions: [],
});
/** The one message to the dispatch centre: the warning from the next valley, by season. PURE: so the bundler can leave it out of the normal game. */
export type WarningId = 'snow' | 'water' | 'mud' | 'wind';
export const WARNING: BySeason<WarningId> = { winter: 'snow', spring: 'water', summer: 'mud', autumn: 'wind' };
export const REQUESTS: Record<WarningId, PlainCase> = {
  snow: /* @__PURE__ */ news('snow', 'Schwerer, nasser Schnee, eine Lawine ist auf eine gesperrte Straße abgegangen'),
  water: /* @__PURE__ */ news('water', 'Starkregen, ein Bach steht auf einer gesperrten Straße'),
  mud: /* @__PURE__ */ news('mud', 'Schweres Gewitter, ein Hang ist auf eine gesperrte Straße abgerutscht'),
  wind: /* @__PURE__ */ news('wind', 'Schwerer Sturm, abgedeckte Dächer, Bäume auf einer gesperrten Straße'),
};

/** lines: names of SAY, SEEN or TOLD, or a text that is only read. pick: the choices come from day2-evening.ts. In the windows of STEP the list can be written on. say: the choice may be spoken, where it goes over the radio and something depends on it. */
export const DIALOGS: Record<string, Talk<EveningAction>> = {
  // with the exam the player fetches the warning himself
  warn: { speaker: `Seewalden, ${CALLS.seewalden}`, role: 'radio-call', lines: ['d2e-warn-winter', 'd2e-warn-spring', 'd2e-warn-summer', 'd2e-warn-autumn', 'd2e-warn-over'], choices: [{ id: 'ok', label: `Verstanden, danke. 73, ${CALLS.player}.`, do: 'pass' }] },
  sent: { speaker: 'Leitstelle', role: 'dispatch', lines: ['Verstanden. Wir geben es sofort der Bürgermeisterin weiter.'], choices: [{ id: 'ok', label: 'Jakob, sag es dem Kommandanten!', do: 'order' }] },
  news: { speaker: 'Leitstelle', role: 'dispatch', lines: ['news'], choices: [{ id: 'ok', label: 'Verstanden. Was heißt das für uns?', do: 'order' }] },
  order: { speaker: 'Leitstelle', role: 'dispatch', lines: ['order'], choices: [{ id: 'ok', label: 'Verstanden. Wir nehmen alle auf.', do: 'boss' }] },
  boss: { speaker: BOSS, role: 'resident', lines: ['d2e-boss-0', 'd2e-boss-winter', 'd2e-boss-summer', 'd2e-boss-1'], choices: [{ id: 'ok', label: 'Ich schreib jeden auf.', do: 'kofler' }] },
  kofler: { speaker: 'Frau Kofler', role: 'resident', lines: ['d2e-kofler-0'], choices: [{ id: 'ok', label: 'Verstanden. Nummern ja, Katze nein.', do: 'gerti' }] },
  gerti: { speaker: 'Gerti', role: 'helper', lines: ['d2e-gerti-0'], choices: [{ id: 'ok', label: 'Bleib nur da.', do: 'sheet' }] },
  sheet: { speaker: SHEET, role: 'notice', lines: ['sheet'], choices: [{ id: 'ok', label: 'Liste liegt bereit. Funkbrücke 7 hört.', do: 'first' }] },
  // the messages
  m3: { speaker: FIRE, role: 'mesh', lines: ['„Nr. 3: 4 Leute und der Hund gehen los. Der Hund zieht vorn.“'], pick: true },
  hole11: { speaker: FIRE, role: 'mesh', lines: ['„Nr. 11: … Leute, gehen los.“'], choices: [{ id: 'ok', label: 'Bitte die Zahl noch einmal.', do: 'again11' }] },
  weak: { speaker: BOSS_AIR, role: 'radio-call', lines: ['d2e-weak'], say: 'd2e-eleven', choices: [{ id: 'ok', label: 'Nummer – elf. – Wie – viele?', do: 'm11' }] },
  m11: { speaker: BOSS_AIR, role: 'radio-call', lines: ['d2e-list-11'], pick: true },
  ploner: { speaker: BOSS_AIR, role: 'radio-call', lines: ['d2e-list-5'], say: 'd2e-ploner', choices: [{ id: 'petek', label: 'Herr Petek, kennen Sie den Herrn Ploner?', do: 'plonerPetek' }, { id: 'cake', label: 'Sag ihm, wir haben ein Bett am Fenster. Und Torte.', do: 'plonerCake' }] },
  plonerPetek: { speaker: 'Herr Petek, über Funk', role: 'radio-call', lines: ['d2e-ploner-petek'], choices: [{ id: 'ok', label: 'Das hat er gehört, glaub ich.', do: 'm5' }] },
  plonerCake: { speaker: BOSS_AIR, role: 'radio-call', lines: ['d2e-ploner-cake'], choices: [{ id: 'ok', label: 'Wir heben ihm ein Stück auf.', do: 'm5' }] },
  m5: { speaker: FIRE, role: 'mesh', lines: ['„Nr. 5: 1 Person geht los. Den Sessel hat er zugesperrt.“'], pick: true },
  hole9: { speaker: FIRE, role: 'mesh', lines: ['„Nr. 9: … Leute heraus. Frau R… kann nicht …“'], choices: [{ id: 'ok', label: 'Die Zahl bitte noch einmal.', do: 'm9' }] },
  m9: { speaker: FIRE, role: 'mesh', lines: ['„Nr. 9: 3 Leute heraus. Frau Resch kann nicht so weit gehen.“'], pick: true },
  rudi: { speaker: RUDI, role: 'radio-call', lines: ['d2e-rudi-0'], choices: [{ id: 'ok', label: 'Danke, Rudi. Fahr vorsichtig.', do: 'door' }] },
  fox: { speaker: FOX, role: 'mesh', lines: ['„Hier Fuchs. Wir gehen jetzt. Mein Kasten bleibt am Fensterbrett. Der passt aufs Haus auf.“'], choices: [{ id: 'ok', label: 'Guter Platz, Fuchs. Komm zu uns.', do: 'nine' }] },
  // they come in
  door: { speaker: HALL, role: 'notice', lines: ['door'], choices: [{ id: 'ok', label: 'Wer durch die Tür geht, ist da.', do: 'in1' }] },
  in1: { speaker: HALL, role: 'notice', lines: ['Zuerst ein Hund. Hinter ihm Familie Lipp mit Laternen. Dann Familie Hirt, sechs Leute und eine Torte, zugedeckt mit einer Jacke.'], pick: true },
  in2: { speaker: HALL, role: 'notice', lines: ['Herr Ploner kommt herein und sucht das Bett am Fenster. Und da ist die Nr. 9: Paul an der Hand seiner Mama.'], pick: true },
  thirteen: { speaker: 'Jakob', role: 'helper', lines: ['d2e-count-0'], choices: [{ id: 'ok', label: 'Dreizehn? Es müssen vierzehn sein.', do: 'whichHouse' }] },
  whichHouse: { speaker: BOSS_AIR, role: 'radio-call', lines: ['d2e-count-1'], choices: [{ id: 'ok', label: 'Moment. Ich schau auf die Liste.', do: 'who' }] },
  who: { speaker: SHEET, role: 'notice', lines: ['count'], pick: true, say: 'd2e-who' },
  nine: { speaker: BOSS_AIR, role: 'radio-call', lines: ['d2e-count-nine'], choices: [{ id: 'ok', label: 'Nicht zu Fuß …', do: 'who' }] },
  notPloner: { speaker: 'Jakob', role: 'helper', lines: ['d2e-count-ploner'], choices: [{ id: 'ok', label: 'Dann fehlt wer anderer.', do: 'who' }] },
  rudiHere: { speaker: RUDI, role: 'radio-call', lines: ['d2e-rudi-1'], choices: [{ id: 'ok', label: 'Jakob, schau in den Hof!', do: 'fourteen' }] },
  fourteen: { speaker: 'Jakob', role: 'helper', lines: ['d2e-count-2'], say: 'd2e-all-here', choices: [{ id: 'ok', label: 'Brandstätter, es sind alle da. Vierzehn.', do: 'home' }] },
  home: { speaker: BOSS_AIR, role: 'radio-call', lines: ['d2e-boss-2'], say: 'd2e-report', choices: [{ id: 'ok', label: 'Leitstelle, von Funkbrücke 7: vierzehn von vierzehn sind da.', do: 'resch' }] },
  resch: { speaker: HALL, role: 'notice', lines: ['Alle klatschen. Frau Resch kommt an Rudis Arm herein und fragt, auf wen die vielen Leute warten.'], choices: [{ id: 'ok', label: 'Auf Sie, Frau Resch.', do: 'tea' }] },
  // the slope, the brook or the trees: only heard
  tea: { speaker: HALL, role: 'notice', lines: ['tea'], choices: [{ id: 'ok', label: 'Ein Stück Torte nehmen', do: 'rumble' }] },
  rumble: { speaker: HALL, role: 'notice', lines: ['rumble', 'Niemand sagt etwas.'], choices: [{ id: 'ok', label: 'Das Mesh-Gerät piepst.', do: 'last' }] },
  last: { speaker: 'Mesh-Gerät', role: 'mesh', lines: ['last'], choices: [{ id: 'ok', label: 'Den Text Brandstätter zeigen', do: 'silence' }] },
  silence: { speaker: BOSS, role: 'resident', lines: ['d2e-silence-0', 'd2e-silence-mild'], choices: [{ id: 'ok', label: 'Paul schaut dich an.', do: 'paul' }] },
  paul: { speaker: 'Paul, der Fuchs', role: 'resident', lines: ['„Ist mein Kasten jetzt tot?“'], choices: [{ id: 'brave', label: 'Er hat bis zum Schluss aufgepasst.', do: 'night' }, { id: 'new', label: 'Du kriegst einen neuen. Und du bist jetzt beim Funk.', do: 'night' }] },
  // the night
  night: { speaker: HALL, role: 'notice', lines: ['Bis morgen früh geht niemand hinauf.', 'night', 'petek', 'Frau Kofler legt ihr Funkgerät zum Laden auf das Pult, neben die kleinen.'], choices: [{ id: 'ok', label: 'Ist noch Suppe da?', do: 'kofler1' }] },
  kofler1: { speaker: 'Frau Kofler', role: 'resident', lines: ['d2e-kofler-1'], choices: [{ id: 'ok', label: 'Gute Nacht, Frau Kofler.', do: 'gerti1' }] },
  gerti1: { speaker: 'Gerti', role: 'helper', lines: ['d2e-gerti-1'], choices: [{ id: 'now', label: 'Ich? Jetzt schon?', do: 'gerti2' }, { id: 'wake', label: 'Weck mich nur, wenn\'s brennt.', do: 'gerti2' }] },
  gerti2: { speaker: 'Gerti', role: 'helper', lines: ['d2e-gerti-2'], choices: [{ id: 'ok', label: 'Schlafen gehen', do: 'page' }] },
  page: { speaker: 'Tag 2 ist geschafft.', role: 'notice', lines: ['Du liegst im Feldbett von heute früh, der Generator brummt. Der Strom ist noch weg. Aber alle sind da.'], choices: [{ id: 'ok', label: 'Weiterschlafen', do: 'toni' }] },
  toni: { speaker: 'Toni, ganz leise über PMR', role: 'radio-call', lines: ['d2e-end-toni'], choices: [{ id: 'ok', label: 'Was steht da drunter?', do: 'tomorrow' }] },
  tomorrow: { speaker: 'Klick.', role: 'notice', lines: ['Mehr sagt er heute nicht.'], choices: [{ id: 'ok', label: 'Zum Menü', do: 'menu' }] },
};

/** The list as it lies on the desk. note: what somebody has written beside the house. */
export const LIST = {
  title: 'Oberer Stollenweg', columns: { up: 'noch oben', way: 'unterwegs', here: 'da' } satisfies Record<Column, string>,
  houses: { h3: { name: 'Nr. 3', who: 'Familie Lipp', note: 'und ein Hund' }, h5: { name: 'Nr. 5', who: 'Herr Ploner', note: '' }, h9: { name: 'Nr. 9', who: 'Frau Resch, Paul und seine Mama', note: '' }, h11: { name: 'Nr. 11', who: 'Familie Hirt', note: '' } } satisfies Record<House, { name: string; who: string; note: string }>,
  people: '{0} Leute', person: '1 Person', all: 'Zusammen 14', /** For a screen reader: house, who, how many, column. */ cell: '{0}, {1}, {2}: {3}',
  how: 'Tipp beim Haus auf die richtige Spalte. Ändern geht immer.', done: 'Stimmt so',
  /** Gerti helps: first the house, then the column as well. */ hint: 'Gerti zeigt mit dem Bleistift auf {0}.', hint2: 'Gerti zeigt mit dem Bleistift: {0} ist „{1}“.',
};
/** Whose place is asked for at the desk, in this order. */
export const WHO = { nine: 'Nummer neun, bitte.', ploner: 'Herr Ploner fehlt!', rudi: 'Halt, bleib herunten! Frau Resch fährt mit Rudi. Kanal 9!' };
export const STEP: Record<string, Step> = { m3: 'm3', m11: 'm11', m5: 'm5', m9: 'm9', in1: 'in1', in2: 'in2' };

export const GOALS = {
  storm: 'Hör zu, was da kommt', desk: 'Geh zurück an den Funktisch', table: 'Funktisch', fetch: 'Nimm 2 Meter und antworte Seewalden', pass: 'Schick die Warnung über Mesh an die Leitstelle', order: 'Hör zu, was zu tun ist', list: 'Führ die Liste: Wer ist wo?', door: 'Zähl mit, wer hereinkommt', count: 'Finde heraus, wer fehlt', rudi: 'Nimm das CB-Gerät und ruf Rudi', quiet: 'Bleib bei den anderen', late: 'Der Tag ist fast vorbei', finish: 'Schlaf gut',
};
/** What the radio says of itself while somebody is to be called. */
export const RADIO = {
  fetch: `Auf 2 Meter ruft ${CALLS.seewalden}, über das Relais am Berg.`, rudi: 'Rudi hört auf CB, Kanal 9.', callSeewalden: `„${CALLS.seewalden} von ${CALLS.player}, Funkbrücke 7. Ich höre, kommen.“`, callRudi: '„Rudi, wo bist du? Hast du Frau Resch?“', callOther: '„Hier Funkbrücke 7, kommen.“', write: 'Du schreibst an alle: „Ist da wer?“',
  notHere: 'Da antwortet niemand.', asText: 'Die Warnung geht als Text hinaus. Nimm das Mesh-Gerät.', heard: 'Der Node hat dich gehört. Alle lesen mit.', vera: 'Vera steht am Parkhausdach und gibt weiter.',
  /** For whoever speaks himself. spell: how the callsign is spoken; sheet: what stands before the words for Rudi; again: the one question. */
  spell: 'Sag zum Beispiel: „Seewalden von Funkbrücke 7, kommen.“ Das Rufzeichen spricht man so: {0}.', sheet: 'Ruf', again: 'Auf Kanal 9 rührt sich niemand. Ruf ihn beim Namen: Rudi.', listens: 'Du lässt die Taste los und horchst …',
};

/** The page at the end of the day: what each choice has done. */
export const PAGE = {
  first: { water: 'Zuerst das Wasser: Im Sonnwendhof ist kein Kübel mehr getragen worden.', node: 'Zuerst der Node: Herr Petek hat sechs Kübel getragen. Er erwähnt es gern.' },
  niko: { kind: 'Niko ist von selber zurückgekommen.', stern: 'Niko hat sich erst nicht getraut. Du hast ihn geholt.' },
  rumour: { quick: 'Beim Supermarkt ist eine Scheibe kaputt.', slow: 'Beim Supermarkt sind drei Scheiben kaputt. Eine Oma hat Nudeln gerettet.' },
  shop: { trusts: 'Der kleine Laden ist heil. Du hast ihn nicht erwähnt.', honest: 'Im kleinen Laden ist eingebrochen worden. Es war am Funk zu hören, dass dort keiner ist. Du hast es Frau Kofler gleich gesagt.', evasive: 'Im kleinen Laden ist eingebrochen worden. Es war am Funk zu hören, dass dort keiner ist. Frau Kofler hat es auch so gewusst.' },
  light: { horn: 'Das Licht ist erst beim Hupen ausgegangen.', lantern: 'Rudi hast du bei Laternenlicht eingewiesen.' },
  nodes: { good: 'Fast jedes Haus im Westen konnte schreiben.', gaps: 'Manche Nachricht hast du zweimal gebraucht. Angekommen sind alle.' },
  leak2: 'Im Stollenweg hat eine Helferin vor leeren Häusern gestanden, weil du die Hausnummern am Funk gesagt hast.',
  ploner: { petek: 'Herr Ploner ist gekommen. Beim Eierlikör von Herrn Petek hört die Sturheit auf.', cake: 'Herr Ploner ist gekommen. Von der Torte ist nichts übrig.' },
  all: '14 Leute und ein Hund vom oberen Stollenweg schlafen im Leuchtturm.',
};
