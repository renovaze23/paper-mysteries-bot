#!/bin/sh
# Wait for the main render, re-render shot F (385-444) with the fixed camera, then re-assemble.
cd "$(dirname "$0")"
while pgrep -f render_ep1.sh >/dev/null; do sleep 30; done
python3 episode1.py 50 16 385 444 > out/ep1/render_F.log 2>&1
python3 assemble_ep1.py > out/ep1/assemble2.log 2>&1
echo ALLDONE2 >> out/ep1/assemble2.log
