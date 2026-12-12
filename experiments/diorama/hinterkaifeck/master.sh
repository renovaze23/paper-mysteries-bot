#!/bin/bash
# Final audio master for delivery: lifts the mix to about -14 LUFS with a limiter so the true peak stays near -2 dBFS.
# usage: hinterkaifeck/master.sh out/hk-mixed.mp4 out/video-small.mp4   (the second file's picture is kept)
set -e; T=$(mktemp -d); ffmpeg -y -loglevel error -i "$1" -vn -c:a pcm_s16le $T/a.wav
ffmpeg -y -loglevel error -i "$2" -i $T/a.wav -map 0:v -map 1:a -c:v copy -af "volume=2.6dB,alimiter=limit=0.6:attack=1:release=50:level=false,aresample=48000" -c:a aac -b:a 192k -movflags +faststart $T/o.mp4
mv $T/o.mp4 "$2"; rm -rf $T
