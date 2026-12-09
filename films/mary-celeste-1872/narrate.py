# The Mary Celeste narration: one storyteller voice (Microsoft neural via edge-tts). Each line gets its own pace and pitch.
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
LINES = [  # id, text, rate, pitch. Numbers are spelled out so the voice can't misread them; DISPLAY turns them back into digits for the captions
    ('l1', "This ship was found sailing all by itself... and all ten people on board were gone.", '+6%', '-2Hz'),
    ('l2', "Eighteen seventy-two. Sailors spot her drifting in the middle of the Atlantic.", '+10%', '+0Hz'),
    ('l3', "They shout. Nobody answers. So they climb aboard.", '+6%', '-1Hz'),
    ('l4', "No crew. No captain. Not even his wife... or their two-year-old daughter.", '+6%', '-2Hz'),
    ('l5', "But nothing was wrong. Six months of food and water. Their boots, their pipes... all left behind.", '+10%', '+0Hz'),
    ('l6', "Only the lifeboat was missing.", '+4%', '-3Hz'),
    ('l7', "The last log entry: nine days earlier, with an island in sight.", '+8%', '-1Hz'),
    ('l8', "Pirates? But the cargo was still there: seventeen hundred barrels of alcohol.", '+10%', '+1Hz'),
    ('l9', "Except nine of them... were empty.", '+4%', '-3Hz'),
    ('l10', "Maybe the captain feared an explosion... so everyone climbed into the lifeboat, tied to the ship by a rope.", '+12%', '+0Hz'),
    ('l11', "Then the rope snapped.", '+2%', '-3Hz'),
    ('l12', "Not one of them was ever seen again.", '-2%', '-4Hz'),
    ('l13', "What would make you abandon a perfectly good ship?", '+2%', '-2Hz'),
]
# caption display: spoken words merged back into digits (first word of the run, then the rest)
DISPLAY = [(['eighteen', 'seventy-two'], '1872'), (['ten'], '10'), (['six'], '6'), (['nine'], '9'), (['seventeen', 'hundred'], '1,700'), (['two-year-old'], '2-YEAR-OLD')]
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
    res = [await retry(l) for l in LINES]
    json.dump(res, open(os.path.join(OUT, 'words.json'), 'w'), indent=1)
    tot = 0
    for r in res: tot += r['speech1'] - r['speech0']; print(f"{r['id']:4} {r['speech0']:.2f}-{r['speech1']:.2f} of {r['dur']:.2f}s  {r['text']}")
    print('speech total', round(tot, 1))
asyncio.run(main())
