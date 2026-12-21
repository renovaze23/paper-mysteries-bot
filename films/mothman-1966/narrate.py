# Mothman (Point Pleasant, 1966-67) narration: one storyteller voice (Microsoft neural via edge-tts). Each line gets its own pace and pitch.
# Writes voice/<id>.wav (48 kHz mono) and voice/words.json (word start/end per line) that time the picture and captions.
import asyncio, json, os, sys, subprocess
import edge_tts, aiohttp
# The voice service streams 48 kbps MP3 by default: at that rate whole frequency bands drop out frame by frame, and the
# voice sounds swirly and glitchy on every s, sh and breath. Ask for the 96 kbps stream instead (same voice, same timing).
FMT_LO, FMT_HI = 'audio-24khz-48kbitrate-mono-mp3', 'audio-24khz-96kbitrate-mono-mp3'
_send = aiohttp.ClientWebSocketResponse.send_str
async def _send_hq(self, data, *a, **k): return await _send(self, data.replace(FMT_LO, FMT_HI), *a, **k)
aiohttp.ClientWebSocketResponse.send_str = _send_hq
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, os.environ.get('NARR_OUT', 'voice')); os.makedirs(OUT, exist_ok=True)
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'en-US-AndrewMultilingualNeural'
PROXY = os.environ.get('HTTPS_PROXY')
LINES = [  # id, text, rate, pitch. Numbers spelled out so the voice can't misread them; DISPLAY turns them back into digits
    ('l1', "Two couples swore a seven-foot creature with glowing red eyes chased their car... at a hundred miles an hour.", '+12%', '-3Hz'),
    ('l2', "Point Pleasant, West Virginia. November, nineteen sixty-six.", '+6%', '-2Hz'),
    ('l3', "They were driving at night past an old World War Two explosives plant.", '+12%', '-2Hz'),
    ('l4', "In their headlights stood a figure like a tall man... with huge wings.", '+8%', '-3Hz'),
    ('l5', "They floored it. It took off... and kept pace with them all the way to town.", '+12%', '-2Hz'),
    ('l6', "They drove straight to the police.", '+10%', '-2Hz'),
    ('l7', "Within days, more people reported it. The papers called it... Mothman.", '+10%', '-3Hz'),
    ('l8', "And the sightings went on for a year.", '+8%', '-2Hz'),
    ('l9', "Then, on December fifteenth, nineteen sixty-seven... the Silver Bridge collapsed at rush hour.", '+10%', '-2Hz'),
    ('l10', "Forty-six people died.", '+0%', '-4Hz'),
    ('l11', "Investigators found one cracked steel link. But a writer later claimed Mothman had come as a warning.", '+12%', '-2Hz'),
    ('l12', "Scientists said it was just a big bird: a crane, or an owl.", '+10%', '-2Hz'),
    ('l13', "So what did they really see in the dark that night?", '+4%', '-3Hz'),
]
DISPLAY = [(['nineteen', 'sixty-six'], '1966'), (['nineteen', 'sixty-seven'], '1967')]
def display(words):
    out, i = [], 0
    while i < len(words):
        for seq, rep in DISPLAY:
            ws = [w['w'].lower().strip('.,!?') for w in words[i:i + len(seq)]]
            if ws == seq: out.append({'w': rep, 't0': words[i]['t0'], 't1': words[i + len(seq) - 1]['t1']}); i += len(seq); break
        else: out.append(words[i]); i += 1
    return out
async def one(i, text, rate, pitch):
    c = edge_tts.Communicate(text, VOICE, rate=rate, pitch=pitch, boundary='WordBoundary', proxy=PROXY)
    mp3 = os.path.join(OUT, i + '.mp3'); words = []
    with open(mp3, 'wb') as f:
        async for ch in c.stream():
            if ch['type'] == 'audio': f.write(ch['data'])
            elif ch['type'] == 'WordBoundary': words.append({'w': ch['text'], 't0': ch['offset'] / 1e7, 't1': (ch['offset'] + ch['duration']) / 1e7})
    wav = os.path.join(OUT, i + '.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-af', 'aresample=48000:resampler=soxr:precision=28', '-ac', '1', '-c:a', 'pcm_f32le', wav], check=True)
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav], capture_output=True, text=True).stdout)
    words = display(words)
    return {'id': i, 'text': text, 'dur': dur, 'words': words, 'speech0': words[0]['t0'] if words else 0, 'speech1': words[-1]['t1'] if words else dur}
async def retry(l, n=6):
    for k in range(n):
        try: return await one(*l)
        except Exception as e:
            print('retry', l[0], k + 1, type(e).__name__); await asyncio.sleep(3 + k * 4)
    raise SystemExit('voice service kept failing')
async def main():
    only = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else None
    if only:   # re-voice just these lines, keep the rest
        old = {r['id']: r for r in json.load(open(os.path.join(OUT, 'words.json')))}
        res = [await retry(l) if l[0] in only else old[l[0]] for l in LINES]
    else: res = [await retry(l) for l in LINES]
    json.dump(res, open(os.path.join(OUT, 'words.json'), 'w'), indent=1)
    tot = 0
    for r in res: tot += r['speech1'] - r['speech0']; print(f"{r['id']:4} {r['speech0']:.2f}-{r['speech1']:.2f} of {r['dur']:.2f}s  {r['text']}")
    print('speech total', round(tot, 1))
asyncio.run(main())
