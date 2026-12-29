#!/bin/sh
# finish.sh <project-dir> <audio.wav> <final.mp4> [noendcard] : add the audio, the «تابِعنا» end card, and compress
set -e; SK="$(cd "$(dirname "$0")/.." && pwd)"; P="$(cd "$1" && pwd)"
ffmpeg -v error -y -i "$P/out/video.mp4" -i "$2" -c:v copy -c:a aac -b:a 192k -shortest "$P/out/mux.mp4"
if [ "$4" = "noendcard" ]; then cp "$P/out/mux.mp4" "$P/out/with_outro.mp4"; else sh "$SK/tools/outro/add_outro.sh" "$P/out/mux.mp4" "$P/out/with_outro.mp4"; fi
ffmpeg -v error -y -i "$P/out/with_outro.mp4" -c:v libx264 -crf 25 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart "$3"
ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$3"
