# What we learned from the blocky-3d-story-video skill

Source: "Roblox Animation.zip" (Google Drive, Nov 2026), installed whole at `.claude/skills/blocky-3d-story-video/`.
That skill makes 2-minute narrated story shorts with blocky toy avatars (Three.js + Remotion, no AI image/video).
It is a different series from Paper Mysteries, but its production craft was measured carefully. This page keeps
what transfers, marks what conflicts with our own rules, and records its numbers so we can compare.

**Our rules win.** Where this page and `SKILL.md`, `RETENTION.md`, `LESSONS.md` or `SCORECARD.md` disagree, follow
ours. Conflicts are listed at the bottom.

---

## 1. The self-improving loop (the biggest idea worth copying)
- One persistent **lessons file**, read before every stage. Each lesson **names a file, field or number plus the
  evidence**, newest first, at most 5 new per film. When a lesson becomes a default in the code, move it to a
  "Built in" section. Delete lessons that proved wrong and say so.
- Every film gets a **report** with: final score, the measured table, a visual rubric with one sentence of evidence
  per item, and "What to change next time" (≤ 5 concrete items).
- Score = **70 % measured statistics + 30 % visual review**. The measured part compares the film against a *target
  profile* of a reference video (histograms of brightness, saturation, hue; edge density; shot lengths; frame-to-frame
  change; caption placement; the dead stop at the end; narration pace; the bright-to-dark arc).
  Weights: colour 25, pacing 15, camera 15, detail 10, captions 10, narration 10, arc 10, sound 5.
- **"A high measured score with a poor visual score means the numbers are being gamed. Trust the sheet."**
- **Fresh-eyes review:** give a sub-agent only the paths of the contact sheet, the target sheet and the rubric,
  nothing about what you expect it to find. Ask for a score per item with evidence, and the 3 changes that would help most.
- Reviewer scores vary ~4 points between runs on similar pictures: never read a 2-point change as real; compare item by item.
- Its score history: 74.4 → 76.6 → 75.3. The big jump in "camera" (48 → 78) and "detail" (50 → 75) came from
  defaults built into the generator, not from per-film fixes.

**For us:** `LESSONS-auto.md` is our lessons file, `SCORECARD.md` our rubric. Worth adding: (a) the "Built in"
section and the "name the number + evidence" rule; (b) a measured target profile from our best Short (Setagaya v2,
93) so `qa_video.py` can score style drift numerically, not only pass/fail gates.

## 2. Measured pacing of a viral story short (reference: 3.5–26 M view samples)
| Measure | Value |
|---|---|
| Narration pace incl. pauses | 188 words/min (~3 words per second of video) |
| Pace while speaking | 243 words/min |
| Median pause between sentences | 0.36 s (longest ~1 s) |
| Cuts | 35–40 per minute; mean shot 1.46–1.65 s, median 1.43 s, range 0.4–3.1 s |
| Cut placement | first word of nearly every sentence; extra cuts on clause starts and punchline words |
| Fast sections (rules, reveals) | 0.4–1 s per shot |
| Big event | 2–3 s per shot, energy from effects and shake inside the shot |
| Transitions | only hard cut and whip pan. No fades, no dissolves |
| Ending | voice and music stop dead on the last word, picture holds ~1 s silent |

**For us:** our RETENTION.md says a cut every 1.5–3 s; the viral samples cut faster (median 1.43 s). Worth testing
a tighter cut rate on fast beats. Our 0.2 s line gaps are already tighter than their 0.36 s.

## 3. Pauses: the usual fault of generated voices
- TTS voices speak at the right speed but pause too long (measured: 0.52 s median → 168 wpm overall instead of 188).
- Fix without touching speech: `.claude/skills/blocky-3d-story-video/template/scripts/tighten_pauses.py in.wav words.json out.wav --target 0.36`.
  It finds the truly silent stretch in each gap (< −50 dB, 5 ms frames), removes part of it from the middle, keeps
  ≥ 70 ms of silence each side and cross-fades cuts over 8 ms. Re-align afterwards.
- **For us:** a ready tool if an edge-tts line set ever leaves gaps longer than our 0.2 s target.

## 4. Story shape that keeps viewers (measured on 8 viral "world story" scripts)
The parts and where they start (as % of words): premise 0 % → how it works 2–6 % → the one rule 3–17 % → odd detail
16–21 % → narrator 12–27 % → cost/teasing 27–39 % → keepsake 17–40 % → **the turn 34–43 %** → everyone else fails
45–62 % → **the reframe 58–73 %** → the act 62–90 % → coda, last 4–8 %.
- **Design the reframe first, then plant its clues early.** Every odd detail in the first third returns in the last
  third; a detail that does not come back gets cut.
- Sentences: median 5–7 words, a quarter of them ≤ 4 words, only one or two up to ~20. Fragments at the peaks
  ("Mud. Miles of it."). Sound words as their own sentence ("Crack!"). Parallel sets of two or three. Big round
  numbers that repeat. Everyday words. No moral stated out loud.
- Titles that worked: 3–6 words, Title Case, present tense, the law of the world stated as a fact or a warning,
  one emoji at the end, never a question, never the twist.

**For us:** our films are 45–55 s history mysteries with an unresolved ending, so not every part applies. What
transfers: plant-and-payoff, the turn at ~35–40 %, short sentences with fragments at the peaks, and "the strongest
explanation fails first" before the theory.

## 5. Faces, acting and staging
- **Faces are alive:** nobody keeps one expression for more than ~1 s; the speaker's mouth follows the words; everyone
  blinks on their own rhythm (3 frames every 2.5–4 s); expressions swap **on the word that motivates them**; eyes look
  at what they react to. Crowds have faces with a mood that fits the beat.
- **Movement is real:** walkers travel across the ground (not walk-in-place), whatever belongs to them follows them
  (with a 6–8 frame lag), and the camera tracks with them. Keep crowds out of the walker's lane.
- **Never stage two characters side-on with furniture between them and the camera.** Use over-the-shoulder → close-up
  → front two-shot with the table low in frame.
- **Frames must be full:** the target's edge density is 13.6 % vs 6–9 % in the first tests. Two or three crowd bands
  at different depths, ≥ 2 props in any shot over 1.5 s, textured walls behind the subject. A figure on empty ground fails.
- At least **six distinct locations** in 2 minutes, each opened with a wide or high establishing shot; one low angle for the threat.
- Give the hero a colour nobody else wears, and check it under the night light (warm light turns yellow orange).

## 6. Camera
- **Constant slow push-in** on almost every shot: 15–25 % closer over the shot (8–15 % read as too still:
  frame-to-frame change measured 1.3–1.7 vs the target's 9.6). Alternate a small sideways drift.
- **But on close-ups push 8 % at most** (or drift sideways only), and **check the LAST frame** of each close-up:
  a push-in on a close-up ends on a torso and the caption covers the chin.
- Whip-in: first key at frame −1 with the target 6–10 units aside, on the subject by frame 4 (easeOutCubic).
  Whip-out: hold to 93 % of the shot, then swing 8–10 units sideways by 107 % (easeInQuart), so the shot ends mid-swing.
  Pair a whip-out with a whip-in on the next shot.
- Pull-back reveal: start close, end 3–7× further and higher by 45 % of the shot (easeOutQuad), then drift.
- Shakes: impact `[0.5°, 0.5°]` alternating with decay 0.75/frame over 10 frames; rumble `[0.04°, 0.5°]` in bursts;
  dread tremble `[0.25°, 0.35°]` random for the last shot. Shake only on impacts.
- Motion blur = several sharp copies averaged, only on whips and shakes.
- Every frame must be a pure function of its frame number (no Math.random, no Date, no state between frames): frames
  render out of order and in parallel. Test: render a range with 1 worker and 4 workers; frames must be identical.
  (Same rule our `render_chunks.mjs` relies on.)

## 7. Light and look
- Arc that suits a story: bright day for the set-up → dusk for the turn → night for the big event. A resolved story
  should end in late-afternoon light, not full day (full day flattens the arc).
- Night shots ran too warm (warmth in the last third 2.8–3× the first third; target 1.7×): use a less saturated key
  (`#ffd8c0`) or lower the red gain.
- Day scenes need **haze as well as a blue sky**: fog ~0.004 pale blue, cumulus at ~35 % cover, warm key with visible
  shadows, bloom 0.3. A clean sky without haze reads flat.
- Key light from the camera's side, or faces go dark (same as our paper-card rule).
- Fire: keep night flames small or they bloom into white discs; cap bloom at 0.35 on shots with many flames; add a
  dark smoke puff above each flame. Glow only on things that really burn.
- A saturated hero top "looks pasted in" at night: lower its saturation a step or tint characters with the scene light.

## 8. Sound design
- "Hit and whoosh are not enough": the user called 17 sounds in 2 minutes "very less sfx"; the fixed film had **120**.
- Two kinds together: **edit punctuation** (pops, clicks, whooshes, risers, transition, shutter, ticking) and
  **world sounds** for what is on screen (rain under every cloud, fire, drips, thunder, crowds).
- Placement rules:
  - pops/clicks on the frame something appears, changes or is pointed at; never the same pop twice in a row;
  - whooshes start on the first frame of a whip or fast move; alternate the whooshes;
  - **risers END on the cut**: start them early by their own length (`lead` = riser length);
  - `transition` on a hard change of place or time;
  - ticking/loading beds a few dB down (−4) under waiting moments;
  - layers (rain, fire, crowd) run on the video clock so they continue unbroken across cuts; ~16 dB under the voice;
  - events peak a little under the voice; music bed ~7 dB under the voice, drumless, no beat for the cuts to follow.
- Loud effects are squashed by the limiter, never the voice.
- Fetching free sounds: Openverse API, CC0 only, credits recorded per file; reject clips whose titles say mouth, voice
  or synth (imitations), retry with a two-word query. Tool: `template/scripts/sfx_fetch.py`.
- **Claude cannot hear audio.** Never guess what an unlabelled sound is; ask the user to label it, and ask them to
  listen to the mix.

**For us:** our LESSONS.md rules about sounds between words, `wend()` and `clear()` stay in force; the blocky rules add
*density* (far more small sounds) and the riser-ends-on-the-cut rule. The 28 sounds in
`.claude/skills/blocky-3d-story-video/template/sfx/` (10 CC0 world sounds + the 18-sound pack, credits in
`credits.json`, guide in `usage.md`) can be used as samples in `mix.py`.

## 9. Captions
- One word at a time, switching on the frame it is spoken, held through pauses; lowercase with punctuation removed
  except apostrophes; capitals only for "I" and names.
- Baseline at 71 % of height; faces between 30 % and 45 % from the top; in close-ups keep the chin above 62 %.
- **For us:** we keep 74 %, 1–3 words, gold key words (our rule).

## 10. Process habits worth keeping
- Every claim about quality comes from a file rendered and looked at, or a number a script printed. If a check was
  skipped, say so.
- For any shot with travel or a tracking camera, check stills at ~15 % and ~85 % of the shot, not only the middle:
  a one-frame storyboard cannot show motion problems.
- **Check a patch script saved its file**: an assertion mid-patch aborted the write and a 20-minute render ran on the
  old shots. Verify one changed line after every patch.
- Long stories: generate the shot list with a small script (scenes defined once, helpers for actors, camera recipes
  and effects, one line per shot); fix staging in the generator, never in the generated JSON. Effects take local
  frames: `round(t[word]*fps) − round(t[cue]*fps)`.
- Render with a long timeout (180 s per frame) and in batches when a frame is heavy; leftover headless-browser
  processes make renders 3–4× slower.

## Conflicts with our rules (ours win)
| Blocky skill | Paper Mysteries |
|---|---|
| Stops for approval at 6 gates | **Never stop for approval**; build straight to the finished mp4 |
| Characters hold still between gestures (no breathing) | Characters breathe or sway; stiff = −1 |
| Caption baseline 71 %, one lowercase word | Captions at 74 %, 1–3 words, gold key words |
| ~2 min, resolved ending with a callback joke | 45–55 s, ends on a question to the viewer |
| Opens "In this world, …" | Frame 0 is the mystery, strangest fact first, sound hit on frame 0 |
| Voice recorded by the user | edge-tts AndrewMultilingual at 96 kbps |
| Pass at 85 (70/30 measured/visual) | Pass at 80 on SCORECARD.md |
