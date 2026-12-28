# Day two, afternoon: script

## Für die Leserin oder den Leser von Feuerwehr oder Polizei

Danke fürs Lesen! Das ist der Entwurf für ein Kapitel eines kostenlosen Browserspiels. Es soll Lust aufs Funken machen und zeigen, was Funk bei einem Blackout kann. Stadt, Menschen und Rufnamen sind erfunden. Bitte keine Interna schreiben, ein „so nicht“ oder „eher so“ reicht.

**Was passiert.** Zweiter Tag ohne Strom. Im Westen der Stadt ist ein Funkmast ausgefallen. Die Geräte der Einsatzkräfte gehen noch von Gerät zu Gerät, ein paar Straßen weit, aber nicht mehr bis zur Leitstelle. Dazu gehen dort zwanzig Freiwillige von Haus zu Haus, die gar kein Funkgerät haben. Die Polizistin Kofler und der Feuerwehrkommandant Brandstätter kommen zum Funkteam. Die Freiwilligen bekommen kleine PMR-Geräte, die jeder benutzen darf. Die Spielerin oder der Spieler stellt zwei kleine Text-Relais („Mesh-Nodes“) auf, damit aus dem Westen wieder Nachrichten zur Leitstelle kommen. Dann reden am PMR-Kanal alle durcheinander, und jemand muss das Wort erteilen. So kommt ein quer stehender Lieferwagen weg, und die Rettung kommt durch. Am Schluss meldet ein Kind etwas, das dem Kommandanten nicht gefällt.

**Was wir nicht zeigen.** Keine taktischen Meldungen, keine Streifenstandorte, keine echten Netze, Orte oder Laufzeiten. Das Funkteam entscheidet nichts, es gibt nur weiter.

**Unsere Fragen**

1. Würden Sie in so einer Lage Funkhelfer von außen überhaupt einbinden? Wer entscheidet das, und wer wäre ihr Ansprechpartner?
2. Klingt der Satz richtig: „Der Funkmast hat keinen Strom mehr. Von Gerät zu Gerät geht's noch, aber nicht bis zur Leitstelle“?
3. Würden Kommandant oder Polizistin selbst ein PMR-Gerät in die Hand nehmen, oder nur die Freiwilligen?
4. Gehen Freiwillige wirklich von Haus zu Haus, und wer schickt sie: Gemeinde, Feuerwehr, jemand anderer?
5. Darf und würde die Feuerwehr einen Lieferwagen, der die Rettung behindert, mit der Seilwinde wegziehen? Muss die Polizei dabei sein?
6. Welche Art Nachricht dürfte ein Funkhelfer von Ihnen weitergeben, welche nie?
7. Eine alte Frau braucht heute noch Tabletten: Würde die Rettung sie mitbringen, oder wer sonst?
8. Reden Kofler und Brandstätter wie echte Kolleginnen und Kollegen? Welcher Satz klingt falsch?

---

Draft for approval, notes in English from here on. Continues [midday-script.md](midday-script.md); law and facts: [facts.md](facts.md). Format as in the morning script. New IDs begin with `d2a-`.

**The one new task:** *Plätze wählen*, choosing where two nodes stand and seeing on the map which houses they reach. The PMR net afterwards uses only known things (choosing who gets the word).

When, in addition: `leak` / `honest` / `evasive` from midday; `leak2` = a second careless sentence, here; `good` / `medium` / `poor` = how many houses the nodes reach.

## Scenes and time

Estimates: 5 seconds a line, shortcuts used. Nothing has been played.

| # | Scene | Place | Time |
|---|---|---|---|
| 1 | Brandstätter, wirklich | yard | 0:50 |
| 2 | Veras zweite Karte | radio desk | 1:00 |
| 3 | Zwei Kästen | town, then map | 1:50 |
| 4 | Einer nach dem andern | radio desk | 1:50 |
| 5 | Hut ab | radio desk | 0:45 |
| 6 | Wumm (closing beat) | yard | 0:30 |
| | **Whole section** | | **about 6:45** |

## Scene 1: Brandstätter, wirklich

**Sees.** A fire engine at the drive. A calm, grey man in fire gear warms his hands on a cup (summer: wipes his neck). Winter: thick snow. Summer: glaring light, a tower of cloud.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2a-kofler-good` | Frau Kofler | Kommen Sie mit. Wer am Funk vorher nachdenkt, den kann ich brauchen. | no `leak` |
| `d2a-kofler-honest` | Frau Kofler | Kommen Sie mit. Sie haben einen Fehler gemacht und ihn gleich zugegeben. Das reicht mir. | leak, honest |
| `d2a-kofler-cool` | Frau Kofler | Kommen Sie mit. Und bitte: Was Sie nicht sagen, kann keiner hören. | leak, evasive |
| `d2a-boss-0` | Brandstätter | Brandstätter, Feuerwehr. Ja, ich heiß wirklich so. | all |
| `d2a-boss-1` | Brandstätter | Der Funkmast im Westen hat keinen Strom mehr. Von Gerät zu Gerät geht's noch, aber nicht bis zur Leitstelle. | all |
| `d2a-kofler-0` | Frau Kofler | Und zwanzig Freiwillige gehen dort von Haus zu Haus. Die haben gar kein Funkgerät. | all |

Button: „Dann PMR für die Freiwilligen. Und Mesh für den Weg zur Leitstelle.“

With the exam also: „Ich komm mit Amateurfunk hinüber.“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2a-boss-ham` | Brandstätter | Darf ich da selber hineinreden? ... Nur mit Prüfung. Gut, dann sag ich's dir, und du gibst es weiter. | exam, asked |

Jakob puts a box on the table:

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2a-sets` | Jakob | Acht Funkgeräte, alle geladen. Wer seines verliert, wäscht heut ab. | all |

## Scene 2: Veras zweite Karte

**Sees.** The west of the town, drawn by hand. *Text only* in the corner: „Diesmal mit ALLEN Türmen. Vera.“ Three streets climb towards the wood: Schulstraße, Zirbengasse, Stollenweg. The houses are small empty squares.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2a-map-0` | Jakob | Zwei Nodes haben wir noch. Drinnen in den Häusern im Westen kommt fast nichts an. | all |
| `d2a-map-1` | Niko | Einen trag ich! Dort, wo's steil ist. Du nimmst den anderen. | all |
| `d2a-map-2` | Niko | Der Hochstand im Wald, das ist es! Höher geht's nicht! | all |
| `d2a-map-3` | Jakob | Hoch ist gut. Aber schau auch, was davor steht. | all |

**Choice: one place for each.** The map shows a word to each place, no result yet.

| Who | Place | What the map says |
|---|---|---|
| Player | **Schuldach** | „fest, nah, zwischen großen Häusern“ |
| Player | **Sonnwendhof, dritter Stock** | „hoch, freier Blick nach Westen. Herr Petek fragen!“ |
| Player | **Brücke am Bach** | „tief, aber die Zirbengasse liegt genau davor“ |
| Niko | **Hochstand** | „ganz oben, mitten im Wald“ |
| Niko | **Stollenweg, Straßenlaterne** | „mitten zwischen den Häusern, steiler Weg“ |

### What the places are worth

Calculated with the game's radio model and its map (127 houses, node at the place, 45 dB for walls, the hill node included). So the lesson is real: the highest place helps least, because the wood stands in front of it.

| Player + Niko | Stollenweg | Zirbengasse | Schulstraße | |
|---|---|---|---|---|
| nothing, only the hill | 49 % | 16 % | 78 % | |
| Schuldach + Hochstand | 63 % | 19 % | 84 % | `poor` |
| Sonnwendhof + Hochstand | 83 % | 42 % | 94 % | `medium` |
| Brücke + Hochstand | 83 % | 70 % | 96 % | `medium` |
| Schuldach + Stollenweg | 100 % | 86 % | 96 % | `good` |
| Sonnwendhof + Stollenweg | 100 % | 86 % | 100 % | `good` |
| Brücke + Stollenweg | 97 % | 95 % | 100 % | `good` |

## Scene 3: Zwei Kästen

**Does.** Walks to the chosen place, shortcut offered as in the morning (Sonnwendhof 140 m, Schuldach 420 m, Brücke 570 m). Sets up the node by holding the key, as on day one, without the gust.

What waits there:

- **Schuldach**, *text only*: „Auf dem Dach liegt ein Fußball. Darauf steht mit Filzstift: 3B. Du schießt ihn hinunter. Irgendwer jubelt.“
- **Brücke**, *text only*: „Unter dir rinnt der Bach. Man sieht jeden Stein.“ (Important in summer, see scene 6.)
- **Sonnwendhof**: Herr Petek, seen for the first time.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2a-petek-glad` | Herr Petek | Kommen S' herein! Ein Kasten fürs Fenster? Stellen S' ihn gleich neben den Eierlikör. | Sonnwendhof, water first |
| `d2a-petek-gruff` | Herr Petek | Sie sind das! Tragen tu ich heut nichts mehr, mein Kreuz. Aber das Fenster mach ich Ihnen auf. | Sonnwendhof, node first |

While the player works, Niko calls:

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2a-niko-wood` | Niko, **Radio** | Ich bin ganz oben! Aber ... ich seh nur Bäume. | Hochstand |
| `d2a-niko-street` | Niko, **Radio** | Der Kasten hängt! Eine Frau hat mir die Leiter gehalten, und ein Bub hat gesagt, wo links ist. | Stollenweg |

The boy is Paul, eight years old, who calls himself „Fuchs“. Niko's borrowed radio belongs to his friend „Adler“.

**The moment.** Both lamps turn green. On the map one little square after the other fills with light, street by street. No sound but small clicks. Then:

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2a-cover-good` | Jakob, **Radio** | Schau auf die Karte! Fast jedes Haus leuchtet. Die Vera hat grad getanzt. | good |
| `d2a-cover-medium` | Jakob, **Radio** | Schön, da geht schon viel! Nur in der Zirbengasse sind noch Löcher. | medium |
| `d2a-cover-poor` | Jakob, **Radio** | Hm. Viel mehr als vorher leuchtet da nicht. Da steht was davor. | poor |

**Choice** (only `medium` and `poor`, once): „Einen Node umstellen“ → choose again, the change takes a few seconds on the map / „So lassen, die Leute warten“. What stands now counts until the evening.

## Scene 4: Einer nach dem andern

**Place.** Radio desk. Three people press the key at the same moment. The radio squeals. *Text only*: „Hier Kof… …winde… …uppe für vier… …quer!“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2a-net-0` | Jakob | Jetzt reden alle auf einmal! Da muss einer sagen, wer dran ist. Mach du das. | all |

**Does.** Gives the word: „Kofler, bitte.“ / „Brandstätter, bitte.“ / „Der mit der Suppe, bitte.“ Any order. Who waits, waits: *text only* „Alle anderen: Pause.“ Each speaks once.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2a-net-kofler` | Frau Kofler, **Radio** | Bei der Schule steht ein Lieferwagen quer. Die Rettung kommt nicht vorbei, und vom Fahrer fehlt jede Spur. | all |
| `d2a-net-boss` | Brandstätter, **Radio** | Wir stehen beim Bach, zwei Mann und eine Seilwinde. Was brauchst du? | all |
| `d2a-net-toni` | Toni, **Radio** (voice `air2`) | Da ist der Toni. Der mit dem ... na ja, mit dem Gratis. Ich hab vierzig Suppen in der Schubkarre! | all |

The unknown voice of the morning has a name and a wheelbarrow.

**Choice: who helps whom?**

- „Brandstätter für Kofler: Bei der Schule wartet Arbeit für die Seilwinde.“ → goes on
- „Toni für Kofler: Kannst du den Wagen wegschieben?“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2a-net-push` | Toni, **Radio** (voice `air2`) | Ich probier's! ... Nein. Aber jetzt ist die Suppe verschüttet. Neununddreißig. | asked |
| `d2a-net-done` | Brandstätter, **Radio** | Wagen steht gerade, die Rettung ist durch. So geht das, wenn einer nach dem andern redet. | all |
| `d2a-net-empty` | Toni, **Radio** (voice `air2`) | Und welche Häuser im Stollenweg sind leer? Dann stell ich dort keine Suppe hin. | all |

**Choice.** The shop of midday comes back, in a friendly voice:

- „Nicht am Funk, Toni. Komm kurz her, dann zeig ich's dir auf der Karte.“
- „Nummer eins und sieben. Dort ist niemand.“ → `leak2`

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2a-leak-learned` | Frau Kofler, **Radio** | Gut gemacht. Beim ersten Mal ist's ein Fehler, beim zweiten Mal wär's eine Gewohnheit. | leak, not leak2 |
| `d2a-leak-new` | Frau Kofler, **Radio** | Das war jetzt eine Einladung für die Falschen. Ich schau, dass dort wer steht. | leak2, no leak before |
| `d2a-leak-again` | Frau Kofler, **Radio** | Das haben wir heut schon einmal gehabt. Ich stell wen hin. Schon wieder. | leak and leak2 |

If there was no leak at all, Frau Kofler says nothing, but Toni does, *text only*: „Ah. Weil da jeder mithört. Gscheit.“ Nothing is stolen in the Stollenweg, somebody stands there now; it only costs a helper.

## Scene 5: Hut ab

The mesh device beeps. The first words out of the west, *text only*:

> „Stollenweg 9: Frau Resch, 81, hat ihre Herztabletten nur mehr bis heute Abend. Sonst geht es uns gut.“

With `poor` it arrives with holes („Frau R…, 81, hat ihre … nur mehr bis …“) and the player asks once: „Bitte noch einmal.“ Then it is complete.

**Does.** One press sends it on. *Text only*, dispatch centre: „Verstanden. Die Rettung bringt sie mit, sie ist schon in der Schulstraße.“ So the van had to go first.

Then, *text only*: „Hier Fuchs. Ich bin 8. Mein Kasten kann SCHREIBEN! Ist der Adler bei euch?“ Answers: „Adler ist hier und winkt.“ / „Fuchs, hier Funkbrücke 7. Du schreibst sehr gut.“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2a-boss-hat` | Brandstätter, **Radio** | Ich hab grad mit der Leitstelle geschrieben. Mit so einem Kästchen! Hut ab. Und der sitzt fest, der Helm. | all |

## Scene 6: Wumm (closing beat)

**Place.** Yard, the light goes. Brandstätter brings his radio back to be charged. The mesh device beeps once more.

- Winter, *text only*: „Hier Fuchs. Hinter unserem Haus hat es WUMM gemacht. Ganz tief im Schnee. War das der Adler?“
- Summer, *text only*: „Hier Fuchs. Unser Bach ist auf einmal ganz braun. In der Früh hab ich noch die Steine gesehen.“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2a-end-winter` | Brandstätter | Wumm? ... Das ist kein Adler. Das ist der Schnee am Hang. | winter |
| `d2a-end-summer` | Brandstätter | Braun? Bei uns hat's noch keinen Tropfen geregnet. Oben schon. | summer |
| `d2a-end-0` | Brandstätter | Zeig mir auf der Karte, wo der Bub wohnt. | all |

The finger on the map goes up the Stollenweg, to the last house but one, right under the slope. Cut to black. *Text only*: „Tag 2, Abend. Fortsetzung folgt.“

## Remembered for the evening

| What | Values | Used |
|---|---|---|
| Nodes | good / medium / poor | how often the player must ask back |
| Second leak | yes / no | end of the day |
| Paul („Fuchs“), Frau Resch | known | evening |
| Toni | has a name | evening |
| Herr Petek | seen or only heard | evening |

## Lines to record

**33 lines, each in German and English: 66 recordings.**

| Voice | Lines |
|---|---|
| Brandstätter | 9 |
| Frau Kofler | 8 |
| Jakob | 7 |
| Niko | 4 |
| Toni | 3 |
| Herr Petek | 2 |

**New voice:** Brandstätter, a man of about 55, low, slow, dry. Toni is `air2`; that voice must now be kept free for him.

At most ten spoken lines stand before a decision (scene 1 to the choice of places, with exam).

## Where to cut

1. The wrong answer with the wheelbarrow and the football (10 s).
2. `d2a-boss-hat`, `d2a-map-2` (10 s).
3. Moving a node afterwards: then what is placed stays (15 s).
4. Three voices in the net become two: Toni speaks alone later (20 s).
5. Last: the net as a whole (1:50). The van is then cleared in one written line. The nodes must stay, they are the heart.

## Facts and sources

Law, radio and procedure: [facts.md](facts.md), sections 1 to 3 and 5.

| Said in the game | Basis | Certainty |
|---|---|---|
| Without its mast a service radio still reaches others nearby, not the dispatch centre | facts.md 3 | clear in principle, no range in the game („ein paar Straßen“ is not said) |
| PMR sets go to helpers without a service radio | facts.md 2a, 3 | allowed for everybody; whether police and fire crews would hold one is question 3 |
| Only somebody with the exam speaks on amateur radio | facts.md 1b | clear; no exception in the game |
| Height alone is not enough, free view counts | game model, calculated 28 December 2026; facts.md 5 | clear in principle, the percentages are those of the game |
| „Wumm“ in the snow is a sign of danger | <https://www.alpenverein.de/artikel/schneearten-und-lawinenprobleme_9dd5da22-d444-410c-92bf-61af0c6557bc> and Austrian press, search results, not read in full | well known. Usually heard by somebody walking on the snow, so a boy in the garden is a stretch |
| A brook that turns brown | my suggestion, no source found | **open**, ask the reader |

**Not verified:** everything in the list of questions above.

## Contradictions with the plan or the code

1. **"Their radio fails because batteries are empty"** → a mast is down, the short way still works.
2. **Two new tasks in the plan** (nodes and PMR net). Only the placing is built as new; the net is a talk in which the player chooses who speaks.
3. **The west, not the south.** In the game's terrain the south is flat and the hill node reaches it well. The west has the slope, the wood and the weak spots. Midday's last lines now say „im Westen“.
4. **The model needs a loss for walls** at houses, as it has for people who call (`CALLERS`). Without it the hill already reaches almost every street.
5. **Niko carries a node where the player cannot go:** kept, as the steep places.

## My calls

1. The commander is called Brandstätter („einer, der brennt“), and knows the joke.
2. The first voice of the rumour is now Toni, who makes good with soup.
3. The careless question comes from somebody nice again.
4. The highest place is the worst. Niko's enthusiasm is the wrong advice, Jakob's hint the right one.
5. Paul, „Fuchs“, writes and never speaks, so no child's voice is needed.
