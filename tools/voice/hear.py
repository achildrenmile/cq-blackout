"""Whisper transcript and word errors, shared by generate.py and check.py."""
import os,re,sys,subprocess
import numpy as np
from faster_whisper import WhisperModel
_m=None
def model():
    global _m
    if _m is None: _m=WhisperModel('Systran/faster-whisper-medium',device='cpu',compute_type='int8',cpu_threads=4,download_root=os.path.expanduser('~/.cache/huggingface/hub'))
    return _m
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
def hear(f): return ' '.join(s.text.strip() for s in model().transcribe(load(f),language='de',beam_size=5,condition_on_previous_text=False)[0])
NUM={'1':'eins','2':'zwei','3':'drei','7':'sieben','14':'vierzehn','20':'zwanzig','78':'achtundsiebzig'}
# Other spellings of the same spoken word, not hearing errors
SAME={'gertie':'gerti','heut':'heute','andern':'anderen','okay':'ok'}
def norm(s):
    s=s.lower().replace('ß','ss'); s=re.sub(r'\d+',lambda m:NUM.get(m[0],m[0]),s); s=re.sub(r"[-–']",' ',s); return [SAME.get(w,w) for w in re.sub(r'[^\wäöü ]','',s).split()]
def dist(a,b):
    d=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        p,d[0]=d[0],i
        for j,y in enumerate(b,1): p,d[j]=d[j],min(d[j]+1,d[j-1]+1,p+(x!=y))
    return d[-1]
