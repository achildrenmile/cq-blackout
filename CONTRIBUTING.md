# Mitmachen bei CQ Blackout

*English below.*

Das Spiel soll Menschen für den Funk begeistern und zeigen, was er kann, zum Beispiel bei einem Blackout. Es ist ein offenes Projekt: Du musst weder programmieren können noch eine Funklizenz haben.

## Spielen und erzählen

Das hilft am meisten. Spiel eine Runde auf [cqblackout.oeradio.at](https://cqblackout.oeradio.at) und schreib uns, wie es war: [Rückmeldung geben](https://github.com/achildrenmile/cq-blackout/issues/new?template=rueckmeldung.yml).

- Welches Gerät und welcher Browser?
- Hat das Spiel geladen, und lief es flüssig?
- Wo wusstest du nicht weiter?
- Was hat dir gefallen, was nicht?

## Ideen

Gesucht sind neue Notfälle für den ersten Tag, Geschichten für die nächsten Tage, Funkarten, Orte, Leute und Zwischenfälle: [Idee schicken](https://github.com/achildrenmile/cq-blackout/issues/new?template=idee.yml). Wir lesen alles, können aber nicht alles umsetzen.

## Funkwissen

Stimmt etwas nicht, das im Spiel gesagt oder gerechnet wird? Schreib dazu, wie es richtig ist und woher du es weißt. Das Funkmodell steht in `src/radio/`, unsichere Werte sind mit `UNSURE` markiert.

## Feuerwehr, Rettung, Polizei, Krisenstab

Du bist bei einer Einsatzorganisation oder in einer Leitstelle? Dann hilft dein Blick besonders. Bis jetzt wurde diese Sicht nur von einer KI nachgespielt, geprüft hat es noch niemand von dort. Was stimmt nicht, was würde euch ärgern? Bitte keine internen Abläufe oder echten Einsätze hineinschreiben, Issues sind öffentlich.

## Code, Bilder und Ton

1. Bei größeren Sachen bitte zuerst ein Issue aufmachen, damit niemand umsonst arbeitet.
2. `npm install`, `npm run dev`, vor dem Pull Request `npm run typecheck` und `npm test`. Wie alles zusammenhängt, steht in [docs/architecture.md](docs/architecture.md).
3. Geschrieben wird in TypeScript, neue JavaScript-Dateien lässt `npm test` nicht durch. `npm run typecheck` prüft die Typen. Code, Kommentare und Commits sind auf Englisch. Das Spiel gibt es auf Deutsch und Englisch: Ein neuer deutscher Text braucht auch einen englischen in `lang/`, sonst bleibt `npm test` rot.
4. Bilder, Modelle und Ton nur, wenn sie von dir sind oder ihre Lizenz die Weitergabe erlaubt. Quelle und Lizenz gehören in [docs/assets.md](docs/assets.md).
5. Einen neuen Notfall baust du aus Text: Wie das geht, steht in [docs/architecture.md](docs/architecture.md) unter „A new case“. `npm test` spielt danach jeden Abend durch, der daraus werden kann.
6. Alle Stimmen kommen aus dem Computer. Neue oder geänderte gesprochene Sätze brauchen eine neue Aufnahme. Die musst du nicht selber machen: Trag den Satz in `PENDING` in `src/audio/voice-lines.ts` ein und schreib es in den Pull Request. Der Test bleibt rot, bis die Aufnahme da ist.
7. Jeder Pull Request wird automatisch getestet, und ein Browser spielt einen ganzen Abend durch (`evening`). Bleibt er stecken, steht im Protokoll, wo, und mit welchem Befehl du denselben Abend bei dir nachspielst. Sobald er in `main` übernommen ist, geht die neue Version von selbst live.
8. Um die Versionsnummer musst du dich nicht kümmern. Bemerken Spieler deine Änderung, schreib sie auf Deutsch und Englisch in [CHANGELOG.md](CHANGELOG.md) unter `## Next`. Die Nummer in `package.json` setzt der Betreiber: 0.x, solange das Spiel eine Beta ist, 1.0.0, wenn sie endet; letzte Zahl für Korrekturen, mittlere für Neues. Aus einer neuen Nummer wird nach dem Ausrollen von selbst ein Release.

### Schritt für Schritt zum Pull Request

Du brauchst ein GitHub-Konto, Git und [Node.js](https://nodejs.org) 26. Rechte in diesem Repo brauchst du keine.

1. Oben auf der [Projektseite](https://github.com/achildrenmile/cq-blackout) auf **Fork** klicken. Damit hast du deine eigene Kopie.
2. Kopie holen und einen Branch anlegen:
   ```bash
   git clone https://github.com/DEIN-NAME/cq-blackout.git
   cd cq-blackout
   git switch -c meine-aenderung
   npm install
   npm run dev      # Spiel unter http://localhost:5173
   ```
3. Ändern, ausprobieren (gern auch am Handy) und testen: `npm run typecheck` und `npm test`.
4. Speichern und hochladen:
   ```bash
   git add -A
   git commit -m "Say in a few English words what changes"
   git push -u origin meine-aenderung
   ```
5. Auf GitHub erscheint in deiner Kopie **Compare & pull request**. Kurz beschreiben, was sich ändert und warum, bei sichtbaren Änderungen mit Bild, und abschicken.
6. GitHub testet den Pull Request. Beim ersten Mal muss der Test eventuell erst freigegeben werden. Ist `test` rot, steht im Protokoll, woran es liegt. Einfach ausbessern und noch einmal hochladen, der Pull Request aktualisiert sich von selbst.
7. Der Betreiber des Projekts schaut drüber und übernimmt ihn. Ein paar Minuten später ist deine Änderung im Spiel.

## Was im Spiel gilt

- Alles ist erfunden: keine echten Personen, Vereine, Rufzeichen, Logos oder geschützten Zeichen.
- Es wird geholfen. Spannung ja, Gewalt und Grausames nein. Das Spiel soll ab etwa 12 Jahren passen.
- Fakten zu Funk und Vorsorge müssen stimmen.

Kein GitHub-Konto? Schreib an [kontakt@oeradio.at](mailto:kontakt@oeradio.at).

Issues sind öffentlich. Schreib bitte keine persönlichen Daten hinein. Was du beiträgst, steht wie das Spiel unter der [MIT-Lizenz](LICENSE).

---

# Contributing

The game wants to get people excited about radio and show what radio can do, for example in a blackout. You need neither code nor a radio licence to help.

- **Play and tell us:** [give feedback](https://github.com/achildrenmile/cq-blackout/issues/new?template=rueckmeldung.yml), in German or English. Device, browser, where you got stuck, what you liked.
- **Ideas:** new emergencies for day 1, stories for the next days, radio modes, places, people: [send an idea](https://github.com/achildrenmile/cq-blackout/issues/new?template=idee.yml). We read everything but cannot build everything.
- **Radio facts:** tell us what is wrong, how it should be, and your source.
- **Fire service, ambulance, police, crisis staff:** so far an AI has only simulated your point of view, nobody from these services has checked the game. Tell us what is wrong, but leave out internal procedures and real operations.
- **Code and assets:** open an issue first for bigger changes, run `npm run typecheck` and `npm test` before a pull request, write code and commits in English. The code is TypeScript, and `npm test` does not let new JavaScript files in. The game speaks German and English: a new German text also needs its English one in `lang/`, or `npm test` stays red. Only add assets you made or whose licence allows it, and list them in `docs/assets.md`.
- **New emergencies** are mostly text, see "A new case" in [docs/architecture.md](docs/architecture.md). All voices are made on a computer: put new or changed spoken lines into `PENDING` in `src/audio/voice-lines.ts` and say so in the pull request. The test stays red until they are recorded.
- **Pull request, step by step:** fork the repo, clone your fork, `git switch -c my-change`, `npm install`, `npm run dev`. Change and play it, run `npm run typecheck` and `npm test`, commit, push the branch to your fork and open a pull request to `main`. Say what changes and why, with a picture if it can be seen. GitHub tests it (the first time, the maintainer may have to start the test). If `test` is red, fix it and push again. The maintainer reviews and merges.
- **Going live:** every pull request is tested automatically, and a browser plays a whole evening (`evening`). If it gets stuck, the log says where, and gives the command to play the same evening on your computer. Once it is merged into `main`, the new version goes live by itself.
- **Version number:** leave it alone. If players notice your change, describe it in German and English in [CHANGELOG.md](CHANGELOG.md) under `## Next`. The maintainer sets the number in `package.json`: 0.x while in beta, 1.0.0 when the beta ends; last number for corrections, middle for new features. After going live, a new number becomes a release by itself.
- **Rules of the game world:** everything is invented (no real people, clubs, callsigns or logos), help arrives, no gore, suitable from about age 12, facts must be right.

Issues are public, so please leave out personal data. Contributions are licensed under the [MIT License](LICENSE).
