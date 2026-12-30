# Voices

`public/voice/<id>.mp3` holds one file per spoken line. The lines come from `src/audio/voice-lines.ts`, which reads `src/story/day1-content.ts`. After changing a text, run the generator again; it only makes new or changed lines and removes files without a line. `npm test` fails until that is done.

```sh
uv venv -p 3.12 ~/.cache/cq-voice/small
uv pip install -p ~/.cache/cq-voice/small/bin/python --torch-backend cpu pocket-tts faster-whisper soundfile "tokenizers<1"
~/.cache/cq-voice/small/bin/python tools/voice/generate.py                 # new and changed lines
~/.cache/cq-voice/small/bin/python tools/voice/generate.py --only intro-0 --force --seed 9
~/.cache/cq-voice/small/bin/python tools/voice/check.py public/voice       # word error rate per speaker
```

- The voices in `voices.json` (Gerti, Frau Moser and others): `generate.py --engine qwen` in an environment with `qwen-tts` (four lines at once, about 4 seconds per line on the graphics card, 100 on the processor). `voices/*.wav` are the invented voices they copy, made by `design.py` from `voices.json`, with `seed` where it is not 2. A description is only a wish: one farmer with a "very deep bass" came out as a woman. Measure every new reference with `timbre.py` and take another seed if needed. The library voices are listed in `generate.py`.
- The other voices (Jakob, dispatch, Herr Petek and others) are Pocket TTS. It runs on the graphics card too, in the same environment as Qwen, and stops without a card; `POCKET` says where the package lies:
  `POCKET=$(echo ~/.cache/cq-voice/small/lib/python3*/site-packages) HIP_VISIBLE_DEVICES=0 ~/.cache/cq-voice/gpu/bin/python tools/voice/generate.py`
- `pitch.py`: median pitch and share of low or creaky frames. Every voice has a gender in `src/audio/voice-lines.ts`; takes in the wrong pitch are thrown away and `npm test` fails on them.
- `timbre.py`: pitch is not enough. The first Gerti spoke at 250 Hz and was still heard as a man, because the radio takes the fundamental away and her throat was a dark one. This one measures the recording through the radio filter of the game and compares the speaker with the men and women of the game (`woman` from -1 to 1, women need 0.3, men -0.3), and with `voices/<name>.wav` (`same`, at least 0.6). `timbre.py a.wav b.wav` compares candidates for a new voice, with pitch, formants and the nearest known voices. A number is no ear: let a person listen before a new voice goes out. Its network runs on the graphics card (`speaker.py`, environment as below) and stops without one, also inside `generate.py`; only with `CQ_CPU=1` it computes on the processor, which the `small` environment above needs.
- `spoken.json`: how a word is written for the model when it would mispronounce it. The text on screen stays as it is.
- `manifest.json`: text, spoken form, take and what Whisper understood, per line.
- Faster check with whisper.cpp: set `WHISPER_CLI`, `WHISPER_MODEL` and, if needed, `WHISPER_ARGS="-dev 1"` (graphics card).

## One new line for Gerti

Write the text in the story, then, with `~/.cache/cq-voice/env.sh` loaded (Whisper on the graphics card):

```sh
source ~/.cache/cq-voice/env.sh; export HF_HUB_OFFLINE=1
HIP_VISIBLE_DEVICES=0 ~/.cache/cq-voice/gpu/bin/python tools/voice/generate.py --engine qwen --voice gerti                    # all of hers that are new or changed
HIP_VISIBLE_DEVICES=0 ~/.cache/cq-voice/gpu/bin/python tools/voice/generate.py --engine qwen --only advice-0 --force --seed 11 --takes 6   # one line once more, other takes
npm test
```

It copies `voices/gerti.wav`, so she stays the same person. After the take the script prints `side` (sounds like a man), `stranger` (not like her) or `low` (creaky) if even the best take has that fault; then try other seeds. Run it only on a branch that has all texts: files without a line are removed. A line in `PENDING` (`src/audio/voice-lines.ts`) is taken out of that list once it is recorded. Never record her with another reference, and make `voices/gerti.wav` anew only together with all her lines.

## Day two

```sh
tools/voice/day2.sh            # all new and changed lines of day two, both languages, then the checks
tools/voice/day2.sh 'd2-*'     # only the morning; midday d2m-*, afternoon d2a-*, evening d2e-*
node tools/voice/recorded.ts   # after changing a text without recording it: the line stays silent until then
nice $PY tools/voice/generate.py --day2 --engine qwen --only d2-niko-0 --force --seed 11 --takes 6    # one line again (english.py speak --day2 for English), then recorded.ts
```

- The recordings lie in `public/voice/` with those of the first evening. Their names begin with `d2`, so that `generate.py` and `english.py` for one day never remove files of the other. Texts and measures are in `manifest-day2.json` and `manifest-day2-en.json`.
- `d2-way-warn` in English has a longer pause by hand, which Michael chose; `--force` would lose it. Its entry in `manifest-day2-en.json` says how it was made: `pause.asked` spoken with that seed, trimmed, then `silence` seconds of silence put in at second `at`, before `tempo` and `encode`.
- `recorded.ts` writes `src/audio/day2-recorded.ts`, the list of lines the game may play: recorded in both languages, with the present text. `test/day2-voice.test.ts` watches it. In a merge conflict there, take either side and run it.
- Run `day2.sh` only on a branch that has all texts of day two: files without a line are removed.
- Niko, Frau Kofler, Brandstätter and Rudi were chosen by listening. `voices/` and `voices-en/` hold exactly these recordings: never make them anew with `design.py`. Niko's German one begins with an "Ach," that was not asked for, so it is in his `text`.
- Toni speaks with `air2`.

## Day three

`tools/voice/day3.sh`, `--day3` and `recorded.ts day3` do for day three what `day2.sh`, `--day2` and `recorded.ts` do for day two. What is different:

- The recordings lie with the others in `public/voice/`; their names begin with `d3`.
- The list for the game is `src/audio/day3-recorded.ts`, the measures are in `manifest-day3.json` and `manifest-day3-en.json`, the test is `test/day3-voice.test.ts`.
- `d3-light-0`: Gerti falls silent inside the last word. It is spoken whole, `CUT` in `generate.py` takes the end off.
- Frau Stromberger was chosen by listening, and so was Frau Resch. She is 81: in English she has an exception for the timbre, `SIDES` in `english.py`. `PACE` in `generate.py` keeps her slow. Frau Stromberger has an exception for low parts in German, `LOW` in `generate.py`: the recording that was chosen has 0.088 itself.

## The questions after the player has spoken himself

On days two and three somebody asks back when something was missing (`src/audio/saying-lines.ts`). `--asks` makes and checks them with `generate.py` (both engines), `english.py speak` and `check.py`, as `--day3` does for that day. Measures are in `manifest-asks.json` and `manifest-asks-en.json`. A take of a question without a question word at the start is reported as `flat` when the voice does not go up. When both languages are there, put the id into `RECORDED_SAYINGS`.

## English

The English lines are in `public/voice/en/`, their list in `manifest-en.json`. The English Pocket TTS model is not on the PC, so everybody is made with Qwen3-TTS, and everything runs on the graphics card: `english.py` stops without one.

```sh
source ~/.cache/cq-voice/env.sh; export HF_HUB_OFFLINE=1 HIP_VISIBLE_DEVICES=0; PY=~/.cache/cq-voice/gpu/bin/python
nice $PY tools/voice/english.py speak                               # new and changed lines
nice $PY tools/voice/english.py speak --only advice-0 --force --seed 11 --takes 6
nice $PY tools/voice/english.py check                               # hears and measures every file again, one row per person
nice $PY tools/voice/english.py design jakob 1 2 3 --out /tmp/x     # candidates for a voice, with their measures
```

- `voices-en.json`: sex, figure, description, seed and text of every voice; `voices-en/<name>.wav`: the invented voice the lines copy. Gerti's is approved, never make it anew.
- `scale-en.json`: the line between men and women in English (`english.py scale`). The German one is too narrow here: an English man gets -0.1 on it.
- `spoken-en.json`: spoken forms, German names (Whisper may hear them as anything), and words with two spellings.
  `day2` in it holds spoken forms for the second day only, so that no line of day one counts as changed.
- `speaker.py`: the speaker network of `timbre.py` run with torch on the card, for both languages. onnxruntime on this PC knows only the processor. Both give the same vector: `speaker.py a.wav` compares them.
- Two of these models do not fit on the card together: look at `pgrep -af tools/voice` first.
