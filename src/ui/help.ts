// The help sheet, opened from the title and from the pause menu. Plain data, ui.ts draws it: [heading, sentences, [term, meaning] pairs, sentences after them]. The player is about 12 and may never have used a radio.
// Who may use which radio: every sentence about it stands here, hints.ts takes its hint from here too.
export const LICENCE = {
  intro: 'Es gibt zwei Arten von Funk. Die eine darf jeder benutzen, die andere nur, wer eine Prüfung gemacht hat.',
  free: { name: 'Jedermannfunk: PMR, CB und Mesh', about: 'Darf jeder, ohne Prüfung, mit zugelassenen Geräten.', devices: [
    ['PMR-Gerät', 'Kleines Handgerät für Haus, Straße und Nachbarn.'], ['CB-Gerät', 'Am besten mit einer Antenne am Auto oder am Dach. Als Handgerät kommt es kaum weiter als PMR.'], ['Mesh-Gerät', 'Kurze Texte. Boxen auf Dächern und Bergen geben sie weiter.'],
  ] },
  ham: { name: 'Amateurfunk', about: 'Nur mit Prüfung, Bewilligung und eigenem Rufzeichen. Dafür mehr Leistung, Relais am Berg, Kurzwelle und Satellit.', devices: [
    ['Amateurfunk-Handgerät', '2 m und 70 cm, für Stadt und Umgebung.'], ['Am Funktisch', 'Kurzwelle bis in andere Länder, Funk über einen Satelliten und Morsen.'],
  ], more: ['Funkamateure reden sonst nur untereinander. Im Notfall dürfen sie auch Meldungen für andere weitergeben.', 'Im Amateurfunk nennt jeder sein Rufzeichen, am Anfang, am Ende und zwischendurch. Bei PMR, CB und Mesh gibt es keines. Die Rufzeichen im Spiel sind erfunden.'] },
  all: ['Am Funk hört jeder mit. Sag nur, was nötig ist.', 'Feuerwehr, Rettung und Polizei haben ihren eigenen Funk. Der gehört nur ihnen.'],
  hint: {
    free: 'PMR, CB und Mesh sind Jedermannfunk: Die darf jeder benutzen. Amateurfunk geht nur mit Prüfung, Bewilligung und Rufzeichen.',
    ham: '2 m und 70 cm sind Amateurfunk: nur mit Prüfung, Bewilligung und Rufzeichen. PMR, CB und Mesh darf jeder benutzen.',
  },
};
/** One part of the help. keys: what does what. */
type Part = [name: string, texts: string[] | null, keys?: string[][], more?: string[]];
export const HELP: Part[] = [
  ['Worum geht es?', [
    'In der ganzen Stadt ist der Strom weg. Handy und Internet auch. Du hilfst im Leuchtturm, so heißt die Anlaufstelle für alle, die Hilfe brauchen.',
    'Hör den Leuten zu, schreib ihre Meldung auf und funk sie an die Leitstelle. Die schickt Hilfe. Gerti ist über Funk bei dir und sagt dir, was als Nächstes kommt.',
    'Du kannst nichts kaputt machen und nicht verlieren.',
  ]],
  ['Steuerung am PC', null, [
    ['W A S D', 'gehen'], ['Maus', 'umsehen'], ['Umschalt', 'laufen'], ['E', 'reden, nehmen. Zum Aufstellen gedrückt halten'], ['R', 'Funkgerät nehmen oder einstecken'], ['1 bis 5', 'Gerät wählen'], ['T', 'sprechen, gedrückt halten'], ['J / N', 'Rücklesen stimmt / stimmt nicht'], ['G', 'Weg abkürzen'], ['L', 'Tagebuch'], ['M', 'Karte'], ['Esc', 'Funkgerät einstecken oder Pause'],
  ]],
  ['Funken und gehen', ['Mit dem Funkgerät in der Hand kannst du weitergehen und dich umsehen. „Weitergehen“ oder noch einmal R steckt es ein, nach einem Gespräch macht es das von selbst. Das PMR-Gerät bleibt immer eingeschaltet. Darüber hörst du Gerti. Willst du am PC auf einen Knopf klicken, klick einmal: Dann kommt der Mauszeiger. Ein Klick ins Bild oder eine Gehtaste bringt dich zurück.']],
  ['Steuerung am Handy', ['Halte das Handy quer. Der linke Daumen geht, der rechte schaut sich um: Wisch mit ihm über die rechte Hälfte. „Umdrehen“ dreht dich auf einmal nach hinten. Schiebst du links weiter hinaus, läufst du. Alles andere sind Knöpfe am Bildschirm. „Weitergehen“ steckt das Funkgerät ein.']],
  ['So geht eine Meldung hinaus', [
    '1. Zuhören: Frag nach, bis du weißt, wer was braucht, wo, wie viel und wie dringend.',
    '2. Aufschreiben: Deine Notizen stehen neben dem Zettel.',
    '3. Senden: Drück die Sprechtaste und halte sie. Am Mesh-Gerät tippst du statt zu sprechen. Hörst du nur Rauschen, ist etwas im Weg.',
    '4. Vergleichen: Gesprochenes liest dir die Leitstelle zurück. Stimmt etwas nicht, sag nein. Ein Text kommt genau so an, wie du ihn schreibst.',
  ]],
  ['Jeder Abend ist anders', [
    'Beim ersten Mal erklärt dir der Abend alles Schritt für Schritt. Danach warten andere Leute mit anderen Notfällen auf dich, jedes Mal drei von zwölf.',
    'Zweimal entscheidest du selber, zum Beispiel, welche Meldung zuerst hinausgeht. Falsch ist keine Antwort, geholfen wird allen.',
    'Vor dem Start wählst du Jahreszeit und Wetter, und ob du mit oder ohne Amateurfunkprüfung spielst.',
  ]],
  ['Der zweite Tag', [
    'Am zweiten Tag geht es weiter, vom frühen Morgen bis in die Nacht. Er dauert ungefähr eine halbe Stunde. Du wählst ihn vor dem Start bei „Tag“.',
    'Du kannst ihn auch spielen, ohne den ersten Abend zu kennen. Jahreszeit und Wetter wählst du wie am ersten Abend. Nur am Abend kommt in jedem Fall ein Unwetter, das gehört zur Geschichte.',
    'Was du in der Früh entscheidest, merkt man am Abend noch. Hörst du auf, geht es beim nächsten Mal an derselben Stelle weiter.',
    'Der erste Abend, der zweite und der dritte Tag werden getrennt gespeichert.',
    '„Selbst sprechen“ gibt es an allen drei Tagen, wo du etwas über Funk sagst. Die Taste und die Antworten zum Antippen bleiben immer da. Texte über Mesh tippst du, und wo es auf den Augenblick ankommt, drückst du die Taste.',
  ]],
  ['Der dritte Tag', [
    'Am dritten Tag geht die Geschichte zu Ende. Er beginnt, bevor es hell wird, und geht bis in den Abend. Auch ihn wählst du vor dem Start bei „Tag“.',
    'Du kannst ihn auch spielen, ohne die ersten beiden Tage zu kennen. Hast du sie gespielt, erinnern sich die Leute an manches, was du entschieden hast.',
    'Auch hier wählst du Jahreszeit und Wetter selber. Kommst du gleich vom zweiten Tag, bleibt beides, wie es war.',
  ]],
  ['Welcher Funk kann was?', [LICENCE.intro]],
  [LICENCE.free.name, [LICENCE.free.about], LICENCE.free.devices],
  [LICENCE.ham.name, [LICENCE.ham.about], LICENCE.ham.devices, LICENCE.ham.more],
  ['Für jeden Funk gilt', LICENCE.all],
  ['Wenn etwas nicht klappt', null, [
    ['Kein Ton', 'Tipp oder klick einmal ins Bild. Schau dann, ob die Lautstärke auf 0 % steht oder der Ton im Browser-Tab oder am Gerät aus ist.'], ['Zu laut, zu leise', 'Lautstärke und Musik stellst du in der Pause ein, oder vor dem Start in den Einstellungen.'], ['Es ruckelt', 'Stell die Grafik auf „Niedrig“ und schließ andere Tabs.'], ['Keine Maus im Bild', 'Klick ins Bild oder drück W, dann schaust du dich wieder um.'], ['Kein Weg', 'Der gelbe Pfeil zeigt den Weg. Mit „Weg abkürzen“ bist du gleich fast dort.'], ['Wo bin ich?', 'Die kleine Karte am Rand zeigt dich als Pfeil. Tipp darauf oder drück M, dann wird sie groß. Ausblenden kannst du sie im Menü.'], ['Weitermachen', 'Das Spiel merkt sich deinen Stand in diesem Browser. „Fortsetzen“ steht im Menü.'], ['Karte zum Abend', 'Am Ende bekommst du eine Karte zum Speichern. Sie entsteht auf deinem Gerät. Das Spiel schickt weder sie noch deinen Namen weg.'], ['Tipps', 'In der Pause kannst du sie ausschalten oder noch einmal von vorn zeigen lassen.'],
  ]],
  ['Und in echt?', ['In einem echten Notfall wähl den Notruf: 112, Feuerwehr 122, Polizei 133, Rettung 144. Geht kein Telefon: zur Anlaufstelle deiner Gemeinde, zur Feuerwehr oder zur Polizei.', 'Eine echte Anlaufstelle, mancherorts Leuchtturm genannt, ist für Notrufe und Auskunft da. Betten und Essen gibt es dort meistens nicht. Darum daheim vorsorgen: Wasser, Essen, Licht, Radio mit Batterien und die eigenen Medikamente.', 'Im Spiel macht die Leitstelle alles. In echt haben Feuerwehr, Rettung und Polizei eigene Leitstellen, und Decken oder Diesel teilt der Krisenstab ein. Funkamateure helfen beim Weitergeben.', 'Bei echten Einsätzen und Übungen machen das ausgebildete Freiwillige. Diese Geschichte ist erfunden und gehört zu keinem Verein. Auch die Stimmen sind nicht echt, sie kommen aus dem Computer.']],
];
export const ISSUES = 'https://github.com/achildrenmile/cq-blackout/issues';
