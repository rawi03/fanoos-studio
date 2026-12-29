"""verify_audio.py <final.mp4> <source.wav|mp4> <source_start_s> <source_end_s> : compare the delivered audio with the source"""
import sys, subprocess, numpy as np
sr = 48000
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'], capture_output=True).stdout, dtype=np.int16).astype(np.float32) / 32768
fin = load(sys.argv[1]); src = load(sys.argv[2])[int(float(sys.argv[3]) * sr):int(float(sys.argv[4]) * sr)]
env = lambda x: np.array([np.sqrt(np.mean(x[i:i + 480] ** 2)) for i in range(0, len(x) - 480, 480)])
a = env(fin[:len(src)]); b = env(src); m = min(len(a), len(b))
print('envelope correlation %.4f (should be above 0.99)' % np.corrcoef(a[:m], b[:m])[0, 1])
db = lambda x, t0, t1: ' '.join('%.0f' % (20 * np.log10(np.sqrt(np.mean(x[i:i + 1920] ** 2)) + 1e-9)) for i in range(int(t0 * sr), int(t1 * sr) - 1920, 1920))
L = len(src) / sr
print('final  start:', db(fin, 0, .6)); print('source start:', db(src, 0, .6))
print('final  end  :', db(fin, L - 1.2, L)); print('source end  :', db(src, L - 1.2, L))
