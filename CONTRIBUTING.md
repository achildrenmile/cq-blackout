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

Gesucht sind Geschichten für die nächsten Tage, Funkarten, Orte, Leute und Zwischenfälle: [Idee schicken](https://github.com/achildrenmile/cq-blackout/issues/new?template=idee.yml). Wir lesen alles, können aber nicht alles umsetzen.

## Funkwissen

Stimmt etwas nicht, das im Spiel gesagt oder gerechnet wird? Schreib dazu, wie es richtig ist und woher du es weißt. Das Funkmodell steht in `src/radio/`, unsichere Werte sind mit `UNSURE` markiert.

## Code, Bilder und Ton

1. Bei größeren Sachen bitte zuerst ein Issue aufmachen, damit niemand umsonst arbeitet.
2. `npm install`, `npm run dev`, vor dem Pull Request `npm test`. Wie alles zusammenhängt, steht in [docs/architecture.md](docs/architecture.md).
3. Code, Kommentare und Commits sind auf Englisch, die Texte im Spiel auf Deutsch.
4. Bilder, Modelle und Ton nur, wenn sie von dir sind oder ihre Lizenz die Weitergabe erlaubt. Quelle und Lizenz gehören in [docs/assets.md](docs/assets.md).
5. Jeder Pull Request wird automatisch getestet. Sobald er in `main` übernommen ist, geht die neue Version von selbst live.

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
3. Ändern, ausprobieren (gern auch am Handy) und testen: `npm test`.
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
- **Ideas:** stories for the next days, radio modes, places, people: [send an idea](https://github.com/achildrenmile/cq-blackout/issues/new?template=idee.yml). We read everything but cannot build everything.
- **Radio facts:** tell us what is wrong, how it should be, and your source.
- **Code and assets:** open an issue first for bigger changes, run `npm test` before a pull request, write code and commits in English and game text in German. Only add assets you made or whose licence allows it, and list them in `docs/assets.md`.
- **Pull request, step by step:** fork the repo, clone your fork, `git switch -c my-change`, `npm install`, `npm run dev`. Change and play it, run `npm test`, commit, push the branch to your fork and open a pull request to `main`. Say what changes and why, with a picture if it can be seen. GitHub tests it (the first time, the maintainer may have to start the test). If `test` is red, fix it and push again. The maintainer reviews and merges.
- **Going live:** every pull request is tested automatically. Once it is merged into `main`, the new version goes live by itself.
- **Rules of the game world:** everything is invented (no real people, clubs, callsigns or logos), help arrives, no gore, suitable from about age 12, facts must be right.

Issues are public, so please leave out personal data. Contributions are licensed under the [MIT License](LICENSE).
