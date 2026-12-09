# Paper Mysteries Bot

An automatic studio for the **Paper Mysteries** YouTube Shorts channel: paper cut-out, 9:16 creepy-history films,
made by a team of bots and uploaded on the date and time you choose. It runs free on GitHub Actions and is controlled from a phone.

**Start here:** [SETUP-IPHONE.md](SETUP-IPHONE.md)

## The team
| # | Bot | Does | Code |
|---|---|---|---|
| 1 | Researcher | picks a topic that fits the sets (or takes yours), finds the facts with Google-grounded sources | `bots/ai.py research` |
| 2 | Writer | 11-14 lines, 45-55 s: strangest fact first, date in line 2, a question last | `bots/ai.py write` |
| 3 | Voice | narration with edge-tts (free), word timings for picture and captions | `bots/voice.py` |
| 4 | Set builder | designs the cast (clothes, hats, hair) and dresses the sets (ship names, pegs) | `bots/ai.py cast` |
| 5 | Animator | the shot list: views, cast on spots, faces, camera moves, maps, cards, stamps; checked by `bots/validate.py` | `bots/ai.py direct` |
| 6 | Inspector | renders a still of every shot and looks at them (vision); fixes what is wrong | `bots/ai.py inspect` |
| 7 | Sound | ambience, effects, a sampled score, ducking, -14 LUFS master, the sound gate | `bots/mix.py` |
| 8 | Renderer | renders 1080x1920 at 24 fps in resumable chunks | `tools/render.mjs` |
| 9 | Judge | the 100-point scorecard; below 80 the animator gets the fixes and tries again | `bots/ai.py judge` |
| 10 | Packager | title, description, tags, pinned comment, category Education | `bots/ai.py package` |
| 11 | Publisher | film mode (default): a private draft Release with the film and its title, description, tags; optional YouTube upload (variable MODE) | `.github/scripts/release.py`, `bots/publish.py` |
| 12 | Teacher | writes what went wrong into `knowledge/LESSONS-auto.md`, which every later film reads | `bots/ai.py teach` |

`bots/run.py` runs them in order; `.github/workflows/` runs that on GitHub: Make film (one film), Films for a day (several, by hand or on a timetable), Get a made film.

## Pieces
- `engine/`: the data-driven film engine (three.js paper cut-outs). The AI writes only `film.json`; the engine does the rest.
  - `engine/sets/`: the worlds and their camera views.
  - `engine/overlays.js`: maps with real coastlines, calendars, cards, stamps, counters, portraits, documents.
  - `engine/catalog.json`: everything a director may use (from `tools/catalog.mjs`).
  - `engine/test/`: a small test film.
- `knowledge/`: the channel's skill, lessons, scorecard and retention rules. The bots read these on every film.
- `qa/`: the picture and sound gates.
- `films/`: the hand-made films the engine was built from.

## Run it on a computer
```
git clone --depth 1 https://github.com/lemomo-ai/lemo-opuscar ~/lemo-opuscar && (cd ~/lemo-opuscar && npm install)
pip install -r requirements.txt
export GEMINI_API_KEY=...  LIB=~/lemo-opuscar
node tools/catalog.mjs $LIB engine
python bots/run.py my-film --no-upload            # or --topic "..." --mode approve
```
