# Sound for the Dyatlov Pass incident (1959). Cue list from events.json plus the narration.
# Score on sampled instruments in E minor, cold and sparse: a half-step motif (E-F) high in bowed vibraphone and glass,
# low drones in contrabass and cellos. The storm wind, the knife sawing through canvas, the rip, steps in snow, skis,
# the fire, water under the snow, paper, the Geiger counter, the stamp and the avalanche are synthesized.
import json, os, sys
import numpy as np, soundfile as sf, soxr
from scipy.signal import fftconvolve
LIB = os.environ.get('LIB', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, t_, noise, brown, lp, hp, bp, env_exp, norm, whoosh, thump, pop, click, ding, heartbeat, compress, limit, add
from sfx import clack, crash as wcrash
import sampler as S
import sfx as _sfx
_thump, _click, _add = thump, click, add

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
DUR = ev['dur']; E = ev['ev']
allt = lambda k: [e for e in E if e['type'] == k]
at = lambda k, n=0: allt(k)[n]['t']
N = int(DUR * SR) + SR
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); mus = np.zeros((N, 2)); rng = np.random.default_rng(1959)
seg = lambda d: int(round(d * SR))
V = {e['id']: e['t'] for e in allt('voice')}
W = {l['id']: l for l in json.load(open(os.path.join(HERE, 'voice', 'words.json')))}
def _w(lid, word, n=0):
    ws = [w for w in W[lid]['words'] if w['w'].lower().strip('.,!?') == word]; return ws[n]
def wst(lid, word, n=0): return V[lid] + _w(lid, word, n)['t0']
def wend(lid, word, n=0): return V[lid] + _w(lid, word, n)['t1']   # big hits put their body after the word so it stays clear

def fade(x, a=.02, b=.02):
    x = x.copy(); na, nb = int(a * SR), int(b * SR)
    if na: x[:na] *= np.linspace(0, 1, na)[(...,) + (None,) * (x.ndim - 1)]
    if nb: x[-nb:] *= np.linspace(1, 0, nb)[(...,) + (None,) * (x.ndim - 1)]
    return x
def fit(x, d): n = seg(d); x = x[:n]; return np.pad(x, (0, n - len(x)))
# every synthesized sound gets a 2 ms ramp in and out: a transient with no ramp is a click on a small speaker
thump = lambda *a, **k: fade(_thump(*a, **k), .002, .002)
click = lambda *a, **k: fade(_click(*a, **k), .0015, .002)
def add(dst, x, t0, *a): return _add(dst, fade(x, .002, .004), t0, *a)
def add2(dst, x, t0, g=1.0):
    s = int(t0 * SR)
    if s < 0: x = x[-s:]; s = 0
    e = min(len(dst), s + len(x))
    if e > s: dst[s:e] += x[:e - s] * g
def verb(x, d=1.2, k=.25):
    ir = rng.standard_normal(seg(d)) * np.exp(-t_(d) / (d / 5)); ir = lp(ir, 3500)
    out = np.concatenate([x, np.zeros(seg(d))]); w = fftconvolve(x, ir)[:len(out)] / 30
    return out + np.pad(w, (0, len(out) - len(w))) * k
def st(x, w=.4):   # a mono texture into a wide stereo pair: the right channel slightly delayed and filtered
    r = x[::-1]   # the same texture played backwards: decorrelated, no comb filter, and no wrap-around seam (np.roll left one .437 s in)
    return np.stack([x, (1 - w) * x + w * r], 1)
def slow(d, rate, depth=.5):   # a slow random swell, 0..1
    n = max(4, int(d * rate) + 3); pts = rng.random(n); xs = np.linspace(0, d, n)
    return 1 - depth + depth * np.interp(t_(d), xs, pts)

# ---------- synthesized sounds ----------
inword = lambda t, pad=.06: any(V[l] + w['t0'] - pad < t < V[l] + w['t1'] for l in V for w in W[l]['words'])
SH = ev['shots']; SHK = {s['i']: s for s in SH}
def gap(t, need=.25):
    g = t
    while any(inword(g + k * .05, .04) for k in range(int(need / .05) + 1)): g += .05
    return g
def storm(d, v=1.0, howl=1.0):   # a mountain storm: a deep roar, gusts, a whistling howl riding them, blown snow hiss
    g = slow(d, .7, .8); x = lp(brown(d), 300) * (.5 + .5 * g) * .9 + bp(noise(d), 200, 1200) * g * .6 + bp(noise(d), 2500, 7000) * g ** 2 * .05
    f = 380 + 300 * slow(d, .35, 1.0); ph = np.cumsum(f) / SR; x += np.sin(2 * np.pi * ph) * slow(d, .6, .9) ** 3 * .05 * howl
    f2 = 610 + 200 * slow(d, .5, 1.0); ph2 = np.cumsum(f2) / SR; x += np.sin(2 * np.pi * ph2) * slow(d, .8, .9) ** 4 * .025 * howl
    return x * v
def breeze(d, v=1.0): g = slow(d, .5, .6); return (bp(noise(d), 150, 900) * g * .5 + lp(brown(d), 200) * .4) * v
def roomtone(d, v=1.0): return (lp(brown(d), 200) * .5 + bp(noise(d), 100, 130) * .15 + lp(bp(noise(d), 200, 1200), 1200) * slow(d, 1.5, .6) * .15) * v
def saw(d, rate=5.0, v=1.0):   # a knife sawing down heavy canvas: each stroke a rough burst of fibre parting, with a low push
    x = np.zeros(seg(d)); k = 0
    while k / rate < d - .05:
        a = seg(k / rate + rng.random() * .015); L2 = .14 + rng.random() * .04; tt = t_(L2)
        b = bp(noise(L2), 700, 5200) * np.sin(np.pi * tt / L2) ** 1.5 * (1 + .9 * (rng.random(len(tt)) > .9)) * .35 + lp(noise(L2), 400) * np.sin(np.pi * tt / L2) * .35
        x[a:a + len(b)] += b[:len(x) - a]; k += 1
    return x * v
def rip(v=1.0, d=.55):   # the canvas torn wide: a long rough rip, threads snapping, then the flap
    tt = t_(d); x = bp(noise(d), 500, 6500) * (np.abs(np.sin(2 * np.pi * 47 * tt)) ** 2 + .3) * np.exp(-tt / .3) * .6 + lp(noise(d), 500) * np.exp(-tt / .2) * .6
    for k in range(7): a = seg(rng.random() * d * .7); c = fit(click(1.2 + rng.random(), .4), .02); x[a:a + len(c)] += c[:len(x) - a] * .25
    fl = fit(thump(.7, 90), .25) * .5 + bp(noise(.25), 200, 1500) * env_exp(.25, .05) * .3; a = seg(d * .6); x[a:a + len(fl)] += fl[:len(x) - a]
    return x * v
def crunch(v=1.0, soft=0.0):   # a foot in deep snow: a squeaky crunch (soft: a sock, muffled)
    d = .16; tt = t_(d); x = bp(noise(d), 900 - soft * 600, 5000 - soft * 3600) * np.sin(np.pi * tt / d) ** .8 * (1 + (rng.random(len(tt)) > .93) * 1.5) * .3 + fit(thump(.4, 120), d) * .25
    return x * v
def steps(d, rate, v=1.0, soft=0.0):
    x = np.zeros(seg(d)); k = 0
    while k / rate < d - .1:
        a = seg(k / rate + rng.random() * .02); c = crunch(.8 + .3 * rng.random(), soft); x[a:a + len(c)] += c[:len(x) - a]; k += 1
    return x * v
def skis(d, v=1.0):   # skis gliding: long soft hisses, the poles' bite
    x = np.zeros(seg(d)); t = 0
    while t < d - .3:
        L2 = .5 + rng.random() * .2; tt = t_(L2); s = bp(noise(L2), 1200, 6000) * np.sin(np.pi * tt / L2) ** 2 * .12; a = seg(t); x[a:a + len(s)] += s[:len(x) - a]
        p = fit(click(.6, .3), .03) * .2; x[a:a + len(p)] += p[:len(x) - a]; t += .62
    return x * v
def crackle(d, v=1.0):   # a small dying fire: a soft breathy roar, sparse pops
    x = lp(noise(d), 600) * slow(d, 3, .6) * .25
    for k in range(int(d * 9)): a = seg(rng.random() * d); c = fit(click(.8 + rng.random() * 1.2, .5), .015) * (.2 + rng.random() * .4); x[a:a + len(c)] += c[:len(x) - a]
    return x * v
def water(d, v=1.0):   # a stream under snow: a small bright trickle
    tt = t_(d); x = np.zeros(len(tt))
    for k in range(int(d * 14)):
        a = rng.random() * d; L2 = .04 + rng.random() * .05; f = 900 + rng.random() * 1600; t2 = t_(L2); b = np.sin(2 * np.pi * (f + 3000 * t2) * t2) * np.sin(np.pi * t2 / L2) ** 2; i = seg(a); x[i:i + len(b)] += b[:len(x) - i] * .06
    return (x + bp(noise(d), 400, 2500) * .04) * v
def geiger(d, r0, r1, v=1.0):   # the counter's clicks, a Poisson rain whose rate climbs from r0 to r1 per second
    x = np.zeros(seg(d)); t = 0
    while t < d:
        r = r0 + (r1 - r0) * (t / d) ** 1.5; t += rng.exponential(1 / max(r, .1))
        if t >= d: break
        c = hp(fit(click(2.2, 1), .006), 1500) * (.6 + .4 * rng.random()); a = seg(t); x[a:a + len(c)] += c[:len(x) - a]
    return x * v
def paper(v=1.0): d = .45; tt = t_(d); return (bp(noise(d), 1500, 7000) * np.sin(np.pi * tt / d) ** 2 * slow(d, 20, .8) * .4 + fit(thump(.3, 120), d) * .2) * v
def tear(v=1.0): d = .3; return bp(noise(d), 1200, 6000) * (np.abs(np.sin(2 * np.pi * 40 * t_(d))) ** 3) * env_exp(d, .12) * .5 * v
def slab(d, v=1.0):   # the avalanche: a crack, then a growing roar of snow and a deep rumble
    tt = t_(d); grow = np.clip(tt / (d * .6), 0, 1) ** 1.5 * np.clip((d - tt) / .4, 0, 1)
    x = (lp(brown(d), 160) * 1.4 + bp(noise(d), 200, 2500) * .5) * grow
    cr = fit(thump(1.0, 50), .4) * .8; cr[:seg(.08)] += hp(noise(.08), 1500) * env_exp(.08, .015) * .3; x[:len(cr)] += cr[:len(x)]
    return x * v

W1 = lambda l, w, n=0: wst(l, w, n); E1 = lambda l, w, n=0: wend(l, w, n); L = V
endt = at('end')
def S_(i): return SHK[i]
# ---------- the score (E minor) ----------
sc = []
HIT = lambda t0, v=1.0: [(t0, 'timpani', 'E2', 1.6, .8 * v, 0), (t0, 'piano', 'E1', 2.2, .7 * v, -.15), (t0, 'piano', 'F2', 2.2, .55 * v, .1), (t0, 'contrabass', 'E1', 2.0, .6 * v, 0),
                          (t0, 'gran_cassa', None, 1.5, .6 * v, 0), (t0 + .02, 'violins_trem', 'F6', 1.6, .2 * v, .3), (t0 + .02, 'violins_trem', 'E6', 1.6, .2 * v, -.3)]
COLD = lambda t0, d, v=1.0: [(t0, 'vibraphone_bowed', 'E5', d * .5, .22 * v, .25), (t0 + d * .5, 'vibraphone_bowed', 'F5', d * .5, .2 * v, .25), (t0, 'glass', 'E5', min(d, 2), .12 * v, -.25)]
# l1 the hook: the hit on frame 0, a high tremolo cluster over a low E; "and ran": a second hit, a running pulse of spiccato strings
sc += HIT(0.0, 1.0) + [(.05, 'contrabass', 'E1', 3.2, .4, 0), (.1, 'cellos', 'E2', 3.0, .25, -.2), (.4, 'violins_trem', 'B5', 2.8, .08, .3)] + COLD(.3, 2.8, .9)
s1 = S_(1)['t0']; sc += [(s1, 'timpani', 'E2', 1.0, .55, 0), (s1, 'trombone_stac', 'E2', .3, .3, -.1), (s1, 'gran_cassa', None, 1.0, .35, 0)]
t = s1; k = 0
while t < L['l2'] - .1: sc.append((t, 'cellos_spic', 'E2' if k % 4 < 2 else 'F2', .15, .3, -.2)); t += .17; k += 1
# l2 the map: a bowed E minor chord, a harp unfolding after "1959"
l2 = L['l2']; sc += [(l2, 'cellos', 'E2', L['l3'] - l2, .22, -.2), (l2 + .05, 'violas', 'B2', L['l3'] - l2, .14, 0), (l2, 'harp', 'E2', 1.5, .35, 0), (l2, 'vibraphone_bowed', 'G4', L['l3'] - l2, .12, .2)]
for i, p in enumerate(['E3', 'G3', 'B3', 'E4', 'G4', 'B4']): sc.append((V['l2'] + W['l2']['words'][-1]['t1'] + .02 + i * .08, 'harp', p, 1, .2, .15))
# l3 the trek: a light walking figure in pizzicato and glockenspiel, young and hopeful; "One fell sick": an oboe falls
l3 = L['l3']; on = W1('l3', 'one'); sc += [(l3, 'contrabass', 'E1', L['l4'] - l3, .2, 0), (l3, 'violas', 'B2', on - l3, .1, 0)]
mel = ['E5', 'G5', 'B5', 'A5', 'G5', 'F#5', 'G5', 'E5']; t = l3; k = 0
while t < on - .1:
    sc.append((t, 'violins_pizz', ['E3', 'B3'][k % 2], .25, .22, -.2))
    if k % 2 == 0: sc.append((t, 'glockenspiel', mel[(k // 2) % len(mel)], .4, .07, .25))
    t += .3; k += 1
sc += [(on, 'oboe', 'B4', .5, .14, .2), (on + .5, 'oboe', 'A4', .4, .13, .2), (on + .9, 'oboe', 'G4', L['l4'] - on - .9, .12, .2)]
# l4 the camp at dusk: a soft horn; "Dead Mountain": a low bell and the cold motif
l4 = L['l4']; dm = W1('l4', 'dead'); sc += [(l4, 'horn', 'E3', dm - l4, .14, -.15), (l4 + .2, 'horn', 'B3', dm - l4 - .2, .1, .15), (l4, 'cellos', 'E2', L['l5'] - l4, .18, -.2)]
sc += [(E1('l4', 'mountain') + .02, 'tubular_bells', 'E3', 2.5, .3, 0), (dm, 'contrabass', 'E1', L['l5'] - dm, .35, 0)] + COLD(dm, L['l5'] - dm, 1.0)
# l5 weeks later: thin high strings; "slashed": a stab
l5 = L['l5']; sl = E1('l5', 'slashed') + .01; sc += [(l5, 'violins_trem', 'E6', L['l6'] - l5, .04, .3), (l5, 'contrabass', 'E1', L['l6'] - l5, .22, 0)]
sc += [(sl, 'timpani', 'E2', .8, .45, 0), (sl, 'trombone_stac', 'E2', .3, .25, -.1), (sl, 'trombone_stac', 'F2', .3, .2, .1)]
# l6 the prints: a slow descending pizzicato, one note per print named
l6 = L['l6']; sc += [(l6, 'cellos', 'E2', L['l7'] - l6, .18, -.2)]
for i, wd in enumerate(['socks', 'one', 'bare']): sc.append((W1('l6', wd), 'cellos_pizz', ['B2', 'G2', 'E2'][i], .4, .32, -.1))
sc += COLD(l6 + .2, W1('l6', 'socks') - l6, .7)
# l7 the pine: a low drone; "two": violas in a close, aching interval
l7 = L['l7']; tw = W1('l7', 'two'); sc += [(l7, 'contrabass', 'E1', L['l8'] - l7, .3, 0), (tw, 'violas', 'G3', L['l8'] - tw, .12, -.1), (tw, 'violas', 'F#3', L['l8'] - tw, .09, .1)]
# l8 three more: a slow heartbeat on the timpani, the cold motif
l8 = L['l8']; t = l8 + .05
while t < L['l9'] - .3: sc += [(t, 'timpani', 'E2', .4, .25, 0), (t + .22, 'timpani', 'E2', .3, .15, 0)]; t += .9
sc += COLD(l8, L['l9'] - l8, .8) + [(l8, 'cellos', 'E2', L['l9'] - l8, .2, -.2)]
# l9 May: hand chimes, thin; "crushed chests", "fractured skull": two low blows after the words
l9 = L['l9']; sc += [(l9, 'hand_chimes', 'E5', 1.5, .12, .2), (l9 + .3, 'hand_chimes', 'B4', 1.5, .1, -.2), (l9, 'contrabass', 'E1', L['l10'] - l9, .25, 0)]
ch = E1('l9', 'chests') + .01; sk = E1('l9', 'skull') + .01
sc += [(ch, 'timpani', 'E2', .9, .4, 0), (ch, 'piano', 'E1', 1.2, .35, 0), (sk, 'timpani', 'F2', .9, .45, 0), (sk, 'piano', 'F1', 1.4, .4, 0), (sk, 'violins_trem', 'F6', 1.2, .08, .3)]
# l10 radiation: an eerie shimmer of bowed vibraphone and glass, a semitone apart
l10 = L['l10']; ra = W1('l10', 'radiation'); sc += [(l10, 'cellos', 'E2', L['l11'] - l10, .18, -.2), (ra, 'vibraphone_bowed', 'E5', L['l11'] - ra, .2, .25), (ra + .1, 'vibraphone_bowed', 'F5', L['l11'] - ra - .1, .18, -.25), (ra, 'glass', 'B5', 2.0, .12, 0)]
# l11 the verdict: a brass stab on the stamp; "avalanche": a timpani roll under the rumble
l11 = L['l11']; fo = E1('l11', 'force') + .02; av = W1('l11', 'avalanche')
sc += [(l11, 'contrabass', 'E1', fo - l11, .25, 0), (fo, 'trombone', 'E2', .9, .3, -.1), (fo, 'horn', 'B2', .9, .25, .1), (fo, 'timpani', 'E2', .8, .45, 0)]
t = av - 1.2
while t < av + .9: sc.append((t, 'timpani', 'E2', .2, .1 + .2 * max(0, 1 - abs(t - av) / 1.2), 0)); t += .07
sc += [(av, 'contrabass', 'E1', L['l12'] - av, .35, 0), (av, 'cellos', 'E2', L['l12'] - av, .2, -.2)]
# l12 not believed: three pizzicato plucks for the three cards, the cold motif
l12 = L['l12']; sc += COLD(l12, L['l13'] - l12, .8)
for i, wd in enumerate(['many', "don't", 'believe']): sc.append((W1('l12', wd), 'cellos_pizz', ['E2', 'G2', 'F2'][i], .3, .3, -.2))
# l13 the question: a long crescendo on the low E and the high cluster, cut dead at the end into frame 0's hit
l13 = L['l13']; fin = endt - .02
sc += [(l13, 'contrabass', 'E1', fin - l13, .4, 0), (l13, 'cellos', 'E2', fin - l13, .25, -.2), (l13 + .3, 'violins_trem', 'E6', fin - l13 - .3, .07, .3), (W1('l13', 'cut'), 'violins_trem', 'F6', fin - W1('l13', 'cut'), .08, -.3)] + COLD(l13, fin - l13, 1.0)
SOFT = ('harp', 'glockenspiel', 'violins_pizz', 'cellos_pizz', 'trombone_stac', 'cellos_spic', 'contrabass_pizz', 'hand_chimes')
sc = [(t, i, p, d, v * (.55 if i in SOFT and inword(t, .03) else 1), pn) for t, i, p, d, v, pn in sc]
score = S.render(sc, DUR + 1, master=False)
score = S.room(score, .7, .3)
# the end swells (a long crescendo) and stops dead into the loop
n0, n1 = seg(l13), seg(fin); score[n0:n1] *= np.linspace(.6, 1.25, n1 - n0)[:, None]
add2(mus, score[:N], 0)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'score.wav'), score[:int(DUR * SR)], SR)

# ---------- effects and beds ----------
NIGHT = {0, 1, 2, 7, 13, 14, 19, 21}; DAY = {3, 4, 5, 6, 8, 9, 10, 11, 12, 15, 20}; ROOM = {16, 17, 18}
for s in SH:
    d = s['t1'] - s['t0'] + .7; t0 = s['t0'] - .3; k = s['i']
    if k in ROOM: add(bed, fade(roomtone(d, .25), .2, .3), t0, 1)
    elif k in NIGHT: add2(bed, fade(st(storm(d, .45 if k in (0, 21) else .35)), .25, .3), t0)
    else: add2(bed, fade(st(breeze(d, .14)), .3, .3), t0)
for e in allt('cut'): add(buf, lp(whoosh(.3, .14), 2500), e['t'] - .2, .35 if inword(e['t'] - .05, 0) else .7, .1)
for e in allt('whoosh') + allt('slap'): add(buf, paper(.35), e['t'], 1, .1)
for e in allt('tear'): add(buf, tear(.4), e['t'], 1, .1)
st_ = at('stamp'); add(buf, fit(thump(1.0, 70), .4) * .7 + fit(clack(.8, .6), .4) * .3, st_, 1)
# the hook: the knife saws down the canvas from frame 0 to "inside"; in the breath after it the canvas is ripped wide
ins = E1('l1', 'inside'); add(buf, saw(ins, 5.2, .55), 0.0, 1, -.1); add(buf, rip(.8), ins + .03, 1, -.1)
# they burst out: steps crunching off in the snow, then the soft thud of socks
b0 = S_(1)['t0']; add(buf, steps(S_(2)['t1'] - b0, 5.5, .45, .3), b0 + .1, 1, .15); add(buf, steps(S_(2)['t1'] - S_(2)['t0'], 6, .5, .9), S_(2)['t0'], 1, -.1)
# the trek: skis; Yudin's turn: a pole planted
add(buf, skis(S_(5)['t1'] - S_(4)['t0'], .6), S_(4)['t0'], 1, -.1)
# the searchers: steps; the prints: the camera's slow glide over them (wind only)
add(buf, steps(1.5, 2.5, .3), S_(8)['t0'] + .2, 1, .2)
# the pine and the fire: the fire under the storm
add(buf, crackle(S_(13)['t1'] - S_(13)['t0'] + .2, .5), S_(13)['t0'], 1, 0)
# three climbing back: slow, labouring steps in the snow
add(buf, steps(S_(14)['t1'] - S_(14)['t0'], 1.6, .35, .6), S_(14)['t0'], 1, .1)
# the ravine in May: water under the snow, a probe pushed in
add(bed, water(S_(15)['t1'] - S_(15)['t0'] + .3, .5), S_(15)['t0'], 1, .3)
# the Geiger counter: a slow tick that races after "radiation"
g0 = S_(17)['t0']; add(buf, geiger(ra - g0 + .1, 2, 5, .35), g0, 1, .2); add(buf, geiger(S_(17)['t1'] - ra + .2, 6, 40, .4), ra + .1, 1, .2)
# the avalanche: the slab breaks before the word and roars on under it
add(buf, slab(S_(19)['t1'] - (av - .9) + .3, .8), av - .9, 1, -.15)
# the question: the storm climbs, and on "cut" the knife begins again
add(buf, saw(fin - W1('l13', 'cut'), 4.0, .4), W1('l13', 'cut'), 1, -.1)
DIPS = (('l8', 'to', 2, .55),)
# ---------- narration: warm and close; beds and music ducked under it ----------
fx = buf.copy(); buf[:] = 0
import mixdsp as M
vo = np.zeros(N)
for e in allt('voice'):
    x, sr = sf.read(os.path.join(HERE, 'voice', e['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR)
    y = M.voice_chain(x, SR, -16.0)
    # a small, close room: a few early reflections (7-31 ms), dark and low, so the voice sits in a space instead of in a vacuum
    ir = np.zeros(seg(.035)); ir[0] = 1
    for dt, g in ((.007, .16), (.013, .11), (.019, .09), (.031, .06)): ir[seg(dt)] += g
    y = fftconvolve(y, ir)[:len(y)]; y = y * .85 + M.lpz(y, 6000, SR) * .15
    add2(vo, y, e['t'])   # every line at the same speech level, no pumping
# a breath before each line that follows a real pause, as a narrator would take one: quiet, dark, ending well before the first word
ends = {e['id']: e['t'] + W[e['id']]['words'][-1]['t1'] for e in allt('voice')}
for e in allt('voice'):
    st0 = e['t'] + W[e['id']]['words'][0]['t0']; prev = max([v for k, v in ends.items() if v < st0] or [-9])
    if st0 - prev > .55:
        d = .32; tt = t_(d); br = bp(noise(d), 400, 2600) * np.sin(np.pi * tt / d) ** 2 * .006
        add2(vo, br, st0 - .42)
# while the voice speaks, the effects lose their top end (above ~3 kHz), so no tick or transient sits on a consonant
va = ((1 - M.duck_gain(vo, SR, .01)) / .99)[:, None]
fx = fx * (1 - va) + M.lpz(fx, 3000, SR) * va
# and under the words the speech band of the effects (above ~280 Hz) drops 10 dB more: the rumble keeps its weight, not its hiss
fxl = M.lpz(fx, 220, SR, 4); fx = fxl + (fx - fxl) * (1 - va * .84)
# the background ducks under the voice and holds through short pauses; the gain glides in dB
dk = lambda lo: M.duck_gain(vo, SR, lo)[:, None]
dfx, dbed = dk(.33), dk(.2)
dmus = M.duck_gain(vo, SR, .24)[:, None]
back = fx * dfx + bed * dbed + mus * dmus * .9
# a few very soft little words ("The", "and", "a") get a short, smooth extra dip of the background under them
dip = np.ones(N)
for lid, wd, n, *dd in DIPS:
    a0, b0 = seg(wst(lid, wd, n) - .08), seg(wend(lid, wd, n) + .05); dip[a0:b0] = np.minimum(dip[a0:b0], dd[0] if dd else .5)
dip = np.convolve(dip, np.hanning(seg(.12)) / np.hanning(seg(.12)).sum(), 'same')
back = back * dip[:, None]
buf = back + vo[:, None]
cut = int((DUR - .02) * SR); buf[cut:cut + 240] *= np.linspace(1, 0, 240)[:, None]; buf[cut + 240:] = 0
if os.environ.get('DUMP'): np.save(os.path.join(HERE, 'out', 'prebus.npy'), buf); np.save(os.path.join(HERE, 'out', 'vo.npy'), vo); np.savez(os.path.join(HERE, 'out', 'stems.npz'), fx=fx * dfx * dip[:, None], bed=bed * dbed * dip[:, None], mus=mus * dmus * .9 * dip[:, None])
buf, bgr = M.bus_comp(buf, SR)
buf, lg, mgain = M.master(buf, SR, -14.0, -2.0)
print('bus comp max %.1f dB, limiter max %.1f dB, master gain %+.1f dB, LUFS %.2f, TP %.2f dBTP' % (bgr.min(), M.db(lg.min()), mgain, M.lufs(buf, SR), M.true_peak(buf, SR)))
vo = vo * M.undb(mgain); back = back * M.undb(mgain)
buf = buf[:int(DUR * SR)]
sf.write(os.path.join(HERE, 'out', 'mix.wav'), buf, SR, subtype='PCM_24')
# intelligibility: every spoken word should sit at least 8 dB over everything under it
bm = bp(back.mean(1), 300, 4000); vo = bp(vo, 300, 4000); worst = []   # in the speech band, where masking happens
for lid, l in W.items():
    for w in l['words']:
        a, b2 = seg(V[lid] + w['t0']), seg(V[lid] + w['t1'])
        if b2 - a < 200: continue
        r = 20 * np.log10((np.sqrt(np.mean(vo[a:b2] ** 2)) + 1e-9) / (np.sqrt(np.mean(bm[a:b2] ** 2)) + 1e-9)); worst.append((r, lid, w['w'] + '@' + str(round(V[lid] + w['t0'], 2))))
worst.sort(); print('voice/background dB, lowest:', [(round(r, 1), l, w) for r, l, w in worst[:12]])
print('mix', round(len(buf) / SR, 2), 's')
if os.environ.get('DIAG'):
    r = lambda x: round(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9), 1)
    print('rms dB  vo', r(vo), 'fx', r(fx), 'bed', r(bed), 'mus', r(mus))
    for k in range(0, int(DUR), 3):
        a, b2 = seg(k), seg(k + 3); print(k, 'vo', r(vo[a:b2]), 'fx', r((fx * dk(.36))[a:b2]), 'bed', r((bed * dk(.24))[a:b2]), 'mus', r((mus * dk(.32))[a:b2] * .9))
