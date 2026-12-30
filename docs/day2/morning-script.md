# Day two, morning: script

In the game since 0.6.0, see [technical-plan.md](technical-plan.md). Notes are English, everything the player reads or hears is German.

**In short.** Gerti goes to sleep and the player takes over. The node on the Föhrenkogel is silent. Two messages wait: water for old people on the third floor, and how much diesel is left. The player decides what comes first, walks up in the half dark, sees a light where none should be, finds Niko instead of a thief, repairs the node with him and hears a rumour that starts the next section.

**The one new task:** *Fehlersuche*, finding out why a node is silent (check antenna, check battery, then switch on). Walking, talking on the radio, the form and the readback are known from day one. Mesh is known too, or comes with the introduction.

## How to read the tables

- `ID` is the planned recording. Each table row with an ID is one line to record, in German and in English.
- *Text only* lines are read, never spoken. They cost no recording.
- When: `all`; `played` / `new` = day one played or skipped; `winter` / `summer` = only this season, `not summer` = the three others; `exam` / `no exam`; `W` = water first (the message), `N` = node first.
- **Radio** = through the radio filter. Otherwise the person stands in front of the player.

## Scenes and time

The times in the table are the estimates from before building. **Measured since** with `tools/dev/morning.ts` (`CQ_READ=1`): a program that plays with real keys or fingers, gives each line the time it would take to speak it, thinks 3.5 seconds at each choice and runs on the way. No person has been timed yet.

| | Shortcut | Whole way on foot |
|---|---|---|
| Day one played, no introduction | 7:07 | 8:11 |
| Day one skipped, with introduction | 8:30 | 8:56 |

Who only clicks through needs one and a half to two minutes. The two runs with the shortcut read Gerti's list again at each look into the box, which makes them about 25 seconds too long.

| # | Scene | Place | Time |
|---|---|---|---|
| 1 | Aufwachen | Leuchtturm, warm room | 0:35 |
| 2 | Funk in einer Minute (only `new`) | Leuchtturm, hall | +1:00 |
| 3 | Zwei Nachrichten | radio desk | 1:15 |
| 4 | Was zuerst? | radio desk | 0:30 |
| 5 | Das Wasser melden (here with W, on the hill with N) | yard or hill | 0:55 |
| 6 | Der Weg hinauf | yard, street, hill | 1:15 (whole way on foot 2:00 to 2:45) |
| 7 | Das weiße Licht | hill | 0:35 |
| 8 | Fehlersuche | hill | 1:05 |
| 9 | Alles piepst | hill | 0:30 |
| 10 | Alles gratis | hill | 0:35 |
| | **Day one played** | | **about 7:15** |
| | **Day one skipped** | | **about 8:15** |

Who walks the whole way without the shortcut needs one to one and a half minutes more. That is over the 6 to 8 minutes; see "My calls", 12.

## Scene 1: Aufwachen

**Place.** The free camp bed in the warm room. Winter about 6:50, spring 5:30, summer 4:35, autumn 6:30.

**Sees.** Black, then the ceiling from below, blurred, then sharp. Half dark, the window a little paler than the wall. Somebody sleeps in the next bed. Gerti stands beside the bed with a cup in her hand. On day one she was only a voice.

**Hears.** The generator, breathing, a radio hissing softly two rooms away. Winter: water dripping from the roof. Spring and summer: a blackbird, very early. Autumn: no bird. Rain drips from the roof in every season.

**Can do.** Look around while lying. The first step or the action key makes the player sit up. Then talk with Gerti.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-wake-0` | Gerti | Guten Morgen. Ja, ich bin's, die Gerti. In echt bin ich kleiner, gell? | played |
| `d2-wake-new` | Gerti | Guten Morgen. Ich bin die Gerti. Und du bist Funkbrücke 7, das steht auf deinem Funkgerät. | new |
| `d2-wake-1` | Gerti | Ich hab die ganze Nacht gefunkt. Jetzt kling ich selber wie ein altes Radio. | all |
| `d2-wake-2` | Gerti | Ich muss mich zwei Stunden hinlegen. Du übernimmst. | all |

Choices, both lead on:

- „Ich? Ganz allein?“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-wake-alone` | Gerti | Allein ist da keiner. Der Jakob ist wach, und du kriegst meinen Zettel. | this choice |

- „Leg dich hin. Ich mach das.“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-wake-ok` | Gerti | So schnell sagt da sonst keiner Ja. Da, nimm meinen Zettel. | this choice |

Then, already lying down:

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-wake-3` | Gerti | Und weck mich nur, wenn's brennt. Nein, dann auch zuerst die Feuerwehr. | all |

Gerti pulls up the blanket and is asleep before the player reaches the door.

*Text only*, **Gertis Zettel**, handwritten; it stays in the player's papers:

> **Wenn ein Node still ist**
> 1. Antenne fest?
> 2. Akku voll?
> 3. Dann erst einschalten.
> 4. Nicht hinhauen. (Hab ich probiert.)

*Text only*, objective: „Geh zu Jakob am Funktisch“

## Scene 2: Funk in einer Minute (only if day one was skipped)

**Place.** Hall, on the way to the radio desk. **Does.** Hold the talk key once; that is the whole exercise. „Kenn ich schon“ skips the scene.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-learn-0` | Jakob | Servus, ich bin der Jakob. Eine Minute, dann kannst du funken. | new |
| `d2-learn-1` | Jakob | Mit dem da redest du. Taste halten, sprechen, loslassen. Probier's, ich geh kurz ums Eck. | new |

Jakob walks round the corner. The player holds the talk key and lets go. Any words will do, and saying nothing too.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-learn-2` | Jakob, **Radio** | Ich hör dich! Immer zuerst drücken, kurz warten, dann reden. Sonst fehlt das erste Wort. | new |
| `d2-learn-3` | Jakob | Und das da schreibt. Die Nachricht hüpft von Kasten zu Kasten, ganz ohne Handynetz. So ein Kasten heißt Node, und alle zusammen heißen Mesh. | new |
| `d2-learn-4` | Jakob | Losgeschickt wird niemand von uns. Wir geben weiter, und die Leitstelle entscheidet. | new |

## Scene 3: Zwei Nachrichten

From sitting down at the desk to the choice in scene 4 a player hears **nine lines**: two from Jakob, three from Herr Petek, four from Jakob. The limit is ten. The weather and the broken window are told on the way up instead (scene 6).

**Place.** Radio desk. **Sees.** Jakob with two pens behind his ears, Vera beside him. On the map a green pin is turned round. The mesh device says *„Föhrenkogel: zuletzt gehört 03:04“*.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-desk-0` | Jakob | Gut, dass du da bist. Der Node am Föhrenkogel ist seit drei in der Früh still. | all |
| `d2-desk-1` | Jakob | Zwei Nachrichten warten. Eine hab ich da. Und die andere ruft dich gerade. | all |

The radio on the desk crackles.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-water-0` | Herr Petek, **Radio** | Funkbrücke 7? Petek, vom Sonnwendhof. Ja, der mit dem Lift. | played, and the lift was one of yesterday's cases |
| `d2-water-new` | Herr Petek, **Radio** | Hallo, hört mich wer? Petek, vom Sonnwendhof. Das ist das Funkgerät von meiner Enkelin. | everybody else |
| `d2-water-1` | Herr Petek, **Radio** | Bei uns drückt eine Pumpe das Wasser hinauf. Ohne Strom kommt im dritten Stock kein Tropfen. | all |
| `d2-water-2` | Herr Petek, **Radio** | Zwölf Leute sind da oben, die meisten über siebzig. Sie brauchen Trinkwasser, und zwar bald. | all |

Questions the player can ask (each once, none is needed):

- „Können sie nicht herunterkommen?“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-water-stairs` | Herr Petek, **Radio** | Drei Stock, mit dem Rollator? Und der Lift ist auch nur noch ein Kasten. | asked |

- „Was haben sie noch?“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-water-left` | Herr Petek, **Radio** | Vier Flaschen. Und einen Eierlikör, aber den geben s' nicht her. | asked |

Ending: „Ich schreib es auf, Herr Petek.“ → the known form.

| Field | Right | Also offered |
|---|---|---|
| Wer | Bewohner im dritten Stock | Herr Petek; Das ganze Haus |
| Was | Trinkwasser | Löschwasser; Eine neue Pumpe |
| Wo | Sonnwendhof, dritter Stock | Sonnwendhof, Keller; Leuchtturm Mitte |
| Wie viele | 12 Personen | number |
| Wie dringend | Dringend, so schnell wie möglich | Normal, im Lauf des Tages |

*Text only*, Jakob's own message, already written on the mesh device: „Leuchtturm Mitte: 43 Personen. Diesel reicht nur mehr ein paar Stunden. Bitte Nachschub einplanen.“

## Scene 4: Was zuerst?

**Place.** Radio desk. Nothing runs down. The player may think as long as he likes, and walk around.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-pick-0` | Jakob | In meiner Nachricht geht's um den Diesel. Wie wenig wir noch haben, sag ich nicht am offenen Funk. Da hört jeder mit. | all |
| `d2-pick-1` | Jakob | Das geht nur geschrieben, und dafür brauchen wir den Node. In der Früh teilt der Krisenstab die Tankwagen ein. | all |
| `d2-pick-vera` | Jakob | Fürs Wasser könnt die Vera aufs Parkhausdach gehen und weitersagen, was du sagst. Das dauert halt. | no exam |
| `d2-pick-ham` | Jakob | Fürs Wasser kommst du mit dem Amateurfunk hinüber, grad so. Das dauert halt. | exam |
| `d2-pick-2` | Jakob | Zuerst das Wasser oder zuerst der Node? Falsch ist keins von beiden. | all |

**Choice W: „Zuerst das Wasser.“**

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-pick-water` | Jakob | Gut. Dann sparen wir halt beim Diesel, bis du oben bist. | W |

**Choice N: „Zuerst der Node.“**

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-pick-node` | Jakob | Gut. Aber sag's dem Herrn Petek selber. Das gehört sich. | N |
| `d2-water-wait` | Herr Petek, **Radio** | Warten? Na servas. Dann trag ich halt Kübel. Mit meinem Kreuz! | N |

Before the player goes, Jakob hands over the pack (picture: battery and flask or bottle in the bag):

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-pack-winter` | Jakob | Da, ein voller Akku und eine Kanne Tee. Den Akku innen in die Jacke, Kälte mag er nicht. | not summer |
| `d2-pack-summer` | Jakob | Da, ein voller Akku und eine Flasche Saft. Der Saft ist für dich, der Akku für den Node. | summer |

### What the choice costs

| | Water first (W) | Node first (N) |
|---|---|---|
| Herr Petek | helped at once, grateful | carries buckets, upset, reconciled later |
| Diesel | the first round of tankers is already planned: second round | the Leuchtturm is on the first list |
| Later | midday: the tanker comes later | afternoon: Herr Petek is short with the player at first, then helps |

Both people get what they need. Nobody is harmed.

## Scene 5: Das Wasser melden

The known radio mechanic: call, answer, message, readback. One mistake is in the first readback: „zwanzig Personen“ instead of „zwölf“.

**W, no exam.** Vera goes up to the roof of the car park (short pause, the player stands at the door). PMR. *Text only*: „Vera gibt weiter: „Hier Leitstelle. Senden Sie Ihre Meldung, kommen.““ She passes on everything, also the readback and the answer. No voice, as with Gerti's relay on day one.

**W, exam.** 2 m from the yard, weak but understandable. The player may also ask Vera and use PMR.

**N.** From the hill by PMR, everybody. It works as soon as the player is on top, even before the node is repaired. That is right, and a nice discovery.

Existing recordings used: `leitstelle-0` („Hier Leitstelle. Senden Sie Ihre Meldung, kommen.“), `leitstelle-1` to `-4`, `leitstelle-who`, `-what`, `-where`, `-count`, `-urgency`, and `leitstelle-ham-0` to `-4` with exam.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-water-sent` | Leitstelle, **Radio** | Trinkwasser für zwölf Personen, verstanden. Die Gemeinde bringt Kanister, Helfer tragen sie hinauf. | all; text only through Vera |
| `d2-water-thanks` | Herr Petek, **Radio** | So schnell? Kommen S' einmal vorbei. Dann rücken sie den Eierlikör vielleicht doch heraus. | W |
| `d2-water-late` | Herr Petek, **Radio** | Na endlich. Entschuldigung, dass ich so grantig war. Sechs Kübel, drei Stock, da wird man so. | N |
| `d2-slip` | Jakob, **Radio** | Wart kurz. Lies noch einmal Zeile für Zeile. Da ist was anders angekommen. | the player says yes to the wrong readback |

## Scene 6: Der Weg hinauf

**Sees.** Yard, street and hill of day one, now in the first grey light. The weather is the one that was chosen. Winter: heavy, wet snow on the branches. The sky gets lighter with each part of the story, not with the clock.

**Can do.** Walk, talk with people in the yard, call Jakob, take the shortcut.

**The shortcut is offered, not hidden.** As soon as the player is outdoors with the pack, a window asks once: „Der Weg zum Föhrenkogel. Zu Fuß sind es gut 700 Meter durch die Siedlung und den Wald hinauf.“ First answer: „Weg abkürzen“. Second: „Den ganzen Weg gehen (1 bis 2 Minuten länger)“. Who walks still has the known button on the screen all the way.

*Text only*, in the yard, short and optional:

- **Frau Kofler**, the policewoman, now with a name: „Kofler, Polizei. Sie sind vom Funk? Na gut. Ich hab selber ein Funkgerät.“ Second time: „Beim Elektrohändler sind Batterien weg. Auf der Budel liegt ein Zettel: Zahl ich, wenn wieder Strom ist. Mit Telefonnummer.“
- Yesterday's first person, only `played`, by yesterday's case:
  - Frau Moser: „Der Papa schläft. Und schnarcht. So ein schönes Geräusch hab ich noch nie gehört.“
  - anybody else (Wallner, Kern, Berger): „Guten Morgen! Gestern haben Sie uns geholfen. Heut helf ich da mit, ich kann Suppe.“
- A neighbour, only W: „Ich bin zu Fuß da, quer durch die Stadt. Auf meine Nachricht ist die ganze Nacht nichts gekommen.“ She is why the node matters.
- **New, not in the first draft** (written while building, please read them):
  - Helper at the tea: „Guten Morgen! Der Tee ist von gestern. Ich sag Eistee dazu.“
  - Neighbour on a chair: „Ich hab auf einem Sessel geschlafen. Jetzt weiß ich, wo überall Knochen sind.“
  - Woman in front of the Leuchtturm, only `new`: „Neu am Funk? Ich bin auch erst seit gestern da. Die Suppe ist gut.“

On the way, over PMR while the player walks:

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-way-winter` | Jakob, **Radio** | Du, das Wetter dreht. Von Süden kommt Schnee, nass und schwer. Am Abend soll's arg werden. | winter, as long as it does not snow |
| `d2-way-summer` | Jakob, **Radio** | Du, das Wetter dreht. So früh ist es noch, und ich schwitz schon. Am Abend kracht's, sagt mein Knie. | summer, dry |
| `d2-way-warn` | Jakob, **Radio** | Du, wegen dem Wetter: Das Ärgste kommt erst am Abend. Sagt mein Knie. | all other seasons and weathers |
| `d2-way-window` | Jakob, **Radio** | Und beim Elektrohändler ist die Auslage eingeschlagen. Das hat die Polizei schon, das ist nicht unser Bier. | all |
| `d2-water-bucket` | Herr Petek, **Radio** | Petek. Zweiter Kübel. Ich wollt's nur gesagt haben. | N, half way, only if the water is still open |

If the player calls Jakob without a message:

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-hail-0` | Jakob, **Radio** | Ich hör dich gut. Geh nur, ich halt da herunten die Stellung. | first call |
| `d2-hail-1` | Jakob, **Radio** | Immer noch da. Und die Gerti schnarcht, das hört man bis ins Stiegenhaus. | later calls |

## Scene 7: Das weiße Licht

**Place.** Last part of the hill. About 90 m before the top a white glow moves on the mast and the branches. The lamp of the node is green, or dark. Never white. The music goes down to one tone.

**Can do.** Go on. The player's own sentence appears as *text only*: „Jakob, da oben ist ein weißes Licht.“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-light-0` | Jakob, **Radio** | Weiß? Unsere Lampe ist grün. Dann ist da oben wer. | all |
| `d2-light-1` | Jakob, **Radio** | Geh langsam hin. Und wenn's dir komisch vorkommt, dreh um. | all |

At the top a young man kneels at the box, torch in his mouth, phone on a cable. He jumps up, the torch falls down.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-niko-0` | Niko | Nicht erschrecken! Ich bin der Niko. Ich stehl nichts, ich schwör's! | all |
| `d2-niko-1` | Niko | Ich hab nur mein Handy angesteckt. Die Mama hat Nachtdienst im Spital, und ich hör nichts von ihr. | all |
| `d2-niko-2` | Niko | Und dann ist die grüne Lampe ausgegangen. Da hab ich schnell abgeschaltet. War das ich? | all |

**Choice**, remembered for later:

- „Ja. Und die halbe Stadt hat auf diesen Kasten gewartet.“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-niko-sorry` | Niko | Das hab ich nicht gewusst. Ehrlich. Kann ich's wieder gutmachen? | stern |

- „Ja. Da, trink einen Schluck. Und dann hilfst mir.“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-niko-help` | Niko | Echt? Sag, was ich tun soll. Ich halt alles, was man halten kann. | kind |

## Scene 8: Fehlersuche (the new task)

**Sees.** The box open on its tripod, the mast at an angle. Niko holds the torch, and his light always goes where the player looks. Gerti's list in the corner of the screen; what is done gets a tick.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-fix-0` | Jakob, **Radio** | Der Kasten braucht fast nichts. Aber ein Handy dran, das sauft wie eine Kuh. | all |
| `d2-fix-1` | Jakob, **Radio** | Schau auf Gertis Zettel. Und immer der Reihe nach. | all |

Three places on the node can be looked at, in any order. Each look gives an answer (*text only*). Each repair is done by holding the action key.

| Place | Looks like | Repair |
|---|---|---|
| Antenne | winter „Unter dem Schnee: Die Antenne wackelt. Der Wind hat sie losgedreht.“ / summer „Die Antenne wackelt. Der Wind hat sie losgedreht.“ | winter „Schnee abklopfen“, then „Antenne festschrauben“ |
| Akku | „Leer. Das Handy hat ihn ausgetrunken.“ | „Akku tauschen“ |
| Schalter | „Aus. So hat ihn Niko gelassen.“ | „Node einschalten“ |

What happens when the player tries it in the wrong order:

- Switch on with the empty battery: nothing. *Text only*: „Kein Strom, kein Licht.“
- Switch on with a full battery and a loose antenna: the hand stops, nothing breaks.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-fix-antenna` | Jakob, **Radio** | Halt, zuerst die Antenne! Ohne die kann der Sender kaputtgehen. | only then |

When both are done and the switch is on: the lamp is yellow, three seconds, silence. Niko holds his breath. Green.

There is no wrong end, no time limit and no broken part. If nothing happens for 25 seconds, the next line on the list glows.

## Scene 9: Alles piepst

Under the hill windows light up one after the other as in day one, and the mesh device beeps for a while.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-live-0` | Jakob, **Radio** | Grün! Da herunten schreiben alle auf einmal. Wie am Christtag! | all |

The messages of the night do not come by themselves: people send them again. *Text only*, two or three pass by on the device: „Oma, wir sind bei der Tante. Alle gesund.“ „Wer hat eine Katze gesehen? Grau, beleidigt.“

**Does.** One press sends Jakob's diesel message. *Text only*, dispatch centre over mesh:

- N: „Der Krisenstab hat es. Leuchtturm Mitte ist in der ersten Runde für Diesel.“
- W: „Der Krisenstab hat die erste Runde schon eingeteilt. Leuchtturm Mitte ist in der zweiten.“

Then a text for Niko. His mother is a nurse. *Text only*: „An Niko, vom Spital: Mir geht's gut, war nur viel los. Und wo ist meine Taschenlampe? Mama“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-niko-mama` | Niko | Ihr geht's gut! Und sie schimpft schon wieder. Dann geht's ihr wirklich gut. | all |

With N the water message follows now, if it is not out yet (scene 5).

## Scene 10: Alles gratis (closing beat)

**Sees.** The first red strip in the east under a black edge of cloud, the town below without a single street lamp. With rain, snow or fog there is no red strip, only a dark sky. Player and Niko look at it.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-end-sky` | Niko | Schau, der Himmel. Da rot und da drüben schwarz. Da kommt was, sagt die Oma immer. | dry |
| `d2-end-dark` | Niko | Schau, der Himmel. Heut wird's gar nicht richtig hell. Da kommt noch was, sagt die Oma immer. | rain, snow or fog |

PMR crackles. A voice nobody knows:

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-end-rumour` | Unbekannte Stimme, **Radio** (voice `air2`) | Leute, beim Supermarkt gibt's alles gratis! Weitersagen! | all |
| `d2-end-run` | Niko | Gratis? Das muss ich den anderen sagen! | all |

Choice, both lead on: „Wart! Wer sagt das überhaupt?“ / „Niko, bleib da!“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-end-heard` | Niko | Na, der im Funk! Hast ja selber gehört! | all |

He is already running down the hill. His light gets small between the trees.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2-end-0` | Jakob, **Radio** | Funkbrücke 7? Bei uns rennen grad die Ersten zur Tür hinaus. Was ist da los? | all |
| `d2-end-1` | Jakob, **Radio** | Und du ... der Generator hat grad gehustet. Komm bitte herunter. | all |

Behind Jakob's voice the generator stumbles once, and catches itself. Cut to black.

*Text only*, over the black picture: „Tag 2, Vormittag“. Midday begins.

## Variants at a glance

| Variant | What differs |
|---|---|
| Day one played | Gerti's first line; yesterday's person in the yard; Herr Petek remembers the lift, if it was played |
| Day one skipped | Gerti's other first line, scene 2 |
| Season | clock, one line with the pack, snow on the antenna, light and sounds |
| Weather | Jakob's line on the way, Niko's line about the sky |
| Exam / no exam | one line in scene 4; W goes out on 2 m or by Vera. The diesel message needs the node in both cases |
| Water first / node first | see "What the choice costs" |

## Remembered for later sections

| What | Values | Used |
|---|---|---|
| Which message went out first | `water` / `node` | midday: first or second round of diesel |
| Herr Petek | thankful / was upset | afternoon |
| Niko | kind / stern | midday: he comes back by himself, or has to be asked |
| Diesel sent in writing | always | midday: nobody outside knows how little there is |
| Yesterday | played or not, first person, lift yes or no | greetings |
| Exam | yes / no | ways of the radio |

What went out first counts by what really happened, not by what was said in scene 4.

## Lines to record

**60 lines, each in German and English: 120 recordings.** Many belong to one season, one choice or one way, so nobody hears all of them. One run is about 35 to 38 lines, plus 5 for the introduction and up to 6 optional ones.

| Voice | Lines |
|---|---|
| Jakob | 31 |
| Herr Petek | 10 |
| Niko (new) | 10 |
| Gerti | 7 |
| Leitstelle | 1 |
| Unknown voice (`air2`) | 1 |

Not counted: yard and mesh texts, objectives, labels and the text through Vera, all *text only*.

Voices: Gerti, Jakob, Herr Petek, Leitstelle and `air2` exist. **Niko is new**, a man of about 19: clearly a male voice, also through the radio filter later on. Gerti's seven new lines are to sound tired and hoarse, but still clearly like a woman; if the pitch test fails, record her normally and let the text do the work. Michael listens to a sample of both first.

Nothing of day one can be reused for Gerti in this section, because she sleeps and her old lines belong to the evening. Reused are the fixed sentences of the dispatch centre (scene 5) and, if the player walks past the canteen, `mitzi-tea-0` and `mitzi-tea-1`.

## Facts and sources

Checked on 28 December 2026.

| Said in the game | Source | Certainty |
|---|---|---|
| Never switch on a node without its antenna, the radio chip can be damaged | <https://meshtastic.org/docs/getting-started/> | clear. The game says "kann", not "wird" |
| A node needs little, a phone much | <https://meshtastic.org/docs/hardware/devices> (nRF52 boards need little power); <https://hackaday.io/project/192142-nano-g2-ultra/> (one board: about 14 mA on average) | the order of magnitude is clear; the comparison with a phone battery is my own reasoning. The box must have a USB socket for it |
| Batteries get weak in the cold | <https://batteryuniversity.com/article/bu-501-discharging-at-high-and-low-temperatures> (about half the capacity at −18 °C) | clear |
| Messages that got no answer are not delivered by themselves later | <https://meshtastic.org/docs/overview/mesh-algo/> (3 to 5 attempts, then failure) | clear for the standard case. Add-ons that store messages exist, the game does not use them |
| A direct mesh message can be read by the receiver only | <https://meshtastic.org/docs/overview/encryption/> | clear. A channel with the default key is not private, so Jakob writes directly to the dispatch centre |
| Anybody can listen on PMR | <https://en.wikipedia.org/wiki/PMR446> (free for everyone, analogue, tone codes are no encryption) | clear technically. No Austrian legal text checked, and the game states no law |
| Without power upper floors may have no water | <https://www.t-online.de/heim-garten/haushaltstipps/id_100071408/blackout-so-steht-es-um-die-wasserversorgung.html> | true for houses with their own pump. Three floors often need none, so Herr Petek says "bei uns drückt eine Pumpe" |
| 2.5 litres of water per person and day | <https://www.oesterreich.gv.at/de/themen/notfaelle_unfaelle_und_kriminalitaet/katastrophenfaelle/1/Seite.29500329> | not said in the game; makes four bottles for twelve people too few |
| Lows from Italy bring heavy snow to the south | <https://www.5min.at/kaernten/5202602170743/italientief-bis-zu-50-zentimeter-neuschnee-im-anmarsch-auf-kaernten/> | clear, regional news |
| Red morning sky as a sign of bad weather | <https://www.wetterdienst.de/Deutschlandwetter/Thema_des_Tages/5205/morgenrot-schlechtwetter-droht> | often right, no law. In the game it is what grandmother says |
| Looting is the exception, most people stay calm and help | <https://www.srf.ch/wissen/blackout/nachgefragt-pluenderung-und-anarchie-bricht-bei-einem-blackout-das-chaos-aus> | clear, one expert |
| First light at 6:50 and 4:35 | own calculation for 46.6° N, 14.3° E: 15 December sunrise 7:42, civil dawn 7:06; 15 July 5:24 and 4:46 | good to a few minutes |
| From the hill PMR reaches the dispatch centre; from the yard only 2 m, weakly; from a high roof PMR does | the game's own radio model, run on its map | true in the game. Yard: PMR −19 dB, 2 m +3 to +5 dB. Hill: PMR +43 dB |

**Not verified:** how long the diesel of a real emergency centre lasts; how tanker rounds are planned in reality. Checked since then, see [facts.md](facts.md): water is a matter for the municipality, not for the fire brigade, and the crisis team plans the tankers.

## Contradictions with the plan

1. **"Two messages wait and a node is silent; the player decides what comes first."** Without the exam no radio reaches the dispatch centre from the yard while the node is silent. That is the lesson of day one, and tests guard it. So "message first" needs a detour: Vera on the car park roof, as Gerti did on day one.
2. **"Somebody reported smashed windows"** is no good as one of the two messages. The policewoman stands in the yard and has her own radio. It is mentioned in passing, as the plan asks elsewhere.
3. **The waiting person is upset "and gets help later"** gives no reason to choose the node first. The diesel message gives one.
4. **"PMR, CB, mesh only":** CB has no part in this section. It is needed at midday.

## My calls

1. The new task is fault finding on the node, with two faults and one order that matters.
2. The waiting person is Herr Petek (voice exists), with drinking water for twelve people. Serious, but nobody is in danger of dying.
3. The second message is the diesel, and it goes in writing only. This shows early why not everything belongs on open radio.
4. Vera is the relay, as text without a voice.
5. The thief on the hill is Niko, and he is the young man of the plan who believes the rumour. So the player already likes him when he does something stupid.
6. Niko emptied the battery without knowing it; the wind loosened the antenna.
7. Gerti is seen for the first time.
8. The policewoman is called Frau Kofler and says only a few written words here. Her real scene comes later.
9. The stolen batteries were left with a note and a telephone number. A small joke that also shows how rare real looting is.
10. The voice of the rumour is `air2`, known from yesterday only as "Nachbar" with candles. It stays unknown who it is.
11. The light follows the story, not the clock, so nobody repairs the node at noon or in the dark.
12. The shortcut on the way is offered as soon as the player leaves the yard. Walking everything is allowed and takes longer than 8 minutes.
13. The node stands on the usual place of the hill, wherever the player put it yesterday: the old place is not saved.
14. The unknown voice speaks on PMR and the player cannot answer it in time. Correcting a rumour is the work of midday.
