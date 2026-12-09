#!/bin/sh
# Rebuild the demo film: frames -> events -> sound -> master. Run from anywhere.
#   LIB=/path/to/lemo-opuscar OUT=/tmp/pm sh build.sh        (SS=1 for a fast low-quality pass)
set -e
LIB=${LIB:-$HOME/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
OUT=${OUT:-$HOME/paper-mystery-build}; mkdir -p "$OUT"
SS=${SS:-2}
cd "$LIB"
node core/render/video.mjs "$HERE" --size 1080x1920 --q "m=move&ss=$SS" --out "$OUT/move.mp4"
node core/render/events.mjs "$HERE" --q 'm=move&ss=1' --out "$OUT/events_move.json"
LIB="$LIB" OUT="$OUT" "$LIB/.venv/bin/python" "$HERE/mix_move.py"
M=$(ffmpeg -hide_banner -i "$OUT/mix_move.wav" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$M" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -v error -y -i "$OUT/move.mp4" -i "$OUT/mix_move.wav" \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" \
  -vf "noise=alls=3:allf=t" -c:v libx264 -crf 18 -maxrate 20M -bufsize 40M -preset slow -pix_fmt yuv420p -c:a aac -b:a 256k -shortest -movflags +faststart "$OUT/paper-mystery-demo.mp4"
echo "done: $OUT/paper-mystery-demo.mp4"
