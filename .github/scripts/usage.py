# Adds one film run's AI use (engine/jobs/<job>/ai-usage.json, written by bots/brain.py) to data/ai-usage.json on the main
# branch, so the web app can predict whether today's free AI quota is enough for a full-quality film.
# It writes through the GitHub API (a commit on main) and merges again if another run saved at the same moment.
#   python .github/scripts/usage.py <job>        (needs GH_TOKEN and GITHUB_REPOSITORY)
import json, os, sys, time, base64, urllib.request, urllib.error
job = sys.argv[1]; J = os.path.join('engine', 'jobs', job)
mine = json.load(open(os.path.join(J, 'ai-usage.json'))) if os.path.exists(os.path.join(J, 'ai-usage.json')) else None
if not mine: sys.exit(print('no AI use noted for', job) or 0)
API = f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}/contents/data/ai-usage.json"
H = {'Authorization': 'Bearer ' + os.environ['GH_TOKEN'], 'Accept': 'application/vnd.github+json'}
finished = os.path.exists(os.path.join(J, 'final.mp4'))

def merge(d):
    now = time.time(); d.setdefault('calls', []); d.setdefault('limits', {}); d.setdefault('outs', []); d.setdefault('films', [])
    seen = {(c.get('j'), c['t'], c['m']) for c in d['calls']}
    d['calls'] += [{**c, 'j': job} for c in mine.get('calls', []) if (job, c['t'], c['m']) not in seen]
    d['calls'] = [c for c in d['calls'] if now - c['t'] < 4 * 86400]   # the quota is daily: 4 days is plenty
    seen = {(o.get('j'), o['t'], o['m']) for o in d['outs']}
    d['outs'] = [o for o in d['outs'] + [{**o, 'j': job} for o in mine.get('outs', []) if (job, o['t'], o['m']) not in seen] if now - o['t'] < 4 * 86400]
    for m, l in mine.get('limits', {}).items():
        if l['t'] >= d['limits'].get(m, {}).get('t', 0): d['limits'][m] = l
    calls = mine.get('calls', [])   # the job's file holds every run of this film (a continue run brings it back)
    f = {'job': job, 'strong': sum(c.get('s', 0) for c in calls), 'all': len(calls), 'finished': finished, 'date': time.strftime('%Y-%m-%d')}
    d['films'] = [x for x in d['films'] if x['job'] != job][-29:] + [f]
    return d

for attempt in range(6):
    sha, d = None, {}
    try:
        with urllib.request.urlopen(urllib.request.Request(API + '?ref=main', headers=H), timeout=30) as r:
            j = json.load(r); sha = j['sha']; d = json.loads(base64.b64decode(j['content']))
    except urllib.error.HTTPError as e:
        if e.code != 404: print('could not read the AI use file:', e.code); time.sleep(5); continue
    body = {'message': f'AI use: {job}', 'branch': 'main', 'content': base64.b64encode(json.dumps(merge(d), separators=(',', ':')).encode()).decode(),
            'committer': {'name': 'paper-mysteries-bot', 'email': 'bot@users.noreply.github.com'}, **({'sha': sha} if sha else {})}
    try:
        urllib.request.urlopen(urllib.request.Request(API, data=json.dumps(body).encode(), headers=H, method='PUT'), timeout=30)
        print(f'AI use saved: {job} used {len(mine.get("calls", []))} answers'); break
    except urllib.error.HTTPError as e:
        print('saving the AI use failed (', e.code, '), trying again'); time.sleep(3 + attempt * 3)
