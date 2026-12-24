# WIP: enterable Leuchtturm (branch work/inside)

Delete this file and `tools/wip-inside/` before the merge.

## Done
- Read all modules and measured the site. **No game code written yet.**
- `tools/wip-inside/`: brief, headless test scripts (copied from the scratchpad), `geo.mjs` (building outline and ground in site coordinates), `an.mjs` (skeleton data).

## Facts
- Site frame: x right, z outward, y relative to `b.base` (7.1). The building is the fallback from `near()`, not `buildingAt`. yaw -0.6075, centre of the entrance wall m = (-1345.85, -50.30).
- Entrance wall z = 0 from x -11.39 to 11.39; the central bar goes back to about z = -13.9. Height 12 m, 4 floors of 3 m, class 3, facade cells 2.85 m wide.
- Ground is 0.15 to 0.16 near the door, 0.11 at the back, so floor level 0.20 needs no step. Existing canopy at 2.86, columns at x = +-1.35.
- `anims.bin` has only walk, idle, look, talk. No sit clip. Thighs hang on `Spine`, clavicles on `Neck`. Models face +z, left is +x, pelvis joint 0.895 (m) / 0.923 (f).

## Plan and decisions
1. Facade: in `city.js` one small change so the marked wall of this building (`b.open = wall index`, set in `createSite`, before `city.prime`) starts at base + 3.1. Own ground floor front with window holes, 2.0 m wide door opening, transom, new open door leaves, glass.
2. Rooms: hall x +-4.2, z -0.35..-6.0; corridor x +-11, z -6.2..-8.2, opening 2 m opposite the door, notice board in sight of the door; warm room x 4.4..11 with a door to the hall and one to the corridor; canteen x -11..-4.4 (tea and soup, phone charging, supplies). Desk right of centre with Jakob, radio corner at the back left of the hall. Ceiling 3 m above the floor.
3. New `src/world/interior-geo.js`: pure geometry (also runs in Node), one opaque mesh with colour, light and surface-kind attributes, plus notices from a canvas atlas, glass, glow. About 5 to 8 draw calls, target under 50k triangles. Light baked offline with a small path tracer (`tools/bake-interior.mjs` -> `public/data/interior-light.bin`, 3 bytes per vertex); flat light if the vertex count does not match. Unlit base material, so moon and flood light cannot leak in and no real lights are added.
4. Collision: `site.collide` calls `city.collide` itself unless the player is in the interior or doorway; there it uses its own boxes and circles in site coordinates. `site.terrain` = terrain with a `heightAt` that returns the floor inside; pass it to the player and to people.
5. `site.inside` (0..1), a function of position through the doorway. In `main.js`: lower wind and generator, pass `inside` to `audio.ambience`.
6. Culling: outside, hide the interior beyond about 45 m or when no opening is in view, and show glowing panes in the windows instead. Inside, hide city, terrain, props and vehicles when no door or window is in the frustum, else show only the front half.
7. Snow: uniform `ctx.shelter` in the flake shader of `sky.js`, no flakes inside the footprint.
8. People: extend `people.js` with `indoor` (not counted in the crowd limit, own analytic room light uniform instead of scene lights), `sit` (world-space bone targets on top of the idle clip) and a visibility flag. About 6 / 10 / 13 people for low / medium / high.
9. Story: Frau Moser stays outside for `request`; after `advice` she sits inside and comes back out for `arrival`. The node stands on the radio table until `climb`; prompt "Mesh-Node mitnehmen", but walking off without it counts as taken because the dialog already says so. The mission never blocks on it.
10. The `input:action` fallback in `day1.js` (request, within 12 m of PLACES.leuchtturm) covers much of the interior and would open the Moser dialog from the notice board. Skip it when the world has its own focus.
11. Radio while inside: use the door position for the `player` node, otherwise the building blocks the mesh link.
12. Other doors: real 3D doors (instanced) on the street wall of nearby buildings, painted shader doors off, prompt "Klopfen" with "Abgesperrt" or a short answer from inside; emit `door:knock` for audio.

## Next
Steps 1, 4, 3, 5 to 12 in that order, then tests with real keys (in and out, save inside, whole mission), screenshots on PC and phone, draw calls and triangles for both sides, `npm test`. A second enterable building only if time is left.
