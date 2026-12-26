# Voices

`public/voice/<id>.mp3` holds one file per spoken line. The lines come from `src/audio/voice-lines.js`, which reads `src/story/day1-content.js`. After changing a text, run the generator again; it only makes new or changed lines and removes files without a line. `npm test` fails until that is done.

```sh
uv venv -p 3.12 ~/.cache/cq-voice/small
uv pip install -p ~/.cache/cq-voice/small/bin/python --torch-backend cpu pocket-tts faster-whisper soundfile "tokenizers<1"
~/.cache/cq-voice/small/bin/python tools/voice/generate.py                 # new and changed lines
~/.cache/cq-voice/small/bin/python tools/voice/generate.py --only intro-0 --force --seed 9
~/.cache/cq-voice/small/bin/python tools/voice/check.py public/voice       # word error rate per speaker
```

- Gerti, Frau Moser and Mitzi: `generate.py --engine qwen` in an environment with `qwen-tts` (about 90 seconds per line on the processor). `voices/*.wav` are the invented voices they copy, made by `design.py` from `voices.json`.
- `pitch.py`: every voice has a gender in `src/audio/voice-lines.js`; takes in the wrong pitch are thrown away and `npm test` fails on them.
- `spoken.json`: how a word is written for the model when it would mispronounce it. The text on screen stays as it is.
- `manifest.json`: text, spoken form, take and what Whisper understood, per line.
- Faster check with whisper.cpp: set `WHISPER_CLI`, `WHISPER_MODEL` and, if needed, `WHISPER_ARGS="-dev 1"` (graphics card).

English: nothing is recorded yet. `voices-en.json` has sex, figure and description for every speaker, `voices-en/gerti.wav` is the invented voice of the English Gerti (Qwen3-TTS VoiceDesign, `language='English'`, the seed in the file). The recordings will go to `public/voice/en/`, their list to `manifest-en.json`; `test/language.test.js` checks them from then on. The English Pocket TTS model is not on the PC, so all English voices need Qwen.
