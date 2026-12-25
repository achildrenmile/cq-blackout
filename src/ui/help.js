// The help sheet, opened from the title and from the pause menu. Plain data, ui.js draws it. The player is about 12 and may never have used a radio.
// Who may use which radio: every sentence about it stands here, hints.js takes its hint from here too.
export const LICENCE = {
  intro: 'Es gibt zwei Arten von Funk. Die eine darf jeder benutzen, für die andere brauchst du eine Prüfung.',
  free: { name: 'Jedermannfunk: gleich einschalten', about: 'Ohne Prüfung und ohne Anmeldung. Dafür haben die Geräte wenig Leistung und reichen nicht weit.', devices: [
    ['PMR', 'Kleines Handfunkgerät zum Sprechen. Gut für kurze Wege.'], ['CB', 'Auch zum Sprechen, reicht etwas weiter als PMR.'], ['LoRa-Mesh', 'Textnachrichten. Jedes Gerät gibt sie an das nächste weiter, so kommen sie auch um einen Berg herum.'],
  ] },
  ham: { name: 'Amateurfunk: mit Prüfung', about: 'Du lernst, machst eine Prüfung und bekommst ein eigenes Rufzeichen. Dann darfst du mit mehr Leistung und auf vielen Frequenzen funken.', devices: [
    ['2 m, 70 cm', 'Handfunkgerät für die Stadt und die Berge rundherum.'], ['Am Funktisch', 'Kurzwelle bis in andere Länder, Funk über einen Satelliten und Morsen.'],
  ] },
  hint: {
    free: 'PMR, CB und LoRa-Mesh sind Jedermannfunk: Die darfst du ohne Prüfung benutzen. Für Amateurfunk brauchst du eine Prüfung.',
    ham: '2 m und 70 cm sind Amateurfunk, das darfst du mit deiner Prüfung. PMR, CB und LoRa-Mesh darf jeder benutzen.',
  },
};
export const HELP = [
  ['Worum geht es?', [
    'In der ganzen Stadt ist der Strom weg. Handy und Internet auch. Du hilfst im Leuchtturm, so heißt die Anlaufstelle für alle, die Hilfe brauchen.',
    'Hör den Leuten zu, schreib ihre Meldung auf und funk sie an die Leitstelle. Die schickt Hilfe. Gerti ist über Funk bei dir und sagt dir, was als Nächstes kommt.',
    'Du kannst nichts kaputt machen und nicht verlieren.',
  ]],
  ['Steuerung am PC', null, [
    ['W A S D', 'gehen'], ['Maus', 'umsehen'], ['Umschalt', 'laufen'], ['E', 'reden, nehmen, hinstellen'], ['R', 'Funkgerät nehmen oder einstecken'], ['1 bis 5', 'Gerät wählen'], ['T', 'sprechen, gedrückt halten'], ['J / N', 'Rücklesen stimmt / stimmt nicht'], ['G', 'Weg abkürzen'], ['L', 'Tagebuch'], ['M', 'Karte'], ['Esc', 'Funkgerät einstecken oder Pause'],
  ]],
  ['Funken und gehen', ['Mit dem Funkgerät in der Hand kannst du weitergehen und dich umsehen. „Weitergehen“ oder noch einmal R steckt es ein, nach einem Gespräch macht es das von selbst. Willst du am PC auf einen Knopf klicken, klick einmal: Dann kommt der Mauszeiger. Ein Klick ins Bild oder eine Gehtaste bringt dich zurück.']],
  ['Steuerung am Handy', ['Halte das Handy quer. Der linke Daumen geht, der rechte schaut sich um. Schiebst du links weiter hinaus, läufst du. Alles andere sind Knöpfe am Bildschirm. „Weitergehen“ steckt das Funkgerät ein.']],
  ['So geht eine Meldung hinaus', [
    '1. Zuhören: Frag nach, bis du weißt, wer was braucht, wo, wie viel und wie dringend.',
    '2. Aufschreiben: Deine Notizen stehen neben dem Zettel.',
    '3. Senden: Drück die Sprechtaste und halte sie. Hörst du nur Rauschen, ist etwas im Weg.',
    '4. Vergleichen: Die Leitstelle liest dir die Meldung vor. Stimmt etwas nicht, sag nein.',
  ]],
  ['Welcher Funk kann was?', [LICENCE.intro]],
  [LICENCE.free.name, [LICENCE.free.about], LICENCE.free.devices],
  [LICENCE.ham.name, [LICENCE.ham.about], LICENCE.ham.devices],
  ['Wenn etwas nicht klappt', null, [
    ['Kein Ton', 'Tipp oder klick einmal ins Bild. Schau dann, ob der Ton im Spiel, im Browser-Tab oder am Gerät aus ist.'], ['Es ruckelt', 'Stell die Grafik auf „Niedrig“ und schließ andere Tabs.'], ['Keine Maus im Bild', 'Klick ins Bild oder drück W, dann schaust du dich wieder um.'], ['Kein Weg', 'Der gelbe Pfeil zeigt den Weg. Mit „Weg abkürzen“ bist du gleich fast dort.'], ['Weitermachen', 'Das Spiel merkt sich deinen Stand in diesem Browser. „Fortsetzen“ steht im Menü.'], ['Tipps', 'In der Pause kannst du sie ausschalten oder noch einmal von vorn zeigen lassen.'],
  ]],
];
export const ISSUES = 'https://github.com/achildrenmile/cq-blackout/issues';
