# WIP: bug hunt, state at the interruption

No game code changed yet. Items marked (seen) were observed in the running game with real input; the rest comes from reading the code and still has to be reproduced.

## Tools
`tools/dev/human.mjs` plays with real CDP key, mouse and touch events (`walk`, `hit`, `press`, `S`), reads state from `window.__cq` only. `serve.mjs <build dir> <port>` serves a fixed build. `t1.mjs` is a tested smoke run (start, intro, pointer lock works headless). `cdp.mjs` starts `./chrome.sh` from the current folder and writes profiles there: copy the folder to the scratchpad and run it from there. `chrome.sh` hides the external GPU by PCI address 0000:05:00.0; check that address after the restart.

## Fixed
None.

## Open
1. (seen) `request` points to "Leuchtturm Mitte", a point inside the building 30 m away, not to Frau Moser. Use `scenery.moser()`; use the yard for return and arrival.
2. Arrival fires after 90 s even if the player is still on the hill (`day1.js`, `arriveLatest`): dialog with Frau Moser from far away. Require the player to be near, and start the ambulance only when the player is close enough to see it.
3. Radio panel never closes by itself. Plan: `radio:state` gets a flag for send1/send2/dispatch with a ready message; the UI opens and closes on its change.
4. Pointer stays locked when a readback starts after a click into the view with the radio open, so the answer buttons cannot be clicked. Unlock at readback, add keys J and N.
5. Ambulance slot W(3,21) is next to the player start W(3,18). Moving vehicles have no collision with the player and do not yield; `scene.js` only blocks parked ones. Check the path against police1, barriers and queue.
6. No collision: parked cars, street lamps (`props.js` tests trunks only), barriers, tent posts, canopy posts, placed node.
7. Long walk: 264 s one way at 2.9 m/s (test output). Plan: faster default pace plus an optional "Weg abkuerzen" for climb, return and arrival that moves the story clock.
8. Restored node is placed relative to the current view direction, so it moves after a reload. Store the yaw with the node.
9. T does nothing while the radio is closed; let it open the radio.
10. `choose()` guard is only 150 ms: a key pressed while walking can answer a dialog that pops up.
11. No target marker in the world, only an arrow in the text box.
12. No handling of a lost WebGL context.
13. Frau Moser says she rides along but stays standing in the yard.
14. Objective in send2 says "Schalt auf Mesh" even if mesh is already on.

## Next
Write a full mission runner on top of `human.mjs`, run a baseline at 1280x720 and 844x390, 390x844, 667x375, then fix in the order above, add story tests, write `docs/bugs-day1.md` and delete this file. Not checked yet: portrait, tab switch, resize, out-of-order play, save and reload in every state, memory on restart.
