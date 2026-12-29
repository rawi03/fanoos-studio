#!/bin/sh
# finish_reel.sh <reel dir with raw.mp4 and audio.flac> <out.mp4> <report.txt> : end card, sound, checks
set -e; D=$1; O=$2; R=$3; OUT=style/glow-line/tools/outro/outro.mp4
L=$(python3 -c "import json;print(json.load(open('$D/meta.json'))['dur'])")
ffmpeg -v error -y -i "$D/raw.mp4" -vf "scale=108:192:flags=area,format=gray" -f rawvideo /tmp/d.raw
M=$(python3 -c "print(int(min(7000, 88*8*1024*1.0/($L+3)-200)))"); PR=medium; [ $M -lt 6000 ] && PR=slow
ffmpeg -v error -y -i "$D/raw.mp4" -i "$D/audio.flac" -i $OUT -filter_complex "[0:v]fps=60,scale=out_range=tv,format=yuv420p,setsar=1,tpad=stop_mode=clone:stop_duration=0.6,settb=1/60[a];[2:v]fps=60,scale=1080:1920,format=yuv420p,setsar=1,settb=1/60[b];[a][b]xfade=transition=fade:duration=0.6:offset=$L[v];[1:a]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:$L,asetpts=PTS-STARTPTS[x];[2:a]aresample=48000,aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS[y];[x][y]concat=n=2:v=0:a=1[au]" -map '[v]' -map '[au]' -r 60 -c:v libx264 -crf 23 -maxrate ${M}k -bufsize $((M*2))k -preset $PR -pix_fmt yuv420p -color_range tv -profile:v high -c:a aac -b:a 192k -movflags +faststart "$O"
python3 - "$D" "$O" "$L" > "$R" <<'P'
import numpy as np,subprocess,sys
D,O,L=sys.argv[1:]; a=np.fromfile('/tmp/d.raw',np.uint8).reshape(-1,192,108).astype(np.float32); d=np.abs(np.diff(a,axis=0)).mean((1,2))
pops=[(round((i+1)/60,2),round(float(d[i]),2)) for i in range(2,len(d)-2) if d[i]>.45 and d[i]>1.8*max(d[i-2],d[i-1],d[i+1],d[i+2])]
g=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','8000','-f','f32le','-'],capture_output=True).stdout,np.float32)
x,y=g(D+'/audio.flac'),g(O); n=min(len(x),len(y),int(float(L)*8000)); e=lambda z:np.abs(z[:n//80*80]).reshape(-1,80).mean(1)
still=[round(i/60,1) for i in range(0,len(d)-120,60) if d[i:i+120].mean()<.06]
print('frames',len(a),'expected',round(float(L)*60)); print('jumps',pops); print('still_for_2s_at',still); print('dark',round(float(a.mean()),1)); print('audio_match',round(float(np.corrcoef(e(x),e(y))[0,1]),5)); print('length',round(len(y)/8000,1))
P
ffmpeg -v error -y -i "$D/raw.mp4" -vf "fps=24/$L,scale=216:-1,tile=12x2" -frames:v 1 -q:v 4 "${R%.txt}.jpg"
