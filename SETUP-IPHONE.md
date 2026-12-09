# Set up the Paper Mysteries bots from your iPhone

Everything runs for free on GitHub. Your phone only starts films and approves them. You need about 30 minutes once, in Safari.
Never paste a key into a chat: keys go only into GitHub **secrets**, which nobody can read back (not even you).

You will make four secrets:

| Secret | What it is |
|---|---|
| `GEMINI_API_KEY` | the free AI brain (Google AI Studio) |
| `YT_CLIENT_ID` and `YT_CLIENT_SECRET` | your own YouTube upload app (Google Cloud) |
| `YT_REFRESH_TOKEN` | lets that app upload to your channel |

**Where secrets go:** in Safari, open your repository on github.com (`renovaze23/paper-mysteries-bot`). Tap **aA → Request
Desktop Website** (the GitHub app has no Settings screen). Then go to **Settings → Secrets and variables → Actions → New
repository secret**: type the name exactly as in the table, paste the value, and tap **Add secret**.

## 1. The AI brain (2 minutes)
1. Open **aistudio.google.com/apikey** and sign in with any Google account.
2. Tap **Create API key** and copy it.
3. Save it as the secret `GEMINI_API_KEY`.

## 2. Your YouTube upload app (10 minutes)
Do this with the Google account that owns the YouTube channel.
1. Open **console.cloud.google.com** and switch to the desktop site. Create a project (top bar → **New project**), for
   example "Paper Mysteries Bot".
2. Go to **APIs & Services → Library**, search **YouTube Data API v3**, then tap **Enable**.
3. Go to **Google Auth Platform** (it may be called **OAuth consent screen**). Tap **Get started**:
   - App name "Paper Mysteries Bot", with your email as the support and contact email.
   - Audience: **External**.
4. Under **Audience**, tap **Publish app** so the status says **In production**. Skip this and the upload key expires
   every 7 days. Google will say the app is unverified: that's fine for your own use.
5. Go to **Clients → Create client**:
   - Application type: **Web application**.
   - Under **Authorized redirect URIs**, add `https://developers.google.com/oauthplayground`.
   - Tap **Create**.
6. Copy the **Client ID** into the secret `YT_CLIENT_ID`, and the **Client secret** into `YT_CLIENT_SECRET`.

## 3. The upload key (5 minutes)
1. Open **developers.google.com/oauthplayground** on the desktop site.
2. Tap the **gear icon** (top right) and tick **Use your own OAuth credentials**. Paste the same Client ID and Client secret.
3. In the box on the left (**Input your own scopes**), paste this line exactly:
   `https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.force-ssl`
4. Tap **Authorize APIs** and choose the account and the **channel**.
5. On the "Google hasn't verified this app" screen, tap **Advanced → Go to Paper Mysteries Bot**, then **Continue / Allow**.
6. Back in the playground, tap **Exchange authorization code for tokens**. Copy the **Refresh token** into the secret
   `YT_REFRESH_TOKEN`.

## Film mode: the bot only makes the film, you upload it (the default)

Mode **film** makes the film and does NOT touch YouTube (the YouTube keys in sections 2-3 are not needed for it).
When the run finishes, open your repository → **Releases** (on the repo's main page; drafts are visible only to you)
→ the newest draft → tap **final.mp4** → share button → **Save Video**. The same page has the title, description, tags
and the comment to pin, ready to copy into the YouTube app.

Got a film from an older run that didn't upload? **Actions → Get a made film → Run workflow** puts it in Releases.

## 4. Make a film (from the GitHub app)
1. Open the GitHub app, then your repository, then **Actions → Make film → Run workflow**. Fill in:
   - **Topic**: leave it empty and the bots choose one, or type one (e.g. "The Dyatlov Pass incident 1959").
   - **Publish date / time / time zone**: when it should go public, e.g. `2026-12-20`, `18:00`, `Asia/Bangkok` (your zone
     name from the list at en.wikipedia.org/wiki/List_of_tz_database_time_zones). Leave the date empty to decide later.
   - **Mode**:
     - **approve**: you watch it first.
     - **auto**: it is scheduled by itself if it scores 80+ and passes the sound and picture checks.
2. Tap **Run workflow**. A film takes about 1 to 3 hours. You can close the app.
3. When it's ready, a new **issue** appears (turn on notifications: repository → **Watch → All activity**). It has:
   - the private YouTube link (you can watch it in the YouTube app);
   - the score and the checks.
4. Reply in the issue with one of these:
   - `approve`: publish at the planned time (or now, if you left the date empty)
   - `approve 2026-12-20 18:00`: publish at this time
   - `redo: make the opening scarier`: make it again with your notes
   - `reject`: keep it private
   - `stop`: works any time, even after approving or in auto mode: makes it private and cancels the scheduled publish
5. Pin the comment: the bot posts the pinned-comment text under the video, but YouTube does not let apps pin. Open the video
   in the YouTube app → Comments → **⋮ → Pin**.

## 5. Several films a day, with a time for each
**By hand, for one day:** go to **Actions → Films for a day → Run workflow** and fill in:
- **times**: one time per film. `19:00` makes 1 film, `12:00, 19:00` makes 2, `09:00, 13:00, 19:00` makes 3 (at most 6)
- **publish date**: leave it empty for tomorrow
- **time zone** and **mode**, the same as in Make film

**Automatic, every day or on chosen days:** go to **Settings → Secrets and variables → Actions → Variables** and add:
- `AUTO_SCHEDULE` = `on`
- `AUTO_TIME` = one time per film, e.g. `12:00,19:00` (2 a day) or `18:00` (1 a day)
- `AUTO_DAYS` = `daily`, or days such as `Mon,Wed,Fri` (default `Mon,Thu`)
- `AUTO_TZ` = your time zone, e.g. `Asia/Bangkok`
- `AUTO_MODE` = `auto` (or `approve` if you still want to check each film)

Every night at 02:00 UTC it checks whether today is one of your days. If it is, it makes one film per time and publishes
each one the next day at its own time. The films are made one after the other and never share a topic. To change the
plan, edit the variables; to stop, set `AUTO_SCHEDULE` to `off`.

**More films need more free minutes.** Each film uses about 1 to 1.5 hours. A private repository's free minutes cover
about 20 films a month. Make the repository public (see Good to know) for unlimited minutes.

## How to stop
- **One film that is scheduled:** comment `stop` on its issue (auto mode opens a "Scheduled:" issue for every film).
  Or in the YouTube Studio app: open the video and set its visibility to **Private**.
- **A film that is still being made:** Actions → open the run → **⋯ → Cancel workflow**. Nothing is uploaded.
- **The automatic timetable:** Settings → Secrets and variables → Actions → Variables → set `AUTO_SCHEDULE` to `off`.
  Or Actions → **Films for a day → ⋯ → Disable workflow**.

## Good to know
- **A brand-new YouTube app can only upload private videos.** YouTube locks uploads from an unverified API project as
  private until the project passes YouTube's free check. Fill in the "YouTube API Services Audit and Quota Extension
  Form" (search that name), saying it is a personal tool that uploads your own channel's videos. Until it is approved,
  the bot still uploads, but you may have to download the film from the run's **Artifacts** and upload it yourself in
  the YouTube app.
- **Free limits.**
  - GitHub gives a private repository 2,000 minutes a month, which is roughly 10 to 15 films. If you make the repository
    public (Settings → General → Danger Zone; your secrets stay secret), minutes are unlimited and renders run faster.
  - Gemini's free tier is limited per minute and per day. The bots wait and retry, and fall back to a lighter model.
- **Without Claude.** None of this needs a Claude subscription. To use another free AI, add the variables `BRAIN` = `openai`,
  `BRAIN_URL`, `BRAIN_MODEL`, and the secret `BRAIN_KEY` (any OpenAI-compatible service, such as Groq or OpenRouter).
- **Sets.** The bots can only film what the engine can draw: today that's an island lighthouse, period interiors and the
  open sea with ships. Topics are picked to fit. More sets (snowy village, city street, courtroom, graveyard, racecourse)
  can be added to `engine/sets/` from the hand-made films.
- **Settings for the render.** The repository variable `RENDER_Q` sets the picture quality: `ss=1.5` is the default,
  `ss=2` is sharper but slower. `WORKERS` sets parallel renders (default 2).

## Long films (continue runs)

GitHub stops any run after 6 hours. If a film is still rendering after about 5 hours, the bot saves the finished parts and
starts a **continue run** by itself (you'll see a second "Make film" run appear). It carries on where the first one stopped,
then uploads as usual. You don't need to do anything. Since the repo is public, GitHub minutes are free and unlimited.

## A film was made but not uploaded?

If the YouTube step failed (for example a wrong YouTube key), fix the key, then open **Actions → Upload a made film →
Run workflow** and tap **Run**. It takes the finished film from the last Make film run (kept 7 days) and uploads it in about
2 minutes: no re-render. The log of a failed upload says exactly which key is wrong and how to fix it.
