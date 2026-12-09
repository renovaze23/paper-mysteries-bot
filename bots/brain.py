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
                if 'generateContent' not in m.get('supportedGenerationMethods', []) or 'flash' not in n: continue
                if re.search(r'image|tts|audio|live|embed|thinking|exp', n): continue
                found.append(n)
            # newest version first; within a version the full Flash before Lite, stable names before previews and dated ones
            found.sort(key=lambda n: (-_ver(n), 'lite' in n, 'preview' in n, len(n)))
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

def ask(prompt, system=None, want_json=False, search=False, images=(), temperature=0.8, tries=6):
    """ask the brain; returns text, or parsed JSON with want_json. search=True lets Gemini look things up on Google
    (grounding) and returns (text, sources). images: paths of JPEG/PNG files to look at."""
    last, k = None, 0
    while k < tries:
        ms = [m for m in models() if m not in BAD] if BRAIN == 'gemini' else ['-']
        if not ms: break
        model = ms[min(k // 2, len(ms) - 1)]   # on repeated failures, fall back to the next model
        try:
            if BRAIN == 'gemini': out = _gemini(model, prompt, system, want_json and not search, search, images, temperature)
            else: out = _openai(prompt, system, want_json, images, temperature)
            if search: return out
            return parse_json(out) if want_json else out
        except urllib.error.HTTPError as e:
            last = f'{model}: {e.code} {e.read()[:300]!r}'
            if e.code == 404 and BRAIN == 'gemini':   # retired or unknown model: drop it, try the next at once (not a try)
                BAD.add(model); print(f'  brain: {model} is not available, trying the next model'); continue
            wait = 20 * (k + 1) if e.code in (429, 500, 503) else 5
        except (json.JSONDecodeError, KeyError, IndexError, urllib.error.URLError, TimeoutError) as e:
            last = repr(e); wait = 5
        print(f'  brain retry {k + 1}: {last}'); time.sleep(wait); k += 1
    raise SystemExit(f'the brain did not answer: {last}')

def _img(p):
    return {'mime_type': 'image/png' if p.endswith('.png') else 'image/jpeg', 'data': base64.b64encode(open(p, 'rb').read()).decode()}

def _gemini(model, prompt, system, want_json, search, images, temperature):
    key = os.environ['GEMINI_API_KEY']
    parts = [{'inline_data': _img(p)} for p in images] + [{'text': prompt}]
    body = {'contents': [{'role': 'user', 'parts': parts}], 'generationConfig': {'temperature': temperature}}
    if system: body['system_instruction'] = {'parts': [{'text': system}]}
    if want_json: body['generationConfig']['responseMimeType'] = 'application/json'
    if search: body['tools'] = [{'google_search': {}}]
    r = _post(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', body, {'x-goog-api-key': key})
    cand = r['candidates'][0]; text = ''.join(p.get('text', '') for p in cand['content']['parts'])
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
