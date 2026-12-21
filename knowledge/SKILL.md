---
name: paper-mysteries
description: Produce a Paper Mysteries YouTube Short (9:16, paper cut-out cartoon, narrated history mystery, 45-55 s) from topic to delivered mp4 plus upload sheet, with hard quality gates so no small detail slips through. Use for every new Paper Mysteries film and for fixing or re-delivering an old one.
---

# Paper Mysteries: from topic to a finished Short, with nothing left to chance

The user's standing rules, which every film follows:
- Retention first.
- No title text at the top of the frame.
- Captions fixed at 74% of the height.
- Never stop for approval: build straight through to the finished mp4.
- Take time over every detail.
- Write what went wrong into `films/LESSONS.md`.
- Score the film on `films/SCORECARD.md` and deliver only at 80 or more.

Read before starting: `films/RETENTION.md`, `films/LESSONS.md` (all of it: every section is a mistake that already reached
the user once), `films/SCORECARD.md`. Copy the latest finished film as the starting code (`films/<last>/`); keep its
fixed `caption()`, `mixdsp.py`, `narrate.py` (96 kbps edge-tts), `render_chunks.mjs`, `master.sh`.

## 1. Story and voice
1. `TREATMENT.md`:
   - facts checked against two sources, with what is legend marked as "one story says";
   - three structures, and the chosen one;
   - 13 or so lines, about 47 s.
   - Line 1 is the strangest fact; the date and place go in line 2.
   - The last line is a question to the viewer.
2. Voice: `narrate.py` (en-US-AndrewMultilingualNeural, 96 kbps, `ONLY=l3` to redo one line), `DISPLAY` for numbers.
   Listen through the speech check; re-voice any line with a slurred or clipped word.

## 2. Picture
- Build the world, cast and shot list. Frame 0 is the mystery itself, already moving, with a sound hit.
- Check every new rig (person, animal, prop) **on its own** before posing it in a shot. Use a close side camera in
  daylight in a scratch copy of the film (`films/_test`, deleted afterwards). Look for parts floating, parts at the
  wrong size, missing `P.begin()`.
- Place characters by projecting with the shot's camera (three.js in node: NDC x between −0.6 and 0.6), never by guessing.
- Light cards from the camera side. A silhouette must be a choice.
- **Realistic light is the standard: put `"look": "real"` in film.json** (engine/core.js, LOOK). It turns on:
  - sky light from the mood's own sky in place of most of the flat fill;
  - ground-contact and crevice shadows (GTAO, honouring each card's cut-out);
  - cards shaded as gently rounded, so light falls off across a face and a body;
  - an edge light from the side opposite the key;
  - weaker flat light at night so practicals rule;
  - a grade with cool shadows, warm highlights and fine grain.
  Then **motivate the light**: at night every face is lit by something in the scene (a fire, a lamp, a lit tent, a window),
  so place a practical PointLight near it (decay 2, warm), not a key from nowhere. Check A/B stills against the flat look
  once per new set.
- Stills: `node core/render/still.mjs films/<f> <t...> --size 270x480 --out DIR --prefix x_` (times space-separated),
  `core/render/sheet.py` to tile them.
  - **Check at 540x960 and crop the subject**: a 270 px sheet hides broken rigs.

## 3. The detail audit (do it on stills before the render, and again on the final mp4)
For **every shot**, write one line in `out/qa/AUDIT.md`. The shot fails if any answer is no:
1. **Subject:**
   - Is the subject whole, in frame, unblocked, and readable on a phone at 270 px width?
   - Is the payoff object (print, hole, shadow, card) clearly visible?
   - Is any sprite, particle or puff in front of it?
2. **Characters:**
   - Do they breathe or sway?
   - Do their eyes look at what they react to, and do their faces change on the key word?
   - Are their feet on the ground?
   - Is anyone cut by the frame edge in a non-close shot? Place people and paths by projection (NDC x within ±0.6 in 9:16),
     not by trial renders: see `node films/qa/_proj.mjs` and `films/qa/_unproj.mjs`.
   - Does the payoff action still fill the frame **on its key word** (e.g. the hounds on "terrified"), not leave just before it?
   - Do moving characters pass through each other or through props?
   - Do characters who speak or shout move their mouths?
3. **Rigs:** at 4 fps through any motion, is every part attached (legs, heads, tails, hats, props)?
4. **Light and continuity:**
   - Are the time of day, clothes, props and positions the same as in the shots before and after?
   - Is the subject lit? Flat paper cards (hounds, signs, cut-out props) are lit only when the key faces their card:
     after re-aiming a shot, check that each card's normal points at the key (dot > 0), or give the shot its own mood preset.
   - Never blend two moods with different key positions across a cut (`mood(a, b, ss(t0, t0 + .6, t))`): the sun swings
     and a shadow sweeps the set in one frame. Change mood **at** the cut (`mood(b, b, 0)`), or over 2 s+ with the key fixed.
   - Is there a dead area: a third of the frame of flat black (canopy, night sky, unlit wall)? Tilt down or light it.
   - Does a coloured practical (flare, fire, lamp) spill into the next shot? Give it a per-shot multiplier; keep at most 5%.
   - Do procedural greys stay grey in a close still? One random value for R, G and B, never three, or the grade turns them to confetti.
   - Is every built structure set into the land, not standing free as a tower or pillar?
5. **Motion:**
   - Is there a cut or a real camera or subject change at least every 3.5 s?
   - Is there any pop or flash, any object appearing or vanishing mid-shot, or any one-frame flash at a cut?
6. **Text:** are the overlays (newspaper, map, cards) spelled right and factually right, inside the central 90%, and readable? Do they enter and rest clear of the caption band at 74% (drop cards from above, not up through the captions), and does every label stay readable once the whole pile is down?
7. **Captions:**
   - Look at every word at its pop moment and at the full line.
   - Is there any overlap?
   - Is the line inside the 5% guides?
   - Does it cover a face or the subject?
8. **Sound:**
   - Does every visible action have a sound, placed in a pause unless it is the beat itself?
   - Does every sound have a cause on screen or belong to the place?

## 4. Sound
- `mix.py`: the score on the sampler (one key and one motif for the whole film), synthesized beds, effects from `events.json`
  (`node core/render/events.mjs films/<f>` after any timing change), voice through `voice_chain`, ducking, the master to −14 LUFS.
- Sharp sounds (taps, crunches, drips, ticks, slaps) go **between words** (use `inword(t)`), or at most 0.55× when the
  word is the beat. Dense events become one smooth texture. There is no np.roll widening (it leaves a seam), and every sound ends on a fade.
- An effect named by the word ("whistle", "wave", "coat") lands just **after** that word (`wend()`); long effects pass through
  `clear(x, t0)` (down to about 15% inside every word) so the picture keeps its sync and the word stays clear.
- **Audio gate:** run `DUMP=1 .venv/bin/python mix.py`, then `.venv/bin/python films/qa/qa_audio.py films/<f>`. It must print
  `AUDIO GATE PASS`:
  - every word is 8 dB or more over the background;
  - no effect attack lands on a word;
  - no clicks in any stem or channel;
  - −14 ±0.5 LUFS and a true peak of −1.5 dBTP or lower.

## 5. Render and deliver
1. Before rendering, move old chunks aside, because render_chunks reuses whatever it finds.
2. Render: `node films/<f>/render_chunks.mjs --workers 3 --q 'ss=2'`.
   - After a fix, delete only the chunks it touches (chunk i covers i×2 s to (i+1)×2 s) and run the render again.
3. Mux: `sh films/<f>/master.sh`.
4. **Picture gate:** `.venv/bin/python films/qa/qa_video.py films/<f> films/<f>/<f>.mp4`. It must print `PICTURE GATE PASS`:
   - format;
   - no black runs;
   - no one-frame flashes;
   - pacing (a "flash shot" under 0.6 s is often a card sliding in, but it was also how the thaw light pop showed up: look);
   - no light pop inside a shot (the whole frame brightening or darkening at once, more than 6 levels in one frame).

   Every FAIL flag gets a frame-by-frame look (the frames either side, at the flagged frame numbers). A flag that is designed
   motion (a card slapping in, a bubble popping, a pan off a bright bank) goes in `films/<f>/qa_waive.json` with its check
   number, time and the reason you saw; anything else is a defect and gets fixed. Never waive without looking.
5. Then **open and look at every sheet it writes**:
   - `first.png` is the thumbnail. Is it striking?
   - `last.png`;
   - `sheet_1s.jpg`;
   - `cuts.jpg`;
   - `captions_*.jpg`.

   Redo the detail audit on these frames.
6. Score in `SCORE.md` against `films/SCORECARD.md`, honestly. Under 80, fix the lowest areas and render again.
7. Write `METADATA.md`:
   - a title under 60 characters, with an emoji and #shorts, that opens a curiosity gap;
   - a description with hashtags woven into the sentences;
   - tags: topic tags first, then the channel set;
   - category: Education;
   - a pinned comment that adds one checked fact and asks for theories.
8. Add what went wrong and how you caught it to `films/LESSONS.md`. If a check could have caught it, add the check to this skill.
9. Deliver:
   - send the mp4 with SendUserFile;
   - paste the title, description, tags, category and pinned comment in the chat;
   - give the score.

Never deliver with a gate at FAIL or an audit line with a "no". Fix it, or say plainly what is left and why.
