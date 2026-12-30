# Day two, midday: script

In the game since 0.6.0, see "Midday: what is built" in [technical-plan.md](technical-plan.md). Notes are English, everything the player reads or hears is German. Continues [morning-script.md](morning-script.md). Brought in line with [facts.md](facts.md) on 28 December 2026.

**In short.** The generator coughs because everybody has plugged something in, and half the yard runs to the supermarket. The player decides what comes first, asks the dispatch centre what is true, and tells the neighbourhood. Niko reports what he sees there. Then the diesel comes, but the driver is a stranger in town: over CB the player leads him in by what he sees, past a fish, a low underpass and one church tower too many. The generator falls silent, a horn sounds in the radio and outside the window at the same time, and the light comes back. At the end the policewoman says that she cannot reach the dispatch centre from the west of the town any more.

**The one new task:** *Lotsen über CB*, guiding a driver by what he sees, with a drawn map and the strength of his signal. Asking the dispatch centre, calling on PMR and holding a key for work are known.

## How to read the tables

As in the morning script. `ID` is one recording, in German and in English. *Text only* is read, never spoken. **Radio** = through the radio filter. All new IDs begin with `d2m-`.

When, in addition to the morning: `W` / `N` = water or node first (from the morning); `kind` / `stern` = how Niko was treated; `G` = generator first, `R` = rumour first; `quick` / `slow` = how fast the rumour was put right; `leak` = the unguarded shop was named on open radio; `asked` = only if the player picks this answer.

## Scenes and time

Estimates: about 5 seconds for a spoken line, with the shortcut down the hill. Nothing has been played.

| # | Scene | Place | Time |
|---|---|---|---|
| 1 | Der Husten | hill, then yard | 1:00 |
| 2 | Was stimmt? | radio desk | 1:00 |
| 3 | Augen vor Ort | radio desk | 0:45 |
| 4 | Der Milchmann (CB) | radio desk | 3:00 |
| 5 | Die Milch | yard | 0:55 |
| 6 | Haben Sie noch welche? (closing beat) | yard | 0:25 |
| | **Whole section** | | **about 7:05** |

`G` adds about 15 seconds (unplugging). Every joke answer in scene 4 adds 5 to 8 seconds; somebody who tries all of them needs about 7:50. Who walks down the hill needs one to one and a half minutes more.

## Scene 1: Der Husten

**Place.** Hill, then yard. The window of the morning comes again: „Weg abkürzen“ / „Den ganzen Weg gehen“.

**Sees.** The light of the last morning picture. People leave the yard with bags, one pushes a wheelbarrow. In winter a child pulls an empty sledge. Jakob kneels at the generator with a cable in each hand. The lamp in the tent flickers.

**Hears.** The generator stumbles and catches itself. Many steps, voices, a wheel that squeaks.

*Text only*, in the yard, optional:

- Mann mit Schubkarre: „Alles gratis, hab ich gehört! Für *alles* brauch ich die große.“
- Frau aus der Siedlung: „Ich geh nur schauen. Das sagen grad alle.“
- Helfer beim Tee: „Ich bleib da. Wer soll denn sonst den Eistee trinken?“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-gen-0` | Jakob | Da bist du! Drei Wasserkocher, vierzehn Handys und ein Waffeleisen. Da tät ich auch husten. | all |
| `d2m-gen-1` | Jakob | Wenn wir abstecken, was geht, kommen wir länger aus. Zu zweit sind wir gleich fertig. | all |
| `d2m-gen-2` | Jakob | Und draußen rennen alle zum Supermarkt. Das mit dem Gratis glaub ich erst, wenn's die Leitstelle sagt. | all |
| `d2m-gen-3` | Jakob | Zuerst der Generator oder zuerst das Gerücht? Beides brennt. Also, brennen tut noch nichts. | all |

**Choice G: „Zuerst abstecken. Sonst sitzen alle im Finstern.“**

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-gen-save` | Jakob | Gut. Du nimmst die Wasserkocher. Das Waffeleisen nehm ich, da trau ich keinem. | G |

**Does.** Hold the action key at three plugs in the tent. The engine runs calmer with each one. While this goes on, more people walk past.

**Choice R: „Zuerst das Gerücht. Sonst rennt die halbe Stadt los.“**

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-gen-ask` | Jakob | Gut. Dann steck ich allein ab. Und fang beim Waffeleisen an, das tut am meisten weh. | R |

### What the choice costs

| | Generator first (G) | Rumour first (R) |
|---|---|---|
| Light | lasts longer | goes out earlier |
| Supermarket | more people, three broken windows (`slow`) | forty people, one broken window (`quick`) |

### When the generator stops

It stops in every game, only the moment differs. One point for `N` (first round of tankers; the crisis staff plans the rounds, the dispatch centre only passes it on), one for `G`.

| Points | Moment |
|---|---|
| 0 (W and R) | right after the fish (4a). Nearly all of scene 4 plays by lantern light |
| 1 | in the middle of scene 4, when the driver is lost |
| 2 (N and G) | at the very moment the truck sounds its horn |

The radios run on batteries, as on day one. The lines for this moment stand in scene 4.

## Scene 2: Was stimmt?

**Place.** Radio desk. **Does.** One press on the mesh device sends the question; that works since the node is back.

*Text only*, sent: „Leuchtturm Mitte: Am Funk heißt es, beim Supermarkt ist alles gratis. Stimmt das?“

With the exam the player may also ask on 2 m from the yard:

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-ask-ham` | Leitstelle, **Radio** | Das schicken wir Ihnen schriftlich. Hier hören zu viele mit. | exam, asked on 2 m |

*Text only*, dispatch centre over mesh, the same for everybody:

> „Nicht alles. Was ohne Kühlung schlecht wird, verteilt der Supermarkt ab 10 Uhr vor der Tür. Ein Sackerl pro Haushalt. Hinein darf niemand. Der kleine Laden in der Lindenstraße bleibt zu, dort ist niemand.“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-say-0` | Jakob | Schau an. Ein bissl was ist also dran, und der Rest ist dazugedichtet. | all |
| `d2m-say-1` | Jakob | Sag's ihnen am PMR. Kurz, damit man's weitersagen kann. Und denk dran, da hört jeder mit. | all |

**Choice: what the player says on PMR.** This is the real decision of the section. The second answer is meant well.

- **a** „Ab zehn gibt es vor dem Supermarkt ein Sackerl pro Haushalt. Hinein darf keiner, und früher kommen muss auch keiner.“
- **b** „Ab zehn gibt es vor dem Supermarkt ein Sackerl pro Haushalt. In die Lindenstraße braucht ihr nicht gehen, der Laden ist zu, da ist niemand.“ → `leak`
- **c** „Alles erfunden! Es gibt gar nichts, bleibt daheim!“ → counts as `slow`, then the player chooses again between a and b

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-say-wrong` | Nachbarin, **Radio** (voice `air1`) | Gar nichts? Und was ist das für ein Zettel an der Tür? Da steht zehn Uhr und Sackerl! | c |

After a or b, a short silence. Then the voice from the hill, much smaller than in the morning:

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-say-sorry` | Unbekannte Stimme, **Radio** (voice `air2`) | Äh ... das mit dem Gratis war ich. Ich hab nur den halben Zettel gelesen. Entschuldigung, Leute. | all |

Nobody reacts to `leak` here. It comes back in scene 5.

## Scene 3: Augen vor Ort

Niko has borrowed a toy radio from the two children who played „Adler“ and „Fuchs“ on day one.

**`kind`: he calls by himself.**

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-niko-back` | Niko, **Radio** | Funkbrücke 7? Da ist der Niko. Das Funkgerät hat mir ein Bub geborgt. Ich muss Adler heißen, sagt er. | kind |

**`stern`: he has to be asked.** Objective: „Ruf Niko auf PMR“.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-niko-where` | Jakob | Der Niko hat ein Funkgerät, das gehört einem Buben, der sich Adler nennt. Aber von allein meldet er sich nicht. Der schämt sich. | stern |
| `d2m-niko-shy` | Niko, **Radio** | Ja? ... Ich hab geglaubt, du redest nimmer mit mir. | stern, called |

Answer for both, one button: „Ich brauch deine Augen. Wie schaut's dort aus?“ With `slow` the player can ask once more: „Ist wem was passiert?“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-shop-quick` | Niko, **Radio** | Vierzig Leute, schön in der Reihe. Eine Scheibe ist hin. Aber der, der's war, kehrt grad selber auf. | quick |
| `d2m-shop-slow-0` | Niko, **Radio** | Da sind über hundert, und von hinten drücken sie. Drei Scheiben sind hin. Und zwei raufen um einen Sack Nudeln. | slow |
| `d2m-shop-slow-1` | Niko, **Radio** | Jetzt ist er geplatzt! Weh getan hat sich keiner. Eine Oma teilt die Nudeln auf, wie eine Lehrerin. | slow, asked |
| `d2m-niko-mine` | Niko, **Radio** | Ich hab's auch weitergesagt, acht Leuten. Und denselben acht sag ich jetzt, wie's wirklich ist. | all |

Closing button: „Danke, Adler.“ / „Danke, Niko. Das ist viel wert.“ (no difference)

*Text only*, passes by on the mesh device, only `quick`: „Hab beim Supermarkt 20 Euro unter der Tür durchgeschoben, für die Scheibe. Ich war nicht die Einzige.“

## Scene 4: Der Milchmann (the new task)

**Time cut.** Black for two seconds, *text only*: `N` „Kurz nach elf“, `W` „Halb eins“. The morning's choice is seen on the clock. One sentence tells what is seen outside (`SCENE.cut`): snow that falls, snow that lies there, rain, a cool day (spring, autumn) or white heat with flies round the lamp (summer).

**Place.** Radio desk. The CB set with the microphone stands there already. A cable goes up through the window to the roof.

*Text only*, dispatch centre over mesh: „Der Krisenstab hat dem Leuchtturm Mitte einen Tankwagen zugeteilt. Er ist schon in der Stadt. Der Fahrer kennt sich nicht aus und hört auf CB, Kanal 9. Bitte weisen Sie ihn ein. Die Ladung nicht am Funk nennen.“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-cb-0` | Jakob | CB, das ist der Funk von den Lkw-Fahrern! Drum hat die Vera die lange Antenne aufs Dach geschraubt. | all |
| `d2m-cb-1` | Jakob | Da, Veras Karte. Sie zeichnet nur, was man von der Straße aus sieht. | all |

**Veras Karte** (picture, drawn by hand; as text for the text version):

> 1. **Kreisverkehr mit Fisch.** Der Fisch schaut in die Stadt.
> 2. **Unterführung.** Davor geht rechts eine Straße den Bach entlang.
> 3. **Kirchturm mit Zwiebeln.** Dort links.
> 4. **Sternstraße, Ecke Ahornstraße.** Links hinein. Leuchtturm!

**How it plays**

- The driver stops, says what he sees, and waits. The player finds the thing on the map and answers in words the driver can use.
- Three bars show how well he is heard. They are the second instrument: nearer is louder, further away is quieter.
- Every answer that does not help costs one funny line and then disappears from the list. The driver never takes harm, never gives up, and there is no clock.
- He talks only while the truck is standing.
- The map stays open beside the answers. The next landmark glows after 25 seconds without an answer.

### 4a: Der Fisch

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-rudi-0` | Rudi, **Radio** | Leuchtturm Mitte, da ist der Rudi. Ich bin ... der Milchmann. Ihr wisst schon. | all |
| `d2m-rudi-1` | Rudi, **Radio** | Das Navi schickt mich in Gassln, da pass ich nicht hinein. Und Straßennamen sagen mir gar nichts. | all |
| `d2m-rudi-2` | Rudi, **Radio** | Ich sag dir, was ich seh. Also: ein Kreisverkehr. Und mittendrin ein Fisch, so groß wie mein Laster. | all |

| Answer | | Reaction |
|---|---|---|
| „Fahr dorthin, wo der Fisch hinschaut.“ | right | `d2m-fish-ok` |
| „Nimm die zweite Ausfahrt.“ | asked | `d2m-fish-second` |
| „In die Sternstraße, Ecke Ahornstraße.“ | asked | `d2m-fish-street` |

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-fish-ok` | Rudi, **Radio** | Dem Fisch nach. So hat mich auch noch keiner geschickt. | all |
| `d2m-fish-second` | Rudi, **Radio** | Die zweite, von wo weg? Jetzt bin ich dreimal herumgefahren. Der Fisch und ich sind schon per Du. | asked |
| `d2m-fish-street` | Rudi, **Radio** | Sternstraße, Ahornstraße ... Da steht ein Fisch, sag ich dir! | asked |

### 4b: Drei Meter vierzig

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-bridge-0` | Rudi, **Radio** | Jetzt kommt eine Unterführung. Drei Meter steht drauf. Mein Laster ist drei Meter vierzig hoch. | all |

| Answer | | Reaction |
|---|---|---|
| „Halt! Vorher rechts, den Bach entlang.“ | right | `d2m-bridge-ok` |
| „Fahr halt langsam.“ | asked | `d2m-bridge-slow` |
| „Lass Luft aus den Reifen.“ | asked | `d2m-bridge-air` |

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-bridge-ok` | Rudi, **Radio** | Rechts, den Bach entlang. Mein Dach sagt danke. | all |
| `d2m-bridge-slow` | Rudi, **Radio** | Langsam ist der Laster auch drei Meter vierzig hoch. | asked |
| `d2m-bridge-air` | Rudi, **Radio** | Vierzig Zentimeter Luft? Dann fahr ich auf den Felgen. | asked |

### 4c: Der Turm (the mix-up)

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-tower-0` | Rudi, **Radio** | Da ist ein Kirchturm. Mit so Zwiebeln drauf. Und jetzt? | all |

| Answer | | Reaction |
|---|---|---|
| „Beim Turm links.“ | goes on | `d2m-tower-left` |
| „Was siehst du noch vom Turm?“ | asked | `d2m-tower-more`, then the first answer |

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-tower-more` | Rudi, **Radio** | Weiß ist er. Und die Uhr steht. Ein Turm halt! | asked |
| `d2m-tower-left` | Rudi, **Radio** | Beim Turm links. Bin schon dabei. | all |

The bars fall from three to one. Hiss comes up. The next line is shown with gaps, as on day one; the recording is whole.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-lost-0` | Rudi, **Radio**, weak | Du, da wird's immer schmäler. Jetzt steh ich vor einem Minigolfplatz. Ist das richtig? | all |

With one point the generator stops here (lines below).

| Answer | | Reaction |
|---|---|---|
| „Rudi, du wirst immer leiser. Du fährst von uns weg!“ | right | `d2m-lost-1` |
| „Spiel halt eine Runde.“ | asked | `d2m-lost-golf` |
| „Passt schon, fahr weiter.“ | asked | `d2m-lost-on` |

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-lost-1` | Rudi, **Radio**, weak | Du kratzt auch schon. War das der falsche Turm? | all |
| `d2m-lost-golf` | Rudi, **Radio**, weak | Loch drei, zwei Schläge. Und jetzt im Ernst, bitte. | asked |
| `d2m-lost-on` | Rudi, **Radio**, weak | Weiter geht's da nur durch die Windmühle. Und die ist einen halben Meter hoch. | asked |

Jakob calls across the hall, not into the radio:

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-vera` | Jakob | Vera! Wie viele Zwiebeltürme haben wir? ... Zwei. Und gezeichnet hat sie einen. | all |

Vera runs in and draws, red in the face. *Text only*, new on the map:

> 3a. **Weißer Turm, zwei Zwiebeln.** Vorbeifahren!
> 3b. **Gelber Turm, drei Zwiebeln.** Dort links.

Nobody did anything wrong: the player read the map correctly, the map was wrong.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-tower-1` | Rudi, **Radio** | So, ich bin wieder beim Turm. Und weiter vorn schaut noch einer heraus. Welcher ist jetzt meiner? | all |

| Answer | | Reaction |
|---|---|---|
| „Der gelbe, mit drei Zwiebeln.“ | right | `d2m-tower-ok` |
| „Der weiße, mit zwei Zwiebeln.“ | asked | `d2m-tower-two` |

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-tower-two` | Rudi, **Radio** | Bei dem steh ich grad. Und Minigolf war ich heut schon. | asked |
| `d2m-tower-ok` | Rudi, **Radio** | Eins, zwei, drei Zwiebeln! Links. Und dich hör ich wieder, als tätst du neben mir sitzen. | all |

### 4d: Die Landung

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-corner-0` | Rudi, **Radio** | Jetzt schauen alle Häuser gleich aus. Habt ihr wen, der winkt? | all |

`kind`: Niko already stands in the door, out of breath. Button: „Niko! Kannst du winken?“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-wave-kind` | Niko | Und wie! Ich hab noch die Taschenlampe von der Mama. | kind |

`stern`: he is asked on PMR. Button: „Niko, ich brauch dich an der Ecke. Kannst du winken?“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-wave-stern` | Niko, **Radio** | Du brauchst mich? Bin schon unterwegs! | stern |

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-corner-1` | Rudi, **Radio** | Da vorn fuchtelt einer mit einem Licht, als wär ich ein Flugzeug. Darf ich landen? | all |

Choice, both lead on: „Landung frei! Und hup einmal.“ / „Links hinein. Und hup einmal, dann wissen wir, dass du es bist.“

**The surprise.** The horn comes out of the radio, small and scratchy, and through the window, huge, at the same moment. Cups rattle. With two points the generator stops exactly now.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-horn` | Rudi, **Radio** | Und? Hast mich gehört? | all |

Button: „Ja. Zweimal.“

### The generator stops (at one of the three moments)

The motor runs down, the lamps go out, somebody says „Oh“. Then real silence.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-dark-0` | Jakob | Ich hab den Generator abgedreht, bevor er Luft zieht. Sonst springt er nachher vielleicht nicht mehr an. | all |
| `d2m-dark-1` | Gerti | Was ist los? Es ist auf einmal so still! Und wieso hat mich keiner geweckt? | all |

Gerti stands in the door of the warm room with a blanket round her. The noise never woke her, the silence does.

## Scene 5: Die Milch

**Place.** Yard. **Sees.** A small tank truck in front of the drive, warm lamps, wet tyres. Niko still waves, although it stands. Rudi climbs down, short and broad, and shakes everybody's hand, the generator's too.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-milk-0` | Rudi | Grüß euch! So, wer von euch trinkt so viel Milch? | all |

**Does.** Hold the action key once: the player holds the hose. The motor turns over, once, twice, and runs. Light in the yard, in the tent, behind the windows. Reused recording `night-light`: Jakob, **Radio**: „Licht! Hörst du, wie sie klatschen?“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-milk-1` | Rudi | Fisch, Bach, drei Zwiebeln. So komm ich jetzt immer. Und auf Kanal 9 hör ich dich, wennst mich brauchst. | all |

**What was said on open radio.** Frau Kofler comes through the drive.

Not `leak`, *text only*: „Den kleinen Laden haben Sie am Funk nicht erwähnt. Das war gescheit.“

`leak`:

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-kofler-shop` | Frau Kofler | In der Lindenstraße ist eingebrochen worden, im kleinen Laden. Da hat wer gewusst, dass keiner dort ist. | leak |

Choice, remembered:

- „Das war ich. Ich hab's am Funk gesagt.“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-kofler-honest` | Frau Kofler | Hm. Danke, dass Sie's sagen. Das tun nicht viele. | leak, honest |

- „Am Funk hört halt jeder mit.“

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-kofler-evade` | Frau Kofler | Ja. Und einer redet. | leak, evasive |

## Scene 6: Haben Sie noch welche? (closing beat)

**Sees.** Winter: snow slides from the roof, a branch bends. Spring: the sky in the south gets darker and darker. Summer: over the town hill stands a cloud like a tower, white on top, black below; in rain nobody sees it, then the sentence of spring is read. Autumn: a gust sweeps through the yard.

**Hears.** Winter: a dull thud, snow from a roof. Spring and summer: the first thunder, very far. Autumn: sheet metal that rattles.

Frau Kofler turns to go, stops, and comes back. She looks at the radio on her shoulder.

| ID | Speaker | Line | When |
|---|---|---|---|
| `d2m-end-0` | Frau Kofler | Ich hab ja selber ein Funkgerät. | all |
| `d2m-end-1` | Frau Kofler | Aber im Westen der Stadt hör ich nur mehr die Kollegen ums Eck. Die Leitstelle nicht. | all |
| `d2m-end-2` | Frau Kofler | Und die Helfer dort haben gar kein Funkgerät. Diese kleinen da, von Ihnen: Haben Sie noch welche? | all |

She gives no reason and no hours. Why it happened is told in the afternoon.

Cut to black. *Text only*, over the black picture: „Tag 2, Nachmittag“. The afternoon begins.

## Variants at a glance

| Variant | What differs |
|---|---|
| Water first / node first | clock after the cut (half past twelve or shortly after eleven), one point for the light |
| Generator first / rumour first | one point for the light; what Niko sees |
| Niko kind / stern | calls by himself, or has to be asked; stands in the door, or is called to the corner |
| Exam / no exam | one extra way to ask, one line. CB and mesh are free for everybody, so the rest is the same |
| Season and weather | pictures, sounds and two sentences to read, no spoken line of its own |
| Day one played / skipped | nothing. Rudi is one of the two lorry drivers heard on CB on day one, whoever remembers may smile |

## Remembered for later sections

| What | Values | Used |
|---|---|---|
| Rumour | `quick` / `slow` | end of the day: what the decisions did |
| Frau Kofler | `trusts` (the shop was not named) / `honest` / `evasive` | the page at the end of the day; afternoon: her first sentences, how soon she relies on the player |
| Light | went out early, in the middle, at the end | end of the day |
| Niko | friend again in both cases | afternoon: he carries a node |
| Rudi | reachable on CB, channel 9 | evening: a possible helper on the road. Only an offer, nothing depends on it |
| Gerti | awake | afternoon |

## Lines to record

**56 lines, each in German and English: 112 recordings.** One run hears 37 to 41 of them, plus the joke answers the player picks; the rest belongs to other choices.

| Voice | Lines |
|---|---|
| Rudi | 25 |
| Jakob | 13 |
| Niko | 8 |
| Frau Kofler | 6 |
| Leitstelle | 1 |
| Nachbarin (air1) | 1 |
| Unbekannte Stimme (air2) | 1 |
| Gerti | 1 |

**New voices:** Rudi and Frau Kofler. Rudi can take `driver2` („Ich steh vor dem Tunnel und schlaf heut im Laster“ on day one), clearly a man. Frau Kofler is a woman of about 35, dry and calm, clearly a woman's voice; she is needed for the afternoon anyway. Reused: `night-light`.

Before each decision a player hears at most ten spoken lines (limit: ten; the longest stretch is from the PMR message to the fish, with Niko treated sternly).

## Where to cut

In this order, the first ones hurt least:

1. The unplugging as work with the hands (15 s): Jakob does it alone in both cases.
2. The underpass, 4b (20 s, 4 lines). The best joke goes with it.
3. `d2m-shop-slow-1`, `d2m-milk-1`, `d2m-niko-mine` (15 s, 3 lines).
4. The choice between honest and evasive; Frau Kofler only tells of the break-in.
5. **Last resort, as the plan allows:** rumour only. Scene 4 becomes one written message „Der Diesel ist da“, then scene 5 with the light. That saves three minutes and about half of the lines, but the section loses its new task. Michael wanted CB to stay in, so this needs his word.

I would build scenes 1 to 3 and 4a to 4c as text first and play them. If the driver is fun in plain text, he stays.

## What has to be built

| Part | State in the code |
|---|---|
| CB set at the radio desk | the shape exists (`cbSet`, `src/world/interior-geo.ts`) |
| Driver on CB who comes nearer and goes away | missing. `net.addNode` can place him; the bars then come from the radio model |
| Roof antenna and truck antenna | missing. The model gives every CB set the short whip of a handheld (−18 dB on both sides, `src/radio/propagation.ts`); it needs a gain for each station |
| Choosing answers | exists (`DIALOGS`), as in the repair window with answers that disappear |
| Map | missing: one drawing with two states |
| Horn, near and through the radio | missing: one sound, played twice |
| Tank truck | missing. `src/people/vehicles.ts` knows car, ambulance and fire engine. Fallback: it stands round the corner, only light and sound |
| Generator going out and on | exists (`light:out`, `light:on`, `src/story/outage.ts`), here started by the story and without its questions |
| Time cut | `pass(minutes)` exists |
| Niko in the yard, Frau Kofler | figures exist |

**Radio, calculated with the game's model** (receiver at 9 m, truck antenna at 3.5 m, both still with the handheld penalty):

| Where the driver is | Distance | Margin on CB |
|---|---|---|
| white tower | 1.5 km | −5 dB, not heard |
| yellow tower | 1.3 km | −1 dB, not heard |
| half way from the towers | 0.9 km | +5 dB |
| Sternstraße, east end | 0.4 km | +27 dB |
| Sternstraße, corner Ahornstraße | 0.1 km | +52 dB |

So he gets louder as he comes nearer, as the task needs. With proper antennas on both sides all margins rise and the towers are in reach; how much is to be set at building, together with the place of the minigolf course (behind a hill or far enough south). From a handheld at 1.6 m the towers lie at −17 to −20 dB, so Jakob's sentence about the roof antenna is true in the game.

## Facts and sources

Checked on 28 December 2026.

| Said in the game | Source | Certainty |
|---|---|---|
| On the second day food is handed out in front of the shops from ten o'clock, nobody goes in | <https://orf.at/stories/3295694/> and <https://www.weekend.at/politik/blackout-vorsorge-die-sackerl-vom-supermarkt> (plan of the Austrian food trade, November 2022) | clear for 2022, may have changed. Whether the fresh food is free is not said clearly; other bags are sold for cash. So the game says „verteilt“, never „gratis“. „Ein Sackerl pro Haushalt“ is my invention, the articles only speak of rationing |
| Looting is the exception, most people stay calm and help; contradictory information makes things worse | <https://www.srf.ch/wissen/blackout/nachgefragt-pluenderung-und-anarchie-bricht-bei-einem-blackout-das-chaos-aus> | clear, one expert. That is why answer c counts as `slow` |
| CB in Austria: 26.960 to 27.410 MHz, 4 W on FM and AM, no relays, no directional antennas | <https://www.fb.gv.at/dam/jcr:8dc6da41-7767-4db0-92da-0829a06a56cf/FSB-LN%20-%20Diverse%20Funknetze%20Stand%2016%20April%202026.pdf> (FSB-LN001) | clear, official. The antenna on the roof must be a simple vertical one, and nobody needs a licence of his own („Generelle Bewilligung“) |
| CB: a good antenna matters more than power | <https://www.wimo.com/de/cb-funk-einstieg> (search result, not read in full), and the game's own model | clear in principle |
| Anybody may use CB | general licence GenBV 2026, <https://ris.bka.gv.at/Dokumente/BgblAuth/BGBLA_2026_II_93/BGBLA_2026_II_93.pdf>, see facts.md 2a | clear |
| The crisis staff assigns the tank trucks, the dispatch centre passes it on | guide for municipalities (2019), <https://www.saurugg.net/wp-content/uploads/2020/05/d4.2leitfadenblackout-vorsorgegemeinden.pdf>, see facts.md 4b | an emergency refuelling plan is recommended; the rounds are an invented local arrangement |
| „Da hört jeder mit“ | facts.md 2b | right in practice. The game never says that listening in is allowed, and nobody is rewarded for passing on what was not meant for him: the rumour and the correction are calls to everybody, and Niko reports what he sees |
| Near colleagues can still be heard, the dispatch centre cannot | facts.md 3 (direct mode from device to device) | clear in principle. No range, no hours and no network name in the game |
| Channel 9 is used by lorry drivers | <https://www.wimo.com/de/blog/post/cbfunk-kanaele> (search result, not read in full) | usual, no rule. The game uses it already on day one |
| Nearer is louder | physics | right in general; hills and houses can turn it round for a short stretch |
| Without power petrol stations cannot pump | <https://www.oesterreich.gv.at/de/themen/notfaelle_unfaelle_und_kriminalitaet/katastrophenfaelle/1/Seite.29500329> (one may not be able to refuel) | clear; not said in the game, the reason why a truck comes |
| A diesel engine that runs dry draws air and may not start again without bleeding | teaching material and workshop pages for vehicles, search results only; no manual of a generator read | likely, common knowledge among mechanics. The game says „vielleicht“ |

**Not verified:** whether a tank truck would fill a generator directly, whether it is driven by one person, whether such a driver has CB on board (rare today; most lorries have none); how the crisis staff or a dispatch centre reaches him; through which channel tankers are assigned in reality. Whether the supermarket plan of 2022 still holds. The minigolf course, the fish, the underpass and the brook are invented; the two towers stand in the game's town.

## Contradictions with the plan or the code

1. **Diesel „bis etwa Mittag“ and a generator that coughs at sunrise.** Both are true only if the cough has another reason: too many things plugged in. The empty tank comes after the time cut.
2. **"Starts right after the morning."** Scenes 1 to 3 do. The diesel cannot come at seven in the morning, and in summer the morning ends before six, so there is one time cut before scene 4.
3. **The unknown voice stays unknown** (morning, call 10). It still has no name, but it owns up.
4. **Supermarket: "gets the right information".** The rumour is half true. "Everything is a lie" would be wrong by the real plan of the food trade.
5. **Water first = second round** makes the light go out earlier, but the player gets the diesel in every game.
6. **CB in the code** can be used from the yard to call a lorry driver who cannot help (`TRUCKER`). On day two that answer has to be switched off.
7. **The plan says the services' radio "fails".** Complete silence would be wrong: devices near each other still work. So Frau Kofler loses only the long way, and the small PMR sets are for helpers who have no service radio at all.
8. **"The dispatch centre decides"** does not hold for fuel: the crisis staff assigns it. The dispatch centre stays the player's only contact.
9. **The towers:** in the town model the driver, coming from the east, passes the white one with two bulbs first and then the yellow one with three. The script follows that. The way itself (fish, brook, left turn) is only a drawing and does not match the real streets of the model. Only the last corner does: from Sternstraße coming from the east, Ahornstraße is on the left.

## My calls

1. The cough is overload, not the tank, and leads to a second small conflict: light or rumour.
2. The rumour has a true core, and the one who started it says sorry on air. No villain.
3. The trap on open radio is a kind sentence, not a stupid one. The hint is Jakob's „da hört jeder mit“.
4. "Asking first" is always right. The player loses time by doing something else first or by speaking without knowing.
5. Rudi calls himself Milchmann, because the dispatch centre does not want the load named. It is his idea, not theirs. This is CB only; on amateur radio the game uses open language and no cover names.
6. The mix-up is the fault of Vera's map. It happens to everybody, also to careful players, and nobody has to feel stupid.
7. The signal strength shows the mistake. So the task teaches something about radio without a word of explanation.
8. Niko's mother's torch, the white light that frightened the player in the morning, brings the truck in.
9. The generator stops in every game; only the moment shows how well the player did. At its best it is a joke, at its worst the whole search for the driver goes by lantern light.
10. Silence wakes Gerti.
11. Frau Kofler gets a voice here, one section earlier than needed, because the closing beat comes back to her sentence of the morning.
12. The supermarket is never shown, only heard through Niko. The player cannot walk there.
13. The exam changes almost nothing here, on purpose: CB belongs to everybody. The game does not suggest that anybody may use amateur radio in an emergency.
