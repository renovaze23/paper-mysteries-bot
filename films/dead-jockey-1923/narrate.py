# The Dead Jockey narration: one storyteller voice (Microsoft neural via edge-tts). Each line gets its own pace and pitch.
# Writes voice/<id>.wav (48 kHz mono) and voice/words.json (word start/end per line) that time the picture and captions.
import asyncio, json, os, sys, subprocess
import edge_tts
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'voice'); os.makedirs(OUT, exist_ok=True)
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'en-US-AndrewMultilingualNeural'
PROXY = os.environ.get('HTTPS_PROXY')
LINES = [  # id, text, rate, pitch. Numbers are spelled out so the voice can't misread them; DISPLAY turns them back into digits for the captions
    ('l1', "This horse race was won... by a dead man.", '+4%', '-2Hz'),
    ('l2', "New York, nineteen twenty-three. Frank Hayes wasn't even a real jockey.", '+8%', '+0Hz'),
    ('l3', "He cleaned stables. He had never won a single race.", '+7%', '-1Hz'),
    ('l4', "But one owner gave him a chance, on a horse called Sweet Kiss... a twenty-to-one long shot.", '+9%', '+0Hz'),
    ('l5', "Some say he starved himself for days, just to make the weight.", '+7%', '-2Hz'),
    ('l6', "The race began. Fence after fence... Sweet Kiss took the lead!", '+10%', '+2Hz'),
    ('l7', "The crowd went wild. She crossed the line first... by a head!", '+10%', '+3Hz'),
    ('l8', "But Frank didn't wave. He didn't move at all.", '+0%', '-3Hz'),
    ('l9', "When they ran over to congratulate him... he slid out of the saddle.", '+5%', '-1Hz'),
    ('l10', "Frank Hayes was dead. His heart had stopped in the middle of the race... and his body just stayed on.", '+6%', '-3Hz'),
    ('l11', "Officials skipped the weigh-in. The win was official.", '+7%', '+0Hz'),
    ('l12', "Three days later, he was buried in his racing silks.", '+3%', '-3Hz'),
    ('l13', "And Sweet Kiss never raced again. People called her... Sweet Kiss of Death.", '-3%', '-4Hz'),
]
# caption display: spoken words merged back into digits (first word of the run, then the rest)
DISPLAY = [(['nineteen', 'twenty-three'], '1923'), (['twenty-to-one'], '20-TO-1')]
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
