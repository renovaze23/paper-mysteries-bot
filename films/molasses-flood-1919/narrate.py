# The Molasses Flood narration: one storyteller voice (Microsoft neural via edge-tts). Each line gets its own pace and pitch.
# Writes voice/<id>.wav (48 kHz mono) and voice/words.json (word start/end per line) that time the picture and captions.
import asyncio, json, os, sys, subprocess
import edge_tts
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'voice'); os.makedirs(OUT, exist_ok=True)
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'en-US-AndrewMultilingualNeural'
PROXY = os.environ.get('HTTPS_PROXY')
LINES = [  # id, text, rate, pitch. Numbers are spelled out so the voice can't misread them; DISPLAY turns them back into digits for the captions
    ('l1', "This wave killed twenty-one people... and it wasn't water. It was molasses.", '+6%', '-2Hz'),
    ('l2', "Boston, nineteen nineteen. A giant tank by the harbor held two million gallons of it.", '+10%', '+0Hz'),
    ('l3', "It leaked so badly, the company painted it brown... so nobody would notice.", '+10%', '-1Hz'),
    ('l4', "Kids would scoop up the drips... and eat them like candy.", '+8%', '+1Hz'),
    ('l5', "Then, one strangely warm January day, people heard a sound like machine-gun fire.", '+10%', '-2Hz'),
    ('l6', "It was the rivets, popping out of the tank.", '+10%', '+0Hz'),
    ('l7', "The tank burst! A wave of molasses, twenty-five feet high, roared down the street at thirty-five miles an hour!", '+14%', '+3Hz'),
    ('l8', "It bent the steel of the elevated railway... and knocked a firehouse off its foundations.", '+12%', '+1Hz'),
    ('l9', "You couldn't outrun it. And once it caught you... you couldn't get out.", '+3%', '-3Hz'),
    ('l10', "By nightfall, it turned cold and thick, like glue. Rescuers waded in waist-deep.", '+9%', '-2Hz'),
    ('l11', "The company blamed a bomb. But the court blamed the tank... it was never even tested.", '+10%', '+0Hz'),
    ('l13', "And on hot summer days, people in Boston say... you can still smell it.", '-2%', '-4Hz'),
]
# caption display: spoken words merged back into digits (first word of the run, then the rest)
DISPLAY = [(['twenty-one'], '21'), (['nineteen', 'nineteen'], '1919'), (['twenty-five'], '25'), (['thirty-five'], '35'), (['two', 'million'], '2 MILLION')]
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
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-ar', '48000', '-ac', '1', wav], check=True)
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
