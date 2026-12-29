#!/bin/sh
# render.sh <project-dir> : full 1080x1920 30 fps render to out/video.mp4 (about 0.25-0.4 s per frame on two cores)
SK="$(cd "$(dirname "$0")/.." && pwd)"; P="$(cd "$1" && pwd)"; LIB="${LEMO_OPUSCAR_HOME:-$HOME/lemo-opuscar}"
sh "$SK/tools/build.sh" "$P" || exit 1
cd "$LIB" && node core/render/video.mjs "$P" --fps 30 --workers 2 --size 1080x1920 --out "$P/out/video.mp4" 2>&1 | tail -1
