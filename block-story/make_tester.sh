#!/bin/sh
# Assemble tester frames + sound into tester.mp4 (1080x1920, 24 fps)
cd "$(dirname "$0")"
ffmpeg -y -loglevel error -framerate 24 -i out/tester/f%04d.png \
  -i sfx/amb.mp3 -i sfx/steps.mp3 -i sfx/whoosh.mp3 -i sfx/land.mp3 \
  -filter_complex "[0:v]scale=1080:1920:flags=lanczos,format=yuv420p[v];\
[1:a]atrim=0:4.67,afade=t=in:d=0.3,afade=t=out:st=4.3:d=0.37,volume=0.5[a1];\
[2:a]atrim=0:2.6,afade=t=out:st=2.0:d=0.5,volume=0.9[a2];\
[3:a]adelay=3480|3480,volume=0.8[a3];\
[4:a]adelay=4210|4210,volume=1.2[a4];\
[a1][a2][a3][a4]amix=inputs=4:normalize=0,atrim=0:4.67,loudnorm=I=-14:TP=-1.5[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -crf 17 -preset slow -c:a aac -b:a 192k -shortest tester.mp4
echo built tester.mp4
