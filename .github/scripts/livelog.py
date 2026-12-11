# The live log: while a film is made, its log (the last few hundred lines) is copied every 30 s into one comment on the
# "Studio log" issue, where the web app reads it. Actions logs of a public repository are public anyway; secrets are masked.
#   python .github/scripts/livelog.py <log file> &           (runs until stopped)
#   python .github/scripts/livelog.py <log file> --final <exit code>
# Needs GH_TOKEN, GITHUB_REPOSITORY, GITHUB_RUN_ID and JOB. It never makes the film fail.
import json, os, sys, time, urllib.request, urllib.error
LOG = sys.argv[1]; FINAL = '--final' in sys.argv; CODE = sys.argv[-1] if FINAL else ''
R = os.environ.get('GITHUB_REPOSITORY', ''); RUN = os.environ.get('GITHUB_RUN_ID', ''); JOB = os.environ.get('JOB', '')
STATE = os.path.join(os.environ.get('RUNNER_TEMP', '/tmp'), 'livelog.json')
SECRETS = [v for k in ('GEMINI_API_KEY', 'BRAIN_KEY', 'GH_TOKEN') for v in [os.environ.get(k, '')] if len(v) > 6]
MARK = f'<!-- studio-log run={RUN} job={JOB} -->'

def api(path, data=None, method=None):
    req = urllib.request.Request(f'https://api.github.com/repos/{R}/{path}', data=json.dumps(data).encode() if data is not None else None,
                                 method=method, headers={'Authorization': 'Bearer ' + os.environ['GH_TOKEN'], 'Accept': 'application/vnd.github+json'})
    with urllib.request.urlopen(req, timeout=30) as r: return json.loads(r.read() or 'null')

def where():
    """the Studio log issue and this run's comment in it (made the first time)"""
    st = json.load(open(STATE)) if os.path.exists(STATE) else {}
    if st.get('comment'): return st
    try: api('labels', {'name': 'studio-log', 'color': '8e1f1f', 'description': 'Live film logs for the web app'})
    except urllib.error.HTTPError: pass   # it exists
    found = api('issues?labels=studio-log&state=all&per_page=1')
    num = found[0]['number'] if found else api('issues', {'title': 'Studio log (the web app reads this: please leave it open)', 'labels': ['studio-log'],
        'body': 'Each film run writes its live log in a comment here, and the Paper Mysteries studio web app shows it. Old ones are removed after 14 days.'})['number']
    for c in api(f'issues/{num}/comments?per_page=100'):   # tidy up: logs older than 14 days go
        if time.time() - time.mktime(time.strptime(c['created_at'], '%Y-%m-%dT%H:%M:%SZ')) > 14 * 86400:
            try: api(f'issues/comments/{c["id"]}', method='DELETE')
            except urllib.error.HTTPError: pass
    st = {'issue': num, 'comment': api(f'issues/{num}/comments', {'body': MARK + '\nStarting…'})['id']}
    json.dump(st, open(STATE, 'w')); return st

def body():
    try: lines = open(LOG, errors='replace').read().splitlines()
    except FileNotFoundError: lines = []
    tail = '\n'.join(lines[-400:])[-58000:]
    for s in SECRETS: tail = tail.replace(s, '***')
    tail = tail.replace('```', "'''")
    try: st = json.load(open(os.path.join('engine', 'jobs', JOB, 'status.json')))
    except Exception: st = {}
    end = {'0': 'finished', '75': 'continuing in a new run', '76': 'waiting for the AI quota'}.get(CODE, f'stopped (code {CODE})') if FINAL else 'working'
    return (f'{MARK}\n**{JOB}** · {st.get("topic", "")} · {end} · stage: {st.get("stage", "starting")} · updated {time.strftime("%H:%M")} UTC\n'
            f'<!-- state={end} -->\n```\n{tail}\n```')

def push():
    try: api(f'issues/comments/{where()["comment"]}', {'body': body()}, 'PATCH')
    except Exception as e: print('livelog:', e, file=sys.stderr)

if FINAL: push()
else:
    while True: push(); time.sleep(30)
