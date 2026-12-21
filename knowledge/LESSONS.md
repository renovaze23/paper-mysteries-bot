# Paper Mysteries: production lessons (read before every new film)

The craft notes that sit beside `RETENTION.md`, which is about the audience. Each lesson below cost a re-render once.

## Review process
- Check the whole film on a 1 s contact sheet (`still.mjs … $(seq 0.3 1 DUR)`, `sheet.py --w 280`), then 0.15–0.2 s
  sheets around every impact. Single-frame glitches (black blocks, flashes) only show up on the tight sheets.
- Review with fresh eyes once the full render is running. That is when the remaining mistakes show (Molasses: a UFO-like
  roof, a milky night sheet, a black block, a rod-like leak).
- `render_chunks.mjs` workers load the film code **once, at start-up**. After a fix, either restart the run (keeping the
  finished chunks the fix doesn't touch) or move the affected `c_NNN.mp4` aside afterwards and run again.
  Frame = t × 24; chunk = frame ÷ 48.

## Look
- **Glossy materials with a studio env map turn milky at grazing angles and at night.** Lower `envMapIntensity`
  (about .1) and `sheen` at night, so the surface shows only the moon and lantern highlights.
- A plain disc or underside seen from below reads as a **flying saucer**. Debris has to tumble about its own centre,
  and its underside needs a dark, dirty material (not the shared glossy one).
- **Never let a PointLight touch a glossy surface.** The 1/d² term blows up, and the bloom or DoF passes spread it
  into a black rectangle. Keep lights held up (raised lanterns also read better).
- Hard straight highlight bars on a liquid read as **rods**. Paint liquid as several runs of varying width, with wobbly
  edges, beads at the tips, broken sheen and a feathered top edge.
- A 9:16 frame is narrow: about 27° horizontal at fov 46. Put characters on the camera's line of sight and check both
  ends of a camera move, because subjects drift out of the frame.
- Dark scenes need a motivated local light (a lantern, or a warm key on the subject), not a brighter mood.

## Sound
- **Measure voice against background per line, then per word** (render the mix again without the voice and subtract,
  then compare in the 300–4000 Hz band). Target ≥ 8 dB, and ≥ 5 dB in action.
- Duck the effects bus under the voice too (about .36), not only beds (.24) and music (.32).
- Big impacts that land **on** a key word mask it. Keep the low thump on the word, and move the mid-frequency body
  (brass stab, screech, wood crash, cymbal) to the end of the word, using `words.json`.
- Compare the band balance with the last delivered master. Phones lose everything below 150 Hz, so weight comes from
  150–400 Hz.

## Ships and the sea (Mary Celeste)
- **A sea plane with a sky env map glitters white** at a low sun and in fog. Keep roughness about .24, clearcoat .25,
  envMapIntensity about .55, and the ripple normals soft (.28), or the frame turns to snow.
- **Deckhouses block deck cameras.** Before framing a deck shot, check what lies between the lens and the subject: a
  cabin roof, a boom or a sail. An unattended boom that swings toward the camera side cuts across every shot.
- **Room sets need a real doorway** (a gap in the wall, a bright plane behind it, a light), or a "door opens" shot has
  nothing to open onto. Swing doors away from the camera.
- In a small room, a character 2.5 m from a 50° lens fills the frame. Scale them down a little or step them back, keep
  hanging props off their head, and let the camera move reveal them instead of popping them in with `visible`.
- `put()` faces a character toward the camera; turn them with its yaw argument, never by overwriting `rotation.y`.
- A short shot (under 1 s) between two voice beats feels like a glitch. Start it earlier, over the end of the
  previous line (a J-cut), so it gets at least 1.3 s.
- Storm beds (heavy sea, howling wind, rain) and string ostinatos sit right in the speech band. Give music its own
  deeper duck (about .17) for the storm, and keep the rope strain and similar mid-band squeals quiet.
- **Score every film with `SCORECARD.md` before delivery** (pass mark 80). Mary Celeste scored 73 in round 1 and 81 after
  fixes: the biggest gains came from a hook with a visual payoff (people vanishing) and from making each payoff
  readable (objects facing the camera, not edge-on).
- A group of ten in a 9:16 frame: shoot it side-on, across the deck, in two rows ~0.85 m apart. From fore or aft, the
  masts split the frame.
- A barrel's end only reads face-on: put the payoff barrels on one wall and truck the camera past it.

## Voice glitches: loudness and limiting (found on Mary Celeste after delivery)
- **Never master with ffmpeg `loudnorm` on a mix whose true peak is above the target ceiling.** It quietly switches to
  *dynamic* mode (`"normalization_type": "dynamic"`). It then rides the gain in 3 s windows with its own fast limiter,
  and the voice pumps and wobbles "sometimes". Molasses, Dead Jockey, Dancing Plague and Cadaver Synod mixes all
  measure as dynamic.
  Master inside the mix instead (`mary-celeste-1872/mixdsp.py`): one linear gain to −14 LUFS (BS.1770-4, checked against
  ffmpeg to 0.03 LU) and a look-ahead limiter at −2 dBTP. `master.sh` then only encodes.
- **Check every synthesized effect's peak** against the voice before mixing. A noise burst ×3 (the rope crack) peaked
  15× above the voice. The limiter then held the whole mix 10 dB down for 0.2 s, an audible dropout on the key word.
  Normalize transients. Look at the top peaks of the effects stem.
- Smooth every gain change in the dB domain and link the stereo channels. A per-sample peak compressor on the bus
  (4 ms attack) distorts and pumps. Keep the bus compressor gentle (≤ 1 dB on speech).
- Match each line by **speech loudness**, not peak. Peak normalization left 2 dB jumps between lines.
- Ducking: drive it from the voice envelope, start 150 ms before the first syllable, hold through pauses under 0.7 s,
  and glide in dB (40 ms down, 350 ms up). The background must not swell between lines.
- Held notes (horns, basses) must end before a key word that follows a climax, or they mask it.
- Final proof: decode the delivered mp4 and compare the speech-band level against the clean voice track. Zero 10 ms frames
  should dip more than 2 dB.
- **The edge-tts voice arrives as a 48 kbps MP3 by default.** At that rate the encoder drops whole frequency bands frame by
  frame. You can see blocky holes in a spectrogram, and the voice swirls and glitches on every s, sh and breath, all
  the way through the film. The service also streams `audio-24khz-96kbitrate-mono-mp3` (PCM, 192k and Opus are
  refused). `mary-celeste-1872/narrate.py` asks for it with a small `aiohttp` send patch. Same voice, same timing to the
  millisecond, same take (correlation 0.99), so an old film's voice can be swapped without re-rendering.
  **Always use the 96 kbps stream.**
- **Clicks in the effects read as "the voice is glitching".** Never gate noise with a hard square wave (the old sail
  flog). Never use stick-slip creaks or impulse droplets (rain, drips) under speech. Use smooth envelopes (raised sine,
  ≥ 2 ms attack) instead. As a safety net, the effects lose their top end (above ~3 kHz) while the voice speaks.
- Check for clicks with a detector, not only a level meter: 2–8 kHz energy in 2 ms frames jumping > 12 dB over its 30 ms
  median, while the voice is speaking. Target: zero. Then look at a spectrogram of the delivered mp4: the only vertical
  lines left should be the voice's own consonants.

## "The voice glitches from 0:33" (Mary Celeste, round 4)
- The user's "0.33" meant 0:33, not 0.33 s. Read time stamps as m:ss.
- The voice was clean: raw vs processed spectral flux matched, and the pitch shift added no roughness. The "glitch" was the background chopping up the words:
  - knocks every 0.17 s right over "Except nine of them": a fast tapping under a word sounds like the voice stuttering. Knocks now play only between words;
  - a 0.15 s timpani roll, 0.2 s spiccato strings and cellos under the storm lines: replaced by held tremolo with a slow 0.8 s timpani pulse;
  - square stick-slip "ropecreak" squeals (strain, wheel): now a smooth bending tone;
  - the background got 5–9 dB louder relative to the voice after 0:33 (music floor .17, loud end chords). Floor is now .12 from the storm to the end, gliding in over 0.5 s, not a hard switch;
  - st() widening with an 11 ms delay combs in mono on phones: now a 0.44 s offset.
- New check: the share of 4–20 Hz amplitude modulation in the background's speech band (300–4000 Hz) while the voice speaks. Keep it ≤0.15 in every section. It was 0.20 at 0:33–0:38 and is now 0.13.
- Also check, per section, voice vs background in the speech band: the background should stay about 13 dB under the voice for the whole film, not only in the first half.

## "Voice narration glitching" meant the CAPTIONS (Mary Celeste, round 5)
- When a user says the "voice narration" glitches, also check the on-screen narration text, not only the audio. Ask for, or look at, a screenshot first. Four rounds went into the audio before their screenshot showed the real problem.
- The bug: each word popped in at up to 1.12× its slot (an overshooting bounce), so a new word covered the word before it ("A" vanished under "ISLAND", "AN" under "EXPLOSION"). The line also used 86% of the width, so phone players that zoom slightly cut the first and last letters ("EARED").
- The fix in caption(): reserve the outline width in the layout; make the gap (.38 em) wider than the outline; the pop grows a word from .7 to exactly 1.0 with no overshoot; keep the line inside the central 72%.
- New check before every render: stills of every caption group fully shown AND at each word's pop moment, cropped to the caption band, with 5% edge guides drawn on. Look for overlaps and clipping.

## The Devil's Footprints (1855): building and checking
- **Paper-card rigs: every card's draw must call `P.begin(x, w, h)`.** cvHi() makes the canvas `res` times larger, and begin() sets the matching transform. The hound cards skipped it, so each part was drawn into the top-left corner of its own canvas, at the wrong size. The body floated above stick legs, and the head hung off to one side. Before posing a new rig in a shot, check it on its own: a debug copy of the film with a close side camera on the rig, in daylight.
- **Light paper cards from the camera's side.** A card that faces the camera with the key light behind it renders as a navy silhouette (the hounds in the wood). Move the mood's key light round to the camera's side for that set.
- **A sprite can hide a payoff.** The drain's black mouth rendered as a grey disc. It wasn't bloom, DOF or grading: the snow-puff sprite of the last print hung in front of it. Test the object in red, then switch off the puffs (`show(..., { noPuff: true })`) in the close-up.
- **Place characters with a projection, not by trial.** Project the candidate positions with the shot's own camera (a three.js PerspectiveCamera in node) and choose x/z for NDC x of −0.6 to +0.6. Four render rounds of guessing put the hunters off-frame.
- **The st() widener must not wrap.** `np.roll` by 0.437 s put the end of each bed at its start, in the right channel. Any bed with a fade-in shorter than that clicked once, 0.437 s in. The click detector caught it at 48.03 s. Use the reversed signal (`x[::-1]`) as the decorrelated copy.
- **A grain envelope on a texture is amplitude modulation.** The first snow-crunch texture multiplied band noise by a 140 Hz grain, and it fluttered in the 4–20 Hz band. Dense events (15–20 hoofprints a second) become one smooth texture whose loudness follows their density (0.45 s Hann window). Single crunches play only in pauses between words, at least 0.3 s apart.
- **Better stutter check: count background attacks inside words** (a rise of 6 dB or more within 20 ms, while a word is spoken), per stem. The windowed 4–20 Hz share also counts sounds placed correctly in pauses, so it over-reports. Target: no fx attack within 10 dB of the voice inside a word. Move the event, or soften plucked notes that land on a word (×0.55).
- **Sync a hit to the landing, then move the landing into a pause.** The NO MATCH stamp first landed on the "N" of "Nothing". The animation now starts 0.4 s before the word, and the thump plays at the landing, in the gap.
- **Very soft function words** ("The", "and", "a") can sit 2–6 dB over the background when everything else is 10 dB or more. Give the background a 6 dB dip, 0.12 s smoothed, under just those words.

## "Small details still missing" (user, after Mary Celeste): the detail audit and the QA gates
- The user saw small flaws that the scorecard never caught. The fix is a process, not a promise: `.claude/skills/paper-mysteries/SKILL.md`. Every film now passes:
  - the **detail audit** (one line per shot, eight questions: subject, characters, rigs, light, motion, text, captions, sound);
  - `films/qa/qa_audio.py`;
  - `films/qa/qa_video.py`, which works on the delivered mp4.
- Run on the old Mary Celeste mp4, the picture gate found a one-frame brightness flash at the 0:42 cut and a near-black dip at 0:45.6. The 1 s contact sheet can never show either.
- On this film, the audit found 14 flaws that the contact sheets had passed. The common causes:
  - **Overlays are never checked letter by letter:**
    - a wrong quote mark;
    - a misquoted newspaper;
    - labels clipped at the map edge, or crossed by the trail;
    - cards covering each other's labels.

    Check every overlay at 540 px, as text.
  - **The subject is blocked** by a character standing in front of it, or by a sprite or puff glowing over it.
  - **Looping motion with `%` (modulo) teleports.** Use sines or a one-way path.
  - **Small decorations land on faces** (a thought-bubble dot reads as a third eye).
  - **Control points that step backwards** (overlapping eaves) pile prints on top of each other.
- The audit costs about 20 stills. It saves a delivery with flaws.

## Devil's Footprints, final pass: what the full render showed that the stills did not
- **A light pop at the thaw cut (44.7 s).** Shot 12 blended `mood('dawn', 'thaw', ss(T.s12, T.s12 + .6, t))`: the key moved from
  [9, 2.6, −6] to [−5, 9, 6] in .6 s, and the eave shadow swept off the snow in one frame. Stills at chosen times never land on it.
  Fix: cut straight into the new light. Gate: `qa_video.py` check 5 (coherent brightness change >6 levels/frame inside a shot;
  cuts and motion are incoherent, .1-.4; a light snap is .9+).
- **"Came back terrified" with nobody terrified on screen.** The hounds crossed the frame and left before the word; the hunter
  was half out of frame; the dogs ran through him; the top third was a flat black canopy. Fix: re-staged by unprojection
  (pick NDC points for each person and the run's start and end, solve for the ground position), hounds on a 3/4 diagonal
  (flat cards must never run edge-on to the lens), camera tilted down, and a per-shot key (`wood2`) that faces the cards.
- **Placing by projection.** `node films/qa/_proj.mjs '[cx,cy,cz,tx,ty,tz,fov]' '[["name",x,y,z],...]'` prints NDC;
  `films/qa/_unproj.mjs` with `[["name",ndcX,ndcY,groundY]]` prints the world x, z. Keep people within ±0.6 and paths ending
  where the key word lands.
- **Waivers, not shrugs.** The pacing check flags card slide-ins as "flash shots". Each flag was looked at frame by frame and
  recorded in `qa_waive.json` with its reason, so the gate passes honestly and a new, real flag still fails.

## Flannan Isles (1900): what the still audit caught
- **Random per-channel colours read as confetti.** The cold ash used independent random R, G and B (`90+R()*60`, `88+R()*55`...);
  after the grade's saturation boost the grey ash came out pink, teal and yellow. Greys take ONE random value for all three
  channels (`gv, gv-3, gv-7`). Check every procedural texture in a close still, not only in the wide shot.
- **A coloured point light carries into the next shot.** The flare's red light (3000 at burst, range 160) turned the whole cliff
  and the lighthouse pink in the shot after it. Coloured practicals need a per-shot multiplier (`FLARE.g.userData.lk`) and far
  lower values (260). A light that "lingers" for story reasons gets 5% of its strength in the next shot.
- **A pier built as a free-standing box reads as a tower.** The landing slab sat 7 m out from the cliff on a full-height box,
  so the frame showed a monolith. Set structures into the rock (slab mostly in the carved shelf, the support dark and short).
- **Off-frame people in interiors.** Moore stood right of the range while the camera looked left of it, so only his hand
  showed. In 9:16 the half-width is about 13°: put the person and the prop inside ±0.6 NDC, on the same side as the look.
- **Night ships vanish.** A dark hull 70 m off on a dark sea with only portholes reads as nothing. Bring the ship in close
  (fills a third of the width) and light it (portholes and a side light).
- **The flashback exterior needs the house in shot.** MacArthur running across an empty field said nothing; running out of
  the gate along the lit house front, with the tower above, says "he left the station".
- **Sound on the word it names collides with it.** A steam whistle on "whistle", a crash on "wave" and a sting on "coat" all
  sit in the speech band. Land the effect just after the word ends (`wend()`), and pass long effects through `clear()`,
  which drops them to ~15% inside every word, so the picture still syncs and the word stays clear.
- **A short figure at the end of one line spills into the next.** The lamp figure after "dark" ran over the "the" in the next
  line. Between lines there is often under .3 s: fit the figure to the gap (2 notes, not 4).

## Flannan Isles (1900): what the final render caught
- **Overlay cards must not travel through the caption band.** Cards that slide up from the bottom cross the 74% line for
  several frames, even when they come to rest above it. Drop cards from above (or scale them in place), and check a still
  at t0 + 0.05 s, not only at rest.
- **Check the resting pile, not only each card.** A third card placed by eye covered the label of the second. Each card's
  label must stay readable once the whole pile is down.
- **Re-render only the chunks that change.** With chunked rendering, delete those chunks and run the renderer again: two
  chunks take about 9 minutes instead of 80.

## The Beast of Gévaudan (1764): what the gates and the final render caught
- **A tiny word timed on silence fails the voice check even when it is clearly heard.** TTS word boundaries put "And",
  "A" and "a" (20-50 ms) partly before the voice starts, so their RMS read -37 dB against the background. Snap each word's
  t0 to the voice onset (first 5 ms frame over -40 dB), widen words under 70 ms to 70 ms, and trim the first line's lead
  silence so the voice starts by 0.05 s (it was 0.13 s).
- **A growl under the words masks them through its harmonics, not its fundamental.** Lowering the growl's top end at 3 kHz
  did nothing; the 300-1400 Hz rasp did the masking. Under the voice, split the effects at 220 Hz (4th-order, zero-phase)
  and drop everything above by 16 dB: the beast keeps its weight. A growl that must be heard goes in the breath after the
  line ("...started again." *growl*).
- **Synthesized transients need a 2 ms ramp.** The flint click and the paws' thumps were flagged as clicks; a fade of
  1.5-2 ms on each primitive (thump, click, the crack) fixed it with no audible loss.
- **A date-range calendar named the wrong month.** The header showed the last page's month on every page, so the
  21 September to 2 December flip read "DECEMBER 1765 / 13, 24, 4". The engine now names the page on top. Check every
  page of a date range in a still, not only the first and last.
- **A generic icon reads as a bug at phone size.** "Giant wolf" and "Wolf-dog" on the round "animal" blob looked like
  beetles. The engine now has wolf, wolfdog and hyena profile icons; pick an icon that names the thing.
- **Calendars and portrait cards sit over the top third.** Faces at 40-48% of the height were covered; aim the camera
  higher (look target +0.4-0.6 m) so heads sit at 55-60%, above the caption band at 74%.
- **Render on Actions, one 2 s chunk per runner.** A 49 s film at ss=2 took 45 minutes in all (about 6.5 h on 4 local
  CPUs); a fix re-renders only its chunks ("film 16,22,23" in .github/render-request) and is spliced in by stream copy.

## Dyatlov Pass (1959)
- A glowing object at night (the tent canvas) needs emissive ~1.7 under the night mood, plus an additive halo sprite, or it reads as plain beige in close shots and vanishes in wide ones.
- A blurred "shadow of someone inside" drawn on a lit canvas read as a brown stain in every framing. A clean prop (the knife) carries the hook better: cut the shadow.
- The first framing pass of a hand-directed film missed in 12 of 22 shots: too tight, heads behind a calendar or portrait, people at the frame edge. Budget two or three still passes. When an overlay sits in the top half, keep faces between 0.55 and 0.70 of frame height.
- Three items named one after another ("socks... one shoe... bare feet" in 0.4 s) can't be cut or panned word by word. Lay them out as a vertical column and frame all three together: a column fits 9:16, a row doesn't.
- A moving box seen edge-on (the avalanche slab) shows its unlit underside as a dark bar. Lead with the powder cloud and reveal the solid only once the cloud covers it.
- Top-down desk shots: keep the camera a few cm toward the viewer of the target, or lookAt degenerates. Push the subject lower in frame when a stamp overlay lands at y 0.3.
- Partial re-render of chunks (render-request "film 22,23") turned a weak payoff shot around in ~15 min without re-rendering the film.

## Lighting upgrade (after Dyatlov)
- A sky light, AO and a grade alone barely changed the paper look: the cards stayed flat. The visible win was shading
  each card as gently rounded (its normal leaning out toward its edges) together with an edge light from the side
  opposite the key, plus less flat fill at night so the fire, lamp and lit tent light the faces. Firelight then rises up
  a face, and a tent glow wraps the side of a figure.
- GTAO's normal pass ignores alpha, so every paper cut-out would cast a rectangular AO halo. The engine swaps in a
  per-material normal material that discards cut-away pixels, and hides sprites, snow, smoke and additive glows for that pass.
- The look is opt-in (`"look": "real"`) so delivered films re-render exactly as they were.

## Mothman (Point Pleasant, 1966-67)
- A creature that has to face the camera must be posed AFTER the camera is set for the frame. Posing it in the handler before the camera moves made it face the previous shot's camera. The hand wrapper now applies the creature and faceCam for every visible rig after the handler returns.
- `after()` runs BEFORE render. Use it to tweak fog or exposure, never to restore visibility; reset visibility at the start of the next frame (`_frame`).
- Card cars need headroom. With 1.6 m rigs in a 1960s sedan, the cabin roof had to come up ~0.1 m or the heads went through it in every interior shot.
- Bridge and river shots: keep the camera over the water, never over the banks. Hilly bank terrain and the tree bumps buried three of the first bridge cameras.
- A big wing fold needs rotation order XYZ with the fold about X first; with the default order the folded wing swung its full width toward the camera.
- Word cues match by prefix: "It" matched "floored it" and "the" matched "Then". Use "It#2" or "the#2", and check the cue time in events.json.
- A window you shoot through needs a hole in the wall (build the wall from pieces around it) and the outside plane well back (z -9), or the "window" is just a lit rectangle.
- A forced-alignment fragment (an 18 ms "at" merged into "at a") can fail the word-level audio gate on silence. Stretch it to the real onset instead of lowering the effects.
- A random wing-beat train lands beats on word onsets. Pass the bed its film time so beats that fall on a word's start are played softer.
- The render can end with a couple of black frames after the end event. Check last.png: a black last frame breaks the loop. Trim in master.sh to the end event's frame.
- A camera shake at 13 Hz aliases at 24 fps into single-frame jumps that the QA reads as flashes, worst in close shots (a speedometer from 0.3 m). Use a 4-7 Hz rumble for close and interior shots.
