# Sound for The Molasses Flood (Boston, 1919). Cue list from events.json plus the narration.
# Score on real sampled instruments (Salamander piano, VSCO2 CE orchestra, VCSL percussion);
# the molasses, the tank, the street and the rest synthesized.
import json, os, sys
import numpy as np, soundfile as sf, soxr
from scipy.signal import fftconvolve
LIB = os.environ.get('LIB', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, t_, noise, brown, lp, hp, bp, env_exp, norm, whoosh, thump, pop, click, ding, heartbeat, compress, limit, add
import sampler as S

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
DUR = ev['dur']; E = ev['ev']
allt = lambda k: [e for e in E if e['type'] == k]
at = lambda k, n=0: allt(k)[n]['t']
N = int(DUR * SR) + SR
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); mus = np.zeros((N, 2)); rng = np.random.default_rng(1919)
seg = lambda d: int(round(d * SR))
V = {e['id']: e['t'] for e in allt('voice')}

def fade(x, a=.02, b=.02):
    x = x.copy(); na, nb = int(a * SR), int(b * SR)
    if na: x[:na] *= np.linspace(0, 1, na)[(...,) + (None,) * (x.ndim - 1)]
    if nb: x[-nb:] *= np.linspace(1, 0, nb)[(...,) + (None,) * (x.ndim - 1)]
    return x
def fit(x, d): n = seg(d); x = x[:n]; return np.pad(x, (0, n - len(x)))
def add2(dst, x, t0, g=1.0):   # stereo into stereo
    s = int(t0 * SR); e = min(len(dst), s + len(x))
    if e > s: dst[s:e] += x[:e - s] * g
def verb(x, d=1.2, k=.25):
    ir = rng.standard_normal(seg(d)) * np.exp(-t_(d) / (d / 5)); ir = lp(ir, 3500)
    out = np.concatenate([x, np.zeros(seg(d))]); w = fftconvolve(x, ir)[:len(out)] / 30
    return out + np.pad(w, (0, len(out) - len(w))) * k

# ---------- synthesized sounds ----------
def hoof(v=1.0, soft=0.0):
    d = .12; tt = t_(d)
    x = thump(1, 95 + rng.random() * 20)[:seg(d)] * 1.0 + bp(noise(d), 600, 3500) * np.exp(-tt * 70) * (.7 - .5 * soft) + lp(noise(d), 400) * np.exp(-tt * 30) * .6
    return fit(x, d) * v
def gallop(t0, dur, n=3, vol=1.0, muffled=False, rate=2.3):
    for h in range(n):
        ph = rng.random() / rate; pan = [-.25, .3, -.05][h % 3]; g = [1, .7, .55][h % 3] * vol
        s = t0 + ph
        while s < t0 + dur:
            for off in (0, .055, .15, .2):
                x = hoof(.5 + rng.random() * .2, .5 if muffled else 0)
                if muffled: x = lp(x, 700)
                if s + off < t0 + dur: add(buf, x, s + off, g, pan)
            s += 1 / rate
def walkhooves(t0, dur, rate=1.4, vol=.5):
    s = t0
    while s < t0 + dur: add(buf, lp(hoof(.5, .7), 1500), s, vol, .1); s += 1 / rate / 2 * (1 + .1 * rng.random())
def crowd(d, v=1.0, cheer=1.0):
    tt = t_(d); x = bp(noise(d), 350, 2600) * (.6 + .4 * np.sin(2 * np.pi * .7 * tt + rng.random() * 6))
    for k in range(int(28 * cheer)):    # many "hey!" voices: buzzy pitches through vowel formants
        a = rng.random() * d; vd = .3 + rng.random() * .7; vt = t_(vd); f0 = 160 + rng.random() * 260
        f = f0 * (1 + .15 * np.sin(np.pi * vt / vd)); ph = np.cumsum(f) / SR; saw = 2 * (ph % 1) - 1
        vv = bp(saw, 500 + rng.random() * 300, 1300 + rng.random() * 700) * np.sin(np.pi * vt / vd) ** 1.5
        s = seg(a); e = min(len(x), s + len(vv)); x[s:e] += vv[:e - s] * .5
    return lp(x, 4000) * v
def snort(v=1.0):
    d = .5; tt = t_(d); env = np.where(tt < .2, np.sin(np.pi * tt / .2), 0) + np.where(tt > .25, np.sin(np.pi * np.clip(tt - .25, 0, .22) / .22) * .7, 0)
    return lp(bp(noise(d), 250, 1600) * env + bp(noise(d), 60, 180) * env * .4 * (np.sin(2 * np.pi * 30 * tt) > 0), 2500) * v
def whinny(v=1.0, sad=False):
    d = 1.1 if not sad else .8; tt = t_(d)
    f = (950 if not sad else 650) * (1 - .45 * tt / d) * (1 + .09 * np.sin(2 * np.pi * (14 - 6 * tt / d) * tt))
    ph = np.cumsum(f) / SR; x = sum(np.sin(2 * np.pi * ph * h) / h ** 1.2 for h in range(1, 7))
    x = bp(x, 400, 4000) * np.sin(np.pi * tt / d) ** .6 + bp(noise(d), 1500, 5000) * .08 * np.sin(np.pi * tt / d)
    return norm(x) * v
from sfx import creak as wcreak, clack, crash as wcrash
L = lambda k: allt(k)[0]
W = {l['id']: l for l in json.load(open(os.path.join(HERE, 'voice', 'words.json')))}
def wend(lid, word):   # the end of a spoken word, on the film clock: big impacts put their body after it so the word stays clear
    return V[lid] + next(w['t1'] for w in W[lid]['words'] if w['w'].lower().strip('.,!') == word)

def scream1(d=1.0, v=1.0, f0=None):
    tt = t_(d); f0 = f0 or 380 + rng.random() * 300
    f = f0 * (1 + .25 * np.sin(np.pi * tt / d)) * (1 + .03 * np.sin(2 * np.pi * 6 * tt)); ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1; x = bp(saw, 700, 1300) + bp(saw, 2200, 3200) * .5 + bp(noise(d), 1500, 4000) * .05
    return norm(x) * np.sin(np.pi * tt / d) ** .7 * v
def panic(d, v=1.0, n=22):
    x = bp(noise(d), 300, 2500) * .25
    for k in range(n):
        vd = .4 + rng.random() * .9; s = seg(rng.random() * max(.01, d - vd)); y = scream1(vd, .5 + rng.random() * .5); e = min(len(x), s + len(y)); x[s:e] += y[:e - s] * .5
    return x * v
def gloopy(d, v=1.0, rate=14, lo=90, hi=320):
    """thick bubbling: low pitched plops with upward sweeps, wet noise underneath"""
    x = lp(brown(d), 300) * .4
    for k in range(int(d * rate)):
        pd = .06 + rng.random() * .12; pt = t_(pd); f = (lo + rng.random() * (hi - lo)) * (1 + 2.2 * pt / pd)
        y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * pt / pd) ** 2; s = seg(rng.random() * (d - pd)); x[s:s + len(y)] += y * (.3 + rng.random() * .7)
    return x * v
def molroar(d, v=1.0):
    """the wave: a huge low wet rumble, churning gloops, cracking timber"""
    tt = t_(d); b = lp(brown(d), 160) * (1 + .3 * np.sin(2 * np.pi * .9 * tt)); m = bp(noise(d), 120, 900) * .35 * (1 + .5 * np.sin(2 * np.pi * 2.7 * tt))
    x = norm(b) + m + gloopy(d, .45, 20, 60, 200)
    return norm(x) * np.minimum(1, tt / .08) * np.minimum(1, (d - tt) / .5) * v
def debris(d, v=1.0, rate=4):
    x = np.zeros(seg(d))
    for k in range(int(d * rate)):
        c = wcrash(.5 + rng.random() * .5) if rng.random() < .3 else clack(.5 + rng.random() * .4, 1)
        c = lp(c, 3000); s = seg(rng.random() * (d - .9)); e = min(len(x), s + len(c)); x[s:e] += c[:e - s] * (.3 + rng.random() * .5)
    return x * v
def splat(v=1.0):
    d = .7; tt = t_(d); return (fit(thump(1, 60), d) + lp(noise(d), 1200) * np.exp(-tt * 9) * .8 + gloopy(d, .4, 25)) * v
def drip(v=1.0, f0=500):
    d = .12; tt = t_(d); f = f0 * (1 + 2.5 * tt / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 30) * v
def gull(v=1.0):
    d = .55; tt = t_(d); f = 1500 * (1 + .4 * np.sin(np.pi * tt / d)) * (1 - .3 * tt / d)
    x = sum(np.sin(2 * np.pi * np.cumsum(f * h) / SR) / h ** 1.5 for h in (1, 2, 3)); return bp(x, 900, 5000) * np.sin(np.pi * tt / d) ** 1.5 * v
def waves(d, v=1.0):
    tt = t_(d); return lp(noise(d), 700) * (.5 + .5 * np.sin(2 * np.pi * .23 * tt) ** 2) * v
def horn(v=1.0, d=1.8, f0=110):
    tt = t_(d); x = sum(np.sin(2 * np.pi * f0 * h * tt) / h for h in range(1, 9)); return lp(x, 900) * np.minimum(1, tt / .15) * np.minimum(1, (d - tt) / .4) * v
def chirp(v=1.0):
    d = .12; tt = t_(d); f = 3200 + 1500 * np.sin(np.pi * tt / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) * v
def metping(v=1.0, f=1800):
    d = .9; tt = t_(d); return (sum(a * np.sin(2 * np.pi * f * r * tt) * np.exp(-tt * k) for r, a, k in ((1, 1, 5), (2.76, .5, 8), (5.4, .25, 12))) + hp(noise(d), 3000) * np.exp(-tt * 80)) * v
def rivet(v=1.0):
    d = .25; tt = t_(d); return (hp(noise(d), 1000) * np.exp(-tt * 90) + metping(.4, 1400 + rng.random() * 1200)[:seg(d)] + fit(thump(.4, 90), d)) * v
def groan(d, v=1.0, f0=45):
    tt = t_(d); f = f0 * (1 + .15 * np.sin(2 * np.pi * .7 * tt)) + 6 * bp(noise(d), 2, 10); saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return lp(saw, 500) * np.sin(np.pi * tt / d) * v
def screech(d, v=1.0, f0=900):
    tt = t_(d); f = f0 * (1 + .3 * np.sin(2 * np.pi * 1.3 * tt)) + 80 * bp(noise(d), 5, 30); ph = np.cumsum(f) / SR
    x = sum(np.sin(2 * np.pi * ph * h) / h for h in (1, 2, 3.1)) + bp(noise(d), 2000, 6000) * .3
    return x * np.minimum(1, tt / .1) * np.minimum(1, (d - tt) / .3) * v
def bell(v=1.0):
    d = 1.4; tt = t_(d); return sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt * k) for f, a, k in ((880, 1, 3), (2200, .6, 5), (3500, .3, 8))) * v
def slosh(v=1.0, d=.6):
    tt = t_(d); return (bp(noise(d), 200, 1400) * np.sin(np.pi * tt / d) ** 2 * .6 + gloopy(d, .5, 18)) * v
def sniff(v=1.0):
    d = .35; tt = t_(d); return bp(noise(d), 1500, 6000) * (tt / d) ** 1.5 * np.where(tt > .3, (d - tt) / .05, 1) * v

# ---------- the score (D minor, then A minor) ----------
sc = []
# hook: timpani roll, tremolo strings, brass stabs; a low stab on "molasses"
sc += [(0, 'timpani', 'D2', 1.4, 1, 0), (0, 'trombone', 'D3', 1.0, .85, -.1), (0, 'horn', 'A3', 1.0, .8, .1), (0, 'trumpet', 'F4', .8, .75, .2), (0, 'contrabass', 'D1', 4.4, .6, 0)]
sc += [(.05, 'violins_trem', p, 4.4, .45, pn) for p, pn in (('D5', .3), ('F5', .2), ('A4', -.2))] + [(.05, 'cellos', 'D2', 4.4, .5, -.25)]
for k in range(14): sc.append((.6 + k * .12, 'timpani', 'A1', .2, .25 + .03 * k, 0))
sm = at('splat')
sc += [(sm, 'timpani', 'D2', 1.2, 1, 0), (sm, 'trombone', 'Bb2', .9, .7, -.1), (sm, 'horn', 'D4', .9, .55, .1)]
# the set-up: a sly pizzicato in D minor, 0.3 s steps, glockenspiel winks
p0, p1 = V['l2'] - .05, at('thermo'); Q = .3
bassl = ['D2', 'A2', 'D2', 'A2', 'Bb1', 'F2', 'A1', 'E2']
mel = ['A4', None, 'D5', None, 'F5', 'E5', 'D5', None, 'C#5', None, 'E5', None, 'A4', None, None, None,
       'Bb4', None, 'D5', None, 'F5', 'G5', 'F5', 'E5', 'D5', None, 'A4', None, 'D5', None, None, None]
k = 0; s = p0
while s < p1 - .1:
    if k % 2 == 0: sc.append((s, 'cellos_pizz', bassl[(k // 2) % 8], .4, .6, -.25))
    p = mel[k % 32]
    if p: sc.append((s, 'violins_pizz', p, .25, .5 + .1 * (k % 4 == 0), .25))
    if k % 16 == 6: sc.append((s, 'glockenspiel', 'A6', .5, .25, .35))
    k += 1; s += Q
sc += [(at('boing'), 'violins_pizz', 'D5', .2, .8, .3), (at('boing') + .12, 'violins_pizz', 'A4', .3, .8, .3)]
for i, e in enumerate(allt('plink')): sc.append((e['t'], 'glockenspiel', ['D6', 'F6', 'A6', 'F6', 'D7'][i], .5, .3, .3))
# the warm day: strings swelling, rising; then dead silence before the "machine-gun"
w0 = at('thermo'); w1 = at('mgun') - .3
sc += [(w0, 'cellos', 'F2', w1 - w0, .4, -.2), (w0, 'violas', 'C3', w1 - w0, .35, 0), (w0, 'violins', 'A4', (w1 - w0) / 2, .3, .2), (w0 + (w1 - w0) / 2, 'violins', 'C5', (w1 - w0) / 2, .35, .2),
       (w0 + .4, 'glockenspiel', 'F6', .6, .25, .3), (w0 + 1.6, 'glockenspiel', 'C7', .6, .2, .3)]
# the rivets: a staccato build, accelerating, a timpani roll
r0, r1 = at('rivets'), at('burst'); s = r0; k = 0
while s < r1 - .05:
    u = (s - r0) / (r1 - r0); sc.append((s, 'cellos_spic', ['D2', 'D2', 'Eb2', 'D2'][k % 4], .12, .5 + .4 * u, -.2))
    if k % 2: sc.append((s, 'violins_spic', ['A4', 'Bb4'][k // 2 % 2], .1, .35 + .4 * u, .2))
    sc.append((s, 'timpani', 'A1', .15, .2 + .5 * u, 0)); k += 1; s += .2 - .1 * u
# the burst and the wave: full action, D minor, 160 bpm
b = at('burst'); hush = at('hush'); Q = .1875
bw = wend('l7', 'burst')
sc += [(b, 'timpani', 'D2', 1.6, 1, 0), (b, 'gong', None, 3, .6, 0), (bw, 'trombone', 'D2', 1.4, 1, -.1), (bw, 'trombone', 'A2', 1.4, .9, .1), (bw, 'horn', 'D4', 1.4, .9, 0), (bw, 'trumpet', 'D5', 1.0, .9, .2), (bw, 'trumpet', 'F4', 1.0, .85, -.2)]
harm = [('D', ['D5', 'A4', 'F5', 'A4']), ('Bb', ['D5', 'Bb4', 'F5', 'Bb4']), ('Gm', ['D5', 'G4', 'Bb4', 'G4']), ('A', ['C#5', 'A4', 'E5', 'A4'])]
roots = {'D': ('D2', 'D3', 'D4'), 'Bb': ('Bb1', 'Bb2', 'F4'), 'Gm': ('G1', 'G2', 'G4'), 'A': ('A1', 'A2', 'E4')}
brass = {'D': ['D4', 'F4', 'A4'], 'Bb': ['D4', 'F4', 'Bb4'], 'Gm': ['D4', 'G4', 'Bb4'], 'A': ['C#4', 'E4', 'A4']}
k = 0; s = b + .9; fh = at('crash')
while s < hush - .2:
    hn, pat = harm[(k // 16) % 4]; tb = 'G2' if roots[hn][0] == 'G1' else roots[hn][0].replace('1', '2')
    sc.append((s, 'violins_trem' if k % 8 == 0 else 'violins_spic', pat[k % 4], .17 if k % 8 else Q * 8, .5 if k % 8 else .3, .25))
    if k % 2 == 0: sc.append((s, 'cellos_spic', roots[hn][1], .18, .7, -.25))
    if k % 4 == 0: sc.append((s, 'timpani', tb, .4, .65, 0))
    if k % 16 == 0: sc += [(s, 'contrabass', roots[hn][0], Q * 16, .6, -.1)] + [(s, 'horn' if i < 2 else 'trumpet', p, Q * 6, .6, [-.15, .1, .2][i]) for i, p in enumerate(brass[hn])] + [(s, 'trombone', roots[hn][1], Q * 6, .65, -.2)]
    if k % 16 == 10: sc += [(s, 'horn', brass[hn][2], Q * 2, .6, .1), (s + Q * 2, 'horn', brass[hn][1], Q * 3, .55, .1)]
    sc.append((s, 'snare2', None, .1, .25 + .15 * (k % 4 == 0), -.1))
    k += 1; s += Q
fw = wend('l8', 'foundations')
sc += [(fh, 'timpani', 'D2', 1.5, 1, 0), (fw, 'clash', None, 1.5, .7, .2), (fw, 'trombone', 'D2', 1.0, 1, -.1), (fw, 'trumpet', 'D5', .8, .9, .2), (fw, 'trumpet', 'A4', .8, .85, -.2), (fw, 'horn', 'F4', 1.0, .9, 0)]
# "you couldn't get out": a low cello drone, a lone piano, the heartbeat
hd = L('hush')['dur']
sc += [(hush + .05, 'cellos', 'D2', hd, .45, -.2), (hush + .05, 'contrabass', 'D1', hd, .45, 0), (hush + .5, 'violins_trem', 'Eb5', hd - .5, .2, .3)]
for i, p in enumerate(['D4', 'A3', 'F4', 'E4']): sc.append((hush + .3 + i * .8, 'piano', p, 1.4, .42, .1))
# night: slow somber strings in A minor, sparse glockenspiel
n0 = at('night'); n1 = at('courtroom'); BB = (n1 - n0) / 4
for i, (r, ch) in enumerate([('A2', ['A3', 'C4', 'E4']), ('F2', ['A3', 'C4', 'F4']), ('D2', ['A3', 'D4', 'F4']), ('E2', ['G#3', 'B3', 'E4'])]):
    s = n0 + i * BB; sc += [(s, 'cellos', r, BB + .1, .4, -.25), (s, 'violas', ch[0], BB + .1, .3, -.05), (s, 'violins', ch[2].replace('4', '5'), BB + .1, .28, .25), (s, 'piano', r, BB, .35, -.1)]
    sc.append((s + BB * .5, 'glockenspiel', ['E6', 'C6', 'A5', 'B5'][i], .8, .16, .35))
# the court: a pizzicato "detective" march, timpani on the gavel, stamp
c0 = n1; cs = at('summer'); s = c0 + .1; k = 0
while s < cs - .15:
    sc.append((s, 'cellos_pizz', ['A1', 'E2', 'A1', 'E2', 'F1', 'C2', 'E1', 'B1'][k % 8], .3, .6, -.2))
    if k % 2: sc.append((s, 'violins_pizz', ['C5', 'B4', 'A4', 'G#4'][(k // 2) % 4], .2, .4, .25))
    k += 1; s += .32
sc += [(at('tympani'), 'timpani', 'A1', 1, .75, 0), (at('gavel'), 'timpani', 'E2', 1, .9, 0), (at('gavel'), 'contrabass_pizz', 'E1', .6, .8, 0),
       (at('stamp'), 'timpani', 'A1', 1.2, 1, 0), (at('stamp'), 'trombone', 'A2', .7, .85, -.1), (at('stamp'), 'horn', 'C4', .7, .8, .1), (at('stamp'), 'trumpet', 'D#4', .6, .7, .2)]
# summer: a lazy major piano, then a creepy sting on "smell"
st = at('sting'); s = cs + .1; k = 0
lazy = [('F2', ['A3', 'C4', 'F4'], 'A4'), ('C2', ['G3', 'C4', 'E4'], 'G4'), ('Bb1', ['F3', 'Bb3', 'D4'], 'F4'), ('C2', ['G3', 'Bb3', 'E4'], 'E4')]
while s < st - .2:
    r, ch, m = lazy[k % 4]; sc += [(s, 'piano', r, 1.0, .42, -.2)] + [(s + .35 + .03 * i, 'piano', p, .6, .3, -.05) for i, p in enumerate(ch)] + [(s + .2, 'piano', m.replace('4', '5'), .5, .32, .2)]
    k += 1; s += 1.0
sc += [(st, 'timpani', 'D2', 2, 1, 0), (st, 'piano', 'D1', 2, .9, -.2), (st, 'piano', 'D2', 2, .8, -.1), (st, 'piano', 'Ab2', 2, .85, 0), (st, 'piano', 'C#3', 2, .8, .1),
       (st, 'cellos', 'D2', 1.2, .8, -.2), (st, 'contrabass', 'D1', 1.2, .8, 0), ]
sw = wend('l13', 'smell')
sc += [(sw, 'violins_trem', 'G#5', 1.0, .55, .3), (sw, 'violins_trem', 'A5', 1.0, .45, .2), (sw, 'tubular_bells', 'D5', 2, .55, .3)]
score = S.render(sc, DUR + 1, master=False)
score = S.room(score, .45, .18)
# a beat of silence right before the "machine-gun" rattle
mg = at('mgun'); a = seg(mg - .35); score[a:a + seg(.25)] *= np.linspace(1, 0, seg(.25))[:, None]; score[a + seg(.25):seg(r0)] *= 0
add2(mus, score[:N], 0)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'score.wav'), score[:int(DUR * SR)], SR)

# ---------- effects ----------
for e in allt('boom'): add(buf, verb(thump(1.0, 38), 2.5, .6), e['t'], .9)
for e in allt('roar'): d = e['dur'] + .4; add(bed, fade(molroar(d, .45 * e.get('vol', 1)), .01, .4), e['t'], 1)
for e in allt('scream'): add(buf, verb(scream1(1.1, .25, 520), .8, .3), e['t'], 1, -.3)
for e in allt('crash_debris'): add(bed, debris(e['dur'], .35, 4), e['t'], 1, .2)
for e in allt('splat'): add(buf, lp(splat(.8), 500), e['t'], 1)
for e in allt('cut'): add(buf, whoosh(.3, .25), e['t'] - .2, 1, .1)
for e in allt('harbor'):
    d = e['dur']; x = waves(d, .08)
    for k in range(int(d / 2.2)): g = gull(.08); s0 = seg(rng.random() * (d - .6)); x[s0:s0 + len(g)] += g[:len(x) - s0]
    add(bed, fade(x, .3, .4), e['t'], 1, .2); add(bed, verb(horn(.06), 1.5, .5), e['t'] + 2.5, 1, .5)
for e in allt('eltrain'):
    d = e['dur']; tt = t_(d); x = lp(brown(d), 250) * .4 * np.sin(np.pi * tt / d)
    for k in range(int(d * 3)): add(bed, clack(.7, .2), e['t'] + k / 3, e.get('vol', 1), -.4)
    add(bed, x, e['t'], e.get('vol', 1), -.3)
for e in allt('clop'): walkhooves(e['t'], e['dur'], 1.6, .35)
for e in allt('creak'):
    if e.get('deep'): add(buf, verb(groan(1.4, .35, 38), 1.2, .4), e['t'], 1)
    else:
        for k in range(3): add(buf, lp(wcreak(.3 * e.get('vol', 1)), 1500), e['t'] + k * .2, 1, .3)
for e in allt('gloop'): add(buf, gloopy(e['dur'], .3, 8), e['t'], 1, .3)
for i, e in enumerate(allt('drip')): add(buf, verb(drip(.25, 450 + 60 * (i % 3)), .5, .4), e['t'], 1, .25)
for e in allt('brush'): d = .3; add(buf, bp(noise(d), 1500, 6000) * np.sin(np.pi * t_(d) / d) * .12, e['t'], 1, -.15)
for e in allt('whistle'):
    d = .5; tt = t_(d); f = np.where(tt < .25, 1300, 1700 - 400 * (tt - .25) / .25); add(buf, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** .5 * .1, e['t'], 1, -.1)
for e in allt('squirt'): d = .25; tt = t_(d); add(buf, (bp(noise(d), 800, 3000) * np.exp(-tt * 12) * .5 + np.pad(drip(.4, 250), (0, seg(d) - seg(.12)))), e['t'], 1, .2)
for e in allt('boing'): d = .4; tt = t_(d); add(buf, np.sin(2 * np.pi * np.cumsum(220 + 200 * np.sin(2 * np.pi * 9 * tt) * np.exp(-tt * 6)) / SR) * np.exp(-tt * 6) * .15, e['t'], 1, .2)
for e in allt('plink'): add(buf, metping(.06, 2600 + rng.random() * 400), e['t'], 1, .3)
for e in allt('slurp'): d = .5; tt = t_(d); add(buf, bp(noise(d), 700, 2500) * np.sin(np.pi * tt / d) ** 2 * .25 + gloopy(d, .15, 16, 200, 500), e['t'], 1, .1)
for e in allt('thermo'): d = e['dur']; tt = t_(d); add(buf, np.sin(2 * np.pi * np.cumsum(500 + 900 * tt / d) / SR) * np.sin(np.pi * tt / d) * .025, e['t'], 1, -.3)
for e in allt('birds'):
    for k in range(int(e['dur'] * 4)): add(bed, chirp(.05), e['t'] + rng.random() * e['dur'], 1, rng.random() - .5)
for e in allt('mgun'):
    s = e['t']; k = 0
    while s < e['t'] + e['dur']: add(buf, rivet(.45), s, 1, (rng.random() - .5) * .6); s += .06 + .03 * rng.random(); k += 1
    add(buf, verb(groan(e['dur'], .15, 42), 1.0, .3), e['t'], 1)
for e in allt('rivets'):
    for k in range(int(e['dur'] * 7)): add(buf, rivet(.22 + .15 * rng.random()), e['t'] + rng.random() * e['dur'], 1, (rng.random() - .5) * .8)
for e in allt('ping'): add(buf, verb(metping(.2, 2100), .8, .4), e['t'], 1, .3)
for e in allt('groan'): add(buf, verb(groan(e['dur'] + .4, .2, 40), 1.4, .4), e['t'], 1)
for e in allt('burst'):
    add(buf, verb(thump(1.0, 34), 3.0, .7), e['t'], 1); add(buf, verb(screech(.9, .1, 380), 1.2, .4), bw, 1, .2)
    add(buf, verb(lp(noise(1.5), 500) * env_exp(1.5, .35) * .5, 1.5, .4), bw, 1); add(buf, lp(splat(.6), 700), bw + .2, 1)
for e in allt('screams'): d = e['dur']; add(bed, fade(verb(panic(d, .12), 1.0, .35)[:seg(d)], .3, .8), e['t'], 1)
for e in allt('gallop'): gallop(e['t'], e['dur'], e.get('n', 1), e.get('vol', 1) * .55)
for e in allt('whinny'): add(buf, verb(whinny(.3), 1.0, .3), e['t'], 1, -.2)
for e in allt('metal'): add(buf, verb(screech(e['dur'], .08, 600) + groan(e['dur'], .16, 50), 1.2, .4), e['t'], 1, -.2)
for e in allt('brakes'): add(buf, verb(screech(e['dur'], .045, 2600), .8, .3), e['t'], 1, -.35)
for e in allt('crash'):
    add(buf, verb(thump(1.0, 40), 2.0, .5), e['t'], 1); add(buf, wcrash(.6), fw, 1, -.2); add(buf, wcrash(.5), fw + .15, 1, .2)
    add(buf, lp(noise(1.2), 1500) * env_exp(1.2, .3) * .4, fw, 1)
for e in allt('firebell'):
    s = e['t']
    while s < e['t'] + e['dur']: add(buf, bell(.07), s, 1, -.3); s += .22
for e in allt('hush'): d = e['dur']; add(bed, fade(lp(brown(d), 120) * .25, .2, .3), e['t'], 1)
for e in allt('heartbeat'):
    s = e['t'] + .2
    while s < e['t'] + e['dur'] - .3: add(buf, heartbeat(.55), s, 1); s += .75
for e in allt('squelch'):
    for k in range(3): add(buf, slosh(.35, .5), e['t'] + k * .55, 1, .1)
for e in allt('gulp'): add(buf, verb(gloopy(.4, .5, 15, 60, 140), .8, .3), e['t'], 1)
for e in allt('night'):
    d = e['dur']; tt = t_(d); add(bed, fade(bp(noise(d), 200, 900) * (.5 + .5 * np.sin(2 * np.pi * .3 * tt)) * .06 + waves(d, .05), .5, .4), e['t'], 1)
    add(bed, verb(horn(.04, 2.2, 82), 2, .6), e['t'] + 1.2, 1, .6)
for e in allt('wade'):
    s = e['t']
    while s < e['t'] + e['dur'] - .4: add(buf, slosh(.25, .7), s, 1, (rng.random() - .5) * .6); s += .65
for e in allt('courtroom'): d = e['dur']; add(bed, fade(verb(crowd(d, .05, .5), 1.4, .5)[:seg(d)] + lp(brown(d), 200) * .05, .3, .3), e['t'], 1)
for e in allt('paper'): add(buf, bp(noise(.4), 1500, 7000) * np.sin(np.pi * t_(.4) / .4) * .22 + whoosh(.4, .25)[:seg(.4)], e['t'], 1, .2)
for e in allt('gavel'):
    add(buf, verb(clack(.6, .8) + fit(thump(.7, 120), .09), 1.2, .5), e['t'], 1)
for e in allt('stamp'): add(buf, verb(thump(.9, 90), .5, .2), e['t'], 1); add(buf, lp(noise(.12), 3000) * env_exp(.12, .02) * .5, e['t'], 1)
for e in allt('summer'):
    d = e['dur']; tt = t_(d); cic = bp(noise(d), 4000, 7000) * (np.sin(2 * np.pi * 45 * tt) > .2) * (.5 + .5 * np.sin(2 * np.pi * .4 * tt)) * .02
    add(bed, fade(cic + lp(brown(d), 300) * .06, .3, .2), e['t'], 1, .3)
    for k in range(5): add(bed, chirp(.04), e['t'] + rng.random() * d, 1, rng.random() - .5)
for e in allt('sniff'): add(buf, sniff(.3), e['t'], 1, -.1)
add(buf, verb(thump(1.0, 34), 2.0, .5), st, .8)

# ---------- narration: warm, close; beds and music ducked under it ----------
fx = buf.copy(); buf[:] = 0   # effects get their own (lighter) ducking under the voice
duck = np.ones(N)
for e in allt('voice'):
    x, sr = sf.read(os.path.join(HERE, 'voice', e['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR)
    x = x + .25 * lp(x, 220) - .1 * hp(x, 7000)
    x = compress(norm(x) * .9, .3, 2.5)
    add(buf, norm(x) * .95, e['t'], 1)
    a, b2 = int(e['t'] * SR), int((e['t'] + len(x) / SR) * SR); duck[a:b2] = 0
duck = fftconvolve(duck, np.ones(2400) / 2400, 'same')[:, None]
dk = lambda lo: lo + (1 - lo) * duck
buf += fx * dk(.36) + bed * dk(.24) + mus * dk(.32) * .9
cut = int(allt('cut')[-1]['t'] * SR); buf[cut:cut + 240] *= np.linspace(1, 0, 240)[:, None]; buf[cut + 240:] = 0
for c in range(2): buf[:, c] = limit(compress(buf[:, c], .35, 2.5), .9)
buf = buf[:int(DUR * SR)]
sf.write(os.path.join(HERE, 'out', 'mix.wav'), buf, SR, subtype='PCM_24')
print('mix', round(len(buf) / SR, 2), 's')
