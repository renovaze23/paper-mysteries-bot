# Paper Mysteries Bot

Makes **Paper Mysteries** YouTube Shorts for you, for free: paper cut-out, 9:16 creepy-history films.
A team of AI bots picks a topic, writes, animates, voices, mixes and checks the film. **You post it yourself.**

## Easier: the web app (Paper Mysteries studio)
A phone-friendly page with buttons for everything below. It is `docs/index.html` and runs your same bots on GitHub.
- **Is the bot ready?** checks the AI key, the full-quality lock and films already running, and predicts from the recorded AI use (`data/ai-usage.json`) whether today's free AI is enough for a full film. Google's daily limits are learned the first time a model runs out.
- **Make** one film or several, or turn automatic films on or off.
- **In the workshop:** each run's progress and its live log (the bot copies it to the "Studio log" issue every 30 s).
- **Final result:** watch the newest film right in the page; download only if you want; copy the title, description, tags and pinned comment.

**Full quality, always:** the writer, director, inspector, judge and packager only use the strong AI models. If they get no answer, the film stops and continues after the daily AI reset; no step is skipped or done by a weaker model. Films are pre-releases, so the app can play them: the repository is public, so anyone who finds them can watch them too.

**Turn it on once:** repository **Settings** → **Pages** → Source: **Deploy from a branch** → Branch **main**, folder **/docs** → **Save**.
After a minute it is at `https://<your-name>.github.io/paper-mysteries-bot/`. Open it in Safari → Share → **Add to Home Screen**.
The first time, it asks for a GitHub token and shows the steps (permissions: Actions, Contents, Variables: Read and write; Issues: Read-only). The token stays on your phone.

## How to use it (from your phone, without the web app)

**Make a film**
1. GitHub app → this repository → **Actions** → **1. Make a film** → **Run workflow** → **Run workflow**.
   (Leave the boxes empty and the bots choose the topic. Or type a topic.)
2. Wait about 1.5–2 hours. You can close the app. A green tick means it's done.

**Get the film**
3. In Safari, open this repository → **Releases** (or add `/releases` to the address).
4. Open the newest release → tap **final.mp4** → **Share** → **Save Video**. Copy the title, description and tags from the same page.
5. Post it in the YouTube app.

| Button in Actions | What it does |
|---|---|
| **1. Make a film** | one film |
| **2. Make several films** | 1 to 6 films in a row (or every few days by itself: see [SETUP-IPHONE.md](SETUP-IPHONE.md)) |
| **3. Find a missing film** | only if a film finished but isn't in Releases |

First time? You need one free key (Gemini): [SETUP-IPHONE.md](SETUP-IPHONE.md), step 1. That's the full guide.

---
*Everything below is how it works inside. You don't need it to use the bot.*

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
| 11 | Delivery | puts the film in a Release (pre-release, watchable in the web app) with its title, description and tags; remembers the topic | `.github/scripts/release.py` |
| 12 | Teacher | writes what went wrong into `knowledge/LESSONS-auto.md`, which every later film reads | `bots/ai.py teach` |

`bots/run.py` runs them in order; `.github/workflows/` runs that on GitHub: 1. Make a film, 2. Make several films (by hand or on a timetable), 3. Find a missing film.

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
python bots/run.py my-film            # or --topic "..."
```
