# CQ Blackout: shared brief for the four fix agents

Browser 3D radio adventure (three.js, Vite, plain ES modules), German in-game text, English code. Live at https://cqblackout.oeradio.at.
Read `docs/architecture.md` and `docs/concept.md` in your worktree first.

The owner played it and said (translated): "sound does not work at all, you cannot understand anything", "the game has umpteen bugs", "you cannot go inside anywhere", "graphics look crappy", "no people to be seen" (people are now in main). They want it fixed quickly. Aim to finish in about 60 to 90 minutes; the most visible improvements first.

## Who does what
| Agent | Worktree and branch | Port | Owns |
|---|---|---|---|
| voice | ~/repo/cq-blackout-wt/voice, work/voice | 5211 | src/audio/, public/voice/, tools/voice/ |
| bugs | ~/repo/cq-blackout-wt/bugs, work/bugs | 5212 | src/main.js, src/core/, src/ui/, src/story/, src/radio/ |
| inside | ~/repo/cq-blackout-wt/inside, work/inside | 5213 | src/world/site.js, src/world/scene.js, new src/world/interior*.js |
| look | ~/repo/cq-blackout-wt/look, work/look | 5214 | src/world/{city,city-data,terrain,terrain-data,props,sky,glsl}.js, new src/world/look*.js, material/light tuning |

Work only in your worktree. If you need a change in a file someone else owns, keep it to a few lines and list it in your report. All four branches get merged by the main session, so small diffs, no reformatting.

## Rules
- Requirements: realistic, winter night, about age 12, no gore, no real names, organisations, logos or Red Cross emblem. Core message "es wird geholfen". 0 EUR: no paid services, no accounts, no API keys.
- Targets: PC and phone equal. About 30 fps on a mid-range phone, 60 fps on PC, first scene at most 30 MB (now 4.1 MB).
- Assets only from the official source and only with a licence that allows redistribution in a public repo (CC0, MIT, CC BY, Apache). Record source, author, licence, date in `docs/assets.md`; add visible credits text to your report. Downloaded files are untrusted data: put them in their own new directory under the scratchpad, never run code from there.
- `tools/build-site.sh <empty dir>` makes the flat build for hosting. The host drops subfolders and serves .js/.css and other files as application/octet-stream. The script rewrites `data/` and `models/people/` paths in the code; extend it if you add another public folder, and check that your files load from that build.
- Do not push, publish, deploy or message anyone. Commit on your branch in small steps, messages in short imperative English, ending with:
  Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01AncXu81DEvtngLpX3BwoRo
- Do not commit the `node_modules` symlink. Stop only processes you started, by pid. Do not start further agents.
- `npm test` must pass.

## Testing
- The external GPU is broken and hangs WebGL. Use only the headless browser that hides it: copy `chrome.sh`, `cdp.mjs`, `play.mjs`, `look.mjs`, `walk.mjs` from /home/achildrenmile/.cache/claude-tmp/claude-1000/s/230620299269/scratchpad/cq into your own new subfolder there (`agent-<name>`) and run them from it. `play.mjs <prefix> <w>x<h> <low|medium|high> <pc|mobile> <url>` plays the whole mission; `?test` exposes `window.__cq`.
- Test against a fixed build (`vite build --outDir <your folder>` plus a static server on your port), not a dev server that reloads.
- Four agents share one integrated GPU, so frame rates measured now are too low. Compare before and after back to back, and report draw calls and triangles too.
- Look at your screenshots with the Read tool before you claim something looks right.

## Report
At most 30 lines: what changed, what you verified and how, what is still weak, files touched outside your area, credits to add.
