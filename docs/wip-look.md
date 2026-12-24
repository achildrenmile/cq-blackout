# WIP: look pass

State on 2026-12-24: preparation only. No game code changed yet, no textures in the repo yet.

## Done
- Read terrain, city, props, sky, site and scene code.
- Fixed camera standpoints in `tools/look/views.json` (`site: true` = coordinates relative to the Leuchtturm entrance, yaw relative to the building).
- Before pictures from commit 41284b3 in `docs/look-before/` (`b0-*` medium 1280x720, `bl-*` low 390x844). Delete the folder before merging.
- Before numbers, medium, shared integrated GPU: 162 to 321 draw calls, 1.16 to 1.37 million triangles, 25 to 60 fps, download 4.10 MB. Low, phone size: 56 to 110 draw calls, 309,000 to 384,000 triangles, 60 fps, 3.82 MB.
- Looked at texture previews; choice below.

## Harness
Copy `tools/look/*` to a scratch folder and run there (it writes a browser profile and pictures into the current folder).
`npx vite build --outDir <dir>`, `python3 serve.py <dir> <port>`, then
`node shots.mjs <port> <prefix> <low|medium|high> <W>x<H> <pc|mobile> [view,view]`. It prints fps, draw calls, triangles and MB, and makes a sheet.
`chrome.sh` hides the external GPU (PCI 05:00.0); check this again after the restart.

## Texture sources (all CC0, chosen, download again at 1K JPG)
- ambientCG, `https://ambientcg.com/get?file=<ID>_1K-JPG.zip`: Snow007B (trampled, with tracks), Snow006 (smooth), Snow010B (footprints), Asphalt031, Plaster003, PaintedPlaster017, RoofingTiles013A.
- Poly Haven `fir_tree_01`, twig diff/alpha/nor_gl: `https://dl.polyhaven.org/file/ph-assets/Models/png/1k/fir_tree_01/fir_tree_01_twig_diff_1k.png`.
- Pack as webp in `public/data/` and extend the `(?:bin|png)` pattern in `tools/build-site.sh` with `webp`. Write file names as full literals in the code, the script rewrites them by text.
- Record them in `docs/assets.md` when they are added.

## Next, in this order
1. `src/world/look-materials.js`: texture loader, prop material (triplanar detail, grime, optional snow on top). Commit early, the inside agent can import it.
2. Ground: snow colour, normal and roughness at two scales, trampled areas; generated height map of footprints and tyre tracks around the yard; roads with asphalt, slush and kerbs; dark contact strips along house walls in the road mesh (no extra draw call).
3. Light: flood (360, penumbra .55) and torch (110) are far too strong for snow; softer cones, lower exposure in the yard, more moon fill outside, other tone mapping (AgX to be compared).
4. Facades: ray-traced window recess in the shader (reveal, frame, glass, curtains), per-building rhythm and window style, plaster texture, plinth, streaks under sills, shop fronts; one detail mesh around the player for cornices, downpipes, balconies, chimneys.
5. Props with bevelled boxes and the prop material; trees with photo twigs, fewer triangles (trees are most of the 1.2 million).
6. Sky: clouds with gaps, fewer and smaller stars; lamp halos, light cone, flakes lit by lamps, breath.
7. At least three rounds of before/after sheets, `npm test`, a full mission with `play.mjs`, flat build check.
