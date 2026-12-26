// The cases that change from game to game, beside the three of the first evening in day1-content.js, and what is different when a case comes a second time.
// Pure data, German. The fields are explained above REQUESTS in day1-content.js, which takes everything here over. People and places are invented.
// Medical words stay at what a neighbour would say: no hours, no dosage, no advice. What the facts rest on:
//   oxygen: a concentrator needs power, for a power cut there is a bottle beside it (apotheken-umschau.de, Sauerstoffgeräte); no open flame near oxygen
//   missing: the police search at once, nobody has to wait (oesterreich.gv.at, vermisst)
//   carehome: the generator runs as long as there is fuel (wko.at, Blackout FAQ). medicine: 2 to 8 degrees, the cold chain must hold (ABDA, Stromausfall)
//   farm: cows have to be milked; a generator driven by the tractor is usual, first the farm is cut off from the grid (ktn.lko.at, Stromausfall am Hof)

const GERTI = 'Gerti, Funkbrücke 1', JAKOB = 'Jakob, Leuchtturm Mitte', CENTRE = 'Leitstelle';
const URGENCY = [{ id: 'normal', label: 'Normal, im Lauf der Nacht' }, { id: 'dringend', label: 'Dringend, so schnell wie möglich' }];
const SLOW = 'Der Rettungswagen braucht länger. Überall stehen Autos, und keine Ampel geht.';
const HELLO = 'Funkbrücke 7, da ist der Jakob vom Leuchtturm. Ich hab auch was für die Leitstelle.';

export const REQUESTS = {
  oxygen: {
    title: 'Sauerstoff für Traudl Wallner',
    priority: 2,
    arrives: { how: 'person', person: 'moser', figure: { role: 'patrol', model: 'man1', look: { face: 4 } } },
    dialogs: { ask: 'oxygen', again: 'oxygenMore', wait: 'chatOxygen', soon: 'chatOxygenSoon', sent: 'dispatchOxygen' },
    goal: { who: 'Herr Wallner', talk: 'Sprich mit Herrn Wallner', tell: 'Sag es Herrn Wallner: Der Rettungswagen kommt', comes: 'Der Rettungswagen kommt', prompts: ['Mit Herrn Wallner sprechen', 'Herrn Wallner Bescheid geben'] },
    meet: 'Da wartet ein Herr Wallner. Red bitte mit ihm.',
    write: ['Ich schreib gleich die Meldung.', 'Danke. Ich schreib die Meldung.'],
    news: 'Ein Bub ist grad von den Wallners gekommen. Sie sitzt ruhig im Sessel. Kerzen brennen dort keine, neben Sauerstoff darf das nicht sein.',
    slow: SLOW,
    hail: { talk: 'Ich hör dich gut! Der Herr Wallner wartet vor dem Leuchtturm. Frag ihn in Ruhe, was er braucht.', tell: 'Der Wagen ist unterwegs. Sag es dem Herrn Wallner, der wartet schon so lang.' },
    yard: { way: 'Der Herr Wallner ist den ganzen Weg gelaufen. Jetzt wartet er auf dich.', end: 'Schau, wie der Herr Wallner aufatmet.' },
    vehicle: 'ambulance',
    arrive: 'arriveOxygen', result: 'Traudl Wallner hat wieder genug Sauerstoff.', helped: 1,
    learned: 'Am Funk sagt man oft „zwo“ statt „zwei“. Dann klingt es nicht wie „drei“.',
    answer: { who: 'traudl', what: 'sauerstoff', where: 'ahornweg', count: 2, urgency: 'dringend' },
    options: {
      who: [{ id: 'wallner', label: 'Herr Wallner', why: 'Herr Wallner steht bei dir. Den Sauerstoff braucht seine Frau.' }, { id: 'traudl', label: 'Traudl Wallner, 74' }, { id: 'familie', label: 'Familie Wallner', why: 'Die Mannschaft muss wissen, wer den Sauerstoff braucht.' }],
      what: [{ id: 'strom', label: 'Strom fürs Haus', why: 'Flaschen sind schneller da als ein Aggregat.' }, { id: 'medikamente', label: 'Irgendein Medikament', why: 'Es geht um Sauerstoff.' }, { id: 'sauerstoff', label: 'Sauerstoff in Flaschen' }],
      where: [{ id: 'ahornweg9', label: 'Ahornweg 9', why: 'Sechs und neun verwechselt man schnell.' }, { id: 'ahornweg', label: 'Ahornweg 6' }, { id: 'leuchtturm', label: 'Leuchtturm Mitte', why: 'Hier wartet nur Herr Wallner. Seine Frau ist daheim.' }],
      urgency: URGENCY,
    },
    slip: { field: 'count', label: '3' },
    questions: [
      { id: 'who', label: 'Für wen ist es?', fact: 'Traudl Wallner, 74, seine Frau', lines: ['Für meine Frau. Traudl Wallner, vierundsiebzig ist sie.'] },
      { id: 'what', label: 'Was genau braucht sie?', fact: 'Sauerstoff in Flaschen. Jetzt hängt sie an der Reserveflasche', lines: ['Sauerstoff in Flaschen. Eine Reserveflasche haben wir, an der hängt sie jetzt.'] },
      { id: 'count', label: 'Wie viele Flaschen?', fact: '2 Flaschen', lines: ['Zwei Flaschen. Die kommen sonst immer vom Lieferanten, aber den erreich ich nicht.'] },
      { id: 'where', label: 'Wo ist sie?', fact: 'Ahornweg 6', lines: ['Ahornweg 6, gleich beim Gartentor.'] },
      { id: 'urgency', label: 'Bis wann?', fact: 'So bald wie möglich. Bis zum Morgen reicht die Reserve nicht', lines: ['So bald es geht. Bis in der Früh reicht die Flasche nicht.'] },
    ],
  },
  missing: {
    title: 'Suche nach Hermine Kern',
    priority: 2,
    arrives: { how: 'person', person: 'moser', figure: { role: 'patrol', model: 'woman1', look: { face: 4 } }, brings: { role: 'patrol', model: 'woman2', look: { face: 5, coat: 0x23457c, quilt: 0.5 } } },
    dialogs: { ask: 'missing', again: 'missingMore', wait: 'chatMissing', soon: 'chatMissingSoon', sent: 'dispatchMissing' },
    goal: { who: 'Frau Kern', talk: 'Sprich mit Frau Kern', tell: 'Sag es Frau Kern: Ihre Mutter ist gefunden', comes: 'Der Rettungswagen bringt die Mutter', prompts: ['Mit Frau Kern sprechen', 'Frau Kern Bescheid geben'] },
    meet: 'Da wartet eine Frau Kern. Red bitte mit ihr.',
    write: ['Ich schreib gleich die Meldung.', 'Danke. Ich schreib die Meldung.'],
    news: 'Drei Nachbarn gehen mit Taschenlampen durch die Gassen und rufen nach der alten Frau Kern. Allein sucht da keiner.',
    slow: 'Eine Streife sucht schon, und die Feuerwehr leuchtet die Wege aus. Noch haben sie die Frau Kern nicht.',
    later: 'Sie haben sie gefunden! Vor der Volksschule ist sie gesessen und hat auf ihre Tochter gewartet. Sag es gleich der Frau Kern!',
    hail: { talk: 'Ich hör dich gut! Die Frau Kern wartet vor dem Leuchtturm. Frag sie in Ruhe, was passiert ist.', tell: 'Sag es gleich der Frau Kern: Ihre Mutter ist gefunden!' },
    yard: { way: 'Die Frau Kern hat vorhin geweint. Jetzt wartet sie auf dich.', end: 'Gefunden! Schau, wie die Frau Kern aufatmet.' },
    vehicle: 'ambulance',
    arrive: 'arriveMissing', result: 'Hermine Kern ist gefunden. Mutter und Tochter sind wieder beisammen.', helped: 1,
    learned: 'Wenn ein Mensch verschwindet, wartet man nicht ab. Man sagt es gleich der Polizei, und eine gute Beschreibung hilft beim Suchen.',
    answer: { who: 'hermine', what: 'suche', where: 'birkenweg', count: 1, urgency: 'dringend' },
    options: {
      who: [{ id: 'hermine', label: 'Hermine Kern, 81, blaue Jacke' }, { id: 'tochter', label: 'Frau Kern, die Tochter', why: 'Die Tochter steht bei dir. Gesucht wird ihre Mutter.' }, { id: 'familie', label: 'Familie Kern', why: 'Wer sucht, muss wissen, wie sie heißt und was sie anhat.' }],
      what: [{ id: 'fahrt', label: 'Fahrt nach Hause', why: 'Zuerst muss man sie finden.' }, { id: 'suche', label: 'Suche nach einem Menschen' }, { id: 'arzt', label: 'Einen Arzt', why: 'Zuerst muss man sie finden.' }],
      where: [{ id: 'birkenweg6', label: 'Birkenweg 6', why: 'Neun und sechs verwechselt man schnell.' }, { id: 'leuchtturm', label: 'Leuchtturm Mitte', why: 'Gesucht wird dort, wo man sie zuletzt gesehen hat.' }, { id: 'birkenweg', label: 'Zuletzt daheim, Birkenweg 9' }],
      urgency: URGENCY,
    },
    slip: { field: 'where', label: 'Birkenweg 6' },
    questions: [
      { id: 'who', label: 'Wie heißt Ihre Mutter?', fact: 'Hermine Kern, 81. Sie vergisst viel, hört aber auf ihren Namen', lines: ['Hermine Kern, einundachtzig. Sie vergisst schon viel, aber auf ihren Namen hört sie.'] },
      { id: 'look', label: 'Was hat sie an?', fact: 'Blaue Jacke, Hausschuhe', lines: ['Eine blaue Jacke. Und die Hausschuhe, glaub ich. Die Straßenschuhe stehen noch da.'] },
      { id: 'where', label: 'Wo war sie zuletzt?', fact: 'Zuletzt daheim, Birkenweg 9', lines: ['Daheim bei uns. Birkenweg 9.'] },
      { id: 'urgency', label: 'Seit wann ist sie weg?', fact: 'Seit gut einer halben Stunde. Im Dunkeln findet sie nicht heim', lines: ['Seit gut einer halben Stunde. Im Finstern findet sie nicht mehr heim.'] },
    ],
  },
  carehome: {
    title: 'Diesel für den Lindenhof',
    priority: 2,
    arrives: { how: 'text' },
    dialogs: { ask: 'carehome', sent: 'dispatchCarehome' },
    prefilled: true,
    vehicle: 'fire', picture: 'nurse',
    write: ['Ich schick es so weiter.', 'Gut, ich schick es weiter.'],
    order: 'der Lindenhof', hold: 'Jakob soll kurz warten.',
    patience: 'Passt. Im Lindenhof drehen sie derweil alles ab, was sie nicht brauchen.',
    arrive: 'arriveCarehome', result: 'Im Pflegeheim Lindenhof läuft das Aggregat weiter. 34 Leute haben Licht und warmes Essen.', helped: 34,
    answer: { who: 'bewohner', what: 'diesel', where: 'lindenhof', count: 8, urgency: 'dringend' },
    options: {
      who: [{ id: 'team', label: 'Das Funkteam', why: 'Der Diesel ist nicht für uns.' }, { id: 'bewohner', label: 'Bewohner vom Pflegeheim' }, { id: 'pflegerin', label: 'Die Pflegerin', why: 'Die Pflegerin hat es gemeldet. Es geht um alle im Haus.' }],
      what: [{ id: 'diesel', label: 'Diesel in Kanistern' }, { id: 'aggregat', label: 'Ein neues Aggregat', why: 'Das Aggregat läuft ja. Ihm geht nur der Diesel aus.' }, { id: 'decken', label: 'Decken', why: 'Decken hat dort niemand verlangt.' }],
      where: [{ id: 'leuchtturm', label: 'Leuchtturm Mitte', why: 'Da steht nur die Pflegerin.' }, { id: 'lindenhof', label: 'Pflegeheim Lindenhof' }, { id: 'lindengasse', label: 'Lindengasse 8', why: 'Lindenhof und Lindengasse klingen ähnlich.' }],
      urgency: URGENCY,
    },
    facts: ['Pflegeheim Lindenhof, das Aggregat braucht Diesel', 'Lang reicht es nicht mehr'],
    questions: [
      { id: 'count', label: 'Wie viel Diesel braucht ihr?', fact: '8 Kanister', lines: ['Ah, die Menge! Acht Kanister, sagt sie.'] },
      { id: 'how', label: 'Wie geht es den Leuten dort?', fact: '34 Leute wohnen dort', lines: ['Gut! Vierunddreißig Leute, alle im Speisesaal, und einer spielt Ziehharmonika.'] },
    ],
  },
  medicine: {
    title: 'Kühlboxen von der Apotheke',
    priority: 1,
    seasons: ['spring', 'summer', 'autumn'], // in winter it would sound odd that something gets too warm
    arrives: { how: 'text' },
    dialogs: { ask: 'medicine', sent: 'dispatchMedicine' },
    prefilled: true,
    vehicle: 'car', picture: 'boxes',
    write: ['Ich schick es so weiter.', 'Gut, ich schick es weiter.'],
    order: 'die Kühlboxen', hold: 'Jakob soll kurz warten.',
    patience: 'Kein Problem. Die Boxen bleiben zu, dann bleibt es drinnen auch kalt.',
    arrive: 'arriveMedicine', result: 'Die Medikamente der Apotheke sind kalt geblieben und liegen jetzt im Krankenhaus.', helped: 0,
    answer: { who: 'apotheke', what: 'transport', where: 'leuchtturm', count: 6, urgency: 'normal' },
    options: {
      who: [{ id: 'apotheke', label: 'Die Apotheke am Stadtplatz' }, { id: 'gaeste', label: 'Leute im Leuchtturm', why: 'Im Leuchtturm braucht gerade niemand diese Medikamente.' }, { id: 'krankenhaus', label: 'Das Krankenhaus', why: 'Das Krankenhaus hilft beim Kühlen. Gebeten hat die Apotheke.' }],
      what: [{ id: 'medikamente', label: 'Medikamente liefern', why: 'Medikamente sind genug da. Sie müssen nur kalt bleiben.' }, { id: 'transport', label: 'Abholen und kühl ins Krankenhaus bringen' }, { id: 'kuehlschrank', label: 'Kühlschrank reparieren', why: 'Der Kühlschrank ist nicht kaputt. Er hat keinen Strom.' }],
      where: [{ id: 'apotheke', label: 'Apotheke am Stadtplatz', why: 'Die Apothekerin hat die Boxen schon hergebracht.' }, { id: 'krankenhaus', label: 'Krankenhaus', why: 'Dort sollen sie hin. Abgeholt werden sie bei uns.' }, { id: 'leuchtturm', label: 'Leuchtturm Mitte' }],
      urgency: URGENCY,
    },
    facts: ['Kühlboxen der Apotheke am Stadtplatz, sie stehen jetzt im Leuchtturm Mitte', 'Heute Nacht noch ins Krankenhaus, dort läuft ein Kühlschrank'],
    questions: [
      { id: 'count', label: 'Wie viele Boxen sind es?', fact: '6 Kühlboxen', lines: ['Moment, ich zähl nach. Sechs Boxen.'] },
      { id: 'why', label: 'Kann sie nicht selber fahren?', lines: ['Ihr Garagentor geht nur mit Strom. Sie lacht selber schon drüber.'] },
    ],
  },
  bus: {
    title: 'Bus steht auf der Kogelstraße',
    priority: 2,
    arrives: { how: 'call', from: 'kogelstrasse' },
    dialogs: { first: 'bus', ask: 'busMore', sent: 'dispatchBus' },
    heardOnly: true,
    vehicle: 'fire', picture: 'guests',
    write: ['Ich geb es weiter, Frau Sommer.', 'Danke, Frau Sommer. Ich geb es weiter.'],
    order: 'der Bus', hold: 'Frau Sommer soll kurz warten.',
    patience: 'Wir warten. Ich hab den Kindern gesagt, das ist eine Nachtwanderung im Sitzen.',
    call: {
      stranger: 'Unbekannte Stimme', she: true,
      cry: ['Hallo? Da ist der Bus! Hört mich jemand?', 'Wir kommen nicht vor und nicht zurück! Hört mich wer?'],
      cut: 'Auf der Kogelstraße! Gleich nach der',
      pleas: ['Sind Sie noch da? Ich halt das Gerät zum Fenster.', 'Wir stehen immer noch da. Hallo?', 'Ich geh nach hinten, vielleicht ist es dort besser.'],
      window: 'Jetzt steh ich bei der hinteren Tür. Hören Sie mich jetzt?',
    },
    arrive: 'arriveBus', result: 'Alle 14 aus dem Bus sind heil im Leuchtturm.', helped: 14,
    learned: 'Vierzehn und vierzig klingen am Funk fast gleich. Bei Zahlen fragt man lieber zweimal.',
    answer: { who: 'fahrgaeste', what: 'raeumen', where: 'kehre2', count: 14, urgency: 'dringend' },
    options: {
      who: [{ id: 'sommer', label: 'Frau Sommer, die Fahrerin', why: 'Es geht um alle, die im Bus sitzen.' }, { id: 'fahrgaeste', label: 'Leute im Bus' }, { id: 'kinder', label: 'Eine Schulklasse', why: 'Von einer Schulklasse hat niemand geredet.' }],
      what: [{ id: 'raeumen', label: 'Bäume wegräumen und Leute holen' }, { id: 'treibstoff', label: 'Treibstoff für den Bus', why: 'Der Bus kommt nicht weiter, weil Bäume auf der Straße liegen.' }, { id: 'rettung', label: 'Einen Rettungswagen', why: 'Verletzt ist dort niemand.' }],
      where: [{ id: 'kehre1', label: 'Kogelstraße, nach der ersten Kehre', why: 'Eine Kehre macht am Berg viel aus.' }, { id: 'kehre2', label: 'Kogelstraße, nach der zweiten Kehre' }, { id: 'kogel', label: 'Föhrenkogel', why: 'Der Berg ist groß. Die Feuerwehr braucht die Straße.' }],
      urgency: URGENCY,
    },
    slip: { field: 'count', label: '40' },
    facts: ['Leute in einem Bus, niemand verletzt', 'Bäume liegen vor und hinter dem Bus auf der Straße', 'Kogelstraße, nach der zweiten Kehre', 'Sie bittet, dass bald jemand kommt'],
    questions: [
      { id: 'count', label: 'Wie viele sind Sie?', fact: '14 Leute, die Fahrerin mitgezählt', lines: ['Vierzehn, mit mir. Zwei Kinder sind dabei.'] },
      { id: 'how', label: 'Wie geht es den Leuten?', lines: ['Gut. Die Kinder schlafen schon, und einer verteilt Kekse.'] },
    ],
  },
  farm: {
    title: 'Aggregat für den Kogelhof',
    priority: 1,
    arrives: { how: 'call', from: 'kogelhof' },
    dialogs: { first: 'farm', ask: 'farmMore', sent: 'dispatchFarm' },
    heardOnly: true,
    vehicle: 'fire', picture: 'farm',
    write: ['Ich geb es weiter, Herr Lackner.', 'Danke, Herr Lackner. Ich geb es weiter.'],
    order: 'der Kogelhof', hold: 'Herr Lackner soll kurz warten.',
    patience: 'Passt, ein bissl geht es noch. Ich red den Kühen derweil gut zu.',
    call: {
      stranger: 'Unbekannte Stimme',
      cry: ['Hallo? Hört mich wer da unten?', 'Die schreien schon alle! Hört mich denn keiner?'],
      cut: 'Heroben am Hang! Bei mir im Stall, da steht die',
      pleas: ['Sind Sie noch da? Im Stall ist der Empfang schlecht.', 'Hallo? Hören Sie mich noch?', 'Wart, ich geh vor die Tür.'],
      window: 'Jetzt steh ich am Misthaufen. Hören Sie mich jetzt?',
    },
    arrive: 'arriveFarm', result: 'Am Kogelhof läuft die Melkmaschine, und alle 42 Kühe kommen dran. Morgen gibt es frische Milch.', helped: 1,
    learned: 'Auch Tiere brauchen Strom: Kühe müssen jeden Tag gemolken werden, Blackout hin oder her.',
    answer: { who: 'lackner', what: 'aggregat', where: 'oben', count: 1, urgency: 'normal' },
    options: {
      who: [{ id: 'lackner', label: 'Bauer Lackner' }, { id: 'molkerei', label: 'Die Molkerei', why: 'Angerufen hat der Bauer selber.' }, { id: 'team', label: 'Das Funkteam', why: 'Das Aggregat ist nicht für uns.' }],
      what: [{ id: 'traktor', label: 'Einen Traktor', why: 'Einen Traktor hat er. Ihm fehlt das Aggregat dazu.' }, { id: 'tierarzt', label: 'Einen Tierarzt', why: 'Krank ist keine Kuh. Sie müssen nur gemolken werden.' }, { id: 'aggregat', label: 'Aggregat zum Anhängen an den Traktor' }],
      where: [{ id: 'unten', label: 'Unterer Kogelhof', why: 'Es gibt zwei Kogelhöfe.' }, { id: 'oben', label: 'Oberer Kogelhof' }, { id: 'kogel', label: 'Föhrenkogel', why: 'So heißt der ganze Berg.' }],
      urgency: URGENCY,
    },
    slip: { field: 'where', label: 'Unterer Kogelhof' },
    facts: ['Bauer Lackner, die Melkmaschine steht', 'Einen Traktor hat er, ein Aggregat zum Anhängen fehlt', 'Im Lauf der Nacht reicht'],
    questions: [
      { id: 'where', label: 'Wo ist der Hof?', fact: 'Oberer Kogelhof', lines: ['Der obere Kogelhof! Es gibt nämlich zwei, und jeder verwechselt uns.'] },
      { id: 'cows', label: 'Wie viele Kühe haben Sie?', fact: '42 Kühe. Dafür reicht ein Aggregat', lines: ['Zweiundvierzig. Ein Aggregat reicht. Aber mit der Hand melk ich da bis übermorgen.'] },
    ],
  },
};

const ok = (label, act = 'close') => [{ id: 'ok', label, do: act }];
export const DIALOGS = {
  oxygen: { speaker: 'Herr Wallner', role: 'resident', lines: ['Grüß Gott. Sind Sie vom Funk? Ich bin den ganzen Weg gelaufen.', 'Meine Frau braucht Sauerstoff aus einem Gerät. Und das Gerät braucht Strom.'], hub: 'oxygen' },
  oxygenMore: { speaker: 'Herr Wallner', role: 'resident', lines: ['Fragen Sie nur. Ich hab alles im Kopf.'], hub: 'oxygen' },
  chatOxygen: { speaker: 'Herr Wallner', role: 'resident', lines: ['Ich bleib da bei der Tür. Meine Schwägerin sitzt bei ihr.'], choices: ok('Ich bin dran.') },
  chatOxygenSoon: { speaker: 'Herr Wallner', role: 'resident', lines: ['Sie kommen wirklich? Dann kann ich wieder durchatmen. Und sie auch.'], choices: ok('Die Mannschaft bringt den Sauerstoff mit und nimmt Sie gleich mit.', 'told') },
  dispatchOxygen: { speaker: CENTRE, role: 'dispatch', lines: ['Funkbrücke 7, wir haben entschieden: Ein Rettungswagen fährt und bringt den Sauerstoff mit.', 'Er holt Herrn Wallner beim Leuchtturm ab und fährt mit ihm nach Hause. Bitte sagen Sie es ihm. Und: keine Kerzen in der Nähe vom Sauerstoff.'], choices: ok('Verstanden, ich geb es weiter.', 'dispatchNext') },
  missing: { speaker: 'Frau Kern', role: 'resident', lines: ['Bitte helfen Sie mir! Meine Mutter ist weg.', 'Wie das Licht ausgegangen ist, war sie noch da. Und dann war die Haustür offen.'], hub: 'missing' },
  missingMore: { speaker: 'Frau Kern', role: 'resident', lines: ['Was müssen Sie noch wissen? Fragen Sie, bitte.'], hub: 'missing' },
  chatMissing: { speaker: 'Frau Kern', role: 'resident', lines: ['Gibt es was Neues? Ich bleib da, falls sie herkommt.'], choices: ok('Ich bin dran.') },
  chatMissingSoon: { speaker: 'Frau Kern', role: 'resident', lines: ['Gefunden? Und es geht ihr gut? Ach, Mama!'], choices: ok('Es geht ihr gut. Der Rettungswagen bringt sie gleich her.', 'told') },
  dispatchMissing: { speaker: CENTRE, role: 'dispatch', lines: ['Funkbrücke 7, wir haben entschieden: Die Polizei sucht, und die Feuerwehr leuchtet die Wege aus.', 'Frau Kern soll bitte beim Leuchtturm bleiben, damit wir sie erreichen. Und daheim soll wer warten, falls die Mutter von selber zurückkommt. Wir melden uns.'], choices: ok('Verstanden, ich geb es weiter.', 'dispatchNext') },
  carehome: { speaker: JAKOB, role: 'helper', air: 'leuchtturm', lines: [HELLO, 'Eine Pflegerin vom Lindenhof ist da, das ist das Pflegeheim. Ihr Aggregat läuft, aber der Tank war nur halb voll. Lang reicht der Diesel nimmer.'], hub: 'carehome' },
  dispatchCarehome: { speaker: CENTRE, role: 'dispatch', lines: ['Der Diesel ist eingeteilt. Die Feuerwehr bringt die Kanister zum Lindenhof.'], choices: ok('Danke, verstanden.', 'dispatchNext') },
  medicine: { speaker: JAKOB, role: 'helper', air: 'leuchtturm', lines: [HELLO, 'Die Apothekerin vom Stadtplatz ist mit Kühlboxen bei mir. Die Medikamente müssen kalt bleiben, und ihr Kühlschrank steht.', 'Heute Nacht sollen sie noch ins Krankenhaus. Dort läuft einer.'], hub: 'medicine' },
  dispatchMedicine: { speaker: CENTRE, role: 'dispatch', lines: ['Ein Wagen holt die Kühlboxen beim Leuchtturm Mitte ab und bringt sie ins Krankenhaus.'], choices: ok('Danke, verstanden.', 'dispatchNext') },
  bus: { speaker: 'Unbekannte Stimme', role: 'radio-call', voice: 'sommer', air: 'kogelstrasse', lines: ['Hallo? Kann mich wer hören? Ein Fahrgast hat so ein Funkgerät mit.'], choices: [{ id: 'where', label: 'Ja, ich hör Sie! Wo sind Sie?', do: 'loseCall' }] },
  busMore: { speaker: 'Frau Sommer', role: 'radio-call', air: 'kogelstrasse', lines: ['Da sind Sie wieder! Sommer heiß ich, ich fahr den Bus.', 'Wir stehen auf der Kogelstraße, nach der zweiten Kehre. Vor uns liegt ein Baum, und hinter uns ist noch einer gefallen.', 'Verletzt ist niemand. Aber im Finstern lass ich keinen hinaus. Bitte kommen Sie bald.'], hub: 'bus' },
  dispatchBus: { speaker: CENTRE, role: 'dispatch', lines: ['Die Feuerwehr fährt mit der Motorsäge zur Kogelstraße und holt die Leute ab.', 'Sagen Sie der Fahrerin bitte: Alle sollen im Bus bleiben, bis die Feuerwehr da ist.'], choices: ok('Ich richte es aus.', 'dispatchNext') },
  farm: { speaker: 'Unbekannte Stimme', role: 'radio-call', voice: 'lackner', air: 'kogelhof', lines: ['Hallo, ist da wer? Mit dem Gerät reden wir sonst nur beim Heuen.'], choices: [{ id: 'where', label: 'Ja, ich hör Sie! Wo sind Sie?', do: 'loseCall' }] },
  farmMore: { speaker: 'Herr Lackner', role: 'radio-call', air: 'kogelhof', lines: ['Da sind Sie ja! Lackner heiß ich, vom Kogelhof.', 'Die Melkmaschine steht, und die Kühe müssen heute noch gemolken werden. Sonst tut ihnen das Euter weh.', 'Einen Traktor hab ich. Ich bräuchte nur ein Aggregat zum Anhängen. Im Lauf der Nacht reicht.'], hub: 'farm' },
  dispatchFarm: { speaker: CENTRE, role: 'dispatch', lines: ['Ein Nachbarhof borgt sein Aggregat her, und die Feuerwehr bringt es zum Kogelhof. Der Traktor treibt es an, dann läuft die Melkmaschine.', 'Sagen Sie Herrn Lackner bitte: Zuerst den Notstrom-Umschalter umlegen, dann erst anstecken. Hat er keinen, wartet er auf den Elektriker.'], choices: ok('Ich richte es aus.', 'dispatchNext') },

  // Two messages at once: the choices are made of `order` and `hold` of the two cases, see day1.js.
  pick: { speaker: GERTI, role: 'mentor', lines: ['Jetzt hast du zwei Meldungen, und auf dem Kanal ist viel los. Eine geht gleich hinaus, die andere muss ein paar Minuten warten.', 'Welche zuerst? Und wer soll warten?'], pick: true },
  // The generator is off: one battery, two places for it.
  power: { speaker: 'Jakob, über Funk', role: 'radio-call', lines: ['Einen vollen Akku hab ich noch, bis das Aggregat wieder läuft. Häng ich ihn an den Funktisch oder an die Lampe im Saal?'], choices: [{ id: 'radio', label: 'An den Funktisch. Dann erreicht man uns weiter.', do: 'powerRadio' }, { id: 'lamp', label: 'An die Lampe. Dann ist es im Saal nicht so finster.', do: 'powerLamp' }] },
};

export const CLOSING = {
  arriveOxygen: { speaker: 'Herr Wallner', role: 'resident', lines: ['Da sind sie ja! Und die Flaschen haben sie gleich mit.', 'Jetzt fahr ich heim zu meiner Traudl. Danke. Das vergess ich Ihnen nicht.'] },
  arriveMissing: { speaker: 'Frau Kern', role: 'resident', lines: ['Mama! Da bist du ja!', 'Sie sagt, sie wollte mich von der Schule abholen. Danke, dass ihr nach ihr gesucht habt.'] },
  arriveCarehome: { speaker: JAKOB, role: 'helper', lines: ['Im Lindenhof läuft das Aggregat weiter, der Diesel ist da. Die Pflegerin sagt, jetzt tanzen sie sogar.'] },
  arriveMedicine: { speaker: JAKOB, role: 'helper', lines: ['Die Kühlboxen gehen jetzt ins Krankenhaus. Und die Apothekerin bleibt da und hilft uns bei der Anmeldung.'] },
  arriveBus: { speaker: GERTI, role: 'mentor', lines: ['Funkbrücke 7, noch was Schönes: Die Straße ist frei, und alle aus dem Bus sind heil im Leuchtturm.'] },
  arriveFarm: { speaker: GERTI, role: 'mentor', lines: ['Funkbrücke 7, noch was Schönes: Am Kogelhof läuft die Melkmaschine. Morgen in der Früh schickt er uns Milch herunter.'] },
};

/** Decisions and what comes of them. pick: what Gerti says, by who went first. `end` is for the end page and the card; {first} and {second} are the `order` of the cases. */
export const CHOICES = {
  pick: {
    urgent: { say: 'Genau. Wer nicht warten kann, kommt zuerst dran. So macht es die Leitstelle auch.', end: 'Zuerst {first}, dann {second}. Du hast vorgelassen, wer nicht warten konnte.' },
    later: { say: 'Geht auch, vergessen wird keiner. Aber merk dir: Was dringend ist, geht am Funk immer vor.', end: 'Zuerst {first}, dann {second}. Das hat ein paar Minuten gekostet, und geholfen wurde allen.' },
    equal: { say: 'Da gibt es kein Richtig und kein Falsch. Einer muss halt den Anfang machen.', end: 'Zuerst {first}, dann {second}. So hast du entschieden, und geholfen wurde allen.' },
  },
  power: {
    radio: { text: 'Mama, wir sind bei der Tante. Alles gut. Jonas', say: 'Der Funktisch läuft! Grad ist wieder eine Nachricht hereingekommen, und eine Mama weint vor Freude.', end: 'Der letzte Akku ging an den Funk. So kam auch im Finstern noch eine Nachricht an.', closing: 'Am Funktisch leuchtet noch eine kleine grüne Lampe.' },
    lamp: { say: 'Die Lampe brennt! Die Vera liest den Kindern jetzt was vor.', end: 'Der letzte Akku ging an die Lampe. So hat im Saal niemand im Finstern warten müssen.', closing: 'Im Saal liest noch jemand vor.' },
  },
  wait: 'Der Kanal ist gleich wieder frei.', free: 'Der Kanal ist wieder frei. Jetzt geht die zweite Meldung hinaus.',
  first: 'Zuerst {first}. {hold}',
};

// A case that comes again is not quite the same. Each entry: whole texts and what stands there instead, as in SWAPS of seasons.js. Every number appears in the notes, the choices, the sentences and the slip.
// count, helped: numbers that change. except: seasons in which it stays as it is, because there other sentences are said.
export const VARIANTS = {
  insulin: [{ swap: { 'Nebelgasse 14': 'Nebelgasse 41', 'Nebelgasse 41': 'Nebelgasse 14', 'Nebelgasse 4': 'Nebelgasse 1', 'Nebelgasse 14, im Erdgeschoß.': 'Nebelgasse 41, im Erdgeschoß.' } }],
  blankets: [{ except: ['summer'], count: 15, swap: { '20 Decken': '15 Decken', 'Ah, das hab ich vergessen! Zwanzig Decken.': 'Ah, das hab ich vergessen! Fünfzehn Decken.', 'Decken sind eingeteilt. Zwanzig Stück gehen mit dem nächsten Fahrzeug zum Leuchtturm Mitte.': 'Decken sind eingeteilt. Fünfzehn Stück gehen mit dem nächsten Fahrzeug zum Leuchtturm Mitte.', 'Zwanzig Decken, ich hab nachgezählt. Die Kleinen haben sich gleich eine Höhle gebaut.': 'Fünfzehn Decken, ich hab nachgezählt. Die Kleinen haben sich gleich eine Höhle gebaut.' } }],
  lift: [{ swap: { 'Sonnwendhof, Stiege 1': 'Sonnwendhof, Stiege 2', 'Sonnwendhof, Stiege 2': 'Sonnwendhof, Stiege 3', 'Stiege 2': 'Stiege 3', 'Stiege 2! Entschuldigung, ich bin ganz durcheinander.': 'Stiege 3! Entschuldigung, ich bin ganz durcheinander.' } }],
  oxygen: [{ count: 3, swap: { 3: '2', 'Ahornweg 6': 'Ahornweg 9', 'Ahornweg 9': 'Ahornweg 6', '2 Flaschen': '3 Flaschen', 'Ahornweg 6, gleich beim Gartentor.': 'Ahornweg 9, gleich beim Gartentor.', 'Zwei Flaschen. Die kommen sonst immer vom Lieferanten, aber den erreich ich nicht.': 'Drei Flaschen. Die kommen sonst immer vom Lieferanten, aber den erreich ich nicht.' } }],
  missing: [{ swap: { 'Birkenweg 6': 'Birkenweg 9', 'Zuletzt daheim, Birkenweg 9': 'Zuletzt daheim, Birkenweg 6', 'Daheim bei uns. Birkenweg 9.': 'Daheim bei uns. Birkenweg 6.' } }],
  carehome: [{ count: 12, swap: { '8 Kanister': '12 Kanister', 'Ah, die Menge! Acht Kanister, sagt sie.': 'Ah, die Menge! Zwölf Kanister, sagt sie.', 'Lindengasse 8': 'Lindengasse 12' } }],
  medicine: [{ count: 9, swap: { '6 Kühlboxen': '9 Kühlboxen', 'Moment, ich zähl nach. Sechs Boxen.': 'Moment, ich zähl nach. Neun Boxen.' } }],
  bus: [{ count: 17, helped: 17, swap: { 40: '70', '14 Leute, die Fahrerin mitgezählt': '17 Leute, die Fahrerin mitgezählt', 'Vierzehn, mit mir. Zwei Kinder sind dabei.': 'Siebzehn, mit mir. Zwei Kinder sind dabei.', 'Alle 14 aus dem Bus sind heil im Leuchtturm.': 'Alle 17 aus dem Bus sind heil im Leuchtturm.', 'Vierzehn und vierzig klingen am Funk fast gleich. Bei Zahlen fragt man lieber zweimal.': 'Siebzehn und siebzig klingen am Funk fast gleich. Bei Zahlen fragt man lieber zweimal.' } }],
  farm: [{ swap: { 'Unterer Kogelhof': 'Oberer Kogelhof', 'Oberer Kogelhof': 'Unterer Kogelhof', 'Der obere Kogelhof! Es gibt nämlich zwei, und jeder verwechselt uns.': 'Der untere Kogelhof! Es gibt nämlich zwei, und jeder verwechselt uns.' } }],
};
/** When the evening does not begin with the insulin, these sentences name nobody. */
export const OTHER_FIRST = {
  'Frau Moser bleibt inzwischen im Warmen. Der Jakob macht ihr einen Tee.': 'Der Jakob schaut inzwischen auf alle, die da warten.',
  'Frau Moser bleibt inzwischen im Leuchtturm. Der Jakob macht ihr einen Tee.': 'Der Jakob schaut inzwischen auf alle, die da warten.',
  'Nimm das Mesh-Gerät und schick das Insulin zuerst, Dringendes geht vor. Mich hörst weiter am PMR.': 'Nimm das Mesh-Gerät und schick deine Meldung. Mich hörst weiter am PMR.',
  'Pressiert nicht so wie das Insulin. Im Lauf der Nacht reicht.': 'Pressiert nicht. Im Lauf der Nacht reicht.',
  'Familie Moser': 'Eine Familie aus der Siedlung',
  'Du bist vom Funk? Gut. Die Frau Moser steht draußen vor der Tür und wartet auf dich.': 'Du bist vom Funk? Gut. Draußen vor der Tür wartet schon wer auf dich.',
  'Ich schau inzwischen auf die Frau Moser.': 'Ich schau inzwischen auf alle, die da warten.',
};
