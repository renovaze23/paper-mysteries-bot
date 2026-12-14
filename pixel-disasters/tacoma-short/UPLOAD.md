# Upload package: Tacoma Narrows Short (extended cut)

**File:** `out/tacoma_short.mp4`
- 59.6 s, 1080x1920, 30 fps (under the 60 s mark on purpose)
- H.264 High, AAC 256k
- −14.1 LUFS, −1.5 dBTP

**Cover:** `out/cover.png`. It's the hook at full twist, with `4 MONTHS OLD`. In YouTube Studio, pick the frame at 0:00.3 (the deck at its most twisted) or upload this image.

## Title
They Saved Money. The Bridge Paid For It.

Alternative: How 42 MPH Wind Killed a Bridge

## Description
The Tacoma Narrows Bridge was planned with a 25 ft deep truss. To cut the cost from $11 million to $6.4 million, it was built with a solid 8 ft girder instead.

It bounced in light wind from day one. Workers called it "Galloping Gertie", and people came just to ride it. On 7 November 1940, four months after it opened, a 42 mph wind made it twist itself apart.

It wasn't simple resonance. It was flutter: each twist fed the next. No people died. The only death was a dog named Tubby. A local camera shop owner filmed the collapse, and that film is now in the US National Film Registry.

The 1950 replacement was tested in a wind tunnel first and is still in use. The old bridge lies about 180 ft down, as an artificial reef.

Animated in 8-bit pixel art. Sound made in code.

#TacomaNarrows #BridgeCollapse #Engineering #Shorts

## Tags (paste into YouTube Studio → Tags; 431 of 500 characters)
Picked from vidIQ keyword data (Dec 2026): high monthly searches, then low competition. Ordered most important first.
```
tacoma narrows bridge collapse, tacoma narrows bridge, tacoma bridge, tacoma bridge collapse, tacoma narrows, galloping gertie, bridge collapse, engineering disaster, bridge failure, tacoma narrows bridge disaster, how resonance destroyed the tacoma narrows bridge, resonance, aeroelastic flutter, suspension bridge, engineering explained, civil engineering, structural engineering, engineering disasters, pixel art, history shorts
```
Why these: "tacoma narrows bridge collapse" (~77k searches/month, competition 33) and "tacoma bridge" (~169k, 36) are the best search/competition balance;
"bridge failure" (+65%) and "tacoma narrows bridge disaster" (+57%) are growing; "resonance" and "how resonance destroyed the tacoma narrows bridge"
catch people searching the myth the video busts. Unrelated trending collapses (Baltimore, FIU) are left out on purpose: misleading tags break YouTube's rules.

## Hashtags (the first three show above the title)
`#TacomaNarrows #BridgeCollapse #Engineering #Shorts`

## Pinned comment
Most textbooks said resonance. Engineers say flutter. Which one did you learn?

## Shot list
| Time | Shot | On screen |
|---|---|---|
| 0:00 | Hook | NOV 7 1940 · 4 MONTHS OLD |
| 0:02 | Rewind | << 1938 |
| 0:03 | Blueprint | PLAN: 25 FT DEEP TRUSS · COST: $11 MILLION · TOO EXPENSIVE · BUILT: 8 FT SOLID GIRDER · COST: $6.4 MILLION · MUCH LESS STIFF |
| 0:09 | Galloping Gertie | JULY 1940 · IT BOUNCED IN LIGHT WIND · NICKNAME: GALLOPING GERTIE · PEOPLE CAME JUST TO RIDE IT |
| 0:15 | The storm | NOV 7, 10 AM · WIND 42 MPH · CABLE BAND SLIPS · NOW IT TWISTS |
| 0:22 | Cross-section | SOLID 8 FT GIRDER · WIND CAN'T PASS · VORTEX · EACH SWING GROWS |
| 0:31 | Myth-buster | MYTH: IT WAS RESONANCE (struck out) · FLUTTER: THE TWIST FEEDS ITSELF |
| 0:35 | Collapse | 11 AM · HANGERS SNAP · 600 FT FALLS |
| 0:40 | Aftermath | NO PEOPLE DIED · ONE DOG, TUBBY, WAS LOST |
| 0:44 | The film | FILMED BY A CAMERA SHOP OWNER · NOW IN THE NATIONAL FILM REGISTRY |
| 0:48 | The fix | OPEN TRUSS · WIND PASSES THROUGH · WIND-TUNNEL TESTED FIRST |
| 0:52 | 1950 bridge | STILL IN USE TODAY |
| 0:54 | Today | WRECK: 180 FT DOWN · NOW AN ARTIFICIAL REEF · PROTECTED HISTORIC SITE (loops to 0:00) |

## Sources (facts on screen)
- **WSDOT, Tacoma Narrows Bridge history** (wsdot.wa.gov/TNBhistory):
  - 1940 bridge: Eldridge's 25 ft truss plan, estimated at $11 million; Moisseiff's 8 ft plate girder; built for $6.4 million
  - Weird facts: the "Galloping Gertie" nickname, probably from the workers; people travelled to ride the waves
  - Collapse: 11:02 a.m.; hangers snapping "like gun shots"; a 600 ft section; 42 mph wind
  - Tale of three bridges, 1950: opened 14 Oct 1950; 33 ft truss
- **ASCE, "5 things you didn't know about the Tacoma Narrows Bridge":** the only death was Tubby, a dog left in Leonard Coatsworth's car
- **Library of Congress, National Film Registry (1998):** *Tacoma Narrows Bridge Collapse*, Barney Elliott (camera shop owner) and Harbine Monroe
- **K. Y. Billah and R. H. Scanlan, "Resonance, Tacoma Narrows Bridge failure, and undergraduate physics textbooks", Am. J. Phys. 59, 118 (1991):** self-excited flutter, not forced resonance
- **UW Libraries Special Collections:** F. B. Farquharson's wind-tunnel models for the replacement bridge
- **National Park Service, NRHP 92001068:** "Tacoma Narrows Bridge Ruins", listed 31 Aug 1992; about 180 ft deep; one of the largest artificial reefs in the Pacific Northwest (National Geographic)

## Final quality-control report (`python3 ../qc.py out/tacoma_short.mp4 --ref <reference.wav> --hits stamp,buzzer,flutter,clank,impact,thunder`)
All checks pass:
- format and length (59.6 s);
- motion: the longest still stretch is 1.2 s (limit 3.5 s);
- no black frames;
- look: colourfulness 64.0, contrast 141, edge density 0.148 (reference 67.9 / 171 / 0.169);
- 1,064 label boxes, all inside the safe zone and clear of the button rail;
- palette;
- loudness −14.1 LUFS; true peak −1.5 dBTP; no clipping; no clicks;
- phone-speaker loudness −17.8 LUFS (reference −16.8);
- tone balance within 3.0 dB of the reference in every band;
- sync: 11 hits, worst −24 ms;
- every shot within 6 dB of the median level;
- loop seam: the picture matches frame 0, and the sound builds +3.3 dB into the downbeat.
