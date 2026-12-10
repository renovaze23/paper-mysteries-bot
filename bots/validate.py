# Checks a film.json against the engine catalog before anything is rendered, so a free AI's mistakes never reach the picture.
# clean() quietly repairs what has one right answer (unknown moods, empty fields); check() lists what the director must fix.
#   python bots/validate.py <job>
import json, os, re, sys
norm = lambda s: re.sub(r"[^a-z0-9']", '', str(s).lower())

def _words(text): return [norm(w) for w in text.split()]
def _find(words, w):
    ww, _, n = str(w).partition('#'); k = max(1, int(n or 1)); hits = [i for i, x in enumerate(words) if x.startswith(norm(ww)) and norm(ww)]
    return hits[k - 1] if len(hits) >= k else None

NUM = {'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10, 'eleven': 11, 'twelve': 12,
       'thirteen': 13, 'fourteen': 14, 'fifteen': 15, 'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19, 'twenty': 20, 'thirty': 30, 'forty': 40}
DARK = re.compile(r"\b(murder\w*|kill\w*|dead|death|died|dies|body|bodies|corpse|stab\w*|blood\w*|vanish\w*|disappear\w*|missing|gone|drown\w*|poison\w*|grave|buried|screams?|fear\w*|terrif\w*)\b", re.I)
HAPPY = re.compile(r"\b(happy|happily|laugh\w*|smil\w*|joy\w*|celebrat\w*|cheer\w*|party|feast|proud|grin\w*|delight\w*)\b", re.I)

# words in the narration -> what the picture must show. Each entry: trigger regex -> (what the view text must contain, or the cast must be/do)
PLACES = [(r'alley\w*', r'alley'), (r'streets?', r'street|lane|alley|square|road'), (r'rivers?|riverbank|tiber|thames|seine', r'river'),
          (r'church\w*|basilica|cathedral|chapel', r'church|basilica|nave|chapel'), (r'grave\w*|cemeter\w*|tomb\w*|buried|burial', r'grave|tomb'),
          (r'forest|woods?', r'\bwood|forest'), (r'lighthouse', r'lighthouse'), (r'aboard|deck|ships?', r'ship|deck|steamer|boat'),
          (r'boats?', r'boat'), (r'sea|ocean|atlantic|pacific', r'\bsea|ocean|ship'), (r'bridge', r'bridge'), (r'prison|cell|jail\w*|dungeon', r'prison|cell'),
          (r'square|market\w*|piazza', r'square|market'), (r'bedroom|bed', r'bed'), (r'study|desk', r'study|desk'), (r'kitchen', r'kitchen'),
          (r'mansion|manor', r'manor|study|hall|dining|bedroom'), (r'snow\w*', r'snow'), (r'roads?', r'road|street|lane'),
          (r'stables?|barns?|hayloft|loft', r'stable|barn'), (r'outhouses?|privy|privies|latrines?', r'outhouse|privy'), (r'farm\w*', r'farm|yard|barn|stable'), (r'courtyard|yard', r'yard|court|alley|square|farm|barn|stable')]
ROLES = [(r'fisher\w*', r'fisher'), (r'witness\w*', r'witness'), (r'valet', r'valet'), (r'servants?|maids?|butler', r'servant|maid|butler|valet'),
         (r'guards?|soldiers?', r'guard|soldier'), (r'sailors?|crew|seam[ae]n', r'sailor|crew|seam[ae]n|mate|deckhand'), (r'keepers?', r'keeper'),
         (r'doctors?|physician', r'doctor|physician'), (r'priests?|monks?|nuns?', r'priest|monk|nun|abbot|cardinal|bishop'),
         (r'police\w*|constables?|detectives?', r'police|constable|detective|inspector|officer'), (r'villagers?|townsfolk', r'villager|townsfolk'),
         (r'hunters?', r'hunter'), (r'farmers?', r'farmer'), (r'killers?|murderers?|assassins?', r'killer|murderer|assassin'),
         (r'thie(f|ves)|robbers?|bandits?', r'thie|robber|bandit'), (r'masked|stranger', r'mask|stranger')]
ANIMALS = [(r'horses?|stallion|mare', 'horse'), (r'mules?', 'mule'), (r'dogs?|hounds?', 'dog')]
# objects the words name: a card with the icon, someone holding it, a document/map overlay, or a view that has one
OBJECTS = [(r'coats?|overcoats?|cloaks?|furs?', 'coat', r'coat|cloak'), (r'trousers|breeches|pants', 'trousers', r'trousers'),
           (r'carriages?|coach|coaches|stagecoach|wagons?|carts?', 'carriage', r'carriage|coach|wagon|cart'),
           (r'letters?|notes?|diary|diaries|telegrams?|confession', 'letter', r'letter|document|newspaper|note|diary|book'),
           (r'guns?|pistols?|rifles?|revolvers?|musket', 'gun', r'\bgun|pistol|rifle'), (r'ropes?|noose|hanged', 'rope', r'rope|noose|gallows'),
           (r'bottles?|whisk(?:e)?y|brandy|gin', 'bottle', r'bottle|cup'), (r'candles?', 'candle', r'candle'), (r'axes?|hatchets?', 'axe', r'\baxe|hatchet'),
           (r'blood\w*', 'blood', r'blood|dagger|knife'), (r'lanterns?|lamps?', 'lantern', r'lantern|lamp'), (r'coffins?|caskets?', 'coffin', r'coffin|casket'),
           (r'skeletons?|bones?|skulls?|remains', 'skull', r'skull|bone|skeleton|grave'), (r'trains?|railway|locomotive', 'train', r'train|rail'),
           (r'planes?|aircraft|airplane|aeroplane', 'plane', r'plane|aircraft'), (r'boots?|shoes?', 'boot', r'boot|shoe'),
           (r'knife|knives|daggers?|blade', 'dagger', r'dagger|knife|sword'), (r'keys?', 'key', r'\bkey'), (r'coins?|gold|money|cash|fortune', 'money', r'money|coin|purse|gold'),
           (r'watch|clock', 'clock', r'clock|watch'), (r'footprints?|tracks', 'footprint', r'footprint|track'), (r'rings?', 'ring', r'\bring')]
DEEDS = [(r'rode|ride|rides|riding|galloped|galloping', ('ride',), r'rider|gallop'), (r'carried|carrying|carries', ('carry', 'ride'), r'carr'),
         (r'dragged|dragging|drags', ('drag',), r'drag'), (r'stabbed|stabbing|knifed', ('stab', 'fight', 'lie'), r'stab'),
         (r'dug|digging|dig|exhumed', ('dig',), r'dig|grave_open|coffin'), (r'rowed|rowing', ('row',), r'rowing|row'),
         (r'prayed|praying|prays|knelt|kneeling', ('pray', 'kneel'), r'pray|kneel'), (r'fought|fighting|duel\w*|attacked', ('fight', 'stab'), r'fight|ambush')]

def action_ok(a, cat):
    """an action from the catalog: literal entries, or a pattern entry such as carry:<cast id> / ride:<animal cast id>"""
    if a in cat['cast']['action']: return True
    act, _, arg = str(a).partition(':')
    return bool(arg) and any(x.startswith(act + ':<') for x in cat['cast']['action'])

def positions(film):
    """the spoken-word index each shot starts on (None where it cannot be found)"""
    lines = {l['id']: l for l in film.get('lines', [])}; order = [l['id'] for l in film.get('lines', [])]; out = []
    for s in film.get('shots', []):
        p = None
        if s.get('line') in lines:
            wi = 0 if not s.get('from_word') else _find(_words(lines[s['line']]['text']), s['from_word'])
            if wi is not None: p = sum(len(lines[x]['text'].split()) for x in order[:order.index(s['line'])]) + wi
        out.append(p)
    return out

def spans(film):
    """the words each shot plays under, as text: the inspector and judge compare each picture with them"""
    allw = [w for l in film.get('lines', []) for w in l['text'].split()]; pos = positions(film); out = []
    for i, p in enumerate(pos):
        nxt = next((q for q in pos[i + 1:] if q is not None), len(allw))
        out.append(' '.join(allw[p:nxt]) if p is not None else '')
    return out

def clean(film, cat):
    moods = set(cat['moods'])
    for s in film.get('shots', []):
        for k in [k for k, v in s.items() if v in ('', None, [], {})]: del s[k]
        if s.get('mood') and s['mood'] not in moods: del s['mood']
        if isinstance(s.get('from_word'), str): s['from_word'] = s['from_word'].strip().split()[0] if s['from_word'].strip() else None
        if not s.get('from_word'): s.pop('from_word', None)
        cs = []
        for c in s.get('cast', []) or []:
            c = {k: v for k, v in c.items() if v not in ('', None, [])}
            if c.get('emo') and c['emo'] not in cat['cast']['emo']: c['emo'] = 'worried'
            if c.get('emo2') and c['emo2'] not in cat['cast']['emo']: c['emo2'] = 'shock'
            if c.get('action') and not action_ok(c['action'], cat): c['action'] = 'stand'
            cs.append(c)
        if cs: s['cast'] = cs
        else: s.pop('cast', None)
        f = s.get('frame')
        if f and (f.get('type') not in cat['frame']['type'] or (f.get('type') != 'wide' and f.get('on') not in [c['who'] for c in cs])): s.pop('frame', None)
        if s.get('camera', {}).get('move') not in (None, *cat['camera']['move']): s['camera']['move'] = 'drift'
        if s.get('fx'): s['fx'] = [x for x in s['fx'] if x in cat['fx'] or str(x).startswith('lightning:')]
        if s.get('sfx'): s['sfx'] = [x for x in s['sfx'] if isinstance(x, dict) and x.get('type') in cat['sfx']]
        o = s.get('overlay')
        if o and o.get('type') not in cat['overlays']: s.pop('overlay', None)
        if o and o.get('type') == 'cards':
            for it in o.get('items', []):
                if it.get('icon') not in cat['icons']: it['icon'] = 'question'
    # a shot that starts less than 2 words after the one before it plays as a flash (<0.6 s): drop it, keep the earlier shot
    lines = {l['id']: l for l in film.get('lines', [])}; order = [l['id'] for l in film.get('lines', [])]
    keep, last = [], None
    for s in film.get('shots', []):
        p = None
        if s.get('line') in lines:
            wi = 0 if not s.get('from_word') else _find(_words(lines[s['line']]['text']), s['from_word'])
            if wi is not None: p = sum(len(lines[x]['text'].split()) for x in order[:order.index(s['line'])]) + wi
        if p is not None and last is not None and 0 <= p - last < 2 and keep:
            if s.get('overlay') and not keep[-1].get('overlay'): keep[-1]['overlay'] = s['overlay']
            continue
        keep.append(s)
        if p is not None: last = p
    if film.get('shots'): film['shots'] = keep
    return film

def check(film, cat):
    E = []; lines = {l['id']: l for l in film.get('lines', [])}; order = [l['id'] for l in film.get('lines', [])]
    if not film.get('shots'): return ['no shots']
    words = sum(len(l['text'].split()) for l in film['lines'])
    if not 100 <= words <= 160: E.append(f'the script has {words} words; it needs 115-140')
    if not film['lines'][-1]['text'].strip().endswith('?'): E.append('the last line must be a question to the viewer')
    prev = (-1, -1)
    for i, s in enumerate(film['shots']):
        tag = f'shot {i}'
        if s.get('set') not in cat['sets']: E.append(f'{tag}: unknown set "{s.get("set")}"'); continue
        views = cat['sets'][s['set']]['views']
        if s.get('view') not in views: E.append(f'{tag}: set {s["set"]} has no view "{s.get("view")}" (it has: {", ".join(views)})'); continue
        if s.get('line') not in lines: E.append(f'{tag}: unknown line "{s.get("line")}"'); continue
        li = order.index(s['line'])
        wi = 0 if not s.get('from_word') else _find(_words(lines[s['line']]['text']), s['from_word'])
        if wi is None: E.append(f'{tag}: the word "{s["from_word"]}" is not in {s["line"]} ("{lines[s["line"]]["text"]}")'); continue
        if i == 0 and (li, wi) != (0, 0): E.append('shot 0 must start at the first word of l1 (no from_word)')
        if (li, wi) <= prev: E.append(f'{tag}: starts at or before the previous shot ({s["line"]} "{s.get("from_word")}"); shots must go forward')
        prev = (li, wi)
        spots = views[s['view']]['spots']; here = [c.get('who') for c in s.get('cast', [])]; lw = _words(lines[s['line']]['text'])
        if len(here) != len(set(here)): E.append(f'{tag}: the same cast member is listed twice; each character is one person')
        for c in s.get('cast', []):
            act, _, arg = str(c.get('action', '')).partition(':')
            if act in ('carry', 'drag'):
                if arg not in here or arg == c.get('who'): E.append(f'{tag}: "{c["action"]}": {arg or "the person carried"} must be another cast member in this same shot')
            if act == 'ride' and arg not in ('horse', 'mule') and arg not in film.get('cast', {}): E.append(f'{tag}: "ride:{arg}": ride a horse, a mule, or an animal cast member')
            if (c.get('vanish_word') or c.get('appear_word')) and (s.get('overlay') or {}).get('type') in ('map', 'calendar', 'newspaper', 'document'):
                E.append(f'{tag}: a {s["overlay"]["type"]} card covers the picture while {c.get("who")} vanishes or appears: put the card in its own shot before or after')
            vw = c.get('vanish_word')
            if vw and _find(lw, vw) is not None and _find(lw, vw) <= wi + 1:
                E.append(f'{tag}: {c.get("who")} vanishes on "{vw}", the first words of the shot, so the viewer never sees them: start the shot earlier or vanish on a later word')
            if c.get('who') not in film.get('cast', {}): E.append(f'{tag}: unknown cast member "{c.get("who")}" (use a cast id, or add the character under "add_cast")')
            if c.get('spot') and spots and c['spot'] not in spots and c['spot'] != 'path': E.append(f'{tag}: view {s["view"]} has no spot "{c["spot"]}" (it has: {", ".join(spots)})')
            for k in ('vanish_word', 'emo2_word', 'appear_word'):
                if c.get(k) and _find(_words(lines[s['line']]['text']), c[k]) is None: E.append(f'{tag}: {k} "{c[k]}" is not in {s["line"]}')
        o = s.get('overlay')
        if o and o.get('type') == 'calendar':
            m = re.search(r"\b(\d+|" + '|'.join(NUM) + r")[ -](days?|weeks?)\b", lines[s['line']]['text'], re.I)
            if m:
                n = int(m.group(1)) if m.group(1).isdigit() else NUM[m.group(1).lower()]; n *= 7 if m.group(2).lower().startswith('week') else 1
                got = o.get('days')
                if got is None and o.get('from') and o.get('to'):
                    import datetime as dt
                    try: got = (dt.date.fromisoformat(o['to']) - dt.date.fromisoformat(o['from'])).days
                    except ValueError: got = None
                if got is not None and abs(int(got) - n) > 1: E.append(f'{tag}: the line says {m.group(0)} but the calendar spans {got} days: give "days": {n}')
        if o and o.get('type') == 'map' and not (isinstance(o.get('lat'), (int, float)) and isinstance(o.get('lon'), (int, float))): E.append(f'{tag}: a map needs numeric lat and lon')
        if o and o.get('type') == 'cards':
            for it in o.get('items', []):
                if it.get('word') and _find(_words(lines[s['line']]['text']), it['word']) is None: E.append(f'{tag}: card word "{it["word"]}" is not in {s["line"]}')
    # rhythm: about 2.6 spoken words a second; no shot longer than ~3.5 s of speech
    pos = []
    for s in film['shots']:
        if s.get('line') in lines:
            wi = 0 if not s.get('from_word') else _find(_words(lines[s['line']]['text']), s['from_word'])
            if wi is not None: pos.append(sum(len(lines[x]['text'].split()) for x in order[:order.index(s['line'])]) + wi)
    pos.append(words)
    for i in range(len(pos) - 1):
        if pos[i + 1] - pos[i] > 8: E.append(f'shot {i} runs {pos[i + 1] - pos[i]} words (about 3 s or more): split it with a cut on a key word')
    if len(film['shots']) < 14: E.append(f'only {len(film["shots"])} shots; a 50 s Short needs 16-26')
    E += follow_words(film, cat)
    if sum(1 for s in film['shots'] if s.get('overlay')) < 3: E.append('use at least 3 overlays (map, cards, counter, calendar, portraits, stamp...)')
    if not film['shots'][0].get('cast'): E.append('shot 0 must show people (the hook is never empty scenery)')
    return E

def follow_words(film, cat):
    """the picture must follow the words: named people are on screen when they are named, the mood of faces suits the story"""
    E = []; cast = film.get('cast', {}); sp = spans(film); pos = positions(film)
    names = {}
    for cid, c in cast.items():
        if c.get('kind') in cat['cast'].get('animal_kind', []): continue
        toks = [t for t in re.split(r'[^A-Za-z]+', re.sub(r"\w+['’]s\b", ' ', c.get('name', ''))) if len(t) > 2 and t.lower() not in ('the', 'van', 'von', 'der', 'del', 'sir', 'saint', 'pope', 'king', 'queen', 'lord', 'lady', 'mrs', 'miss', 'father', 'brother', 'sister', 'captain')]
        if toks: names[cid] = toks
    share = {}   # a surname two people share ("Bathurst"): any one of them on screen answers it
    for cid, toks in names.items():
        for t in toks: share.setdefault(t.lower(), set()).add(cid)
    for i, s in enumerate(film['shots']):
        ow = (s.get('overlay') or {}).get('who') or []; ow = [ow] if isinstance(ow, str) else ow
        here = {c.get('who') for c in s.get('cast', [])} | set(ow) | {it.get('who') for it in (s.get('overlay') or {}).get('items', []) if isinstance(it, dict)}
        said = sp[i]
        for cid, toks in names.items():
            if cid in here: continue
            if any(re.search(r'\b' + re.escape(t) + r"(?:'s)?\b", said) and not (len(share[t.lower()]) > 1 and share[t.lower()] & here) for t in toks):
                E.append(f'shot {i}: the words "{said}" name {cast[cid].get("name")} ({cid}) but {cid} is not in the picture: put them in the shot (or a portrait)')
        if DARK.search(' '.join(l['text'] for l in film['lines'])):
            for c in s.get('cast', []):
                for k in ('emo', 'emo2'):
                    if c.get(k) in ('happy', 'giddy') and not HAPPY.search(said):
                        E.append(f'shot {i}: {c.get("who")} looks {c[k]} under "{said}"; this is a dark story: pick a face the words call for (worried, scared, shock, sad, calm, curious, angry...)')
    # places, people by role, animals and deeds the words name must be in the picture (this shot or the next, for a cut on the word)
    def view_text(s):
        v = cat['sets'].get(s.get('set'), {}).get('views', {}).get(s.get('view'), {})
        return f"{s.get('set', '')} {s.get('view', '')} {v.get('desc', '')}".lower().replace('_', ' ')
    def who_text(s): return ' '.join(f"{c.get('who')} {cast.get(c.get('who'), {}).get('name', '')} {cast.get(c.get('who'), {}).get('role', '')}" + (' mask' if (cast.get(c.get('who'), {}).get('face') or {}).get('mask') else '') for c in s.get('cast', [])).lower()
    def kinds(s): return {cast.get(c.get('who'), {}).get('kind') for c in s.get('cast', [])} | {str(c.get('action', '')).partition(':')[2] for c in s.get('cast', []) if str(c.get('action', '')).startswith('ride:')} | {cast.get(str(c.get('action', '')).partition(':')[2], {}).get('kind') for c in s.get('cast', [])}
    HOLDS = {a.partition(':')[2] for a in cat['cast'].get('action', []) if a.startswith('hold:')}
    def things(s):
        ov = s.get('overlay') or {}
        t = ' '.join(f"{it.get('icon', '')} {it.get('label', '')}" for it in ov.get('items', []) if isinstance(it, dict)) + ' ' + str(ov.get('type', ''))
        if ov.get('type') in ('document', 'newspaper'): t += ' letter document'
        t += ' ' + ' '.join(str(c.get('action', '')).replace(':', ' ') for c in s.get('cast', []))
        return (t + ' ' + view_text(s)).lower()
    def acts(s): return {str(c.get('action', '')).partition(':')[0] for c in s.get('cast', [])}
    allviews = [(k, v, f"{k} {v} {d['desc']}".lower().replace('_', ' ')) for k, st in cat['sets'].items() for v, d in st['views'].items()]
    shots = film['shots']
    for i, s in enumerate(shots):
        said = sp[i].lower(); pair = [s] + shots[i + 1:i + 2]
        for trig, need in PLACES:
            m = re.search(r'\b(' + trig + r')\b', said)
            if m and not any(re.search(need, view_text(x)) for x in pair):
                fits = [f'{k}/{v}' for k, v, t in sorted(allviews, key=lambda a: not re.search(r'\b' + m.group(1)[:5], a[2])) if re.search(need, t)][:5]
                if fits: E.append(f'shot {i}: the words say "{m.group(1)}" but {s.get("set")}/{s.get("view")} does not show one: use a view that does ({", ".join(fits)})')
        for trig, need in ROLES:
            m = re.search(r'\b(' + trig + r')\b', said)
            if m and not any(re.search(need, who_text(x)) or re.search(need, view_text(x)) for x in pair):
                E.append(f'shot {i}: the words mention "{m.group(1)}": show them in this shot: a cast member whose name or role says so. If an existing character is one, say so with "add_cast": {{"their_id": {{"role": "{m.group(1)}"}}}}; otherwise add a new character')
        for trig, kind in ANIMALS:
            m = re.search(r'\b(' + trig + r')\b', said)
            if m and not any(kind in kinds(x) or re.search(kind if kind != 'dog' else 'dog|hound', view_text(x)) for x in pair):
                E.append(f'shot {i}: the words mention "{m.group(1)}": show it: someone with action "ride:{kind}"' + (', or ' if kind != 'dog' else ': ') + f'a cast member of kind "{kind}" in the shot')
        for trig, need_acts, vt in DEEDS:
            m = re.search(r'\b(' + trig + r')\b', said)
            if m and not any(acts(x) & set(need_acts) or re.search(vt, view_text(x)) for x in pair):
                E.append(f'shot {i}: the words say "{m.group(1)}": act it out with action ' + ' or '.join(f'"{a}' + (':<id>"' if a in ('carry', 'drag') else ':horse"' if a == 'ride' else '"') for a in need_acts))
        for trig, icon, need in OBJECTS:
            m = re.search(r'\b(' + trig + r')\b', said)
            if m and icon == 'ring' and not re.search(r'\b(?:a|the|his|her|wedding|gold|diamond)\s+rings?\b', said): m = None   # "ring" the verb
            if m and icon == 'clock' and re.search(r'\bwatch(?:ed|ing|es)?\s+(?:as|from|over|him|her|them|the)\b', said): m = None   # "watch" the verb
            if m and not any(re.search(need, things(x)) for x in pair):
                E.append(f'shot {i}: the words name "{m.group(1)}" but the picture does not show it: add a cards overlay item {{"icon": "{icon}", "label": "...", "word": "{m.group(1)}"}}' +
                         (f' or have someone hold it ("hold:{icon}")' if icon in HOLDS else ''))
    used = {c.get('who') for s in film['shots'] for c in s.get('cast', [])}
    for cid in cast:
        if cid not in used and cid not in {m for s in film['shots'] for m in (lambda w: [w] if isinstance(w, str) else w)((s.get('overlay') or {}).get('who') or [])}: E.append(f'cast member {cid} never appears: use them where the words mention them, or drop them')
    return E

if __name__ == '__main__':
    job = sys.argv[1]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
    cat = json.load(open(os.path.join(root, 'engine', 'catalog.json'))); film = json.load(open(os.path.join(job, 'film.json')))
    errs = check(clean(film, cat), cat); print('\n'.join(errs) or 'ok')
