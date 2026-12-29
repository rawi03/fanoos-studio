"""env.py NNN : prints const ENV (loudness curve, 20 values a second) of NNN/audio.wav for listen.js"""
import sys,subprocess,numpy as np
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'/home/claude/batch/{sys.argv[1]}/audio.wav','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
e=np.array([np.sqrt(np.mean(x[i:i+800]**2)+1e-12) for i in range(0,len(x)-799,800)]); e=np.convolve(e,np.hanning(9)/np.hanning(9).sum(),'same'); e=np.clip((e/np.percentile(e,96))**.7,0,1); print('const ENV = ['+','.join(f'{v:.2f}' for v in e)+'];')
