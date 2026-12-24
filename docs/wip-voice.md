# WIP: voice (paused 2026-12-24 for a reboot)

Remove this file once the work is finished.

## Done
- Read the game code, picked the TTS candidates, created the venvs, started the downloads. No audio generated yet, no game code changed, no model compared yet.
- `tools/voice/compare_pocket.py`: comparison script for Pocket TTS (scratch quality; it has not run successfully yet).

## Outside the repo: ~/.cache/cq-voice (moved out of the scratchpad)
- `qwen/` venv with qwen-tts, `small/` venv with pocket-tts and piper-tts, `asr/` venv with faster-whisper. Python 3.12, CPU torch. They were moved after creation: call `<venv>/bin/python` directly; if one is broken, recreate it with uv.
- `hf/` is HF_HOME for the models; about 260 MB partial download of Qwen VoiceDesign. `cmp/` and `piper/` are empty.
- Whisper for the check: `~/.cache/huggingface` (faster-whisper-medium), already complete.

## Candidates (licence tag on the Hugging Face page, checked 2026-12-24)
1. Qwen3-TTS (Apache-2.0): design one synthetic voice per speaker with `Qwen3-TTS-12Hz-1.7B-VoiceDesign`, then keep it constant over all lines by using that synthetic clip as the prompt for `Qwen3-TTS-12Hz-0.6B-Base` (or 1.7B). No real person is cloned. Favourite for quality. Speed on this CPU (Ryzen 5 3500U) is not measured and may be too slow.
2. Pocket TTS `german_24l` by Kyutai (CC BY 4.0, needs credit), library voices. The voices have their own licences: https://huggingface.co/kyutai/tts-voices. Check each one before use. First run failed with "Tokenizer has no attribute get_vocab_size"; cause not known, next idea is `tokenizers<0.22`.
3. Piper German voices (thorsten high, thorsten_emotional, kerstin): baseline. Read each MODEL_CARD for the licence first.
Rejected: F5-TTS German (CC BY-NC).

## Next
1. Finish downloads: `HF_HOME=~/.cache/cq-voice/hf uvx --from huggingface_hub hf download <model>`.
2. Compare the candidates on the two sentences in `compare_pocket.py` (Whisper WER, speed), choose.
3. Write `tools/voice/` generator: lines read from `src/story/day1-content.js`, a spoken-form table (Funkbrücke 7, Mesh-Node, Kreuzbergl, numbers, dialect), loudness normalisation, silence trim, mono files (AAC in .m4a or MP3 planned, decodes in Safari, Chrome, Firefox) to `public/voice/`.
4. Playback in `src/audio/`, tests, `tools/build-site.sh` path rewrite, `docs/assets.md`, credits.
5. Whisper check of files and of the in-game mix, WER per speaker, voice level over background.

## Findings in the code
- Lines: `DIALOGS[*].lines` and `REQUESTS.insulin.questions[*].lines` (Frau Moser). PMR phrases: `txCall` in day1.js („Hier Leitstelle. Senden Sie Ihre Meldung, kommen.“); `radio:state.text` carries them. The dispatch questions and the readback are assembled at run time (mode pmr or mesh).
- `ui.js` pages with `talk.i` in `renderLine()`, which emits nothing. Plan: a small `dialog:line {speaker, role, text}` event there; `dialog:close`, `ui:pause`, `ui:restart` and the next line stop the voice.
- `radio-sound.js` opens the hiss on every `dialog` with role mentor/dispatch; move that to the voice playback. Jakob's `blankets` and Herr Petek's `lift` come over the radio although their roles are helper/resident; `arriveBlankets` is face to face.
- `audio.unlock()` runs in `ui:start`, a click handler, so the first line can play after it.
