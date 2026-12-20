# Sound for The Beast of Gévaudan (1764-1767). Cue list from events.json plus the narration.
# Score on sampled instruments in D minor. Two motifs: the beast (a low half-step growl, D-Eb, in contrabass and bassoon)
# and the king's hunt (a horn call, D-A-D-F). A harpsichord for Versailles; D major morning when the killing stops.
# Growls, musket shots and their echoes, paws, wind, birds, the march, paper and the stamp are synthesized.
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
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); mus = np.zeros((N, 2)); rng = np.random.default_rng(1764)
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
def gap(t, need=.25):   # the nearest moment from t on with no word for `need` seconds
    g = t
    while any(inword(g + k * .05, .04) for k in range(int(need / .05) + 1)): g += .05
    return g
def wind(d, v=1.0, howl=0.0):
    g = slow(d, .5, .7); x = bp(noise(d), 150, 900) * g + bp(noise(d), 700, 2600) * g ** 2 * .22
    if howl: f = 520 + 240 * slow(d, .4, 1.0); ph = np.cumsum(f) / SR; x += np.sin(2 * np.pi * ph) * slow(d, .7, .9) ** 3 * .04 * howl
    return x * v
def night(d, v=1.0):   # a field at night: crickets far off, a breath of wind
    tt = t_(d); c = np.sin(2 * np.pi * 4300 * tt) * (np.sin(2 * np.pi * 28 * tt) > .2) * (np.sin(2 * np.pi * .9 * tt + rng.random() * 6) > -.1)
    return (bp(c, 3000, 6000) * .015 + bp(noise(d), 200, 900) * slow(d, .5, .6) * .25) * v
def roomtone(d, v=1.0): return (lp(brown(d), 200) * .5 + lp(bp(noise(d), 200, 1200), 1200) * slow(d, 1.5, .6) * .2) * v
def growl(d=1.2, v=1.0, f0=55):   # the beast: a low rasping growl, pitched, rough, swelling
    tt = t_(d); f = f0 * (1 + .12 * np.sin(2 * np.pi * 3.1 * tt) + .05 * rng.standard_normal(len(tt)).cumsum() / SR * 8); ph = np.cumsum(f) / SR
    tone = sum(np.sign(np.sin(2 * np.pi * ph * h)) / h ** 1.2 for h in (1, 2, 3, 4, 6))
    am = (1 + .8 * np.sin(2 * np.pi * 23 * tt + 2 * np.sin(2 * np.pi * 7 * tt))) * np.sin(np.pi * np.clip(tt / d, 0, 1)) ** .7
    x = bp(tone * am, 60, 1400) * .4 + bp(noise(d) * am, 200, 2200) * .25
    return lp(x, 2400) * v
def snarl(v=1.0): return growl(.55, v, 90) + bp(noise(.55), 1500, 5000) * env_exp(.55, .12) * .15 * v
def musket(v=1.0, far=0.0):   # a flintlock: the flint's click, the pan's hiss, the crack, a low boom and its echo off the hills
    d = 2.2; x = np.zeros(seg(d))
    c = fit(click(1.4, .5), .03); x[:len(c)] += c * .3
    s0 = seg(.035); h = bp(noise(.05), 2000, 8000) * env_exp(.05, .015) * .4; x[s0:s0 + len(h)] += h
    s1 = seg(.075); cr = fade(hp(noise(.12), 900) * env_exp(.12, .02), .0015, 0) * 1.2 + fit(thump(1.0, 55), .12) * 1.0; x[s1:s1 + len(cr)] += cr
    b = lp(brown(1.4), 180) * env_exp(1.4, .35) * .9; x[s1:s1 + len(b)] += b[:len(x) - s1]
    for k, (dt, g) in enumerate(((.38, .25), (.71, .14), (1.1, .07))): a = s1 + seg(dt); e = lp(cr, 1800 - k * 400) * g; x[a:a + len(e)] += e[:len(x) - a]
    if far: x = lp(x, 2500 - far * 1500) * (1 - far * .5)
    return x * v
def paws(d, rate=6.0, v=1.0):   # big paws on earth: soft heavy thuds and a scuff
    x = np.zeros(seg(d)); k = 0
    while k / rate < d - .1:
        a = seg(k / rate + rng.random() * .02); p = fit(thump(.7 + .3 * rng.random(), 85), .12) * .7 + bp(noise(.12), 300, 1800) * env_exp(.12, .03) * .25; x[a:a + len(p)] += p[:len(x) - a]; k += 1
    return x * v
def stepc(v=1.0): return (fit(thump(.6, 110), .14) * .6 + bp(noise(.14), 500, 2500) * env_exp(.14, .025) * .3) * v
def fall(v=1.0): return (fit(thump(1.0, 60), .5) * .9 + lp(noise(.5), 900) * env_exp(.5, .1) * .4 + fit(bp(noise(.4), 1000, 4000) * env_exp(.4, .06), .5) * .15) * v
def yelp(v=1.0):   # a short animal cry, falling
    d = .35; tt = t_(d); f = 900 * (1 - .5 * tt / d); ph = np.cumsum(f) / SR; x = (np.sin(2 * np.pi * ph) + .5 * np.sin(4 * np.pi * ph) + .3 * np.sign(np.sin(6 * np.pi * ph))) * np.sin(np.pi * tt / d) ** .5
    return bp(x, 500, 4000) * .25 * v
def stab(v=1.0): return (fit(thump(.9, 90), .25) * .7 + bp(noise(.25), 600, 3000) * env_exp(.25, .03) * .4) * v
def swish(v=1.0): return lp(whoosh(.35, .2), 3500) * v
def bird(v=1.0):   # one small bird: three bright chirps
    out = []
    for k in range(3):
        d = .07 + rng.random() * .04; tt = t_(d); f = 3200 + 1500 * np.sin(np.pi * tt / d) + rng.random() * 400; ph = np.cumsum(f) / SR
        out += [np.sin(2 * np.pi * ph) * np.sin(np.pi * tt / d) ** 2, np.zeros(seg(.05 + rng.random() * .05))]
    return verb(np.concatenate(out) * .2 * v, .6, .3)
def paper(v=1.0):
    d = .45; tt = t_(d); return (bp(noise(d), 1500, 7000) * np.sin(np.pi * tt / d) ** 2 * slow(d, 20, .8) * .4 + fit(thump(.3, 120), d) * .2) * v
def tear(v=1.0): d = .3; return bp(noise(d), 1200, 6000) * (np.abs(np.sin(2 * np.pi * 40 * t_(d))) ** 3) * env_exp(d, .12) * .5 * v

W1 = lambda l, w, n=0: wst(l, w, n); E1 = lambda l, w, n=0: wend(l, w, n); L = V
endt = at('end')
shot_t = {s['hand'] if 'hand' in s else '': s for s in SH}
HT = {}
for s in SH: HT.setdefault(s.get('view'), []).append(s)
def S_(i): return SHK[i]
# ---------- the score (D minor) ----------
sc = []
HIT = lambda t0, v=1.0: [(t0, 'timpani', 'D2', 1.6, .8 * v, 0), (t0, 'piano', 'D1', 2.2, .7 * v, -.15), (t0, 'piano', 'Eb2', 2.2, .55 * v, .1), (t0, 'contrabass', 'D1', 2.0, .6 * v, 0),
                          (t0, 'gran_cassa', None, 1.5, .6 * v, 0), (t0 + .02, 'violins_trem', 'Eb6', 1.6, .2 * v, .3), (t0 + .02, 'violins_trem', 'D6', 1.6, .2 * v, -.3)]
BEAST = lambda t0, d, v=1.0: [(t0, 'contrabass', 'D1', d, .45 * v, 0), (t0 + d * .5, 'contrabass', 'Eb1', d * .5, .4 * v, 0), (t0, 'bassoon', 'D2', d * .5, .25 * v, -.2), (t0 + d * .5, 'bassoon', 'Eb2', d * .5, .25 * v, -.2)]
HORN = lambda t0, v=1.0: [(t0 + i * .2, 'horn', p, .35 if i < 3 else .9, .3 * v, -.15) for i, p in enumerate(['D3', 'A3', 'D4', 'F4'])]
# l1 the hook: the hit on frame 0; the beast motif under the run; the low strings; "king's best hunters": the horn call answers
sc += HIT(0.0, 1.0); sc += BEAST(.05, 2.7, 1.0)
sc += [(.1, 'cellos', 'D2', 2.6, .3, -.2), (.6, 'violins_trem', 'A5', 2.1, .1, .3)]
s1 = S_(1)['t0']; sc += HORN(s1 + .02, .9) + [(s1, 'snare', None, .3, .25, 0), (s1, 'cellos_spic', 'D2', .2, .4, -.2)]
s2 = S_(2)['t0']; sc += [(s2, 'contrabass', 'D1', 1.0, .4, 0), (s2, 'violins_trem', 'Eb6', 1.0, .12, .3), (s2, 'violins_trem', 'D6', 1.0, .1, -.3)]
# l2 the map: a harp unfolds, a held D
l2 = L['l2']; sc += [(l2, 'harp', 'D2', 1.5, .35, 0), (l2, 'cellos', 'D2', L['l3'] - l2, .22, -.2), (l2 + .05, 'violas', 'A2', L['l3'] - l2, .14, 0)]
for i, p in enumerate(['D3', 'F3', 'A3', 'D4', 'F4']): sc.append((E1('l2', '1764') + .02 + i * .08, 'harp', p, 1, .2, .15))
# l3 the pastures: a lonely oboe over a drone; "alone": the beast motif creeps in under it
l3 = L['l3']; sc += [(l3, 'contrabass', 'D1', L['l4'] - l3, .25, 0), (l3 + .1, 'oboe', 'A4', .9, .14, .2), (l3 + 1.0, 'oboe', 'F4', .6, .12, .2), (l3 + 1.6, 'oboe', 'E4', 1.1, .12, .2)]
sc += BEAST(W1('l3', 'alone'), L['l4'] - W1('l3', 'alone'), .8)
# l4 what survivors saw: a pulse of low spiccato strings like a heartbeat, the motif growing; "stripe": tremolo cluster
l4 = L['l4']; t = l4; k = 0
while t < L['l5'] - .2:
    sc.append((t, 'cellos_spic', 'D2' if k % 2 == 0 else 'Eb2', .2, .32, -.2)); sc.append((t, 'contrabass_pizz', 'D1', .3, .3, 0)); t += .5; k += 1
sc += [(W1('l4', 'reddish'), 'violins_trem', 'D5', 1.2, .08, .3), (W1('l4', 'dark'), 'violins_trem', 'Eb5', 1.4, .1, -.3), (W1('l4', 'dark'), 'bassoon', 'D2', 1.2, .25, 0)]
# l5 Marie-Jeanne: a bold rising figure; "chest": the hit (smaller); "ran": strings scatter downward
l5 = L['l5']; sc += [(l5, 'cellos', 'D2', L['l6'] - l5, .2, -.2)]
for i, p in enumerate(['D4', 'E4', 'F4', 'G4', 'A4']): sc.append((W1('l5', 'marie-jeanne') + i * .14, 'violins', p, .3 if i < 4 else 1.0, .08, .3))
che = E1('l5', 'chest') + .01; sc += [(che, 'timpani', 'D2', 1.0, .55, 0), (che, 'trombone_stac', 'D2', .4, .3, -.1), (che, 'trombone_stac', 'A2', .4, .25, .1)]
for i, p in enumerate(['A5', 'F5', 'D5', 'A4', 'F4', 'D4']): sc.append((E1('l5', 'ran') + .03 + i * .06, 'violins_pizz', p, .25, .15, .25))
# l6 the king: a royal fanfare (trumpets on D), a march for the soldiers, the horn call for the hunters
l6 = L['l6']; sc += [(l6 + .02, 'trumpet_stac', 'D4', .2, .2, -.1), (l6 + .22, 'trumpet_stac', 'D4', .2, .2, -.1), (l6 + .42, 'trumpet', 'A4', .7, .18, .1), (l6, 'timpani', 'D2', .8, .35, 0), (l6, 'cellos', 'D2', L['l7'] - l6, .2, -.2)]
t = W1('l6', 'soldiers'); end6 = W1('l6', 'then')
while t < end6 - .05:
    sc.append((t, 'snare', None, .2, .14, 0)); t += .25
sc += HORN(W1('l6', 'then') + .05, 1.0)
# l7 the gun-bearer: suspense; "shot": a dead stop; "wolf": a heavy chord as it falls
l7 = L['l7']; sc += [(l7, 'contrabass', 'D1', W1('l7', 'shot') - l7, .3, 0), (l7 + .2, 'violins_trem', 'A5', W1('l7', 'shot') - l7 - .2, .07, .3), (W1('l7', 'gun-bearer'), 'violins_trem', 'Bb5', W1('l7', 'shot') - W1('l7', 'gun-bearer'), .07, -.3)]
wo = E1('l7', 'wolf') + .02; sc += [(wo, 'timpani', 'D2', 1.0, .45, 0), (wo, 'horn', 'D3', 1.0, .25, -.2), (wo, 'horn', 'A3', 1.0, .22, .2)]
# l8 Versailles: a bright harpsichord minuet in D major; "hero": a fanfare on the stamp
l8 = L['l8']; mel = ['D5', 'F#5', 'A5', 'F#5', 'E5', 'D5', 'C#5', 'E5', 'A4', 'D5', 'F#5', 'E5', 'D5', 'C#5', 'D5', None]; bass = ['D3', 'A2', 'D3', 'A2', 'G2', 'A2', 'D3', 'A2']
t = l8; k = 0
while t < L['l9'] - .1:
    if mel[k % len(mel)]: sc.append((t, 'harpsichord', mel[k % len(mel)], .25, .16, .2))
    if k % 2 == 0: sc.append((t, 'harpsichord', bass[(k // 2) % len(bass)], .4, .14, -.2))
    t += .19; k += 1
he = E1('l8', 'hero') + .02; sc += [(he, 'trumpet', 'D5', .8, .2, .1), (he, 'trumpet', 'A4', .8, .18, -.1), (he, 'timpani', 'D2', .6, .35, 0)]
# l9 ten weeks later: nothing but wind; "the killing": the hit, the motif back
l9 = L['l9']; ag = W1('l9', 'killing') - .1
sc += [(l9 + .2, 'violins_trem', 'D6', ag - l9 - .2, .04, .3)]
sc += HIT(ag, .85); sc += BEAST(ag, L['l10'] - ag, 1.0)
# l10 Chastel: a single drum like a heartbeat as he walks; "shot": silence, then the shot; "another beast": the chord
l10 = L['l10']; t = l10 + .1; sh10 = W1('l10', 'shot')
while t < sh10 - .3:
    sc.append((t, 'timpani', 'D2', .4, .2, 0)); t += .6
sc += [(l10, 'cellos', 'D2', sh10 - l10, .2, -.2), (W1('l10', 'named'), 'violins_trem', 'A5', sh10 - W1('l10', 'named'), .08, .3)]
be = E1('l10', 'beast') + .02; sc += [(be, 'timpani', 'D2', 1.2, .5, 0), (be, 'contrabass', 'D1', 1.0, .4, 0), (be, 'horn', 'D3', 1.2, .3, -.2), (be, 'horn', 'A3', 1.2, .28, .2), (be, 'horn', 'F3', 1.2, .24, 0)]
# l11 the killing stopped for good: D major, warm and open
l11 = L['l11']; sc += [(l11, 'cellos', 'D2', L['l12'] - l11, .22, -.2), (l11, 'violas', 'A2', L['l12'] - l11, .15, 0), (l11 + .1, 'violins', 'F#4', L['l12'] - l11, .07, .3), (l11, 'harp', 'D2', 1.5, .3, 0)]
for i, p in enumerate(['D4', 'F#4', 'A4', 'D5']): sc.append((E1('l11', 'good') + .02 + i * .1, 'glockenspiel', p, .9, .08, .25))
# l12 but its remains: back to minor, thin; the cards: three pizzicato plucks
l12 = L['l12']; sc += [(l12, 'contrabass', 'D1', L['l13'] - l12, .25, 0), (l12 + .1, 'violins_trem', 'D6', L['l13'] - l12, .05, .3)]
for wd in ('prove', 'what', 'was'): sc.append((W1('l12', wd), 'cellos_pizz', 'D2', .3, .3, -.2))
# l13 the question: a creeping swell on the motif; at the very end the hit again, straight into frame 0
l13 = L['l13']; fin = endt - .02
sc += BEAST(l13, fin - l13, 1.0) + [(l13 + .3, 'violins_trem', 'A5', fin - l13 - .3, .08, .3), (W1('l13', 'or'), 'violins_trem', 'Bb5', fin - W1('l13', 'or'), .09, -.3), (l13, 'cellos', 'D2', fin - l13, .25, -.2)]
SOFT = ('harp', 'glockenspiel', 'violins_pizz', 'cellos_pizz', 'trumpet_stac', 'harpsichord', 'snare', 'cellos_spic', 'contrabass_pizz')
sc = [(t, i, p, d, v * (.55 if i in SOFT and inword(t, .03) else 1), pn) for t, i, p, d, v, pn in sc]
score = S.render(sc, DUR + 1, master=False)
score = S.room(score, .7, .28)
def gate(x, a, b, fa=.12, fb=.25, floor=0.0):
    i, j = seg(a), seg(b); x[i:i + seg(fa)] *= np.linspace(1, floor, seg(fa))[:, None]; x[i + seg(fa):j] *= floor
    x[j:j + seg(fb)] *= np.linspace(floor, 1, seg(fb))[:, None]
gate(score, l9 - .2, ag - .02, .2, .02, .1)              # "ten weeks later": the music drains to almost nothing before the hit
gate(score, sh10 - .35, sh10 + .05, .1, .05, 0.0)         # "shot": a dead stop under the gun
gate(score, W1('l7', 'shot') - .3, W1('l7', 'shot') + .05, .1, .05, 0.0)
add2(mus, score[:N], 0)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'score.wav'), score[:int(DUR * SR)], SR)

# ---------- effects and beds ----------
for s in SH:   # beds by place: dusk fields with wind, night wood with crickets, winter wind, the court's room tone
    d = s['t1'] - s['t0'] + .7; t0 = s['t0'] - .3; vw = s['view']; k = s['i']
    if s['set'] == 'manor': add(bed, fade(roomtone(d, .2), .2, .3), t0, 1)
    elif k in (19, 20): add2(bed, fade(st(wind(d, .2, 1.0)), .3, .3), t0)
    elif vw in ('forest_edge', 'forest_path'): add2(bed, fade(st(night(d, .5) + wind(d, .05)), .3, .3), t0)
    elif vw == 'rooftops': add2(bed, fade(st(wind(d, .06)), .3, .3), t0)
    else: add2(bed, fade(st(wind(d, .1, .3)), .3, .3), t0)
for e in allt('cut'): add(buf, lp(whoosh(.3, .14), 2500), e['t'] - .2, .4 if inword(e['t'] - .05, 0) else .8, .1)
for e in allt('whoosh') + allt('slap'): add(buf, paper(.35), e['t'], 1, .1)
for e in allt('tear'): add(buf, tear(.4), e['t'], 1, .1)
for e in allt('step'): add(buf, stepc(.18), e['t'], .55 if inword(e['t'], .02) else 1, rng.random() * .4 - .2)
for e in allt('stamp'): add(buf, fit(thump(1.0, 70), .4) * .7 + fit(clack(.8, .6), .4) * .3, he, 1)
# the hook: the growl from frame 0, the paws as it lands, a snarl at the end of the shot
add(buf, growl(2.4, .38, 50), 0.0, 1, -.2); add(buf, snarl(.4), 0.0, 1, -.25)
for tl, pv in ((.6, .5), (1.9, .2)): add(buf, paws(.3, 8, pv), tl, 1, -.2)
# the dragoons fire (on "hunters": the beat itself, held under the word), the echo rolls on
hn = W1('l1', 'hunters'); add(buf, musket(.55), hn - .075, 1, -.2); add(buf, musket(.45, .3), hn + .25 - .075, 1, .2)
add(buf, growl(1.0, .3, 60), gap(S_(2)['t0'] + .1, .2), 1, -.3)
# the pastures: birds at dusk, then the low growl from the field
for g in (S_(4)['t0'] + .1,): add(bed, bird(.25), gap(g, .4), 1, .4)
add(buf, growl(1.2, .25, 48), S_(5)['t0'] + .2, 1, -.4)
# the reveal: heavy paws, a growl; fur and stripe: breath
add(buf, paws(S_(6)['t1'] - S_(6)['t0'], 2.6, .4), S_(6)['t0'], 1, -.1); add(buf, growl(1.4, .4, 52), S_(6)['t0'] + .3, 1, -.1)
add(buf, growl(1.0, .3, 58), S_(8)['t0'], 1, .1)
# Marie-Jeanne: the leap's swish, the spear on "chest" (after the word), a yelp; the beast runs
dr = W1('l5', 'drove'); add(buf, swish(.5), dr - .1, 1, -.2); add(buf, stab(.7), che, 1, -.1); add(buf, yelp(.5), che + .12, 1, -.2)
add(buf, paws(S_(11)['t1'] - S_(11)['t0'], 7, .35), S_(11)['t0'], 1, .2)
# the gun-bearer's shot on "shot", the wolf falls on "wolf"
sh7 = W1('l7', 'shot'); add(buf, musket(.75), sh7 - .075, 1, .2); add(buf, fall(.6), wo, 1, -.1)
# ten weeks later: the snow wind; the beast is back: growl and snarl on the hit
ga = E1('l9', 'again') + .02; add(buf, snarl(.55), ga, 1, -.15); add(buf, growl(1.2, .45, 50), ga + .05, 1, -.1)   # in the breath after "again": the beast answers
# Chastel's shot, the beast falls on "beast"
add(buf, musket(.85), sh10 - .075, 1, .2); add(buf, fall(.7), be, 1, -.1)
# morning: birds
for g in (S_(24)['t0'] + .05, S_(24)['t0'] + .8): add(bed, bird(.35), gap(g, .4), 1, rng.random() * .8 - .4)
# the question: the growl swells under the last line into the loop's hit
add(buf, growl(fin - l13, .33, 46), l13, 1, -.1)
for t0 in (W1('l9', 'killing'), W1('l5', 'chest'), W1('l10', 'shot')): add(buf, lp(whoosh(.25, .12), 3000) * .4, t0 - .2, 1, 0)
DIPS = (('l9', 'again', 0, .45), ('l1', 'the', 0, .6), ('l1', 'of', 0, .6))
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
# and under the words the speech band of the effects (above ~280 Hz) drops 10 dB more: the growl keeps its weight, not its rasp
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
