#!/bin/sh
# Mux out/video.mp4 with out/mix.wav, two-pass loudnorm to -14 LUFS, deliver molasses-flood-1919.mp4
cd "$(dirname "$0")"
J=$(ffmpeg -hide_banner -nostats -i out/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
AF="loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000"
ffmpeg -y -hide_banner -loglevel error -i out/video.mp4 -i out/mix.wav -map 0:v -map 1:a -af "$AF" \
  -c:v libx264 -preset slow -crf 18 -maxrate 20M -bufsize 40M -pix_fmt yuv420p -c:a aac -b:a 256k -movflags +faststart -shortest molasses-flood-1919.mp4
ffmpeg -hide_banner -nostats -i molasses-flood-1919.mp4 -af ebur128=peak=true -f null - 2>&1 | tail -12
ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate -of compact molasses-flood-1919.mp4
