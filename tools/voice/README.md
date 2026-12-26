# Voices

`public/voice/<id>.mp3` holds one file per spoken line. The lines come from `src/audio/voice-lines.js`, which reads `src/story/day1-content.js`. After changing a text, run the generator again; it only makes new or changed lines and removes files without a line. `npm test` fails until that is done.

```sh
uv venv -p 3.12 ~/.cache/cq-voice/small
uv pip install -p ~/.cache/cq-voice/small/bin/python --torch-backend cpu pocket-tts faster-whisper soundfile "tokenizers<1"
~/.cache/cq-voice/small/bin/python tools/voice/generate.py                 # new and changed lines
~/.cache/cq-voice/small/bin/python tools/voice/generate.py --only intro-0 --force --seed 9
~/.cache/cq-voice/small/bin/python tools/voice/check.py public/voice       # word error rate per speaker
```

- The voices in `voices.json` (Gerti, Frau Moser and others): `generate.py --engine qwen` in an environment with `qwen-tts` (four lines at once, 60 to 100 seconds per line on the processor). `voices/*.wav` are the invented voices they copy, made by `design.py` from `voices.json`, with `seed` where it is not 2. A description is only a wish: one farmer with a "very deep bass" came out as a woman. Measure every new reference with `timbre.py` and take another seed if needed. The library voices are listed in `generate.py`.
- `pitch.py`: median pitch and share of low or creaky frames. Every voice has a gender in `src/audio/voice-lines.js`; takes in the wrong pitch are thrown away and `npm test` fails on them.
- `timbre.py`: pitch is not enough. The first Gerti spoke at 250 Hz and was still heard as a man, because the radio takes the fundamental away and her throat was a dark one. This one measures the recording through the radio filter of the game and compares the speaker with the men and women of the game (`woman` from -1 to 1, women need 0.3, men -0.3), and with `voices/<name>.wav` (`same`, at least 0.6). `timbre.py a.wav b.wav` compares candidates for a new voice, with pitch, formants and the nearest known voices. A number is no ear: let a person listen before a new voice goes out.
- `spoken.json`: how a word is written for the model when it would mispronounce it. The text on screen stays as it is.
- `manifest.json`: text, spoken form, take and what Whisper understood, per line.
- Faster check with whisper.cpp: set `WHISPER_CLI`, `WHISPER_MODEL` and, if needed, `WHISPER_ARGS="-dev 1"` (graphics card).

## One new line for Gerti

Write the text in the story, then, with `~/.cache/cq-voice/env.sh` loaded (Whisper on the graphics card):

```sh
source ~/.cache/cq-voice/env.sh; export HF_HUB_OFFLINE=1
nice ~/.cache/cq-voice/qwen/bin/python tools/voice/generate.py --engine qwen --voice gerti                    # all of hers that are new or changed
nice ~/.cache/cq-voice/qwen/bin/python tools/voice/generate.py --engine qwen --only advice-0 --force --seed 11 --takes 6   # one line once more, other takes
npm test
```

It copies `voices/gerti.wav`, so she stays the same person. After the take the script prints `side` (sounds like a man), `stranger` (not like her) or `low` (creaky) if even the best take has that fault; then try other seeds. Run it only on a branch that has all texts: files without a line are removed. A line in `PENDING` (`src/audio/voice-lines.js`) is taken out of that list once it is recorded. Never record her with another reference, and make `voices/gerti.wav` anew only together with all her lines.

## English

English: nothing is recorded yet. `voices-en.json` has sex, figure and description for every speaker, `voices-en/gerti.wav` is the invented voice of the English Gerti (Qwen3-TTS VoiceDesign, `language='English'`, the seed in the file). The recordings will go to `public/voice/en/`, their list to `manifest-en.json`; `test/language.test.js` checks them from then on. The English Pocket TTS model is not on the PC, so all English voices need Qwen.
