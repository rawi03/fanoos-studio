#!/bin/sh
# build.sh <project-dir> : head.js + helpers.js + the files in parts.txt -> film.js, then a syntax check
set -e; SK="$(cd "$(dirname "$0")/.." && pwd)"; P="$(cd "$1" && pwd)"; cd "$P"
cat head.js helpers.js $(cat parts.txt) > reel.js
cat "$SK/engine/engine-head.js" char.js reel.js "$SK/engine/engine-tail.js" > film.js
node --check film.js
