# Narration: one storyteller voice (Microsoft neural via edge-tts). Each line gets its own pace and pitch.
# Writes voice/<id>.wav (48 kHz mono) and voice/words.json (word start/end per line) that time the picture and captions.
import asyncio, json, os, sys, subprocess
import edge_tts
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'voice'); os.makedirs(OUT, exist_ok=True)
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'en-US-AndrewMultilingualNeural'
PROXY = os.environ.get('HTTPS_PROXY')
LINES = [  # id, text, rate, pitch
    ('l1', "A pope dug up a dead pope... and put his corpse on trial.", '+8%', '+1Hz'),
    ('l2', "Rome, eight ninety-seven. Pope Formosus had been dead for nine months.", '+6%', '-1Hz'),
    ('l3', "But the new pope, Stephen the Sixth, hated him.", '+9%', '+0Hz'),
    ('l4', "So he had the body dug up, dressed in papal robes... and propped on a throne.", '+11%', '+0Hz'),
    ('l5', "Then the trial began.", '-3%', '-3Hz'),
    ('l6', "Stephen screamed the charges at the corpse: lying, and becoming pope illegally.", '+13%', '+2Hz'),
    ('l7', "And since a dead man can't talk...", '+1%', '-2Hz'),
    ('l8', "a terrified young deacon had to stand next to the body, and answer for him.", '+11%', '+0Hz'),
    ('l9', "The verdict? Guilty.", '-3%', '-3Hz'),
    ('l10', "They cut off the three fingers he used to bless people... and threw his body into the river Tiber.", '+9%', '-1Hz'),
    ('l11', "But it didn't stay there.", '-1%', '-3Hz'),
    ('l12', "A monk pulled it from the water. People whispered about miracles... and Rome turned on Stephen.", '+9%', '-1Hz'),
    ('l13', "Within months, the pope who put a corpse on trial was thrown in prison... and strangled.", '+1%', '-5Hz'),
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
