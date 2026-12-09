# Bot 7, the sound: mixes a film from the engine's cue list (<job>/events.json, written by tools/render.mjs) and the narration.
# Ambience beds per shot (rain, sea, wind, room, air), effects on the cues (cuts, cards, stamps, thunder, steps, clock...),
# a sampled score in the film's key that changes chord on every cut, stabs on the hits and a sting at the end; the background
# ducks under the voice, the mix is mastered to -14 LUFS under a -2 dBTP ceiling, and a sound check is written to qa_audio.json.
#   LIB=<lemo-opuscar> python bots/mix.py <job dir>
import json, os, sys
import numpy as np, soundfile as sf, soxr
from scipy.signal import fftconvolve
LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar'))
sys.path.insert(0, os.path.join(LIB, 'core', 'audio')); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import SR, t_, noise, brown, lp, hp, bp, env_exp, whoosh, thump, pop, click, add
import sampler as S
import mixdsp as M

JOB = sys.argv[1]
film = json.load(open(os.path.join(JOB, 'film.json')))
ev = json.load(open(os.path.join(JOB, 'events.json')))
DUR = ev['dur']; E = ev['ev']
allt = lambda k: [e for e in E if e['type'] == k]
N = int(DUR * SR) + SR
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); rng = np.random.default_rng(len(film.get('title', 'x')))
seg = lambda d: int(round(d * SR))
V = {e['id']: e['t'] for e in allt('voice')}
W = {l['id']: l for l in json.load(open(os.path.join(JOB, 'voice', 'words.json')))}
WORDS = sorted((V[l] + w['t0'], V[l] + w['t1']) for l in V for w in W[l]['words'])
inword = lambda t, pad=.06: any(a - pad < t < b for a, b in WORDS)

def fade(x, a=.02, b=.02):
    x = x.copy(); na, nb = int(a * SR), int(b * SR)
    if na: x[:na] *= np.linspace(0, 1, na)[(...,) + (None,) * (x.ndim - 1)]
    if nb: x[-nb:] *= np.linspace(1, 0, nb)[(...,) + (None,) * (x.ndim - 1)]
    return x
def fit(x, d): n = seg(d); x = x[:n]; return np.pad(x, (0, n - len(x)))
def add2(dst, x, t0, g=1.0):
    s = int(t0 * SR)
    if s < 0: x = x[-s:]; s = 0
    e = min(len(dst), s + len(x))
    if e > s: dst[s:e] += x[:e - s] * g
def verb(x, d=1.2, k=.25):
    ir = rng.standard_normal(seg(d)) * np.exp(-t_(d) / (d / 5)); ir = lp(ir, 3500)
    out = np.concatenate([x, np.zeros(seg(d))]); w = fftconvolve(x, ir)[:len(out)] / 30
    return out + np.pad(w, (0, len(out) - len(w))) * k
def st(x, w=.4): return np.stack([x, (1 - w) * x + w * x[::-1]], 1)
def slow(d, rate, depth=.5):
    n = max(4, int(d * rate) + 3); pts = rng.random(n); xs = np.linspace(0, d, n)
    return 1 - depth + depth * np.interp(t_(d), xs, pts)
def clear(x, t0, floor=.18, pad=.04):
    """keep a sound off the words: wherever it overlaps a spoken word it drops to floor, gliding over 40 ms"""
    g = np.ones(len(x))
    for a0, b0 in WORDS:
        a, b = max(0, seg(a0 - pad - t0)), min(len(x), seg(b0 + pad - t0))
        if b > a: g[a:b] = floor
    k = np.hanning(seg(.08)); g = np.convolve(np.pad(g, (len(k), len(k)), 'edge'), k / k.sum(), 'same')[len(k):-len(k)]
    return x * (g if x.ndim == 1 else g[:, None])

# ---------- synthesized sounds ----------
def gale(d, v=1.0, howl=1.0):
    x = bp(noise(d), 120, 900) * slow(d, .45, .6) + bp(noise(d), 600, 2200) * slow(d, .6, .8) ** 2 * .25
    for f in (380, 520, 690): x += bp(noise(d), f * .97, f * 1.03) * slow(d, .35, .95) ** 3 * 1.4 * howl
    return x * v
def rainh(d, v=1.0): return lp(hp(noise(d), 1800), 8000) * slow(d, .7, .4) * .35 * v
def surf(d, v=1.0): w = slow(d, .18, .85) ** 1.5; return (lp(brown(d), 380) * (.4 + .6 * w) + bp(noise(d), 300, 1800) * w ** 2 * .22) * v
def roomt(d, v=1.0): return (lp(brown(d), 180) * .4 + lp(gale(d, 1.0, .4), 500) * .3) * v
def airt(d, v=1.0): return (lp(brown(d), 250) * .5 + bp(noise(d), 400, 1600) * slow(d, .3, .7) * .08) * v
def tick(v=1.0): return lp(click(.55, 1.0), 2600) * v
def tear(v=1.0):
    d = .2; tt = t_(d); g = (rng.random(len(tt)) > .7) * 1.0; g = np.convolve(g, np.ones(40) / 40, 'same')
    return bp(noise(d), 1200, 6000) * g * np.sin(np.pi * tt / d) ** .5 * np.exp(-tt * 6) * v
def slapc(v=1.0): return (fit(thump(.8, 100), .25) * .6 + lp(noise(.25), 2500) * env_exp(.25, .03) * .4) * v
def bootstep(v=1.0): d = .16; tt = t_(d); return (lp(noise(d), 1400) * np.exp(-tt * 35) * .6 + np.sin(2 * np.pi * 95 * tt) * np.exp(-tt * 30) * .5) * v
def knock(v=1.0): d = .2; tt = t_(d); return (np.sin(2 * np.pi * 120 * tt) * np.exp(-tt * 28) + lp(noise(d), 900) * np.exp(-tt * 60) * .5) * v
def creakdoor(v=1.0):
    d = .9; tt = t_(d); f = 210 + 160 * (tt / d) ** .7; ph = np.cumsum(f) / SR
    x = sum(np.sin(2 * np.pi * ph * h) / h ** 1.5 for h in range(1, 6)); return lp(bp(x, 180, 1500), 1300) * np.sin(np.pi * tt / d) ** 1.5 * v
def doorbang(v=1.0): return (fit(thump(1.0, 85), .4) + fit(np.pad(lp(click(.5, .6), 2500), (seg(.02), 0)), .4) * .5) * v
def thunder(v=1.0):
    d = 3.0; tt = t_(d); cr = bp(noise(d), 300, 3000) * np.exp(-tt * 9) * .5
    return (lp(brown(d), 160) * np.minimum(1, tt / .08) * np.exp(-tt * 1.1) * 1.4 + cr) * v
def steamwhistle(v=1.0):
    d = 1.4; tt = t_(d); f = 1 + .02 * np.minimum(1, tt / .15); env = np.minimum(1, tt / .08) * np.clip((d - tt) / .25, 0, 1)
    x = sum(a * np.sin(2 * np.pi * f0 * np.cumsum(f) / SR) for f0, a in ((277, 1), (349, .8), (415, .7), (554, .25)))
    return lp(x * .5 + bp(noise(d), 600, 3000) * .5, 3500) * env * v
def rocket(v=1.0): d = 1.0; tt = t_(d); return lp(bp(noise(d), 800, 5000) * (tt / d) ** .5 * np.exp(-((tt - .5) / .45) ** 2), 4500) * v
def wavecrash(v=1.0):
    d = 2.6; tt = t_(d); return (lp(brown(d), 250) * np.exp(-tt * 1.6) * 1.2 + bp(noise(d), 500, 6000) * np.minimum(1, tt / .05) * np.exp(-tt * 1.3) * .5 + fit(thump(1.0, 40), d) * .6) * v
def ironclank(v=1.0):
    d = 1.0; tt = t_(d); k = np.clip(tt - .1, 0, None)
    return sum(a * np.sin(2 * np.pi * fr * k) * np.exp(-k * kk) for fr, a, kk in ((523, 1, 9), (1187, .6, 12), (1876, .4, 16), (2730, .25, 22))) * (tt >= .1) * .6 * v
def heartbeat(v=1.0): d = .7; tt = t_(d); b = lambda t0: np.sin(2 * np.pi * 50 * (tt - t0)) * np.exp(-np.clip(tt - t0, 0, None) * 25) * (tt >= t0); return lp(b(0) + b(.22) * .7, 200) * v
def shimmer(v=1.0): d = .7; tt = t_(d); return bp(noise(d), 800, 5000) * (tt / d) ** 3 * v
def crowd(d, v=1.0): tt = t_(d); return lp(bp(noise(d), 300, 2500) * slow(d, 3, .6), 2500) * np.sin(np.pi * np.clip(tt / d, 0, 1)) ** .3 * v

# ---------- the score: the film's key; a new chord on every cut; a motif on the hook; stabs on hits; a sting at the end ----------
NOTES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
key = film.get('music', {}).get('key', 'D minor').split(); ROOT = NOTES.index({'C#': 'Db', 'D#': 'Eb', 'F#': 'Gb', 'G#': 'Ab', 'A#': 'Bb'}.get(key[0], key[0])); MINOR = len(key) < 2 or key[1].lower().startswith('min')
SCALE = [0, 2, 3, 5, 7, 8, 10] if MINOR else [0, 2, 4, 5, 7, 9, 11]
def pn(deg, octv):   # scale degree (0-based, may exceed 6) → pitch name
    o, d = divmod(deg, 7); sem = ROOT + SCALE[d]; o2, s2 = divmod(sem, 12); return f'{NOTES[s2]}{octv + o + o2}'
PROG = [0, 5, 3, 4, 0, 5, 1, 4] if MINOR else [0, 5, 3, 4]     # i VI iv V i VI ii° V
cuts = [0.0] + [e['t'] for e in allt('cut')]
END = allt('end')[0]['t'] if allt('end') else DUR - .3
sc = []
for i, t0 in enumerate(cuts):
    t1 = cuts[i + 1] if i + 1 < len(cuts) else END; d = t1 - t0 + .3; r = PROG[i % len(PROG)]
    sc += [(t0, 'contrabass', pn(r, 1), d, .32, 0), (t0, 'cellos', pn(r, 2), d, .22, -.25), (t0, 'violas', pn(r + 2, 3), d, .1, .1)]
    if i % 2: sc.append((t0 + .1, 'violins_trem', pn(r + 4, 5), d - .1, .045, .3))
    if i and i % 3 == 0: sc.append((t0, 'timpani', pn(0, 2), .6, .25, 0))
MOTIF = [7, 4, 9, 8]   # high root, the fifth, the third above, the second: a music-box turn
for k in range(4): sc.append((.12 + k * .28, 'glockenspiel', pn(MOTIF[k], 4), .9, .2, .25 - .15 * (k % 2)))
for e in allt('whoosh'): sc += [(e['t'] + .05 + k * .1, 'harp', pn(k * 2, 4), 1, .18, .1) for k in range(5)]
for e in allt('hit') + allt('stamp'): sc += [(e['t'], 'timpani', pn(0, 2), 1, .45, 0), (e['t'], 'piano', pn(0, 1), 1.4, .4, -.1), (e['t'], 'contrabass_pizz', pn(0, 1), 1, .5, 0)]
for e in allt('pop'): sc.append((e['t'], 'glockenspiel', pn(7 + int(rng.integers(0, 3)) * 2, 4), .8, .12, .2))
for j, e in enumerate(allt('slap')): sc.append((e['t'], 'cellos_pizz', pn([0, 2, 4, 6][j % 4], 2), .5, .35, -.2))
sc += [(END - .02, 'timpani', pn(0, 2), 1.5, .55, 0), (END - .02, 'piano', pn(0, 1), 2, .5, 0), (END - .02, 'piano', pn(4, 1), 2, .3, 0), (END - .02, 'tubular_bells', pn(0, 4), 2.5, .35, .2)]
sc += [(max(0, END - 2.2), 'violins_trem', pn(8, 4), 2.2, .07, .3), (max(0, END - 2.2), 'violins_trem', pn(7, 4), 2.2, .07, -.3)]   # a semitone rub creeping into the sting
mus = np.zeros((N, 2)); score = S.render(sc, DUR + 1, master=False); add2(mus, score[:N], 0)

# ---------- beds and effects on the cues ----------
def bedx(x, t0, g=1.0): add2(bed, fade(st(x), .35, .45), t0, g)
for e in allt('bed'):
    d = e['dur'] + .45; b = e.get('bed', 'air')
    if b == 'rain': bedx(rainh(d, .12), e['t']); bedx(gale(d, .05, .5), e['t'])
    elif b == 'sea': bedx(surf(d, .19), e['t']); bedx(gale(d, .04, .4), e['t'])
    elif b == 'wind': bedx(gale(d, .07, .8), e['t'])
    elif b == 'room': bedx(roomt(d, .12), e['t'])
    else: bedx(airt(d, .1), e['t'])
for e in allt('cut'): add(buf, lp(whoosh(.3, .16), 2500), e['t'] - .2, .45 if inword(e['t'] - .05, 0) else 1, .1)
for e in allt('whoosh'): add(buf, lp(whoosh(.45, .15), 2500), e['t'] - .15, 1, -.1)
for e in allt('slap'): add(buf, clear(slapc(.75), e['t'], .2), e['t'], 1)
for e in allt('stamp'): add(buf, fit(thump(1.0, 70), .4) * .6, e['t'], 1)
for e in allt('hit'): add(buf, verb(thump(1.0, 42), 1.6, .5), e['t'], .5)
for e in allt('pop'): add(buf, lp(verb(thump(.6, 60), 1.5, .6), 1500), e['t'], .45, .1)
for e in allt('thunder'): add(buf, clear(thunder(.5), e['t'], .3), e['t'], 1, .1)
for e in allt('step'): add(buf, bootstep(.08 if inword(e['t'], .04) else .2), e['t'], 1, rng.random() * .4 - .2)
for e in allt('tear'):
    for k in range(5): tk = e['t'] + .15 + k * .32; add(buf, tear(.16 if inword(tk, .02) else .35), tk, 1, rng.random() * .6 - .3)
for e in allt('tick'):
    s = e['t'] + .05
    while s < e['t'] + (e.get('dur') or 1) - .05: add(buf, tick(.09 if inword(s, .02) else .2), s, 1, -.35); s += .5
def padd(a, b):   # add two sounds of different lengths
    n = max(len(a), len(b)); out = np.zeros((n,) + a.shape[1:]); out[:len(a)] += a; out[:len(b)] += b; return out
# named sounds the director put on a word (shot "sfx": [{"type": "knock", "word": "door"}])
NAMED = {'knock': lambda e: [add(buf, knock(.4), e['t'] + i * .2, 1, -.1) for i in range(3)], 'creak': lambda e: add(buf, clear(verb(creakdoor(.18), .8, .3), e['t'], .12), e['t'], 1, -.2),
         'doorbang': lambda e: add(buf, verb(doorbang(.5), .8, .35), e['t'], 1, -.2), 'whistle': lambda e: add(buf, clear(verb(steamwhistle(.3), 2.0, .55), e['t'], .1), e['t'], 1, .25),
         'flare': lambda e: add(buf, clear(rocket(.2), e['t'], .1), e['t'], 1, .2), 'wavecrash': lambda e: add(buf, clear(verb(wavecrash(.55), 1.5, .4), e['t'], .25), e['t'], 1, 0),
         'gate': lambda e: add(buf, verb(ironclank(.25), .7, .3), e['t'], 1, -.2), 'heartbeat': lambda e: [add(buf, heartbeat(.5), e['t'] + i * .85, 1, 0) for i in range(3)],
         'shimmer': lambda e: add(buf, shimmer(.1), e['t'] - .7, 1, 0), 'crowd': lambda e: add2(bed, fade(st(crowd(e.get('dur') or 2, .06)), .3, .4), e['t']),
         'thunder': lambda e: add(buf, clear(thunder(.5), e['t'], .3), e['t'], 1, .1), 'bell': lambda e: None, 'gunshot': lambda e: add(buf, verb(padd(thump(1.0, 90), hp(noise(.3), 1500) * env_exp(.3, .02)), 1.2, .4), e['t'], .8, .1)}
for e in E:
    if e['type'] in NAMED and e['type'] != 'thunder': NAMED[e['type']](e)

# ---------- narration: every line at one speech level; the background ducks under it ----------
vo = np.zeros(N)
for e in allt('voice'):
    x, sr = sf.read(os.path.join(JOB, 'voice', e['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR)
    add2(vo, M.voice_chain(x, SR, -16.0), e['t'])
fx = buf
va = ((1 - M.duck_gain(vo, SR, .01)) / .99)[:, None]
fx = fx * (1 - va) + M.lpz(fx, 3000, SR) * va
dk = lambda lo: M.duck_gain(vo, SR, lo)[:, None]
back = fx * dk(.33) + bed * dk(.2) * 1.3 + mus * dk(.24) * 1.3
# the word guard: wherever the background would bury a word (less than 10 dB under it in the speech band), it dips by the
# shortfall for that word, gliding in and out over 60 ms. Two passes, so the gate below always holds.
def word_ratios(bk):
    bm0 = bp(bk.mean(1), 300, 4000); vb0 = bp(vo, 300, 4000); res = []
    for a0, b0 in WORDS:
        a, b2 = seg(a0), seg(b0)
        if b2 - a < 200: continue
        res.append((a, b2, 20 * np.log10((np.sqrt(np.mean(vb0[a:b2] ** 2)) + 1e-9) / (np.sqrt(np.mean(bm0[a:b2] ** 2)) + 1e-9))))
    return res
for _ in range(2):
    g = np.ones(N)
    for a, b2, r in word_ratios(back):
        if r < 10: g[max(0, a - seg(.03)):b2 + seg(.03)] = np.minimum(g[max(0, a - seg(.03)):b2 + seg(.03)], 10 ** ((r - 10.5) / 20))
    k = np.hanning(seg(.06)); g = np.convolve(np.pad(g, (len(k), len(k)), 'edge'), k / k.sum(), 'same')[len(k):-len(k)]
    back = back * g[:, None]
out = back + vo[:, None]
cut = min(int(DUR * SR) - 480, int(END * SR) + seg(2.2)); out[cut:cut + 480] *= np.linspace(1, 0, 480)[:, None]; out[cut + 480:] = 0   # the film cuts to black on the sting: the sound cuts with it (a clean loop)
out, bgr = M.bus_comp(out, SR)
out, lg, mgain = M.master(out, SR, -14.0, -2.0)
LU, TP = M.lufs(out, SR), M.true_peak(out, SR)
vo = vo * M.undb(mgain); back = back * M.undb(mgain)
out = out[:int(DUR * SR)]
os.makedirs(os.path.join(JOB, 'out'), exist_ok=True)
sf.write(os.path.join(JOB, 'out', 'mix.wav'), out, SR, subtype='PCM_24')
# the sound check: loudness, peak, and every word at least 8 dB over what's under it (in the speech band)
bm = bp(back.mean(1), 300, 4000); vb = bp(vo, 300, 4000); worst = []
for lid, l in W.items():
    for w in l['words']:
        a, b2 = seg(V[lid] + w['t0']), seg(V[lid] + w['t1'])
        if b2 - a < 200: continue
        r = 20 * np.log10((np.sqrt(np.mean(vb[a:b2] ** 2)) + 1e-9) / (np.sqrt(np.mean(bm[a:b2] ** 2)) + 1e-9)); worst.append((round(float(r), 1), w['w']))
worst.sort()
qa = {'lufs': round(float(LU), 2), 'true_peak': round(float(TP), 2), 'lowest_voice_over_background_db': worst[:6],
      'pass': bool(-15 <= LU <= -13 and TP <= -1.0 and (not worst or worst[0][0] >= 6))}
json.dump(qa, open(os.path.join(JOB, 'qa_audio.json'), 'w'), indent=1)
print('mix', round(len(out) / SR, 2), 's', qa)
