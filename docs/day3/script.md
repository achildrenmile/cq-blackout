# Day three: script, third version

28 December 2026. Michael has confirmed the line of the day (first sign by radio, light without warning, dark again, second try quarter by quarter, Leuchtturm last) and the ending on the hill with the lemon-yellow vest. In the game since 0.7.0, see [technical-plan.md](technical-plan.md). An independent first reading is worked in. Facts and sources: [facts.md](facts.md). Continues `docs/day2/evening-script.md`.

---

## 1. Für Michael: eine Seite

**Worum es geht.** Keiner in Auenbruck weiß, ob und wann der Strom zurückkommt. Einen Plan gibt es schon, beim Netzbetreiber, nur hat ihn der Stadt keiner gesagt, weil das Telefon tot ist. Zuerst leuchtet es weit weg, dann plötzlich hier, und gleich darauf ist es finsterer als vorher. Ab da geht es darum, es beim nächsten Mal gemeinsam zu schaffen.

**1. Früher Morgen, „Es leuchtet“.** Hinter dem Berg steht ein heller Schein. Rudi sieht Licht in Seewalden, eine Schwägerin weiß es ganz genau, und du findest heraus, was davon stimmt. Dann geht ohne jede Warnung in der ganzen Stadt das Licht an. Jubel. Die Lampen werden braun, du ziehst noch Stecker heraus, und es reicht nicht. Ein Knall. Finster. *Neu: Meldungen prüfen. Selbst gesehen oder nur weitererzählt?*

**2. Vormittag, „Noch einmal“.** Frau Stromberger vom Netzbetreiber sagt: „Das war ich.“ Der nächste Versuch kann in Minuten kommen oder erst am Abend. Du sagst der Stadt in drei Sätzen, was zu tun ist, und der Anruf kommt zu früh, mitten hinein. *Neu: eine Durchsage, die jeder behält. „Passt schon“ gilt nicht als Ja.*

**3. Nachmittag, „Der Zeiger“.** Straße für Straße, und dazwischen warten. Da fällt in den Bergen ein Kraftwerk aus. Die Weststadt muss sofort sparen, sonst ist alles wieder weg. Deine Nodes von gestern tragen die Bitte in die Häuser, und ein Fenster nach dem anderen wird finster, freiwillig. Der Zeiger zittert, zwei Leute fragen, ob sie wieder einschalten dürfen, und du lässt die Taste am besten in Ruhe. Es hält. *Neu: warten können, mit einem Zeiger.*

**4. Abend, „Null“.** Der Leuchtturm kommt als Letzter dran: Generator aus, Stille, Licht. *Neu: umschalten über null.* Dann mit Niko und Jakob hinauf auf den Föhrenkogel.

**Das letzte Bild.** Unten die ganze Stadt hell. Das Funkgerät knackst: „Hallo? Hört mich jemand?“ Du hältst die Sprechtaste und antwortest, so wie am Anfang des Spiels. Dann melden sich auch Herr Petek, Frau Kofler, Toni und Gerti. Es war Frau Resch, 81. Passiert ist nichts, sie wollte nur schauen, ob wer da ist. Einen Moment ist es still. Dann sagt Jakob neben dir: „Gut, jetzt kann ich die Zitronenfarbene wieder ausziehen.“ Das ist das letzte Wort im Spiel.

**Was noch offen ist**

| # | Frage | Meine Empfehlung |
|---|---|---|
| 1 | Trägt Jakob die Zitronenfarbene? | Ja. Er hat sie seit dem ersten Tag an. In der Früh sagt er einmal, dass er sie erst auszieht, wenn nichts mehr passiert |
| 2 | Neue Person: Frau Stromberger, die zugibt „Das war ich“? | Ja. So hat der Fehler ein Gesicht, und keiner ist böse |
| 3 | Die Rettung am Nachmittag: Die Leute schalten freiwillig ab, damit das Spital Strom behält? | Ja. Da zahlt sich Tag 2 aus |
| 4 | Der obere Stollenweg bleibt finster, die vierzehn schlafen beim Herrn Petek? | Ja. Sonst hätte der Hang keine Folgen |

**Dauer:** geschätzt rund 25 Minuten, mit allen Umwegen rund 30, dazu die letzte Seite. **Aufnahmen:** 125 neue Sätze pro Sprache, davon 31 von Frau Stromberger.

---

## 2. What it takes over from day two

`Day2Memory` (`src/story/day2-memory.ts`) goes in unchanged. Direct start = `memoryOf(null)`: the harmless answers.

| Remembered | Value | On day three | Direct start |
|---|---|---|---|
| `first` | water / node | Herr Petek's extra sentence with the beds (section 3, scene 6) | water |
| `niko` | kind / stern | One text on the way up the hill | kind |
| `rumour` | slow | Somebody asks back: „Stimmt das diesmal?“ (`d3-echo-doubt`) | quick: nobody asks |
| `kofler` | trusts / honest, evasive | The little shop on the way up: whole, or a board for a window | trusts |
| `light` | horn / fish, lost | Jakob's diesel note in section 4 | horn |
| `nodes` | good, `null` | Section 3: the call for help reaches every house at once | good |
| | medium | Some houses hear no node themselves, their neighbours' boxes pass it on; where nobody looks, Niko runs | |
| | poor | As medium, and in section 2 the west is ready one round later | |
| `leak2` | yes | not used | no |
| `petekSeen` | no | not used; he is only heard until the evening | |
| Ploner: Petek / cake | **not in `Day2Memory` today** | not used | |
| `operator` | ham / free | Seewalden on 2 m in the morning | as chosen in the menu |

Always true: fourteen people and a dog from the upper Stollenweg slept in the Leuchtturm; Paul's box was „zuletzt gehört 19:52“ (summer 20:52); eight PMR sets were lent out; Gerti took over the night.

**Toni's last sentence of day two** („Morgen gibt's wieder Strom! ... Moment. Da steht noch was drunter.“) stays as recorded. What stands underneath is: „... hoffen wir. Wann und wo, weiß derzeit niemand.“ The evening promised something nobody knew, so day two needs no change.

**Direct start.** This card, Gerti's other first line, and after the first look at the glow the known minute of radio with Jakob (`d2-learn-0` to `-4`, all recorded, with their buttons).

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-001` | *Text* | Was bisher war | The story so far | new |
| `d3x-002` | *Text* | Vorgestern Abend ist überall der Strom ausgefallen, und mit ihm Telefon und Internet. | The evening before last the power went out everywhere, and phone and internet with it. | new |
| `d3x-003` | *Text* | Im Leuchtturm Mitte gibt es Licht, Suppe und Funk. Du bist Funkbrücke 7. | In the Leuchtturm Mitte there's light, soup and radio. You are Radio Bridge 7. | new |
| `d3x-004` | *Text* | Gestern Abend mussten vierzehn Leute aus dem Stollenweg heraus, weil der Hang nicht mehr sicher war. Der Hang ist heruntergekommen. Alle sind da. | Last night fourteen people had to leave the Stollenweg because the slope was no longer safe. The slope came down. Everybody is here. | new, winter and summer |
| `d3x-004b` | *Text* | Gestern Abend mussten vierzehn Leute aus dem Stollenweg heraus, weil der Bach immer höher gestiegen ist. In der Nacht ist er über die Straße gegangen. Alle sind da. | Last night fourteen people had to leave the Stollenweg because the brook kept rising. During the night it flooded the road. Everybody is here. | new, spring |
| `d3x-004c` | *Text* | Gestern Abend mussten vierzehn Leute aus dem Stollenweg heraus, weil der Sturm immer stärker geworden ist. Jetzt liegen dort Bäume über der Straße. Alle sind da. | Last night fourteen people had to leave the Stollenweg because the storm kept getting stronger. Now there are trees lying across the road. Everybody is here. | new, autumn |

**Newly remembered:** plugs pulled at the first light (0 to 3); the two chosen sentences; `linden` honest / guess; who walked (`toni` / `kofler`); how often the needle was too far; `rescue` waited / pressed; who washed up; where the radio lies at the end.

### Where everybody stands, and whether the radio holds

Calculated with `src/radio/propagation.ts` and `coverage.ts` on the real map, state `day2` 51fb3c9; quarters from `day3-power` 773092d. Numbers are dB above the limit, winter / summer, typical value within 15 m of the place; in brackets the bad spots there (one in ten). „Holds“ = at least 11 dB also in the bad spots, the game's own measure for nine times out of ten. Trees are counted for PMR with the values for mesh. For the desk the walls of the Leuchtturm are counted; the game itself takes the place in front of its door, which holds as well (at least 15 dB, 21 to the Lindenviertel).

| Contact | Place (x, z) | Metres | PMR | |
|---|---|---|---|---|
| Desk – neighbour with the rumour | -1397, -269 | 220 | 36 / 36 (30) | holds |
| Desk – Niko in his street, western edge of the Spitalviertel | -1378, -432 | 376 | 50 / 50 (48) | holds |
| Yard – Niko in the stairwell | same | 399 | 31 / 31 (28) | holds |
| Desk – large hospital building | -150, -1040 | 1540 | 10 / 10 (-9) | **by luck: Niko does not call from there** |
| Desk – Herr Petek at his window | -1459, 66 | 175 | 38 / 38 | holds |
| Desk – Herr Petek inside the closed lift | same | 175 | -4 / -4 | **does not hold: he holds the set out through the gap, 23** |
| Desk – Frau Stromberger at the substation, below the wood | -1494, -429 | 403 | 45 / 44 (42) | holds |
| Desk – Frau Kofler, corner of the Stollenweg | -1799, -242 | 498 | 39 / 39 (25) | holds |
| Desk – Frau Kofler, corner of the Zirbengasse | -1801, -22 | 466 | 28 / 28 (17) | holds |
| Desk – Toni or Frau Kofler, near edge of the Lindenviertel | -820, -84 | 516 | 28 / 28 (26) | holds |
| Desk – roundabout with the fish | 758, 319 | 2128 | -11 / -11 | **does not hold: only Rudi speaks from there, on CB** |
| Desk – hut in the Schulstraße | -1799, -235 | 496 | 44 / 44 (29) | holds |
| Hut – Frau Kofler, corner of the Zirbengasse | -1801, -22 | 213 | 41 / 41 (20) | holds |
| Hut – middle of the Zirbengasse | -1905, -2 | 256 | 20 / 19 (4) | **by luck: she stays at the corner** |
| Hut – Niko, lower Stollenweg | -1960, -232 | 161 | 32 / 31 (12) | holds |
| Hut – far end of the Zirbengasse | -2048, -45 | 313 | -2 / -3 | **does not hold: Niko calls before he runs in** |
| Hut – Herr Petek at his window | -1459, 66 | 454 | 65 / 65 (47) | holds |
| Hill – Frau Resch, window of her room | -1459, 66 | 653 | 29 / 27 (25) | holds (13 / 11 behind insulated glass) |
| Hill – Herr Petek, his room | same | 653 | 29 / 27 (25) | holds |
| Hill – Frau Kofler at home, Schulstraße | -1799, -242 | 507 | 37 / 35 (17) | holds |
| Hill – Toni in the yard | -1354, -34 | 557 | 21 / 19 (14) | holds |
| Hill – Gerti at the desk | -1336, -58 | 536 | 22 / 20 (17) | holds |

| Contact | Mesh | |
|---|---|---|
| Desk – node on the hill | 33 / 31 | holds |
| Node on the hill – dispatch centre (antenna 17 m) | about 31 / 29 | holds |
| Hut – node on the hill | 50 / 48 | holds |

| Contact | CB, roof antenna, noise at the desk counted | |
|---|---|---|
| Rudi at the pass: highest point at the western edge of the map (-3980, -1240), 2.9 km | 26 | holds |
| Rudi further out, 5 to 12 km with free sight (estimate without map) | 25 to 19 | holds |
| Rudi at the fish, 2.1 km | 9 (8) | below 11, but steady all around him; two bars, as on day two |
| Rudi at the fish, handheld in the yard | nothing (`docs/day2/radio.md`) | **does not hold: in section 1 he is heard from the desk set in the open window** |

**Houses in the west, section 3.** Of the 87 houses of day two 77 hang on the Weststadt, the ten others are in the dark upper Stollenweg. Directly on a node, winter / summer:

| Player + Niko on day two | Of 77 | Rest |
|---|---|---|
| Sonnwendhof + Stollenweg, Schuldach + Stollenweg (`good`) | 71 / 70, 69 / 68 | 6 to 9 |
| Sonnwendhof + Hochstand, Brücke + Stollenweg (`medium`) | 66 / 66, 60 / 57 | 11 to 20 |
| Schuldach + Hochstand, Brücke + Hochstand (`poor`) | 56 / 56, 51 / 49 | 21 to 28 |

With the rule of day two that a box also passes on to the box next door, **every one of the 77 is reached in every case.** So the rescue does not cheat: the message always arrives, only in more jumps. Niko runs to people who do not look at their box, not to houses without radio.

### Radio terms, each explained once, when it first appears

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-005` | *Text* | PMR: kleine Funkgeräte für jeden, ein paar Straßen weit. | PMR: small radios anybody may use, good for a few streets. | section 1, scene 3 |
| `d3x-006` | *Text* | CB: der Funk der Lkw-Fahrer, ein paar Kilometer weit. | CB: the lorry drivers' radio, good for a few kilometres. | section 1, scene 3 |
| `d3x-007` | *Text* | Amateurfunk: reicht weit, braucht eine Prüfung. 73 heißt viele Grüße. | Amateur radio: reaches far, needs an exam. 73 means best regards. | exam; section 1, scene 3 |
| `d3x-008` | *Text* | Mesh: Kästchen, die Texte von einem zum anderen weitergeben. So schreibt uns auch die Leitstelle. Sie schickt die Einsatzkräfte. | Mesh: little boxes that pass texts from one to the next. That's how dispatch writes to us, too. They send out the emergency crews. | section 1, scene 3 |
| `d3x-009` | *Text* | Die Kästchen, die das weitergeben, heißen Nodes. Zwei davon stehen seit gestern im Westen. | The boxes that pass it on are called nodes. Two of them have been standing in the west since yesterday. | section 3, scene 4 |

---

## 3 and 4. The sections, with all spoken lines and all texts

**How to read it.** Each row is one entry of the game in German and English. A name in „Speaker“ = one recording; **Radio** = through the radio filter. *Text* = read, never spoken. *Choice* = one of several labels, *Button* = the only one. „When“: `all`; `played` / `new` = day two played or skipped; `winter` / `summer`; `exam`; `asked` = only after that choice. The prefix of an ID is only a name; a sentence that moved from v1 to another section keeps its ID.

**People.** Known: Gerti, Jakob, Vera (silent), Toni (voice `air2`), Niko, Paul (writes, never speaks), Herr Petek, Frau Kofler, Brandstätter, Rudi, Mitzi, Seewalden. New voices: **Frau Stromberger** and, for two sentences, **Frau Resch**.

**The quarters** (invented)

| Quarter | What is there | Who answers | Order |
|---|---|---|---|
| Spitalviertel | houses round the hospital, waterworks | Niko, PMR | 1 |
| Lindenviertel | supermarket, car dealer, roundabout with the fish | nobody has a radio | 2 |
| Sonnwendviertel | Sonnwendhof | Herr Petek, PMR | 3 |
| Weststadt | Schulstraße, Zirbengasse, lower Stollenweg | Frau Kofler, PMR; the houses by mesh | 4 |
| Mitte | Leuchtturm | the player | 5, last |

**Who decides.** The grid operator switches, and only when the line has power. The crisis team sets the order in the town. The dispatch centre passes on. The player finds out, tells people, asks, and reports. He never switches a quarter.

**What the player never sees:** a countdown, a percentage, a „game over“.

**Time at reading speed.** 0.7 s + 66 ms per letter for each line and each text, 3.5 s per choice. Handling, the needle, walks (with the shortcut) and pauses are estimates, not measured; the last page is not included. "Usual" = day two played, no exam, few mistakes. "Long" = direct start, exam, all detours.

| Section | Lines recorded | Handling, estimated | Usual | Long |
|---|---|---|---|---|
| 1, early morning | 25 | 1:20 | 4:35 | 6:20 |
| 2, late morning | 42 | 1:40 | 7:40 | 8:40 |
| 3, afternoon | 37 | 2:10 | 7:10 | 8:25 |
| 4, evening | 21 | 2:45 | 5:55 | 6:55 |
| Sum | 125 | 7:55 | **25:20** | **30:20** |

---

### Section 1, early morning: „Es leuchtet“

**The one new task:** *Gehört oder gesehen?* Asking every report the same question, and sorting it.

**Time.** Winter about 6:15, black night, snow on the roofs. Spring about 4:45, summer about 3:30, still night, warm, wet leaves. Autumn about 5:50. The weather is what was chosen in the menu; lightning stays away from the light coming on to the dark.

#### Scene 1: Kein Feuer

**Place.** Warm room, the camp bed of yesterday, dark. A hand on the shoulder.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-up-0` | Gerti | Wach auf! Nein, es brennt nicht. Es leuchtet. | Wake up! No, there's no fire. There's a light. | played |
| `d3-up-new` | Gerti | Wach auf! Ich bin die Gerti, und du bist Funkbrücke 7. Seit zwei Tagen ist alles finster. Und jetzt leuchtet da was! | Wake up! I'm Gerti, and you're Radio Bridge 7. Everything's been dark for two days. And now there's a light out there! | new |
| `d3-up-1` | Gerti | Da drüben im Westen, über den Dächern. Seit einer Viertelstunde schau ich hin, und es geht nicht weg. | Over there in the west, above the roofs. I've been watching it for a quarter of an hour, and it won't go away. | all |

**Place.** Yard. **Sees.** Twenty people in blankets, all looking the same way. Behind the black ridge the sky is pale, like the edge of a door with a lamp behind it. **Hears.** Only the generator.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-010` | *Choice* | Geht da die Sonne auf? | Is that the sun coming up? | all |
| `d3x-011` | *Choice* | Brennt es dort? | Is there a fire over there? | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-up-sun` | Gerti | Im Westen? Das wär was Neues. | In the west? That would be a first. | asked |
| `d3-up-fire` | Gerti | Feuer flackert. Das da steht ganz still. | Fire flickers. That one's perfectly still. | asked |

Beside her stands Jakob, awake in one second as always, in his yellow high-vis vest, the collar full of creases. **The one preparation of the last line:**

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-vest` | Jakob | Ja, ich hab in der Zitronenfarbenen geschlafen. Die zieh ich erst aus, wenn einmal nichts mehr passiert. | Yes, I slept in the lemon-yellow one. I'm not taking it off until nothing happens for once. | all |

(Direct start: here the minute of radio with Jakob, skippable, +1:10.)

#### Scene 2: Das Kleingedruckte

Toni comes running, apron over the pyjamas, waving last night's notice.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-note-0` | Toni | Ich hab's doch gesagt! Da steht es, schwarz auf weiß: „Morgen gibt es wieder Strom ...“ | I told you so! Here it is, in black and white: "The power will be back tomorrow ..." | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-012` | *Button* | Und was steht drunter? | And what does it say underneath? | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-note-1` | Toni | „... hoffen wir. Wann und wo, weiß derzeit niemand.“ ... Das ist aber wirklich klein gedruckt. | "... we hope. At present nobody knows when or where." ... That really is very small print. | all |

#### Scene 3: Gehört oder gesehen? (the new task)

**Place.** Radio desk, as in all PMR scenes with somebody far away. Everything is blinking at once.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-sort-0` | Jakob | Jede Meldung will wahr sein. Frag jeden dasselbe: Hast du das selber gesehen? | Every report wants to be true. Ask everybody the same thing: did you see it yourself? | all |

**How it plays.** Three fields on the desk. The glow is already a card, the player saw it himself. He answers the calls in any order, asks the question with the talk key, and puts the card down.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-013` | *Text* | Selbst gesehen | Seen by ourselves | all |
| `d3x-014` | *Text* | Von jemandem, der es gesehen hat | From somebody who saw it | all |
| `d3x-015` | *Text* | Nur weitererzählt | Only passed on | all |
| `d3x-016` | *Text* | Heller Schein im Westen | Bright glow in the west | all |
| `d3x-017` | *Text* | Um acht gibt es Strom | Power at eight o'clock | all |
| `d3x-018` | *Text* | Licht in Seewalden | Light in Seewalden | all |

**PMR:**

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-eight-0` | Nachbarin, **Radio** (voice `air1`) | Weitersagen: Um acht haben wir alle wieder Strom! Das weiß ich ganz sicher, von meiner Schwägerin! | Pass it on: at eight we'll all have power again! I know it for certain, from my sister-in-law! | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-019` | *Button* | Hat sie das selber gesehen? | Did she see that herself? | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-eight-1` | Nachbarin, **Radio** (voice `air1`) | Gesehen? Nein. Sie hat's vom Friseur, und der hat's von einem mit einer Schürze. Der hat einen Zettel gehabt. | Seen it? No. She got it from the hairdresser, and he got it from a man in an apron. Who had a notice. | all |
| `d3-note-2` | Toni | Schaut mich nicht so an! „Um acht“ hab ich nie gesagt. Das ist unterwegs dazugekommen. | Don't look at me like that! I never said "at eight". That got added on the way. | all |

**CB:**

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-rudi-0` | Rudi, **Radio** | Da ist der Milchmann! Ich bring die nächste Fuhre und steh grad oben am Pass. Drüben in Seewalden, wo ich herkomm, brennt Licht! | Milkman here! I'm bringing the next load, and I'm up on the pass right now. Over in Seewalden, where I've just come from, the lights are on! | all |
| `d3x-181` | *Text* | Rudi fährt den Tankwagen. „Milch“ heißt Diesel, weil am Funk jeder mithört. | Rudi drives the fuel tanker. “Milk” means diesel, because everybody can listen in. | new |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-020` | *Button* | Hast du das selber gesehen, Rudi? | Did you see that yourself, Rudi? | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-rudi-1` | Rudi, **Radio** | Mit meinen eigenen zwei Augen! Straßenlampen, Fenster, und eine Tankstelle wie ein Christbaum! | With my own two eyes! Street lamps, windows, and a petrol station like a Christmas tree! | all |

**With exam, 2 m:**

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-see-0` | Seewalden, **Radio** | OE0KTF von OE0XSW. Bei uns brennt Licht! Seit einer halben Stunde, ganz ohne Ankündigung. Mehr wissen wir auch nicht. 73. | OE0KTF, this is OE0XSW. We've got light! For half an hour now, with no warning at all. That's all we know, too. 73. | exam |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-021` | *Button* | OE0XSW von OE0KTF. Verstanden, danke. Wir freuen uns mit euch. 73. | OE0XSW, this is OE0KTF. Understood, thank you. We're happy for you. 73. | exam |

A card in the wrong field comes back:

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-sort-no` | Jakob | Selber gesehen oder nur gehört? Das ist nicht dasselbe. | Seen it, or only heard about it? That's not the same thing. | asked |

The glow and Rudi's town lie in the same direction: two sightings that fit. The player asks the dispatch centre by mesh, one press, and gets an answer.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-022` | *Button* | An die Leitstelle: Licht in Seewalden. Unser Fahrer hat es selbst gesehen. Kommt der Strom auch zu uns? | To dispatch: light in Seewalden. Our driver saw it himself. Is the power coming to us too? | all |
| `d3x-023` | *Text* | „Bestätigt: Seewalden hat Strom. Es kommt ein Ort nach dem anderen dran. Auenbruck: Zeitpunkt unbekannt. Auch wir erfahren es nicht vorher.“ | “Confirmed: Seewalden has power. One town after another is getting its turn. Auenbruck: time unknown. We won't be told in advance either.” | all |

#### Scene 4: Das weiß ich nicht

The whole yard looks at the player.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-024` | *Text* | „Und wir? Wann kommen wir dran?“ | “And us? When is it our turn?” | all |

One very short announcement, no choice: the player holds the talk key and says what he knows.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-025` | *Button* | In Seewalden brennt Licht. Wann wir drankommen, weiß ich nicht. | There's light in Seewalden. When it's our turn, I don't know. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-tell-true` | Gerti | Weißt, was am Funk der schwerste Satz ist? „Das weiß ich nicht.“ Und du hast ihn grad gesagt. | Do you know what's the hardest sentence on the radio? "I don't know." And you've just said it. | all |

Waiting. Brandstätter puts his helmet on. Paul, eight, holds up a sheet of paper.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-028` | *Text* | Paul hat etwas aufgeschrieben: „Und mein Kasten?“ Der ist gestern am Fensterbrett geblieben, oben im Stollenweg. | Paul has written something down: “And my box?” It stayed on the window sill yesterday, up in the Stollenweg. | all |
| `d3-boss-1` | Brandstätter | Der Hang wird heut angeschaut. Erst wenn die Fachleute Ja sagen, gehen wir hinauf. Vorher keiner, auch ich nicht. | They're checking the slope today. We only go up when the experts say yes. Nobody before that, not even me. | winter, summer |
| `d3-boss-1b` | Brandstätter | Da oben wird heut alles angeschaut. Erst wenn die Fachleute Ja sagen, gehen wir hinauf. Vorher keiner, auch ich nicht. | They're checking everything up there today. We only go up when the experts say yes. Nobody before that, not even me. | spring, autumn |
| `d3-boss-box` | Brandstätter | Deinen Kasten bring ich mit, Paul. Der hat bis zum Schluss Dienst gemacht, das ist quasi ein Kollege. | I'll bring your box back, Paul. It stayed on duty to the very end, that practically makes it a colleague. | all |

#### Scene 5: Licht (closing beat)

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-029` | *Text* | Eine Stunde später | One hour later | all |

The glow has gone pale. Nobody looks up any more. Gerti folds her blanket.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-light-0` | Gerti | Ich leg mich jetzt hin. Das kann noch ewig dau... | I'm going to lie down now. This could take for ev... | all |

*Recording:* speak the whole word „dauern“ (“ever”) and cut the sound inside it.

**Sees.** The street lamp at the gate flickers and stands. Then the next. Then the whole street, the windows, house after house up the hill, as far as one can see. Nobody says a word for two seconds. **Hears.** And then a roar from the whole town. Music from an open window, a vacuum cleaner that runs on its own, a washing machine. Strangers hug each other. Toni kisses the ladle. Rudi is heard from the CB set on the radio desk, which Jakob has put in the open window at full volume: a handheld in the yard would not hear him from the fish.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-light-1` | Niko, **Radio** | Licht! Licht! Die Mama tanzt im Stiegenhaus! | Light! Light! My mum's dancing on the stairs! | all |
| `d3-light-2` | Herr Petek, **Radio** | Der Lift geht wieder! Ploner, steig ein, wir fahren! | The lift's working again! Ploner, get in, we're going for a ride! | all |
| `d3m-rudi-0` | Rudi, **Radio** | Da ist der Rudi. Ich steh beim Kreisverkehr im Lindenviertel. Du ... der Fisch leuchtet! Von innen! Blau! | Rudi here. I'm at the roundabout in the Linden quarter. Hey ... the fish is lit up! From inside! Blue! | all |
| `d3x-182` | *Text* | Mitten im Kreisverkehr steht ein Fisch, so groß wie ein Laster. | In the middle of the roundabout there's a fish as big as a lorry. | new |

The talk key glows. It makes no difference what is chosen.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-030` | *Choice* | Licht! Wir haben Licht! | Light! We've got light! | all |
| `d3x-031` | *Choice* | Bitte nicht alles auf einmal! | Please, not everything at once! | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-032` | *Text* | Niemand hört dich. Es ist viel zu laut. Es ist wunderbar. | Nobody can hear you. It's far too loud. It's wonderful. | all |

The lamps turn a little brown. At the gate, on the wall of the house next door, hangs a cable reel; the whole queue is plugging in whatever it carries. **The player's hands:** he runs there and pulls plugs, as in the tent on day two. Nobody tells him to; the reel is the only thing that can be used.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-173` | *Button* | Heizstrahler abstecken | Unplug the heater | winter |
| `d3x-174` | *Button* | Klimagerät abstecken | Unplug the air conditioner | summer |
| `d3x-175` | *Button* | Wasserkocher abstecken | Unplug the kettle | all |
| `d3x-176` | *Button* | Waffeleisen abstecken | Unplug the waffle iron | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3m-rudi-1` | Rudi, **Radio** | Und die Fenster! Und die Auslagen! Und das Autohaus, mit allen Scheinwerfern! Und ... oh. | And the windows! And the shops! And the car dealer, with all his spotlights! And ... oh. | all |

Rudi starts with the first plug, or after four seconds if nobody touches the reel. Two plugs come out easily; with each the lamp above gets a shade lighter, and the street behind it a shade browner. The third one sticks. **Rudi's „oh“ is the bang, in every case:** only then the third plug comes loose, if the player is pulling at it. One dull bang, from far away. Then everything is gone, all at once, from the hill down to the gate. The roar breaks off. Somewhere the vacuum cleaner runs down. **Five seconds.** The plug is still in his hand.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-177` | *Text* | Es hat nicht gereicht. | It wasn't enough. | pulled at least one |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3m-rudi-2` | Rudi, **Radio** | Jetzt ist er wieder finster, der Fisch. | Now it's dark again, the fish. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-033` | *Text* | Tag 3, Vormittag | Day 3, late morning | all |

---

### Section 2, late morning: „Noch einmal“

**The one new task:** *Drei Sätze.* An announcement so short that everybody keeps it, made while nobody knows how much time is left; and hearing from the answers whether it has arrived.

**Time.** Winter about 8:30, grey. Summer about 8:30, bright. It is day, and still it feels darker than the night.

#### Scene 1: Finsterer als vorher

**Place.** Hall. The house has its own light, from the generator, and nobody is glad of it. People sit where they were standing.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-034` | *Text* | Ein Mädchen fragt, ob es etwas falsch gemacht hat. Es hat den Fernseher eingeschaltet. | A little girl asks if she did something wrong. She switched on the television. | all |
| `d3m-low-0` | Toni | Jetzt ist es finsterer als vorher. Geht das überhaupt? | Now it's darker than before. Is that even possible? | all |
| `d3m-low-1` | Gerti | Ja. Weil wir's jetzt schon einmal gehabt haben. | Yes. Because now we've had it once. | all |
| `d3x-035` | *Text* | „Das Umspannwerk ist explodiert.“ „Das kommt nie wieder.“ So reden sie im Hof. | “The substation has blown up.” “It's never coming back.” That's the talk in the yard. | all |
| `d3x-036` | *Text* | „Und acht ist es auch schon vorbei.“ | “And it's past eight, too.” | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-037` | *Button* | Hat das jemand selber gesehen? | Did anybody see that for themselves? | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-180` | *Text* | Ein Lift ist ein Kasten aus Blech. Zum Glück ist die Tür einen Spalt offen geblieben. | A lift is a metal box. Luckily the door has stayed open a crack. | all |
| `d3m-lift-0` | Herr Petek, **Radio** | Petek hier. Ich steh im Lift. Der Lift steht auch. Weit sind wir nicht gekommen. | Petek here. I'm stuck in the lift. So is the lift. We didn't get very far. | all |
| `d3a-lift-1` | Herr Petek, **Radio** | Der Ploner ist bei mir auf Besuch, und der Eierlikör ist auch da. Lasst euch ruhig Zeit. | Ploner's come to visit, and the egg liqueur's here too. Take all the time you like. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-039` | *Button* | An die Leitstelle: Zwei Personen im Lift, Sonnwendhof, Stiege 2. Wohlauf. | To dispatch: two people in the lift, Sonnwendhof, staircase 2. Both well. | all |
| `d3x-040` | *Text* | „Verstanden. Feuerwehr kommt. Eierlikör notiert.“ | “Understood. Fire brigade on its way. Egg liqueur noted.” | all |

#### Scene 2: Das war ich

Frau Kofler comes in with a woman in work clothes, helmet under her arm, mud or snow up to her knees. The hall goes quiet. After the names she crouches down to the girl from scene 1 and says `d3m-why-0` to her; `d3m-strom-3` is for everybody, spoken in the room, not by radio.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3m-kofler-in` | Frau Kofler | Diese Dame wollt vom Umspannwerk zum Rathaus. Ich glaub, sie ist hier besser aufgehoben. | This lady was on her way from the substation to the town hall. I think she's in better hands here. | all |
| `d3-strom-0` | Stromberger | Stromberger, vom Netzbetreiber. Sagt jetzt nichts. | Stromberger, from the power grid. Strom as in electricity. Don't say a word. | all |
| `d3-boss-0` | Brandstätter | Ich sag nichts. Brandstätter, Feuerwehr. | Not a word. Brandstätter, fire brigade. Brand as in fire. | all |
| `d3m-why-0` | Stromberger | Du hast nichts falsch gemacht. Das war ich. Die Leitung hat plötzlich Strom gehabt, und ich hab die ganze Stadt eingeschaltet, in einem Zug. | You didn't do anything wrong. That was me. The line suddenly had power, and I switched on the whole town, in one go. | all |
| `d3m-strom-3` | Stromberger | Das war zu viel auf einmal. Jetzt will alles gleichzeitig laufen. Da schaltet der Schutz ab. Kaputt ist nichts. | That was too much at once. It all wants to run at the same time now. So the protection cuts out. Nothing's broken. | all |
| `d3x-178` | *Text* | Du hast noch immer den Stecker in der Hand. „Genau das“, sagt sie, „nur hunderttausendmal.“ | You're still holding the plug. “Exactly that,” she says, “only a hundred thousand times.” | pulled at least one |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-041` | *Button* | Gibt es denn einen Plan? | So is there a plan? | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3m-why-1` | Stromberger | Einen guten. In den Bergen fängt ein Kraftwerk ganz allein an, dann kommt Ort für Ort dazu. Nur gesagt hat ihn euch keiner. | A good one. A power plant in the mountains starts up all by itself, then town after town gets added. It's just that nobody told you. | all |
| `d3m-kofler-why` | Frau Kofler | Dann sagen Sie es jetzt. Wann kommt der Strom? | Then tell us now. When is the power coming? | all |
| `d3m-why-2` | Stromberger | Vielleicht in ein paar Minuten. Vielleicht erst am Abend. Ich weiß es auch erst, wenn die Leitung lebt. | Maybe in a few minutes. Maybe not until tonight. I won't know either until the line comes alive. | all |
| `d3m-why-3` | Stromberger | Und dann schalt ich Viertel für Viertel. Fällt es uns noch einmal um, kommen zuerst andere dran, und ihr wartet. | And then I'll switch on quarter by quarter. If it falls over again, others get their turn first, and you wait. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-042` | *Button* | Dann nimm das da. Es ist unser letztes Funkgerät. | Then take this. It's our last radio. | all |

Seven are out, this is the eighth. She turns Toni's notice over, writes on the back, and is on her way out while the ink is wet.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-043` | *Text* | Im Umspannwerk sind nach zwei Tagen die Batterien leer. Darum muss dort jemand stehen und selbst schalten. | After two days the batteries at the substation are flat. That's why somebody has to stand there and do the switching in person. | all |

#### Scene 3: Drei Sätze (the new task)

The back of the notice, her handwriting:

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-044` | *Text* | Herd aus, und alles weg, was draufsteht. | Cooker off, and take away anything standing on it. | all |
| `d3x-045` | *Text* | Heizstrahler und Boiler aus. | Electric heaters and boilers off. | winter |
| `d3x-046` | *Text* | Klimageräte und Boiler aus. | Air conditioners and boilers off. | summer |
| `d3x-047` | *Text* | Eine Lampe einschalten, dann merkt ihr, wann er da ist. | Switch on one lamp, then you'll know when it's back. | all |
| `d3x-048` | *Text* | Nicht mit dem Lift fahren. | Don't use the lift. | all |
| `d3x-049` | *Text* | Das erste Wasser rinnen lassen, bis es klar ist. | Let the first water run until it's clear. | all |
| `d3x-050` | *Text* | Und danach eins nach dem anderen. BITTE. | And after that, one thing at a time. PLEASE. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-say-1` | Toni | Drei Sätze merk ich mir. Beim vierten vergess ich den ersten. Das ist erforscht. An mir. | Three sentences I can remember. With the fourth I forget the first. It's been researched. On me. | all |
| `d3m-cloth` | Jakob | Die Vera sagt, wer bereit ist, soll ein weißes Tuch ins Fenster hängen. Dann können auch die antworten, die kein Funkgerät haben. | Vera says anyone who's ready should hang a white cloth in the window. Then people without a radio can answer, too. | all |

Vera has said nothing. She has held up a tea towel.

**How it plays.** „Herd aus“ is fixed, and so is the cloth. The player picks two more from the note.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-051` | *Text* | „Herd aus“ ist fix. Such noch zwei Sätze aus | “Cooker off” is fixed. Choose two more | all |

| Sentence | Left out, this happens later |
|---|---|
| **heat** (heaters, air conditioners, boilers) | section 3: the needle starts higher, one more wait |
| **lamp** | section 3: a street sits by candlelight although the power is on |
| **lift** | section 3: Herr Petek is stuck again, in the same lift |
| **water** | section 4: brown coffee |

There is no wrong pair. Whoever takes a fourth sentence hears Toni repeat it:

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-say-four` | Toni | Den Herd in den Lift, die Lampe ins Wasser, und der Boiler darf nicht fahren. Hab ich's? | Cooker in the lift, lamp in the water, and the boiler isn't allowed to ride. Have I got it? | asked |

Hold the talk key to send exactly these three sentences, or speak them in one's own words. No choice of wording.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-echo-doubt` | Nachbarin, **Radio** (voice `air1`) | Und das stimmt diesmal? Gestern war auch schon alles gratis. | And it's true this time? Yesterday everything was free, too. | `slow` |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-055` | *Button* | Diesmal hab ich selber gefragt. | This time I asked for myself. | slow |

From the kitchen, a sound of somebody thinking:

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3-mitzi-0` | Mitzi | Der Elektroherd? Der ist seit zwei Tagen aus. ... Nein. Der ist seit zwei Tagen ein. | The electric cooker? That's been off for two days. ... No. That's been on for two days. | all |

**Does.** Take the bowl off the plate, turn the knob to zero. Two grips.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-056` | *Text* | Der Elektroherd hängt nicht am Generator, darum ist die Platte kalt. Drauf steht eine Plastikschüssel mit Keksen. Sie hat es sehr gemütlich dort. | The electric cooker isn't on the generator, so the hotplate is cold. On it stands a plastic bowl of biscuits. It looks very cosy there. | all |

#### Scene 4: Ein klares Ja

**Sees.** Vera's town plan with five fields. White cloths appear in the windows opposite. The quarters report; the player accepts or asks again.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-057` | *Text* | „Lift Sonnwendhof: zwei Personen befreit. Flasche leer.“ | “Lift at the Sonnwendhof: two people freed. Bottle empty.” | all |
| `d3m-spital-0` | Niko, **Radio** | Spitalviertel, der Niko. Herde aus, Lampen an, Lifte stehen. Das hat die Mama kontrolliert. Bereiter geht's nicht! | Hospital quarter, Niko here. Cookers off, lamps on, lifts not moving. My mum checked. It doesn't get any more ready! | all |
| `d3m-petek-0` | Herr Petek, **Radio** | Sonnwendviertel, Petek. Na ja. Passt schon. | Sonnwend quarter, Petek here. Oh well. Should be fine. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-058` | *Choice* | Bereit, verstanden. | Ready, understood. | all |
| `d3x-059` | *Choice* | „Passt schon“, was heißt das? | “Should be fine”, what does that mean? | all |

After the first answer Jakob shakes his head, and the question is there again:

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3m-petek-ask` | Jakob | „Passt schon“ ist kein Ja. Das ist ein Gefühl. Frag noch einmal. | "Should be fine" isn't a yes. It's a feeling. Ask again. | asked |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3m-petek-1` | Herr Petek, **Radio** | Das heißt, die Frau Winkler im zweiten Stock dreht grad den Boiler auf. Frau Winkler! Aus, hab ich gesagt! | It means Frau Winkler on the second floor is just turning on her boiler. Frau Winkler! Off, I said! | all |
| `d3m-petek-2` | Herr Petek, **Radio** | So. Jetzt sag ich's, wie sich's gehört: Sonnwendviertel ist bereit. | Right. Now I'll say it properly: Sonnwend quarter is ready. | all |
| `d3m-kofler-0` | Frau Kofler, **Radio** | Weststadt. Schulstraße, Zirbengasse und der untere Stollenweg: bereit. Der obere bleibt weg. Dort liegt der Strommast. | West side. Schulstraße, Zirbengasse and the lower Stollenweg: ready. The upper part stays off. The power pole has come down there. | good, medium |
| `d3m-kofler-poor` | Frau Kofler, **Radio** | Weststadt: noch nicht bereit. Von jedem dritten Haus hör ich nichts. Ich schick die Freiwilligen klopfen. | West side: not ready yet. I hear nothing from every third house. I'm sending the volunteers to knock. | poor |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-060` | *Button* | Verstanden. Lindenviertel, bitte kommen. | Understood. Linden quarter, come in, please. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-061` | *Text* | Rauschen. Im Lindenviertel hat niemand ein Funkgerät. Ob dort etwas angekommen ist, weiß keiner. | Static. Nobody in the Linden quarter has a radio. Whether anything got through there, nobody knows. | all |

The player lifts the radio to call again. He does not get that far.

#### Scene 5: Zu früh

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3m-early-0` | Stromberger, **Radio** | Funkbrücke 7! Die Leitung lebt! Jetzt, nicht später! Wer ist bereit? | Radio Bridge 7! The line's alive! Now, not later! Who's ready? | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-062` | *Button* | Spitalviertel ist bereit. Sonnwendviertel ist bereit. | Hospital quarter is ready. Sonnwend quarter is ready. | nodes poor |
| `d3x-188` | *Button* | Spitalviertel, Sonnwendviertel und Weststadt sind bereit. | Hospital quarter, Sonnwend quarter and west side are ready. | nodes medium, good |

**The decision of the section**, remembered as `linden`. No clock runs; whoever waits hears her breathing.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-063` | *Text* | „Und das Lindenviertel?“ | “And the Linden quarter?” | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-064` | *Choice* | Lindenviertel: keine Antwort. | Linden quarter: no answer. | → honest |
| `d3x-065` | *Choice* | Lindenviertel: wird schon passen. | Linden quarter: should be fine. | → guess |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3m-strom-2` | Stromberger, **Radio** | Spitalviertel und Wasserwerk. Drei, zwei, eins. | Hospital quarter and waterworks. Three, two, one. | all |
| `d3m-spital-1` | Niko, **Radio** | Licht! In der ganzen Gasse! Und keiner schreit. Alle stehen nur da und schauen hinauf. | Light! All down the street! And nobody's shouting. They're all just standing there, looking up. | all |
| `d3x-066` | *Text* | Das Spital hängt wieder am Netz. Gerade rechtzeitig: Sein Diesel reicht nur mehr für ein paar Stunden. Im Wasserwerk laufen die Pumpen an. | The hospital is back on the grid. Just in time: it only has diesel for a few more hours. At the waterworks the pumps start up. | all |
| `d3m-linden-h2` | Stromberger, **Radio** | Es hält. Das Lindenviertel lass ich weg, bis dort wer Ja sagt. „Keine Antwort“ war genau richtig. | It's holding. I'll leave out the Linden quarter until somebody there says yes. "No answer" was exactly right. | honest |
| `d3m-linden-g2` | Stromberger, **Radio** | Und jetzt das Lindenviertel ... Nein. Wieder weg. Das Spital hält, Gott sei Dank. „Wird schon passen“ glaub ich dir heut nicht mehr. | And now the Linden quarter ... No. Gone again. The hospital's holding, thank goodness. I won't believe another "should be fine" from you today. | guess |
| `d3m-hold` | Stromberger, **Radio** | Mehr gibt die Leitung grad nicht her. Die anderen müssen warten. Ich meld mich, und wieder ohne Vorwarnung. | That's all the line can give for now. The others have to wait. I'll call you, and there won't be any warning next time either. | all |

Nobody cheers this time. In the hall one person starts to breathe, then all of them. Somebody has to go to the Lindenviertel and say it at the doors. There is no spare radio, so whoever goes takes his own along.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-067` | *Choice* | Toni, geh du. Mit dem ganzen Zettel. | Toni, you go. With the whole notice. | → toni |
| `d3x-068` | *Choice* | Frau Kofler, auf Sie hören die Leute. | Frau Kofler, people listen to you. | → kofler |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3m-toni-0` | Toni | Ich? Mich kennen sie dort. Der mit dem Gratis. ... Gut. Ich les ihnen alles vor. Auch die Rückseite. | Me? They know me there. The one with the free stuff. ... Fine. I'll read them everything. The back as well. | toni |
| `d3m-kofler-1` | Frau Kofler, **Radio** | Mach ich. Aber dann steht an der großen Kreuzung keiner, und die Ampel ist finster. | I'll do it. But then there's nobody at the big crossing, and the traffic lights are out. | kofler |
| `d3m-toni-cross` | Toni | Die Kreuzung nehm ich! Ich hab einen Schöpflöffel, der glänzt. | I'll take the crossing! I've got a ladle, it's nice and shiny. | kofler |
| `d3x-187` | *Text* | Frau Kofler erklärt es ihm über Funk: Arm hoch, alle warten. Toni übt mit dem Schöpflöffel. | Frau Kofler explains it to him on the radio: arm up, everybody waits. Toni practises with the ladle. | kofler |

#### Scene 6: Eine Tür

The player goes along for the first door; whoever was chosen does the rest alone.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3m-jakob-1` | Jakob | Geh mit, ich halt die Stellung. Und wenn wer ruft, sag ich: bitte warten. Das kann ich. | Go along, I'll hold the fort. And if anybody calls, I'll say: please wait. I'm good at that. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-069` | *Button* | Ins Lindenviertel | To the Linden quarter | all |

**Place.** A street at the near edge of the Lindenviertel, a door like those of day one, shortcut there and back. **Does.** Knock, listen, answer this one person. A man in a bathrobe. Afterwards a white cloth appears in his window, and then one next door.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3m-door-0` | Nachbar, Lindenviertel (voice `neighbour2`) | Zuerst war Licht, dann war keins. Dabei hab ich nur die Sauna eingeschaltet! Auf der kleinsten Stufe! | First there was light, then there was none. And all I did was switch on the sauna! On the lowest setting! | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-070` | *Choice* | Alle haben nur eine Kleinigkeit eingeschaltet. | Everybody only switched on one little thing. | all |
| `d3x-071` | *Choice* | Ihre Nachbarn haben auch nur was Kleines eingeschaltet. | Your neighbours only switched on something small, too. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3m-door-1` | Nachbar, Lindenviertel (voice `neighbour2`) | Jeder nur eine Kleinigkeit ... und alle zugleich. Oje. Ich geh und dreh sie ab. | Everybody just one little thing ... and all at once. Oh dear. I'll go and turn it off. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3m-walk-toni` | Toni | Eine von vierzig. Die anderen mach ich allein. Mich lachen sie wenigstens an. | One out of forty. I'll do the rest on my own. At least they smile when they see me. | toni |
| `d3m-walk-kofler` | Frau Kofler | Eine von vierzig, und schon sagt der Erste: Ich war es nicht. Das kenn ich aus dem Dienst. Gehen Sie nur, ich mach weiter. | One out of forty, and the very first one says: it wasn't me. I know that from work. You go ahead, I'll carry on. | kofler |

#### Scene 7: Weiße Tücher (closing beat)

**Sees.** From the yard, over the roofs: white cloths. In one street, in the next, then everywhere, hundreds. It is the first answer the whole town has given together.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3m-gerti-0` | Gerti | So, jetzt leg ich mich aber wirklich hin. Du brauchst mich ja nicht mehr. Weck mich, wenn das Licht da ist. | Right, now I really am going to lie down. You don't need me any more. Wake me when the lights are on. | all |
| `d3m-end-0` | Stromberger, **Radio** | Noch was, Funkbrücke 7. Wenn uns alles noch einmal zusammenbricht, fangen wir wieder bei null an. Ab jetzt geht's langsam. | One more thing, Radio Bridge 7. If it all collapses again, we start from zero. From now on we go slowly. | all |
| `d3m-end-1` | Jakob | Langsam? Da draußen stehen hunderttausend Leute mit dem Finger am Schalter! | Slowly? There are a hundred thousand people out there with a finger on the switch! | all |

Everybody looks at the player. Black.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-076` | *Text* | Tag 3, Nachmittag | Day 3, afternoon | all |

---

### Section 3, afternoon: „Der Zeiger“

**The one new task:** *Warten können.* Saying „jetzt“ to one street, watching a needle jump and sink, and keeping quiet until it is still. On day one the player learned to press the key. Now he learns not to. What follows in scene 4 is done with the tools of day two.

**Time.** Winter about 15:15, it gets dark while the scene runs, so each window can be seen. Summer about 17:00 in daylight: there it is heard, a fan, a fridge, a radio in a kitchen, a fountain that spits and then runs.

#### Scene 1: Zweiter Versuch

**Place.** Radio desk.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-077` | *Text* | „Der Krisenstab hat die Reihenfolge festgelegt: 1. Spitalviertel, schon am Netz. 2. Lindenviertel. 3. Sonnwendviertel. 4. Weststadt. 5. Mitte.“ | “The crisis team has set the order: 1. Hospital quarter, already on the grid. 2. Linden quarter. 3. Sonnwend quarter. 4. West side. 5. Centre.” | all |
| `d3-end-0` | Jakob | Fünfter? Die Mitte, das sind ja wir! Warum sind wir die Letzten? | Fifth? The centre, that's us! Why are we last? | all |
| `d3-end-1a` | Mitzi | Weil wir einen Generator haben, du Held. Die anderen nicht. | Because we've got a generator, you genius. The others haven't. | all |
| `d3a-linden-toni` | Toni, **Radio** | Lindenviertel! Ich war an jeder Tür, und ich hab alles vorgelesen. Sogar „Bitte beidseitig drucken“. Bereit! | Linden quarter! I've been to every door, and I read out everything. Even "Please print on both sides". Ready! | toni |
| `d3a-linden-kofler` | Frau Kofler, **Radio** | Lindenviertel: bereit. Und auf der Kreuzung steht der Toni und dirigiert, als wär's die Oper. Es funktioniert. | Linden quarter: ready. And Toni's at the crossing, conducting as if it were the opera. It works. | kofler |
| `d3a-strom-0` | Stromberger, **Radio** | Lindenviertel ... hält. Sonnwendviertel ... hält auch. So langsam war ich in meinem ganzen Leben noch nicht. | Linden quarter ... holding. Sonnwend quarter ... holding too. I've never been this slow in all my life. | all |
| `d3x-078` | *Text* | „Der Fisch leuchtet. Ich sag nichts mehr. Ich schau ihn nur an.“ | “The fish is lit up. I'm not saying another word. I'm just looking at it.” | all |

**If the lift sentence was left out:**

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-lift-2` | Herr Petek, **Radio** | Petek noch einmal. Derselbe Lift. Er hat so einladend geleuchtet. Dann hat das Licht einmal gezuckt. | Petek again. Same lift. It was lit up so invitingly. Then the lights flickered, just once. | no lift sentence |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-079` | *Button* | Über PMR an Jakob, für die Leitstelle: noch einmal der Lift im Sonnwendhof. | By PMR to Jakob, for dispatch: the Sonnwendhof lift again. | no lift sentence |
| `d3x-080` | *Text* | „Feuerwehr: Wir kennen den Weg.“ | “Fire brigade: we know the way.” | no lift sentence |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-081` | *Button* | In die Schulstraße | To Schulstraße | all |

#### Scene 2: Das graue Häuschen

**Place.** Schulstraße, near the corner of the Stollenweg, shortcut offered. Frau Kofler stands at the corner of the Zirbengasse and stays there. **Sees.** A small grey hut everybody has walked past a hundred times. Its door is open. Frau Stromberger sits on an upturned crate in front of a dial. Behind the windows people stand and look out.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-082` | *Text* | Im Umspannwerk steht jetzt ihr Kollege. | Her colleague is standing in at the substation now. | all |
| `d3a-strom-1` | Stromberger | Da gehst du jeden Tag vorbei, gell? Das ist ein Trafo. Da steckt die ganze Weststadt drin. | You walk past this every day, don't you? It's a transformer. The whole west side is in there. | all |
| `d3a-strom-2` | Stromberger | Und das ist mein Zeiger. Links ist wenig, rechts ist zu viel. Sagst du einer Straße „jetzt“, springt er. | And this is my needle. Left is a little, right is too much. When you tell a street "now", it jumps. | all |
| `d3a-strom-3` | Stromberger | Dann heißt es warten, bis er wieder ruhig steht. Den Strom schalte ich. Aber die Leute, die schaltest du. | Then you wait until it's still again. I switch the power. But you're the one who switches the people. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-183` | *Text* | Frau Kofler hält den Daumen hoch. Jetzt hat auch das letzte Haus Ja gesagt. | Frau Kofler gives a thumbs-up. Now the very last house has said yes. | poor |
| `d3x-083` | *Button* | Weststadt ist bereit. | West side is ready. | all |

A heavy clack inside the hut. A deep hum begins, so low that it is felt rather than heard.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-strom-on` | Stromberger | Weststadt ist am Netz. Nur die Lampen. Schau, da liegt er wie eine Katze. | The west side's on. Only the lamps. Look, lying there like a cat. | heat sentence sent |
| `d3a-heat` | Stromberger | Weststadt ist am Netz. Hoppla. Da laufen schon Boiler, die noch gar nicht dran sind. Wir warten. | The west side's on. Whoops. There are boilers running already that aren't due yet. We wait. | no heat sentence |

**If the lamp sentence was left out**, the windows of the Zirbengasse stay dark:

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-lamp-0` | Frau Kofler, **Radio** | Die Zirbengasse sagt, bei ihnen ist nichts angekommen. | Zirbengasse says nothing's arrived at their end. | no lamp sentence |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-084` | *Button* | Haben sie eine Lampe eingeschaltet? | Did they switch on a lamp? | no lamp sentence |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-lamp-1` | Frau Kofler, **Radio** | Lampe eingeschaltet hat auch keiner. ... Jetzt schon. Die haben längst Strom und sitzen bei der Kerze. | Nobody's switched on a lamp, either. ... Now they have. They've had power all along and were sitting by candlelight. | no lamp sentence |

#### Scene 3: Viermal jetzt (the new task)

**How it plays.** Three streets get their fridges back, then the first one its boilers (winter: heating). Four times the player taps a street and holds the key. The needle jumps to the right and sinks slowly, the hum gets rougher and calms down with it. When it is still, the next.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-085` | *Text* | Halt die Sprechtaste und sag: „Jetzt.“ Dann warte, bis der Zeiger ruhig steht. | Hold the talk key and say: “Now.” Then wait until the needle is still. | all |
| `d3x-086` | *Choice* | Schulstraße, Kühlschränke: jetzt. | Schulstraße, fridges: now. | all |
| `d3x-087` | *Choice* | Zirbengasse, Kühlschränke: jetzt. | Zirbengasse, fridges: now. | all |
| `d3x-088` | *Choice* | Stollenweg, Kühlschränke: jetzt. | Stollenweg, fridges: now. | all |
| `d3x-089` | *Choice* | Schulstraße, Heizungen: jetzt. | Schulstraße, heating: now. | winter |
| `d3x-090` | *Choice* | Schulstraße, Boiler: jetzt. | Schulstraße, boilers: now. | summer |
| `d3x-091` | *Text* | Zeiger: hoch | Needle: high | screen reader |
| `d3x-092` | *Text* | Zeiger: sinkt | Needle: sinking | screen reader |
| `d3x-093` | *Text* | Zeiger: ruhig | Needle: still | screen reader |

- Meanwhile people call and want to be next. The talk key is there the whole time. That is the temptation.
- „Jetzt“ too soon: the lamps go brown, one line. A second time too soon: the west goes dark for a moment and starts with its lamps again. Nobody loses.

Calls while the needle sinks, one per wait:

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-wait-0` | Nachbar, Schulstraße, **Radio** (voice `neighbour3`) | Schulstraße. Dürfen wir noch was? Meine Tiefkühltruhe schaut mich so traurig an. | Schulstraße. May we have a bit more? My freezer is giving me such a sad look. | all |
| `d3a-calm` | Stromberger | Hörst, wie er ruhiger wird? Reden können viele am Funk. Warten können die wenigsten. | Hear it settling down? Plenty of people can talk on the radio. Hardly anyone can wait. | all |
| `d3a-wait-1` | Frau Kofler, **Radio** | Zirbengasse. Hier sind alle brav. Fast alle. Herr Gruber, ich seh Sie. | Zirbengasse. Everybody's behaving here. Nearly everybody. Herr Gruber, I can see you. | all |

When the player is too quick:

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-fast-0` | Stromberger | Halt! Finger weg von der Taste! ... So. Er hat sich's noch einmal überlegt. | Stop! Hands off the key! ... There. It changed its mind. | too soon, once |
| `d3a-fast-1` | Stromberger | Weg ist er. Macht nichts. Einmal durchatmen, und dann von vorn, mit den Lampen. | It's gone. Never mind. Take a breath, and then from the top, starting with the lamps. | too soon, twice |

After the fourth time the needle stands. Doors open, people come out into the street although it is warm inside now.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-strom-4` | Stromberger | Da steht er. Und weißt, was du die meiste Zeit gemacht hast? Nichts. Genau richtig. | There it stands. And do you know what you did most of the time? Nothing. Exactly right. | all |

#### Scene 4: Eine Lampe

She is still smiling when a second radio crackles on her belt, her own company's. She listens. The hum in the hut changes; the lamps in the street turn a shade darker, all together.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-drop-0` | Stromberger | In den Bergen ist grad ein Kraftwerk ausgefallen. Der Strom reicht nicht mehr für alle. | A power plant up in the mountains has just failed. There isn't enough power for everybody any more. | all |
| `d3a-drop-1` | Stromberger | Entweder ich schalt die ganze Weststadt ab. Oder sie geht sofort herunter, auf eine Lampe pro Haus. Sonst reißt es das Spital mit. | Either I cut off the whole west side. Or it comes down right now, to one lamp per house. Otherwise it takes the hospital with it. | all |

**Does.** PMR reaches the few who have a set. The nodes of day two reach the houses. Pick the way; whoever takes PMR first is offered mesh at once. One press, no typing against time. Vera's map from yesterday opens in the corner, the houses light up as the text hops from one to the next.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-094` | *Choice* | Über Mesh, in jedes Haus | By mesh, to every house | all |
| `d3x-095` | *Choice* | Über PMR, an Frau Kofler | By PMR, to Frau Kofler | all |
| `d3x-096` | *Text* | Ein PMR-Gerät haben hier nur ein paar Leute. Bis die es weitersagen, ist es zu spät. Die Nodes erreichen fast jedes Haus sofort. | Only a few people here have a PMR radio. By the time they've passed it on, it's too late. The nodes reach almost every house at once. | PMR |
| `d3x-097` | *Text* | „Bitte sofort alles aus bis auf eine Lampe. Fürs Spital. Weitersagen!“ | “Please switch everything off at once, except one lamp. For the hospital. Pass it on!” | all |

**Sees.** The windows of the Schulstraße. One goes dark. Then one opposite. Then three at once. A moment ago everybody waited here for light; now they put it out themselves, house by house, until in each there is a single lamp. (Summer: the fan stops, the music, the fountain.) **Hears.** The hum, still rough.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-drop-2` | Frau Kofler, **Radio** | Die schalten ab! Freiwillig! Ein Haus nach dem anderen! Sogar der Herr Gruber! | They're switching off! Of their own accord! One house after another! Even Herr Gruber! | all |
| `d3a-drop-niko` | Niko, **Radio** | Da hinten sind noch ein paar Häuser voll hell, da schaut keiner aufs Kästchen! Ich lauf schon! Ich klopf! | There are still a few houses all lit up back there, nobody's looking at their box! I'm running! I'm knocking! | medium, poor |

The needle stands at the red mark and trembles. This is the waiting he has just learned, now in earnest. Two people call, one after the other, and want an answer. The talk key glows as always.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-drop-ask-0` | Nachbar, Schulstraße, **Radio** (voice `neighbour3`) | Schulstraße. Die Tiefkühltruhe hab ich auch abgesteckt. Darf ich sie wieder anstecken? | Schulstraße. I've unplugged the freezer as well. May I plug it back in? | all |
| `d3a-drop-ask-1` | Nachbar, Zirbengasse, **Radio** (voice `neighbour4`) | Zirbengasse. Eine Lampe haben wir. Dürften wir vielleicht eine zweite? | Zirbengasse. We've got one lamp on. Could we perhaps have a second? | all |
| `d3x-184` | *Text* | Kaum hören sie dich, gehen drei Lampen an. Der Zeiger springt. Also noch einmal warten. | The moment they hear you, three lamps come on. The needle jumps. So you wait once more. | pressed |

**The hand.** Whoever presses the key, during or after the calls, makes the needle jump into the red and has to wait a little longer (about four seconds; at most twice, after that the key only crackles). Whoever leaves it alone sees it sink. It succeeds in every case. The neighbour of the Zirbengasse stands at the corner with Frau Kofler, where the radio holds. **Remembered as `rescue`: waited / pressed**, nothing else.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-drop-3` | Stromberger | Noch nicht ... noch nicht ... Jetzt. Er geht zurück. Das Spital hat nicht einmal geflackert. | Not yet ... not yet ... Now. It's going back. The hospital didn't even flicker. | all |
| `d3a-drop-4` | Stromberger | Ich hab schon viele Straßen abgeschaltet. Dass sich eine selber abschaltet, weil wer höflich fragt, das seh ich heut zum ersten Mal. | I've switched off plenty of streets. One that switches itself off because somebody asks politely, that's a first for me. | all |
| `d3x-098` | *Text* | Eine Weile später läuft das Kraftwerk wieder. Die Fenster gehen an, eins nach dem anderen. Diesmal wartet jeder auf den Nachbarn. | A while later the plant is running again. The windows light up, one after the other. This time everybody waits for their neighbour. | all |

The clock moves on with „Eine Weile später“: winter to about 17:15, spring to 20:00, summer to about 20:30, autumn to 18:45, so that the evening follows without a jump.

It is always saved, in every game. What differs is how: with good nodes the map fills in one breath; otherwise it fills in jumps, from box to box, with gaps, and Niko's torch runs through the gaps. He calls from the corner before he runs in; from the far end of the Zirbengasse nobody at the hut would hear him.

#### Scene 5: Zahl ich

**Place.** On the way back, in front of the electrical shop. Frau Kofler stands beside a note on the door.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-shop-0` | Frau Kofler | Hier hat sich jemand Batterien genommen und einen Zettel dagelassen: „Zahl ich, wenn wieder Strom ist.“ Mit Telefonnummer. | Somebody helped himself to batteries here and left a note: "Will pay when the power's back." With a phone number. | all |
| `d3a-shop-1` | Frau Kofler | Der Strom ist da, das Telefon nicht. Und wer kommt gerade gelaufen, mit der Geldbörse in der Hand? | The power's back, the phone isn't. And guess who's just come running, wallet in hand? | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-099` | *Choice* | Verhaften Sie ihn jetzt? | Are you going to arrest him now? | all |
| `d3x-100` | *Choice* | Zahlt er mit Karte? | Is he paying by card? | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-shop-2` | Frau Kofler | Bar. Mit Trinkgeld. Zwanzig Jahre bin ich bei der Polizei, dafür hab ich kein Formular. | Cash. With a tip. Twenty years I've been with the police, and I haven't got a form for that. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-101` | *Button* | Zurück zum Leuchtturm | Back to the Leuchtturm | all |

#### Scene 6: Ein Kollege

**Place.** Hall. Vera's second map hangs on the wall, the little houses in the west coloured in one by one.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-jakob-0` | Jakob | Schau, Veras Karte. Gestern haben wir gezählt, wer uns hört. Heut zählen wir, wer Licht hat. | Look, Vera's map. Yesterday we counted who can hear us. Today we're counting who has light. | all |

Brandstätter comes in with his helmet in both hands, as if there were soup in it.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-boss-0` | Brandstätter | Die Fachleute haben Ja gesagt, wir waren oben. Alle vier Häuser stehen. Der Zaun von Nummer neun nicht. | The experts said yes, we went up. All four houses are standing. The fence of number nine isn't. | all |
| `d3a-boss-1` | Brandstätter | Und Pauls Kasten ist vom Fensterbrett gefallen. Antenne locker, Akku leer. Sonst fehlt ihm nichts. | And Paul's box fell off the window sill. Antenna loose, battery flat. Otherwise there's nothing wrong with it. | all |
| `d3a-boss-2` | Brandstätter | Heim könnt ihr heut trotzdem noch nicht. Zuerst muss der Weg frei sein und der Mast wieder stehen. | You still can't go home today, though. The road has to be cleared first, and the pole put back up. | all |

It gets quiet at the table of the fourteen. Then the PMR:

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-petek-beds` | Herr Petek, **Radio** | Petek noch einmal. Ich hab im Haus gefragt. Wir haben elf Betten, zwei Sofas und eine Badewanne. Schickt sie herüber, die vom Stollenweg. | Petek again. I've asked around the building. We've got eleven beds, two sofas and a bathtub. Send them over, the Stollenweg people. | all |
| `d3x-102` | *Text* | „Und für Funkbrücke 7 steht ein Glas da.“ | “And there's a glass waiting for Radio Bridge 7.” | `first` water |
| `d3x-103` | *Text* | „Tragen tu ich heut aber nichts.“ | “But I'm not carrying anything today.” | `first` node |
| `d3x-104` | *Text* | Frau Resch, 81, zieht schon den Mantel an und räumt ihre Sachen vom Tisch in die Taschen. „Die Badewanne nehm ich nicht“, sagt sie. | Frau Resch, 81, is already putting on her coat and clearing her things from the table into the pockets. “I'm not having the bathtub,” she says. | all |

Paul has taken the box out of the helmet and holds the antenna in place with two fingers.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-105` | *Text* | Paul schreibt: „Antenne fest. Akku voll. Dann erst einschalten.“ Und darunter: „Aber nicht hier. Er braucht einen besseren Platz.“ | Paul writes: “Antenna tight. Battery full. Only then switch on.” And below that: “But not here. It needs a better place.” | all |

#### Scene 7: Ein Strich (closing beat)

**Hears.** One small „ping“. Everybody looks up. A second one. Then forty.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-end-0` | Jakob | Ein Strich! Ich hab einen Strich! ... Jetzt ist er wieder weg. ... Da ist er! | One bar! I've got one bar! ... Now it's gone again. ... There it is! | all |
| `d3x-106` | *Text* | Vierzig Leute, vierzig Handys. Alle schauen hinunter. Niemand redet. | Forty people, forty phones. Everybody is looking down. Nobody is talking. | all |
| `d3x-107` | *Text* | Toni hat zweihundert Nachrichten. Anrufen geht nicht: „Bitte versuchen Sie es später.“ | Toni has two hundred messages. Calling doesn't work: “Please try again later.” | all |

The PMR on the desk crackles. Nobody turns round.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3a-end-1` | Stromberger, **Radio** | Funkbrücke 7? ... Die Mitte wär jetzt dran. ... Ist da noch wer? | Radio Bridge 7? ... The centre's next now. ... Is anybody still there? | all |

The player's hand with the radio comes up. The talk key glows. Black before he can press it.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-108` | *Text* | Tag 3, Abend | Day 3, evening | all |

---

### Section 4, evening: „Null“

**The one new task:** *Umschalten.* From generator over zero to the grid, in the right order, with the courage to stand in the dark for a moment.

**Time.** Winter about 17:45, night. Summer about 21:15, dusk, night on the hill.

#### Scene 1: Die Letzten

The section begins with the pressed key. Heads turn round.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-109` | *Button* | Funkbrücke 7 hört. | Radio Bridge 7, listening. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3e-strom-0` | Stromberger, **Radio** | Na Gott sei Dank. Ich hab schon geglaubt, ihr habt alle wieder ein Telefon. Ist die Mitte bereit? | Thank goodness. I was starting to think you'd all got your phones back. Is the centre ready? | all |
| `d3e-jakob-0` | Jakob | Herd aus, Boiler aus, Lampen an. Und das Waffeleisen hab ich eingesperrt. | Cooker off, boiler off, lamps on. And I've locked up the waffle iron. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-110` | *Choice* | Passt schon. | Should be fine. | all |
| `d3x-111` | *Choice* | Mitte ist bereit. | Centre is ready. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-112` | *Text* | Dreißig Leute rufen gleichzeitig: „BEREIT!“ | Thirty people shout at once: “READY!” | after „Passt schon“ |
| `d3e-strom-1` | Stromberger, **Radio** | Die Häuser rundherum haben gleich Licht. Aber ihr hängt noch am Generator. Erst weg von ihm, dann her zu mir. Nie beides zugleich. | The houses around you will have light in a moment. But you're still on the generator. First off that, then over to me. Never both at once. | all |

Outside, all at once, the whole square. The Leuchtturm was the one bright house for three nights; now it is one of many.

#### Scene 2: Über null (the new task)

**Place.** The switch cabinet beside the generator, in the yard. A big rotary switch and a small green lamp. A note by Jakob hangs there.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-113` | *Text* | GENERATOR – 0 – NETZ | GENERATOR – 0 – GRID | all |
| `d3x-114` | *Text* | Diesel, Rest für heute: reicht. | Diesel, left for today: enough. | `light` horn |
| `d3x-115` | *Text* | Diesel, Rest für heute: reicht gerade. | Diesel, left for today: just enough. | `light` fish, lost |
| `d3e-jakob-1` | Jakob | Das grüne Lamperl da heißt Netzspannungswiederkehranzeige. Ich hab's dreimal lesen müssen. Aber es leuchtet! | That little green light is called a mains voltage return indicator. I had to read it three times. But it's on! | all |
| `d3e-jakob-2` | Jakob | Und da ist der Schalter. Links der Generator, rechts das Netz. Und dazwischen ist null. Da müssen wir durch. | And here's the switch. Generator on the left, grid on the right. And in between is zero. We have to go through that. | all |

**Does.** Three grips, each by holding the action key.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-116` | *Button* | Auf null schalten | Switch to zero | all |
| `d3x-117` | *Button* | Generator abstellen | Stop the generator | all |
| `d3x-118` | *Button* | Auf Netz schalten | Switch to grid | all |

1. **Switch to 0.** The lamps of the Leuchtturm go out, the tent, the windows, the fairy lights. The square around is bright, the house is dark. Everybody in it has been through this once today.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-119` | *Text* | Jemand sagt leise: „Nicht schon wieder.“ | Somebody says quietly: “Not again.” | all |

2. **Stop the generator.** It has hummed through the whole game. It runs down, coughs once, and is still. Real silence: snow or crickets, a dog, breathing.
3. **Switch to NETZ.** Before that, the door:

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d2m-dark-1` (**recording of day two**) | Gerti | Was ist los? Es ist auf einmal so still! Und wieso hat mich keiner geweckt? | as recorded | all |

She stands in the doorway with the blanket round her, exactly as yesterday. The noise never woke her, the silence does. Then the player turns the switch.

**Light.** Not a flicker. Every lamp in the house, and among them, for the first time, the big ceiling lights nobody has ever seen lit. Everybody stands there blinking and looks older and more tired than in the lantern light, and very cheerful. Two seconds nobody trusts it. Then the clapping starts, in the canteen, and goes through the house.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3e-gerti-0` | Gerti | Weck mich, wenn das Licht da ist, hab ich gesagt. So viel hätt's nicht sein müssen. | Wake me when the lights are on, I said. It didn't have to be this bright. | all |

The switch cannot be done wrong: from GENERATOR it always stops at 0. If the player stops the generator first, it is simply dark one grip earlier.

#### Scene 3: Sieben

**Place.** Hall. **Sees.** Coats, bags, goodbyes. The small radios come back and stand in a row on the desk.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3e-water` | Mitzi | Der Kaffee ist heut besonders kräftig, gell? ... Moment. Das ist kein Kaffee. Das ist das Wasser. | The coffee's extra strong today, isn't it? ... Hang on. That's not coffee. That's the water. | no water sentence |
| `d3e-strom-2` | Stromberger | Da, euer Funkgerät. Den ganzen Tag hat mir wer „bereit“ gesagt, und es hat gestimmt. Das kommt nicht oft vor. | Here's your radio. All day long somebody told me "ready", and it was true. That doesn't happen often. | honest |
| `d3e-strom-2b` | Stromberger | Da, euer Funkgerät. Fast den ganzen Tag hat mir wer „bereit“ gesagt, und es hat gestimmt. Das kommt nicht oft vor. | Here's your radio. Nearly all day long somebody told me "ready", and it was true. That doesn't happen often. | guess |
| `d3e-kofler-0` | Frau Kofler | Mein eigenes geht wieder. Ich brauch das Kleine nicht mehr. ... Haben Sie noch welche? So, für daheim? | Mine's working again. I don't need the little one any more. ... Have you got any more? Just, you know, for home? | all |
| `d3e-jakob-3` | Jakob | Fünf, sechs, und eins nimmt die Frau Kofler gleich wieder mit: sieben. Acht hab ich hergegeben. Wer seines verloren hat, wäscht ab! | Five, six, and Frau Kofler's taking one straight home again: seven. I lent out eight. Whoever lost theirs does the washing-up! | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-120` | *Choice* | Ich wasch ab. | I'll do the washing-up. | all |
| `d3x-121` | *Choice* | Das taucht schon wieder auf. | It'll turn up again. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-122` | *Text* | Toni wäscht ab. Mit dem Schöpflöffel. | Toni does the washing-up. With the ladle. | after the second |

#### Scene 4: Ein besserer Platz

Paul stands at the door in his jacket, the box under his arm. It has a sticker now: a fox. He has to go to bed.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-123` | *Text* | Paul schreibt: „Ganz oben. Da sieht er unser Haus.“ | Paul writes: “Right at the top. It can see our house from there.” | all |
| `d3e-niko-3` | Niko | Den tragen wir hinauf! Ich nehm die Taschenlampe von der Mama. Und mein Handy steck ich nirgends an, versprochen! | We'll carry it up! I'll take my mum's torch. And I won't plug my phone in anywhere, promise! | all |
| `d3e-jakob-4` | Jakob | Ich geh mit. Ein Funkgerät fehlt noch immer. Vielleicht liegt es am Weg. | I'm coming too. One radio's still missing. Maybe it's lying by the path. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-124` | *Button* | Auf den Föhrenkogel | Up the Föhrenkogel | all |

**Way up**, shortcut offered. The street has lamps. It is the street of day one, and it takes a moment to recognise it. Jakob looks behind every bin.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-125` | *Text* | Im kleinen Laden brennt Licht. An der Tür ein Zettel: „Morgen ab acht. Nur bar.“ | There's light in the little shop. A note on the door: “Tomorrow from eight. Cash only.” | `kofler` trusts |
| `d3x-126` | *Text* | Statt der Auslage hat der kleine Laden ein Brett. Jemand hat draufgeschrieben: „Trotzdem offen.“ | The little shop has a board instead of a window. Somebody has written on it: “Open anyway.” | `kofler` honest, evasive |
| `d3x-127` | *Text* | „Du hast mir gleich vertraut“, sagt Niko. „Das hab ich mir gemerkt.“ | “You trusted me right away,” says Niko. “I haven't forgotten that.” | `niko` kind, played |
| `d3x-128` | *Text* | „Du hast mich zurückgeholt“, sagt Niko. „Das hab ich mir gemerkt.“ | “You brought me back,” says Niko. “I haven't forgotten that.” | `niko` stern, played |

**On top.** (Frau Resch calls from the window of her room at Herr Petek's, Frau Kofler from hers in the Schulstraße, Toni from the yard, Gerti from the desk: all four hold up here.) The old node, green. The player sets the fox beside it.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-129` | *Button* | Pauls Kasten aufstellen | Set up Paul's box | all |

Yellow. Green. No beep, no message yet. Then they turn round. **The view of the whole game, for the first time with light:** Auenbruck from edge to edge, windows, streets, the blue dot of the fish. In the west one dark strip under the slope.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3e-niko-1` | Niko | Schön. ... Aber die Sterne sind weg. | Beautiful. ... But the stars are gone. | clear sky |
| `d3e-niko-2` | Niko | Vorgestern hab ich gedacht, so viele kann's gar nicht geben. | The day before yesterday I thought there can't possibly be that many. | clear sky |
| `d3e-niko-1b` | Niko | Schön. ... Vorgestern war da unten alles schwarz. | Beautiful. ... The day before yesterday it was all black down there. | clouds or fog |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-132` | *Text* | „Ich geh voraus“, sagt Niko. „Die Mama hat gekocht. Mit Strom!“ | “I'll go ahead,” says Niko. “My mum's cooked. With electricity!” | all |

His torch goes down the path. Jakob has sat down on the rock beside the player, a yellow spot in the dark. He says nothing.

#### Scene 5: Ist da wer? (the end)

The mesh device in the pocket beeps once. The line that ended yesterday's evening, the other way round:

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-134` | *Text* | „Fuchs, Föhrenkogel: gerade gehört“ | “Fox, Föhrenkogel: just heard” | all |

Five seconds of nothing. The town hums very softly. Then the PMR, a voice nobody has heard on the radio before, much too close to the microphone. On the screen it is called „Unbekannte Stimme, über Funk“ / “Unknown voice, on the radio”:

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3e-resch-0` | Frau Resch, **Radio** | Hallo? Hört mich jemand? Da ist so ein Kasterl in meiner Manteltasche. | Hello? Can anybody hear me? There's this little box in my coat pocket. | all |

The eighth radio. **The talk key glows, as at the very beginning of day one.** No text tells the player what to do. Jakob does not reach for his own set; he looks at the player. The player holds the key.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-133` | *Button* | Hier Funkbrücke 7. Ich hör Sie gut! | This is Radio Bridge 7. I can hear you well! | all |

And then, one after the other, nobody over the other, as they learned it:

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3e-net-petek` | Herr Petek, **Radio** | Petek. Ich bin auch noch da. | Petek. I'm still here too. | all |
| `d3e-net-kofler` | Frau Kofler, **Radio** | Kofler. Nicht im Dienst. | Kofler. Off duty. | all |
| `d3e-net-toni` | Toni, **Radio** | Toni! Ich hab zwar nichts zu sagen, aber ich hör zu. | Toni! I've got nothing to say, but I'm listening. | all |

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `hail-again` (**recording of day one**) | Gerti, **Radio** | Ich bin schon noch da. Das ist das Schöne am Funk, gell? | I'm still here. That's the nice thing about radio, isn't it? | all |

Only now the voice gets its name on the screen:

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3e-resch-1` | Frau Resch, **Radio** | Jessas, da seid ja ihr alle! ... Nein, nein, passiert ist nichts. Ich wollt nur schauen, ob wer da ist. | Goodness, you're all there! ... No, no, nothing's happened. I just wanted to see if anyone's there. | all |

**Five quiet seconds.** They belong to Frau Resch; no music, nobody moves. The town, the two green lamps, the dark strip. Then Jakob, beside the player, not through the radio. He looks down at himself, and finds the zip. **The last spoken words of the game, in Michael's wording:**

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3e-vest-end` | Jakob | Gut, jetzt kann ich die Zitronenfarbene wieder ausziehen. | Right, now I can take the lemon-yellow one off again. | all |

The sound of a zip. The yellow spot goes out. Black.

---

## 5. The end of the whole game

### Why it ends like this

- The game begins with Gerti calling into the dark, and the player answers. It ends with somebody calling into the light, and the player answers. Nobody says so.
- „Passiert ist nichts“, says Frau Resch. In the morning Jakob would only take the vest off when nothing happens any more. So his joke is also the all-clear, and the player may find that out for himself.
- The day has light three times: as a gift that breaks, as something kept by a whole street together, and at zero, when the player turns the switch himself. Only the third is applauded in the house.
- With light and phones the radio is not needed any more, and the game shows that honestly: forty people look at their phones and do not hear it. Nobody scolds them.
- Something is lost as well, the stars, and something is not good yet, the dark strip.

### The page

After the black, silent, no speech any more. Three columns on a wide screen, three blocks on a phone. Each line only if its day was played on this device.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-135` | *Text* | Der Strom ist da. | The power is back. | all |
| `d3x-136` | *Text* | Drei Tage Auenbruck. Und du warst am Funk. | Three days in Auenbruck. And you were on the radio. | all |
| `d3x-137` | *Text* | Das haben andere gemacht. Du kannst es nachholen. | Others did this. You can still catch up on it. | day not played |

**Day one**, with the known result lines of its cases, for example „Karl Moser hat sein Insulin.“ (exists in both languages)

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-138` | *Text* | Tag 1: Verbindung gebaut | Day 1: connection built | all |
| `d3x-139` | *Text* | Am Föhrenkogel steht ein Node. Seit heute hat er einen Fuchs neben sich. | There's a node on the Föhrenkogel. Since today it has had a fox beside it. | all |

**Day two**

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-140` | *Text* | Tag 2: Verbindung gehalten | Day 2: connection kept | all |
| `d3x-141` | *Text* | Zuerst das Wasser: Kein Kübel musste getragen werden. | Water first: not a single bucket had to be carried. | `first` water |
| `d3x-142` | *Text* | Zuerst der Node: Herr Petek hat sechs Kübel getragen. Er erwähnt es noch heute gern. | The node first: Herr Petek carried six buckets. He still likes to mention it. | `first` node |
| `d3x-143` | *Text* | Der kleine Laden ist heil geblieben. | The little shop stayed in one piece. | `kofler` trusts |
| `d3x-144` | *Text* | Der kleine Laden hat ein Brett statt der Auslage. Offen hat er trotzdem. | The little shop has a board instead of a window. It's open anyway. | `kofler` honest, evasive |
| `d3x-145` | *Text* | Deine Nodes haben fast jedes Haus im Westen erreicht. Darum hat heute der ganze Westen rechtzeitig abgeschaltet. | Your nodes reached almost every house in the west. That's why the whole west side switched off in time today. | `nodes` good |
| `d3x-146` | *Text* | Ein paar Häuser im Westen waren schwer zu erreichen. Darum ist Niko heute gelaufen. | A few houses in the west were hard to reach. That's why Niko ran today. | `nodes` medium, poor |
| `d3x-147` | *Text* | Vierzehn von vierzehn. | Fourteen out of fourteen. | all |

**Day three**

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-148` | *Text* | Tag 3: Verbindung benutzt | Day 3: connection used | all |
| `d3x-149` | *Text* | Du hast gesagt, dass du es nicht weißt. Das hat gestimmt. | You said you didn't know. That was true. | all |
| `d3x-179` | *Text* | Als das Licht kam, hast du Stecker gezogen. Sonst keiner. | When the light came, you pulled plugs. Nobody else did. | pulled at least one |
| `d3x-152` | *Text* | Vom Lift hast du nichts gesagt. Herr Petek war zweimal drin. | You didn't mention the lift. Herr Petek got stuck in it twice. | no lift sentence |
| `d3x-153` | *Text* | Von der Lampe hast du nichts gesagt. Die Zirbengasse saß mit Strom bei der Kerze. | You didn't mention the lamp. Zirbengasse had power and sat by candlelight. | no lamp sentence |
| `d3x-154` | *Text* | Von den Boilern hast du nichts gesagt. Der Zeiger hat es gemerkt. | You didn't mention the boilers. The needle noticed. | no heat sentence |
| `d3x-155` | *Text* | Vom Wasser hast du nichts gesagt. Der Kaffee war sehr braun. | You didn't mention the water. The coffee was very brown. | no water sentence |
| `d3x-156` | *Text* | Vom Lindenviertel kam keine Antwort, und genau das hast du gemeldet. | There was no answer from the Linden quarter, and that's exactly what you reported. | honest |
| `d3x-157` | *Text* | Beim Lindenviertel hast du geraten. Der Fisch ist zweimal finster geworden. | You guessed about the Linden quarter. The fish went dark twice. | guess |
| `d3x-158` | *Text* | Toni hat einen ganzen Zettel vorgelesen. | Toni read out an entire notice. | toni |
| `d3x-159` | *Text* | Toni hat eine Kreuzung geregelt. Mit einem Schöpflöffel. | Toni directed the traffic at a crossing. With a ladle. | kofler |
| `d3x-160` | *Text* | Viermal gewartet, kein einziges Flackern. | Waited four times, not a single flicker. | never too soon |
| `d3x-161` | *Text* | Zuerst warst du zu schnell. Dann hast du gewartet. | At first you were too quick. Then you waited. | too soon |
| `d3x-162` | *Text* | Ein ganzes Viertel hat das Licht abgedreht, weil du gefragt hast. | A whole quarter turned off its lights because you asked. | all |
| `d3x-185` | *Text* | Der Zeiger hat gezittert, und du hast nichts gesagt. | The needle trembled, and you said nothing. | `rescue` waited |
| `d3x-186` | *Text* | Zwei haben gefragt, und du hast geantwortet. Der Zeiger auch. | Two people asked, and you answered. So did the needle. | `rescue` pressed |
| `d3x-163` | *Text* | Abgewaschen hast du. | You did the washing-up. | washed |
| `d3x-164` | *Text* | Abgewaschen hat Toni. | Toni did the washing-up. | not washed |
| `d3x-165` | *Text* | Vierzehn Leute schlafen im Sonnwendhof. Einer davon in der Badewanne. | Fourteen people are sleeping at the Sonnwendhof. One of them in the bathtub. | all |

**One last small question**, no right answer; the page keeps the answer as its last line.

| ID | Speaker | Deutsch | English | When |
|---|---|---|---|---|
| `d3x-166` | *Text* | Wohin mit dem Funkgerät? | Where does the radio go? | all |
| `d3x-167` | *Choice* | Ins Ladegerät | In the charger | all |
| `d3x-168` | *Choice* | In die Jackentasche | In the jacket pocket | all |
| `d3x-169` | *Choice* | Aufs Nachtkastl | On the bedside table | all |
| `d3x-170` | *Text* | Dein Funkgerät steht im Ladegerät. Es ist eingeschaltet. | Your radio is in the charger. It's switched on. | charger |
| `d3x-171` | *Text* | Dein Funkgerät steckt in der Jackentasche. Es ist eingeschaltet. | Your radio is in your jacket pocket. It's switched on. | pocket |
| `d3x-172` | *Text* | Dein Funkgerät liegt auf dem Nachtkastl. Es ist eingeschaltet. | Your radio is on the bedside table. It's switched on. | bedside |

Below, as on day one and with its existing texts: play again with other choices, other season, with or without exam; the known neutral box about doing radio oneself. No club, no shop. Then the credits.

---

## 6. What has to be built

### New

| Part | What | Reuse |
|---|---|---|
| Quarters with light | `setPower` in `city.ts` knows one circle that is dark. Five areas are needed, each on or off, with a short brown-out. **Needed at the very start of the day**, for the whole town at once | windows with lamps on and street lamps exist (seen in the opening) |
| Single windows going out (section 3) | house by house in one street, down to one lamp each | the lit squares of `day2-cover.ts` give the order |
| Glow behind the ridge | a pale edge in the night sky | sky exists |
| Sorting reports (section 1) | three fields, three cards | list logic `day2-list.ts` |
| Announcement (section 2) | pick two of four | choices, talk key, speaking yourself |
| White cloths in windows | one flat piece per window, by quarter | like the candles (`setCandles`) |
| Cooker | one plate, knob, bowl | canteen exists |
| Needle (section 3) | dial, hum, four steps, two mistakes, one emergency with two calls that tempt the hand | receiver sound for the hum |
| Transformer hut | one small grey building with an open door in the Schulstraße, crate | street exists |
| Lindenviertel | one door with a person | street and knocking from day one |
| Cable reel at the gate (section 1) | three plugs, lamp above | unplugging in the tent, day two |
| Changeover switch (section 4) | cabinet, rotary switch, green lamp | generator, `outage.ts` |
| Ceiling lights in the Leuchtturm | a second, brighter state of the rooms; the light is baked, so try this early | the lamps are there |
| View from the hill at night, all lit | camera and place exist | the opening's flight |
| Jakob on the hill, taking the vest off | sitting pose, one movement down to the zip; the vest itself comes off in the black, only heard | Jakob's model already wears a lemon-yellow vest with „HELFER“ (`build-models.ts`); sitting pose exists for the hall |
| Page about three days, `Day3Memory` | new | day page of day two, `day2-whole.ts` |

### People

Frau Stromberger is new: about 50, work clothes, helmet under the arm. Toni is seen from close for the first time (apron, ladle). All others come from day two, as far as they are built there.

### Sounds

A whole town cheering, near and far, **and breaking off at once**: the most important sound of the day and worth the most time. One dull bang far away; a vacuum cleaner starting and running down; washing machine, music from windows; transformer clack and hum (calm, rough, dangerous); switches clicking off along a street; fridge, fan, fountain; one phone ping, then forty; rotary switch; the generator running down for good; clapping indoors; the quiet of a lit town; **one zip**, the last sound of the game.

*For the voices:* give `Netzspannungswiederkehranzeige` to the voice as „Netzspannungs-Wiederkehr-Anzeige“; listen again to „Jessas“, „Kasterl“ and „Lamperl“.

### Lines to record

125 lines in German, the same number in English; besides them 173 texts and labels that are only read.

| Speaker | Lines |
|---|---|
| Stromberger | 31 |
| Jakob | 16 |
| Frau Kofler | 16 |
| Toni | 11 |
| Gerti | 10 |
| Herr Petek | 9 |
| Niko | 7 |
| Brandstätter | 6 |
| Rudi | 5 |
| Nachbar | 5 |
| Nachbarin | 3 |
| Mitzi | 3 |
| Frau Resch | 2 |
| Seewalden | 1 |

Used again without recording: `d2m-dark-1`, `hail-again`, `d2-learn-0` to `-4`.

### What to drop first, if it gets too big

1. The electrical shop (35 s, 3 lines).
2. `d3-say-four`, the cooker as handwork.
3. Who walks to the Lindenviertel: only Toni (4 lines).
4. The coffee (1 line).
5. The way up in the evening becomes a cut to the hill (up to 1 min).

Not to be cut: the light that breaks, the windows going out one by one, zero, the eighth radio, the vest (both lines or none).

---

## 7. Roast

**1. The best moment cannot be won.** Light, cheering, bang: the player now has plugs in his hands, but it goes dark whatever he does.
*Built in:* pulling plugs helps the one lamp above him, so he sees that he is right and that he is alone. Frau Stromberger picks it up („nur hunderttausendmal“), the street in section 3 does it together, the last page remembers it. *What remains:* somebody who does not find the reel only watches; that is allowed, and nothing blames him.

**2. The rescue cannot fail.** A player who notices this feels the string.
*Built in:* after the message he has something to do with his hand, or rather not to do: two people ask, the key glows, and pressing it makes the needle jump. The last page remembers whether he waited. *What remains:* it always holds. Build it first as a rough test with a grey street.

**3. Section 2 is the longest and mostly talk.** It is shorter by three quarters of a minute, two of three doors are gone.
*Remedy, if it still drags:* the next cuts are the cooker as handwork and the fourth sentence. Frau Stromberger's explanation must not grow by a single line. Play it with somebody who does not know the story and ask afterwards only: what should the people do, and why?

Smaller doubts: there are still several endings in a row in section 4, two fewer than before. In summer the light at half past four in the morning is weaker than in winter and must carry on the cheering. White cloths in windows can remind people of surrender; a chequered tea towel would be friendlier. „Die Zitronenfarbene“ without „Weste“ is only clear while one sees the vest: Jakob must be in the picture both times, and in the English „the lemon-yellow one“ even more so.

### What I could not verify

The full list with sources stands in [facts.md](facts.md). In short:

- **Unannounced switching on: supported.** A Swiss operator's concept says that customers get power at once when their substation is energised. No source found says whether the public is told beforehand. For an Austrian operator: not verified.
- **Lost again: supported** for whole regions (Puerto Rico 2025, Cuba) and as a warning in the Upper Austrian fire service guide. For a single town because of its own load: technically sound, no documented case found.
- **What a grid engineer might object to:** a careful operator takes a town in small blocks from the start. That is why Frau Stromberger admits „die ganze Stadt, in einem Zug“: it is told as a mistake, not as the plan.
- The dull bang: a breaker is loud on the spot; whether the town would hear it is doubtful.
- Reducing load by asking people through volunteers: invented.
- Radio ranges are calculated (part 2). Outside the calculation: Rudi beyond the edge of the map, and Seewalden on 2 m over the relay, which is taken over from day two.

### Where the script differs from what was fixed

1. „Step by step“ is kept, after one failed attempt; the upper Stollenweg gets no light on this day.
2. „No second disaster of the same size“: the bang is a blow to hope, nobody is in danger; the emergency of section 3 is always averted.
3. The dispatch centre decides about vehicles and help; about power the grid operator and the crisis team do.
