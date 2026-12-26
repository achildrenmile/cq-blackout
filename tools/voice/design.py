"""Invents a voice from its description in voices.json: python tools/voice/design.py mitzi [seed]. Writes voices/<name>.wav."""
import json, sys
from pathlib import Path
import soundfile as sf, torch
from qwen_tts import Qwen3TTSModel
import hear
HERE = Path(__file__).parent; name = sys.argv[1]; v = json.loads((HERE / 'voices.json').read_text())[name]
model = Qwen3TTSModel.from_pretrained(hear.local('Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'), device_map='cpu', dtype=torch.float32)
torch.manual_seed(int(sys.argv[2]) if len(sys.argv) > 2 else v.get('seed', 2))
wav, rate = model.generate_voice_design(text=v['text'], instruct=v['made'], language='German'); sf.write(HERE / 'voices' / f'{name}.wav', wav[0], rate)
