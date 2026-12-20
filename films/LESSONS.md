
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
