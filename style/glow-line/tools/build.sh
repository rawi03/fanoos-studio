#!/bin/sh
# build.sh <project dir with words.js and scene.js> -> film.js
SK=$(cd "$(dirname "$0")/.." && pwd); D=$(cd "$1" && pwd); mkdir -p "$D/stills"; [ -d "$D/fonts" ] || cp -r $SK/engine/fonts "$D/"; cp $SK/engine/index.html "$D/"; cat $SK/engine/engine.js "$D/words.js" "$D/scene.js" > "$D/film.js" && node --check "$D/film.js"
