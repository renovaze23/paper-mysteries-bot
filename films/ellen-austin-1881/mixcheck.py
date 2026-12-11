# per-word stem breakdown in the speech band, the 4-20 Hz modulation share of the background, and a click detector
import numpy as np, sys, os, json
sys.path.insert(0, '../../core/audio'); from sfx import SR, bp
HERE = os.path.dirname(os.path.abspath(__file__)); st = np.load(os.path.join(HERE, 'out/stems.npz')); vo = np.load(os.path.join(HERE, 'out/vo.npy'))
ev = json.load(open(os.path.join(HERE, 'events.json')))['ev']; V = {e['id']: e['t'] for e in ev if e['type'] == 'voice'}
W = {l['id']: l for l in json.load(open(os.path.join(HERE, 'voice/words.json')))}
f = lambda x: bp(x.mean(1) if x.ndim > 1 else x, 300, 4000)
B = {k: f(st[k]) for k in ('fx', 'bed', 'mus')}; v = f(vo)
r = lambda x, a, b: 20 * np.log10(np.sqrt(np.mean(x[a:b] ** 2)) + 1e-9)
for spec in sys.argv[1:]:
    t0, t1 = map(float, spec.split('-')); a, b = int(t0 * SR), int(t1 * SR)
    print(spec, 'vo %.1f' % r(v, a, b), ' '.join('%s %.1f' % (k, r(x, a, b)) for k, x in B.items()))
# modulation: envelope of the background in the speech band during speech, energy share at 4-20 Hz
bg = B['fx'] + B['bed'] + B['mus']; env = np.abs(bg); k = SR // 200; env = env[:len(env) // k * k].reshape(-1, k).mean(1)
sp = np.zeros(len(env), bool)
for l in V:
    for w in W[l]['words']: sp[int((V[l] + w['t0']) * 200):int((V[l] + w['t1']) * 200)] = True
worst = []
for s0 in range(0, len(env) - 200, 50):
    if sp[s0:s0 + 200].mean() < .5: continue
    seg = env[s0:s0 + 200] - env[s0:s0 + 200].mean(); F = np.abs(np.fft.rfft(seg * np.hanning(200))) ** 2; fr = np.fft.rfftfreq(200, 1 / 200)
    worst.append((F[(fr >= 4) & (fr <= 20)].sum() / (F[fr > .5].sum() + 1e-12), s0 / 200))
worst.sort(reverse=True); print('AM 4-20 Hz share, highest:', [(round(a, 2), t) for a, t in worst[:6]])
# clicks: sample-to-sample jumps in the background far above its local level
mix = st['fx'] + st['bed'] + st['mus']; d = np.abs(np.diff(mix.mean(1))); loc = np.convolve(d, np.ones(480) / 480, 'same') + 1e-6
idx = np.where(d > 12 * loc)[0]; idx = idx[d[idx] > 1e-3]
print('clicks:', len(idx), [round(i / SR, 3) for i in idx[:15]])
if os.environ.get('AMSTEMS'):
    for k0, x in B.items():
        env = np.abs(x); env = env[:len(env) // k * k].reshape(-1, k).mean(1); out = []
        for t in map(float, os.environ['AMSTEMS'].split(',')):
            s0 = int(t * 200); seg = env[s0:s0 + 200] - env[s0:s0 + 200].mean(); F = np.abs(np.fft.rfft(seg * np.hanning(200))) ** 2; fr = np.fft.rfftfreq(200, 1 / 200)
            out.append((t, round(F[(fr >= 4) & (fr <= 20)].sum() / (F[fr > .5].sum() + 1e-12), 2), round(20 * np.log10(np.sqrt(np.mean(x[int(t * SR):int((t + 1) * SR)] ** 2)) + 1e-9), 1)))
        print(k0, out)
# attacks: background onsets (a rise of 6 dB or more within 20 ms, loud enough to hear) that land inside a spoken word
for k0, x in list(B.items()) + [('all', bg)]:
    e = np.abs(x); kk = SR // 1000; e = e[:len(e) // kk * kk].reshape(-1, kk).mean(1); edb = 20 * np.log10(e + 1e-9)
    edb = np.convolve(edb, np.ones(5) / 5, 'same'); vdb = 20 * np.log10(np.abs(v)[:len(v) // kk * kk].reshape(-1, kk).mean(1) + 1e-9)
    hits = []
    for i in range(25, len(edb)):
        t = i / 1000
        if edb[i] - edb[i - 20] > 6 and edb[i] > vdb.max() - 45 and any(V[l] + w['t0'] < t < V[l] + w['t1'] for l in V for w in W[l]['words']):
            if not hits or t - hits[-1][0] > .15: hits.append((round(t, 2), round(edb[i] - np.convolve(vdb, np.ones(50) / 50, 'same')[i], 1)))
    print('attacks in words', k0, len(hits), hits[:20])
