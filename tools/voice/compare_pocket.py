import time, sys, soundfile as sf, numpy as np
from pocket_tts import TTSModel
T=["Funkbrücke sieben von Funkbrücke eins. Servus, hörst mich? Ich bin die Gerti.","Im Leuchtturm steht eine kleine Box mit Antenne, ein Mesch-Noud. Der gibt Textnachrichten weiter, von einem Gerät zum nächsten."]
t=time.time(); m=TTSModel.load_model(language="german_24l"); print('load',time.time()-t,flush=True)
for v in ['juergen','vera','anna','jane','fantine','george','peter_yearsley','stuart_bell','caro_davy','charles']:
    st=m.get_state_for_audio_prompt(v)
    for i,x in enumerate(T):
        t=time.time(); a=m.generate_audio(st,x).numpy(); sf.write(f'cmp/pocket_{v}_{i}.wav',a,m.sample_rate); print(v,i,len(a)/m.sample_rate,round(time.time()-t,1),flush=True)
