# Checks a film.json against the engine catalog before anything is rendered, so a free AI's mistakes never reach the picture.
# clean() quietly repairs what has one right answer (unknown moods, empty fields); check() lists what the director must fix.
#   python bots/validate.py <job>
import json, os, re, sys
norm = lambda s: re.sub(r"[^a-z0-9']", '', str(s).lower())

def _words(text): return [norm(w) for w in text.split()]
def _find(words, w):
    ww, _, n = str(w).partition('#'); k = max(1, int(n or 1)); hits = [i for i, x in enumerate(words) if x.startswith(norm(ww)) and norm(ww)]
    return hits[k - 1] if len(hits) >= k else None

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
            if c.get('action') and c['action'] not in cat['cast']['action']: c['action'] = 'stand'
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
        spots = views[s['view']]['spots']
        for c in s.get('cast', []):
            if c.get('who') not in film.get('cast', {}): E.append(f'{tag}: unknown cast member "{c.get("who")}"')
            if c.get('spot') and spots and c['spot'] not in spots and c['spot'] != 'path': E.append(f'{tag}: view {s["view"]} has no spot "{c["spot"]}" (it has: {", ".join(spots)})')
            for k in ('vanish_word', 'emo2_word', 'appear_word'):
                if c.get(k) and _find(_words(lines[s['line']]['text']), c[k]) is None: E.append(f'{tag}: {k} "{c[k]}" is not in {s["line"]}')
        o = s.get('overlay')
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
        if pos[i + 1] - pos[i] > 10: E.append(f'shot {i} runs {pos[i + 1] - pos[i]} words (over 3.5 s): split it with a cut on a key word')
    if len(film['shots']) < 12: E.append(f'only {len(film["shots"])} shots; a 50 s Short needs 16-26')
    if sum(1 for s in film['shots'] if s.get('overlay')) < 3: E.append('use at least 3 overlays (map, cards, counter, calendar, portraits, stamp...)')
    if not film['shots'][0].get('cast'): E.append('shot 0 must show people (the hook is never empty scenery)')
    return E

if __name__ == '__main__':
    job = sys.argv[1]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
    cat = json.load(open(os.path.join(root, 'engine', 'catalog.json'))); film = json.load(open(os.path.join(job, 'film.json')))
    errs = check(clean(film, cat), cat); print('\n'.join(errs) or 'ok')
