# Upload package: Tacoma Narrows Short

**File:** `out/tacoma_short.mp4`
- 30.0 s, 1080x1920, 30 fps
- H.264 High, AAC 256k
- −14.2 LUFS, −1.7 dBTP

**Cover:** `out/cover.png`. It's the hook at full twist, with `4 MONTHS OLD`. In YouTube Studio, pick the frame at 0:00.3 (the deck at its most twisted) or upload this image.

## Title
How 42 MPH Wind Killed a Bridge

## Description
In 1940 the Tacoma Narrows Bridge twisted itself apart in a 42 mph wind, four months after it opened.

Its deck was stiffened by solid 8 ft plate girders the wind couldn't pass through. Vortices peeled off them, and each swing grew until the hangers snapped and a 600 ft section fell into Puget Sound.

The 1950 replacement used a 33 ft deep open truss, so the wind passes straight through.

Animated in 8-bit pixel art. Sound made in code.

#engineering #physics #pixelart #history

## Pinned comment
Most textbooks say this was resonance. Engineers say it was flutter. Which did you learn?

## Sources (facts on screen)
- **WSDOT, Tacoma Narrows Bridge history:**
  - Collapse: 11:02 a.m.; hangers snapping "like gun shots"; a 600 ft section
  - Lessons from failure: the cable band slip; flutter
  - Tale of three bridges, 1950: opened 14 Oct 1950; 33 ft truss
- **APS News, "November 7, 1940: Collapse of the Tacoma Narrows Bridge"**
- **Wind:** 42 mph (WSDOT)

## Final quality-control report (`python3 ../qc.py out/tacoma_short.mp4 --ref <reference.wav> --hits ...`)
All checks pass:
- format and length;
- motion: no still stretch longer than 0.1 s;
- no black frames;
- 235 label boxes, all inside the safe zone and clear of the button rail;
- palette;
- loudness −14.2 LUFS; true peak −1.7 dBTP; no clipping; no clicks;
- phone-speaker loudness −17.6 LUFS (reference −16.8);
- tone balance within 2.8 dB of the reference in every band;
- sync: 34 hits, worst +24 ms;
- every shot within 6 dB of the median level;
- loop seam: the picture matches frame 0, and the sound builds +3.9 dB into the downbeat.
