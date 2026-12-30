# Day two, evening: script

In the game since 0.6.0 (`?day=2&part=evening` begins there in a test build). Michael decided that nobody from the emergency services reads it beforehand; what proves wrong is put right later. The open questions stand in `unverified.md`, collected with those of the afternoon. Continues [afternoon-script.md](afternoon-script.md); law and facts: [facts.md](facts.md). New IDs begin with `d2e-`.

**The one new task:** *Die Liste führen*. Four houses, fourteen people, three columns: „noch oben“, „unterwegs“, „da“. Each message moves people. In the end the numbers must agree, and they do not.

When, in addition: `good` / `medium` / `poor` = the nodes of the afternoon.

## As built

**The four seasons.** The task is the same in every season and the storm comes whatever weather was chosen. Only the reason changes, and what day three finds in the morning (`src/story/night-reason.ts`):

| | Winter | Spring | Summer | Autumn |
|---|---|---|---|---|
| Storm | heavy, wet snow | rain that does not stop | thunderstorm | gale, no thunder |
| Why the houses are cleared | avalanche | the brook may flood the road and cut them off | debris flow | trees may fall on them |
| Heard in scene 5 | a deep, long sound | the same | the same | trees that break, one after the other |
| Begins, with exam / without | 17:05 / 17:30 | 18:35 / 19:00 | 19:05 / 19:30 | 17:45 / 18:10 |
| „zuletzt gehört“ at the earliest | 19:52 | 20:27 | 20:52 | 20:07 |

It is only heard, never seen, and nobody is there.

Where the game differs from the scenes below:

- Of everything under "Sees" only text exists: snow or rain in the door, the people of the Stollenweg, the lanterns, the cake, the swinging lamp and the hall by night are told in short windows, not shown. The Stollenweg is nowhere to be walked to.
- The storm that grows louder, the sound far away and the trembling cups were added later, see "Sounds" in [technical-plan.md](technical-plan.md#sounds).
- Two arrivals are written into the list at the door (Lipp and Hirt, then Ploner and number nine). Whoever notices that only two of number nine have come in may leave the house on "unterwegs"; the sentence before the choice then says 11 instead of 14.
- A house is moved as a whole with one tap, „Stimmt so“ hands the list in. A wrong list stays open: Gerti points at the house, the second time she says the column as well.
- With the exam Familie Lipp is on the way already, so message 1 is left out.
- With `poor` the text about number nine has a hole too.
- The last page has a line about Herr Ploner, and the line about the little shop tells whether Frau Kofler was told honestly.
- A missing memory of the nodes (`null`) counts as good and has no line on the page.

Measured at reading speed in the browser (`CQ_READ=1 node tools/dev/evening.ts`): 6:25 without the exam and with good nodes, 7:04 with the exam and poor nodes.

Code: `story/day2-evening.ts` (scenes), `day2-list.ts` (the list), `day2-evening-content.ts` (texts), `day2-memory.ts` (what the day remembers), `day2-whole.ts` (the joint of the four sections), `ui/day2-sheet.ts` (the paper), `day2-evening-stage.ts` (the world).

- Whoever sits or stands at the desk waits until the player is there, the goal shows him the way back. The radio and the mesh device reach him everywhere.
- Fox writes his last words before number nine sets out, not after he has left his box.
- Frau Kofler says why house numbers may be named tonight: she stands at the bottom of the road and lets nobody up.

## Scenes and time

| # | Scene | Place | Time |
|---|---|---|---|
| 1 | Die Warnung | radio desk | 1:20 |
| 2 | Vierzehn | radio desk | 0:50 |
| 3 | Die Liste | radio desk, hall | 2:15 |
| 4 | Dreizehn | hall | 1:00 |
| 5 | Zuletzt gehört | hall | 0:35 |
| 6 | Zwei Stunden | hall, warm room | 1:20 |
| | **Whole section** | | **about 7:20** |

`poor` adds about 20 seconds of asking back.

## Scene 1: Die Warnung

**Time cut.** Only the clock tells it, see the table above.

**Sees.** Winter: snow falls straight and thick, the yard lamp has a white halo. Spring: thick rain, water stands in the yard. Summer: yellow-grey light, the first gust. Autumn: wind from the mountain, the trees bend.

**With exam: the player fetches the warning himself.** Radio desk, 2 m, known way of calling. Jakob brings it to the commander while the player writes.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2e-warn-winter` | Seewalden, **Radio** | OE0KTF von OE0XSW. Bei uns schneit es seit Mittag, nass und schwer. Eine Lawine ist auf die Straße abgegangen. Die Straße war gesperrt, verletzt ist niemand. | exam, winter |
| `d2e-warn-spring` | Seewalden, **Radio** | OE0KTF von OE0XSW. Bei uns schüttet es seit Mittag. Der Bach ist über die Ufer gegangen, das Wasser steht auf der Straße. Die war gesperrt, verletzt ist niemand. | exam, spring |
| `d2e-warn-summer` | Seewalden, **Radio** | OE0KTF von OE0XSW. Das Gewitter war grad bei uns. Der Hang ist abgerutscht, Schlamm und Steine liegen auf der Straße. Die war gesperrt, verletzt ist niemand. | exam, summer |
| `d2e-warn-autumn` | Seewalden, **Radio** | OE0KTF von OE0XSW. Bei uns geht seit Mittag ein schwerer Sturm. Dächer hat es abgedeckt, Bäume liegen auf der Straße. Die war gesperrt, verletzt ist niemand. | exam, autumn |
| `d2e-warn-over` | Seewalden, **Radio** | Jetzt zieht es zu euch hinüber. Passt auf euch auf. 73. | exam |

One press sends it on to the dispatch centre.

**Without exam** the same news comes from the dispatch centre, *text only*, half an hour later:

- Winter: „Meldung aus Seewalden: Schwerer, nasser Schnee, eine Lawine ist auf eine gesperrte Straße abgegangen. Das Wetter zieht zu Ihnen.“
- Spring: „Meldung aus Seewalden: Starkregen, ein Bach ist über die Ufer gegangen, Wasser steht auf einer gesperrten Straße. Das Wetter zieht zu Ihnen.“
- Summer: „Meldung aus Seewalden: Schweres Gewitter, ein Hang ist auf eine gesperrte Straße abgerutscht. Es zieht zu Ihnen.“
- Autumn: „Meldung aus Seewalden: Schwerer Sturm, Dächer abgedeckt, Bäume liegen auf einer gesperrten Straße. Er zieht zu Ihnen.“

The difference: with the exam Brandstätter had time to ring at the first door, and Familie Lipp is already on the way when the list begins. Nobody comes to harm the other way.

Then for everybody, *text only*, dispatch centre over mesh:

- Winter: „Die Bürgermeisterin hat die Räumung des oberen Stollenwegs angeordnet. Die Lawinenkommission sagt: noch heute. Durchführung: Feuerwehr, Kommandant Brandstätter. Aufnahme: Leuchtturm Mitte.“
- Spring: „… angeordnet. Steht die Straße unter Wasser, kommt dort niemand mehr heraus. …“
- Summer: „… angeordnet, bevor das Gewitter da ist. …“
- Autumn: „… angeordnet, bevor der Sturm da ist. Dort können Bäume auf die Häuser fallen. …“

## Scene 2: Vierzehn

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2e-boss-0` | Brandstätter | Also. Das obere Ende, vier Häuser, vierzehn Leute. Wir gehen von Tür zu Tür. | all |
| `d2e-boss-winter` | Brandstätter | Wir räumen nicht, weil was passiert ist. Wir räumen, damit nichts passiert. | not summer |
| `d2e-boss-summer` | Brandstätter | Jetzt haben wir noch Zeit. Wenn der Schlamm kommt, haben wir keine mehr. | summer |
| `d2e-boss-1` | Brandstätter | Du führst die Liste. Fertig ist einer erst, wenn er da bei euch durch die Tür geht. | all |
| `d2e-kofler-0` | Frau Kofler | Ich stell mich jetzt unten an die Straße. Hinauf kommt mir keiner mehr, auch nicht wegen der Katze. Drum dürfen Sie die Hausnummern heut am Funk sagen. | all |
| `d2e-gerti-0` | Gerti | Und ich setz mich neben dich. Aber reden tust du. | all |

Jakob stands at the door with a pencil. **The list**, one sheet:

> Nr. 3: Familie Lipp, 4 Leute (und ein Hund)
> Nr. 5: Herr Ploner, 1
> Nr. 9: Frau Resch, Paul und seine Mama, 3
> Nr. 11: Familie Hirt, 6
> **Zusammen 14**

Button: „Liste liegt bereit. Funkbrücke 7 hört.“

## Scene 3: Die Liste (the new task)

**How it plays.** Messages come in, spoken on PMR or written over mesh. The player taps the house and the column. A wrong tap can be taken back; Gerti points with the pencil after 25 seconds. No clock. Outside the weather gets louder with every house.

**What the nodes of the afternoon do**

| Nodes | Effect |
|---|---|
| good | every message comes whole |
| medium | one has a hole where the number should be: „Nr. 11: … Leute, gehen los.“ → button „Bitte die Zahl noch einmal.“ |
| poor | two have holes, and Brandstätter has to repeat once |

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2e-weak` | Brandstätter, **Radio**, weak | Ich hör dich schlecht! Noch einmal, langsam! | poor |

**Message 1**, *text only*: „Nr. 3: 4 Leute und der Hund gehen los. Der Hund zieht vorn.“

**Message 2**

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2e-list-11` | Brandstätter, **Radio** | Nummer elf, sechs Leute, zu Fuß. Die Mutter hat heut Geburtstag. Die Torte kommt mit, da war nichts zu machen. | all |

**Message 3**

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2e-list-5` | Brandstätter, **Radio** | Nummer fünf. Der Herr Ploner sitzt im Sessel und geht nicht. Er hat schon ärgeres Wetter gesehen, sagt er. | all |

**Choice: who talks to him?** Both ways work.

- „Herr Petek, kennen Sie den Herrn Ploner?“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2e-ploner-petek` | Herr Petek, **Radio** | Ploner, alter Sturkopf! Ich komm auch hinüber, mit dem Eierlikör. Wennst nicht da bist, trink ich deinen mit! | Petek |

- „Sag ihm, wir haben ein Bett am Fenster. Und Torte.“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2e-ploner-cake` | Brandstätter, **Radio** | Er fragt, was für eine. ... Nuss. ... Er hat schon einen Schuh an. | cake |

*Text only*: „Nr. 5: 1 Person geht los. Den Sessel hat er zugesperrt.“

**Message 4**, *text only*: „Nr. 9: 3 Leute heraus. Frau Resch kann nicht so weit gehen.“ A second radio crackles, CB, channel 9:

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2e-rudi-0` | Rudi, **Radio** | Da ist der Milchmann. Ich steh unten bei der Sperre. Eine Dame hat bei mir vorn Platz. | all |

Button: „Danke, Rudi. Fahr vorsichtig.“ This is the clue for scene 4. Gerti writes nothing down, she only raises an eyebrow.

*Text only*, last one: „Hier Fuchs. Ich hab meinen Kasten am Fensterbrett gelassen. Der passt aufs Haus auf.“

## Scene 4: Dreizehn

**Sees.** The door of the Leuchtturm opens again and again. Snow or rain blows in, and people: a dog first, then lanterns, children, a cake covered with a jacket. In autumn wind and rain blow in. Jakob touches each one on the shoulder and counts.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2e-count-0` | Jakob | Dreizehn. Ich hab zweimal gezählt. Den Hund auch, aber extra. | all |
| `d2e-count-1` | Brandstätter, **Radio** | Dreizehn? Dann geh ich noch einmal hinauf. Sag mir, zu welchem Haus. | all |

The music stops. The list lies open, everybody in the hall is quiet.

**Choice**

- „Halt, bleib herunten! Frau Resch fährt mit Rudi. Kanal 9!“ → right
- „Nummer neun, bitte.“ → he looks into the list of his own crew before he moves; nobody goes up for nothing
- „Herr Ploner fehlt!“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2e-count-nine` | Brandstätter, **Radio** | Neun hab ich selber zugesperrt, da ist keiner mehr. Denk nach: Wer ist nicht zu Fuß gegangen? | asked |
| `d2e-count-ploner` | Jakob | Der Ploner? Der sitzt neben mir und erklärt mir, wie man zählt. | asked |

The player takes the CB microphone: „Rudi, wo bist du? Hast du Frau Resch?“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2e-rudi-1` | Rudi, **Radio** | Ja freilich! Wir stehen schon bei euch im Hof. Sie erzählt mir nur noch die Geschichte fertig. | all |
| `d2e-count-2` | Jakob | Vierzehn! | all |
| `d2e-boss-2` | Brandstätter, **Radio** | Vierzehn. Da oben ist keiner mehr. Wir kommen heim. | all |

People clap. Frau Resch walks in on Rudi's arm and asks who all these people are waiting for.

## Scene 5: Zuletzt gehört

Tea, wet coats, the cake is cut. Brandstätter comes in, white with snow or dripping. Then it comes, and only as this: a deep, long sound, far away (autumn: a crack, another, then many). The cups tremble. The lamp swings. The dog gets up. Nobody speaks.

The mesh device beeps. *Text only*, like the message that began the day:

> „Fuchs, Stollenweg 9: zuletzt gehört 19:52“ (winter; the others see the table at the top)

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2e-silence-0` | Brandstätter | Jetzt ist es herunten. Und keiner war dort. | winter, summer |
| `d2e-silence-mild` | Brandstätter | Jetzt ist es passiert. Und keiner war dort. | spring, autumn |

Paul looks at the player. *Text only*: „Ist mein Kasten jetzt tot?“ Answers, both kind: „Er hat bis zum Schluss aufgepasst.“ / „Du kriegst einen neuen. Und du bist jetzt beim Funk.“

*Text only*, first sentence of the next window: „Bis morgen früh geht niemand hinauf.“

## Scene 6: Zwei Stunden

**Sees.** The hall by night. Every choice of the day sits somewhere in it: Herr Petek, who has come over in any case, pours egg liqueur for Herr Ploner, Toni ladles soup, Niko and Paul repair a torch, Rudi sleeps sitting up. Frau Kofler puts her radio on the desk to charge, beside the small ones.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2e-kofler-1` | Frau Kofler | In der Früh hätt ich noch gefragt, ob Sie vom Funk sind. Jetzt frag ich nicht mehr. | all |
| `d2e-gerti-1` | Gerti | So. Du legst dich jetzt zwei Stunden hin. Ich übernehm. | all |

Answers: „Ich? Jetzt schon?“ / „Weck mich nur, wenn's brennt.“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2e-gerti-2` | Gerti | Und wenn's brennt, weck ich zuerst die Feuerwehr. Ich weiß schon. | all |

The player lies in the bed of the morning, the generator hums. Told at the top of the page that follows.

**The day's end** (page, *text only*): „Tag 2 ist geschafft. Der Strom ist noch weg. Aber alle sind da.“ Then one line for each choice:

| Choice | Line on the page |
|---|---|
| water first / node first | „Zuerst das Wasser: Im Sonnwendhof ist kein Kübel mehr getragen worden.“ / „Zuerst der Node: Herr Petek hat sechs Kübel getragen. Er erwähnt es gern.“ |
| Niko kind / stern | „Niko ist von selber zurückgekommen.“ / „Niko hat sich erst nicht getraut. Du hast ihn geholt.“ |
| rumour quick / slow | „Beim Supermarkt ist eine Scheibe kaputt.“ / „Beim Supermarkt sind drei Scheiben kaputt. Eine Oma hat Nudeln gerettet.“ |
| leak / not | „Im kleinen Laden ist eingebrochen worden. Es war am Funk zu hören, dass dort keiner ist.“ / „Der kleine Laden ist heil. Du hast ihn nicht erwähnt.“ |
| leak2 | „Im Stollenweg hat eine Helferin vor leeren Häusern gestanden, weil du sie am Funk genannt hast.“ |
| light | „Das Licht ist erst beim Hupen ausgegangen.“ / „Rudi hast du bei Laternenlicht eingewiesen.“ |
| nodes | „Fast jedes Haus im Westen konnte schreiben.“ / „Manche Nachricht hast du zweimal gebraucht. Angekommen sind alle.“ |
| all | „14 Leute und ein Hund aus dem Stollenweg schlafen im Leuchtturm.“ |

**Last beat, after the page.** Dark. Breathing, a small green lamp. PMR crackles very softly:

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2e-end-toni` | Toni, **Radio** (voice `air2`) | Leute! Morgen gibt's wieder Strom! ... Moment. Da steht noch was drunter. | all |

Click. End. *Text only*: „Mehr sagt er heute nicht.“ Since 0.7.0 a second button goes straight on to day three.

What stands underneath, for day three (not told here): the power comes back quarter by quarter, and each one must be ready.

## Variants at a glance

| Variant | What differs |
|---|---|
| Exam / no exam | the player fetches the warning himself, half an hour earlier, Familie Lipp is already on the way / it comes through dispatch |
| Season | clock, reason, order, storm, the sound far away, two lines of Brandstätter. The chosen weather changes nothing here |
| Nodes | none, one or two times asking back |
| Ploner | Petek or cake |

## Lines to record

**30 lines, each in German and English: 60 recordings.**

| Voice | Lines |
|---|---|
| Brandstätter | 13 |
| Seewalden | 5 |
| Gerti | 3 |
| Jakob | 3 |
| Frau Kofler | 2 |
| Rudi | 2 |
| Herr Petek | 1 |
| Toni | 1 |

**No new voice.** Seewalden exists. At most ten spoken lines stand before a choice (scene 1 to Herr Ploner, with exam); the list is used in between.

## Where to cut

1. `d2e-gerti-0`, `d2e-kofler-0` (10 s).
2. The wrong answers in scene 4 (0 s for whoever is right at once, 2 lines).
3. Message 1 and the text of the asking back at `medium` (15 s).
4. The choice about Herr Ploner: only the cake (10 s).
5. Not to be cut: thirteen, the silence, the bed.

## The whole day

| Section | Time | Lines |
|---|---|---|
| Morning | 7:15 (day one skipped: 8:15) | 58 |
| Midday | 7:05 | 56 |
| Afternoon | 6:45 | 33 |
| Evening | 7:20 | 27 |
| **Day two** | **28:25 (29:25)** | **174**, twice for both languages: **348** |

That is inside 25 to 30 minutes, but only with the shortcuts and without the joke answers. Who walks everything and tries everything needs 35 minutes or more. If playing shows that it is too long, I would cut in this order: the underpass at midday (0:20), the unplugging at midday (0:15), moving a node in the afternoon (0:15), three voices to two in the PMR net (0:20), Herr Ploner's choice (0:10). That gives about 1:20 without touching a new task. The next step would be the whole PMR net (another 1:30).

## Facts and sources

| Said in the game | Basis | Certainty |
|---|---|---|
| The commission assesses, the mayor or authority orders, the fire service carries out | facts.md 6 | clear, differs by state; the invented town is in none |
| Clearing before anything happens | facts.md 6 (Ramsau 2023, Liezen 2019) | clear for avalanches; door to door by the fire service is plausible, no source found |
| Debris flow: early, before the storm; nobody goes out once it comes | facts.md 6 | clear |
| Nobody goes back before the next assessment | facts.md 6 | clear for avalanches |
| Weather warning passed on by amateur radio | facts.md 1a (messages for relief) | allowed in a disaster; the player speaks himself |
| A person counts only when he has arrived | my own rule for the game | open, see `unverified.md` |

**Not verified:** passengers in a tank truck; radio helpers keeping the list; a neighbour persuading somebody by radio.

## Contradictions with the plan or the code

1. **"Dispatch decides"** does not hold here: the mayor orders. Dispatch passes it on.
2. **The slope in the game's terrain** rises from about 40 to 120 m over 300 m, some 15 degrees. That is too gentle for an avalanche. The Stollenweg must therefore be shown on the map only, never as a slope the player can walk up, or the story needs a steeper place outside the walkable town. For a debris flow along a brook it is easier to believe.
3. **"No clock":** the warning says that something is coming, but nothing runs down. The slope comes only when the list is complete, whenever that is.
4. **"With exam earlier":** it changes one house on the list, no outcome.

## My calls

1. The missing person was never in danger. The player's fear is real, the danger is not.
2. The clue was heard before, so the solution is remembering, not guessing.
3. Nobody is sent back up in vain: Brandstätter thinks before he goes.
4. The disaster is told by a line the player knows from the morning: „zuletzt gehört“.
5. Gerti gives the player's own morning back to him.
6. The last word belongs to Toni and his half-read notice. It promises power and takes it back at once.
