"""relisten.py <list> <out dir> : lines 'NNN start end' (seconds in the reel's sound). Each window is heard several ways and all readings are kept."""
import sys,subprocess,json,os
from faster_whisper import WhisperModel
import numpy as np
m=WhisperModel('large-v3',device='cpu',compute_type='int8',cpu_threads=os.cpu_count()); os.makedirs(sys.argv[2],exist_ok=True)
for l in open(sys.argv[1]):
    if not l.strip(): continue
    n,a,b=l.split(); a,b=float(a),float(b); x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'reels/{n}/audio.flac','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32); R={}
    for nm,p,fil in (('tight',.25,0),('wide',2.5,0),('wide_loud',2.5,1),('slow',.25,2)):
        s=max(0,a-p); y=x[int(s*16000):int((b+p)*16000)]
        if fil==1: y=np.sign(y)*np.abs(y/np.abs(y).max())**.6*.5
        if fil==2: y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar','16000','-i','-','-af','atempo=0.75','-f','f32le','-'],input=y.tobytes(),capture_output=True).stdout,np.float32)
        y=np.concatenate([np.zeros(4800,np.float32),y,np.zeros(4800,np.float32)])
        seg,_=m.transcribe(y,language='ar',word_timestamps=True,beam_size=8,condition_on_previous_text=False,no_speech_threshold=.95)
        k=.75 if fil==2 else 1
        R[nm]=' '.join(f'{w.word.strip()}[{s+(w.start-.3)*k:.1f},{w.probability:.2f}]' for g in seg for w in (g.words or []))
    open(f'{sys.argv[2]}/{n}_{a:.0f}.txt','w').write('\n'.join(f'{k}: {v}' for k,v in R.items())+'\n'); print(n,a,b,R,flush=True)
