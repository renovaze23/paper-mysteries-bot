# The thinking bots. Each reads and writes files in the job folder, so any step can be re-run on its own.
#   python bots/ai.py research <job> [topic]   bot 1: picks a topic (or takes yours), finds the facts with sources -> research.json
#   python bots/ai.py write    <job>           bot 2: the script, 45-55 s, hook first, question last         -> script.json
#   python bots/ai.py cast     <job>           bot 4: the set builder: cast looks and set options            -> cast.json
#   python bots/ai.py direct   <job> [notes]   bot 5: the animator: the shot list                           -> film.json
#   python bots/ai.py inspect  <job>           bot 6: looks at stills of every shot and fixes what is wrong  -> inspect.json
#   python bots/ai.py judge    <job>           bot 9: the scorecard (pass mark 80)                          -> score.json
#   python bots/ai.py package  <job>           bot 10: title, description, tags, pinned comment             -> upload.json
#   python bots/ai.py teach    <job>           bot 12: writes what went wrong into knowledge/LESSONS-auto.md
import json, os, sys, re, datetime, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from brain import ask, knowledge, SearchUnavailable
import validate

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CAT = json.load(open(os.path.join(ROOT, 'engine', 'catalog.json')))
HIST = os.path.join(ROOT, 'data', 'history.json')
def rd(job, n, d=None):
    p = os.path.join(job, n)
    return json.load(open(p)) if os.path.exists(p) else d
def wr(job, n, x): json.dump(x, open(os.path.join(job, n), 'w'), indent=1, ensure_ascii=False); print('wrote', n)
def history(): return json.load(open(HIST)) if os.path.exists(HIST) else []
SYS = ('You are part of an automatic studio that makes "Paper Mysteries": YouTube Shorts (9:16, 45-55 s) about real, strange, '
       'unsolved history mysteries, animated as paper cut-out cartoons in a South Park-like style, with one narrator. '
       'Retention is everything. Facts must be true: legend is marked as legend. Write in plain, vivid, spoken English.')
def sets_brief():
    return '\n'.join(f'- {k}: {s["desc"]}\n  views: ' + '; '.join(f'{v}: {d["desc"]}' for v, d in s['views'].items()) for k, s in CAT['sets'].items())

def wiki(topic, n=2, chars=14000):
    """the top Wikipedia articles for a topic: [{title, url, text}] (free, no key)"""
    import urllib.request, urllib.parse
    get = lambda q: json.loads(urllib.request.urlopen(urllib.request.Request('https://en.wikipedia.org/w/api.php?' + urllib.parse.urlencode({**q, 'format': 'json'}),
                                headers={'User-Agent': 'paper-mysteries-bot/1.0 (personal research tool)'}), timeout=30).read())
    out = []
    try:
        hits = get({'action': 'query', 'list': 'search', 'srsearch': re.sub(r'[()]', ' ', topic), 'srlimit': n})['query']['search']
        for h in hits:
            pg = next(iter(get({'action': 'query', 'prop': 'extracts', 'explaintext': 1, 'titles': h['title'], 'redirects': 1})['query']['pages'].values()))
            if pg.get('extract'): out.append({'title': pg['title'], 'url': 'https://en.wikipedia.org/wiki/' + urllib.parse.quote(pg['title'].replace(' ', '_')), 'text': pg['extract'][:chars]})
    except Exception as e: print('  (Wikipedia not reachable:', e, ')')
    return out

# ---------- bot 1: the researcher ----------
def research(job, topic=None):
    done = [h['topic'] for h in history()]
    if not topic:
        pick = ask(f'''Pick ONE real historical mystery for our next Short. Rules:
- It must be filmable with ONLY these sets (we cannot draw anything else yet):
{sets_brief()}
- Strange, specific, and unsolved or disputed; a hook a viewer cannot scroll past.
- Not one we already made: {json.dumps(done)}.
- Prefer stories with people who vanish, impossible clues, objects left behind, a date and a place.
Answer JSON: {{"topic": "short name with year", "why": "one line", "candidates": ["two other options"]}}''', SYS, want_json=True, temperature=1.0)
        topic = pick['topic']; print('topic:', topic, '-', pick.get('why'))
    q = f'''Research this history mystery for a 50-second Short: {topic}.
Find: what happened (date, place with latitude/longitude, the people with names and roles), the strangest verifiable details
(objects left behind, times, numbers, quotes), what investigators found, the main theories, what is legend versus fact,
and what is still unexplained. Be precise with numbers and dates; say when sources disagree.'''
    try: text, src = ask(q, SYS, search=True, temperature=.3)
    except SearchUnavailable as e:
        # no free Google Search on this key: read Wikipedia instead (free, no key) and work from that
        print('  Google Search is not available on this key (', str(e)[:80], '): reading Wikipedia instead')
        pages = wiki(topic)
        if not pages: print('  (nothing found on Wikipedia: the brain works from what it knows; the judge checks the facts)')
        notes = '\n\n'.join(f'=== {p["title"]} ({p["url"]})\n{p["text"]}' for p in pages)
        text = ask(q + ('\nUse ONLY these encyclopedia articles for facts, and say what they do not cover:\n' + notes if pages else ''), SYS, temperature=.3)
        src = [{'title': p['title'], 'url': p['url']} for p in pages]
    facts = ask(f'''Turn these research notes into JSON for the writer.
NOTES:\n{text}\nSOURCES: {json.dumps(src[:12])}
JSON shape: {{"topic": "", "year": 0, "date": "YYYY-MM-DD or empty", "place": "", "lat": 0.0, "lon": 0.0,
"people": [{{"id": "short_id", "name": "", "role": "", "look": "what they would wear then, hair, beard"}}],
"facts": ["one checked fact per item, the strangest first"], "theories": ["short names"], "legend": ["claims that are only legend"],
"unexplained": "the open question", "sources": [{{"title": "", "url": ""}}]}}''', SYS, want_json=True, temperature=.2)
    facts['sources'] = facts.get('sources') or src[:8]
    wr(job, 'research.json', facts)

# ---------- bot 2: the writer ----------
def write(job):
    r = rd(job, 'research.json')
    s = ask(f'''Write the narration for a Paper Mysteries Short about: {r["topic"]}.
RESEARCH: {json.dumps(r, ensure_ascii=False)}
CHANNEL RULES:\n{knowledge("RETENTION.md", "SKILL.md")}
Write 11 to 14 lines, 115 to 140 words in total (45-55 s spoken). Line 1 is the strangest fact, NO date or place in it; the date
and place come in line 2. Each line a short spoken sentence (5-14 words); each beat stranger than the last; a second open
loop by the middle; theories near the end; the LAST line is a direct question to the viewer. Only facts from the research;
mark legend as "one story says". Write numbers as digits in "text" and spelled out in "say" (e.g. text "In 1872," say "In
eighteen seventy-two,"). Pick 6-10 caption keywords (single words that appear in the lines: names, numbers, shocking words).
JSON: {{"title_idea": "", "lines": [{{"id": "l1", "text": "", "say": ""}}], "keywords": [], "music_key": "D minor"}}''', SYS, want_json=True, temperature=.9)
    for i, l in enumerate(s['lines']): l['id'] = f'l{i + 1}'; l.setdefault('say', l['text'])
    n = sum(len(l['text'].split()) for l in s['lines']); print('words:', n)
    wr(job, 'script.json', s)

# ---------- bot 4: the set builder (cast and sets) ----------
def cast(job):
    r, s = rd(job, 'research.json'), rd(job, 'script.json')
    c = ask(f'''You design the cast and dress the sets for this Short.
SCRIPT: {json.dumps(s["lines"], ensure_ascii=False)}
PEOPLE: {json.dumps(r.get("people", []), ensure_ascii=False)}
SETS WE HAVE: {json.dumps({k: {"desc": v["desc"], "opts": v["opts"]} for k, v in CAT["sets"].items()}, ensure_ascii=False)}
CHARACTER VOCABULARY (use only these values): {json.dumps(CAT["cast"])}
Make 1 to 4 characters (only people the script needs on screen), period-correct, each clearly different at a glance (colours,
hats, hair, beards). Colours as hex. Fill each set's options that the story needs (names painted on ships, names on coat pegs...).
JSON: {{"cast": {{"id": {{"name": "", "role": "", "kind": "", "main": "#hex", "trouser": "#hex", "hat": "", "hatCol": "#hex",
"skin": "#hex", "hair": "#hex", "hairStyle": "", "face": {{"beard": false, "moustache": false}}}}}}, "sets": {{"set_name": {{"option": "value"}}}}}}''', SYS, want_json=True, temperature=.7)
    for k, v in list(c.get('cast', {}).items()):
        for f, vals in (('kind', CAT['cast']['kind']), ('hat', CAT['cast']['hat']), ('hairStyle', CAT['cast']['hairStyle'])):
            if v.get(f) not in vals: v[f] = vals[0]
    wr(job, 'cast.json', c)

# ---------- bot 5: the animator / director ----------
def direct(job, notes=''):
    s, c, r = rd(job, 'script.json'), rd(job, 'cast.json'), rd(job, 'research.json')
    lessons = knowledge('LESSONS-auto.md')[-6000:]
    prompt = f'''You are the director. Write the shot list for this Short as JSON for our paper-cartoon engine.
SCRIPT LINES: {json.dumps(s["lines"], ensure_ascii=False)}
CAST: {json.dumps(c["cast"], ensure_ascii=False)}
PLACE: {r.get("place")} lat {r.get("lat")} lon {r.get("lon")}, date {r.get("date") or r.get("year")}
ENGINE CATALOG (use only what is listed): {json.dumps(CAT, ensure_ascii=False)}
RULES:
- Shots play in order. Each shot starts on a word: "line" is the line id, "from_word" a word of that line (omit it to start at
  the line's first word; write "word#2" for the second time a word is said). The first shot has no from_word.
- A new shot every 1.5 to 3 s of speech (about 4 to 8 spoken words); 16 to 26 shots. Cut on key words.
- Frame 0 shows the mystery itself with people in it and movement: never empty scenery first.
- Choose the view whose description fits the words. Put cast on the view's named spots. Use "frame" medium/closeup on a
  character for reactions (faces change on key words with "emo2" and "emo2_word"). Use "vanish_word" for people vanishing.
- Overlays: a map on the place and date line, a calendar for date spans, cards for theories (each on its word), a counter for
  a big number, portraits to introduce people, a stamp at the end (UNSOLVED). At most one overlay per shot; at least 4 in all.
- Camera: push_in on reveals, handheld for tension, shake_word on a shock word. Moods from the catalog; keep a scene's mood
  consistent across its shots. Add "sfx" on words where a sound helps (knock, creak, whistle, thunder...).
- The last shot ends the film on the question: a push_in on the key image.
LESSONS FROM EARLIER FILMS:\n{lessons}
{("DIRECTOR NOTES TO FIX THIS TIME:" + chr(10) + notes) if notes else ""}
JSON: {{"shots": [{{"line": "l1", "from_word": "word", "set": "", "view": "", "mood": "", "cast": [{{"who": "", "spot": "", "emo": "",
"look": [0, 0], "action": "stand", "emo2": "", "emo2_word": "", "vanish_word": ""}}], "camera": {{"move": "push_in", "handheld": 1,
"shake_word": ""}}, "frame": {{"type": "medium", "on": ""}}, "overlay": {{"type": "map", "...": "..."}}, "fx": [], "sfx": [{{"type": "", "word": ""}}]}}]}}'''
    best = None; errs = []
    def shots_of(out):
        """the shot list, whatever shape a smaller model wraps it in"""
        if isinstance(out, list): return out if all(isinstance(x, dict) for x in out) else None
        if isinstance(out, dict):
            if isinstance(out.get('shots'), list): return out['shots']
            for v in out.values():
                got = shots_of(v)
                if got and isinstance(got[0], dict) and 'line' in got[0]: return got
        return None
    for k in range(4):
        try: out = ask(prompt + (f'\n\nYOUR LAST ANSWER HAD THESE ERRORS, FIX THEM ALL:\n' + '\n'.join(errs) if errs else ''), SYS, want_json=True, temperature=.7 if k == 0 else .4)
        except Exception as e: print(f'director round {k + 1}: no answer ({str(e)[:200]})'); out = None
        shots = shots_of(out)
        if not shots: errs = ['Your answer had no "shots" list. Answer with JSON {"shots": [...]} exactly as shown.']; print(f'director round {k + 1}: no shot list'); continue
        film = {'title': s.get('title_idea', r['topic']), 'voice': 'en-US-AndrewMultilingualNeural', 'music': {'key': s.get('music_key', 'D minor')},
                'sets': c.get('sets', {}), 'cast': c['cast'], 'keywords': s.get('keywords', []), 'lines': s['lines'], 'shots': shots}
        try: film = validate.clean(film, CAT); errs = validate.check(film, CAT)
        except Exception as e: errs = [f'the shot list could not be read: {e}']; print(f'director round {k + 1}:', errs[0]); continue
        print(f'director round {k + 1}: {len(film["shots"])} shots, {len(errs)} errors')
        if best is None or len(errs) < len(best[1]): best = (film, errs)
        if not errs: break
        for e in errs[:8]: print('  ', e)
    if best is None:
        # no usable shot list at all (e.g. the AI's daily quota ran out): keep the previous film if there is one
        if os.path.exists(os.path.join(job, 'film.json')): print('director: no new shot list; keeping the previous one'); return
        raise SystemExit('the director got no usable shot list from the AI (its free daily quota may be used up: try again tomorrow)')
    film, errs = best
    wr(job, 'film.json', film)
    if errs: wr(job, 'film_errors.json', errs)

# ---------- bot 6: the inspector ----------
def inspect(job, sheet):
    film = rd(job, 'film.json')
    shots = [{'n': i, 'line': next((l['text'] for l in film['lines'] if l['id'] == s['line']), ''), 'from_word': s.get('from_word'), 'set': s['set'], 'view': s['view'],
              'cast': [c.get('who') for c in s.get('cast', [])], 'frame': s.get('frame'), 'overlay': (s.get('overlay') or {}).get('type')} for i, s in enumerate(film['shots'])]
    rep = ask(f'''You are the picture inspector. The image is a contact sheet: one still from the middle of every shot, numbered in
reading order (left to right, top to bottom), starting at 0. The shot list: {json.dumps(shots, ensure_ascii=False)}
Check each still against the audit (only what you can see): is the subject whole, in frame, readable on a phone, lit, not
blocked by a foreground object? Are characters cut off, too small, edge-on or missing when the shot lists them? Is a frame
mostly black or blank? Does the picture fit the words? Captions at the bottom are expected; ignore them.
AUDIT RULES:\n{knowledge("SKILL.md")[:6000]}
For each problem, give a fix using ONLY the catalog's views and options (change "view", "frame", "mood", "camera", spots).
CATALOG: {json.dumps({k: list(v["views"]) for k, v in CAT["sets"].items()})}
JSON: {{"problems": [{{"shot": 0, "what": "", "fix": {{"view": "", "frame": {{"type": "wide"}}, "mood": ""}}}}], "ok_shots": [0]}}''', SYS, want_json=True, images=[sheet], temperature=.2)
    fixed = 0
    for p in rep.get('problems', []):
        i, fx = p.get('shot'), p.get('fix') or {}
        if not isinstance(i, int) or not (0 <= i < len(film['shots'])): continue
        s = film['shots'][i]
        for k2, v2 in fx.items():
            if k2 == 'view' and v2 not in CAT['sets'][s['set']]['views']: continue
            if v2 in ('', None, {}): continue
            s[k2] = v2; fixed += 1
    film = validate.clean(film, CAT)
    if not validate.check(film, CAT): wr(job, 'film.json', film)
    rep['fixed'] = fixed; wr(job, 'inspect.json', rep)

# ---------- bot 9: the judge ----------
def judge(job, sheet):
    film, qa = rd(job, 'film.json'), rd(job, 'qa_audio.json', {})
    sc = ask(f'''Score this Short on the scorecard, strictly, like an expert YouTube Shorts producer. The image is a contact sheet of
one still per shot in order. Script: {json.dumps([l["text"] for l in film["lines"]], ensure_ascii=False)}
Shots: {len(film["shots"])}; overlays: {[s["overlay"]["type"] for s in film["shots"] if s.get("overlay")]}
Sound check: {json.dumps(qa)}. Picture gate: {json.dumps(rd(job, "qa_video.json", {}))}
SCORECARD:\n{knowledge("SCORECARD.md")}
JSON: {{"areas": [{{"area": "", "points": 0, "max": 0, "why": ""}}], "total": 0, "fixes": ["the most valuable concrete fixes, for the director"]}}''', SYS, want_json=True, images=[sheet], temperature=.2)
    sc['total'] = sum(int(a.get('points', 0)) for a in sc.get('areas', [])) or sc.get('total', 0)
    print('score:', sc['total']); wr(job, 'score.json', sc)

# ---------- bot 10: the packager ----------
def package(job):
    film, r = rd(job, 'film.json'), rd(job, 'research.json')
    p = ask(f'''Write the YouTube upload for this Short. Script: {json.dumps([l["text"] for l in film["lines"]], ensure_ascii=False)}
Topic: {r["topic"]}. Sources: {json.dumps(r.get("sources", [])[:5])}
- title: a curiosity gap, under 60 characters, ends with one emoji and " #shorts"; never gives the answer.
- description: 2-3 short sentences that deepen the mystery with hashtags blended into the words (#history #mystery and 2-3
  topic tags), then a blank line, "Sources:" and 2-3 source names, then "New mystery every week. Subscribe to Paper Mysteries."
- tags: 12-18 tags; start with: history, mystery, unsolved mysteries, history mysteries, paper mysteries, animated history,
  history shorts, true story; then topic tags (names, place, year).
- pinned: a pinned comment that adds one extra surprising fact and asks viewers for their theory, with one emoji.
JSON: {{"title": "", "description": "", "tags": [], "pinned": ""}}''', SYS, want_json=True, temperature=.8)
    p['title'] = p['title'][:95]; p['category'] = '27'   # Education
    wr(job, 'upload.json', p)

# ---------- bot 12: the teacher ----------
def teach(job):
    notes = {'inspect': rd(job, 'inspect.json', {}).get('problems', []), 'score': rd(job, 'score.json', {}), 'audio': rd(job, 'qa_audio.json', {}),
             'video': rd(job, 'qa_video.json', {}), 'errors': rd(job, 'film_errors.json', [])}
    t = ask(f'''You keep the studio's lessons. From this film's checks, write 1 to 5 short, general, reusable lessons for the
director (what to do differently next time), only ones not already in the existing lessons. Notes: {json.dumps(notes, ensure_ascii=False)[:12000]}
EXISTING LESSONS:\n{knowledge("LESSONS-auto.md")[-5000:]}
JSON: {{"lessons": ["..."]}}''', SYS, want_json=True, temperature=.3)
    ls = [l for l in t.get('lessons', []) if l.strip()]
    if ls:
        p = os.path.join(ROOT, 'knowledge', 'LESSONS-auto.md'); new = not os.path.exists(p)
        with open(p, 'a') as f:
            if new: f.write('# Lessons the bots learned (written by the teacher bot after each film)\n')
            f.write(f'\n## {datetime.date.today()} {rd(job, "research.json", {}).get("topic", "")}\n' + ''.join(f'- {l}\n' for l in ls))
    print('lessons:', ls)

if __name__ == '__main__':
    cmd, job = sys.argv[1], sys.argv[2]; rest = sys.argv[3:]
    if cmd == 'research': research(job, ' '.join(rest) or None)
    elif cmd == 'write': write(job)
    elif cmd == 'cast': cast(job)
    elif cmd == 'direct': direct(job, ' '.join(rest))
    elif cmd == 'inspect': inspect(job, rest[0])
    elif cmd == 'judge': judge(job, rest[0])
    elif cmd == 'package': package(job)
    elif cmd == 'teach': teach(job)
    else: raise SystemExit('unknown step ' + cmd)
