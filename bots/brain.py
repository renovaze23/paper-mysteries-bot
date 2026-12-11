# The brain the bots think with. Default: Google Gemini on its free tier (an API key from aistudio.google.com, in the
# GEMINI_API_KEY secret). Swappable: set BRAIN=openai with BRAIN_URL, BRAIN_KEY and BRAIN_MODEL for any OpenAI-compatible
# service (Groq, OpenRouter, a local Ollama...). Standard library only.
import json, os, re, time, base64, urllib.request, urllib.error

BRAIN = os.environ.get('BRAIN', 'gemini')
# Preferred models first (GEMINI_MODEL, comma-separated, optional); then whatever Flash models Google offers this key, newest
# first, found by listing the models. Google retires model names often: a retired one (404) is dropped and the next is tried.
PREFER = [m.strip() for m in os.environ.get('GEMINI_MODEL', '').split(',') if m.strip()]
_models = None
BAD = set()   # models that answered 404 in this run
NOCAP = set()   # models that refuse a maxOutputTokens setting
PARSE = {}   # model -> unreadable answers in a row
ALLOW_LITE = os.environ.get('ALLOW_LITE', '') == '1'   # 1 = creative steps may fall back to Lite models (lower quality)

LEDGER = os.environ.get('AI_LEDGER', '')   # a JSON file where every AI answer is noted, so the web app can predict the daily quota
def _note(model, strong=None, out=False, per_day=None):
    if not LEDGER or BRAIN != 'gemini': return
    try:
        d = json.load(open(LEDGER)) if os.path.exists(LEDGER) else {}
        d.setdefault('calls', []); d.setdefault('limits', {}); d.setdefault('outs', [])
        if not out: d['calls'].append({'t': int(time.time()), 'm': model, 's': int(bool(strong))})
        else:   # out of its daily quota; Google names the limit (0 = this key gets no free use of that model)
            if per_day is not None: d['limits'][model] = {'per_day': per_day, 't': int(time.time())}
            d['outs'].append({'t': int(time.time()), 'm': model})
        json.dump(d, open(LEDGER, 'w'))
    except Exception as e: print('  (could not note the AI use:', e, ')')

def _daily_limit(body):
    """the daily request limit Google names in a 429 answer (quotaValue of a PerDay quota), or None"""
    try:
        for det in json.loads(body).get('error', {}).get('details', []):
            for v in det.get('violations', []):
                if 'PerDay' in v.get('quotaId', '') + v.get('quotaMetric', ''): return int(v.get('quotaValue', 0))
    except Exception: pass
    return None

class QuotaOut(BaseException):
    """every strong model is out of its daily free quota: the film waits for tomorrow's quota instead of being planned by a weak
    model. A BaseException so no bot's `except Exception` swallows it; ai.py exits with code 76 and the workflow resumes later."""

def strong_models():
    """the models good enough to write, direct, inspect and judge: Pro (newest first), then full Flash; never Lite"""
    ms = models(); weak = lambda n: 'lite' in n or 'gemma' in n or 0 < _ver(n) < 2.5
    pro = [m for m in ms if 'pro' in m and not weak(m)]; flash = [m for m in ms if 'pro' not in m and not weak(m)]
    pro.sort(key=lambda n: (-_ver(n), 'preview' in n, len(n)))
    return list(dict.fromkeys([m for m in PREFER if not weak(m)] + pro + flash)) or ms

def _ver(name):
    m = re.search(r'gemini-(\d+(?:\.\d+)?)', name); return float(m.group(1)) if m else 0

def models():
    global _models
    if _models is None:
        found = []
        try:
            req = urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', headers={'x-goog-api-key': os.environ['GEMINI_API_KEY']})
            with urllib.request.urlopen(req, timeout=60) as r: ms = json.loads(r.read()).get('models', [])
            for m in ms:
                n = m['name'].split('/')[-1]
                if 'generateContent' not in m.get('supportedGenerationMethods', []) or not re.search(r'flash|pro', n): continue
                if not n.startswith('gemini-') or re.search(r'image|tts|audio|live|embed|thinking|exp|customtools|robotics|computer', n): continue
                found.append(n)
            # newest version first; within a version the full Flash before Lite, stable names before previews and dated ones
            found.sort(key=lambda n: ('pro' in n, -_ver(n), 'lite' in n, 'preview' in n, len(n)))   # Flash first: Pro is only for strong asks
        except Exception as e: print('  (could not list the models:', e, ')')
        _models = list(dict.fromkeys(PREFER + found + ['gemini-flash-latest', 'gemini-flash-lite-latest']))
        print('  brain models:', ', '.join(_models[:6]))
    return _models

def _post(url, body, headers, timeout=240):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={'Content-Type': 'application/json', **headers})
    with urllib.request.urlopen(req, timeout=timeout) as r: return json.loads(r.read())

def parse_json(text):
    """the first JSON object or array in a reply (models like to wrap it in ``` fences or add a sentence)"""
    t = text.strip()
    m = re.search(r'```(?:json)?\s*(.*?)```', t, re.S)
    if m: t = m.group(1).strip()
    for o, c in (('{', '}'), ('[', ']')):
        i = t.find(o)
        if i < 0: continue
        depth, ins, esc = 0, False, False
        for j in range(i, len(t)):
            ch = t[j]
            if ins:
                if esc: esc = False
                elif ch == '\\': esc = True
                elif ch == '"': ins = False
            elif ch == '"': ins = True
            elif ch == o: depth += 1
            elif ch == c:
                depth -= 1
                if depth == 0: return json.loads(t[i:j + 1])
    return json.loads(t)

class SearchUnavailable(Exception): pass   # Google Search grounding refused (often no free quota for it)

_last_call = [0.0]
COOL = {}   # model -> time until which it is out of quota

def _pace():   # the free tier allows about 10 requests a minute: keep 7 s between calls
    w = _last_call[0] + 7 - time.time()
    if w > 0: time.sleep(w)
    _last_call[0] = time.time()

def _retry_after(body):
    m = re.search(r'"retryDelay":\s*"(\d+(?:\.\d+)?)s"', body); return float(m.group(1)) if m else None

BUSY = {}
def _busy(model):
    """a model answered 503/timeout twice in a row: it rests 5 min and the next model is tried (true when it rests)"""
    BUSY[model] = BUSY.get(model, 0) + 1
    if BUSY[model] < 2 or BRAIN != 'gemini': return False
    BUSY[model] = 0; COOL[model] = time.time() + 300; print(f'  brain: {model} is overloaded, resting 5 min; next model'); return True

def ask(prompt, system=None, want_json=False, search=False, images=(), temperature=0.8, budget=900, strong=False):
    """ask the brain; returns text, or parsed JSON with want_json. search=True lets Gemini look things up on Google
    (grounding) and returns (text, sources). images: paths of JPEG/PNG files to look at.
    Out of quota (429): that model rests for the delay Google asks (a whole run if its daily or free quota is used up) and
    the next model is tried; when every model rests, it waits for the first to come back. Gives up after `budget` seconds.
    strong=True: only Pro and full Flash models (see strong_models); when they are all out for the day, raises QuotaOut."""
    strong = strong and BRAIN == 'gemini' and not ALLOW_LITE
    t_end, last, fails, search_429 = time.time() + budget, None, 0, set()
    while time.time() < t_end:
        if BRAIN == 'gemini':
            ms = [m for m in (strong_models() if strong else models()) if m not in BAD]
            if not ms: break
            if strong and all(COOL.get(m, 0) - time.time() > 3 * 3600 for m in ms):
                raise QuotaOut('the strong AI models are out of free quota for today: ' + ', '.join(ms[:4]))
            ready = [m for m in ms if COOL.get(m, 0) <= time.time() and m not in search_429]
            if not ready and search and search_429: raise SearchUnavailable('every model refused the search')
            if not ready:
                w = min(COOL.get(m, 0) for m in ms) - time.time() + 1
                if time.time() + w > t_end: break
                print(f'  brain: every model is resting, waiting {w:.0f} s'); time.sleep(max(1, w)); continue
            model = ready[0]
        else: model = '-'
        _pace()
        try:
            if BRAIN == 'gemini':
                out = _gemini(model, prompt, system, want_json and not search, search, images, temperature)
                _note(model, strong=model in strong_models())
            else: out = _openai(prompt, system, want_json, images, temperature)
            if search: return out
            res = parse_json(out) if want_json else out
            PARSE[model] = 0; BUSY[model] = 0; print(f'  brain: answered by {model}'); return res
        except urllib.error.HTTPError as e:
            body = e.read().decode('utf8', 'replace'); last = f'{model}: {e.code} {body[:600]}'
            if BRAIN == 'gemini' and e.code in (400, 403, 404) and ('not found' in body.lower() or 'no longer available' in body or e.code == 404 or 'not supported' in body.lower()):
                BAD.add(model); print(f'  brain: {model} cannot be used ({e.code}), next model'); continue
            if e.code == 429 and BRAIN == 'gemini' and search:
                search_429.add(model)
                if len(search_429) >= 2: raise SearchUnavailable(body[:300])
                continue
            if e.code == 429 and BRAIN == 'gemini':
                # a daily quota, or a model with no free quota at all (quotaValue 0), rests for the whole run;
                # a per-minute limit rests for the delay Google gives
                daily = re.search(r'PerDay|"quotaValue":\s*"0"', body)
                ra = _retry_after(body)
                rest = 3600 * 24 if daily else (ra or 60) + 2
                if daily: _note(model, out=True, per_day=_daily_limit(body))
                COOL[model] = time.time() + rest
                print(f'  brain: {model} out of quota, resting {"for this run" if rest > 3000 else f"{rest:.0f} s"}; next model'); continue
            fails += 1; wait = min(60, 10 * fails)
            if e.code >= 500 and _busy(model): continue
        except (urllib.error.URLError, TimeoutError, OSError) as e:   # overloaded or slow: after 2 in a row try another model
            last = f'{model}: ' + repr(e)[:600]; fails += 1; wait = 10
            if _busy(model): continue
        except (json.JSONDecodeError, KeyError, IndexError) as e:
            last = f'{model}: ' + repr(e)[:600]; fails += 1; wait = 5
            PARSE[model] = PARSE.get(model, 0) + 1
            if PARSE[model] >= 2 and BRAIN == 'gemini': COOL[model] = time.time() + 600; print(f'  brain: {model} gave {PARSE[model]} unreadable answers; trying another model'); PARSE[model] = 0
        if fails > 14: break
        print(f'  brain retry {fails}: {last}'); time.sleep(wait)
    raise SystemExit(f'the brain did not answer: {last}\nIf this says quota: the free Gemini quota is used up for now; run again later (it resets daily), or see SETUP-IPHONE.md for another free AI.')

def _img(p):
    return {'mime_type': 'image/png' if p.endswith('.png') else 'image/jpeg', 'data': base64.b64encode(open(p, 'rb').read()).decode()}

def _gemini(model, prompt, system, want_json, search, images, temperature):
    key = os.environ['GEMINI_API_KEY']
    parts = [{'inline_data': _img(p)} for p in images] + [{'text': prompt}]
    body = {'contents': [{'role': 'user', 'parts': parts}], 'generationConfig': {'temperature': temperature}}
    if model not in NOCAP: body['generationConfig']['maxOutputTokens'] = 32768   # shot lists are long: never cut them off
    if system: body['system_instruction'] = {'parts': [{'text': system}]}
    if want_json: body['generationConfig']['responseMimeType'] = 'application/json'
    if search: body['tools'] = [{'google_search': {}}]
    try: r = _post(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', body, {'x-goog-api-key': key})
    except urllib.error.HTTPError as e:
        if e.code != 400 or 'maxOutputTokens' not in body['generationConfig']: raise
        NOCAP.add(model); body['generationConfig'].pop('maxOutputTokens')
        r = _post(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', body, {'x-goog-api-key': key})
    cand = r['candidates'][0]
    if cand.get('finishReason') == 'MAX_TOKENS': print(f'  brain: {model} hit its answer length limit')
    text = ''.join(p.get('text', '') for p in cand['content']['parts'])
    if search:
        meta = cand.get('groundingMetadata', {})
        src = [{'title': c['web'].get('title', ''), 'url': c['web'].get('uri', '')} for c in meta.get('groundingChunks', []) if 'web' in c]
        return text, src
    return text

def _openai(prompt, system, want_json, images, temperature):
    msgs = ([{'role': 'system', 'content': system}] if system else [])
    content = [{'type': 'text', 'text': prompt}] + [{'type': 'image_url', 'image_url': {'url': f"data:{_img(p)['mime_type']};base64,{_img(p)['data']}"}} for p in images]
    msgs.append({'role': 'user', 'content': content if images else prompt})
    body = {'model': os.environ['BRAIN_MODEL'], 'messages': msgs, 'temperature': temperature}
    if want_json: body['response_format'] = {'type': 'json_object'}
    r = _post(os.environ['BRAIN_URL'].rstrip('/') + '/chat/completions', body, {'Authorization': 'Bearer ' + os.environ['BRAIN_KEY']})
    return r['choices'][0]['message']['content']

def knowledge(*names):
    """the channel's knowledge files, joined, for a prompt"""
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'knowledge')
    out = []
    for n in names:
        p = os.path.join(root, n)
        if os.path.exists(p): out.append(f'===== {n} =====\n' + open(p).read())
    return '\n\n'.join(out)
