# Day three: how it is built

What happens is in [script.md](script.md), facts and coordinates in [facts.md](facts.md). This page is for whoever builds a section. Day three is only in a test build with `CQ_DAY3=1`, which includes day two.

## One section, four files, one builder

| Section | Story | Texts | World | English |
|---|---|---|---|---|
| 1 `dawn` "Es leuchtet" | `src/story/day3-dawn.ts` | `src/story/day3-dawn-content.ts` | `src/day3-dawn-stage.ts` | `lang/en/day3-dawn.ts` |
| 2 `forenoon` "Noch einmal" | `src/story/day3-forenoon.ts` | `src/story/day3-forenoon-content.ts` | `src/day3-forenoon-stage.ts` | `lang/en/day3-forenoon.ts` |
| 3 `afternoon` "Der Zeiger" | `src/story/day3-afternoon.ts` | `src/story/day3-afternoon-content.ts` | `src/day3-afternoon-stage.ts` | `lang/en/day3-afternoon.ts` |
| 4 `evening` "Null" | `src/story/day3-evening.ts` | `src/story/day3-evening-content.ts` | `src/day3-evening-stage.ts` | `lang/en/day3-evening.ts` |

These four belong to the builder of the section, and so do new files named `day3-<section>-…`. A test of your own is called `test/day3-<section>.test.ts`. All of it is already joined; the placeholders ("Platzhalter") are replaced in place.

Shared, change only with a small commit of its own: `day3-section.ts` (the machine), `day3-whole.ts` (the joint), `day3-memory.ts`, `day3-stage.ts`, `day3-day.ts`, `day3-lines.ts` (recordings, voices), `main.ts`, `ui.ts`, `test/play-day3.ts`.

## The story

`createSection({ … story: (kit) => ({ begin, goals, actions, … }) })`. The types say what is missing.

- **States** begin with the name of the section (`'dawn-glow'`). Each needs a goal, a tension, a piece of music (`MUSIC`) and a light (stage). Music and saves find them without further entries.
- **`kit.s`** is the state of now. Always read it through `kit`; a reload puts another object there. What only your section needs goes into `kit.s.own`, plain JSON; `fits` refuses a broken one.
- **`kit.say(id)`** opens a window when it fits. **`kit.enter(state)`**, **`kit.after(seconds, action)`**, **`kit.pass(minutes)`**, **`kit.aside(name)`** (once per game, repeated after a reload if it was not read to its end), **`kit.on(event, …)`**, **`kit.end()`**.
- **`person`** names the place of everybody who speaks in person. `places` says whether it is indoors.
- **`key`** is set while the next step is on the radio; `hailed(mode)` returns true for the call you wait for.
- **`job`** is something held with the action key. **`picks` / `picked`** are choices the story makes up; **`told`** are lines that depend on what happened; `when` in `SAY` is for season, exam (`free`, `ham`) and whether day two was `played`.
- **`requests` / `cases` / `delivered`**: messages to the dispatch centre, as on day two.

## The world

`createStage3(p, create, scene)`: `spots`, `begin`, `weather`, `light`, `power` per state, and if needed `enter`, `leave`, `update`, `ready`, `focus`. People, vehicles and storm of day two are in `p.more` (`put(who, stand)`, `truck`, `crew`, `storm`, `brook`); it is null in some tests. Everything put there is cleared between the sections.

The power of the five quarters is `p.power` (`src/world/day3-power.ts`). `scene.power` is what holds when a state is entered in the dark or after a reload. While the player looks, switch it yourself: `p.power?.set('linden', 'on', 6)`, `'tooMuch'`, `'off'`, `p.power.house = 'none' | 'generator' | 'mains'`. A state must therefore end with the power that its successor lists.

## Memory

`Day3Memory` = `operator`, `played: { one, two }`, `before` (all of day two, never changed here) and one part per section, listed in `ANSWERS` in `day3-memory.ts`; the first value is the default for a direct start. A wrong name or value does not compile. Write before `kit.end()`: `kit.s.memory.dawn.plugs = 2`. Last-page lines about a day belong only to a game in which `played` says so.

## Rules from day two

Kept by the machine, as long as you use it:

1. Whoever speaks in person needs the player near him and on the same side of the wall. Otherwise the goal says where to go.
2. Windows wait for each other, for a black picture and for whoever is speaking.
3. The talk key always gets an answer, on every device and in every state.
4. The season comes from the settings, never from the save. The clock in a save is absolute.
5. No section hears another one's events.

Up to you:

6. No spread, no call and no property of another object at the top level of a content file. The bundler then keeps the texts in the normal build. Put things together inside a function.
7. Nobody is moved, brought or taken away in plain sight. Do it in the dark (`enter`) or where the player does not look (`sees()` in `day2-stage.ts`), and let `ready` say no meanwhile.
8. `fade` makes its change 450 ms after the call. Nothing may change before; a save in between has to work.
9. Every German sentence has an English one in the file of your section (`node lang/check.ts`). Names used as ids that look like text go into `lang/no-text.ts`.

## Sounds

`src/audio/day3-sounds.ts` says how each is made, `day3-cues.ts` when it may be heard. A section asks with `bus.emit('sound:play', { name, at?, level? })`; places it does not give are in `day3-cues.ts`. A loop is only heard in the scenes listed there under `SCENES`. The summer street and the fridge of the Leuchtturm need nobody to ask.

Three silences are kept there and not by the sections: `dawn-dark`, `evening-dark`, and from `evening-quiet` to the end. All loops are over, the music breaks off (`silent`), no siren begins (`still`), and generator, wind and crickets step back (`hush`).

Not hooked in yet:

| Sound | Where | Line |
|---|---|---|
| `generator-ends` | `day3-evening.ts`, job `stop` | `sound('generator-ends')` in place of `'generator-stop'`, and the name in `SOUNDS_TO_MAKE` |
| `radio-crackle` | `day3-evening.ts`, `evening-call`, `o.at === 1` | also `kit.after(T.quiet - 1.2, 'crackle')`, and an action `crackle() { sound('radio-crackle'); }` |
| `d3-hall-breath` | `day3-forenoon-stage.ts`, when the hospital quarter has its light | `sound('d3-hall-breath')` |
| `pings` | `day3-afternoon.ts`, action `ping` | it is there, but Jakob speaks over the first one: `after(2.6, 'bar')` in place of `say('bar')`, and an action `bar() { say('bar'); }` |

Measuring and MP3s to listen to: `CQ_SOUNDS=3 node tools/dev/day2-sounds.ts <address> <folder>`.

## Try it

- `CQ_DAY3=1 npx vite build --outDir <folder>`, then `?day=3&part=forenoon&season=winter&operator=ham&forenoon.linden=guess&nodes=poor`. With `&test` keys 1 to 8 switch power and light.
- `node --test test/day3-whole.test.ts test/day3-world.test.ts` plays the whole day and checks the rules above on every section, also on yours. The player in `test/play-day3.ts` uses the real key logic. It goes, answers, calls and holds; a new kind of task, such as the needle, needs one more line in `step()`.
- `test/day3-hidden.test.ts` builds the game and looks for texts of day three where they must not be.
