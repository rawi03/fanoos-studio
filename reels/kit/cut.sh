#!/bin/bash
# cut.sh NNN start end DUR : audio.wav + audio.flac for the reel; prints the level (dB) at both ends. end = "" -> to the end of the clip
cd /home/claude/batch; N=$1; S=$2; E=$3; D=$4; mkdir -p $N; F=$(ls "/home/claude/clips100/raw/Quran Recordings/"$N* "/home/claude/clips100/raw/Quran Recordings/"$((10#$N))\ -* "/home/claude/clips100/raw/Quran Recordings/"$(printf %02d $((10#$N)))\ -* 2>/dev/null | head -1)
T=""; [ -n "$E" ] && T="-to $E"; ffmpeg -v error -y -ss $S $T -i "$F" -af "afade=t=in:d=0.01,apad=whole_dur=$D" -t $D -ac 1 -ar 48000 $N/audio.wav && ffmpeg -v error -y -i $N/audio.wav $N/audio.flac
python3 - "$F" $S "$E" <<'P'
import sys,subprocess,numpy as np
F,S,E=sys.argv[1:]; S=float(S); x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',F,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32); L=len(x)/16000; E=float(E) if E else L
db=lambda a,b:[int(20*np.log10(np.sqrt(np.mean(x[max(0,int(t*16000)):int((t+.05)*16000)+1]**2)+1e-10))) for t in np.arange(max(0,a),min(L,b)-.05,.05)]
print(F[-60:],'length',round(L,2)); print('before/after start',db(S-.5,S),'|',db(S,S+.5)); print('before/after end',db(E-.8,E),'|',db(E,E+.4))
P
