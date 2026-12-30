<p align="center">
  <a href="https://cqblackout.oeradio.at"><img src="docs/img/title.jpg" alt="Title screen of CQ Blackout: a snowy town at night without power, only the Leuchtturm is lit, with a tent, people and a fire in the yard" width="100%"></a>
</p>

<h1 align="center">CQ Blackout</h1>

<p align="center"><code>-.-. --.-</code> &nbsp; <em>Radio until the lights come back on.</em></p>

<h2 align="center"><a href="https://cqblackout.oeradio.at">▶ Play now: cqblackout.oeradio.at</a></h2>

<p align="center">Free. In the browser, on PC and phone. No account, nothing to install. In German and English.</p>

---

> **"Can anybody hear me?"**
>
> No power. No phone. No internet. The town of Auenbruck has gone dark, and a voice is calling into the night.
> You have a radio in your hand. It is your first evening. Tomorrow morning the power will still be off.
>
> *Hold the key. Answer her.*

**Auf Deutsch:** Das Spiel soll Menschen für den Funk begeistern und zeigen, was er kann, zum Beispiel bei einem Blackout. [Gleich losspielen](https://cqblackout.oeradio.at), [erzählen, wie es war](https://github.com/achildrenmile/cq-blackout/issues/new?template=rueckmeldung.yml) oder [mitmachen](CONTRIBUTING.md).

## The message form

In the game every call for help becomes a message with five answers. So here is ours:

| | |
|---|---|
| **Who** | You, new in an invented emergency radio team, with Gerti as your mentor on the air |
| **What** | A 3D radio adventure: listen, write it down, get it through, check the readback |
| **Where** | Auenbruck, a town that does not exist, on terrain that does |
| **How many** | A first evening with three emergencies, drawn from twelve with every new game, a second day from dawn to night, and a third on which the story ends |
| **How urgent** | The first time, a woman's father needs his insulin tonight |

*Readback correct? Then over to you.*

## It starts with a key

No tutorial. Gerti calls into the dark until somebody holds the talk key and answers. That somebody is you.

At the Leuchtturm, the contact point for everybody who needs help, somebody is waiting already. You listen, ask, write the message and get it to the dispatch centre. Until you notice that something is in the way.

## There is a hill in the way

```text
                          your mesh node
                                ▲
                            .-''|''-.
                        .-'           '-.
   Leuchtturm       .-'   Föhrenkogel    '-.       dispatch centre
  ____[ you ]____.-'                        '-.____[ can help ]____

   PMR            ))) ) )  ✕                        nothing but noise
   LoRa mesh      )))  up  ▲  and down again  )))   "Received."
```

That is the heart of the game. With PMR, mesh, CB, 2 m and 70 cm the game does not decide by script whether you get through, it calculates it: distance, ground reflection, Fresnel zone, diffraction over the hill, houses in the way, all on real elevation data. If it does not work from here, you take the mesh node, a box with antenna and tripod, and climb. Hold the mast when the gust comes.

(A game model, not a planning tool. Values we had to estimate are marked `UNSURE` in [`src/radio/propagation.ts`](src/radio/propagation.ts).)

<table>
  <tr>
    <td width="50%"><img src="docs/img/leuchtturm.jpg" alt="The yard of the Leuchtturm at night in the snow: a tent with hot tea and blankets, helpers, a policewoman, a generator, in front a hand with the PMR handheld and a small town map"><br><sub>The Leuchtturm: warmth, light, information, and somebody with a radio.<br><em lang="de">Der Leuchtturm: Wärme, Licht, Auskunft und jemand mit Funkgerät.</em></sub></td>
    <td width="50%"><img src="docs/img/radio.jpg" alt="Frau Moser in front of the Leuchtturm, beside her a gloved hand with the PMR handheld and the radio panel: PMR, mesh and CB for everybody, 2 m and 70 cm for radio amateurs, no path to dispatch"><br><sub>Radio for everybody on the left, amateur radio on the right. But who can hear you from here?<br><em lang="de">Links Jedermannfunk, rechts Amateurfunk. Aber wer hört dich von hier?</em></sub></td>
  </tr>
  <tr>
    <td><img src="docs/img/snow.jpg" alt="Walking through heavy snow at night, bottom left the small town map with the way to the hill as a red line"><br><sub>Weather does not wait for you. The small map knows the way.<br><em lang="de">Das Wetter wartet nicht auf dich. Die kleine Karte kennt den Weg.</em></sub></td>
    <td><img src="docs/img/node.jpg" alt="On the hill a gust tips the mast of the mesh node, its lamp is yellow, on the screen: Hold on to the mast! Far below the lights of the Leuchtturm"><br><sub>Up on the hill you set up the mesh node. Then the gust comes.<br><em lang="de">Oben am Berg stellst du den Mesh-Node auf. Dann kommt die Böe.</em></sub></td>
  </tr>
  <tr>
    <td><img src="docs/img/readback.jpg" alt="On the hill beside the mesh node, the radio panel compares your note with what the dispatch centre reads back: Nebelgasse 14 became Nebelgasse 41"><br><sub>14 or 41? One wrong digit and help stands at the wrong door.<br><em lang="de">14 oder 41? Eine falsche Ziffer, und die Hilfe steht vor der falschen Tür.</em></sub></td>
    <td><img src="docs/img/tuning.jpg" alt="The receiver at the radio desk: waterfall, frequency 3.642.61, a big tuning knob and a voice that is still far too low"><br><sub>At the radio desk you tune on 80 metres until the noise becomes a voice.<br><em lang="de">Am Funktisch drehst du auf 80 Metern, bis aus dem Rauschen eine Stimme wird.</em></sub></td>
  </tr>
  <tr>
    <td><img src="docs/img/summer.jpg" alt="The yard of the Leuchtturm on a warm summer night, neighbours stand around a table with a lantern, the hand with the radio wears no glove"><br><sub>The same yard in July. Every season has its own weather.<br><em lang="de">Derselbe Hof im Juli. Jede Jahreszeit hat ihr eigenes Wetter.</em></sub></td>
    <td><img src="docs/img/farm.jpg" alt="A farm at night with cows behind the open gate, the fire brigade has brought a generator, Gerti says on the radio that the milking machine is running"><br><sub>Help has arrived: at the Kogelhof the milking machine is running again.<br><em lang="de">Die Hilfe ist da: Am Kogelhof läuft die Melkmaschine wieder.</em></sub></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="docs/img/second-day.jpg" width="60%" alt="Early morning on the snowy hill: the mast of the mesh node leans to one side, far below lies the dark town with a single light, a first red strip of dawn above the mountains"><br><sub>The second day begins on the hill: the node has gone silent, and somebody has to look why.<br><em lang="de">Der zweite Tag beginnt am Berg: Der Node ist verstummt, und jemand muss nachsehen, warum.</em></sub></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="docs/img/birth.jpg" width="60%" alt="Herr Berger with round glasses and a brown coat in front of the lit Leuchtturm: Thank you. One day I'll tell the little one: we called the ambulance by radio."><br><sub>Herr Berger is about to become a grandad, and no phone works.<br><em lang="de">Herr Berger wird Opa, und kein Telefon geht.</em></sub></td>
  </tr>
</table>

## No two evenings are the same

The first evening is always the same one, because it explains best: insulin, blankets, a stuck lift. After that every game draws three emergencies, one of each kind, and unseen ones come first:

| Somebody at the door | A message from the Leuchtturm | A strange voice in the noise |
|---|---|---|
| Insulin for a father | Blankets, in summer drinking water | A lift with three people in it |
| Oxygen for a wife | Diesel for a care home | A bus between two fallen trees |
| A mother who has gone missing | Cool boxes from the pharmacy (not in winter) | A farm where 42 cows want to be milked |
| An ambulance for a daughter: Herr Berger is about to become a grandad | A family from Poland whom nobody understands | Water in the cellar of the Sonnwendhof (not in winter) |

If one comes back, its numbers or addresses have usually changed. Knowing the answer by heart does not help.

Twice you decide. Two messages are ready and the channel is busy: which one goes first? Later the light goes out and one full battery is left: for the radio desk or for the lamp in the hall? There is no wrong button. Everybody gets help, but the evening ends a little differently.

Then comes the second day, about half an hour from early morning into the night. The node on the hill is silent, a rumour runs faster than you do, a tanker driver steers by what he sees, and the west of town has to be reached before the weather turns. What you decide in the morning still counts in the evening. You choose the day in the menu.

The third day takes about half an hour as well, and the story ends there. A glow stands behind the mountain, somebody knows for certain that the power is back, and you find out what has really been seen. Everybody has a plug in the wall and waits. When the town gets its next try, it needs people who hold back, and somebody on the radio who tells them so.

Four seasons, each with the weather that belongs to it: snow storms, hail, cloudbursts, fog, a branch on the path. You choose before the start, on all three days, or let the weather do what it wants. Only the evening of the second day brings its own storm in any case: snow, rain, thunder or a gale, depending on the season.

## What is in your radio bag

At the start you choose who you are. The rules shown are the Austrian ones.

| Radio for everybody, no exam | Amateur radio: exam, licence, callsign |
|---|---|
| **PMR handheld:** talk to the next street | **Handheld for 2 m and 70 cm:** five watts, a little further |
| **Mesh device with a keyboard:** short texts over LoRa, passed on from node to node | At the radio desk of the Leuchtturm: **repeater** and **DMR**, **shortwave** by voice and Morse, **QO-100** by satellite |
| **CB handheld:** voice, good with an antenna on a car or roof | **JS8, Winlink, APRS, RTTY, SSTV** |

- **Every kind of radio is a device of its own**, with its own battery. In the cold you hold it with gloves, in summer without.
- **Contacts run as they do on the air:** both callsigns, a report, the message, the readback, 73. All callsigns are invented, OE0 and three letters. PMR, CB and mesh have none.
- **At the desk you really tune.** On 80 metres and over the satellite you turn the dial until the noise becomes a voice.
- **Spoken is not written.** The dispatch centre reads a spoken message back, and it may have heard wrong. You compare. A mesh text arrives exactly as you typed it.
- **You can say it yourself.** With “Speak yourself (test)” in the settings you call dispatch and pass on the message with your own voice, in your own words. Dispatch says what it has understood and asks once if something is missing. The game loads about 50 MB for it once. Your voice is turned into text on your own device; nothing is stored or sent. It works on all three days; the key and the answers to tap are always there too.

## Who does what

Radio operators pass messages on. The dispatch centre decides, and then the ambulance, the fire service or the police go to work. They have their own radio, and it belongs only to them.

In the game one dispatch centre does everything. In reality each service has its own, and a crisis staff shares out blankets and diesel. The help in the game says so too.

The texts were checked against public sources where we found any, and the view of the fire service, police, ambulance and crisis staff was played through **as a simulation, by an AI**. No member of these services has looked at the game yet. If you are one: [please tell us what is wrong](https://github.com/achildrenmile/cq-blackout/issues/new?template=rueckmeldung.yml).

## You will not get lost

A small town map shows where you are and where to go. It turns with you. The big one (key M) also shows why you cannot reach the dispatch centre from the valley, and what changes once your node is up. If the way is too long, shorten it. Hints appear when you need them, one at a time, and can be switched off.

At the end you get your radio log, and a card with your contacts on the town map to save or share. It is made on your device, nothing is uploaded.

One promise: **help arrives.** There is tension, but no violence, no zombies and no doom.

## Take part

You need neither code nor a licence. Really.

- 🎮 **Play and tell us how it was:** [feedback form](https://github.com/achildrenmile/cq-blackout/issues/new?template=rueckmeldung.yml), device and browser included. This helps most.
- 💡 **Send an idea:** [which emergency is missing, what should happen in Auenbruck?](https://github.com/achildrenmile/cq-blackout/issues/new?template=idee.yml)
- 📻 **You know radio?** Tell us what we got wrong.
- 🛠️ **You build things?** Code, models, sound: start with [CONTRIBUTING.md](CONTRIBUTING.md).

No GitHub account? Write to [kontakt@oeradio.at](mailto:kontakt@oeradio.at).

## Under the hood

[three.js](https://threejs.org), TypeScript modules, no game engine, no server: the finished game is a folder of static files.

```bash
npm install
npm run dev      # http://localhost:5173
npm run typecheck
npm test         # radio model, every evening that can be drawn, the mission on the real map
npm run build    # static files in dist/
```

| | PC | Phone |
|---|---|---|
| Walk, look | WASD, mouse (Shift runs) | left thumb, right thumb |
| Talk, take, put down; hold it to set up the node | E | button |
| Radio out, back to walking | R | buttons, *Walk on* |
| Choose the device, hold to talk | 1 to 5, T | buttons |
| Readback right or wrong | Y, N | buttons |
| Shorten the way | G | button |
| Log, map, menu | L, M, Esc | buttons |

A gamepad works too: sticks to walk and look, A to act, X for the radio, cross left and right for the device, right trigger to talk.

Needs a browser with WebGL 2. `?q=low`, `medium` or `high` sets the graphics.

- How it works: [docs/architecture.md](docs/architecture.md)
- Where the story is going: [docs/concept.md](docs/concept.md)
- Where every texture, voice and map comes from: [docs/assets.md](docs/assets.md)

### From pull request to live

1. Open a pull request to `main`. GitHub runs `npm test`, builds the site and starts the game in a browser, on a PC and a phone screen.
2. `main` accepts it only when `test` is green. The maintainer reviews and merges.
3. [GitHub Actions](.github/workflows/ci.yml) tests the result again, uploads it to Cloudflare and compares every live file with the build. A few minutes later it is on https://cqblackout.oeradio.at.

A red `test` means nothing was uploaded. A red `deploy` means the upload or the comparison failed; its log says which. To undo a rollout, press *Revert* on the merged pull request and merge the new one.

The Cloudflare token is a secret of the GitHub environment `production`, which only `main` may use. Pull requests never see it.

**Status: beta.** The first evening, the second and the third day are playable from start to end, in German and English.

What we do not know yet: how it runs in Safari on a Mac and in Firefox. So far it has mostly been played in Chromium, the phone as an emulation on a PC. On an iPhone and on an older Android phone (Samsung Galaxy S9) the game and speaking a message have been tried briefly. If you try one of them, tell us, good or bad.

Much of the game was made with the help of AI (Claude, Anthropic). **All voices are AI-generated**, nobody stood at a microphone for this game. The title screen says so before the first voice is heard, and every sound file with a voice carries a mark that programs can read (IPTC `trainedAlgorithmicMedia`, set by `tools/voice/mark.ts`).

Auenbruck is an invented stand-in: town, hill, streets, people and teams do not exist. Terrain (Copernicus DEM) and buildings (OpenStreetMap) come from real map data.

## License

Code: MIT, see [LICENSE](LICENSE). Third-party data and assets keep their own licences:

- **City data** in `public/data/city.bin` and `landcover.png`: derived from OpenStreetMap, © OpenStreetMap contributors, available under the [Open Database License (ODbL)](https://www.openstreetmap.org/copyright). Rebuild with `tools/build_data.py`.
- **Terrain** in `public/data/terrain.bin` and `far.bin`: produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.
- **People, voices and surfaces:** see [docs/assets.md](docs/assets.md).

All persons, teams, callsigns (OE0 and three letters) and the role of every building are invented. In a real emergency call the emergency numbers and follow official information.

People: Microsoft Rocketbox Avatar Library, MIT, modified. Voices: generated with Qwen3-TTS, Apache 2.0, and Kyutai Pocket TTS, CC BY 4.0. Music: made for the game, MIT. Surfaces: ambientCG and Poly Haven, CC0. Speech recognition: Vosk, Apache 2.0. Details in [docs/assets.md](docs/assets.md).

---

<p align="center"><strong>In a real emergency call 112 and follow the official information.<br>If no phone works, go to a Leuchtturm, the fire station or the police.</strong><br><br><a href="https://cqblackout.oeradio.at">▶ cqblackout.oeradio.at</a> &nbsp; <code>...-.-</code></p>
