# Promo films

Makes the two films about the game from the game itself: `quer` (1920x1080) and `hoch` (1080x1920, for phones and messengers), 70 s each with the same cuts and the same sound; and `story` (1080x1920, 56 s) for Instagram, Facebook and WhatsApp, shorter and with everything important between the lines 270 and 1540, because the apps cover the rest. No film is kept in git. The closing card says that the voices are made with AI; keep that line in every film.

Every picture comes from the running game. The page gets a clock that only moves when it is told to, so each frame takes as long as it needs and the motion is still perfectly even. Music, noises and Morse are computed; voices and the pieces of the opening come from `public/`.

| File | What it does |
|---|---|
| `films.mjs` | the cuts, the written and the spoken lines and the fades, in seconds; one beat is 0.6 s |
| `scenes.mjs` | where each scene plays, how the game gets there and how the camera moves |
| `stage.mjs` | opens the game, stops its clock, takes over the camera |
| `shoot.mjs` | pictures of one scene, or single stills to look at |
| `text.html`, `text.mjs` | the written lines as transparent pictures |
| `sound.py` | score, noises, voices, loudness (-16 LUFS) |
| `assemble.mjs` | puts it together, H.264 on the graphics card through VAAPI |
| `cq-blackout-promo.de.vtt` | subtitles for both; in `hoch` most spoken lines are also written on the picture |

## Run it

Needs ffmpeg with VAAPI, Chromium, Node 22 and a Python with numpy and soundfile (the one of `tools/voice` will do). Work in an empty folder with `cdp.mjs` and `chrome.sh` from `tools/dev`; `T` is this folder.

```sh
(cd "$T/../.." && npx vite --port 5255 --strictPort --host 127.0.0.1) &
node $T/shoot.mjs quer moser 0,1.8,3.5     # stills into probe/
node $T/shoot.mjs quer moser               # all pictures of the scene into frames/quer-moser/
node $T/text.mjs quer
python $T/sound.py                         # snd/film.wav, for both films; `sound.py story` for the story
node $T/assemble.mjs quer                  # out/cq-blackout-promo.mp4
```

Repeat `shoot.mjs` for every scene of the film in `films.mjs`. After changing a scene raise its `take` in `films.mjs`, then it gets a new folder and the older pictures stay. `CQ_URL` (default `http://127.0.0.1:5255/`), `CQ_VAAPI` (default `/dev/dri/renderD128`), `CQ_QP` (quality) and `CQ_LOCK` (a lock file shared with other jobs) can be set.

A smaller copy for a website (constant quality: with a fixed bit rate the falling snow turns blocky):

```sh
ffmpeg -vaapi_device /dev/dri/renderD128 -i out/cq-blackout-promo.mp4 -vf scale=1280:720:flags=lanczos,format=nv12,hwupload \
  -c:v h264_vaapi -qp 28 -g 60 -c:a copy -movflags +faststart out/cq-blackout-promo-720p.mp4
```

The four short pictures of help (`birth`, `farm`, `cellar`, `interpreter`) are shots of the closing scene, see `src/story/closing.js`. If the number of emergencies changes, change the line over them in `LINES` and in the story too.

If a text or voice line of the game changes, check `SPOKEN` and the lines in `films.mjs` and the subtitles.
