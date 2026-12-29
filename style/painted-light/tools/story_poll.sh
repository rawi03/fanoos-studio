#!/bin/sh
# story_poll.sh <top.mp4> <top_seconds> <top_label> <bottom.mp4> <bottom_seconds> <bottom_label> <out.mp4> [title]
# «المقطع القادم» poll story: the top reel plays first, then the bottom one; the one not playing is dimmed.
# Cut each at a natural pause after a complete ayah (seconds from the start of that reel). The middle is left free for the poll sticker.
set -e; SK="$(cd "$(dirname "$0")/.." && pwd)"; A="$1"; TA="$2"; LA="$3"; B="$4"; TB="$5"; LB="$6"; OUT="$7"; TITLE="${8:-المقطع القادم}"
W="$(mktemp -d)"; python3 "$SK/tools/story_overlay.py" "$W/overlay.png" "$TITLE" "$LA" "$LB"
TOT=$(python3 -c "print($TA+$TB)"); FA=$(python3 -c "print($TA-0.45)"); FB=$(python3 -c "print($TB-0.4)")
ffmpeg -v error -y -i "$A" -i "$B" -loop 1 -i "$W/overlay.png" -filter_complex "
[0:v]trim=0:$TA,setpts=PTS-STARTPTS,crop=1080:1560:0:180,split[ta][tb];[tb]scale=1080:780,boxblur=24:2,eq=brightness=-0.22[tbg];[ta]scale=540:780[tfg];[tbg][tfg]overlay=270:0,tpad=stop_mode=clone:stop_duration=$TB,drawbox=x=0:y=0:w=1080:h=780:color=black@0.6:t=fill:enable='gte(t,$TA)'[top];
[1:v]trim=0:$TB,setpts=PTS-STARTPTS,crop=1080:1560:0:180,split[ba][bb];[bb]scale=1080:780,boxblur=24:2,eq=brightness=-0.22[bbg];[ba]scale=540:780[bfg];[bbg][bfg]overlay=270:0,tpad=start_mode=clone:start_duration=$TA,drawbox=x=0:y=0:w=1080:h=780:color=black@0.6:t=fill:enable='lt(t,$TA)'[bot];
color=c=0x0b0a12:s=1080x1920:r=30:d=$TOT[bg];[bg][top]overlay=0:286[v1];[v1][bot]overlay=0:1090[v2];[v2][2:v]overlay=0:0:shortest=0[v];
[0:a]atrim=0:$TA,asetpts=PTS-STARTPTS,afade=t=out:st=$FA:d=0.45[a0];[1:a]atrim=0:$TB,asetpts=PTS-STARTPTS,afade=t=out:st=$FB:d=0.4[a1];[a0][a1]concat=n=2:v=0:a=1[a]" -map "[v]" -map "[a]" -t "$TOT" -r 30 -c:v libx264 -crf 23 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart "$OUT"
rm -rf "$W"; ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT"
