#!/bin/sh
# Mux out/video.mp4 with out/mix.wav and deliver mothman-1966.mp4.
# mix.py already masters the mix (-14 LUFS, true peak -2 dBTP, one linear gain plus a gentle look-ahead limiter),
# so the audio is only encoded here: no loudnorm, whose dynamic mode rides the gain and makes the voice pump.
cd "$(dirname "$0")"
# the render's last 2 frames (after the end event, 51.04 s) are black: stop at frame 1225 so the loop lands on the hook
ffmpeg -y -hide_banner -loglevel error -i out/video.mp4 -i out/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart -t 51.0417 -frames:v 1225 mothman-1966.mp4
ffmpeg -hide_banner -nostats -i mothman-1966.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:|LRA:" | tail -3
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,sample_rate -of compact mothman-1966.mp4
