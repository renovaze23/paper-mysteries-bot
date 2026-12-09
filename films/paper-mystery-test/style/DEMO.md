# Paper Mystery Cartoon — how the demo was made

One example among many. Don't reuse its story, arc, shots, props or timings.

## Story (17.6 s)
Roanoke, 1590: a settler comes home at dusk, finds one word carved in a post, CROATOAN, realises the hundred people are gone, drops his lantern and runs into the fog. The flame dies on the last word.

## Narration (Andrew, edge-tts; per-line rate/pitch)
"So it's 1590, and this guy finally makes it back home." / "But... something feels off." / "Carved into a post, there's just one word." / "Croatoan." / "And the hundred people he left behind?" / "Gone." / "Nobody has ever found out where they went."

## Shots
1. Tracking beside the walk (happy → proud), stops at the square.
2. Low 3/4 push-in; he notices, raises the lantern (worried).
3. Insert on the post, pull back until CROATOAN reads (caption lowered).
4. Frontal reaction; he looks round (scared), shock on "Gone.": hop, hat jump, lantern flies.
5. From behind the dropped lantern: he runs past the barrels, between two houses, into the fog; the flame dies.

## Palette
Dusk: sky #1a2140 → #e0895a, fog #5d4f63, key #ff9a5c low from the west, hemi #6f78a8, fill #8d9ccc; lantern #ffb35c. Coat #41644c/#2f4b38, scarf #b5432f, skin #f2d0ae, hat #45342a, brass #c9a35a.

## Score
Pizzicato on his steps → riser (drone + tremolo) under the post → unease pulse while he looks round → stab and thump on "Gone." → comic descending pizzicato for the run → flame out, wind and crickets.

## Build
`demo/build.sh` (renders frames with the library's tools, regenerates events, mixes, masters to −14 LUFS). Narration is included as `voice_n/`; `narrate.py` regenerates it (needs the speech.platform.bing.com host).

| File | Draws / does |
|---|---|
| paper.js | every character card and the lantern |
| main.js | renderer, post, world, rig, moods, captions |
| move.js | the acted scene, shots, events, collision check |
| narrate.py / mix_move.py | voice / sound |
| check.mjs | prints obstacles and collision hits |

Render cost on software WebGL: about 0.7 s a frame at `ss=1`, about 4× that at the default `ss=2`.
