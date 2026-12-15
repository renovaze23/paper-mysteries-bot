#!/bin/sh
# Render Episode 1 in three chunks (each rebuilds the scene), then assemble.
cd "$(dirname "$0")"
for r in "1 190" "191 380" "381 564"; do
  set -- $r
  python3 episode1.py 50 16 $1 $2 > out/ep1/render_$1.log 2>&1
done
python3 assemble_ep1.py > out/ep1/assemble.log 2>&1
echo ALLDONE >> out/ep1/assemble.log
