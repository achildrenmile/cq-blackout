# Day two, morning: technical plan

> **Since 0.6.0 day two is part of the normal game.** What this plan says about hiding it holds for the next day that is not finished: `TRIAL` in `src/core/flags.ts`, a test build with `CQ_TEST=1`.

Belongs to [morning-script.md](morning-script.md). Checked against the code at `ea028b8` (version 0.5.0). Everything new is TypeScript.

**State: steps 1 to 5 are built, of 6 and 7 a first version.** Where the building went another way than this plan:

- The day belongs to the page, like the season: changing it in the menu loads the page again. Day one is still created on day two, but never started. The two stories are chosen in `main.ts` with `play()`.
- A test build keeps everything under `cq-test-…` (`SHELF` in `src/core/flags.ts`), also the save of the evening, so it cannot touch the live game even on the same address. It says "Testversion" on the title, `TEST` in the tab, and carries `noindex`.
- The light is in `src/world/sky.ts` (`sky.dawn`), only when the clock starts before noon. There is no `src/world/morning.ts`.
- Who stands where, the light on the hill and Niko are in `src/day2-stage.ts`. The voices that are still missing are named in `src/audio/day2-lines.ts`.
- What the talk key does is one function for the game and the tests: `src/ui/talk-key.ts`.
- Lines that are said on the way are saved until they were heard (`due` in `src/story/day2.ts`).
- The reach from the yard, the street and the hill is guarded by `test/world.test.ts`. On the street 2 m gets out at some places.
- `tools/dev/morning.ts` plays the morning in a browser with mouse and keys or with fingers.
- Not built: lying down and sitting up, the window that gets paler, Vera on a visible roof, Niko kneeling, single flakes and lightning at the end, English voice for Niko in `tools/voice/voices-en.json`.

## In short

- Day two is a second state machine beside day one, `src/story/day2.ts`, with the same public shape as `Day`.
- What both need (sending, reading back, windows, form) moves out of `day1.ts` into shared modules first, without any change in behaviour.
- Day two has its own save. The save of day one is not touched.
- A build flag keeps day two out of the live site completely: no menu entry, no texts, no code.
- In the world only little is missing: morning light, lying down, a dead node, Gerti's and Niko's figures, a light on the hill.

## What exists and what is missing

| Part | State | Where |
|---|---|---|
| Camp bed | **exists**, one is free at (5.0, −4.95) in the warm room. No new bake needed | `src/world/interior-geo.ts`, `bed()` |
| Lying and sitting up | missing. The eye is fixed at 1.68 m | `src/core/player.ts`, `update()` |
| Morning light | missing. The sky is moonlight baked into cube maps; `dim` can only change light, moon, fog and stars | `src/world/sky.ts`, `live()` |
| Node on the hill | exists: `site.placeNode()`, `growNode()`, `nodeState(lamp, lean)` | `src/world/site.ts` |
| Node that is there but silent | missing. `node:placed` always enters it in the radio network as well | `src/main.ts` |
| Loose antenna, open box, snow on it | missing: three small shapes on the existing node | `src/world/site.ts` |
| Light on the hill | glow points exist (8) | `src/world/moment-stage.ts` |
| Gerti as a person | missing, on day one she is only a voice. Needs a face nobody else has | `src/world/interior-life.ts`, `test/people.test.ts` |
| Niko | figure from the existing people (`people.spawn`). No kneeling pose found in `src/people/`; if it is too much work, he stands bent over the box or just stands | `src/people/` |
| Vera away from the desk while on the roof | missing, hide `vera` | `src/world/interior-life.ts` |
| Yard talk | exists, text without recordings. New phase `morning` | `src/world/yard-talk.ts` |
| Jakob on PMR | missing. In the network `leuchtturm` has mesh only, and the signal of remarks comes from `GERTI` | `src/main.ts` (`net.addNode`), `src/story/asides.ts` |

**Sight, measured on the game's map:** the lamp on the hill cannot be seen from the yard or the street. A light 2 m above the summit comes into view at 40 to 60 m, a glow on the mast (3 m) and the branches somewhat earlier. The shortcut puts the player down 150 m before the top, so the scene works with it.

**Radio, measured with `createNetwork`:**

| From | To | PMR | Mesh | 2 m |
|---|---|---|---|---|
| Yard, door | dispatch centre | no | no | yes, weak (quality 0.31 to 0.38) |
| Street | dispatch centre | no | no | no |
| Hill | dispatch centre | yes | yes | yes |
| Hill, street | Leuchtturm door | yes | yes | yes |
| Yard, hill | Sonnwendhof | yes | not checked | not checked |

So Vera's relay is needed without the exam, and with it 2 m works only from the yard, not on the way.

## Story code

### What is shared, and how

`day1.ts` has 860 lines around one closure. Copying it would double every later repair. `createSuspense(host)` already shows the way out: a module gets a small `Host` and no more. The same twice:

| New module | Takes out of `day1.ts` | Host gives |
|---|---|---|
| `src/story/exchange.ts` | `route, heardBy, centre, goAhead, telling, readsBack, drain, transmit, hush, check, understood, hailing, speakable, speaking, spoken, sameMessage, doubted, lookedUp, readBack, slipOpen, acknowledge, send, answerReadback, missing, wrong, askFor, messageText, reported, questionText, facts` | the saved state, the texts, `after`, `radio`, `say`, `delivered(id)`, `relay` (name of who passes on), `helper` (who answers a call) |
| `src/story/windows.ts` | `dialogData, show, open, say, closeModal, pump, submit` | the same, and `choose` |

- The relay's name is a parameter: `Gerti` on day one, `Vera` on day two. Today "Gerti gibt weiter" and "Gerti sagt dir" are fixed text in `centre()` and `readsBack()`. The English side (`lang/en/story.ts`) needs both names.
- `suspense.ts` stays with day one. Only `WORK`'s way of holding a key (`press`, `release`, the `work` event) is used again; if that needs more than a few lines, it moves to `src/story/hands.ts`.
- `draw.ts` stays as it is. Day two has one fixed case and does not draw.

### New files

| File | Content |
|---|---|
| `src/story/day2-content.ts` | all texts and facts of the script, plain data like `day1-content.ts`; ids begin with `d2-` |
| `src/story/day2.ts` | `createDay2(api)`: states, choices, what is remembered |
| `src/story/repair.ts` | the new task, pure logic: `{ antenna, snow, battery, on }`, `look(part)`, `work(part)`, `hint()` |
| `src/world/morning.ts` | the light: `dawn(k)`, 0 = night, 1 = first sun |
| `lang/en/day2.ts` | the English side |
| `test/story-day2.test.ts`, `test/repair.test.ts`, `test/day2-hidden.test.ts` | see "Tests" |

### States and types

```ts
export type Day1State = 'intro' | 'request' | /* … as today … */ 'done';
export type Day2State = 'wake' | 'lesson' | 'desk' | 'pick' | 'report' | 'way' | 'light' | 'repair' | 'live' | 'sunrise' | 'pause';
export type StoryState = Day1State | Day2State;
```

`StoryState` is the key of two complete tables: `SCORE` in `src/audio/music.ts` needs a row for each new state; `BASE` in `suspense.ts` (a plain table with a fallback) stays with day one. The compiler finds most other places.

```ts
type SavedDay2 = {
  v: 1; day: 2; state: Day2State; elapsed: number; operator: OperatorId;
  yesterday: { played: boolean; first: string | null; lift: boolean };
  water: { status: 'open' | 'ready' | 'sent' | 'confirmed'; values: FormValues };
  diesel: 'open' | 'sent';
  first: 'water' | 'node' | null;      // by what really went out first
  petek: 'waiting' | 'thankful' | 'upset' | 'reconciled';
  niko: 'kind' | 'stern' | null;
  repair: { antenna: boolean; snow: boolean; battery: boolean; on: boolean };
  relay: boolean; tx: Tx; queue: Modal[]; timers: Timer[];
};
```

The water report is not tied to a state. It can go out from the yard or from the hill, before or after the repair.

`createDay2` returns the names `main.ts` uses today: `state, operator, told, known, goal, script, cases, tension, work, building, searching, lost, start, handle, update, pass, contact, nameFor, snapshot, restore, dispose`. What day two does not have returns an empty value. `Day` becomes a named type of its own, no longer "what `createDay1` returns".

New events in `src/core/events.ts`: `day:wake`, `node:dead {at}`, `node:repair {part, k, held}`, `dawn {k}`, `relay {who, up}`.

## Yesterday

Nothing new has to be saved on day one.

- Played: `progress.rounds > 0` (`cq-progress`).
- Yesterday's people: `cq-draw`, written when an evening ends: `{ cases, vary }`. `cases[0]` is the first person, `cases.includes('lift')` the lift.
- If `cq-draw` is missing or broken: general greeting, `lift: false`.
- The place of yesterday's node is **not** known, because the save goes away at the end. Day two uses `PLACES.kogel`.

## Saves

| Key | Today | With day two |
|---|---|---|
| `cq-save` | day one | unchanged, same form, same `v: 1` |
| `cq-save2` | – | day two: `{ story, player, taken, weather, logbook }` |
| `cq-last` | – | `1` or `2`: which one "Fortsetzen" opens |

- An old browser has no `cq-last`: day one, as today.
- `restore()` of day two checks `v`, `day` and the state, and returns `false` on anything else. Then day two starts again. It never reads `cq-save`.
- `end` and `ui:restart` drop only the save of their own day.
- During `wake` and `pause` nothing is saved, as with `intro` and `done`.

## Menu and start

- Setup page (`src/ui/ui.ts`): one more segment on top, „Tag“ with „Erster Abend“ and „Zweiter Tag“. „Jahreszeit“ and „Wetter“ are offered as on day one (up to 0.8.0 only winter and summer, and no weather).
- „Fortsetzen“ says which day: „Fortsetzen (Tag 2)“.
- The warning at „Neues Spiel“ appears only if the chosen day has a save.
- `ui:start` becomes `{ continue: boolean; day?: 1 | 2 }`.
- The season is read once when the page loads (`climate.ts`); a change reloads the page already today. The day takes the same way, because `climate.start` depends on it: winter 6:50, spring 5:30, summer 4:35, autumn 6:30 (`MORNING`).
- No opening film. The player starts lying in the warm room, not at `site.world(0.2, 18.5)`.
- `main.ts` creates one story: `const story: Day = day === 2 ? createDay2(…) : createDay1(…)`. The wiring of day two goes into its own `src/day2-stage.ts`, so `main.ts` does not grow much.
- `src/ui/end-page.ts` has a fixed „Tag 1“. For this section a small card is enough.

## Invisible on the live site (until 0.6.0)

- `vite.config.ts`, `define`: `__TRIAL__: JSON.stringify(process.env.CQ_TEST === '1')`. The two configs for the languages share `config()`, so both get it.
- In the code only `if (DAY…)`, a constant from `flags.ts`. The bundler removes the branch and with it the imports. Tests run without the bundler, so the flag is read as `typeof __TRIAL__ !== 'undefined' && __TRIAL__` in one place, `src/core/flags.ts`.
- CI and `tools/build-site.sh` do not set it: what hangs on it stays out of the live site. Each merge to main goes live, so this must be in place **before** the first line of day two.
- A hidden address parameter (`?day=2`) would be simpler, but everybody could open it and all texts would be in the page. Not used for the live site. In the test build it is allowed as a shortcut.
- Test build: `CQ_TEST=1 bash tools/build-site.sh <empty dir>`.
- **Open:** where Michael opens it. Today there is no preview address (`wrangler.jsonc`: `workers_dev: false`, `preview_urls: false`). Locally it works at once with `tools/dev/serve.ts`. A link for the phone needs a second Worker, which means publishing, so it needs Michael's OK.

## World

1. **Morning light.** `dawn(k)` mixes the colours of haze and fog, raises `hemi`, lowers moon and stars, and adds one red strip to the shader of the dome, only near the horizon in the east. The baked cube maps stay. `k` follows the story: wake 0.1, yard 0.25, hill 0.45, green lamp 0.6, last picture 0.85. It moves slowly and never back.
2. **Windows.** Lit windows of the town must stay few. The windows of the warm room get the colour of the sky.
3. **Weather.** As chosen in the menu, `live` too, see [architecture.md](../architecture.md#season-and-weather). Only in the evening the storm of the season takes over (`STORM` in `src/world/day2-ground.ts`).
4. **Wake.** `player.pose(lie → sit → stand)` changes only eye height and tilt, about 2 seconds, and at once for people who asked for less motion.
5. **Dead node.** `node:dead` shows the node and leaves it out of `net`. After the repair the known `node:placed` runs and enters it. So the radio model needs no special case.
6. **Niko.** Torch light aimed where the player looks. He runs down the known way and vanishes when he is out of sight.

## Voices and languages

- `voiceLines()` in `src/audio/voice-lines.ts` gets the content of day two, only in the flagged build. New: `niko` in `GENDER` and `BY_NAME`; the unknown voice names `air2` directly.
- `tools/voice/lines.ts` must read `day2-content.ts` too.
- All 58 ids stand in `PENDING` until the recordings come, last of all.
- **`PENDING` works for German only.** `test/language.test.ts` asks for a file for each English line, and `tools/voice/voices-en.json` must hold exactly the voices in use. Without a change the first day-two line turns the tests red. So: the English test skips pending lines too, and Niko gets his planned English voice.
- `lang/check.ts` looks at all of `src/`, flag or not. The English texts are therefore written together with the German ones.
- The message about the water has its words in `src/speech/words.ts` and `words-en.ts`; what counts only there (bald, the third floor, the bottles that are left) stands in `OWN`. Everything else that is said on day two is a saying, see [architecture.md](../architecture.md#speaking-oneself-a-test).

## Tests

| Test | Watches |
|---|---|
| all existing ones | the moving of code changed nothing: `story-day1`, `cases`, `suspense`, `speech-game`, `evening` |
| `story-day2` | every way to the end: 2 seasons × 2 (exam) × 2 (played) × 2 (choice) × 2 (Niko) = 32 runs, none gets stuck |
| `day2-early-weather`, `day2-late-seasons`, `day2-whole` | every season with every weather: what is said fits what is seen, a save goes on in another season, whole days by chance |
| | water before, during and after the repair; wrong readback; Vera; save and restore in each state |
| | no exam: nothing needs 2 m or 70 cm |
| `repair` | each order leads to the end; a loose antenna never goes on air; nothing can break |
| `day2-hidden` | the code behind a build without the flag holds no text of day two; the menu has no „Zweiter Tag“ |
| `world` | roof, yard, street and hill reach whom the script says, with the dead node |
| saves | the old files in `test/fixtures/` still open day one, with and without a `cq-save2` |
| `voice`, `language`, `people` | new lines, English side, faces used only once |

`tools/dev/mission.ts` learns to play the morning on CI. Playing time is measured there, but whether it is fun only a person can tell.

## Order of building

Each step is one small pull request, the live site stays the same.

1. `exchange.ts` and `windows.ts` out of `day1.ts`. No new behaviour, all tests as before.
2. Flag, `flags.ts`, test for the live build.
3. Types, events, save, menu. Day two starts and shows an empty card.
4. `day2-content.ts`, `lang/en/day2.ts`, `day2.ts`, `repair.ts` with tests. **Playable as text**, without new pictures.
5. Radio of day two: dead node, Jakob on PMR, Vera's relay.
6. World: waking, Gerti, light on the hill, Niko, repair on the node.
7. Morning light and weather.
8. Last picture and card. Test build for Michael.
9. Changes after playing. If it is no fun, the plan is looked at again before midday.
10. Recordings, after the texts are approved.

After step 4 the story can already be judged. I would show it then, before the expensive steps 6 and 7.

## Risks

| Risk | What helps |
|---|---|
| Moving code out of `day1.ts` breaks day one, which is live | its own step, no other change in it, old saves as tests, a full evening on CI |
| Morning light looks like a grey night: the sky is baked | try it early with one picture (`?cam=`), before the rest of the world is built. If it fails, a second pair of cube maps for the morning is needed, and those have to be rendered on the external graphics card |
| Longer than 8 minutes for those who walk everything | shortcut early; measure at step 8; first cut: `d2-desk-1` and the second question |
| Many lines before the first decision (scenes 3 and 4) | both questions are optional, lines can be skipped; watch it when Michael plays |
| Gerti hoarse no longer passes the check for a woman's voice | sample first, else a normal voice |
| Two saves confuse people | "Fortsetzen" names the day |
| Frame rate with one more light on the hill | reuse the player's torch slot, no shadow |
| The live page carries day two by accident | test on the built files, not only on the source |

## Midday: what is built

The whole of [midday-script.md](midday-script.md) can be played as text. It follows the morning; in a test build `?day=2&part=midday&first=water|node&niko=kind|stern` starts there directly.

| File | What |
|---|---|
| `src/day2-day.ts` | the day as `main.ts` sees it: morning, then midday. Each part gets a gated bus and hears nothing while it is not played |
| `src/story/day2-midday.ts`, `day2-midday-content.ts` | the story and its texts |
| `src/story/guide.ts` | the new task: the driver's steps. He stops at places of `TRUCK_WAY`, his strength comes from `movingStation()` |
| `src/day2-midday-stage.ts` | people, light, time cut |
| `src/ui/vera-map.ts` | the drawn map with the bars |
| `test/story-midday.test.ts`, `guide.test.ts`, `tools/dev/midday.ts` | all ways without a browser, and one way with real input |

**The joint.** `src/story/day2-whole.ts` plays the four sections one after the other; the one save of the day (`SavedDay`) holds the section, what the day remembers (`Day2Memory`), what is handed over (`Handed`: clock, devices used, batteries), the diary rows of the sections before and the section's own save. At its end a section says `X:end`: the next one is saved first (`story: null`), then the picture goes dark, and in the dark the sections change and the weather of the hour is set (`createToday`). `ui.fade` makes this change a moment later, so nothing may be read right after `whole.update()`. A section's save says from which morning its clock counts (`begun`), so another season leaves the clock alone. A section that cannot be read begins again with what the day remembers. Tests: `test/day2-whole.test.ts` (stories), `test/day2-world.test.ts` (stages).

**Not built yet, 3D and sound:** tank truck and its way into the yard, Rudi climbing out, horn, people running and coming back, waiting children and the queue, plugs and cables in the tent, Niko with his torch at the corner, hose and tank cap, snowfall and midday sky, thunder cloud, snow sliding from the roof. Until then each of them is a sentence to read.

**For the recordings.** What Rudi says from the minigolf course is shown with gaps (`weak` in `SAY`). The voice has to be looked up by the full sentence then.

## Sounds

Made by code in `src/audio/day2-sounds.ts` (`SOUNDS`), 32 of them. `src/audio/day2-cues.ts` decides when they are heard, from events that were there already, so the stories know nothing of it. Loops belong to a state of the story and to being near the Leuchtturm; single sounds to a moment. All of them go through the graph of `audio.ts` (`plug()`): volume, limiter, walls, silence while the key is held or the own microphone is open. While somebody speaks they step back to 22 %, like the ambience.

A section asks for more with one line; `at` only if it is not at its usual place, and a loop ends with `sound:stop`, a cut to another scene or the end of the section:

```ts
bus.emit('sound:play', { name: 'winch' });
```

`winch` (the choice "Brandstätter für Kofler") and `truck-reverse` (before the hose) are asked for this way. `truck-comes` still comes with the window `gate`; better when he really drives the last bit: take `MIDDAY.gate` out of `moments` in `day2-cues.ts` and ask for it where `roll()` begins the last leg. The end of a section stops everything, the next one brings its own.

A window is recognised by its speaker and its answers. Whoever changes those changes both at once, because `day2-cues.ts` reads the same `DIALOGS`; if a window goes away its sound stays silent and `test/day2-sounds.test.ts` turns red.

`tools/dev/day2-sounds.ts` renders, measures and makes the MP3 files. Spoken lines are at about -13 LUFS; background sounds are set to -32 to -21 LUFS, moments to -25 to -17, and no peak is above -4.5 dBFS.
