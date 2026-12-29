"""Whisper transcript and word errors, shared by generate.py and check.py."""
import os,re,sys,subprocess,tempfile
import numpy as np
_m=None
def model():
    global _m
    from faster_whisper import WhisperModel
    if _m is None: _m=WhisperModel('Systran/faster-whisper-medium',device='cpu',compute_type='int8',cpu_threads=4,download_root=os.path.expanduser('~/.cache/huggingface/hub'))
    return _m
def local(name):
    """The folder of a model that is already here, so that nothing asks the network; else its name."""
    from huggingface_hub import snapshot_download
    try: return snapshot_download(name,local_files_only=True)
    except Exception: return name
def device():
    """Where the big voice models run: the graphics card, never quietly the processor (VOICE_CPU=1 allows it). With two cards HIP_VISIBLE_DEVICES says which one.
    float32 on purpose: float16 overflows in this model, and bfloat16 is three times slower on RDNA2. MIOpen compiles anew for every length, so it stays off."""
    import torch
    if torch.cuda.is_available():
        torch.backends.cudnn.enabled=False
        return dict(device_map='cuda:0',dtype=torch.float32,attn_implementation='sdpa')
    if os.environ.get('VOICE_CPU')!='1': raise SystemExit('No graphics card in this environment. VOICE_CPU=1 allows the processor.')
    return dict(device_map='cpu',dtype=torch.float32)
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
def hear(f): return ' '.join(s.text.strip() for s in model().transcribe(load(f),language='de',beam_size=5,condition_on_previous_text=False)[0])
def hear_all(files):
    """All files at once with whisper.cpp when WHISPER_CLI and WHISPER_MODEL are set (much faster), else one by one."""
    cli=os.environ.get('WHISPER_CLI')
    if not cli: return [hear(f) for f in files]
    with tempfile.TemporaryDirectory() as tmp:
        wavs=[f'{tmp}/{i}.wav' for i in range(len(files))]
        for f,w in zip(files,wavs): subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000',w],check=True)
        subprocess.run([cli,'-m',os.environ['WHISPER_MODEL'],*os.environ.get('WHISPER_ARGS','').split(),'-l','de','-nt','-np','-otxt',*wavs],check=True,capture_output=True)
        return [' '.join(open(w+'.txt').read().split()) for w in wavs]
NUM={'6':'sechs','11':'elf','13':'dreizehn','39':'neununddreissig','12':'zwölf','15':'fünfzehn','17':'siebzehn','18':'achtzehn','29':'neunundzwanzig','34':'vierunddreissig','42':'zweiundvierzig','74':'vierundsiebzig','81':'einundachtzig','8':'acht','40':'vierzig','1':'eins','2':'zwei','3':'drei','7':'sieben','14':'vierzehn','20':'zwanzig','73':'dreiundsiebzig','78':'achtundsiebzig','80':'achtzig','10':'zehn','5':'fünf','4':'vier','9':'neun','0':'null','59':'fünf neun','57':'fünf sieben','43':'vier drei','41':'einundvierzig'}
# The same word for the listener: Whisper writes colloquial forms (hab, heut) in full
SAME={'oskar':'oscar','eko':'echo','maik':'mike','alpha':'alfa','whisky':'whiskey','fox':'foxtrot','juliet':'juliett','gertie':'gerti','heut':'heute','andern':'anderen','okay':'ok','note':'node','notes':'nodes','naut':'node','grad':'gerade','heraussen':'heraus','walner':'wallner','traudel':'traudl','walners':'wallners','kreuzbergel':'kogel','sonnenwendhof':'sonnwendhof','nico':'niko','wär':'wäre','wollt':'wollte','hätt':'hätte','s':'es',**{w:w+'e' for w in 'hab stell stehl nehm trau steck fang seh erreich geb hör steh red pass schau geh wart bleib fahr sag versteh zähl melk heiss vergess häng lass mach leg merk les bring zieh kenn glaub schalt meld halt lauf klopf brauch hol komm schick'.split()}}
def norm(s):
    s=s.lower().replace('ß','ss'); s=re.sub(r'(\d),(\d+) meter',r'\1 meter \2',s); s=re.sub(r'(\d)[,:.-](?=\d)',r'\1 ',s); s=re.sub(r'\d+',lambda m:NUM.get(m[0],m[0]),s); s=re.sub(r"[-–']",' ',s); s=s.replace('xray','x ray').replace('ex ray','x ray').replace('fox trot','foxtrot').replace('notstrom umschalter','notstromumschalter').replace('gut machen','gutmachen').replace('kaputt gehen','kaputtgehen').replace('weiter gesagt','weitergesagt').replace('na ja','naja'); return [SAME.get(w,w) for w in re.sub(r'[^\wäöü ]','',s).split()]
def dist(a,b):
    d=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        p,d[0]=d[0],i
        for j,y in enumerate(b,1): p,d[j]=d[j],min(d[j]+1,d[j-1]+1,p+(x!=y))
    return d[-1]
