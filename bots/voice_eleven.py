# The voice, with ElevenLabs: narrates film.json's lines in the voice and settings under "eleven", each line's "el" text
# (its delivery tags in [brackets]) or else its "say"/"text". Writes <job>/voice/<id>.wav (48 kHz mono) and voice/words.json in the
# same form as bots/voice.py, the word times taken from the service's per-character alignment.
#   python bots/voice_eleven.py <job dir> [line ids...]      (the key comes from the environment's network secret for api.elevenlabs.io)
import base64, json, os, re, subprocess, sys, urllib.request
sys.argv, JOB = sys.argv, sys.argv[1]
OUT = os.path.join(JOB, 'voice'); os.makedirs(OUT, exist_ok=True)
film = json.load(open(os.path.join(JOB, 'film.json'))); EL = film['eleven']; ONLY = set(sys.argv[2:])

norm = lambda s: re.sub(r"[^a-z0-9']", '', s.lower())
src = open(os.path.join(os.path.dirname(__file__), 'voice.py')).read(); exec(src[src.index('def to_display'):src.index('async def one')])

def words_from(al):
    """per-character times -> spoken words, leaving out the [tags]"""
    ch, t0s, t1s = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
    out, cur, tag = [], None, False
    for c, a, b in zip(ch, t0s, t1s):
        if c == '[': tag = True; continue
        if tag:
            if c == ']': tag = False
            continue
        if c.isspace() or c in '.…':
            if cur and cur['w'].strip(".,;:!?…'\"-"): out.append(cur)
            cur = None; continue
        if cur is None: cur = {'w': c, 't0': a, 't1': b}
        else: cur['w'] += c; cur['t1'] = b
    if cur and cur['w'].strip(".,;:!?…'\"-"): out.append(cur)
    return out

def one(l):
    i, text = l['id'], l['text']; say = l.get('el') or l.get('say') or text
    body = {'text': say, 'model_id': EL['model_id'], 'voice_settings': {k: EL[k] for k in ('stability', 'similarity_boost', 'speed') if k in EL} | {'use_speaker_boost': True}}
    r = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{EL['voice_id']}/with-timestamps?output_format=mp3_44100_128",
        data=json.dumps(body).encode(), headers={'xi-api-key': 'proxy-injected', 'Content-Type': 'application/json'})
    d = json.load(urllib.request.urlopen(r, timeout=300))
    mp3 = os.path.join(OUT, i + '.mp3'); open(mp3, 'wb').write(base64.b64decode(d['audio_base64']))
    wav = os.path.join(OUT, i + '.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-af', 'aresample=48000:resampler=soxr:precision=28', '-ac', '1', '-c:a', 'pcm_f32le', wav], check=True)
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav], capture_output=True, text=True).stdout)
    words = to_display(words_from(d['alignment']), text)
    return {'id': i, 'text': text, 'dur': dur, 'words': words, 'speech0': words[0]['t0'], 'speech1': words[-1]['t1']}

wj = os.path.join(OUT, 'words.json'); old = {r['id']: r for r in json.load(open(wj))} if os.path.exists(wj) else {}
res = [one(l) if not ONLY or l['id'] in ONLY else old[l['id']] for l in film['lines']]
json.dump(res, open(wj, 'w'), indent=1)
for r in res: print(f"{r['id']:4} {r['speech1'] - r['speech0']:.2f}s  {r['text']}")
print('speech total', round(sum(r['speech1'] - r['speech0'] for r in res), 1))
