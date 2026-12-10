# The conductor: runs the bots in order for one film, in engine/jobs/<job>. Every step writes files, so a stopped run can be
# started again and continues where it left off (finished steps are skipped).
#   python bots/run.py <job> [--topic "..."] [--notes "..."]
# Order: 1 research, 2 write, 4 cast (set builder), 5 direct (animator), 3 voice, 7 sound, 6 inspect (stills + vision),
#        9 judge (on stills, before the long render; below 80 the director gets the fixes and tries again), 8 render,
#        picture gate, 10 package, 11 history, 12 teach.
import json, os, sys, subprocess, shutil, datetime
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..'))
ENG = os.path.join(ROOT, 'engine'); LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar'))
PY = sys.executable
a = sys.argv[1:]; JOBN = a[0]; opt = lambda k, d=None: a[a.index(k) + 1] if k in a and a.index(k) + 1 < len(a) else d
JOB = os.path.join(ENG, 'jobs', JOBN); os.makedirs(JOB, exist_ok=True)
PASS = int(os.environ.get('PASS_MARK', '80'))
has = lambda n: os.path.exists(os.path.join(JOB, n))
rd = lambda n, d=None: json.load(open(os.path.join(JOB, n))) if has(n) else d
def sh(*cmd, env=None, ok=(0,)):
    print('$', ' '.join(str(c) for c in cmd), flush=True)
    r = subprocess.run([str(c) for c in cmd], env={**os.environ, 'LIB': LIB, **(env or {})})
    if r.returncode == 76:   # the strong AI models are out of free quota: stop here; the workflow continues the film tomorrow
        status(stage='waiting for the AI quota (continues automatically)'); print('WAITING'); sys.exit(76)
    if r.returncode not in ok: raise SystemExit(f'step failed ({r.returncode}): {cmd[1] if len(cmd) > 1 else cmd[0]}')
    return r.returncode
def step(name): print(f'\n===== {name} =====', flush=True)
def status(**k):
    s = rd('status.json', {}); s.update(k); json.dump(s, open(os.path.join(JOB, 'status.json'), 'w'), indent=1)

def contact(dirn, out):
    from PIL import Image, ImageDraw
    fs = sorted(f for f in os.listdir(dirn) if f.startswith('s_') and f.endswith('.jpg'))
    ims = [Image.open(os.path.join(dirn, f)) for f in fs]; w, h = 180, 320; cols = 6; rows = (len(ims) + cols - 1) // cols
    sheet = Image.new('RGB', (w * cols, h * rows), 'black'); d = ImageDraw.Draw(sheet)
    for i, im in enumerate(ims): sheet.paste(im.resize((w, h)), ((i % cols) * w, (i // cols) * h)); d.text(((i % cols) * w + 6, (i // cols) * h + 4), str(i), fill=(255, 60, 60))
    sheet.save(out, quality=88); return out

def stills(tag):
    d = os.path.join(JOB, 'out', 'stills_' + tag); shutil.rmtree(d, ignore_errors=True)
    sh('node', os.path.join(ROOT, 'tools', 'stills.mjs'), LIB, ENG, os.path.relpath(JOB, ENG), d)
    return contact(d, os.path.join(JOB, f'sheet_{tag}.jpg'))

step('1 researcher');  has('research.json') or sh(PY, f'{HERE}/ai.py', 'research', JOB, *( [opt('--topic')] if opt('--topic') else []))
status(topic=rd('research.json')['topic'], stage='writing')
step('2 writer');      has('script.json') or sh(PY, f'{HERE}/ai.py', 'write', JOB)
step('4 set builder'); has('cast.json') or sh(PY, f'{HERE}/ai.py', 'cast', JOB)
for rnd in range(3):
    step(f'5 director (round {rnd + 1})')
    if not has('film.json') or (rnd and rd('score.json', {}).get('total', 0) < PASS):
        notes = '\n'.join(rd('score.json', {}).get('fixes', []) + [f'inspector: {u}' for u in rd('inspect.json', {}).get('unfixed', [])]) if rnd else (opt('--notes') or '')
        sh(PY, f'{HERE}/ai.py', 'direct', JOB, notes)
        for f in ('events.json', 'out/mix.wav', 'inspect.json', 'score.json'):
            if has(f): os.remove(os.path.join(JOB, f))
    step('3 voice');   has('voice/words.json') or sh(PY, f'{HERE}/voice.py', JOB)
    step('6 inspector'); s1 = stills('a')
    if not has('inspect.json') and sh(PY, f'{HERE}/ai.py', 'inspect', JOB, s1, ok=(0, 1)) == 0: s1 = stills('b')   # no AI answer: keep the stills as they are
    step('7 sound');   sh('node', os.path.join(ROOT, 'tools', 'render.mjs'), LIB, ENG, JOB, '--events-only'); has('out/mix.wav') or sh(PY, f'{HERE}/mix.py', JOB)
    step('9 judge');   has('score.json') or sh(PY, f'{HERE}/ai.py', 'judge', JOB, s1, ok=(0, 1))
    if not has('score.json'):   # the judge got no AI answer (quota): film it anyway rather than lose the work
        print('judge: no score (AI quota?); going on to the render'); json.dump({'total': PASS, 'unjudged': True, 'fixes': []}, open(os.path.join(JOB, 'score.json'), 'w'))
    sc = rd('score.json', {}).get('total', 0); status(score=sc, stage='judged')
    if sc >= PASS: break
    print(f'score {sc} < {PASS}: the director tries again with the judge\'s fixes')
step('8 renderer')
dl = os.environ.get('DEADLINE', '')   # epoch seconds: the render stops before it and the workflow starts a continue run
r = sh('node', os.path.join(ROOT, 'tools', 'render.mjs'), LIB, ENG, JOB, '--workers', os.environ.get('WORKERS') or str(max(1, (os.cpu_count() or 2) // 2)),
       '--q', os.environ.get('RENDER_Q', 'ss=2'), *(['--deadline', str(int(dl) * 1000)] if dl else []), ok=(0, 75))
if r == 75: status(stage='continuing in the next run'); print('CONTINUE'); sys.exit(75)
sh('ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', f'{JOB}/out/video.mp4', '-i', f'{JOB}/out/mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
   '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-shortest', f'{JOB}/final.mp4')
step('picture gate')
gate = sh(PY, os.path.join(ROOT, 'qa', 'qa_video.py'), JOB, f'{JOB}/final.mp4', f'{JOB}/out/qa', ok=(0, 1))
json.dump({'pass': gate == 0}, open(os.path.join(JOB, 'qa_video.json'), 'w'))
if rd('score.json', {}).get('unjudged'):   # the judge had no AI before the render: an hour later it usually has, so ask again
    step('9 judge (again)'); os.remove(os.path.join(JOB, 'score.json'))
    sh(PY, f'{HERE}/ai.py', 'judge', JOB, s1, ok=(0, 1))
    if not has('score.json'): json.dump({'total': PASS, 'unjudged': True, 'fixes': []}, open(os.path.join(JOB, 'score.json'), 'w'))
step('10 packager'); has('upload.json') or sh(PY, f'{HERE}/ai.py', 'package', JOB, ok=(0, 1))
if not has('upload.json'):   # no AI answer: a plain title and description from the script, so the film is still delivered
    scr = rd('script.json', {}); topic = rd('research.json', {}).get('topic', JOBN)
    json.dump({'title': (scr.get('title_idea') or topic)[:90] + ' #shorts', 'description': ' '.join(l['text'] for l in scr.get('lines', [])[:2]) + ' #history #mystery',
               'tags': ['history', 'mystery', 'unsolved mysteries', 'paper mysteries', 'animated history', 'history shorts', topic], 'pinned': ''},
              open(os.path.join(JOB, 'upload.json'), 'w'), indent=1)
sc = rd('score.json', {}).get('total', 0); audio_ok = rd('qa_audio.json', {}).get('pass', False)
sys.path.insert(0, HERE); import validate   # what the checker still finds in the film as rendered
left = validate.check(rd('film.json'), json.load(open(os.path.join(ENG, 'catalog.json'))))
why = ([f'score {sc}/100 is under {PASS}'] if sc < PASS else []) + (['the judge could not score it'] if rd('score.json', {}).get('unjudged') else []) \
    + ([] if audio_ok else ['the sound check failed']) + ([] if gate == 0 else ['the picture check failed']) \
    + ([f'{len(left)} shot-list problems were left unfixed'] if len(left) > 3 else [])
ready = not why
status(score=sc, audio_pass=audio_ok, picture_pass=gate == 0, ready=ready, not_ready_why=why, checker_left=left[:12], stage='rendered')
step('11 history')   # remember the topic, so a later film never repeats it (the film goes to a draft Release; you post it yourself)
hp = os.path.join(ROOT, 'data', 'history.json'); os.makedirs(os.path.dirname(hp), exist_ok=True)
hist = json.load(open(hp)) if os.path.exists(hp) else []
if not any(h.get('job') == JOBN for h in hist):
    hist.append({'topic': rd('research.json')['topic'], 'job': JOBN, 'score': sc, 'date': str(datetime.date.today())})
    json.dump(hist, open(hp, 'w'), indent=1)
step('12 teacher'); sh(PY, f'{HERE}/ai.py', 'teach', JOB, ok=(0, 1))
print('\nDONE', json.dumps(rd('status.json')))
