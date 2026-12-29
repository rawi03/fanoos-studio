#!/bin/sh
# render.sh <project dir>: 60 frames a second -> raw.mp4 (about 5 minutes for 25 s)
T=$(cd "$(dirname "$0")" && pwd); D=$(cd "$1" && pwd); sh $T/build.sh "$D" || exit 1; cd ${LEMO_OPUSCAR_HOME:-$HOME/lemo-opuscar} && node core/render/video.mjs "$D" --fps 60 --workers 2 --size 1080x1920 --out "$D/raw.mp4"
