# Tacoma Narrows: design for the pilot Short (8-bit, no voice)

**Working title:** How 42 MPH Wind Killed a Bridge (title.py 100/100)
**Cover text:** 4 MONTHS OLD (different words from the title)
**Length:** 30.0 s, loops
**Frame:** 9:16, 1080x1920, 30 fps
**Sound:** music and effects only. No narration and no captions.

---

## 1. Rules taken from the reference

The reference is the 8-bit "How a scraped knee heals" reel. It runs 27 s, has one real cut, and is mastered at -14 LUFS.

1. **Continuous camera.** Zoom from the real world into a cross-section, then back out. No hard cuts except the rewind.
2. **The cross-section is the stage.** The explanation happens inside the diagram, through hundreds of small moving particles.
3. **One time tag is the only interface.** It sits top-left: `▶▶ SLOW`, `▶▶ MINUTES`, `◀◀ 1 HOUR EARLIER`.
4. **Labels instead of captions.** Small pixel text types on letter by letter, with a 1 px leader line to the thing it names. A soft blip plays per letter.
5. **Works muted, works in any language, ends where it began.**

### What we keep from our own house rules
- **Frame 0 is the event, already moving.**
- **Something changes at least every 3.5 s:** a camera move, a new label or a new motion.
- **Every fact on screen is sourced** (see section 8).
- **-14 LUFS integrated, -1.5 dBTP.**

### What we do not copy
- Their art, their palette and the healing subject.
- **We copy only the format:** zoom, time tags and typed labels.

---

## 2. Technical spec

| Item | Value |
|---|---|
| Canvas | 270x480 pixels, upscaled x4 nearest-neighbour to 1080x1920 |
| Animation | Sprites and particles on twos (15 drawings/s). Output at 30 fps. Zooms are smooth. |
| Zoom method | Each scale level is rendered at native pixels. Between levels, nearest-neighbour scaling with a 2-frame pixel-dissolve at the hand-off, so no blur at any point. |
| Palette | About 40 colours in ramps (below). No colour outside the palette, and no anti-aliasing. |
| Font | The 5x7 pixel font at 1x (28 px tall on screen) for labels and the time tag |
| Safe zone (base px) | Text at x 16-236, y 60-365. Key action at y 120-365. Nothing important at x > 237 below y 250 (YouTube's button rail). |
| Export | H.264 High, yuv420p, CRF 16, AAC 48 kHz 256k, faststart |

### Palette ramps
Each ramp runs dark to light, and every material gets an outline one step darker than its darkest fill.

| Ramp | Colours | Used for |
|---|---|---|
| Storm sky | 5 | Sky gradient, ordered dither between steps |
| Sea | 5 | Water. Foam uses the two lightest. |
| Steel | 5 | Towers, cables, girders. The lightest is a 1 px highlight on the lit edge. |
| Bridge green | 4 | Deck girders and kerb rail |
| Road | 3 | Deck surface, shaded by the twist angle |
| Land | 4 | Far shore and forest |
| Air | 3 | Wind particles: pale cyan to white |
| Vortex | 3 | Swirls behind the girder: orange to red |
| UI | 4 | Ink, grey, white and one yellow for the time tag |
| Accent | 2 | Red warnings, spark yellow |

---

## 3. Storyboard (30.0 s)

Time tags are top-left at (16, 62). Labels type on at 30 letters/s, hold about 1.8 s, then dither out over 4 frames.

| # | Time | Camera | What moves | Time tag | Labels (typed on) | Sound |
|---|---|---|---|---|---|---|
| 1 | 0.0-2.2 | **WIDE 3/4 from the shore**, storm. Same framing as look-test still 1. | **Hook:** the deck twists at full size. The halves go opposite ways around a still centre. Hangers lean and rain streaks. | `NOV 7 1940` | `4 MONTHS OLD` → the deck (frame 0) | Wind roar, deep steel groan on each swing |
| 2 | 2.2-2.8 | Same | **Rewind:** the motion runs backwards fast, with VHS-style scanline wobble and a 2-frame palette shift | `◀◀ 1 HOUR EARLIER` | none | Tape rewind whoosh |
| 3 | 2.8-5.5 | Same wide, a slow push-in | Calmer: the deck **rides up and down in waves** ("Galloping Gertie") and one car crosses. Wind particles across the sky. | `10 AM` | `WIND 42 MPH` → wind streaks | Wind, low creak per wave |
| 4 | 5.5-8.0 | **Fast zoom** to the mid-span cable clamp (close-up of the main cable and one hanger) | The **cable band slips** along the main cable in 3 jolts, with sparks and the hanger jerking | `10 AM` | `CABLE BAND SLIPS` | Metal clank x3, spark ticks |
| 5 | 8.0-10.0 | **Pull back** to wide | The waves **turn into twisting**: the centre goes still and the halves rock opposite ways | `▶▶ MINUTES` | `NOW IT TWISTS` | Groan rises, music drops into a pulse matching the twist |
| 6 | 10.0-11.5 | **Zoom into the deck edge** while the camera turns to look along the bridge, ending square-on to the deck's cut end | The deck slice grows until it fills the frame. The scene background goes dark for the label band. | `▶▶ MINUTES` | none | Zoom whoosh |
| 7 | 11.5-20.0 | **CROSS-SECTION**, locked. The stage. | **About 400 air particles** stream in from the left. They hit the **solid 8 ft girder**, pile up, and wrap over and under. **Vortices shed alternately** above and below and drift right, spinning. The section **rocks, and each swing is bigger than the last**. An angle arc under the deck shows the tilt growing. | `▶▶ MINUTES` → `▶▶ 1 HOUR` | `SOLID 8 FT GIRDER` (11.8) · `WIND CAN'T PASS` (13.6) · `VORTEX` (15.4) · `EACH SWING GROWS` (17.4) | Music pulse locks to the swing. Soft whoosh per vortex. Groan rises in pitch. |
| 8 | 20.0-21.5 | **Zoom out** to wide | The twist is at its most extreme. **Hangers snap one after another** along the centre, each with a spark. | `11 AM` | `HANGERS SNAP` | Sharp bit-crushed cracks, rising |
| 9 | 21.5-25.0 | Same wide. Slow motion. | The **centre section drops** into the strait: deck pieces, falling debris, then the splash. | `▶▶ SLOW` | `600 FT FALLS` | 0.3 s of silence, then a long tearing crash, splash, rumble |
| 10 | 25.0-27.8 | **Zoom into** the new deck → cross-section | The section **morphs into a deep open truss**. The same wind particles **pass straight through**, there are no vortices, and the deck stays level. | `▶▶ 10 YEARS LATER` | `OPEN TRUSS` · `WIND PASSES THROUGH` | Music resolves to a major chord. Gentle wind. |
| 11 | 27.8-30.0 | **Pull back** to the same WIDE 3/4 framing as shot 1 | The **1950 bridge** stands level in calm weather. In the last 10 frames the light shifts back to storm grey and a gust arrives, matching frame 0. | `1950` | none | The wind rises into frame 0's wind, so the loop is seamless |

**Rhythm:**
- Fast for the hook and rewind.
- Steady for the waves, the slip and the change to twisting.
- One long hold for the cross-section, where the movement keeps it alive.
- Fast again for the hangers and the fall.
- Calm resolve at the end, then the loop.

The peak is shot 9.

---

## 4. Scenes to build

| Scene | Status | Notes |
|---|---|---|
| Wide 3/4 bridge (shots 1, 3, 5, 8, 9, 11) | **Exists.** Upgrade to 270x480 with ramps and outlines. | Modes: twist (torsion, node at the centre), gallop (vertical wave, 2 nodes), break-up, rebuilt calm. One camera for all shots, so the loop matches. |
| Cable clamp close-up (shot 4) | New | The main cable as a thick 5-tone cylinder with wire lay texture. The band is a 2-bolt collar, and the hanger drops from it. The band slides about 6 px per jolt. |
| Deck cross-section (shot 7) | New, **the key scene** | Particle flow: each particle advects in a simple potential flow around the section, plus a separation rule behind the girder edge that spawns spinning vortex sprites (3 sizes, 8 frames each). The section rotation is driven by the vortex timing, so the cause is visible. |
| Truss cross-section (shot 10) | Adapt from look-test still 2 | Same particles, with a porous lattice: particles pass through the gaps. |
| Rewind effect (shot 2) | New | Reverse playback of shot 1, a 3 px horizontal scanline offset on every 4th row, and a palette shift to cool tones. |
| Collapse (shot 9) | New in 3/4 | The centre section breaks into 5 rigid slabs that rotate and fall. Debris particles, then a splash built from foam discs and droplet arcs. |
| Label system | New | Typing, leader line, hold, dither-out. Labels never overlap and stay in the safe zone. |
| Time tag | New | `▶▶` / `◀◀` icons drawn as pixel glyphs. The tag changes with a 2-frame flicker. |

---

## 5. Sound design (all made in code, nothing licensed)

- **Music:**
  - Synth bed in D minor: a low pad, a pulse bass and a soft square-wave arpeggio.
  - From shot 5 the pulse tempo **locks to the twist**, so the music swings with the deck.
  - Silent for 0.3 s before the fall. Resolves to D major in shot 10.
- **Wind:** filtered noise. Its cutoff follows the wind strength in the scene.
- **Steel groan:** a low sawtooth with slow pitch bend and a little distortion, one per swing.
- **Clank, spark and snap:** short square-wave hits, bit-crushed.
- **Crash:** a noise burst with a low thump.
- **Splash:** noise with falling filter sweeps, then bubbling blips.
- **Typing blip:** a soft 1 ms square click per letter, at -30 dB.
- **Rewind:** a fast falling pitch sweep with tape flutter.
- **Mix:**
  - Music sits about 6 dB under the sound effects (there's no voice to protect).
  - Master: one fixed gain to -14 LUFS, then a limiter at -1.5 dBTP oversampled. No compression and no single-pass loudnorm.


### Measured from the reference (and our targets)

| What | Reference | Shot 7 now |
|---|---|---|
| Loudness / true peak | -14.1 LUFS / -1.2 dBTP | -14.0 LUFS / -1.7 dBTP |
| Loudness range | 1.5 LU (very even) | 0.5 LU |
| Phone speaker (everything under 200 Hz cut) | -16.8 LUFS | -17.4 LUFS |
| Stereo | near-mono, L/R correlation 0.97 | 0.96 |
| Spectrum, 20 Hz-16 kHz in 10 bands | - | every band within ~2 dB of the reference |

What the reference does, from its spectrogram:
- a chiptune loop never stops, with its main tone around 600 Hz;
- **an effect for almost every visual event, about 3 a second**: an upward chirp per cell or label, a sub thump per impact, a noise rush for rubble and rewind.

Our rules:
- **Every sound is triggered by the animation's own event list**, so it lands on the frame that causes it.
- Groans fall on the beat (the swing's extremes) and vortex whooshes on the off-beat (where the deck passes level). Letters type on 32nd notes, pitched to the chord.
- Bass is a clean sub plus saturated harmonics, so it still reads on a phone. The music ducks under impacts.
- Checks before delivery:
  - spectrum compared band by band against the reference;
  - phone-speaker loudness;
  - a click scan;
  - zero clipped samples.

---

## 6. Upload package

- **Title:** How 42 MPH Wind Killed a Bridge
- **Cover / first frame:** shot 1 at its most extreme twist, with `4 MONTHS OLD` on screen
- **Description, first line:**
  - "In 1940 the Tacoma Narrows Bridge twisted itself apart in a 42 mph wind, four months after it opened. Here is why."
  - Then 2-3 lines on flutter, the solid girders and the truss redesign. No links.
- **Hashtags (3-5):** #engineering #physics #pixelart #history
- **Pinned comment:** "Most textbooks say this was resonance. Engineers say it was flutter. Which did you learn?"
  - This invites replies, and it's a real, sourced debate.

---

## 7. Quality gates (before you see it)

1. **Stills** every 0.5 s at 540x960, each checked for:
   - labels inside the safe zone and not overlapping;
   - leader lines pointing at the right thing;
   - nothing frozen for more than 3.5 s;
   - no colour outside the palette (checked in code);
   - no pixel at a non-integer scale except during zooms.
2. **Loop seam:** the last frame and frame 0 differ only by the gust. Checked as a pixel difference.
3. **Audio:** -14 LUFS within 0.5 LU and peak at or under -1.5 dBTP, measured on the final mp4.
4. **Fact pass:** every label and tag against section 8.
5. **Export:** checked with ffprobe for 1080x1920, 30 fps, 30.0 s, audio present.

---

## 8. Facts on screen, with sources

| On screen | Status | Source |
|---|---|---|
| `NOV 7 1940` | Confirmed | HistoryLink, Wikipedia, APS |
| `4 MONTHS OLD` (opened 1 July 1940) | Confirmed | WSDOT "The machine" page, ASCE |
| `WIND 42 MPH` | Confirmed (19 m/s) | endaq case study, shippai.org case study |
| `10 AM` / `CABLE BAND SLIPS` (north cable, mid-span, shortly after 10 a.m., which started the twisting) | Confirmed | WSDOT "Lessons from failure" |
| `11 AM` (collapse about 11:00; one source says 11:02) | Confirmed to the hour | HistoryLink, Newspapers.com, Live Science |
| `SOLID 8 FT GIRDER` (Moisseiff replaced 25 ft deep trusses with 8 ft plate girders) | Confirmed | WSDOT "The machine" page |
| `600 FT FALLS` (centre span section, about 190 ft drop) | One source | endaq. **Re-check before render.** Otherwise use `CENTRE SPAN FALLS`. |
| `HANGERS SNAP` | Described in sources (suspenders broke loose) | endaq |
| `▶▶ 10 YEARS LATER` / `1950` (replacement opened 1950) | Re-check before render | Widely reported. Not in this round of searches. |
| Flutter vs resonance (pinned comment) | Confirmed as the accepted explanation | Wikipedia (1940 bridge), APS |

Left out on purpose:
- **The dog and the reporter:** not confirmed in this round, and hard to show tastefully without a voice.
- **"28 degrees":** sources give 28 ft, not degrees, and disagree on what was measured.

### Sources
- https://www.historylink.org/File/5048
- https://wsdot.wa.gov/tnbhistory/bridges-failure.htm
- https://wsdot.wa.gov/TNBhistory/1940-bridge.htm
- https://endaq.com/pages/tacoma-narrows-bridge-failure
- https://shippai.org/fkd/en/hfen/HA1000632.pdf
- https://www.livescience.com/technology/engineering/science-history-the-tacoma-narrows-bridge-collapses-forcing-a-complete-rethink-in-structural-engineering-nov-7-1940
- https://blog.newspapers.com/tacoma-narrows-bridge-collapses-november-7-1940/
- https://www.aps.org/apsnews/2016/11/collapse-of-tacoma-narrows-bridge
- https://www.asce.org/about-civil-engineering/history-and-heritage/historic-landmarks/tacoma-narrows-bridges
- https://en.wikipedia.org/wiki/Tacoma_Narrows_Bridge_(1940)

---

## 9. Build order

1. Upgrade the renderer:
   - 270x480 canvas;
   - palette ramps with outlines;
   - camera zoom;
   - particle system;
   - label system;
   - time tag.
2. Draw the cross-section (shot 7) first. It's the heart of the film and the riskiest part. Show you 3 stills from it.
3. Upgrade the wide scene and add the gallop, rewind, collapse and rebuilt modes.
4. Add the cable clamp close-up and the truss section.
5. Assemble the timeline.
6. Make the sound.
7. Run the quality gates and deliver the mp4 plus the upload package.

### Fact checks added while building shots 8-9 (Dec 2026)

| Claim on screen | Status | Source |
|---|---|---|
| `11 AM` collapse | Confirmed: 11:02 a.m. | WSDOT collapse history; APS News |
| `HANGERS SNAP` | Confirmed: suspender cables "snapped with a sound like gun shots" | WSDOT collapse history |
| `600 FT FALLS` | Confirmed: a section about 600 ft long, in the eastern half of the centre span, fell first. Animated off-centre at 21% of the span, as it was. | WSDOT; Irvine (vibrationdata) |
| `10 YEARS LATER`, `OPEN TRUSS` | Confirmed: the new bridge opened 14 Oct 1950, with a 33 ft deep open Warren truss | WSDOT "Tale of three bridges"; ASCE |
| Drop height | **Not shown.** Sources say 190 or 195 ft. | WSDOT (195); endaq (190) |

## v3 art pass (matching the reference reel's colour and clarity)

Measured on frames at 2 fps (270x480), reference reel vs this film:

| metric | reference | v2 | v3 |
|---|---|---|---|
| colourfulness (Hasler-Süsstrunk) | 67.9 | 37.9 | 72.7 |
| contrast (p95-p5 luma) | 171 | 117 | 144 |
| edge density (clear edges; higher = noise) | 0.169 | 0.413 | 0.147 |

What changed:
- hue-shifted v3 ramps (indigo storm sky, warm horizon glow, teal sea, forest greens); the old colour names point to them in `px.py`;
- flat colour bands with short dithered seams instead of full-frame dither, and rain as fewer, longer streaks;
- closer wide camera, plus a forested headland across the lower third, so the frame is filled with picture rather than empty sea;
- riveted, outlined steel, and clouds with rim light (`art.py`);
- cross-section and truss rebuilt as real extruded chunks of deck (`section3.py`), with the windward wall visible, filled vortices, and red arrows for the pull each vortex puts on the deck edge.

`qc.py` now gates colour (≥ 55), contrast (≥ 130) and edge density (0.10–0.25).

## Extended cut (59.6 s)

The 30 s cut showed what happened. The extended cut adds the why and the surprising facts, while staying under 60 s. Each beat is one typed label every 3–4 s, so it can be read without a voice.

New beats, in story order:
- **blueprint:** the cost cut, from a 25 ft truss to an 8 ft girder;
- **Galloping Gertie:** a calm day, and it bounces;
- **myth-buster:** resonance vs flutter;
- **aftermath:** Tubby;
- **the film:** National Film Registry;
- **wind-tunnel testing** in the fix shot;
- **today:** the reef.

Every fact is listed with its source in `extended.py` and `UPLOAD.md`. Contested details (the 190 vs 195 ft drop, the origin of the nickname) are left out or worded loosely.
