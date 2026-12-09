"""Paper Mysteries audio gate. Run after `DUMP=1 python mix.py` in the film folder.
usage: .venv/bin/python films/qa/qa_audio.py films/<film>
Checks (all must PASS before the render is delivered):
  1. every spoken word >= 8 dB over the background in the speech band (300-4000 Hz)
  2. no effect attack (rise >= 6 dB in 20 ms) inside a word within 10 dB of the voice
  3. no clicks (sample jumps 12x over the local level) in any stem, either channel
  4. loudness -14 LUFS +-0.5, true peak <= -1.5 dBTP (from out/mix.wav)
"""
import sys, os, json, numpy as np, soundfile as sf
LIB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, bp
F = sys.argv[1]; P = lambda *a: os.path.join(F, *a)
st = np.load(P('out', 'stems.npz')); vo = np.load(P('out', 'vo.npy'))
ev = json.load(open(P('events.json')))['ev']; V = {e['id']: e['t'] for e in ev if e['type'] == 'voice'}
W = {l['id']: l for l in json.load(open(P('voice', 'words.json')))}
words = [(V[l] + w['t0'], V[l] + w['t1'], l, w['w']) for l in V for w in W[l]['words']]
band = lambda x: bp(x.mean(1) if x.ndim > 1 else x, 300, 4000)
B = {k: band(st[k]) for k in st.files}; v = band(vo); bg = sum(B.values())
rms = lambda x, a, b: 20 * np.log10(np.sqrt(np.mean(x[a:b] ** 2)) + 1e-9)
ok = True
# 1
low = []
for a, b, l, w in words:
    i, j = int(a * SR), int(b * SR)
    if j - i < 200: continue
    r = rms(v, i, j) - rms(bg, i, j)
    if r < 8: low.append((round(r, 1), w, round(a, 2), {k: round(rms(v, i, j) - rms(x, i, j), 1) for k, x in B.items()}))
print('1 words under 8 dB:', 'PASS' if not low else 'FAIL %s' % low); ok &= not low
# 2  an attack counts if it lands inside a word and comes within 10 dB of that word's own level
k = SR // 1000; bad = []
for name, x in B.items():
    if name == 'mus': continue   # music notes are checked by ear on the score's onset list, not here
    e = 20 * np.log10(np.abs(x)[:len(x) // k * k].reshape(-1, k).mean(1) + 1e-9); e = np.convolve(e, np.ones(5) / 5, 'same'); last = -1
    for a, b, l, w in words:
        i0, j0 = int(a * 1000), int(b * 1000); wl = rms(v, int(a * SR), int(b * SR))
        for i in range(max(i0, 25), j0):
            if e[i] - e[i - 20] > 6 and e[i] - wl > -10 and i / 1000 - last > .15: bad.append((name, round(i / 1000, 2), w, round(e[i] - wl, 1))); last = i / 1000
print('2 effect attacks on words:', 'PASS' if not bad else 'FAIL %s' % bad[:20]); ok &= not bad
# 3
cl = []
for name in st.files:
    for ch in range(st[name].shape[1]):
        d = np.abs(np.diff(st[name][:, ch])); loc = np.convolve(d, np.ones(480) / 480, 'same') + 1e-6
        cl += [(name, ch, round(i / SR, 3)) for i in np.where((d > 12 * loc) & (d > 1e-3))[0][:5]]
print('3 clicks:', 'PASS' if not cl else 'FAIL %s' % cl); ok &= not cl
# 4
sys.path.insert(0, F); import mixdsp as M
x, sr = sf.read(P('out', 'mix.wav')); L, TP = M.lufs(x, sr), M.true_peak(x, sr)
g = abs(L + 14) <= .5 and TP <= -1.5; print('4 loudness %.2f LUFS, %.2f dBTP:' % (L, TP), 'PASS' if g else 'FAIL'); ok &= g
print('AUDIO GATE', 'PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)
