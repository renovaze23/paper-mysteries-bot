# Fixes words.json against the audio: each line's first word starts at the real onset (the voice files open with ~0.12 s
# of silence), and a word timed into silence is moved onto the speech that follows it. Usage: python3 onsetfix.py [ids]
import json, sys, numpy as np, soundfile as sf
ids = set(sys.argv[1:]); WL = json.load(open('voice/words.json'))
for l in WL:
    if ids and l['id'] not in ids: continue
    a, sr = sf.read(f"voice/{l['id']}.wav"); a = a if a.ndim == 1 else a.mean(1)
    env = np.convolve(np.abs(a), np.ones(240) / 240, 'same'); thr = .02 * env.max(); ws = l['words']
    on = np.argmax(env > thr) / sr; w = ws[0]; w['t0'] = round(max(on - .01, 0), 3); w['t1'] = max(w['t1'], w['t0'] + .09); l['speech0'] = w['t0']
    for i, w in enumerate(ws[:-1]):
        nx = ws[i + 1]
        if nx['t0'] < w['t1']: nx['t0'] = w['t1']; nx['t1'] = max(nx['t1'], nx['t0'] + .06)
        s = a[int(w['t0'] * sr):int(w['t1'] * sr)]
        if len(s) and 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9) < -45:
            o = (int(w['t0'] * sr) + np.argmax(env[int(w['t0'] * sr):] > thr)) / sr; w['t0'] = round(o, 3); w['t1'] = round(min(o + .08, nx['t1'] - .12), 3); nx['t0'] = w['t1']
    print(l['id'], [(w['w'], round(w['t0'], 2), round(w['t1'], 2)) for w in ws[:4]])
json.dump(WL, open('voice/words.json', 'w'), indent=1)
