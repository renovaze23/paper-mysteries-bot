# Paper Mysteries bots: how to use them from your iPhone

Everything runs for free on GitHub. The bots research a topic, write it, build the sets, direct, voice, mix, check and
render a finished Short. **They do not upload**: you save the film on your phone and post it yourself.

Never paste a key into a chat: keys go only into GitHub **secrets**, which nobody can read back (not even you).

## 1. The one key you need: the AI brain (2 minutes)
1. Open **aistudio.google.com/apikey** and sign in with any Google account.
2. Tap **Create API key** and copy it.
3. In Safari, open your repository on github.com (`renovaze23/paper-mysteries-bot`), tap **aA → Request Desktop Website**,
   then **Settings → Secrets and variables → Actions → New repository secret**. Name: `GEMINI_API_KEY`, paste the key,
   tap **Add secret**.

## 2. Make a film
1. GitHub app → your repository → **Actions → 1. Make a film → Run workflow**.
   - **Topic**: leave it empty and the bots choose one, or type one (e.g. "The Dyatlov Pass incident 1959").
   - **Notes for the director**: optional, e.g. "make the opening scarier".
2. Tap **Run workflow**. A film takes about 1.5 to 2 hours. You can close the app.
   To watch it work: open the run → **film** → **Make the film (all bots)**. While rendering it prints `chunk 12/29 …`.

## 3. Save it and post it
1. When the run has a green tick, open the repository in Safari → **Releases** (or go to `/releases`).
   Films are **pre-releases**: the repository is public, so anyone who finds them can watch them.
2. Open the newest release → tap **final.mp4** → **Share** → **Save Video**. It goes to Photos.
3. The same page has the **Title, Description, Tags** and the **Comment to pin**, ready to copy into the YouTube app.
   Also shown: the score (pass mark 80) and the sound and picture checks.
   A film whose title starts with **NOT READY** missed a check (score under 80, sound or picture check failed, or the picture
   doesn't follow the words). The page says why in a yellow box. Watch it before posting, or make it again with the same topic.
4. YouTube settings when you post: Shorts, category **Education**, not made for kids, altered content **No**.

## 4. Several films at once, or on a timetable
**By hand:** **Actions → 2. Make several films → Run workflow**, pick how many films (1 to 6). They're made one after the other
and never share a topic.

**Automatic:** in Safari, **Settings → Secrets and variables → Actions → Variables** and add:
- `AUTO_SCHEDULE` = `on`
- `AUTO_DAYS` = `daily`, or days such as `Mon,Wed,Fri` (default `Mon,Thu`)
- `AUTO_FILMS` = how many films each time (default `1`)

It starts at 02:00 UTC on those days; the films are in Releases a few hours later. To stop it, set `AUTO_SCHEDULE` to `off`.

## How to stop
- **A film that is being made:** Actions → open the run → **⋯ → Cancel workflow**.
- **The automatic timetable:** set the variable `AUTO_SCHEDULE` to `off`, or Actions → **2. Make several films → ⋯ → Disable workflow**.

## Good to know
- **Free.** The repository is public, so GitHub minutes are unlimited. Your secrets stay secret. Gemini's free tier is
  limited per minute and per day: the bots wait, retry and switch models by themselves.
- **Out of free AI for today?** Writing, directing and judging only use Gemini's strong models, never the weak "Lite" ones
  (those made the poor films). If the strong models are used up, the run ends green with the note *"The free AI quota is used
  up for today"* and the film waits. The **Continue waiting films** workflow starts it again by itself the next morning
  (08:37 UTC), from where it stopped. Nothing to do. To allow the Lite models anyway, add the variable `ALLOW_LITE` = `1`.
- **Long films.** GitHub stops any run after 6 hours. If a film is still rendering after about 5 hours, the bot saves the
  finished parts and starts a **continue run** by itself (a second "1. Make a film" run appears). Nothing to do.
- **A film that didn't reach Releases?** **Actions → 3. Find a missing film → Run workflow** puts the latest made film there
  (films are kept 7 days).
- **Without Claude.** None of this needs a Claude subscription. To use another free AI, add the variables `BRAIN` = `openai`,
  `BRAIN_URL`, `BRAIN_MODEL`, and the secret `BRAIN_KEY` (any OpenAI-compatible service, such as Groq or OpenRouter).
- **Sets.** The bots can only film what the engine can draw: island lighthouse, period interiors, open sea with ships and
  boats, snowy village, old Rome, an old town (streets, a carriage, alleys, square, road, forest), a manor house (study, hall, dining
  room, bedroom) and a farm (stable, a dug-up stable floor, barn, outhouse, farmyard). Named objects (a coat, a letter, a gun,
  a rope, bones...) appear on paper cards on their word. Night shots are lifted automatically so they are never too dark
  to see on a phone, and the picture check fails a film that is. People can ride horses and mules, carry or drag a body, fight, row, dig and pray, and wear masks and hoods.
  Topics are picked to fit.
- **Render settings.** The variable `RENDER_Q` sets the picture quality: `ss=1.5` (default) or `ss=2` (sharper, slower).
