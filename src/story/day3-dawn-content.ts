// Day three, section 1, early morning, "Es leuchtet": all texts, no logic (that is in day3-dawn.ts). docs/day3/script.md tells the scenes in order.
// At the top level only plain values: no spread, no property of another object, no call. Otherwise the normal build keeps the texts (docs/day3/technical-plan.md). A callsign is read in a getter, when it is needed.
import { CALLS } from '../radio/callsigns.ts';
import type { ByHeating, Line3 } from './day3-section.ts';
import type { NightReason } from './night-reason.ts';
import type { BySeason } from '../core/climate.ts';
import type { DawnAction3, DawnCall, DawnCard, DawnField, DawnState } from './day3-dawn.ts';
import type { Bed } from '../audio/music.ts';
import type { ModeId } from '../radio/propagation.ts';
import type { Talk } from './types.ts';

/** On the black picture before the section. */
export const TITLE = 'Tag 3, früh am Morgen';
/** The clock when the section begins, in minutes. */
export const BEGINS: BySeason<number> = { winter: 6 * 60 + 15, spring: 4 * 60 + 45, summer: 3 * 60 + 30, autumn: 5 * 60 + 50 }; // about an hour and a half before the sun, in summer a little more
export const MUSIC: Record<DawnState, Bed> = {
  'dawn-wake': ['dark', 0.14], 'dawn-glow': ['dark', 0.2], 'dawn-learn': ['hope', 0.12], 'dawn-note': ['dark', 0.16], 'dawn-sort': ['dark', 0.2], 'dawn-ask': ['dark', 0.2], 'dawn-tell': ['dark', 0.24], 'dawn-wait': ['dark', 0.16], 'dawn-later': ['dark', 0.06],
  'dawn-light': ['hope', 0.34], 'dawn-plugs': ['hope', 0.12], 'dawn-dark': ['dark', 0] /* nobody says a word */,
};
/** Every spoken line under the name of its recording. */
export const SAY: Record<string, Line3> = {
  // Kein Feuer
  'd3-up-0': { who: 'gerti', when: 'played', text: 'Wach auf! Nein, es brennt nicht. Es leuchtet.' },
  'd3-up-new': { who: 'gerti', when: 'new', text: 'Wach auf! Ich bin die Gerti, und du bist Funkbrücke 7. Seit zwei Tagen ist alles finster. Und jetzt leuchtet da was!' },
  'd3-up-1': { who: 'gerti', text: 'Da drüben im Westen, über den Dächern. Seit einer Viertelstunde schau ich hin, und es geht nicht weg.' },
  'd3-up-sun': { who: 'gerti', text: 'Im Westen? Das wär was Neues.' },
  'd3-up-fire': { who: 'gerti', text: 'Feuer flackert. Das da steht ganz still.' },
  'd3-vest': { who: 'jakob', text: 'Ja, ich hab in der Zitronenfarbenen geschlafen. Die zieh ich erst aus, wenn einmal nichts mehr passiert.' },
  // Das Kleingedruckte
  'd3-note-0': { who: 'air2', text: 'Ich hab\'s doch gesagt! Da steht es, schwarz auf weiß: „Morgen gibt es wieder Strom ...“' },
  'd3-note-1': { who: 'air2', text: '„... hoffen wir. Wann und wo, weiß derzeit niemand.“ ... Das ist aber wirklich klein gedruckt.' },
  // Gehört oder gesehen?
  'd3-sort-0': { who: 'jakob', text: 'Jede Meldung will wahr sein. Frag jeden dasselbe: Hast du das selber gesehen?' },
  'd3-eight-0': { who: 'air1', radio: true, text: 'Weitersagen: Um acht haben wir alle wieder Strom! Das weiß ich ganz sicher, von meiner Schwägerin!' },
  'd3-eight-1': { who: 'air1', radio: true, text: 'Gesehen? Nein. Sie hat\'s vom Friseur, und der hat\'s von einem mit einer Schürze. Der hat einen Zettel gehabt.' },
  'd3-note-2': { who: 'air2', text: 'Schaut mich nicht so an! „Um acht“ hab ich nie gesagt. Das ist unterwegs dazugekommen.' },
  'd3-rudi-0': { who: 'rudi', radio: true, text: 'Da ist der Milchmann! Ich bring die nächste Fuhre und steh grad oben am Pass. Drüben in Seewalden, wo ich herkomm, brennt Licht!' },
  'd3-rudi-1': { who: 'rudi', radio: true, text: 'Mit meinen eigenen zwei Augen! Straßenlampen, Fenster, und eine Tankstelle wie ein Christbaum!' },
  'd3-see-0': { who: 'seewalden', radio: true, when: 'ham', get text() { return `${CALLS.player} von ${CALLS.seewalden}. Bei uns brennt Licht! Seit einer halben Stunde, ganz ohne Ankündigung. Mehr wissen wir auch nicht. 73.`; } },
  'd3-sort-no': { who: 'jakob', text: 'Selber gesehen oder nur gehört? Das ist nicht dasselbe.' },
  // Das weiß ich nicht
  'd3-tell-true': { who: 'gerti', text: 'Weißt, was am Funk der schwerste Satz ist? „Das weiß ich nicht.“ Und du hast ihn grad gesagt.' },
  'd3-boss-1': { who: 'brandstaetter', when: 'slope', text: 'Der Hang wird heut angeschaut. Erst wenn die Fachleute Ja sagen, gehen wir hinauf. Vorher keiner, auch ich nicht.' },
  /** The same after a night in which no slope came down: spring and autumn. */ 'd3-boss-1b': { who: 'brandstaetter', when: 'road', text: 'Da oben wird heut alles angeschaut. Erst wenn die Fachleute Ja sagen, gehen wir hinauf. Vorher keiner, auch ich nicht.' },
  'd3-boss-box': { who: 'brandstaetter', text: 'Deinen Kasten bring ich mit, Paul. Der hat bis zum Schluss Dienst gemacht, das ist quasi ein Kollege.' },
  // Licht. To record d3-light-0: the whole word "dauern", the sound is cut inside it.
  'd3-light-0': { who: 'gerti', text: 'Ich leg mich jetzt hin. Das kann noch ewig dau...' },
  'd3-light-1': { who: 'niko', radio: true, text: 'Licht! Licht! Die Mama tanzt im Stiegenhaus!' },
  'd3-light-2': { who: 'petek', radio: true, text: 'Der Lift geht wieder! Ploner, steig ein, wir fahren!' },
  'd3m-rudi-0': { who: 'rudi', radio: true, text: 'Da ist der Rudi. Ich steh beim Kreisverkehr im Lindenviertel. Du ... der Fisch leuchtet! Von innen! Blau!' },
  'd3m-rudi-1': { who: 'rudi', radio: true, text: 'Und die Fenster! Und die Auslagen! Und das Autohaus, mit allen Scheinwerfern! Und ... oh.' },
  'd3m-rudi-2': { who: 'rudi', radio: true, text: 'Jetzt ist er wieder finster, der Fisch.' },
};
/** Radio terms, each explained once, before the first call on that device. */
const PMR = 'PMR: kleine Funkgeräte für jeden, ein paar Straßen weit.', CB = 'CB: der Funk der Lkw-Fahrer, ein paar Kilometer weit.', HAM = 'Amateurfunk: reicht weit, braucht eine Prüfung. 73 heißt viele Grüße.', MESH = 'Mesh: Kästchen, die Texte von einem zum anderen weitergeben. So schreibt uns auch die Leitstelle. Sie schickt die Einsatzkräfte.';
const ON = 'Weiter', NEIGHBOUR = 'Nachbarin, über PMR', RUDI = 'Rudi, über CB', SEEN = 'Hast du das selber gesehen, Rudi?';

/** lines: names of SAY, or a text that is only read. pick: the three fields, see picks() in day3-dawn.ts. */
export const DIALOGS = {
  story: { speaker: 'Was bisher war', role: 'notice', lines: ['Vorgestern Abend ist überall der Strom ausgefallen, und mit ihm Telefon und Internet.', 'Im Leuchtturm Mitte gibt es Licht, Suppe und Funk. Du bist Funkbrücke 7.', 'night'], choices: [{ id: 'ok', label: ON, do: 'wake' }] },
  wake: { speaker: 'Gerti', role: 'helper', lines: ['d3-up-0', 'd3-up-new'], choices: [{ id: 'ok', label: ON, do: 'up' }] },
  glow: { speaker: 'Gerti', role: 'helper', lines: ['d3-up-1'], choices: [{ id: 'sun', label: 'Geht da die Sonne auf?', do: 'sun' }, { id: 'fire', label: 'Brennt es dort?', do: 'fire' }] },
  vest: { speaker: 'Jakob', role: 'helper', lines: ['d3-vest'], choices: [{ id: 'ok', label: ON, do: 'vest' }] },
  // the minute of radio of day two, for whoever begins here
  learn: { speaker: 'Jakob', role: 'helper', lines: ['d2-learn-0', 'd2-learn-1'], choices: [{ id: 'try', label: 'Probieren wir es.', do: 'practise' }, { id: 'skip', label: 'Kenn ich schon.', do: 'learned' }] },
  heard: { speaker: 'Jakob, über Funk', role: 'radio-call', lines: ['d2-learn-2'], choices: [{ id: 'ok', label: 'Geht ja ganz leicht.', do: 'more' }] },
  learnMore: { speaker: 'Jakob', role: 'helper', lines: ['d2-learn-3', 'd2-learn-4'], choices: [{ id: 'ok', label: 'Verstanden. Was liegt an?', do: 'learned' }] },
  note: { speaker: 'Toni', role: 'resident', lines: ['d3-note-0'], choices: [{ id: 'ok', label: 'Und was steht drunter?', do: 'note' }] },
  // the three calls and the cards
  sort: { speaker: 'Jakob', role: 'helper', lines: ['d3-sort-0'], choices: [{ id: 'ok', label: ON, do: 'sort' }] },
  eight: { speaker: NEIGHBOUR, role: 'radio-call', lines: [PMR, 'd3-eight-0'], say: 'd3d-ask', choices: [{ id: 'ask', label: 'Hat sie das selber gesehen?', do: 'askEight' }] },
  eightCard: { speaker: NEIGHBOUR, role: 'radio-call', lines: ['d3-eight-1'], pick: true },
  rudi: { speaker: RUDI, role: 'radio-call', lines: [CB, 'd3-rudi-0'], say: 'd3d-ask', choices: [{ id: 'ask', label: SEEN, do: 'askRudi' }] },
  rudiNew: { speaker: RUDI, role: 'radio-call', lines: [CB, 'd3-rudi-0', 'Rudi fährt den Tankwagen. „Milch“ heißt Diesel, weil am Funk jeder mithört.'], say: 'd3d-ask', choices: [{ id: 'ask', label: SEEN, do: 'askRudi' }] },
  rudiCard: { speaker: RUDI, role: 'radio-call', lines: ['d3-rudi-1'], pick: true },
  see: { speaker: 'Seewalden, über 2 Meter', role: 'radio-call', lines: [HAM, 'd3-see-0'], say: 'd3d-bye', choices: [{ id: 'ok', get label() { return `${CALLS.seewalden} von ${CALLS.player}. Verstanden, danke. Wir freuen uns mit euch. 73.`; }, do: 'seen' }] },
  back: { speaker: 'Jakob', role: 'helper', lines: ['d3-sort-no'], pick: true },
  backOwn: { speaker: 'Jakob', role: 'helper', lines: ['d3-sort-no', '„Selbst gesehen“ ist nur, was du mit deinen eigenen Augen gesehen hast.'], pick: true },
  answer: { speaker: 'Leitstelle, über Mesh', role: 'mesh', lines: [MESH, '„Bestätigt: Seewalden hat Strom. Es kommt ein Ort nach dem anderen dran. Auenbruck: Zeitpunkt unbekannt. Auch wir erfahren es nicht vorher.“'], choices: [{ id: 'ok', label: ON, do: 'tell' }] },
  boss: { speaker: 'Brandstätter, Feuerwehr', role: 'resident', lines: ['Paul hat etwas aufgeschrieben: „Und mein Kasten?“ Der ist gestern am Fensterbrett geblieben, oben im Stollenweg.', 'd3-boss-1', 'd3-boss-1b', 'd3-boss-box'], choices: [{ id: 'ok', label: ON, do: 'hour' }] },
  // light
  shout: { speaker: 'Du, an alle', role: 'notice', lines: ['Du hältst die Sprechtaste. Was sagst du?'], choices: [{ id: 'light', label: 'Licht! Wir haben Licht!', do: 'shout' }, { id: 'please', label: 'Bitte nicht alles auf einmal!', do: 'shout' }] },
} satisfies Record<string, Talk<DawnAction3>>;

/** What happened in the night, for whoever begins here. It has to agree with the evening of day two. */
export const LAST_NIGHT: Record<NightReason, string> = {
  avalanche: 'Gestern Abend mussten vierzehn Leute aus dem Stollenweg heraus, weil der Hang nicht mehr sicher war. Der Hang ist heruntergekommen. Alle sind da.',
  flood: 'Gestern Abend mussten vierzehn Leute aus dem Stollenweg heraus, weil der Bach immer höher gestiegen ist. In der Nacht ist er über die Straße gegangen. Alle sind da.',
  mud: 'Gestern Abend mussten vierzehn Leute aus dem Stollenweg heraus, weil der Hang nicht mehr sicher war. Der Hang ist heruntergekommen. Alle sind da.',
  gale: 'Gestern Abend mussten vierzehn Leute aus dem Stollenweg heraus, weil der Sturm immer stärker geworden ist. Jetzt liegen dort Bäume über der Straße. Alle sind da.',
};
/** The three fields on the desk, always in this order. */
export const FIELDS: Record<DawnField, string> = { own: 'Selbst gesehen', other: 'Von jemandem, der es gesehen hat', told: 'Nur weitererzählt' };
export const CARDS: Record<DawnCard | 'glow', string> = { glow: 'Heller Schein im Westen', eight: 'Um acht gibt es Strom', light: 'Licht in Seewalden' };
/** What lies on the desk, one line for each field. {0}: the field or this word, {1}: the card. */
export const DESK = { row: '{0}: {1}', fresh: 'Neue Meldung', empty: 'noch nichts' };
/** Said in passing. */
export const VOICES = { gerti: 'Gerti', toni: 'Toni', niko: 'Niko, über Funk', petek: 'Herr Petek, über Funk', rudi: 'Rudi, über CB' };
export const TEXT = {
  /** The yard asks. */ us: '„Und wir? Wann kommen wir dran?“', fish: 'Mitten im Kreisverkehr steht ein Fisch, so groß wie ein Laster.', loud: 'Niemand hört dich. Es ist viel zu laut. Es ist wunderbar.', lost: 'Es hat nicht gereicht.',
  /** On the black picture. */ yard: 'Im Hof', hour: 'Eine Stunde später', soon: 'Kurz darauf',
};
/** The cable reel at the gate. The third plug sticks. */
export const PLUGS: ByHeating<string[]> = { winter: ['Heizstrahler abstecken', 'Wasserkocher abstecken', 'Waffeleisen abstecken'], summer: ['Klimagerät abstecken', 'Wasserkocher abstecken', 'Waffeleisen abstecken'] };

export const GOALS: Record<DawnState, string> = {
  'dawn-wake': 'Wach auf', 'dawn-glow': 'Schau, was da leuchtet', 'dawn-learn': 'Lass dir von Jakob das Funkgerät zeigen', 'dawn-note': 'Schau, was Toni in der Hand hat', 'dawn-sort': 'Antworte mit der Sprechtaste und sortier die Meldungen', 'dawn-ask': 'Frag die Leitstelle über Mesh',
  'dawn-tell': 'Sag allen im Hof, was du weißt', 'dawn-wait': 'Sprich mit Kommandant Brandstätter', 'dawn-later': 'Bleib bei Gerti im Hof', 'dawn-light': 'Licht!', 'dawn-plugs': 'Zieh die Stecker heraus!', 'dawn-dark': 'Alles ist finster',
};
/** name: on the pin. go: the goal while somebody waits there. */
export const PLACES = {
  bed: { indoors: true, name: 'Gerti', go: 'Geh zu Gerti' }, yard: { indoors: false, name: 'Gerti', go: 'Geh zu Gerti in den Hof' }, jakob: { indoors: false, name: 'Jakob', go: 'Geh zu Jakob in den Hof' }, toni: { indoors: false, name: 'Toni', go: 'Geh zu Toni in den Hof' },
  desk: { indoors: true, name: 'Funktisch', go: 'Geh zu Jakob an den Funktisch' }, boss: { indoors: false, name: 'Brandstätter', go: 'Geh zu Brandstätter in den Hof' }, late: { indoors: false, name: 'Gerti', go: 'Geh zu Gerti in den Hof' }, reel: { indoors: false, name: 'Kabeltrommel', go: 'Geh zur Kabeltrommel' },
};
/** What the radio panel says while a call is the next step. calls: who is still calling, one sentence each. */
export const HINT: Record<'learn' | 'ask' | 'tell' | 'light' | 'far' | 'like', string> & { calls: Record<DawnCall, string> } = {
  learn: 'Nimm PMR, halt die Sprechtaste und ruf Jakob.', ask: 'Nimm das Mesh-Gerät und schreib der Leitstelle.', tell: 'Nimm PMR, halt die Sprechtaste und sag es allen.', light: 'Die Sprechtaste leuchtet.', far: 'Alle Rufe kommen am Funktisch an. Geh zuerst dorthin.',
  /** Whoever speaks himself: any words will do, and what he could say follows. */ like: 'Sag zum Beispiel:',
  calls: { eight: 'Auf PMR ruft jemand.', rudi: 'Auf CB ruft jemand.', see: 'Auf 2 Meter ruft jemand.' },
};
/** What the player says when he presses the key. */
export const SAYS: Record<'learn' | 'here' | 'ask' | 'tell' | 'all', string> = {
  learn: '„Jakob von Funkbrücke 7, kommen.“', here: '„Hier Funkbrücke 7. Ich höre, kommen.“', ask: 'An die Leitstelle: Licht in Seewalden. Unser Fahrer hat es selbst gesehen. Kommt der Strom auch zu uns?', tell: 'In Seewalden brennt Licht. Wann wir drankommen, weiß ich nicht.', all: '„An alle von Funkbrücke 7 …“',
};
/** Who hears the player's own words. */
export const LISTENS: Record<DawnCall | 'yard', string> = { eight: 'Die Nachbarin hört dir zu …', rudi: 'Rudi hört dir zu …', see: 'Seewalden hört dir zu …', yard: 'Alle im Hof hören dir zu …' };
/** Only when the player tells the yard himself: the sheet, and what Gerti asks when something is missing. Whoever names an hour is asked as well: nobody knows it. */
export const TELL = {
  lost: 'Gerti: „Das hat hinten keiner verstanden. Sag es noch einmal: Wo brennt Licht, und was ist mit uns?“',
  light: { label: 'Licht', text: 'In Seewalden brennt Licht.', ask: 'Gerti: „Und wo brennt jetzt Licht?“' },
  when: { label: 'Und wir', text: 'Wann wir drankommen, weiß ich nicht.', ask: 'Gerti: „Und wir? Weißt du wirklich, wann wir drankommen?“' },
};
/** With the exam, on 2 m, the callsigns belong to it. */
export const hereHam = () => `„${CALLS.seewalden} von ${CALLS.player}, Funkbrücke 7. Ich höre, kommen.“`;
/** The device of each call. */
export const DEVICE: Record<DawnCall, ModeId> = { eight: 'pmr', rudi: 'cb', see: 'vhf' };
