#!/bin/bash
# submit.sh NNN : checks the folder, copies it to the repo and starts the final render on GitHub
set -e; cd /home/claude/batch; N=$1; D=$N; R=/home/claude/fanoos-studio
for f in film.js index.html audio.flac cover.jpg caption.txt meta.json; do [ -s $D/$f ] || { echo "missing $D/$f"; exit 1; }; done
node --check $D/film.js; python3 - $D <<'P'
import sys,json,re,subprocess
D=sys.argv[1]; m=json.load(open(D+'/meta.json')); f=open(D+'/film.js').read(); d=float(re.findall(r'const DUR = ([\d.]+)',f)[-1]); a=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',D+'/audio.flac'],capture_output=True,text=True).stdout)
assert abs(m['dur']-d)<.01,('meta dur != DUR',m['dur'],d); assert abs(a-d)<.05,('audio length != DUR',a,d); c=open(D+'/caption.txt').read(); assert 'تابِع فانوس 🏮 آياتٌ وقصصٌ تُرى كما تُسمع' in c,'caption ending'; assert '﴿' not in c,'use « »'
P
( flock 8; cd $R; mkdir -p reels/$N; cp $OLDPWD/$D/{film.js,index.html,audio.flac,cover.jpg,caption.txt,meta.json} reels/$N/; for f in body.js words.js head.js lines.txt; do [ -f $OLDPWD/$D/$f ] && cp $OLDPWD/$D/$f reels/$N/; done; K=$(ls requests/render-$N-* 2>/dev/null | wc -l); echo $N > requests/render-$N-$((K+1)); git add -A reels/$N requests; git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "Reel $N

Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01CHoGeo188dZughQpYDwegA"; for t in 1 2 3 4 5; do git push -q origin main 2>/tmp/perr && break; git pull -q --rebase origin main; sleep 2; done; git log -1 --format='sent %s %h' ) 8>/tmp/repo.lock
