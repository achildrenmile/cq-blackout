# Bugs in day 1

A record of the first rounds up to 2026-12-25, before the changing emergencies and the new radio start. Texts and steps named here may have changed since.

Found by playing with real key, mouse and touch events (`tools/dev/mission.ts`). PC is 1280x720 or 1920x1080, phone is the phone emulation of Chrome. No real phone was used. "Before the merge" means: checked before the new graphics, rooms and voices came in, not repeated since.

## Fixed
| # | Symptom | Cause | Fix | Verified |
|---|---|---|---|---|
| 1 | Following the arrow ends at a house wall, the mission cannot be finished that way | The arrow pointed straight at the target | Way over streets and paths around houses, for arrow, marker and map | Old build: stuck 120 and 146 times, no end after 7 min. New: whole mission on foot both ways, never stuck; test |
| 2 | First task points into the building, not to Frau Moser | Target was the middle of the house | Target is where she stands; on the way back it is the yard | Mission runs |
| 3 | Help "arrives" while the player is still on the hill | 90 s limit without a look at the distance | Only with the player near; the ambulance starts within 90 m; the text says to wait | Ignored it on the hill, then went back; test |
| 4 | Radio panel stays open, or is closed when needed | No link between task and panel | Opens and closes with the task | Mission runs; test |
| 5 | Readback buttons cannot be clicked | Mouse still locked to the view | Mouse is freed; keys J and N | Out-of-order run |
| 6 | Vehicles drive through the player and people | No collision, no braking | Vehicles are solid and brake for the player, also round a bend; start point moved; the fire engine no longer starts on top of the player | Distance log: no moving vehicle closer than 1.2 m to people, barriers or houses; stood still at the bend, the car stopped 2.7 m away. A player who runs into the side of a passing vehicle still touches it |
| 7 | Walk through parked cars, lamps, barriers, tent, generator, node | Only tree trunks were solid | All solid | Walked straight at a car and a lamp |
| 8 | 4 to 5 minutes of walking each way | Slow pace, no alternative | 3.8 and 7.2 m/s; "Weg abkürzen" (G) moves the clock | Mission runs |
| 9 | Node stands elsewhere after a reload | Placed relative to the view | Direction is saved | Test |
| 10 | T dead with closed radio | Key only known to the open panel | T opens the radio | Key run |
| 11 | A key pressed while walking answers a dialog that pops up | Guard of 150 ms | 450 ms while playing | Not provoked on purpose |
| 12 | No marker in the world | Missing | Pin over the target | Screenshots |
| 13 | "Schalt auf Mesh" although mesh is on | Fixed text | Text follows the mode | Test |
| 14 | Black picture after the browser drops WebGL | Not handled | Saves and reloads | Code only, not provoked |
| 15 | Phone: the page zooms in when a panel pops up under two thumbs; edges are cut off and buttons miss | Browser took the thumbs for a pinch | No browser zoom in the game | Two-finger gestures in dialog, play, map, menu and pop-up: scale stays 1 |
| 16 | Mouse dead after closing map or logbook | Lock was not taken again | Locks again | Key run |
| 17 | HUD overlaps on small landscape screens; menu button cut off at 360 px; readback answers below the edge on low screens | Sizes | Tighter layout, answers stick to the bottom | Screenshots at 360x640 and 700x420 |
| 18 | Map too far out | Fixed zoom | Shows player, target and way | Screenshots |
| 19 | Node is back on the radio desk after a reload in `climb` | "Taken" was not saved | Saved | Took it, reloaded, desk empty (PC and phone) |
| 20 | Frau Moser stands outside after a reload although she waits inside | Seat was decided by distance only | Decided at once after a reload | PC and phone |
| 21 | Indoors only "Mit Frau Moser sprechen" is offered, even facing Jakob; she could be reached through the wall | Distance only | What is in view comes first, same side of the wall | Talked to both |
| 22 | Indoors the arrow points through walls and furniture | Straight line to the door | Way around tables and people | Left the corridor by the arrow; test |
| 23 | Frau Moser says she rides along, but stays in the yard after the arrival | There was no closing scene yet | In the closing scene she walks to the ambulance, gets in and is gone from the yard, also when it is skipped | `test/closing.test.ts` |

## Checked, no bug found
- Reload and continue in every state from `request` to `arrival`.
- Seven restarts: heap (75 MB), geometries (489) and textures (38) stay level; after the merge 172 MB, 503 and 61, also level.
- Wrong and empty forms, wrong readback accepted, sending without the node, tab in the background, resize.
- Automated run on high that stopped at `arrival` with 2 of 3 "Hilfe ist da": did not happen again. High ran to the end three times, at 55, 35 and 15 to 27 fps. In this state the ambulance needs 35 to 45 s, then three dialogs follow; the third entry is only written after the second dialog is answered. That fits a script that gave up too early, but the original run was not available to prove it.

## Open
- A radio call can cut off a chat with Jakob or another helper in the rooms.
- A vehicle waits as long as the player stands in its way; a hint says so. After 90 s the arrival dialog comes even if the ambulance is still waiting.
- On high quality single pictures take 30 to 50 ms, on the way up the hill too. It is the quality, not the hill: handing a picture over (about 400 draw calls) takes 10 of the 16.7 ms on high and 5.6 on medium, so on high anything on top costs a picture. Measured 2026-12-28 at 1920x1080 on an RX 6900 XT while the processor was busy with other work: pictures over 25 ms on the way up 45 on high, 16 on medium, none on medium at 1280x720. Moon shadows only in every second picture, as on medium, did not help. The longest picture (57 to 103 ms, after "Weg abkürzen") falls into the dark.
- Below 20 fps the game runs slower than real time (time step is capped).
- Two-finger zoom of the page is gone; there is no setting for larger text.
