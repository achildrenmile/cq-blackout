// All day-1 texts and facts. Pure data, no logic. In-game language is German.
// People, teams, callsigns, streets and buildings are invented.

export const NAMES = {
  player: 'Funkbrücke 7',
  mentor: 'Gerti, Funkbrücke 1',
  desk: 'Jakob, Leuchtturm Mitte',
  leitstelle: 'Leitstelle',
};

export const FIELDS = [
  { id: 'who', label: 'Wer', hint: 'Wer braucht Hilfe?', ask: 'Wer braucht die Hilfe?' },
  { id: 'what', label: 'Was', hint: 'Was wird gebraucht?', ask: 'Was genau wird gebraucht?' },
  { id: 'where', label: 'Wo', hint: 'Wohin soll die Hilfe?', ask: 'Wo genau?' },
  { id: 'count', label: 'Wie viele', hint: 'Personen oder Stück', type: 'number', min: 0, max: 99, ask: 'Wie viele?' },
  { id: 'urgency', label: 'Wie dringend', hint: 'So, wie es dir gesagt wurde', ask: 'Wie dringend ist es?' },
];

const URGENCY = [
  { id: 'normal', label: 'Normal, im Lauf der Nacht' },
  { id: 'dringend', label: 'Dringend, so schnell wie möglich' },
];

// `slip` is the mistake the dispatch centre makes in its first readback. Only on voice radio: a text arrives as it was sent, or not at all.
export const REQUESTS = {
  insulin: {
    title: 'Insulin für Karl Moser',
    priority: 2,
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
    priority: 1,
    answer: { who: 'gaeste', what: 'decken', where: 'leuchtturm', count: 20, urgency: 'normal' },
    options: {
      who: [{ id: 'team', label: 'Das Funkteam' }, { id: 'gaeste', label: 'Leute, die im Leuchtturm schlafen' }, { id: 'moser', label: 'Familie Moser' }],
      what: [{ id: 'betten', label: 'Betten' }, { id: 'heizung', label: 'Heizgerät' }, { id: 'decken', label: 'Decken' }],
      where: [{ id: 'leuchtturm', label: 'Leuchtturm Mitte' }, { id: 'kogel', label: 'Föhrenkogel' }, { id: 'nebelgasse', label: 'Nebelgasse 14' }],
      urgency: URGENCY,
    },
    facts: ['Leute, die heute im Leuchtturm Mitte schlafen', '20 Decken', 'Im Lauf der Nacht reicht'],
  },
  lift: {
    title: 'Lift steckt im Sonnwendhof',
    priority: 2,
    answer: { who: 'bewohner', what: 'befreien', where: 'stiege2', count: 3, urgency: 'dringend' },
    options: {
      who: [{ id: 'bewohner', label: 'Bewohner im Lift' }, { id: 'petek', label: 'Herr Petek' }, { id: 'haus', label: 'Das ganze Haus' }],
      what: [{ id: 'strom', label: 'Strom fürs Haus' }, { id: 'befreien', label: 'Aus dem Lift befreien' }, { id: 'decken', label: 'Decken' }],
      where: [{ id: 'stiege1', label: 'Sonnwendhof, Stiege 1' }, { id: 'leuchtturm', label: 'Leuchtturm Mitte' }, { id: 'stiege2', label: 'Sonnwendhof, Stiege 2' }],
      urgency: URGENCY,
    },
    slip: { field: 'count', label: '2' },
    facts: ['Drei Bewohner stecken im Lift, niemand verletzt', 'Sonnwendhof, Stiege 2', 'Es ist kalt drin, sie sollen so schnell wie möglich heraus'],
  },
};

const G = NAMES.mentor;
const PROUD = 'Schau hinunter, der Jakob blinkt dir mit dem Licht! Vorher war da ein Berg. Jetzt ist da eine Brücke, und die hast du gebaut.';

// The opening. Gerti calls into the dark, nobody has answered yet.
export const OPENING = {
  evening: 'Hunderttausend Menschen. Ein ganz normaler Abend.',
  gone: ['Kein Licht.', 'Kein Telefon.', 'Kein Internet.'],
  stars: 'So dunkel war es hier noch nie.',
  call: ['An alle, an alle. Hier ist Funkbrücke 1. Hört mich jemand?', 'Der Strom ist weg. Das Telefon ist tot. Aber der Funk geht noch.', 'Wer ein Funkgerät hat und helfen kann: Wir brauchen jetzt jeden.'],
};

// Gerti on the radio while the player already walks. By voice file.
export const ASIDES = {
  'introTask-0': 'Vor dir ist der Leuchtturm Mitte. Dort können die Leute hin, wenn sie was brauchen.',
  'intro-exercise': 'Für heut Abend war eine Übung angesetzt, drum ist im Leuchtturm schon alles aufgebaut. Jetzt ist es keine Übung mehr.', // why a whole relief centre stands there this early
  'introTask-1': 'Da wartet eine Frau Moser. Red bitte mit ihr.',
  'intro-2': 'Du bist heut zum ersten Mal dabei, gell? Passt schon. Ich bleib am Funk bei dir.',
  'mesh-exact': 'Siehst, geschrieben kommt alles genau so an, wie du es schickst. Gesagt wird aus vierzehn schnell einundvierzig.',
  'intro-ham': 'Du hast die Lizenz, gell? Dann weißt du ja, wie das geht. Ich bleib am Funk bei dir.',
};

// choice: { id, label, do }  `do` names an action in day1.js
export const DIALOGS = {
  intro: {
    speaker: G, role: 'mentor', air: 'gerti', // air: a call over the radio that goes into the log, and from where
    lines: [
      'Funkbrücke 7 von Funkbrücke 1. Servus, hörst mich? Ich bin die Gerti.',
      'Seit einer guten halben Stunde ist der Strom weg. In der ganzen Stadt. Telefon und Internet auch.', // left out when the opening has just told it
    ],
    choices: [
      { id: 'ready', label: 'Ich hör dich gut. Was soll ich tun?', do: 'introDone' },
      { id: 'nervous', label: 'Ehrlich gesagt bin ich nervös.', do: 'introNervous' },
    ],
  },
  introNervous: {
    speaker: G, role: 'mentor',
    lines: ['War ich beim ersten Mal auch. Eins nach dem andern: zuhören, aufschreiben, weitersagen.', 'Mehr ist es nicht. Und keiner macht das allein.'],
    choices: [{ id: 'ready', label: 'Gut. Wo fang ich an?', do: 'introDone' }],
  },
  moser: {
    speaker: 'Frau Moser', role: 'resident',
    lines: ['Sind Sie vom Funk? Gott sei Dank.', 'Mein Vater braucht sein Insulin, und ich erreich niemanden.'],
    hub: 'insulin',
  },
  moserMore: { speaker: 'Frau Moser', role: 'resident', lines: ['Was müssen Sie noch wissen?'], hub: 'insulin' },
  composed: {
    speaker: G, role: 'mentor',
    lines: [
      'Hast alles aufgeschrieben? Dann ruf die Leitstelle. Dort sitzen heute auch Leute vom Funk, die hören auf allen unseren Geräten mit.',
      'Erst anrufen, dann auf Antwort warten, dann die Meldung. Sie lesen dir alles zurück, und du passt auf, ob es stimmt.',
      'Und am Funk hört jeder mit. Sag nur, was die Leitstelle wirklich braucht.',
    ],
    choices: [{ id: 'go', label: 'Ich probier es.', do: 'close' }],
  },
  advice: {
    speaker: G, role: 'mentor',
    lines: [
      'Nur Rauschen, gell? Hab ich mir fast gedacht. Dich hör ich, du bist ja ums Eck. Aber zur Leitstelle steht der Föhrenkogel dazwischen.',
      'Die große Funkstation im Leuchtturm darf nur ein Funkamateur bedienen, und unserer ist noch unterwegs. Also helfen wir uns selber und gehen oben drüber.',
      'Im Leuchtturm steht eine Box mit Antenne und Stativ, ein Mesh-Node. Der gibt Textnachrichten weiter.',
      'Nimm ihn mit und stell ihn oben auf den Föhrenkogel.',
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
      'Ein paar Familien bleiben über Nacht bei uns. Wir bräuchten zwanzig Decken hierher.',
      'Pressiert nicht so wie das Insulin. Im Lauf der Nacht reicht.',
    ],
    choices: [{ id: 'write', label: 'Ich schreib es auf.', do: 'writeBlankets' }],
  },
  placeFail: {
    speaker: G, role: 'mentor',
    lines: ['Der Node läuft, aber er sieht die andere Seite noch nicht.', 'Geh ein Stück weiter hinauf, weg von den Bäumen, und probier es noch einmal.'],
    choices: [{ id: 'ok', label: 'Ich such einen besseren Platz.', do: 'close' }],
  },
  placed: {
    speaker: G, role: 'mentor',
    lines: ['Da ist er! Ich seh deinen Node, und die Leitstelle sieht ihn auch.', PROUD, 'Nimm das Mesh-Gerät und schick das Insulin zuerst, Dringendes geht vor. Mich hörst weiter am PMR.'],
    choices: [
      { id: 'here', label: 'Ich sende gleich von hier.', do: 'goSend2' },
      { id: 'back', label: 'Ich geh zuerst zurück zum Leuchtturm.', do: 'goReturn' },
    ],
  },
  // With a licence the first call already gets through on 2 m. The node is for all the others.
  nodeForAll: {
    speaker: G, role: 'mentor',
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
  // Only for whoever heard Hochau over DMR (station.js): offered in the next talk with the dispatch centre.
  beds: {
    speaker: NAMES.leitstelle, role: 'dispatch',
    lines: ['Zehn Feldbetten in Hochau, das ist notiert. Die können wir heute noch brauchen. Danke!'],
    choices: [{ id: 'ok', label: 'Gern. Funkbrücke 7, Ende.', do: 'dispatchNext' }],
  },
  lift: {
    speaker: 'Herr Petek, Sonnwendhof', role: 'resident', air: 'sonnwendhof',
    lines: [
      'Hallo? Hört mich wer? Das ist das Funkgerät von meiner Enkelin.',
      'Bei uns im Sonnwendhof, Stiege 2, steckt der Lift. Drei Leute sind drin. Verletzt ist keiner, aber kalt ist ihnen.',
      'Je schneller sie heraus sind, desto besser. Ich steh vor der Tür und red mit ihnen.',
    ],
    choices: [{ id: 'write', label: 'Ich hör Sie, Herr Petek. Ich geb es weiter.', do: 'writeLift' }],
  },
  chatMoser: { speaker: 'Frau Moser', role: 'resident', lines: ['Haben Sie schon was gehört? Ich wart da, ich geh nirgends hin.'], choices: [{ id: 'ok', label: 'Ich bin dran.', do: 'close' }] },
  chatMoserSoon: { speaker: 'Frau Moser', role: 'resident', lines: ['Ein Wagen kommt? Ach, da fällt mir ein Stein vom Herzen.'], choices: [{ id: 'ok', label: 'Die Mannschaft besorgt das Insulin und nimmt Sie gleich mit.', do: 'told' }] },
};

// With a licence: nobody has to wait for the radio amateur, and on the air there are two ways to give one's name.
const swapped = (d, i, text) => ({ ...d, lines: d.lines.map((l, k) => (k === i ? text : l)) });
DIALOGS.adviceHam = swapped(DIALOGS.advice, 1, 'Durch den Berg kommen wir nicht. Also gehen wir oben drüber.');
DIALOGS.composedHam = swapped(DIALOGS.composed, 1, 'Im Amateurfunk nennst immer dein Rufzeichen, am Anfang und am Schluss. Am PMR bist einfach Funkbrücke 7.');

// The closing scene, see closing.js. The keys are the names of the recordings.
export const CLOSING = {
  arriveInsulin: { speaker: 'Frau Moser', role: 'resident', lines: ['Der Wagen ist da! Um das Insulin kümmern sie sich, und ich darf gleich mitfahren.', 'Der Papa wird schauen. Danke Ihnen. Wirklich.'] },
  arriveBlankets: { speaker: NAMES.desk, role: 'helper', lines: ['Zwanzig Decken, ich hab nachgezählt. Die Kleinen haben sich gleich eine Höhle gebaut.'] },
  arriveLift: { speaker: G, role: 'mentor', lines: ['Funkbrücke 7, noch was Schönes: Im Sonnwendhof sind alle drei aus dem Lift heraußen.', 'Weißt, heut Abend hab ich ins Finstere gerufen, ob mich jemand hört. Und dann warst du da. Danke dir.'] },
};

export const SUMMARY = {
  title: 'Die Hilfe ist angekommen.',
  lines: [
    'Karl Moser hat sein Insulin.',
    'Im Leuchtturm Mitte schlafen heute alle unter warmen Decken.',
    'Drei Leute sind aus dem Lift heraußen und wieder daheim.',
  ],
  learned: [
    'Hügel und Häuser halten Funk auf. Ein Gerät am richtigen Platz verbindet beide Seiten.',
    'Wer, was, wo, wie viele, wie dringend: Damit kann die Leitstelle entscheiden.',
    'Geschrieben kommt alles genau so an. Gesprochenes liest man zurück, dann steht niemand an der falschen Tür.',
  ],
  closing: 'Der Strom ist noch weg. Aber die Stadt redet wieder miteinander.',
};
