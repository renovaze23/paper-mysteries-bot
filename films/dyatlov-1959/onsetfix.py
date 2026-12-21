# Run after narrate.py: snap each word's start to the voice onset (TTS boundaries often start a short word on silence),
# widen words under 70 ms, and trim the first line's lead silence so the hook's voice starts by 0.05 s.
import json, os, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); V = os.path.join(HERE, 'voice')
L = json.load(open(os.path.join(V, 'words.json')))
for l in L:
    f = os.path.join(V, l['id'] + '.wav'); x, sr = sf.read(f); m = x.mean(1) if x.ndim > 1 else x
    if l is L[0]:
        k = int(sr * .005); t = 0
        while 20 * np.log10(np.sqrt(np.mean(m[int(t * sr):int(t * sr) + k] ** 2)) + 1e-9) < -40: t += .005
        d = max(0, t - .035); x = x[int(d * sr):]; m = m[int(d * sr):]; sf.write(f, x, sr)
        for w in l['words']: w['t0'] = round(max(0, w['t0'] - d), 4); w['t1'] = round(w['t1'] - d, 4)
        l['dur'] = round(l['dur'] - d, 4)
    k = int(sr * .005); e = lambda t: 20 * np.log10(np.sqrt(np.mean(m[int(t * sr):int(t * sr) + k] ** 2)) + 1e-9)
    ws = l['words']
    for i, w in enumerate(ws):
        t = w['t0']
        while e(t) < -40 and t < w['t1'] - .02: t += .005
        w['t0'] = round(t, 4)
        if w['t1'] - w['t0'] < .07 and i + 1 < len(ws):
            n = ws[i + 1]; nt = min(w['t0'] + .07, n['t1'] - .06)
            if nt > w['t1']: w['t1'] = round(nt, 4); n['t0'] = max(n['t0'], w['t1'])
    l['speech0'] = ws[0]['t0']; l['speech1'] = ws[-1]['t1']
json.dump(L, open(os.path.join(V, 'words.json'), 'w'), ensure_ascii=False, indent=1)
print('first word at', L[0]['words'][0]['t0'], [(w['w'], w['t0']) for w in L[0]['words'][:4]])
