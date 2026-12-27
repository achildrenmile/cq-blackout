import { CALLS } from '../radio/callsigns.ts';
import * as more from './cases-content.ts';
import type { ActionName } from './day1.ts';
import type { Case, Field, Option, Snatch, Spoken, Talk } from './types.ts';
// All day-1 texts and facts. Pure data, no logic. In-game language is German.
// People, teams, callsigns, streets and buildings are invented.

export const NAMES = {
  player: 'Funkbrücke 7',
  mentor: 'Gerti, Funkbrücke 1',
  desk: 'Jakob, Leuchtturm Mitte',
  leitstelle: 'Leitstelle',
};

export const FIELDS: Field[] = [
  { id: 'who', label: 'Wer', hint: 'Wer braucht Hilfe?', ask: 'Wer braucht die Hilfe?' },
  { id: 'what', label: 'Was', hint: 'Was wird gebraucht?', ask: 'Was genau wird gebraucht?' },
  { id: 'where', label: 'Wo', hint: 'Wohin soll die Hilfe?', ask: 'Wo genau?' },
  { id: 'count', label: 'Wie viele', hint: 'Personen oder Stück', type: 'number', min: 0, max: 99, ask: 'Wie viele?' },
  { id: 'urgency', label: 'Wie dringend', hint: 'So, wie es dir gesagt wurde', ask: 'Wie dringend ist es?' },
];

const URGENCY: Option[] = [
  { id: 'normal', label: 'Normal, im Lauf der Nacht' },
  { id: 'dringend', label: 'Dringend, so schnell wie möglich' },
];

/**
 * The emergencies of the evening. The engine (day1.ts, suspense.ts) knows nothing about insulin or blankets: everything about a case stands here.
 * title, priority      in the radio panel; the higher priority goes first
 * each                 what is counted, behind "Wie viele" in the form
 * arrives.how          'person': somebody stands in front of you, always the first case. 'text': a message over mesh or radio. 'call': a stranger, first in pieces; `from` is his place in CALLERS (world/places.js)
 * dialogs              keys of DIALOGS: ask (with `hub`: the case), first (a call: before he is lost again), again, wait, soon, sent (answer of the dispatch centre)
 * goal                 words for the objective
 * answer, options      the right message and what can be chosen; slip: the mistake in the first readback, only on voice radio: a text arrives as it was sent, or not at all
 * facts, questions     notes the player has at once, and what he learns by asking. A question without `fact` is only a kind word.
 * prefilled            the text of the message is already in the form, only what is asked about is open
 * heardOnly            no notes in the form: listen and remember. They appear when the dispatch centre has to ask.
 * write                labels of the button that leads to the form: [before a question, after it]
 * call                 of a stranger: cry (on the way up), cut (where he is lost), pleas (while the player searches), window (he comes back by himself)
 * news, slow           what Gerti hears while the player climbs: before and after the message is out
 * hail                 what Gerti answers in this case when she is called: talk (before), tell (the good news is out)
 * vehicle              what drives: 'ambulance' (only the first case, it belongs to the closing scene), 'car' (comes to the Leuchtturm), 'fire' (drives off)
 * picture              what the closing scene shows, a key of TELL in closing.ts; default: the vehicle
 * arrive, result, helped  sentence of the closing scene (CLOSING), line on the end page, number of people
 * learned              what this case teaches, for the end page
 * meet, yard           for the first case: how Gerti announces the person, what the neighbour in the yard says
 * arrives.figure       for the first case: how the person looks; default: Frau Moser. arrives.brings: who sits in the ambulance at the end
 * later                for the first case: the good news comes only when all messages are out
 * order, hold, patience  for the others: words for the choice which message goes first, and what the one says who has to wait
 * seasons              only in these; default: all
 */
/** The cases of the first game on a device, in this order. Later ones are drawn, see draw.ts: a person in front of the Leuchtturm, a text, a call. */
export const CASES = ['insulin', 'blankets', 'lift'];
export const REQUESTS: Record<string, Case> = {
  insulin: {
    title: 'Insulin für Karl Moser',
    each: 'Packungen',
    priority: 2,
    arrives: { how: 'person', person: 'moser' },
    dialogs: { ask: 'moser', again: 'moserMore', wait: 'chatMoser', soon: 'chatMoserSoon', sent: 'dispatchInsulin' },
    goal: { who: 'Frau Moser', talk: 'Sprich mit Frau Moser', tell: 'Sag es Frau Moser: Der Rettungswagen kommt', comes: 'Der Rettungswagen kommt', prompts: ['Mit Frau Moser sprechen', 'Frau Moser Bescheid geben'] },
    write: ['Ich schreib gleich die Meldung.', 'Danke. Ich schreib die Meldung.'],
    news: 'Der Bub von der Nachbarin ist grad da gewesen. Der Herr Moser ist müde und hat großen Durst. Das muss die Leitstelle wissen. Sobald der Node läuft, geb ich es weiter.',
    hail: { talk: 'Ich hör dich gut! Die Frau Moser wartet vor dem Leuchtturm. Frag sie in Ruhe, was sie braucht.', tell: 'Der Wagen ist unterwegs. Sag es der Frau Moser, die wartet schon so lang.' },
    vehicle: 'ambulance',
    slow: 'Der Rettungswagen braucht länger. Überall stehen Autos, und keine Ampel geht.',
    arrive: 'arriveInsulin', result: 'Karl Moser hat sein Insulin.', helped: 1,
    answer: { who: 'karl', what: 'insulin', where: 'nebelgasse', count: 1, urgency: 'dringend' },
    options: {
      who: [{ id: 'moser', label: 'Frau Moser' }, { id: 'karl', label: 'Karl Moser, 78' }, { id: 'familie', label: 'Familie Moser' }],
      what: [{ id: 'insulin', label: 'Insulin' }, { id: 'medikamente', label: 'Irgendein Medikament' }, { id: 'transport', label: 'Fahrt nach Hause' }],
      where: [{ id: 'leuchtturm', label: 'Leuchtturm Mitte' }, { id: 'nebelgasse', label: 'Nebelgasse 14' }, { id: 'nebelgasse4', label: 'Nebelgasse 4' }],
      urgency: URGENCY,
    },
    slip: { field: 'where', label: 'Nebelgasse 41' },
    questions: [
      { id: 'who', label: 'Für wen ist es?', fact: 'Karl Moser, 78, der Vater', lines: ['Für meinen Vater. Karl Moser, achtundsiebzig ist er.', 'Er wartet daheim, die Nachbarin sitzt bei ihm.'] },
      { id: 'what', label: 'Was genau braucht er?', fact: 'Insulin, eine Packung. Die leere Schachtel mit dem Namen hat sie dabei', lines: ['Insulin, eine Packung. Die leere Schachtel hab ich mit, da steht der Name drauf.', 'Die Apotheke hat zu, und das Telefon geht ja nicht.'] },
      { id: 'where', label: 'Wo ist er?', fact: 'Nebelgasse 14', lines: ['Nebelgasse 14, im Erdgeschoß.', 'Den Schlüssel hab ich eingesteckt. Ich fahr mit, wenn mich wer mitnimmt.'] },
      { id: 'urgency', label: 'Bis wann?', fact: 'Er braucht es noch heute Abend', lines: ['Heute Abend noch. Bis morgen warten geht nicht.', 'Er sagt, es geht schon. Das sagt er immer, auch wenn es nicht geht.'] },
    ],
  },
  blankets: {
    title: 'Decken für den Leuchtturm',
    each: 'Decken insgesamt',
    priority: 1,
    arrives: { how: 'text' },
    dialogs: { ask: 'blankets', sent: 'dispatchBlankets' },
    prefilled: true,
    vehicle: 'car',
    order: 'die Decken', hold: 'Jakob soll kurz warten.',
    patience: 'Passt schon. Bis dahin rücken wir halt ein bissl zusammen.',
    write: ['Ich schick es so weiter.', 'Gut, ich schick es weiter.'],
    arrive: 'arriveBlankets', result: 'Im Leuchtturm Mitte schlafen heute alle unter warmen Decken.', helped: 0,
    answer: { who: 'gaeste', what: 'decken', where: 'leuchtturm', count: 20, urgency: 'normal' },
    options: {
      who: [{ id: 'team', label: 'Das Funkteam' }, { id: 'gaeste', label: 'Leute, die im Leuchtturm schlafen' }, { id: 'moser', label: 'Familie Moser' }],
      what: [{ id: 'betten', label: 'Betten' }, { id: 'heizung', label: 'Heizgerät' }, { id: 'decken', label: 'Decken' }],
      where: [{ id: 'leuchtturm', label: 'Leuchtturm Mitte' }, { id: 'kogel', label: 'Föhrenkogel' }, { id: 'nebelgasse', label: 'Nebelgasse 14' }],
      urgency: URGENCY,
    },
    facts: ['Leute, die heute im Leuchtturm Mitte schlafen', 'Im Lauf der Nacht reicht'],
    questions: [
      { id: 'count', label: 'Wie viele Decken braucht ihr?', fact: '20 Decken', lines: ['Ah, das hab ich vergessen! Zwanzig Decken.'] },
      { id: 'why', label: 'Habt ihr selber keine mehr?', lines: ['Die letzten sechs sind grad weg, und es kommen noch Leute.'] },
    ],
  },
  lift: {
    title: 'Lift steckt im Sonnwendhof',
    each: 'Leute',
    priority: 2,
    arrives: { how: 'call', from: 'sonnwendhof' },
    dialogs: { first: 'lift', ask: 'liftMore', sent: 'dispatchLift' },
    heardOnly: true,
    vehicle: 'fire',
    order: 'der Lift', hold: 'Herr Petek soll kurz warten.',
    patience: 'Ist gut, wir warten. Sie fangen grad noch ein Lied an.',
    write: ['Ich geb es weiter, Herr Petek.', 'Danke, Herr Petek. Ich geb es weiter.'],
    call: {
      stranger: 'Unbekannte Stimme',
      cry: ['Hallo? Ist da wer? Bitte, hört mich jemand?', 'Da sind Leute drin! Drei Leute! Hört mich denn keiner?'],
      cut: 'Im Sonnwendhof! Bei uns im Stiegenhaus, da ist der',
      pleas: ['Hören Sie mich noch? Das Gerät piepst schon.', 'Drei Leute sind drin! Hallo? Sind Sie noch da?', 'Ich geh ein Stück, vielleicht wird es besser.'],
      window: 'Jetzt steh ich beim Fenster. Hören Sie mich jetzt?',
    },
    arrive: 'arriveLift', result: 'Drei Leute sind aus dem Lift heraußen und wieder daheim.', helped: 3,
    answer: { who: 'bewohner', what: 'befreien', where: 'stiege2', count: 3, urgency: 'dringend' },
    options: {
      who: [{ id: 'bewohner', label: 'Bewohner im Lift' }, { id: 'petek', label: 'Herr Petek' }, { id: 'haus', label: 'Das ganze Haus' }],
      what: [{ id: 'strom', label: 'Strom fürs Haus' }, { id: 'befreien', label: 'Aus dem Lift befreien' }, { id: 'decken', label: 'Decken' }],
      where: [{ id: 'stiege1', label: 'Sonnwendhof, Stiege 1' }, { id: 'leuchtturm', label: 'Leuchtturm Mitte' }, { id: 'stiege2', label: 'Sonnwendhof, Stiege 2' }],
      urgency: URGENCY,
    },
    slip: { field: 'count', label: '2' },
    facts: ['Drei Bewohner stecken im Lift, niemand verletzt', 'Sonnwendhof', 'Es ist kalt drin, sie sollen so schnell wie möglich heraus'],
    questions: [
      { id: 'where', label: 'Welche Stiege?', fact: 'Stiege 2', lines: ['Stiege 2! Entschuldigung, ich bin ganz durcheinander.'] },
      { id: 'how', label: 'Wie geht es den dreien?', lines: ['Sie singen, stellen Sie sich vor! Damit die Zeit vergeht.'] },
    ],
  },
  ...more.REQUESTS,
};
/** The same case a second time with other numbers; what is said when the evening begins with somebody else; the decisions. */
export const { VARIANTS, OTHER_FIRST, CHOICES } = more;

const G = NAMES.mentor;
const PROUD = 'Schau hinunter, der Jakob blinkt dir mit dem Licht! Vorher war da ein Berg. Jetzt ist da eine Brücke, und die hast du gebaut.';

// The opening. Gerti calls into the dark, nobody has answered yet.
export const OPENING = {
  evening: 'Hunderttausend Menschen. Ein ganz normaler Abend.',
  gone: ['Kein Licht.', 'Bald kein Telefon.', 'Bald kein Internet.'],
  stars: 'So dunkel war es hier noch nie.',
  call: ['An alle, an alle. Hier ist Funkbrücke 1. Hört mich jemand?', 'Der Strom ist weg. Das Telefon ist tot. Aber der Funk geht noch.', 'Wer ein Funkgerät hat und helfen kann: Wir brauchen jetzt jeden.'],
};

// Gerti on the radio while the player already walks. By voice file.
export const ASIDES = {
  'intro-yes': 'Ja! Da ist wer! Ich hab schon geglaubt, mich hört keiner.',
  'introTask-0': 'Vor dir ist der Leuchtturm Mitte. Dort können die Leute hin, wenn sie was brauchen.',
  'intro-exercise': 'Für heut Abend war eine Übung angesetzt, drum ist im Leuchtturm schon alles aufgebaut. Jetzt ist es keine Übung mehr.', // why a whole relief centre stands there this early
  'introTask-1': 'Da wartet eine Frau Moser. Red bitte mit ihr.',
  'intro-2': 'Du bist heut zum ersten Mal dabei, gell? Passt schon. Ich bleib am Funk bei dir.',
  'mesh-exact': 'Siehst, geschrieben kommt alles genau so an, wie du es schickst. Gesagt wird aus vierzehn schnell einundvierzig.',
  'cry-heard': 'Hast das gehört? Da ruft wer! Ich versteh kein Wort. Vielleicht hörst ihn von oben besser.',
  'cry-again': 'Da ist er wieder, der Mann! Bei mir kracht es nur. Du stehst besser, such dir die Stelle, wo er klar wird.',
  'cry-heard-she': 'Hast das gehört? Da ruft eine Frau! Ich versteh kein Wort. Vielleicht hörst sie von oben besser.',
  'cry-again-she': 'Da ist sie wieder, die Frau! Bei mir kracht es nur. Du stehst besser, such dir die Stelle, wo sie klar wird.',
  wind: 'Der Wind frischt auf. Schau, dass du das Stativ gut festmachst.',
  dark: 'Was ist das? Der Leuchtturm ist finster! Jakob, was ist los bei euch?',
  'intro-ham': 'Du hast die Lizenz, gell? Dann weißt du ja, wie das geht. Ich bleib am Funk bei dir.',
  'relay-ham': 'Das Relais steht auf einem anderen Berg, zur Leitstelle kommt es nicht durch. Dein Node schon, und den darf jeder benutzen.',
};

/** The first contact: Gerti calls, first everybody, then the player, and the talk key is the answer. */
export const GREETING = {
  goal: 'Antworte am Funk: Halt die Sprechtaste',
  tune: 'Stell das Funkgerät auf PMR, dort ruft Gerti', // with any other radio in the hand: she has only PMR
  call: [OPENING.call[0], 'Funkbrücke 7 von Funkbrücke 1. Servus, hörst mich? Ich bin die Gerti.', OPENING.call[2]],
  answer: '„Funkbrücke 1 von Funkbrücke 7. Ich hör dich gut!“',
  nervous: '„Gerti? Ehrlich gesagt bin ich nervös.“',
};

// What Gerti answers when the player calls her without a message. By situation, see hailKey() in suspense.ts.
export const HAIL = {
  climb: 'Ich bin da. Geh nur weiter hinauf, mit jedem Meter wirst du klarer.',
  cry: 'Den Mann hab ich auch gehört, aber ganz zerhackt. Oben am Föhrenkogel verstehst ihn sicher besser.',
  'cry-she': 'Die Frau hab ich auch gehört, aber ganz zerhackt. Oben am Föhrenkogel verstehst sie sicher besser.',
  place: 'Such dir eine Stelle, wo es auf beide Seiten gut geht. Und mach alles ordentlich fest, da oben geht ein Wind.',
  lost: 'Geh ein paar Schritte, dorthin, wo weniger im Weg steht. Am Funk machen ein paar Meter viel aus.',
  wait: 'Bleib dran. Auch wenn du nichts hörst: In der Leitstelle arbeiten sie gerade für dich.',
  dark: 'Ich seh es auch, im Leuchtturm ist es finster! Schau bitte nach dem Aggregat.',
  again: 'Ich bin schon noch da. Das ist das Schöne am Funk, gell?',
};
// Jakob on the radio when the light in the Leuchtturm goes out and comes back.
export const NIGHT = {
  dark: 'Das Aggregat ist aus! Wir haben Taschenlampen, keiner hat Angst. Aber wir brauchen dich hier.',
  light: 'Licht! Hörst du, wie sie klatschen?',
};
// Other people on the air. Heard now and then on the device in the hand, each once a game. voice: who will speak it; without one it is only read.
// Strangers have voices of their own (air1, air2, driver1, driver2), a woman a woman's and a man a man's. On PMR, CB and mesh nobody has a callsign. high: only from the hill.
export const TRAFFIC: Record<string, Snatch[][]> = {
  pmr: [
    [{ speaker: 'Zwei Kinder, über PMR', text: '„Adler, hier Fuchs! Siehst du meine Taschenlampe?“ „Ja! Blink noch einmal!“' }],
    [{ speaker: 'Nachbarin, über PMR', text: 'Habt ihr noch Kerzen da drüben?', voice: 'air1' }, { speaker: 'Nachbar, über PMR', text: 'Eine ganze Schachtel! Ich bring dir welche hinüber.', voice: 'air2' }],
  ],
  cb: [
    [{ speaker: 'Fernfahrer, über CB', text: 'An alle auf der Straße: In der Raststation gibt es noch heißen Kaffee. Die kochen auf Gas.', voice: 'driver1' }, { speaker: 'Zweiter Fernfahrer, über CB', text: 'Gut zu wissen! Ich steh vor dem Tunnel und schlaf heut im Laster.', voice: 'driver2' }],
  ],
  mesh: [
    [{ speaker: 'An alle, über Mesh', text: '„Sind bei der Oma. Allen geht es gut. Lukas“' }],
    [{ speaker: 'Mesh', text: 'Neuer Node in Reichweite: „Südhang“, Akku 62 %.' }],
  ],
  ham: [
    [{ speaker: 'Seewalden, über 2 Meter', high: true, text: `${CALLS.hochau} von ${CALLS.seewalden}. Bei uns ist es auch finster, aber alle sind versorgt. Kommen.`, voice: 'seewalden' }, { speaker: 'Hochau, über 2 Meter', text: `${CALLS.seewalden} von ${CALLS.hochau}. Verstanden, bei uns auch. 73.`, voice: 'hochau' }],
  ],
};
/** Somebody answers once when the player calls into the CB channel. */
export const TRUCKER = { speaker: 'Fernfahrer, über CB', text: 'Servus! Ich steh mit dem Laster am Straßenrand. Helfen kann ich dir da nicht, aber gut, dass wer da ist.', voice: 'driver1' };

// choice: { id, label, do }  `do` names an action in day1.ts
export const DIALOGS: Record<string, Talk<ActionName>> = {
  intro: {
    speaker: G, role: 'mentor', air: 'gerti', // air: a call over the radio that goes into the log, and from where
    lines: [
      GREETING.call[1],
      'Seit einer guten halben Stunde ist der Strom weg. In der ganzen Stadt. Und jetzt gehen auch Telefon und Internet nicht mehr.', // left out when the opening has just told it
    ],
  },
  introNervous: { // for whoever calls her a second time before the first message, see answer() in suspense.ts
    speaker: G, role: 'mentor',
    lines: ['War ich beim ersten Mal auch. Eins nach dem andern: zuhören, aufschreiben, weitersagen.', 'Mehr ist es nicht. Und keiner macht das allein.'],
  },
  moser: {
    speaker: 'Frau Moser', role: 'resident',
    lines: ['Sind Sie vom Funk? Gott sei Dank.', 'Mein Vater braucht sein Insulin, und ich erreich niemanden.'],
    hub: 'insulin',
  },
  moserMore: { speaker: 'Frau Moser', role: 'resident', lines: ['Was müssen Sie noch wissen?'], hub: 'insulin' },
  composed: {
    speaker: G, role: 'mentor', again: [0], // again: the only lines on a later evening, when the player knows the rest
    lines: [
      'Hast alles aufgeschrieben? Dann ruf die Leitstelle. Dort sitzen heute auch Leute vom Funk, die hören auf allen unseren Geräten mit.',
      'Erst anrufen, dann auf Antwort warten, dann die Meldung. Sie lesen dir alles zurück, und du passt auf, ob es stimmt.',
      'Und am Funk hört jeder mit. Was die Hilfe zum Finden braucht, muss sein. Alles andere lass weg.',
    ],
  },
  advice: {
    speaker: G, role: 'mentor', again: [2, 3], later: [1], // later: lines told on the way up, see beats() in suspense.ts
    lines: [
      'Nur Rauschen, gell? Hab ich mir fast gedacht. Dich hör ich, du bist ja ums Eck. Aber zur Leitstelle steht der Föhrenkogel dazwischen.',
      'Die große Funkstation im Leuchtturm darf nur ein Funkamateur bedienen, und unserer ist noch unterwegs. Also helfen wir uns selber und gehen oben drüber.',
      'Im Leuchtturm steht eine Box mit Antenne und Stativ, ein Mesh-Node. Der gibt Textnachrichten weiter.',
      'Nimm ihn mit und stell ihn oben auf den Föhrenkogel. Und bleib am Funk, damit ich immer weiß, wo du bist.',
    ],
    choices: [
      { id: 'go', label: 'Ich nehm den Node und geh los.', do: 'goClimb' },
      { id: 'why', label: 'Warum gerade dort oben?', do: 'adviceWhy' },
    ],
  },
  adviceWhy: {
    speaker: G, role: 'mentor',
    lines: ['Weil man von oben auf beide Seiten sieht. Rufen könntest von dort auch selber. Aber der Node bleibt stehen, wenn du wieder herunten bist.', 'Frau Moser bleibt inzwischen im Warmen. Der Jakob macht ihr einen Tee.'],
    choices: [{ id: 'go', label: 'Verstanden. Ich geh los.', do: 'goClimb' }],
  },
  blankets: {
    speaker: NAMES.desk, role: 'helper', air: 'leuchtturm',
    lines: [
      'Funkbrücke 7, da ist der Jakob vom Leuchtturm. Ich hab auch was für die Leitstelle.',
      'Ein paar Familien bleiben über Nacht bei uns. Wir bräuchten Decken hierher.',
      'Pressiert nicht so wie das Insulin. Im Lauf der Nacht reicht.',
    ],
    hub: 'blankets',
  },
  placeFail: {
    speaker: G, role: 'mentor',
    lines: ['Der Node läuft, aber er sieht die andere Seite noch nicht.', 'Geh ein Stück weiter hinauf, weg von den Bäumen, und probier es noch einmal.'],
    choices: [{ id: 'ok', label: 'Ich such einen besseren Platz.', do: 'close' }],
  },
  placed: {
    speaker: G, role: 'mentor',
    lines: ['Da ist er! Ich seh deinen Node, und die Leitstelle sieht ihn auch.', PROUD, 'Und von da oben hört dich die Leitstelle auch am PMR. Ruf sie gleich und gib deine Meldung durch.'], // by voice, so that every evening has a readback
    choices: [
      { id: 'here', label: 'Ich ruf sie gleich von hier.', do: 'goCall' },
      { id: 'back', label: 'Ich geh zuerst zurück zum Leuchtturm.', do: 'goReturn' },
    ],
  },
  // With a licence the first call already gets through on 2 m. The node is for all the others.
  nodeForAll: {
    speaker: G, role: 'mentor', again: [2],
    lines: [
      'Siehst, mit fünf Watt auf zwei Metern kommst grad noch über den Berg. Dafür hast du die Lizenz gemacht.',
      'Aber der Jakob und die anderen haben keine. Für die brauchen wir den Mesh-Node, den darf jeder benutzen.',
      'Nimm die Box vom Funktisch und stell sie oben auf den Föhrenkogel.',
    ],
    choices: [{ id: 'go', label: 'Ich nehm den Node und geh los.', do: 'goClimb' }],
  },
  nodeForSure: {
    speaker: G, role: 'mentor',
    lines: ['Grad noch durchgekommen. Aber das ist schwach, und zwei Schritte weiter ist es wieder weg.', 'Nimm die Box vom Funktisch und stell sie oben auf den Föhrenkogel.'],
    choices: [{ id: 'go', label: 'Ich nehm den Node und geh los.', do: 'goClimb' }],
  },
  placedAll: {
    speaker: G, role: 'mentor',
    lines: [PROUD, 'Der Node läuft, und die Leitstelle sieht ihn auch. Jetzt kann im Leuchtturm jeder schreiben, auch ohne Lizenz.'],
    choices: [{ id: 'ok', label: 'Gut. Ich bleib dran.', do: 'goDispatch' }],
  },
  relay: {
    speaker: G, role: 'mentor',
    lines: ['Du, ich bin inzwischen aufs Parkhausdach hinauf. Von da hör ich dich und die Leitstelle.', 'Sende ganz normal, ich geb alles Wort für Wort weiter. Das macht man am Funk oft so.'],
    choices: [{ id: 'ok', label: 'Danke, Gerti. Ich sende.', do: 'relayOn' }],
  },
  missedSlip: {
    speaker: G, role: 'mentor',
    lines: ['Wart kurz. Leg deinen Zettel daneben und lies noch einmal Zeile für Zeile.', 'Da ist was anders angekommen. Macht nichts, genau dafür lesen sie es zurück.'],
    choices: [{ id: 'ok', label: 'Ich schau noch einmal.', do: 'close' }],
  },
  dispatchInsulin: {
    speaker: NAMES.leitstelle, role: 'dispatch',
    lines: ['Funkbrücke 7, wir haben entschieden: Ein Rettungswagen fährt, und die Mannschaft besorgt das Insulin.', 'Er holt Frau Moser beim Leuchtturm ab und fährt mit ihr zum Vater. Bitte sagen Sie es ihr.'],
    choices: [{ id: 'ok', label: 'Verstanden, ich geb es weiter.', do: 'dispatchNext' }],
  },
  dispatchBlankets: {
    speaker: NAMES.leitstelle, role: 'dispatch',
    lines: ['Decken sind eingeteilt. Zwanzig Stück gehen mit dem nächsten Fahrzeug zum Leuchtturm Mitte.'],
    choices: [{ id: 'ok', label: 'Danke, verstanden.', do: 'dispatchNext' }],
  },
  dispatchLift: {
    speaker: NAMES.leitstelle, role: 'dispatch',
    lines: ['Die Feuerwehr ist zum Sonnwendhof unterwegs.', 'Sagen Sie Herrn Petek bitte: am Lift nichts selber versuchen, nur mit den Leuten reden.'],
    choices: [{ id: 'ok', label: 'Ich richte es aus.', do: 'dispatchNext' }],
  },
  // Only for whoever heard Hochau over DMR (station.ts): offered in the next talk with the dispatch centre.
  beds: {
    speaker: NAMES.leitstelle, role: 'dispatch',
    lines: ['Zehn Feldbetten in Hochau, das ist notiert. Die können wir heute noch brauchen. Danke!'],
    choices: [{ id: 'ok', label: 'Gern. Funkbrücke 7, Ende.', do: 'dispatchNext' }],
  },
  lift: {
    speaker: 'Unbekannte Stimme', role: 'radio-call', voice: 'petek', air: 'sonnwendhof',
    lines: ['Hallo? Hört mich wer? Das ist das Funkgerät von meiner Enkelin.'],
    choices: [{ id: 'where', label: 'Ja, ich hör Sie! Wo sind Sie?', do: 'loseCall' }],
  },
  liftMore: {
    speaker: 'Herr Petek', role: 'radio-call', air: 'sonnwendhof',
    lines: [
      'Gott sei Dank, Sie sind noch da! Petek ist mein Name.',
      'Bei uns im Sonnwendhof steckt der Lift. Drei Leute sind drin. Verletzt ist keiner, aber kalt ist ihnen.',
      'Je schneller sie heraus sind, desto besser. Ich steh vor der Tür und red mit ihnen.',
    ],
    hub: 'lift',
  },
  chatMoser: { speaker: 'Frau Moser', role: 'resident', lines: ['Haben Sie schon was gehört? Ich wart da, ich geh nirgends hin.'], choices: [{ id: 'ok', label: 'Ich bin dran.', do: 'close' }] },
  chatMoserSoon: { speaker: 'Frau Moser', role: 'resident', lines: ['Ein Wagen kommt? Ach, da fällt mir ein Stein vom Herzen.'], choices: [{ id: 'ok', label: 'Die Mannschaft besorgt das Insulin und nimmt Sie gleich mit.', do: 'told' }] },
  ...more.DIALOGS,
};

// With a licence: nobody has to wait for the radio amateur, and on the air there are two ways to give one's name.
const swapped = (d: Talk<ActionName>, i: number, text: string) => ({ ...d, lines: d.lines.map((l, k) => (k === i ? text : l)) });
DIALOGS.adviceHam = swapped({ ...DIALOGS.advice, later: undefined }, 1, 'Durch den Berg kommen wir nicht. Also gehen wir oben drüber.');
DIALOGS.composedHam = swapped(DIALOGS.composed, 1, 'Im Amateurfunk nennst immer dein Rufzeichen, am Anfang und am Schluss. Am PMR bist einfach Funkbrücke 7.');

// The closing scene, see closing.ts. The keys are the names of the recordings.
export const CLOSING: Record<string, Spoken> = {
  arriveInsulin: { speaker: 'Frau Moser', role: 'resident', lines: ['Der Wagen ist da! Um das Insulin kümmern sie sich, und ich darf gleich mitfahren.', 'Der Papa wird schauen. Danke Ihnen. Wirklich.'] },
  arriveBlankets: { speaker: NAMES.desk, role: 'helper', lines: ['Zwanzig Decken, ich hab nachgezählt. Die Kleinen haben sich gleich eine Höhle gebaut.'] },
  arriveLift: { speaker: G, role: 'mentor', lines: ['Funkbrücke 7, noch was Schönes: Im Sonnwendhof sind alle drei aus dem Lift heraußen.', 'Weißt, heut Abend hab ich ins Finstere gerufen, ob mich jemand hört. Und dann warst du da. Danke dir.'] }, // the second sentence ends every game
  ...more.CLOSING,
};

export const SUMMARY = {
  title: 'Die Hilfe ist angekommen.',
  learned: [
    'Hügel und Häuser halten Funk auf. Ein Gerät am richtigen Platz verbindet beide Seiten.',
    'Wer, was, wo, wie viele, wie dringend: Damit kann die Leitstelle entscheiden.',
    'Geschrieben kommt alles genau so an. Gesprochenes liest man zurück, dann steht niemand an der falschen Tür.',
  ],
  closing: 'Der Strom ist noch weg. Aber die Stadt redet wieder miteinander.',
};
