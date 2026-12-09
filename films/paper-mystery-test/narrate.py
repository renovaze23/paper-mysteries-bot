# Narration: one storyteller voice (Microsoft neural via edge-tts) tells the scene, the character included.
# Each line gets its own pace and pitch for the emotion; writes voice_n/<id>.wav (48 kHz) and words.json
# (word start/end in seconds, per line), used to time the animation and the captions.
import asyncio, json, os, sys, subprocess
import edge_tts

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'voice_n'); os.makedirs(OUT, exist_ok=True)
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'en-US-AndrewMultilingualNeural'
PROXY = os.environ.get('HTTPS_PROXY')
LINES = [  # id, text, rate, pitch   (casual and warm -> hushed -> dead serious)
    ('l1', "So it's 1590, and this guy finally makes it back home.", '+6%', '+0Hz'),
    ('l2', "But... something feels off.", '-4%', '-2Hz'),
    ('l3', "Carved into a post, there's just one word.", '-6%', '-3Hz'),
    ('l3b', "Croatoan.", '-22%', '-6Hz'),
    ('l4', "And the hundred people he left behind?", '+0%', '-2Hz'),
    ('l4b', "Gone.", '-12%', '-8Hz'),
    ('l5', "Nobody has ever found out where they went.", '-8%', '-5Hz'),
]

async def one(i, text, rate, pitch):
    c = edge_tts.Communicate(text, VOICE, rate=rate, pitch=pitch, boundary='WordBoundary', proxy=PROXY)
    mp3 = os.path.join(OUT, i + '.mp3'); words = []
    with open(mp3, 'wb') as f:
        async for ch in c.stream():
            if ch['type'] == 'audio': f.write(ch['data'])
            elif ch['type'] == 'WordBoundary': words.append({'w': ch['text'], 't0': ch['offset'] / 1e7, 't1': (ch['offset'] + ch['duration']) / 1e7})
    wav = os.path.join(OUT, i + '.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-ar', '48000', '-ac', '1', wav], check=True)
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav], capture_output=True, text=True).stdout)
    # where speech actually starts / ends (edge-tts pads silence at both ends)
    return {'id': i, 'text': text, 'dur': dur, 'words': words, 'speech0': words[0]['t0'] if words else 0, 'speech1': words[-1]['t1'] if words else dur}

async def main():
    res = [await one(*l) for l in LINES]
    json.dump(res, open(os.path.join(OUT, 'words.json'), 'w'), indent=1)
    for r in res: print(f"{r['id']:4} {r['speech0']:.2f}-{r['speech1']:.2f} of {r['dur']:.2f}s  {r['text']}")
asyncio.run(main())
