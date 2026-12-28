# Architecture

Vite + three.js (WebGLRenderer), ES modules in TypeScript (see "TypeScript"), no framework, no server logic. German in-game text, translated into English while building; English code.

## Conventions
- Metres. `x` east, `y` up (metres above sea level minus `BASE_Y`), `z` **south**. Origin: Hauptplatz, 46.6240 N 14.3076 E. Conversions only in `src/core/geo.ts`.
- Modules never import each other across folders except `src/core/*`. `src/main.ts` wires them together.
- Each module exports a factory `createX(ctx)`; `ctx = { scene, camera, renderer, quality, bus, rng }`. Objects with per-frame work expose `update(dt, t)`.
- `bus` (`src/core/bus.ts`): `on(type, fn)`, `off(type, fn)`, `emit(type, data)`. Every event and what it carries: `src/core/events.ts`.
- `quality` (`src/core/quality.ts`): `{ name:'low'|'medium'|'high', viewDistance, shadows, people, pixelRatio, snow }`. Phone defaults to low. Frame budget: 30 fps on a mid-range phone, under 150 draw calls on low.
- No `Math.random()` in game rules; use `rng`.

## Contracts
| Module | Export | Contract |
|---|---|---|
| `world/terrain.ts` | `loadTerrain(ctx)` | `{ group, heightAt(x,z), bounds:{minX,maxX,minZ,maxZ} }` (y in world units) |
| `world/city.ts` | `loadCity(ctx, terrain)` | `{ group, update(dt,t,playerPos), collide(pos, radius) -> corrected pos, buildingHeightAt(x,z) -> height above ground or 0, setPower(on) }` |
| `world/sky.ts` | `createSky(ctx)` | night sky, moon, fog, snowfall; `{ update(dt,t,playerPos) }` |
| `world/places.ts` | `PLACES` | named spots `{ id, name, x, z }`: `leuchtturm`, `kogel`, `leitstelle` |
| `radio/propagation.ts` | `link(a, b, env, opts)` | pure. `a,b = {x,z,h,gain?}` (antenna metres above ground; `gain` in dBi only for stations that are no handheld), `env = {groundAt, clutterAt}`. Returns `{ distance, rssi, margin, quality 0..1, los, fresnel 0..1, worst:{x,z,excess}, ok }` |
| `radio/network.ts` | `createNetwork(env)` | nodes and routes: `addNode`, `removeNode`, `route(fromId,toId,mode)` -> `{ok, path, weakest}` |
| `radio/moving.ts`, `radio/coverage.ts` | `movingStation(route, opts)`, `reachedHouses(nodes, district)` | pure, day two only: a truck heard on CB, and the houses that mesh nodes reach through trees and walls. See [day2/radio.md](day2/radio.md) |
| `story/day2-afternoon.ts` | `createAfternoon(api)` | the afternoon of day two, test build only (`?day=2&part=afternoon&first=water\|node&leak=honest\|evasive`). `start(memory)` takes what the sections before remember (`story/day2-memory.ts`), `memory` gives it to the evening. Vera's map: event `cover`, `world/day2-west.ts`, `ui/day2-cover.ts` |
| `audio/audio.ts` | `createAudio()` | `unlock()`, `setNoise(quality)`, `squelch()`, `ptt(on)`, `beep(kind)`, `ambience(opts)`, `step(surface)`, `setVolume(all, music)` (percent, see `volume.ts`), `say(bytes, {radio})` (one line, stops the previous one, ducks the ambience, resolves when it is over), `hush()` |
| `audio/day2-sounds.ts`, `day2-cues.ts` | `createSoundboard()`, `createDay2Sound(scene)` | the sounds of day two, test build only: how each is made, and when it is heard. `sound:play {name, at, level}` and `sound:stop {name}` for what has no event of its own; see "Sounds" in `docs/day2/technical-plan.md` |
| `audio/voice.ts` | `createVoice(bus, audio, {lines})` | plays the recorded line for what is on screen; `voice-lines.ts` lists every line with id, speaker and radio or face to face |
| `story/day1.ts` | `createDay1(api)` | data-driven state machine, no DOM, no three.js; testable in Node |
| `ui/ui.ts` | `createUI(bus)` | all DOM: HUD, dialogs, message form, radio panel, logbook, map, touch controls, pause, credits |
| `people/people.ts` | `createPeople(ctx, terrain)` | `spawn({id,role,x,z,facing})`, `setAction(id, 'idle'|'walk'|'talk'|'carry')`, `walkTo(id,x,z)`, `update` |
| `core/talk.ts` | `createTalk({player, camera, bus, speaker})` | turns the eyes softly to whoever speaks, so that head and upper body are above the dialog box; ends as soon as the player looks around |
| `people/vehicles.ts` | `createVehicles(ctx, terrain)` | `spawn({id,kind,x,z,heading})`, `drive(id, path, onDone)`, `lights(id,on)`, `update` |

## TypeScript

Everything is TypeScript: the game, `test`, `tools`, `lang` and `vite.config.ts`. A new `.js`, `.mjs`, `.cjs` or `.jsx` file makes `npm test` red (`test/typescript.test.ts`). If a tool or somebody else's code needs one, it goes into the list there, with the reason. JavaScript is left only inside other files: the first scripts in `index.html`, which run before anything is loaded, the scripts of the `demo.html` pages, and code that a tool writes into a page as text (`tools/promo`).

`npm run typecheck` only checks (`tsconfig.json`, `strict`); GitHub runs it on every pull request. There is no build step for the types: Vite bundles the .ts files, and Node (26, as in the workflows) cuts the types out when it runs tests and tools: `node tools/evening.ts`. Imports name the real ending, Node does not guess.

After a change run `npm run typecheck` and `npm test`. Look at the game when a file is loaded by a worker or through `import.meta.glob`: the tests do not see that. A new field or event of the bus goes into `src/core/events.ts` first.

Rules:
- No `any`, unless a comment beside it says why. For what is really unknown `unknown`, and a check. `!` only where the line itself shows that the value is there.
- Only types that can be cut out: no `enum`, no `namespace`, no parameter properties (`erasableSyntaxOnly`). Instead of an enum: a union of strings.
- `import type` for types (`verbatimModuleSyntax`), otherwise Node looks for them while running.
- A type stands beside the code it describes. `events.ts` holds only what goes over the bus, `story/types.ts` what a story is made of (cases, dialogs, contacts): the content files must fit it, so a forgotten field shows in `npm run typecheck`.
- In a test a fake may be only as big as the test needs: `{ … } as unknown as X`, in one place.
- Saves come from older versions and are read as `unknown` or with optional fields. A type is no promise about them.
- `lang/` finds texts in values, also behind `as` and `satisfies`, never in types: a word that is translated must not be a type (`'Karte' | 'Liste'`), use ids. When a file gets a new name, so does its entry in `lang/en/files.ts` or `lang/no-text.ts`.

## Content rules
Fictional people, teams, callsigns and buildings. No real clubs, organisations, logos; no red cross emblem. The dispatch centre leads, radio operators only connect. No violence. Medical content stays at "bring the medicine", never treatment advice.

## Two languages

- The source is German. `vite build` makes two pages: `index.html` from the source as it stands, `en.html` with its own script, in which `lang/plugin.ts` has replaced every German text. Nobody loads a language they do not read. `CQ_LANG=en npm run dev` shows English while working.
- `lang/en/`: German text to English text, one file per area (`story`, `way`, `radio`, `ui`, `world`). Values in a template are `{0}`, `{1}` in the order of the source; English may turn them round. `files.ts` holds words for one source file only: short words that are ids elsewhere (`'dringend'`), or that need another word there. `page.ts` holds pieces of `index.html`.
- Add or change a German line, then run `node lang/check.ts`: it lists each text without English, with its file, and each English entry whose German text is gone. `npm test` fails until both lists are empty. Single small words look like ids and are not found; enter them in `files.ts` by hand. What is no text goes into `lang/no-text.ts`.
- Write texts as plain strings or templates. A sentence as the key of an object is translated too, if it has a space in it (`VARIANTS`). Never search in a shown text with a regular expression (expressions are not translated); compare ids, or use `startsWith('...')` with a string.
- Saves hold ids and values, no sentences, so a game goes on in the other language. The radio log keeps `{ time, from, to, what, args, status }` and `written()` in `day1.ts` makes the line. Entries from old saves hold German sentences: they are shown in German only.
- Which page: `?lang=de|en`, then the choice in `cq-lang` (`localStorage`), then the browser: `de*` German, everything else English. The first script in `index.html` decides. `src/ui/language.ts` is the choice on the title and in the settings.
- `import('../src/x.ts?lang=en')` gives a module in English in tests, after `import '../lang/node.ts'`.
- Words on jackets and vehicles, street names and the word Leuchtturm stay German. Emergency numbers and radio rules stay the Austrian ones, and the help says so.
- English voices are in `public/voice/en/`, made with `tools/voice/english.py`. A changed English line needs its file made anew; `test/language.test.ts` watches text, person and pitch.

## Day-1 mission and events
State ids in order: `intro` (Gerti calls every 11 s until the player answers with the talk key, no window: `GREETING` in `day1-content.ts`), `request` (the person in front of the Leuchtturm, in the first game Frau Moser, who needs insulin for her father), `compose` (message form), `send1` (path is blocked by the hill, noise), `advice` (mentor: go up the Föhrenkogel with the mesh node), `climb`, `place` (node placed, link checked), `return` optional, `send2` (by voice from the hill with readback, or as a text over the node), `dispatch` (dispatch centre decides), `arrival` (tell the person who waits, then the closing scene), `done` (end page). Two more cases come in on the way, a text from the Leuchtturm and a stranger on the radio, so there are three messages in total. Which ones: `src/story/draw.ts`, see "On the way up".

`createDay1(api)` with `api = { bus, route(mode, nodes), playerPos(), now() }`; it exposes `{ state, start(), handle(event), update(dt), snapshot(), restore(s) }`.

Bus events (the complete and checked list is `src/core/events.ts`, here is what they are for)
- game -> UI: `objective {text, target?:{x,z,label}}`, `dialog {speaker, role, lines:[], choices?:[{id,label}]}`, `dialog:close`, `form:open {requestId, fields, facts}`, `radio:state {mode, quality, busy, text}`, `log:add {time, from, to, text, status}`, `toast {text, wait?}` (`wait`: it may come when nobody speaks and nothing is looked for), `end {summary}`
- UI -> game: `dialog:choice {id}`, `form:submit {requestId, values}`, `radio:mode {mode:'pmr'|'mesh'|'cb'|'vhf'|'uhf'}`, `radio:send {messageId}`, `radio:readback {ok}`, `input:move {x,y}`, `input:look {dx,dy}`, `input:turn {time}` (half a turn, in seconds), `input:action`, `input:run {on}`, `ui:pause {on}`, `settings {quality, volume, musicVolume, …}`
- game -> world: `help:dispatched {requestId}`, `help:arrived {requestId}`, `node:placed {x,z}`
- world -> game: `player:near {id}`, `player:interact {id}`
Node ids in the network: `leuchtturm`, `leitstelle`, `player`, `kogel` (after placing).

Added while building
- UI -> audio: `dialog:line {text, next:[]}` whenever a line appears on screen.
- to the UI: `clock {text}`, `prompt {text|null}`, `log:reset`; from the UI: `ui:start {continue}`, `ui:restart`, `radio:ptt {on}`; `player:step` from the player.
- `radio:state` also carries `phase, battery, messages, current, readback`; `form:open` also `title, values, question, problems`. Replayed events after a restore have `restored: true`.
- `world/scene.ts` directs people and vehicles, `world/site.ts` builds the Leuchtturm yard, `world/routes.ts` finds the road for the vehicles, `world/places.ts` holds the mission spots. `test/world.test.ts` proves that the mission needs the relay: change a spot and run it.
- `?test` exposes `window.__cq` for automated play.
- Town: `world/city.ts` builds houses and roads per chunk with `roof.ts` (hipped roofs), `streets.ts` / `look-street.ts` (kerb, pavement of `PAVE` metres on both sides, markings), `plots.ts` (hedges and fences), `stock.ts` (type and colours per house), `signs.ts` with `street-names.ts` (invented names; corners and house numbers from OpenStreetMap) and `landmarks.ts` (towers and fountain, one mesh). Sources: assets.md.
- Look: `world/look.ts` dresses the finished world (`createLook(ctx, { terrain, city, site })`, `update(dt, t, playerPos)`, also adapts the exposure). `look-materials.ts` holds the shared textures and `surface(kind, options)`; `look-ground.ts` the snow shader for terrain and roads and the painted track map of the yard; `look-detail.ts` eaves, downpipes and balconies around the player; `look-air.ts` lamp halos, light beam and breath. Windows are cut into the walls by the facade shader in `city.ts`, not by geometry. Everything here is for the eye only: heights, collisions and the radio model come from `city-data.ts` and `terrain-data.ts`.
- Textures `public/data/tx_*`: normal slope in red and green, height or brightness in blue. Write their paths as full literals, `tools/build-site.sh` rewrites them by text.

Rooms of the Leuchtturm
- `world/interior-geo.ts` builds rooms, furniture and collision boxes (no DOM), `interior.ts` draws them, `interior-papers.ts` paints signs and notices, `interior-life.ts` holds people and actions, `doors.ts` the front doors of other buildings. Site coordinates: `site.world(x, z)` and `site.local(x, z)`.
- Light is baked into `public/data/interior.bin`. After any change of `interior-geo.ts` run `node tools/bake-interior.ts 24` (about 5 minutes); if the vertex count differs, the rooms fall back to flat light and the console says so. Papers have one value per corner, so `interior.ts` limits their light more than that of the walls: they stay readable beside every lamp.
- `site.inside`: 0 outdoors, 1 inside, in between in the doorway. `audio.ambience()` gets it as `inside`. `site.terrain` is the terrain with the floor on top, for everything that walks.
- `site.view = { indoor, rooms, outdoors }` says what is drawn. Indoors the city is cut to the strip in front of the windows, and hidden when no window or door is in view.
- Bus: `player:interact` with `in:*` (things in the rooms) and `door`; `door:knock {x, z, says?}`: knock sound, then the voice behind the door. Texts of the people indoors and behind doors are in `world/talk.ts`. Neighbours behind doors have the voices `neighbour1` to `4`; only the people met in the street share them, nobody from the Leuchtturm.

Way, collision and panels
- `core/guide.ts`: `createGuide(env, from, to)` is a cost field over streets, paths and open ground around houses. `next(pos)` gives the point to walk to and the length of the way, `before(pos, metres)` a point shortly before the goal. `cityEnv()` builds `env` from the city data. `main.ts` feeds the arrow, the marker and the dashed line on the map with it; indoors the arrow points to the door first.
- `core/push.ts` pushes a circle out of a box or a round post. `world/obstacles.ts` uses it for barriers, posts, tables and the generator in the yard, `props.ts` for parked cars and lamp posts, `vehicles.ts` for vehicles. Order in `main.ts`: yard, people and vehicles, then `site.collide` with the houses, so nothing pushes a player through a wall. Vehicles brake for the player, harder the closer, and never drive the last 0.1 m (`gapTo` in `vehicles.ts`).
- `createDay1(api)` also takes `spot()` (where the waiting person is) and `hasFocus()`; it has `pass(minutes)`, which moves the clock when the player takes the shortcut. The closing scene starts 2 to 5 seconds after the waiting person is told, as soon as the player is near; a running voice may finish its sentence.
- Bus: `travel:skip` ("Weg abkürzen", key G); `radio:state.needed` opens and closes the radio panel; `prompt` also carries `id`; `node:placed` also carries `yaw`.
- Keys: E or F act, R radio out and away, T hold to send (opens the radio first; held on it already talks, a mesh text is only shown), 1 to 5 device, J and N answer a readback, L logbook, M map, G shortcut, Esc puts the radio away, otherwise pause.
- The save also holds `taken` (node picked up from the radio desk).
- `tools/dev/mission.ts` plays the whole mission with real key, mouse and touch events. Copy `tools/dev` to a scratch folder, serve a build with `serve.ts`, then `node mission.ts <tag> <w>x<h> <pc|mobile>`; `CQ_WALK=1` walks the whole way, `CQ_RELOAD=1` reloads in every state, `CQ_IN=1` visits the rooms, `CQ_Q=high` sets the quality. It ends with 1 and a plain message when nothing new comes for three minutes, at a script error, or when a text is in the wrong language (`watch.ts`).
- `tools/dev/panel.ts <port>` puts the longest texts of real evenings (`test/fixtures/panel-states.json`) into the radio panel, in seven sizes and both languages, and ends with 1 when something has to be scrolled, is cut off or covered. Run it after every change of the panel or its texts.

## An evening on GitHub

`.github/workflows/evening.yml` plays the built game from the title to the card at the end, with `tools/evening.ts`, which starts `tools/dev/mission.ts`: buttons, talk key, stick and form, with real touch, key and mouse events.
- Every pull request: the first evening of a new player on a phone screen, German for even pull request numbers, English for odd ones.
- Every night, or by hand for a chosen date: three evenings. The date alone decides cases, season, licence, language and device (`forNight()`); within four weeks everything gets its turn (`test/evening.test.ts`).
- The log begins and ends with the command that plays the same evening again: `CI=1 node tools/evening.ts site …`. Troubles on the way, the weather and the best place on the hill are still drawn at random, so two runs are never quite the same.
- When it fails, the message says at which step, what was expected and what the screen shows. Pictures of all steps, the log and the state (with the console errors) are kept for 14 days as an artifact of the run. If a new step is added to the mission, `mission.ts` has to learn it, and `EXPECTED` in `watch.ts` gets its line.
- **What is shortened**: the opening is skipped, and the long ways use the shortcut of the game ("Weg abkürzen"); only their ends are walked. Without a graphics card a picture takes about half a second, so only one in two seconds is drawn (`SELDOM` in `human.ts`); the game itself runs in every frame at its normal speed.
- **What it does not see**: frame rate, medium and high quality, whether sound can be heard, upright phones, wrong answers, saving and going on, map and logbook. For those: `CQ_WALK`, `CQ_OPENING`, `CQ_WRONG`, `CQ_RELOAD` of `mission.ts`, on a computer with a graphics card.
- An evening takes about six minutes in software, four with a graphics card. The check is not required, and deploying does not wait for it.

## Radio, walking and the mouse

- The radio panel is no mode of its own: it never stops walking and never takes the pointer lock. Only `blocked()` (dialog, form, map, log, pause, film) does. Keys do everything on the panel; `nowLine()` shows which ones work at the moment.
- `st.free` in `ui.ts`: with the radio open a click asks for the mouse pointer (`command('pointer')`). A click into the picture or a walking key goes back to the view (`steer()` in `input.ts`), also after a browser refused the lock behind an Esc.
- The panel closes with R, Esc, the button "Weitergehen", when `radio:state.needed` ends, and by itself after four seconds of walking with nothing to send. Held upright a touch into the picture closes it, because it covers the stick.
- Esc: browsers take the first one to release the lock and may or may not report the key as well. `lockLost` and `escape` within 400 ms count as one press; with the radio open it closes the radio, without it the game pauses. Losing the window pauses.
- `src/ui/hints.ts`: hints, pure logic. `HINTS` holds id, condition `when(c)`, delay and text for PC and touch, in order of importance; `update(dt, c)` returns the one to show. `did(id)` marks it as learned (`cq-hints` in the browser), `call(id)` shows one at once. `ui.ts` fills the situation `c` five times a second and hides the hint as long as anything of the HUD lies there, so new HUD parts need no entry. Switch and reset are in the settings and in the pause.
- Bus: `radio:denied {}` when somebody without a licence reaches for an amateur set; it calls the hint `licence` (with the hints switched off a toast says it). All sentences about licence-free and amateur radio are in `LICENCE` of `src/ui/help.ts`.

## Map

- `src/ui/sheet.ts` prints the town map (land cover, relief, contour lines every 10 m, streets, houses) and draws the signs on it. Fiction: nobody has a network, so it is paper. `print()` is a generator: the small map prints 2 ms per picture, the big one at once. The helpers without a canvas (`frame`, `atRim`, `leaves`, `ahead`, `settle`, `contours`) are tested in `test/sheet.test.ts`.
- `src/ui/minimap.ts`: the small map while walking. Ahead is up, so it agrees with the view and with the arrow of the objective (`TURNS = false` makes north up; on the way back everything was then upside down). One sheet of 960 m covers the mission and is printed after the start, not during the title; if the player walks out of it, a new one follows. At most 30 pictures a second, none while nothing changes, the way is read every 0.7 s. The orange arrow at the rim sits where the way leaves the window.
- It is hidden in dialogs, films, pause and indoors, on a touch screen also while the radio is open. Switch: `settings.minimap`. PC bottom left, touch under the tools on the right.
- `src/ui/map.ts`: the big map, north up, always with the Leuchtturm and the hill, "Du bist hier", goal and distance on foot. `ui.setMapData({ places, heightAt, town })`, `town` is the `env` of the guide.
- Direction and distance in words come from `src/ui/compass.ts`, for the objective and for the big map: the arrow leads to the next step, the word is the direction to the target, the metres are always the way on foot. Indoors they count from the door ("Hinaus, dann 710 m nach Norden"). Without a way there is no number.
- The big map draws the radio link from the Leuchtturm to the Leitstelle, which lies beyond the sheet and sits as a sign at the rim. Before the node runs (`options.linked`, the real route of the mesh): thin line, cross at the hill, dots behind it, "Kein Funk durch den Berg". After: thick double line over the node, "Mesh über deinen Node".
- Gerti is not on it: nobody stands at `GERTI`, players would search for her.

## Picture

- `src/core/post.ts`: medium and high quality draw into one half-float target with 4x MSAA, then glow, vignette and a little noise against banding; low quality draws straight to the screen. Broken pixels are caught before the glow. The colour grade sits in the tone mapping, so every quality has it. A `ShaderMaterial` that writes colours itself ends with `raw()`.
- The player's devices: `world/devices.ts` holds the plain data (sizes in metres, where screen and lettering sit, `deviceOf(mode)`, `handwear(season, temp, before)`); `world/hand-mesh.ts` builds the four devices and the hand round each of them in the `town` worker (`layHand()`); `world/hand-screen.ts` draws screen and key lettering on one 512 x 512 canvas; `world/hand.ts` shows the device of the current mode, swaps it (0.13 s down, 0.20 s up, the latest choice wins, never blocks) and hides it in dialogs and in portrait.
- Gloves: full in winter, never in summer. In spring and autumn fingerless gloves at 6 °C and below, bare hands above 7.5 °C; between the two it stays as it was, and it only changes while the hand is out of sight.

## Loading

- `index.html` asks for the world's files itself (`ask()`), before the script is there; `src/core/files.ts` picks them up. A new file the title needs belongs in that list. Workers fetch their own files.
- The menu stands over a still (`data/title_<season>.avif`; later visits show the last real view, `src/core/poster.ts`) while the world is built. "Spiel starten" pressed early waits and begins by itself. If the title view changes, take new stills.
- `src/world/crew.ts` keeps two workers that make the numbers while the page only builds meshes: `town` has terrain and city and makes ground, chunks, towers and signs; `yard` makes rooms, parked cars, the hand and far mountains and paints yard and papers. The work itself is in `src/world/jobs.ts` and the modules it uses (`*-mesh.ts`, `rooms-pack.ts`, `yard-paint.ts`, `car-shapes.ts`, `plot-line.ts`). They run without a page: no `document`, and what they return is arrays and pictures. `three` is allowed there only for geometry. Without workers, or when a job fails, the page runs the same functions, so the picture is the same.
- `city.prime()` first builds what is near and what the title camera can see (`titleViews()` in `opening.ts`); the rest of the town follows while the title is shown. If the title camera moves elsewhere, change `titleViews()` too.
- `src/core/warm.ts` compiles the shaders early and hands everything to the graphics card in small portions before the title is revealed. Shader logs are only read with `?test=shaders`.
- `tools/pack.ts` packs `public/data/*.bin` in the build (sorted bytes, then gzip); on disk they stay as the tools write them. `loadBin()` reads both forms; the workers get the packed bytes and unpack them there.
- `performance.mark` names the stages: start, terrain, city, scene, chunks, story, foliage, programs, textures, warm, ready.

## Opening and music

- Title: `ui.ts` has three pages (`home`, `setup`, `options`), `opening.behindTitle()` moves the camera around the Leuchtturm behind them. `ui:awake` is the first touch; from then on the browser allows sound.
- `src/story/opening.ts`: about 45 seconds on the real city, played on a new game, not on "Fortsetzen" or a restart. `city.setPower(on, x, z, dark)` lights the windows; `dark` is the radius in which the power is already gone. The last shot ends at the player's start, so there is no cut. Key, tap, or hiding the tab skips it (`ui:skip`).
- `src/story/closing.ts`: the ambulance comes, the person from the first case says thank you and gets in, then one picture for each of the other two cases in the order the player chose (`TELL`), then up over the roofs where candles appear (`city.setCandles`). The power stays off, day 1 ends in the dark. `day1.ts` emits `closing:start {time}`, `main.ts` plays it and answers `closing:done`; without an answer the story ends by itself after 90 s. While it plays `scenery.stage.on` hides the patrols, and `stage.at` tells the doors where the picture is. The camera keeps flying behind the end page until a new game begins. It can be skipped. Without sound (hidden tab) the pictures wait for the voice, as in the opening.
- `src/story/progress.ts`: what somebody has seen over all rounds (`cq-progress` in the browser: seasons, operators, handhelds, radio contacts, emergencies, incidents). It listens to `end`, `contact {id}` and `incident {id}`, and gives `src/ui/end-page.ts` the list "Das kennst du noch nicht" and the next season. `collection()` gives everything there is; an emergency nobody has met yet has no name there. A new contact or incident appears there by itself; give an incident a name in `NAMES`.
- `src/radio/logbook.ts`: the radio log. `day1.ts` emits `radio:contact {time, place, name, mode, id?, relay?}` for an acknowledged message (`id`) and when the player answers a dialog that has `air` in `day1-content.ts` (a call over the radio; the value is the place it comes from). `station.contact` adds the desk through `contact {id}`. Distance, signal and way come from the network at that moment, reports are read out of the spoken texts, callsigns only for amateur radio. What is not known stays `null`. Rows go into the save as `logbook`; for older saves `restore()` rebuilds what the story still knows. A new emergency that is called in over the radio needs `air`, `test/logbook.test.ts` checks it.
- The card at the end: `src/ui/card-data.ts` (what stands on it, pure), `src/ui/card.ts` (draws 1200x630 and 1080x1350 with the map of `sheet.ts`), `src/ui/keepsake.ts` (sheet with save, share, copy, the contact list and the collection), `src/ui/keepsake-texts.ts` (every word of it, in one place for a translation). Nothing is uploaded; a typed name is kept as `cq-name` in the browser. The card carries the notices for OpenStreetMap and Copernicus, because it leaves the game with a piece of the map.
- `src/audio/music.ts`: a looped bed per mission state (`SCORE`), single hits for the opening, a distant siren now and then. Music has its own switch in the pause menu and steps back while somebody speaks.

## Season and weather

- `src/core/climate.ts`: four seasons, and for each only the weather an Alpine basin really has in the evening, with its temperature. Chosen on the title screen, saved with the settings, or `?season=summer&weather=storm`. The season is fixed before the world is built: a new choice loads the page again, so no shader pays for what is not shown.
- `src/core/weather.ts`: the weather is alive. "Wechselhaft" (`live`) moves from state to state along the `next` weights of the season; a fixed choice stays. The shared values `air` (cloud, fall, fog, wind, thunder) and the uniform `wetness` drive sky, ground, sound and the temperature next to the clock. Gerti reports a change over the radio (`REPORTS` and `report()` in `story/seasons.ts`).
- The clock starts after dark in every season. `src/story/seasons.ts` replaces the sentences that only fit winter; the replacements have their own recordings (`…-mild.mp3`).
- Without snow `look-ground.ts` brings its own `snowAt()` with grass, earth and leaves; `surface({ snow })` ignores snow; broadleaf trees get crowns, in spring some with blossom.
- `src/people/wardrobe.ts` dresses the people: hat, scarf and gloves in winter, a scarf in autumn, short sleeves in summer.

## Incidents

- `src/story/incidents.ts`: troubles at random on top of the mission (snow storm, hail, cloudburst, gale, fog bank, a branch on the path, generator failure), only what fits the season in Auenbruck and the chosen weather, never in the opening, in a dialog or at the end. None of them can stop the mission. `weather.burst()` lends the air to an incident and gives it back. What Gerti says about them, and her weather reports, are recorded (`weather-…`) and come as asides over the radio (`weatherLine()`): they wait for a dialog, another voice and a radio contact, at most 25 s; in a long contact they are only read. Texts without a person stay notes (`toast`).
- `src/world/fallen.ts`: the branch. `src/story/outage.ts`: the generator fails; `site.setPower(level)` darkens yard, house, halos and rim light. Three causes, found in a dialog; after a while the helpers have repaired it. Since the plan for tension the story starts it, once, after the last message. The radios run on batteries.

## On the way up

- `src/story/moments.ts`: small meetings on the way to the Föhrenkogel (a neighbour, a child with a torch, an old radio, a light in the wood, a fox) and Gerti's radio check. `choose()` picks two for the streets and one for the wood, the one left over waits on the way home, never the same as in the game before (`cq-way`). They never stop the player; walking on ends them. New ones: an entry in `MOMENTS`, its people in `WHO` of `src/world/moment-stage.ts`. The third place is found on the way itself (`woodSpot()`), so it also works after the shortcut.
- `src/story/suspense.ts`: what makes the evening gripping, pure logic beside `day1.ts` (its state stays in the save of day1). The node by hand (`WORK`: search, tripod, mast, switch, gust, silence), the stranger (`first`, `lost`, won back), small steps on the way up (`beats`), the light that goes out after the last message, foreign traffic, answers to a call without a message, and `level()`: how tense it is, 0..1. Heart, music (`music.update({tension, hold})`) and the dark edge of the picture (`ui.tense`) follow this one number.
  - Events: `node:raise {at, restored}`, `node:build {step, k, held}`, `node:step {step}`, `work {text, k, held, urgent}|null` (progress at the action key), `seek {kind: node|voice, title, quality, text, said}|null` (the bars), `radio:call` (talk key without a message), `input:release` (action key up), `light:out`, `light:on`, `wind`, `mesh:retry`. `radio:state` also has `ears` (who is heard), `callable`, `callFirst`, `listening`.
  - No dead ends: after 40 s any place will do, the mast never falls, the caller finds a window after 45 s, helpers repair the generator.
- `src/story/broken.ts`: a sentence with holes for a signal quality. `src/radio/hearing.ts`: how well Gerti or a caller (`CALLERS` in `places.ts`) is heard here, and where better. `src/world/lookout.ts`: the good place for the node, another one in every game. The search is a game rule: the radio model alone hardly changes within ten metres on the hill.
- `src/world/yard-talk.ts`: people in the yard turn round and say one sentence, only written.
- **Which cases a game has**: `src/story/draw.ts`, pure. `draw()` picks one of each kind (`person`, `text`, `call`), in this order, because the arc of tension needs it: the first game on a device is always insulin, blankets, lift; afterwards unseen ones first, never one of the game before, only what fits the season (`seasons`). `versions()`/`VARIANTS`: the second time a case has other numbers and names. `tell(cases, vary)` gives a copy of `DIALOGS`, `REQUESTS`, `CLOSING` and `ASIDES` with them; everything that speaks in a game uses `story.script`, never the content files directly. The draw is in the save (`cases`, `vary`), the last finished one in `cq-draw`. `story:cast {cases, vary, first, restored}` tells the world who waits; the world id stays `moser`, whoever it is. For tests: `?cases=oxygen,carehome,bus&vary=1` (one person, one text, one call).
- **A new case**: an entry in `REQUESTS` (`cases-content.ts`; the header in `day1-content.ts` explains every field, `Case` in `types.ts` says which ones each kind needs), its dialogs in `DIALOGS` (`hub` points back to the case), a sentence in `CLOSING`, a second version in `VARIANTS`, swaps for the seasons in `seasons.ts`, and for `how: 'call'` a place in `CALLERS`. A `person` needs `arrives.figure` with a face nobody else has, a new `picture` its scene in `TELL` of `closing.ts`. Names in `BY_NAME` and `GENDER` of `voice-lines.ts`; new spoken lines go into `PENDING` until they are recorded. `test/cases.test.ts` plays every evening that can be drawn, in every season, with both operators and all choices, and compares names, amounts and voices.
- **Decisions** (`CHOICES`): as soon as the second message is written, the stranger calls; then two messages wait and the player says which goes first (`s.pick`, reorders `s.cases`). Whoever waits says so, the channel is busy for a moment (`s.hold`), and closing scene, end page and card follow that order. While the light is out there is one battery for the radio desk or the lamp in the hall (`s.power`, `light:battery {what}`). No choice is wrong and everybody is helped; Gerti's answer says what the dispatch centre would do. The person in front of the player is always first.
- `src/story/asides.ts`: sentences without a window while the player walks (`aside:say {lines}` in, `aside {speaker, text, signal}` to the UI). They wait for other voices and dialogs; lines with `keep` come again after a dialog. `aside:signal {quality}` moves the bars, and Gerti's noise is the real link to `GERTI` in `places.ts`.
- Strangers on the radio have voices of their own (`air1`, `air2`, `driver1`, `driver2`), never one of a known person. Men get a male voice, women a female one, and the figure fits (`sex` and `figure` in `yard-talk.ts`, checked by a test). More flags for asides: `now` (an answer comes first and cuts off a running voice; what was cut off comes again), `when` (only while it is true), `calm` (waits while the player listens for somebody else).
- A dialog goes on by itself when a line was heard to its end (`dialog:heard` from `voice.ts`); the last line waits for the player. `later` in a dialog names lines that are told on the way instead, see `beats()` in `suspense.ts`.
- One message at a time on the screen: a new toast takes the place of the old one, `wait` toasts queue, and on a phone hints wait for captions and the search panel (`toast()` in `ui.ts`).
- In the yard the arrow leads around tent, tables, barriers and people (`createYardGuide` in `obstacles.ts`). Only what never moves counts there.
- Whoever speaks in a dialog in the yard turns to the player and moves the mouth while the voice sounds (`meet()` in `interior-life.ts`). `people.mood(id, 0..1)` gives a small smile; Frau Moser smiles once she knows that help comes.
- The top: `node:raise {at, restored?}` turns the player to the lit yard and lets the node grow, `node:placed` follows, then Jakob blinks with the flood light (`wayside()` in `main.ts`) and Gerti speaks.

## People and town

- `src/people/looks.ts`, `patrol.ts`: clothes by season, beards, glasses, caps, high-vis vests, and the helpers who walk their rounds.
- `src/world/landmarks.ts`, `stock.ts`, `streets.ts`, `street-names.ts`, `plots.ts`, `roof.ts`: landmarks at their real places, house types by size and distance to the centre, pavements and markings, invented street names, hedges and fences, hipped roofs. What is fact and what is estimated: `docs/assets.md`.

## Emergency power

- `src/world/farm.ts`: the Kogelhof, a stable with tractor and generator for one picture of the closing scene. Built when that case is on (`story:cast`), hidden otherwise. It stands on a flat meadow, metres of its own (`farmAt`); light is drawn, not lit. The wood around it leaves the clearing `GLADE` (`places.ts`) free, and during this picture the trees stand around the farm instead of the player (`closing.wood`).
- `fireAt(season)` in `places.ts`: where the barrel burns, more than ten metres from every generator and canister (tested); in summer a table with a lantern near the door. The fire extinguisher stands beside the trailer (`gensets.ts`).
- What people carry (`people.spawn({load})`): `box`, `can` for fuel, `cool`, `crate`.
- `src/world/gensets.ts`: the trailer in the yard (panel, exhaust smoke that follows the wind, leads), a small set at the tent, one at the house on the Föhrenkogel, at five houses along the way and a large one at the dispatch centre. The two in the yard can be looked at (`yard:` spots in `interior-life.ts`).

## Operators

- `src/radio/operators.ts`: without a licence PMR, mesh and CB; with an amateur radio licence also 2 m and 70 cm on the handheld and the station on the radio desk. Chosen on the title screen, or `?operator=ham`; it counts from the next start and stays in the save (`operator`).
- `GROUPS` there splits the modes into Jedermannfunk (PMR, mesh, CB) and Amateurfunk (2 m, 70 cm); the radio panel draws one block for each. `KIT` names the four devices, `OWN_CALL.text` is the player's callsign, shown only with the amateur handheld (`OE0` and three letters, six characters). Without a licence the amateur block is one locked button that says why and emits `radio:denied`.
- Every device has its own battery (`cells` in the save of the story). A save without `cells` gives all devices the one battery level it had.
- With a licence 2 m reaches the dispatch centre from the yard. Whenever the first call gets through without the hill, the story takes another way (`forAll`): the insulin is on its way at once, and the node goes up the hill for everybody without a licence.
- `src/story/station.ts` holds the contacts of the station as short exchanges: `turns` with `lines` from the air (`voice`, `signal`, `morse`) and two answers, one of which gets a friendly correction (`wrong`). Contacts are (repeater, DMR, SSB, QO-100, CW, JS8, Winlink, APRS, RTTY, SSTV), `src/world/station.ts` leads through them. They are optional, go to the logbook (`story.contact`) and are counted in the summary. In a thunderstorm the antennas are unplugged.
- `station:signal {signal, morse, screen, image, veiled}` lets `audio.signal()` play what the receiver hears; all of it is synthesised.
- What a contact shows: `desk {kind}` from `src/world/station.ts` opens the receiver (`kind: 'receiver', band, says, loop`) or a screen (`kind: 'screen', mode`), `kind: null` puts it away. Both sit inside the dialog (`src/ui/desk.ts`, style in `desk.css`), so keys, focus and pause are those of every dialog. Any other dialog, a restart or the end closes them. All words are in `src/story/desk-text.ts`.
- Tuned contacts (`tune` in `station.ts`: 80 m and QO-100): `src/radio/band.ts` says what lies where, how the knob moves the dial, when a voice counts as clear and which hint comes when. While the player searches, the station talks to somebody else: `tune.loop`, sentences of its own with its callsign. `src/ui/receiver.ts` draws and turns, `src/audio/receiver-sound.ts` runs the timetable, `src/audio/receiver.ts` is the receiver itself: every station is mixed to 9 kHz plus its offset, one filter of 300 to 2700 Hz lets a single sideband through, a second mixer brings it back. Detuning is therefore a shift in Hz. The answers of the station go through the same receiver (`say()` in `audio.ts`). Bus: `receiver:dial {hz}`, `receiver:clear`, `receiver:tx {on}`, `receiver:trace` (what a station sends, with its spectrum for the waterfall).
- The foreign voices on the band are recordings of the neighbours played backwards.
- `src/radio/modes.ts` turns text and pictures into tones together with the moment each letter is complete. RTTY is the real code at 45.45 baud; JS8 has the right tone spacing but random symbols; SSTV follows the brightness of the picture, much faster than in reality.
- `tools/dev` can only judge pictures. The receiver was measured with an OfflineAudioContext: pass `{ context }` to `createAudio()` and call `receiver()`.
- `src/radio/callsigns.ts` is the only place for callsigns. Form: OE0 and three letters, an X in front for relays and shared stations, `DL/` for the Austrian abroad, a number after a dash for APRS. In amateur radio both sides always give them; on PMR, CB and mesh there are none, only "Funkbrücke 7". `CALLS.player` is the player's own (handheld), `CALLS.mitte` belongs to the radio desk. `phonetic()` turns them into what is spoken. `test/callsigns.test.ts` watches all of this, also that Morse sounds and text are the same.
- How the dispatch centre answers depends on the radio (`heardBy()` in `day1.ts`): `voice` on PMR and CB, `ham` with callsigns, report and 73 on 2 m and 70 cm, `mesh` as text (dialog role `mesh`, `silent`, message tone, never a voice), `relay` when Gerti passes it on (role `relay`, `silent`, words in quotation marks). A call without a message (`hailed`) is answered by the dispatch centre on every radio but PMR as soon as the path is good, with the report that fits the quality.
- Why not over the relay: it stands on another mountain and does not reach the dispatch centre. Gerti says so on the way up (`relay-ham`, only with a licence), the desk in the first turn of `relais`. No text may bring a message to the dispatch centre over that relay.
- A text over mesh needs no call and no readback: it arrives as written, or not at all. Slips of the dispatch centre (`slip`) only happen on voice radio, and only on a field that was right. The dispatch centre asks at once only for missing fields. A message with a wrong value is accepted, gets the status `checking` and comes back after `T.back` seconds with a question (`comeBack()`). Changing the radio ends a contact.
- Every evening has a readback: once the node stands, Gerti sends the player to the radio, because from the hill the dispatch centre hears PMR (`goCall`). Jakob's text waits until that call is over. Where speaking does not get through, the objective names the mesh set (`onlyMesh()`).
- The node is fetched in the Leuchtturm (`s.box`, `spot('node')`, bus `node:taken` from the world, `node:packed` from the story). Whoever goes without it is told once and then gets it from Jakob; older saves have it.
- `again` in a dialog of Gerti: the only lines on a later evening.
- A toast with `wait` keeps its first deadline and comes back at most once after an interruption; `when` drops it as soon as it is out of date.
- Jakob's request for blankets is the first text over the new node (`mesh`, silent); only when Gerti relays he calls by voice.
- The dish on the roof stands at azimuth 164 degrees, elevation 35 degrees (QO-100 seen from the area). The shortwave set shows 3.643 MHz LSB. After a change in `interior-geo.ts` run `node tools/bake-interior.ts 24`.

## Trees, grass, parked cars

- `src/world/fallen.ts`: the torn-off spruce branch of the incident `branch`, bark plus cards with the photographed twigs.
- `src/world/trees.ts`: five forms (`FORMS`: lime, tall tree of the wood, round garden tree, Scots pine, birch). `plan()` lays out limbs and sprays once; the model close by and the picture for the distance are both made from it, so they match. All far broadleaf trees and pines are one draw call, the attribute `pick` chooses the picture. Also bark, the foliage texture, and `banded()`: near and far versions swap pixel by pixel at a distance the shader measures, so lists may be a few metres out of date. `props.ts` decides what grows where (`KINDS`, `tree()`): the mix of the Föhrenkogel by aspect, garden trees elsewhere.
- `src/world/grass.ts`: tufts in a ring around the player, each with a fixed place in the world; the noise is the one of `glsl.ts`, so they stand where the shader paints grass. No tufts in winter, on roads, pavements, in the yard or in houses.
- `src/world/cars.ts`: parked cars, four body shapes, near and far version, contact shadow. Sources of the facts: `docs/assets.md`.
- `look-ground.ts`: `setLand()` tells the shader where the wood is; there the ground is litter, needles and moss instead of grass.

## Speaking oneself (a test)
Off by default, "Selbst sprechen (Test)" in the settings, in English "Speak yourself (test)". The player says the first message of a case in his own words; works for all twelve cases and every way to send that uses the voice. Mesh stays written. The recogniser is Vosk (WebAssembly) and runs on the player's device.

| File in `src/speech/` | What it does |
|---|---|
| `switch.ts` | the only part inside the page: the switch, the notice, fetching `speech.ts` after "Jetzt laden", deleting |
| `speech.ts` | loads, asks for the microphone, opens it with the key and closes it when the key goes up. `speaks(id)` is false whenever something fails, and the story offers its buttons |
| `understand.ts`, `words.ts`, `words-en.ts` | text to the five answers of the form, pure: the rules, and the words of each language with the same names (`tools/speech.ts` exchanges the file in the English build). What was not said is `null`, something else comes out as `{ label }`. `grammar()` lists the phrases of a case for Vosk. Digits in callsigns and ages never count as "how many" or a house number |
| `vosk.ts`, `mic.ts`, `files.ts` | recogniser; microphone as samples; files with progress, hash check and cache |
| `demo.html` | try-out page with every case and audio files, dev server only |

Events: `speech:want`, `speech:key` from the UI, `speech:state` and `speech:files` to it; `speech:on`, `speech:live`, `speech:heard` to the story, the radio panel and the sound (`speaking()`, `spoken()` in `day1.ts`). With a spoken message the readback shows what was really heard, and the slip written in the story stays out. Whatever was understood stays, however little it was, and gets a tick on the sheet. The centre says it back and asks one question, for the most important thing that is missing (`ASK_FIRST`). After that the sheet fills in the rest, and the readback shows everything. Only what is empty on the sheet too leads back to the form. A right answer that was only written down wrong corrects the sheet, a sheet corrected in the form goes straight to the readback, and what was understood survives another radio or a lost contact (`givenFor`). If something is wrong both on the sheet and in what was said, the centre names it right after the readback and asks once (`doubted()`); after the spoken answer it has looked the value up (`lookedUp()`), so nobody goes round in circles. Without the voice the message comes back later with the form, as before.

**The first call.** The answer to Gerti may be said too (`speaks('gerti')`): the microphone opens, any words will do and the recogniser is not asked. So may the call before a message (`hailing()`, `free` in `radio:state`); the microphone is open only while the key is held, because an iPhone may play the answers too softly otherwise. Gerti has only PMR; with any other radio in the hand the goal and the panel say so (`GREETING.tune`, `wrongRadio()`).

**Microphone.** After the key goes down it takes about 0.1 s in the test browser until sound arrives, on other devices longer, and what is said before is lost. So the key shows "Moment" and then "Sprich jetzt" once the first sound is there. Echo cancellation is off: with it Chrome swallowed the first 8 s of a message while the game was to be heard. The game is silent while the key is held (`hush` in `audio.ts`).

**English.** The names stay German, and the English model knows few of them. `HEARD` in `words-en.ts` lists the English words that sound like them (Nebelgasse: "noble gas"), found with invented voices, British, American and with a German accent. A name counts when Vosk is sure of any part of it.

**Files.** One model for each language, and a page loads only its own. The browser keeps one: after a change of language the switch asks again before it loads. `node tools/speech.ts` gets both models once from their fixed address, checks their hashes and keeps them in `~/.cache/cq-speech` (or the folder `CQ_SPEECH`). The build repacks it, cuts it into parts below Cloudflare's 25 MiB and puts `speech-*` beside the page. Without its model, or with `CQ_SPEECH=off`, a language is built without the switch. The page asks for none of these files before "Jetzt laden". They are kept in the cache `cq-speech` until unpacked; the unpacked model stays in the IndexedDB `/vosk`. Both go with "Sprachdateien löschen". Licences: `docs/licenses/vosk.txt`, shipped as `speech-licenses.txt` and linked in the credits.

**Privacy, tested in `test/speech-private.test.ts`.** No audio and no recognised text leaves the device, is stored or is written to the console. Samples are taken only while the key is held; the microphone is opened by the key and closed when it goes up. Only the five answers go on to the story and its save, as with the buttons. Nothing recognises who speaks or how he feels. The library contains Vosk's code for comparing speakers; it needs a model of its own, which is not shipped, and the game never calls it.

**Why Vosk with a word list** (computer voices, right answers of all asked): clean 266 of 266, with all words of the language 260, Whisper base 261. With noise 83, 35 and 59 of 96; quiet 95, 83 and 93 of 96. Result after the key: about 0.1 s, Whisper 3 to 6 s. A second pass with all words was tried against false hits: it helps little and loses "Insulin" and the street in a real recording. Talk that is no message still gives an accidental answer in about four of ten clips, mostly one, seldom two or three, so the readback has to stay. English, voices and sentences not tuned on: 209 of 214 right in the first run; with noise and quiet 98 of 100 each; an accidental answer in 27 of 70 clips that are no message, two or three answers in 5 of them.
