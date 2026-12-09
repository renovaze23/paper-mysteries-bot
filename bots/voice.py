# Bot 3, the voice: narrates film.json's lines with one storyteller voice (Microsoft neural voices via edge-tts, free).
# Writes <job>/voice/<id>.wav (48 kHz mono) and <job>/voice/words.json (each word's start and end) that time the picture and captions.
#   python bots/voice.py <job dir> [voice]
# A line may carry "say" (what is spoken, e.g. numbers spelled out) besides "text" (the captions); "rate"/"pitch" tune its delivery.
import asyncio, json, os, sys, subprocess, re
import edge_tts, aiohttp
# ask for the 96 kbps stream (the default 48 kbps drops bands and makes every s and breath swirl)
FMT_LO, FMT_HI = 'audio-24khz-48kbitrate-mono-mp3', 'audio-24khz-96kbitrate-mono-mp3'
_send = aiohttp.ClientWebSocketResponse.send_str
async def _send_hq(self, data, *a, **k): return await _send(self, data.replace(FMT_LO, FMT_HI), *a, **k)
aiohttp.ClientWebSocketResponse.send_str = _send_hq
JOB = sys.argv[1]; OUT = os.path.join(JOB, 'voice'); os.makedirs(OUT, exist_ok=True)
film = json.load(open(os.path.join(JOB, 'film.json')))
VOICE = sys.argv[2] if len(sys.argv) > 2 else film.get('voice', 'en-US-AndrewMultilingualNeural')
PROXY = os.environ.get('HTTPS_PROXY')
norm = lambda s: re.sub(r"[^a-z0-9']", '', s.lower())

def to_display(words, text):
    """the voice's word marks re-labelled with the caption text's own words (punctuation, digits). A mark may hold several words
    ("In 1872"): it is split with the time shared by length. Then the two word lists are aligned; where they differ (a number read
    out as words), the text's words share the spoken stretch."""
    import difflib
    sp = []
    for w in words:
        parts = w['w'].split()
        if len(parts) <= 1: sp.append(w); continue
        tot = sum(len(x) for x in parts); t = w['t0']
        for x in parts: d = (w['t1'] - w['t0']) * len(x) / tot; sp.append({'w': x, 't0': t, 't1': t + d}); t += d
    tw = text.split(); A = [norm(w['w']) for w in sp]; B = [norm(x) for x in tw]; out = []
    for op, i0, i1, j0, j1 in difflib.SequenceMatcher(None, A, B, autojunk=False).get_opcodes():
        if op == 'equal': out += [{**sp[i0 + k], 'w': tw[j0 + k]} for k in range(i1 - i0)]
        elif op == 'replace' or op == 'insert':
            if i1 > i0: ta, tb = sp[i0]['t0'], sp[i1 - 1]['t1']
            else: ta = out[-1]['t1'] if out else 0; tb = sp[i0]['t0'] if i0 < len(sp) else ta + .3 * (j1 - j0)
            n = j1 - j0
            for k in range(n): out.append({'w': tw[j0 + k], 't0': ta + (tb - ta) * k / n, 't1': ta + (tb - ta) * (k + 1) / n})
        # delete: a spoken mark with no word in the text (rare): its time folds into the neighbours
    return out

async def one(l):
    i, text = l['id'], l['text']; say = l.get('say', text)
    c = edge_tts.Communicate(say, VOICE, rate=l.get('rate', '+6%'), pitch=l.get('pitch', '-2Hz'), boundary='WordBoundary', proxy=PROXY)
    mp3 = os.path.join(OUT, i + '.mp3'); words = []
    with open(mp3, 'wb') as f:
        async for ch in c.stream():
            if ch['type'] == 'audio': f.write(ch['data'])
            elif ch['type'] == 'WordBoundary': words.append({'w': ch['text'], 't0': ch['offset'] / 1e7, 't1': (ch['offset'] + ch['duration']) / 1e7})
    wav = os.path.join(OUT, i + '.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-af', 'aresample=48000:resampler=soxr:precision=28', '-ac', '1', '-c:a', 'pcm_f32le', wav], check=True)
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav], capture_output=True, text=True).stdout)
    if not words: raise RuntimeError('no word timings')
    # punctuation: the voice's word marks drop it, but the captions break on it; take it back from the text
    words = to_display(words, text)
    return {'id': i, 'text': text, 'dur': dur, 'words': words, 'speech0': words[0]['t0'], 'speech1': words[-1]['t1']}

async def retry(l, n=6):
    for k in range(n):
        try: return await one(l)
        except Exception as e: print('retry', l['id'], k + 1, type(e).__name__, e); await asyncio.sleep(3 + k * 4)
    raise SystemExit('voice service kept failing')

async def main():
    res = [await retry(l) for l in film['lines']]
    json.dump(res, open(os.path.join(OUT, 'words.json'), 'w'), indent=1)
    tot = sum(r['speech1'] - r['speech0'] for r in res)
    for r in res: print(f"{r['id']:4} {r['speech1'] - r['speech0']:.2f}s  {r['text']}")
    print('speech total', round(tot, 1))
asyncio.run(main())
