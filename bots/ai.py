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
from brain import ask as _ask, knowledge, SearchUnavailable, QuotaOut
# writing, directing, inspecting and judging need a strong model; only the packager and the teacher may use a light one
def ask(*a, **k): return _ask(*a, strong=k.pop('strong', True), **k)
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
        topic = re.split(r'\s+[-–—:]\s+', pick['topic'])[0][:80]; print('topic:', topic, '-', pick.get('why'))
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
    fix = ''
    for k in range(3):
        s = ask(f'''Write the narration for a Paper Mysteries Short about: {r["topic"]}.
RESEARCH: {json.dumps(r, ensure_ascii=False)}
CHANNEL RULES:\n{knowledge("RETENTION.md", "SKILL.md")}
Write 11 to 14 lines, 115 to 140 words in total (45-55 s spoken). Line 1 is the strangest fact, NO date or place in it; the date
and place come in line 2. Each line a short spoken sentence (5-14 words); each beat stranger than the last; a second open
loop by the middle; theories near the end; the LAST line is a direct question to the viewer. Only facts from the research;
mark legend as "one story says". Write numbers as digits in "text" and spelled out in "say" (e.g. text "In 1872," say "In
eighteen seventy-two,"). Pick 6-10 caption keywords (single words that appear in the lines: names, numbers, shocking words).
JSON: {{"title_idea": "", "lines": [{{"id": "l1", "text": "", "say": ""}}], "keywords": [], "music_key": "D minor"}}''' + fix, SYS, want_json=True, temperature=.9)
        n = sum(len(l.get('text', '').split()) for l in s.get('lines', []))
        bad = ([f'it has {n} words: it must have 115 to 140'] if not 115 <= n <= 140 else []) + ([] if s.get('lines') and s['lines'][-1].get('text', '').strip().endswith('?') else ['the last line must be a question to the viewer'])
        if not bad: break
        print('writer: ' + '; '.join(bad)); fix = '\nYOUR LAST SCRIPT WAS WRONG: ' + '; '.join(bad) + '. Write it again, fixing that.\nLAST SCRIPT: ' + json.dumps(s.get('lines', []), ensure_ascii=False)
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
RULES:
- The viewer must SEE everyone the narration shows. Read every line and make a character for every person or group it puts in
  the picture, named or not: "his valet", "fishermen", "a witness", "a rider", "five men", "the guards", "a masked stranger".
  A group is played by one or two characters (fisherman_1, fisherman_2). 2 to 7 characters in all.
- Each character is ONE person for the whole film: never plan one character to play two people.
- An unnamed character's "name" and "role" say what they are ("A Fisherman" / "fisherman who found the body"), so the
  director can match them to the words.
- A masked person gets "face": {{"mask": true}} (or a colour); a cloaked or hooded figure gets hat "hood".
- Animals the story needs on their own (a dog, a horse with no rider) are characters too, with kind from "animal_kind". A horse
  or mule that someone rides needs no character: the director uses the action "ride:horse" and its colour.
- Period-correct clothes; each character clearly different at a glance: a different coat colour for each (clear, distinct hues:
  deep red, navy, bottle green, mustard, grey, plum, tan; not everyone in brown or black), a different hat, different hair and
  facial hair. Famous people dressed as they are remembered (Napoleon: hat "bicorne", navy coat). Colours as hex.
- Fill each set's options that the story needs (names painted on ships, a portrait, the era of the town...).
JSON: {{"cast": {{"id": {{"name": "", "role": "", "kind": "", "main": "#hex", "trouser": "#hex", "hat": "", "hatCol": "#hex",
"skin": "#hex", "hair": "#hex", "hairStyle": "", "face": {{"beard": false, "moustache": false, "mask": false}}}}}}, "sets": {{"set_name": {{"option": "value"}}}}}}''', SYS, want_json=True, temperature=.7)
    kinds = CAT['cast']['kind'] + CAT['cast'].get('animal_kind', [])
    for k, v in list(c.get('cast', {}).items()):
        for f, vals in (('kind', kinds), ('hat', CAT['cast']['hat']), ('hairStyle', CAT['cast']['hairStyle'])):
            if v.get(f) not in vals: v[f] = vals[0]
        if isinstance(v.get('face'), dict) and v['face'].get('mask') in (False, '', None): v['face'].pop('mask', None)
    distinct(c.get('cast', {}))
    wr(job, 'cast.json', c)

COATS = ['#8a1e22', '#1f3a6a', '#2e5a34', '#b8892a', '#6a6e74', '#5a2a5a', '#a87a4a', '#2a5a6a', '#7a3a1a', '#d0c8b0']
def _rgb(h):
    try: h = str(h).lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
    except ValueError: return (80, 60, 40)
def _dist(a, b): return sum((x - y) ** 2 for x, y in zip(_rgb(a), _rgb(b))) ** .5
def distinct(cast):
    """two people who look alike at a glance (same build, hat, hair, beard, a close coat colour) are told apart: the later one
    gets a coat colour far from everyone's, and another hat or beard when those match too"""
    people = [(k, v) for k, v in cast.items() if v.get('kind') not in CAT['cast'].get('animal_kind', [])]
    hats = [h for h in ('none', 'flatcap', 'knit', 'feather', 'bowler', 'tophat') if h in CAT['cast']['hat']]
    for i, (k, v) in enumerate(people):
        for k2, w in people[:i]:
            f1, f2 = v.get('face') or {}, w.get('face') or {}
            score = (v.get('kind') == w.get('kind')) + 2 * (v.get('hat') == w.get('hat')) + (v.get('hairStyle') == w.get('hairStyle')) \
                + (bool(f1.get('beard')) == bool(f2.get('beard')) and bool(f1.get('moustache')) == bool(f2.get('moustache'))) + 2 * (_dist(v.get('main'), w.get('main')) < 100)
            if score < 4 or (v.get('hat') != w.get('hat') and score < 5) or f1.get('mask') or v.get('hat') == 'hood': continue
            used = [x.get('main') for _, x in people if x is not v]
            v['main'] = max(COATS, key=lambda col: min([_dist(col, u) for u in used] or [999]))
            if v.get('hat') == w.get('hat') and v.get('hat') not in ('coif', 'camelaucum', 'bicorne'):
                taken = {x.get('hat') for _, x in people}; v['hat'] = next((h for h in hats if h not in taken), v['hat'])
            elif bool(f1.get('beard')) == bool(f2.get('beard')): v.setdefault('face', {})['beard'] = not f1.get('beard')
            print(f'  cast: {k} looked like {k2}; now coat {v["main"]}, hat {v.get("hat")}')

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
THE PICTURE FOLLOWS THE WORDS (most important; a checker rejects shot lists that break these):
- Under every phrase, show exactly who and what it names, doing what it says: "rode into the dark on his mule" = that person
  with action "ride:mule" on a road or street at night; "carrying a masked stranger on his mule" = an animal character of kind
  "mule" and both people with action "ride:<mule id>" (two can share one mount), or "carry:<id>" for a body;
  "fishermen dragged Giovanni from the river" = fisherman characters with "drag:giovanni" and giovanni with action "lie" on a
  riverbank; "stabbed" = "stab" or the body lying; "a witness saw" = the witness character watching. Named people are in the
  shot when their name is said (or as a portrait). Each character plays only themselves.
- The place is the place the words say: an alley is town/alley_night, a street a town street, a river a riverbank or bridge,
  a church a nave, a study the manor study. Never put a scene in a place that contradicts the words (no graveyard for an alley).
- Faces match the story: in a murder or a disappearance, faces are worried, scared, shock, sad, dazed, angry or calm, not happy
  or giddy. A villain may be smug. Change a face on the word that causes it (emo2 + emo2_word).
- "vanish_word" is the word where the vanishing is SAID and must come at least 2 words after the shot starts, so the viewer
  sees the person first, and never in a shot with a map, calendar, newspaper or document card (it covers them). A dead person is "emo": "dead" with action "lie".
- Objects the words name are SHOWN on their word: "his fur coat was found" = a cards overlay item {{"icon": "coat", "label": "Fur
  coat", "word": "coat"}} (icons: see the catalog's "icons"), or someone holding it ("hold:letter", "hold:lantern"...). A carriage,
  a stable, a barn or an outhouse in the words = the view that has one (town/carriage, farm/stable, farm/outhouse...).
- Cut often: a shot lasts at most 8 words (about 3 s); a long sentence gets 2-3 shots, each cut on a key word.
- The hook (the first line) must show its strange event clearly: the person on screen, then the event happening on its word.
- A calendar for "N days" or "N weeks" gives "days": N (from the start date). A white horse: "mount_col": "#f2efe6".
- Use "shows": one short sentence per shot saying what the picture shows; it must match the words of that shot.
- Choose the view whose description fits the words. Put cast on the view's named spots. Use "frame" medium/closeup on a
  character for reactions. Mix wide shots (who, where) with medium and closeup (faces).
- Overlays: a map on the place and date line, a calendar for date spans, cards for theories (each on its word), a counter for
  a big number, portraits to introduce people, a stamp at the end (UNSOLVED). At most one overlay per shot; at least 4 in all.
- Camera: push_in on reveals, handheld for tension, shake_word on a shock word. Moods from the catalog; keep a scene's mood
  consistent across its shots. Add "sfx" on words where a sound helps (knock, creak, whistle, thunder...).
- The last shot ends the film on the question: a push_in on the key image.
LESSONS FROM EARLIER FILMS:\n{lessons}
{("DIRECTOR NOTES TO FIX THIS TIME:" + chr(10) + notes) if notes else ""}
JSON: {{"shots": [{{"line": "l1", "from_word": "word", "shows": "", "set": "", "view": "", "mood": "", "cast": [{{"who": "", "spot": "", "emo": "",
"look": [0, 0], "action": "stand", "mount_col": "", "emo2": "", "emo2_word": "", "vanish_word": ""}}], "camera": {{"move": "push_in", "handheld": 1,
"shake_word": ""}}, "frame": {{"type": "medium", "on": ""}}, "overlay": {{"type": "map", "...": "..."}}, "fx": [], "sfx": [{{"type": "", "word": ""}}]}}],
"add_cast": {{"new_id": {{"...": "only if the words show someone the cast lacks: same fields as the cast"}},
 "existing_id": {{"role": "only to say what an existing character also is, e.g. farmer, witness"}}}}}}'''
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
    prev = rd(job, 'film.json') if notes else None   # a re-direct after the judge or inspector revises the last film, not a blank page
    last = prev['shots'] if prev else None; kinds = CAT['cast']['kind'] + CAT['cast'].get('animal_kind', [])
    for k in range(5):
        ask_now = prompt
        if last: ask_now += '\n\nYOUR LAST SHOT LIST (revise it: keep what works, change what the errors and notes say):\n' + json.dumps({'shots': last}, ensure_ascii=False)
        if errs: ask_now += '\n\nTHE CHECKER FOUND THESE ERRORS IN IT, FIX THEM ALL:\n' + '\n'.join(errs[:40])
        try: out = ask(ask_now, SYS, want_json=True, temperature=.7 if k == 0 and not last else .35)
        except (Exception, SystemExit) as e: print(f'director round {k + 1}: no answer ({str(e)[:200]})'); continue   # keep the best plan and its errors
        shots = shots_of(out)
        if not shots: errs = ['Your answer had no "shots" list. Answer with JSON {"shots": [...]} exactly as shown.']; print(f'director round {k + 1}: no shot list'); continue
        # the director may add a character the cast bot forgot ("add_cast": {id: {...}}), never replace one
        for cid, cv in ((out.get('add_cast') if isinstance(out, dict) else None) or {}).items():
            if isinstance(cv, dict) and cid in c['cast'] and cv.get('role') and set(cv) <= {'role', 'name'}:   # say what an existing character is
                c['cast'][cid]['role'] = f"{c['cast'][cid].get('role', '')}; {cv['role']}".strip('; '); print('  director set role of', cid); wr(job, 'cast.json', c); continue
            if isinstance(cv, dict) and cid not in c['cast']:
                for f, vals in (('kind', kinds), ('hat', CAT['cast']['hat']), ('hairStyle', CAT['cast']['hairStyle'])):
                    if cv.get(f) not in vals: cv[f] = vals[0]
                c['cast'][cid] = cv; print('  director added', cid); wr(job, 'cast.json', c)
        film = {'title': s.get('title_idea', r['topic']), 'voice': 'en-US-AndrewMultilingualNeural', 'music': {'key': s.get('music_key', 'D minor')},
                'sets': c.get('sets', {}), 'cast': c['cast'], 'keywords': s.get('keywords', []), 'lines': s['lines'], 'shots': shots}
        try: film = validate.clean(film, CAT); errs = validate.check(film, CAT)
        except Exception as e: errs = [f'the shot list could not be read: {e}']; print(f'director round {k + 1}:', errs[0]); continue
        print(f'director round {k + 1}: {len(film["shots"])} shots, {len(errs)} errors')
        if best is None or len(errs) < len(best[1]): best = (json.loads(json.dumps(film)), errs)
        last = film['shots']
        if not errs: break
        for e in errs[:8]: print('  ', e)
    if best is None:
        # no usable shot list at all (e.g. the AI's daily quota ran out): keep the previous film if there is one
        if os.path.exists(os.path.join(job, 'film.json')): print('director: no new shot list; keeping the previous one'); return
        raise SystemExit('the director got no usable shot list from the AI (its free daily quota may be used up: try again tomorrow)')
    film, errs = best
    wr(job, 'film.json', film)
    if errs: wr(job, 'film_errors.json', errs)
    elif os.path.exists(os.path.join(job, 'film_errors.json')): os.remove(os.path.join(job, 'film_errors.json'))

# ---------- bot 6: the inspector ----------
def inspect(job, sheet):
    film = rd(job, 'film.json'); said = validate.spans(film)
    shots = [{'n': i, 'words': said[i], 'shows': s.get('shows', ''), 'set': s['set'], 'view': s['view'],
              'cast': [{k: c.get(k) for k in ('who', 'spot', 'action', 'emo') if c.get(k)} for c in s.get('cast', [])], 'frame': s.get('frame'),
              'overlay': (s.get('overlay') or {}).get('type')} for i, s in enumerate(film['shots'])]
    people = {k: f"{v.get('name', k)} ({v.get('role', '')})" for k, v in film['cast'].items()}
    rep = ask(f'''You are the picture inspector. The image is a contact sheet: one still from the middle of every shot, numbered in
reading order (left to right, top to bottom), starting at 0. Each shot plays under its "words".
SHOTS: {json.dumps(shots, ensure_ascii=False)}
CAST: {json.dumps(people, ensure_ascii=False)}
For EVERY still ask two things, and report each failure:
1. Does the picture show what its words say? The people named or described are visible and recognisable; they DO what the
   words say (ride, carry, drag, lie dead, stab, point...); the place matches (an alley looks like an alley, a river like a
   river); the faces fit the moment (no smiles in a murder). A viewer with the sound off should follow the story.
2. Is it a good picture? Subject whole and in frame, readable on a phone, lit, not blocked by a foreground object; characters
   not cut off, tiny, edge-on or missing; not mostly black or blank. Captions at the bottom are expected; ignore them.
AUDIT RULES:\n{knowledge("SKILL.md")[:5000]}
For each problem give a fix in the shot's own fields, using ONLY catalog values: "set" + "view", "frame", "mood", "camera",
"cast" (the whole new cast list for that shot: who, spot, action, emo). If no field can fix it, leave "fix" empty and say what the
director must change in "what".
CATALOG VIEWS: {json.dumps({k: {v: d["desc"][:90] for v, d in st["views"].items()} for k, st in CAT["sets"].items()}, ensure_ascii=False)}
ACTIONS: {json.dumps(CAT["cast"]["action"])}  FACES: {json.dumps(CAT["cast"]["emo"])}
JSON: {{"problems": [{{"shot": 0, "what": "", "fix": {{"view": "", "cast": [{{"who": "", "spot": "", "action": "", "emo": ""}}]}}}}], "ok_shots": [0]}}''', SYS, want_json=True, images=[sheet], temperature=.2)
    base = len(validate.check(validate.clean(json.loads(json.dumps(film)), CAT), CAT)); fixed, unfixed = 0, []
    for p in rep.get('problems', []):
        i, fx = p.get('shot'), {k: v for k, v in (p.get('fix') or {}).items() if v not in ('', None, {}, [])}
        if not isinstance(i, int) or not (0 <= i < len(film['shots'])): continue
        if not fx: unfixed.append(f"shot {i}: {p.get('what', '')}"); continue
        trial = json.loads(json.dumps(film)); s = trial['shots'][i]
        if fx.get('set') in CAT['sets'] and fx.get('view') in CAT['sets'][fx['set']]['views']: s['set'] = fx['set']
        for k2, v2 in fx.items():
            if k2 in ('view', 'frame', 'mood', 'camera', 'cast', 'set'): s[k2] = v2
        try: trial = validate.clean(trial, CAT); n = len(validate.check(trial, CAT))
        except Exception: n = base + 1
        if n <= base and len(trial['shots']) == len(film['shots']): film, base = trial, n; fixed += 1   # keep a fix only if it adds no new error
        else: unfixed.append(f"shot {i}: {p.get('what', '')}")
    wr(job, 'film.json', film)
    rep['fixed'] = fixed; rep['unfixed'] = unfixed; wr(job, 'inspect.json', rep)

# ---------- bot 9: the judge ----------
def judge(job, sheet):
    film, qa = rd(job, 'film.json'), rd(job, 'qa_audio.json', {})
    sc = ask(f'''Score this Short on the scorecard, strictly, like an expert YouTube Shorts producer. The image is a contact sheet of
one still per shot in order. Script: {json.dumps([l["text"] for l in film["lines"]], ensure_ascii=False)}
The words each still plays under, in order (check that every picture shows its words): {json.dumps(validate.spans(film), ensure_ascii=False)}
Checker findings still open: {json.dumps(validate.check(film, CAT)[:20], ensure_ascii=False)}
Shots: {len(film["shots"])}; overlays: {[s["overlay"]["type"] for s in film["shots"] if s.get("overlay")]}
Sound check: {json.dumps(qa)}. Picture gate: {json.dumps(rd(job, "qa_video.json", {}))}
SCORECARD:\n{knowledge("SCORECARD.md")}
JSON: {{"areas": [{{"area": "", "points": 0, "max": 0, "why": ""}}], "total": 0, "fixes": ["the most valuable concrete fixes, for the director: name the shot number and what to change"]}}''', SYS, want_json=True, images=[sheet], temperature=.2)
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
JSON: {{"title": "", "description": "", "tags": [], "pinned": ""}}''', SYS, want_json=True, temperature=.8, strong=False)
    p['title'] = p['title'][:95]; p['category'] = '27'   # Education
    wr(job, 'upload.json', p)

# ---------- bot 12: the teacher ----------
def teach(job):
    notes = {'inspect': rd(job, 'inspect.json', {}).get('problems', []), 'score': rd(job, 'score.json', {}), 'audio': rd(job, 'qa_audio.json', {}),
             'video': rd(job, 'qa_video.json', {}), 'errors': rd(job, 'film_errors.json', [])}
    t = ask(f'''You keep the studio's lessons. From this film's checks, write 1 to 5 short, general, reusable lessons for the
director (what to do differently next time), only ones not already in the existing lessons. Notes: {json.dumps(notes, ensure_ascii=False)[:12000]}
EXISTING LESSONS:\n{knowledge("LESSONS-auto.md")[-5000:]}
JSON: {{"lessons": ["..."]}}''', SYS, want_json=True, temperature=.3, strong=False)
    ls = [l for l in t.get('lessons', []) if l.strip()]
    if ls:
        p = os.path.join(ROOT, 'knowledge', 'LESSONS-auto.md'); new = not os.path.exists(p)
        with open(p, 'a') as f:
            if new: f.write('# Lessons the bots learned (written by the teacher bot after each film)\n')
            f.write(f'\n## {datetime.date.today()} {rd(job, "research.json", {}).get("topic", "")}\n' + ''.join(f'- {l}\n' for l in ls))
    print('lessons:', ls)

def main():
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

if __name__ == '__main__':
    try: main()
    except QuotaOut as e:
        print(f'\nWAITING FOR THE AI: {e}\nThe film is not made with a weaker model: it continues when the free quota resets.'); sys.exit(76)
