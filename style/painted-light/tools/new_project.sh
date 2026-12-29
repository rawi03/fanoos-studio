#!/bin/sh
# new_project.sh <project-dir> : start an empty reel project with the engine files in place
set -e; SK="$(cd "$(dirname "$0")/.." && pwd)"; P="$1"; [ -n "$P" ] || { echo "usage: new_project.sh <dir>"; exit 1; }
mkdir -p "$P/stills" "$P/out"; cp -r "$SK/engine/index.html" "$SK/engine/fonts" "$SK/engine/char.js" "$P/"
cp "$SK/engine/helpers.js" "$SK/engine/props.js" "$SK/engine/room.js" "$P/"
[ -f "$P/head.js" ] || printf '%s\n' "// write DUR, HOOK, BIG, CAP_Y, CREDIT, SRC and CUES here (see SKILL.md)" > "$P/head.js"
[ -f "$P/body.js" ] || printf '%s\n' "// scenes, SHOTS and GRADES go here (see SKILL.md and examples/)" > "$P/body.js"
[ -f "$P/parts.txt" ] || printf '%s\n' "props.js room.js body.js" > "$P/parts.txt"
echo "project ready at $P  (parts.txt lists the files joined after head.js + helpers.js)"
