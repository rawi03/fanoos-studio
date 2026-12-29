#!/bin/bash
# st.sh NNN t1 t2 ... : build and draw test frames -> NNN/stills/sheet.jpg      NOSUB=1 st.sh NNN t : clean frame stills/c_t.jpg
cd /home/claude/batch; D=$1; shift; PL=$(ls -d /root/.claude/skills/synced/*/fanoos-painted-light); G=/home/claude/skillpack/fanoos-glow-line/tools
if [ -f $D/head.js ]; then /home/claude/batch/slot.sh timeout 280 sh $PL/tools/sheet.sh $D "$@" 2>&1 | tail -8
else K=kit.js; grep -q bootL $D/body.js && K=listen.js; cat $K $D/body.js > $D/scene.js; /home/claude/batch/slot.sh timeout 280 sh $G/sheet.sh $D "$@" 2>&1 | tail -8; fi
