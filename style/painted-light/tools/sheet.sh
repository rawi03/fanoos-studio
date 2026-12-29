#!/bin/sh
# sheet.sh <project-dir> <t1> <t2> ... : build, render stills at those seconds, join them into stills/sheet.jpg
# extra query for a clean frame: NOSUB=1 sheet.sh <project> 5.2   (files are then prefixed c_)
SK="$(cd "$(dirname "$0")/.." && pwd)"; P="$(cd "$1" && pwd)"; shift; LIB="${LEMO_OPUSCAR_HOME:-$HOME/lemo-opuscar}"
sh "$SK/tools/build.sh" "$P" || exit 1
if [ -n "$NOSUB" ]; then (cd "$LIB" && node core/render/still.mjs "$P" "$@" --size 1080x1920 --q 'nosub=1' --prefix c_ 2>&1 | grep -i "error"); exit 0; fi
(cd "$LIB" && node core/render/still.mjs "$P" "$@" --size 1080x1920 2>&1 | grep -i "error")
cd "$P/stills" && python3 - "$@" <<'PY'
import sys
from PIL import Image
ts=sys.argv[1:]
im=Image.new('RGB',(len(ts)*432,768))
for i,t in enumerate(ts): im.paste(Image.open(f't_{t}.jpg').resize((432,768)),(i*432,0))
im.save('sheet.jpg',quality=88)
PY
