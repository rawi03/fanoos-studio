"""audio_check.py <recording.mp4|wav> : the numbers the audio checklist needs, before any scene is built.
Prints: runs of exact digital zero (scroll gaps), a loudness profile, the first voiced moment and how it rises,
how the recording ends, and whether the audio after the last gap is the reel looping back to its start."""
import sys, subprocess, numpy as np
f = sys.argv[1]; sr = 48000
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'], capture_output=True).stdout, dtype=np.int16).astype(np.float32) / 32768
db = lambda s: 20 * np.log10(np.sqrt(np.mean(s ** 2)) + 1e-9)
print('length %.3f s' % (len(x) / sr))
z = (x == 0).astype(int); d = np.diff(np.concatenate([[0], z, [0]])); runs = [(a / sr, b / sr) for a, b in zip(np.where(d == 1)[0], np.where(d == -1)[0]) if b - a > sr * .04]
for a, b in runs: print('zero run %.3f - %.3f' % (a, b))
n = sr // 4; E = [db(x[i:i + n]) for i in range(0, len(x) - n, n)]
print('loudness per 0.25 s (dB):')
for i in range(0, len(E), 12): print('%6.1f ' % (i * .25) + ' '.join('%4.0f' % v for v in E[i:i + 12]))
def prof(a, b, st=.01): m = int(sr * st); return ' '.join('%.0f' % db(x[i:i + m]) for i in range(int(max(0, a) * sr), int(min(len(x) / sr, b) * sr) - m, m))
start = runs[0][1] if runs and runs[0][0] < .05 else 0.0
print('start (10 ms steps from %.3f): %s' % (start, prof(start - .02, start + .4)))
ends = [a for a, b in runs if a > start + 2]
if ends:
    e = ends[-1]; print('end   (20 ms steps to %.3f): %s' % (e, prof(e - .9, e + .02, .02)))
    after = [b for a, b in runs if abs(a - e) < 1e-6][0]
    if after < len(x) / sr - .5:
        env = lambda a, b: np.array([np.sqrt(np.mean(x[i:i + 240] ** 2)) for i in range(int(a * sr), int(b * sr) - 240, 240)])
        L = min(1.2, len(x) / sr - after - .05); A = env(after, after + L); best = (0, 0)
        for off in np.arange(max(0, start - .3), start + 3, .005):
            B = env(off, off + L)
            if len(B) >= len(A):
                c = np.corrcoef(A, B[:len(A)])[0, 1]
                if c > best[0]: best = (c, off)
        print('audio after the last gap matches the audio at %.3f s (correlation %.2f): above about 0.85 means the reel looped, so the whole reel is in the recording' % (best[1], best[0]))
else: print('no closing gap found: check by hand whether the recording stops while the reel is still playing')
print('READ: a clean start rises from silence; a complete last word drops by ~8 dB or more into echo before the end; a hard stop at full level means the last word is cut in the source.')
