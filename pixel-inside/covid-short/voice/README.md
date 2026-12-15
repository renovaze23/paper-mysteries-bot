# The boy's sounds (COVID-19 Short)

Generated with the ElevenLabs sound-effects API (text to sound effect), one prompt each:

| File | What it is | Used at |
|---|---|---|
| sigh.mp3 | a long, tired sigh | opening; end of the ACHES zoom |
| inhale_cough.mp3 | a sharp breath in | just before the first cough |
| cough_dry.mp3 | two dry, hacking coughs (COVID's typical dry cough) | the hook |
| groan.mp3 | a weak "ugh" | after the coughs; on ACHES |
| sniff_puzzled.mp3 | two sniffs, then a puzzled "hm?" (he can't smell) | back out of his nose, after NO SMELL |
| cough_fit.mp3 | three raspy coughs | (not used since the cure cut; kept for later) |
| breath_labored.mp3 | fast, shallow breaths | the lungs, while the air sacs fill with fluid |
| swallow.mp3 | one clear gulp (peak about 0.4 s) | he swallows the pill |
| relief.mp3 | a relieved "ahh" sigh | inside the shoulder, on LESS PAIN |
| laugh.mp3 | a short happy giggle | the happy ending |

film.py loads them with `voice(name)`: decoded to 48 kHz stereo, DC removed, 10 ms fades, peak-normalised.
