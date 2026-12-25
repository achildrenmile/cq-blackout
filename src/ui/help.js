// The help sheet, opened from the title and from the pause menu. Plain data, ui.js draws it. The player is about 12 and may never have used a radio.
export const HELP = [
  ['Worum geht es?', [
    'In der ganzen Stadt ist der Strom weg. Handy und Internet auch. Du hilfst im Leuchtturm, so heißt die Anlaufstelle für alle, die Hilfe brauchen.',
    'Hör den Leuten zu, schreib ihre Meldung auf und funk sie an die Leitstelle. Die schickt Hilfe. Gerti ist über Funk bei dir und sagt dir, was als Nächstes kommt.',
    'Du kannst nichts kaputt machen und nicht verlieren.',
  ]],
  ['Steuerung am PC', null, [
    ['W A S D', 'gehen'], ['Maus', 'umsehen'], ['Umschalt', 'laufen'], ['E', 'reden, nehmen, hinstellen'], ['R', 'Funkgerät'], ['1 bis 5', 'Funkart wählen'], ['T', 'sprechen, gedrückt halten'], ['J / N', 'Rücklesen stimmt / stimmt nicht'], ['G', 'Weg abkürzen'], ['L', 'Tagebuch'], ['M', 'Karte'], ['Esc', 'Pause'],
  ]],
  ['Steuerung am Handy', ['Halte das Handy quer. Der linke Daumen geht, der rechte schaut sich um. Schiebst du links weiter hinaus, läufst du. Alles andere sind Knöpfe am Bildschirm.']],
  ['So geht eine Meldung hinaus', [
    '1. Zuhören: Frag nach, bis du weißt, wer was braucht, wo, wie viel und wie dringend.',
    '2. Aufschreiben: Deine Notizen stehen neben dem Zettel.',
    '3. Senden: Drück die Sprechtaste und halte sie. Hörst du nur Rauschen, ist etwas im Weg.',
    '4. Vergleichen: Die Leitstelle liest dir die Meldung vor. Stimmt etwas nicht, sag nein.',
  ]],
  ['Welcher Funk kann was?', null, [
    ['PMR', 'Kleines Handfunkgerät ohne Prüfung. Gut für kurze Wege.'], ['Mesh', 'Textnachrichten. Jede Box gibt sie an die nächste weiter, so kommen sie auch über einen Berg.'], ['CB', 'Funk ohne Prüfung, etwas mehr Reichweite als PMR.'], ['2 m, 70 cm', 'Nur mit Amateurfunkprüfung. Am Funktisch gibt es dann auch Kurzwelle, Satellit und Morsen.'],
  ]],
  ['Wenn etwas nicht klappt', null, [
    ['Kein Ton', 'Tipp oder klick einmal ins Bild. Schau dann, ob der Ton im Spiel, im Browser-Tab oder am Gerät aus ist.'], ['Es ruckelt', 'Stell die Grafik auf „Niedrig“ und schließ andere Tabs.'], ['Kein Weg', 'Der gelbe Pfeil zeigt den Weg. Mit „Weg abkürzen“ bist du gleich fast dort.'], ['Wo bin ich?', 'Die kleine Karte am Rand zeigt dich als Pfeil. Tipp darauf oder drück M, dann wird sie groß. Ausblenden kannst du sie im Menü.'], ['Weitermachen', 'Das Spiel merkt sich deinen Stand in diesem Browser. „Fortsetzen“ steht im Menü.'],
  ]],
];
export const ISSUES = 'https://github.com/achildrenmile/cq-blackout/issues';
