# Narration: one storyteller voice (Microsoft neural via edge-tts). Each line gets its own pace and pitch.
# Writes voice/<id>.wav (48 kHz mono) and voice/words.json (word start/end per line) that time the picture and captions.
import asyncio, json, os, sys, subprocess
import edge_tts
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'voice'); os.makedirs(OUT, exist_ok=True)
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'en-US-AndrewMultilingualNeural'
PROXY = os.environ.get('HTTPS_PROXY')
LINES = [  # id, text, rate, pitch
    ('l1', "In 1518, in the city of Strasbourg, a woman stepped out into the street... and started to dance.", '+4%', '+0Hz'),
    ('l2', "No music. No party. She just... couldn't stop.", '-4%', '-2Hz'),
    ('l3', "She danced for days.", '-10%', '-3Hz'),
    ('l4', "Then her neighbour joined in. Then another. And another.", '+6%', '+1Hz'),
    ('l5', "Within a month, hundreds of people were dancing in the streets... day and night.", '+0%', '-1Hz'),
    ('l6', "So the city doctors came up with a cure.", '+2%', '+0Hz'),
    ('l7', "More dancing.", '-8%', '+2Hz'),
    ('l8', "They built a stage, hired musicians, and told everyone to dance it out.", '+6%', '+1Hz'),
    ('l9', "It did not go well.", '-10%', '-2Hz'),
    ('l10', "Some dancers collapsed from exhaustion. Some say a few never got up.", '-8%', '-5Hz'),
    ('l11', "In the end, the dancers were taken to a shrine in the hills, given red shoes... and slowly, it stopped.", '-4%', '-2Hz'),
    ('l12', "Poisoned bread? Mass panic? Nobody knows for sure.", '-2%', '-3Hz'),
    ('l13', "But it has never been explained... and it could happen again.", '-10%', '-6Hz'),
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
