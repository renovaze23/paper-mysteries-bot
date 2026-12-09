# After a film is made: open an issue with its links and checks. In approve mode (or when a check failed in auto mode) the issue
# asks for your decision; comment "approve", "approve 2026-12-20 18:00", "redo: ..." or "reject" (see approve.yml).
import json, os, sys, subprocess
job = sys.argv[1]; J = os.path.join('engine', 'jobs', job)
rd = lambda n, d=None: json.load(open(os.path.join(J, n))) if os.path.exists(os.path.join(J, n)) else d
st, pub, up, sc = rd('status.json', {}), rd('published.json'), rd('upload.json', {}), rd('score.json', {})
if not pub: sys.exit('nothing was uploaded')
date, tm, tz, mode = os.environ.get('PUB_DATE', ''), os.environ.get('PUB_TIME', '18:00'), os.environ.get('PUB_TZ', 'UTC'), os.environ.get('MODE', 'approve')
auto_done = mode == 'auto' and pub.get('publishAt')
run = f"{os.environ['GITHUB_SERVER_URL']}/{os.environ['GITHUB_REPOSITORY']}/actions/runs/{os.environ['GITHUB_RUN_ID']}"
areas = '\n'.join(f"| {a.get('area')} | {a.get('points')}/{a.get('max')} | {a.get('why', '')[:120]} |" for a in sc.get('areas', []))
body = f"""**{up.get('title', '')}**

Watch it (private, only you can see it): {pub['url']}
YouTube Studio: {pub['studio']}

| Check | Result |
|---|---|
| Score | **{sc.get('total', '?')}/100** (pass mark 80) |
| Sound gate | {'PASS' if st.get('audio_pass') else 'FAIL'} |
| Picture gate | {'PASS' if st.get('picture_pass') else 'FAIL'} |
| Planned publish | {f'{date} {tm} ({tz})' if date else 'not chosen yet'} |

<details><summary>Scorecard</summary>

| Area | Points | Why |
|---|---|---|
{areas}
</details>

The film file and check sheets: {run} (Artifacts, kept 7 days)

""" + ("**Scheduled automatically.** Nothing to do. To stop it before it goes public, comment `stop`." if auto_done else
"""**Your decision** (comment one of these):
- `approve`: publish at the planned time (or right away if none was planned)
- `approve 2026-12-20 18:00`: publish at that time
- `redo: what to change`: make it again with your notes
- `reject`: keep it private and close this

Changed your mind after approving? Comment `stop` here any time before it goes public.""") + f"""

<!-- job:{job} video:{pub['id']} date:{date} time:{tm} tz:{tz} topic:{st.get('topic', '')} -->"""
title = ('Scheduled: ' if auto_done else 'Approve: ') + up.get('title', job)
subprocess.run(['gh', 'label', 'create', 'film-approval', '--color', 'C42A1E', '--force'], capture_output=True)
subprocess.run(['gh', 'issue', 'create', '--title', title[:120], '--body', body, '--label', 'film-approval'], check=True)
