// The afternoon of day two: all texts and facts, no logic (that is in day2-afternoon.ts). docs/day2/afternoon-script.md tells the scenes in order.
// People, teams, callsigns, streets and buildings are invented.
import type { BySeason } from '../core/climate.ts';
import type { AfternoonAction, NikoPlace, OwnPlace, PlaceId, Teller } from './day2-afternoon.ts';
import type { Line } from './day2-content.ts';
import type { PlainCase, Talk } from './types.ts';

/** The clock at the beginning, in minutes. At the end the light goes: in winter and autumn the sun is down, in spring and summer the storm stands over the town. */
export const AFTERNOON: BySeason<number> = { winter: 15 * 60 + 20, spring: 16 * 60 + 45, summer: 17 * 60, autumn: 16 * 60 };

/** Every spoken line under the name of its recording. */
export const SAY: Record<string, Line> = {
  // Brandstätter, wirklich
  'd2a-kofler-good': { who: 'kofler', text: 'Da bin ich wieder. Kommen Sie mit. Wer am Funk vorher nachdenkt, den kann ich brauchen.' },
  'd2a-kofler-honest': { who: 'kofler', text: 'Da bin ich wieder. Kommen Sie mit. Sie haben einen Fehler gemacht und ihn gleich zugegeben. Das reicht mir.' },
  'd2a-kofler-cool': { who: 'kofler', text: 'Da bin ich wieder. Kommen Sie mit. Und bitte: Was Sie nicht sagen, kann keiner hören.' },
  'd2a-boss-0': { who: 'brandstaetter', text: 'Brandstätter, Feuerwehr. Ja, ich heiß wirklich so.' },
  'd2a-boss-1': { who: 'brandstaetter', text: 'Der Funkmast im Westen hat keinen Strom mehr. Von Gerät zu Gerät geht\'s noch, aber nicht bis zur Leitstelle.' },
  'd2a-kofler-0': { who: 'kofler', text: 'Und zwanzig Freiwillige gehen dort von Haus zu Haus. Die haben gar kein Funkgerät.' },
  'd2a-boss-ham': { who: 'brandstaetter', text: 'Darf ich da selber hineinreden? ... Nur mit Prüfung. Gut, dann sag ich\'s dir, und du gibst es weiter.' },
  'd2a-sets': { who: 'jakob', text: 'Acht Funkgeräte, alle geladen. Wer seines verliert, wäscht heut ab.' },
  // Veras zweite Karte
  'd2a-map-0': { who: 'jakob', text: 'Zwei Nodes haben wir noch. Drinnen in den Häusern im Westen kommt fast nichts an.' },
  'd2a-map-1': { who: 'niko', text: 'Einen trag ich! Dort, wo\'s steil ist. Du nimmst den anderen.' },
  'd2a-map-2': { who: 'niko', text: 'Der Hochstand im Wald, das ist es! Höher geht\'s nicht!' },
  'd2a-map-3': { who: 'jakob', text: 'Hoch ist gut. Aber schau auch, was davor steht. Und wenn\'s kracht, kommst sofort herunter, Niko!' },
  // whenever the player calls him
  'd2a-hail-0': { who: 'jakob', radio: true, text: 'Ich hör dich, klar und deutlich. Bei mir ist alles ruhig. Na ja, fast.' },
  'd2a-hail-1': { who: 'jakob', radio: true, text: 'Bin noch da. Wenn was ist, ruf ich dich.' },
  // Zwei Kästen
  'd2a-petek-glad': { who: 'petek', text: 'Kommen S\' herein! Ein Kasten fürs Fenster? Stellen S\' ihn gleich neben den Eierlikör.' },
  'd2a-petek-gruff': { who: 'petek', text: 'Sie sind das! Tragen tu ich heut nichts mehr, mein Kreuz. Aber das Fenster mach ich Ihnen auf.' },
  'd2a-niko-wood': { who: 'niko', radio: true, text: 'Ich bin ganz oben! Aber ... ich seh nur Bäume.' },
  'd2a-niko-street': { who: 'niko', radio: true, text: 'Der Kasten hängt! Eine Frau hat mir die Leiter gehalten, und ein Bub hat gesagt, wo links ist.' },
  'd2a-cover-good': { who: 'jakob', radio: true, text: 'Schau auf die Karte! Fast jedes Haus leuchtet. Die Vera hat grad getanzt.' },
  'd2a-cover-medium': { who: 'jakob', radio: true, text: 'Schön, da geht schon viel! Nur in der Zirbengasse sind noch Löcher.' },
  'd2a-cover-school': { who: 'jakob', radio: true, text: 'Schön, da geht schon viel! Nur in der Schulstraße sind noch Löcher.' },
  'd2a-cover-poor': { who: 'jakob', radio: true, text: 'Hm. Jedes dritte Haus bleibt finster. Da steht was davor.' },
  // Einer nach dem andern
  'd2a-net-0': { who: 'jakob', text: 'Jetzt reden alle auf einmal! Da muss einer sagen, wer dran ist. Mach du das.' },
  'd2a-net-kofler': { who: 'kofler', radio: true, text: 'Bei der Schule steht ein Lieferwagen quer. Die Rettung kommt nicht vorbei, und vom Fahrer fehlt jede Spur.' },
  'd2a-net-boss': { who: 'brandstaetter', radio: true, text: 'Wir stehen beim Bach, zwei Mann und eine Seilwinde. Was brauchst du?' },
  'd2a-net-toni': { who: 'air2', radio: true, text: 'Da ist der Toni. Der mit dem ... na ja, mit dem Gratis. Ich hab vierzig Suppen in der Schubkarre!' },
  'd2a-net-push': { who: 'air2', radio: true, text: 'Ich probier\'s! ... Nein. Aber jetzt ist eine Suppe verschüttet. Neununddreißig.' },
  'd2a-net-done': { who: 'brandstaetter', radio: true, text: 'Der Wagen ist weg, die Rettung ist durch. So geht das, wenn einer nach dem andern redet.' },
  'd2a-net-empty': { who: 'air2', radio: true, text: 'Und welche Häuser im Stollenweg sind leer? Dann stell ich dort keine Suppe hin.' },
  'd2a-leak-learned': { who: 'kofler', radio: true, text: 'Gut gemacht. Beim ersten Mal ist\'s ein Fehler, beim zweiten Mal wär\'s eine Gewohnheit.' },
  'd2a-leak-new': { who: 'kofler', radio: true, text: 'Das war jetzt eine Einladung für die Falschen. Ich schau, dass dort wer steht.' },
  'd2a-leak-again': { who: 'kofler', radio: true, text: 'Das haben wir heut schon einmal gehabt. Ich stell wen hin. Schon wieder.' },
  // Hut ab
  'd2a-boss-hat': { who: 'brandstaetter', radio: true, text: 'Ich hab grad mit der Leitstelle geschrieben. Mit so einem Kästchen! Hut ab. Und bei mir heißt das: Helm ab.' },
  // Wumm
  'd2a-end-winter': { who: 'brandstaetter', text: 'Wumm? ... Das ist kein Adler. Das ist der Schnee am Hang.' },
  'd2a-end-brook': { who: 'brandstaetter', text: 'Braun? Dann schüttet es oben am Berg schon ordentlich.' },
  'd2a-end-autumn': { who: 'brandstaetter', text: 'Geknackt? ... Das ist kein Adler. Da oben geht schon der Wind.' },
  'd2a-end-0': { who: 'brandstaetter', text: 'Zeig mir auf der Karte, wo der Bub wohnt.' },
};

// Plain constants for the dialogs: reading a field of an object while the file loads would keep its texts in the normal build.
const JAKOB_AIR = 'Jakob, über Funk', KOFLER_AIR = 'Frau Kofler, über Funk', BOSS_AIR = 'Brandstätter, über Funk', TONI_AIR = 'Toni, über Funk', NIKO_AIR = 'Niko, über Funk';
export const AIR = { jakob: JAKOB_AIR, kofler: KOFLER_AIR, boss: BOSS_AIR, toni: TONI_AIR, niko: NIKO_AIR };
const BOSS = 'Brandstätter, Feuerwehr', WEST = 'Stollenweg, über Mesh', FOX = 'Fuchs, über Mesh', MAP = 'Veras Karte';

/** The places on the map: the name there, what Vera has written beside it, and where the player goes. */
export const PLACES: Record<PlaceId, { name: string; note: string; way?: string; label?: string }> = {
  schuldach: { name: 'Schuldach', note: 'fest, nah, zwischen großen Häusern', way: 'Bring den Node zur Schule', label: 'Schule' },
  sonnwendhof: { name: 'Sonnwendhof', note: 'hoch, freier Blick nach Westen. Herr Petek fragen!', way: 'Bring den Node zum Sonnwendhof', label: 'Sonnwendhof' },
  bruecke: { name: 'Brücke am Bach', note: 'tief, aber die Zirbengasse liegt genau davor', way: 'Bring den Node zur Brücke am Bach', label: 'Brücke' },
  hochstand: { name: 'Hochstand', note: 'ganz oben, mitten im Wald' },
  laterne: { name: 'Straßenlaterne', note: 'mitten zwischen den Häusern, steiler Weg' },
};
export const OWN: OwnPlace[] = ['schuldach', 'sonnwendhof', 'bruecke'], NIKOS: NikoPlace[] = ['hochstand', 'laterne'];
export const CHART = {
  choice: '{0}: {1}', corner: 'Diesmal mit ALLEN Türmen. Vera.', count: '{0}: {1} von {2} Häusern', brook: 'Bach', on: 'erreicht', off: 'nicht erreicht', home: 'Hier wohnt der Fuchs', via: 'Der Kasten vom Nachbarn gibt weiter, was er schreibt',
  aria: 'Karte vom Westen der Stadt mit drei Straßen, Häusern und Plätzen für die Nodes',
  yours: 'Deiner: {0}', nikos: 'Nikos: {0}', keep: 'So lassen, die Leute warten',
};
/** Setting up the node, holding the key: the same three steps as on day one, without the gust. */
export const JOBS: { label: string; time: number; step: 'stand' | 'mast' | 'on' }[] = [{ label: 'Stativ aufstellen', time: 1.1, step: 'stand' }, { label: 'Mast hochziehen', time: 1.4, step: 'mast' }, { label: 'Node einschalten', time: 0.8, step: 'on' }];

/** The first words out of the west. They are written already, one press sends them on. */
export const REQUESTS: Record<'tablets', PlainCase> = {
  tablets: {
    title: 'Herztabletten für Frau Resch', each: 'Personen', priority: 1, vehicle: 'ambulance', arrive: '', result: '', helped: 1,
    arrives: { how: 'radio', from: 'leuchtturm' }, dialogs: { ask: 'resch', sent: 'reschSent' }, write: ['', ''],
    answer: { who: 'resch', what: 'tabletten', where: 'stollenweg', count: 1, urgency: 'dringend' },
    options: { who: [{ id: 'resch', label: 'Frau Resch, 81' }], what: [{ id: 'tabletten', label: 'Herztabletten, reichen nur mehr bis heute Abend' }], where: [{ id: 'stollenweg', label: 'Stollenweg 9' }], urgency: [{ id: 'dringend', label: 'Dringend, noch heute' }] },
    questions: [],
  },
};

/** Who can get the word, and what the player says for it. */
export const WORD: Record<Teller, string> = { kofler: 'Kofler, bitte.', boss: 'Brandstätter, bitte.', toni: 'Der mit der Suppe, bitte.' };
export const WAIT = 'Alle anderen: Pause.';
const winch = 'Brandstätter für Kofler: Bei der Schule wartet Arbeit für die Seilwinde.';

/** lines: names of SAY, or a text that is only read. Where `pick` stands, day2-afternoon.ts puts in the choices. say: the choice may be spoken, where it goes over the radio and something depends on it. */
export const DIALOGS: Record<string, Talk<AfternoonAction>> = {
  kofler: { speaker: 'Frau Kofler', role: 'resident', lines: ['d2a-kofler'], choices: [{ id: 'ok', label: 'Ich komm.', do: 'boss' }] },
  boss: { speaker: BOSS, role: 'resident', lines: ['d2a-boss-0', 'd2a-boss-1'], choices: [{ id: 'ok', label: 'Und wer ist dort?', do: 'volunteers' }] },
  volunteers: { speaker: 'Frau Kofler', role: 'resident', lines: ['d2a-kofler-0'], pick: true },
  bossHam: { speaker: BOSS, role: 'resident', lines: ['d2a-boss-ham'], choices: [{ id: 'mesh', label: 'Dann PMR für die Freiwilligen. Und Mesh für den Weg zur Leitstelle.', do: 'sets' }] },
  sets: { speaker: 'Jakob', role: 'helper', lines: ['d2a-sets'], choices: [{ id: 'ok', label: 'Und die Nodes?', do: 'map' }] },
  map0: { speaker: 'Jakob', role: 'helper', lines: ['d2a-map-0'], choices: [{ id: 'ok', label: 'Dann brauchen wir gute Plätze.', do: 'map1' }] },
  map1: { speaker: 'Niko', role: 'resident', lines: ['d2a-map-1', 'd2a-map-2'], choices: [{ id: 'ok', label: 'Jakob, was meinst du?', do: 'map3' }] },
  map3: { speaker: 'Jakob', role: 'helper', lines: ['d2a-map-3'], choices: [{ id: 'ok', label: 'Ich schau auf die Karte.', do: 'mine' }] },
  mine: { speaker: MAP, role: 'notice', lines: ['Wohin stellst du deinen Node?'], pick: true },
  nikos: { speaker: MAP, role: 'notice', lines: ['Und wohin geht der Niko?'], pick: true },
  sure: { speaker: MAP, role: 'notice', lines: ['plan'], choices: [{ id: 'go', label: 'So machen wir es.', do: 'carry' }, { id: 'again', label: 'Noch einmal wählen', do: 'mine' }] },
  path: { speaker: 'Der Weg in den Westen', role: 'notice', lines: ['Zu Fuß sind es ein paar Minuten durch die Stadt. Der Niko ist schon unterwegs.'], choices: [{ id: 'skip', label: 'Weg abkürzen', do: 'skipWay' }, { id: 'walk', label: 'Den ganzen Weg gehen', do: 'close' }] },
  schuldach: { speaker: 'Schuldach', role: 'notice', lines: ['In der Dachrinne steckt ein Fußball. Darauf steht mit Filzstift: 3B. Du wirfst ihn hinunter. Irgendwer jubelt.'], choices: [{ id: 'ok', label: 'Jetzt der Kasten.', do: 'mount' }] },
  bruecke: { speaker: 'Brücke am Bach', role: 'notice', lines: ['Unter dir rinnt der Bach über die Steine.'], choices: [{ id: 'ok', label: 'Jetzt der Kasten.', do: 'mount' }] },
  sonnwendhof: { speaker: 'Herr Petek', role: 'resident', lines: ['d2a-petek'], choices: [{ id: 'ok', label: 'Danke, Herr Petek. Es dauert nicht lang.', do: 'mount' }] },
  wait: { speaker: 'Ein paar Minuten später', role: 'notice', lines: ['Der Niko hat den weiteren Weg. Du richtest alles her und wartest, bis er dort ist.'], choices: [{ id: 'ok', label: 'Er ist dort. Los geht\'s.', do: 'waited' }] },
  fill: { speaker: MAP, role: 'notice', lines: ['Zwei grüne Lampen! Und auf der Karte geht ein Haus nach dem andern an.'], choices: [{ id: 'ok', label: 'Jakob, siehst du das?', do: 'judge' }] },
  good: { speaker: JAKOB_AIR, role: 'helper', lines: ['d2a-cover'], choices: [{ id: 'ok', label: 'Ich komm zurück.', do: 'toDesk' }] },
  medium: { speaker: JAKOB_AIR, role: 'helper', lines: ['d2a-cover'], pick: true },
  poor: { speaker: JAKOB_AIR, role: 'helper', lines: ['d2a-cover'], pick: true },
  move: { speaker: MAP, role: 'notice', lines: ['Welcher Node kommt wohin? Die Vera hilft beim Tragen.'], pick: true },
  babble: { speaker: 'Drei Stimmen auf einmal, über PMR', role: 'radio-call', lines: ['„Hier Kof… …winde… …uppe für vier… …quer!“'], choices: [{ id: 'ok', label: 'Was war denn das?', do: 'net' }] },
  net: { speaker: 'Jakob', role: 'helper', lines: ['d2a-net-0'], pick: true },
  word: { speaker: 'Funkbrücke 7, am PMR', role: 'notice', lines: ['Wer ist dran?'], pick: true, say: 'd2a-word' },
  wordKofler: { speaker: KOFLER_AIR, role: 'radio-call', lines: ['d2a-net-kofler'], choices: [{ id: 'ok', label: 'Verstanden, Kofler.', do: 'nextWord' }] },
  wordBoss: { speaker: BOSS_AIR, role: 'radio-call', lines: ['d2a-net-boss'], choices: [{ id: 'ok', label: 'Verstanden, Brandstätter.', do: 'nextWord' }] },
  wordToni: { speaker: TONI_AIR, role: 'radio-call', lines: ['d2a-net-toni'], choices: [{ id: 'ok', label: 'Verstanden, Toni.', do: 'nextWord' }] },
  whoHelps: { speaker: 'Funkbrücke 7, am PMR', role: 'notice', lines: ['Wer hilft wem?'], say: 'd2a-winch', choices: [{ id: 'boss', label: winch, do: 'netDone' }, { id: 'toni', label: 'Toni für Kofler: Kannst du den Wagen wegschieben?', do: 'push' }] },
  push: { speaker: TONI_AIR, role: 'radio-call', lines: ['d2a-net-push'], say: 'd2a-winch', choices: [{ id: 'boss', label: winch, do: 'netDone' }] },
  netDone: { speaker: BOSS_AIR, role: 'radio-call', lines: ['d2a-net-done'], choices: [{ id: 'ok', label: 'Danke, Brandstätter. Toni, bitte.', do: 'empty' }] },
  empty: { speaker: TONI_AIR, role: 'radio-call', lines: ['d2a-net-empty'], say: 'd2a-empty', choices: [{ id: 'careful', label: 'Nicht am Funk, Toni. Komm kurz her, dann zeig ich\'s dir auf der Karte.', do: 'careful' }, { id: 'told', label: 'Nummer eins und sieben. Dort ist niemand.', do: 'leaked' }] },
  gscheit: { speaker: TONI_AIR, role: 'radio-call', lines: ['„Ah. Weil da jeder mithört. Gscheit.“'], choices: [{ id: 'ok', label: 'Genau deshalb.', do: 'west' }] },
  learned: { speaker: KOFLER_AIR, role: 'radio-call', lines: ['d2a-leak-learned'], choices: [{ id: 'ok', label: 'Danke, Frau Kofler.', do: 'west' }] },
  leakNew: { speaker: KOFLER_AIR, role: 'radio-call', lines: ['d2a-leak-new'], choices: [{ id: 'ok', label: 'Das hätt ich nicht sagen sollen.', do: 'west' }] },
  leakAgain: { speaker: KOFLER_AIR, role: 'radio-call', lines: ['d2a-leak-again'], choices: [{ id: 'ok', label: 'Es tut mir leid.', do: 'west' }] },
  holes: { speaker: WEST, role: 'mesh', lines: ['„Frau R…, 81, hat ihre … nur mehr bis …“'], choices: [{ id: 'ok', label: 'Bitte noch einmal.', do: 'repeat' }] },
  resch: { speaker: WEST, role: 'mesh', lines: ['„Stollenweg 9: Frau Resch, 81, hat ihre Herztabletten nur mehr bis heute Abend. Sonst geht es uns gut.“'], choices: [{ id: 'ok', label: 'Das geb ich gleich weiter.', do: 'pass' }] },
  reschSent: { speaker: 'Leitstelle', role: 'dispatch', lines: ['Verstanden. Die Rettung bringt sie mit, sie ist schon in der Schulstraße.'], choices: [{ id: 'ok', label: 'Danke, verstanden.', do: 'fox' }] },
  fox: { speaker: FOX, role: 'mesh', lines: ['„Hier Fuchs. Ich bin 8. Mein Kasten kann SCHREIBEN! Ist der Adler bei euch?“'], choices: [{ id: 'eagle', label: 'Adler hat uns sein Funkgerät geborgt. Damit hilft er uns.', do: 'hat' }, { id: 'praise', label: 'Fuchs, hier Funkbrücke 7. Du schreibst sehr gut.', do: 'hat' }] },
  hat: { speaker: BOSS_AIR, role: 'radio-call', lines: ['d2a-boss-hat'], choices: [{ id: 'ok', label: 'Komm herein, dein Gerät braucht Strom.', do: 'toYard' }] },
  thump: { speaker: FOX, role: 'mesh', lines: ['thump'], choices: [{ id: 'ok', label: 'Brandstätter, lies das!', do: 'listens' }] },
  listens: { speaker: BOSS, role: 'resident', lines: ['d2a-end'], choices: [{ id: 'ok', label: 'Was heißt das?', do: 'finger' }] },
  finger: { speaker: BOSS, role: 'resident', lines: ['d2a-end-0'], choices: [{ id: 'ok', label: 'Dein Finger geht den Stollenweg hinauf, bis zum vorletzten Haus.', do: 'pause' }] },
};
/** What Jakob says about the map. school: the holes are in the Schulstraße. */
export const COVER = { good: 'd2a-cover-good', medium: 'd2a-cover-medium', school: 'd2a-cover-school', poor: 'd2a-cover-poor' };
export const STREETS: Record<string, string> = { stollenweg: 'Stollenweg', zirbengasse: 'Zirbengasse', schulstrasse: 'Schulstraße' };
export const TASK = { mesh: 'Dann PMR für die Freiwilligen. Und Mesh für den Weg zur Leitstelle.', ham: 'Ich komm mit Amateurfunk hinüber.' };
export const MOVE = { move: 'Einen Node umstellen', give: 'Dann sag ich, wer dran ist.' };
/** What the boy writes when the light goes, and what Brandstätter says to it: snow, the brown brook, the wind. */
const BROOK = '„Hier Fuchs. Unser Bach ist auf einmal ganz braun. Und so laut war er noch nie.“';
export const THUMP: BySeason<string> = {
  winter: '„Hier Fuchs. Hinter unserem Haus hat es WUMM gemacht. Ganz tief im Schnee. War das der Adler?“',
  spring: BROOK, summer: BROOK,
  autumn: '„Hier Fuchs. Hinter unserem Haus hat es laut geknackt. Jetzt steht ein Baum ganz schief. War das der Adler?“',
};
export const LISTENS: BySeason<string> = { winter: 'd2a-end-winter', spring: 'd2a-end-brook', summer: 'd2a-end-brook', autumn: 'd2a-end-autumn' };
export const GOALS = {
  crew: 'Sprich mit Frau Kofler', desk: 'Geh zu Jakob an den Funktisch', chart: 'Such zwei Plätze auf der Karte aus', job: 'Beim Node: {0}', link: 'Warte auf die grüne Lampe', cover: 'Schau auf die Karte', net: 'Sag, wer dran ist', mesh: 'Nimm das Mesh-Gerät und schick die Nachricht weiter', stay: 'Bleib am Funk', thump: 'Lies, was der Fuchs schreibt', dusk: 'Schau hinauf zum Hang', jakob: 'Jakob',
};
/** Over the black picture between two places. */
export const CUTS = { desk: 'Zurück am Funktisch', yard: 'Im Hof, das Licht geht' };
/** Called over the radio by somebody who stands beside him. */ export const NEAR_JAKOB = 'Jakob steht gleich daneben und winkt dir mit dem Funkgerät.';
export const NODE_LINK = 'Die Lampe ist gelb. Der Node sucht die anderen.', VERA = 'Du kommst nicht durch. Die Vera gibt deine Nachricht weiter.', REPEAT = 'Du fragst nach und wartest.';
