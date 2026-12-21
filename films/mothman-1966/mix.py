# Sound for the Mothman (Point Pleasant, 1966-67) and the Silver Bridge. Cue list from events.json plus the narration.
# Score on sampled instruments in D minor: a chase pulse of spiccato cellos and timpani, a half-step eerie pair (D-D#) in
# bowed vibraphone and glass, a tolling bell for the bridge. The V8 engine, tyres, wing beats, the creature's shriek, the skid,
# doors, feet, the wires' hum, traffic, steel groaning, the eyebar's bang, the collapse, the river, a siren, a typewriter,
# the crane's call and the owl are synthesized.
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
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); mus = np.zeros((N, 2)); rng = np.random.default_rng(1966)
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
def S_(i): return SHK[i]
def breeze(d, v=1.0): g = slow(d, .5, .6); return (bp(noise(d), 150, 900) * g * .5 + lp(brown(d), 200) * .4) * v
def trees(d, v=1.0):   # night wind through bare branches: a dry, airy hiss that swells and falls, a low body under it
    g = slow(d, .4, .8); return (bp(noise(d), 1500, 6000) * g ** 2 * .12 + bp(noise(d), 200, 900) * g * .35 + lp(brown(d), 150) * .35) * v
def roomtone(d, v=1.0): return (lp(brown(d), 200) * .5 + bp(noise(d), 100, 130) * .15 + lp(bp(noise(d), 200, 1200), 1200) * slow(d, 1.5, .6) * .15) * v
def hum(d, f=60, v=1.0):   # electric hum: the wires, the mercury lamp
    tt = t_(d); return (np.sin(2 * np.pi * f * tt) * .5 + np.sin(2 * np.pi * 2 * f * tt) * .3 + np.sign(np.sin(2 * np.pi * f * tt)) * .05) * .06 * v * (1 + .1 * np.sin(2 * np.pi * .3 * tt))
def engine(d, f0, f1, v=1.0, load=1.0):   # a V8 at speed: the firing pulse rising from f0 to f1 Hz, rough exhaust, the tyres' roar
    tt = t_(d); f = f0 + (f1 - f0) * np.clip(tt / max(d, .01), 0, 1) ** .7; ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(ph * k + k * .7) / k ** 1.1 for k in range(1, 9)) * .3 * (1 + .3 * np.sin(ph * .5))
    x = lp(x * (1 + .4 * lp(noise(d), 60)), 900) * load + lp(brown(d), 300) * .5 + bp(noise(d), 300, 2500) * .25
    return x * v
def tyres(d, v=1.0): return (bp(noise(d), 200, 1800) * .4 + lp(brown(d), 120) * .4) * v
def passby(d, tc, v=1.0, f=80):   # a car going by: the engine and tyres swelling to the closest point, a small pitch drop
    tt = t_(d); g = 1 / (1 + ((tt - tc) / .45) ** 2); x = engine(d, f * 1.06, f * .94, 1) * g + bp(noise(d), 500, 5000) * g ** 1.5 * .3
    return st(x * v, .3)
def flap(v=1.0, d=.32):   # a wing beat: a big soft whump of air, a leathery flutter on its edge
    tt = t_(d); x = lp(noise(d), 260) * np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 2 * 1.3 + bp(noise(d), 600, 2400) * (np.abs(np.sin(2 * np.pi * 34 * tt)) ** 4) * np.exp(-tt / .1) * .25
    return x * v
def wings(d, rate, v=1.0, at0=None):   # at0: where it sits in the film, so a beat never lands on a word's start
    x = np.zeros(seg(d)); t = rng.random() * .1
    while t < d - .2:
        b = flap((.8 + .3 * rng.random()) * (.45 if at0 is not None and inword(at0 + t + .05, .05) else 1)); a = seg(t); x[a:a + len(b)] += b[:len(x) - a]; t += 1 / rate
    return x * v
def shriek(v=1.0, d=.9):   # the creature's cry: a high squeal, part bird, part rusty hinge, falling away
    tt = t_(d); f = 2600 + 900 * np.sin(np.pi * tt / d) - 1200 * tt; ph = 2 * np.pi * np.cumsum(f + 120 * np.sin(2 * np.pi * 31 * tt)) / SR
    x = (np.sin(ph) + .4 * np.sin(2 * ph + .3) + .2 * np.sin(3.01 * ph)) * np.clip(tt / .03, 0, 1) * np.exp(-tt / .35) * .25 + bp(noise(d), 2000, 6000) * np.exp(-tt / .2) * .08
    return x * v
def skid(d, v=1.0):   # tyres locking on asphalt: a squeal with a scraping body
    tt = t_(d); f = 1150 - 200 * tt / d; ph = 2 * np.pi * np.cumsum(f + 60 * np.sin(2 * np.pi * 17 * tt)) / SR
    return (np.sin(ph) * .2 + bp(noise(d), 800, 4000) * .3) * np.clip(tt / .04, 0, 1) * np.clip((d - tt) / .15, 0, 1) * v
def door(v=1.0): return (fit(thump(1.0, 85), .3) * .8 + fit(clack(.8, .5), .3) * .25) * v
def runsteps(d, rate, v=1.0):   # running on pavement: hard heel strikes, shoe scuffs
    x = np.zeros(seg(d)); k = 0
    while k / rate < d - .1:
        a = seg(k / rate + rng.random() * .02); c = fit(click(.7, .5), .1) * .35 + fit(thump(.4, 140), .1) * .4; x[a:a + len(c)] += c[:len(x) - a]; k += 1
    return x * v
def paper(v=1.0): d = .45; tt = t_(d); return (bp(noise(d), 1500, 7000) * np.sin(np.pi * tt / d) ** 2 * slow(d, 20, .8) * .4 + fit(thump(.3, 120), d) * .2) * v
def tear(v=1.0): d = .3; return bp(noise(d), 1200, 6000) * (np.abs(np.sin(2 * np.pi * 40 * t_(d))) ** 3) * env_exp(d, .12) * .5 * v
def traffic(d, v=1.0):   # rush hour on the bridge deck: idling engines, a horn far off, the steel deck's grating hum
    x = lp(brown(d), 180) * .5 + bp(noise(d), 120, 600) * slow(d, 1, .5) * .3 + hum(d, 47, 2)
    for k in range(2): a = rng.random() * (d - .5); h = fit(np.sin(2 * np.pi * 420 * t_(.35)) * .06 + np.sin(2 * np.pi * 530 * t_(.35)) * .05, .35); i = seg(a); x[i:i + len(h)] += h[:len(x) - i] * np.hanning(len(h))[:len(x) - i]
    return x * v
def groan(d, v=1.0):   # steel under strain: a slow, bending metallic moan, a few ticks of rivets
    tt = t_(d); f = 70 + 25 * np.sin(2 * np.pi * .7 * tt); ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + .5 * np.sin(2.76 * ph) + .3 * np.sin(5.4 * ph)) * .12 * np.clip(tt / (d * .7), 0, 1)
    x = bp(x + bp(noise(d), 300, 1800) * .05, 60, 3000)
    for k in range(5): a = seg(rng.random() * d); c = fit(click(1.5, .7), .02) * .3; x[a:a + len(c)] += c[:len(x) - a]
    return x * v
def bang(v=1.0):   # the eyebar letting go: a sharp report like a gunshot, ringing steel
    d = 1.6; tt = t_(d); x = hp(noise(.05), 800) * env_exp(.05, .008) * 1.0; x = np.pad(x, (0, seg(d) - len(x)))
    x += fit(thump(1.0, 55), d) * .9
    for f, k in ((310, .12), (497, .09), (811, .06), (1234, .04)): x += np.sin(2 * np.pi * f * tt) * np.exp(-tt / .5) * k
    return x * v
def collapse(d, v=1.0):   # the bridge falling: tearing steel, a roar, the deep crash of spans hitting the river, the spray
    tt = t_(d); g = np.clip(tt / .5, 0, 1) * np.clip((d - tt) / .6, 0, 1)
    x = (lp(brown(d), 140) * 1.6 + bp(noise(d), 150, 2000) * .6 * slow(d, 6, .7)) * g + groan(d, 1.2) * .8
    for a in (.55, .85, 1.15, 1.5, 1.8):
        if a < d - .2: c = fit(thump(1.0, 40), .6) * .8 + bp(noise(.6), 300, 5000) * env_exp(.6, .25) * .5; i = seg(a); x[i:i + len(c)] += c[:len(x) - i]
    return x * v
def river(d, v=1.0): return (bp(noise(d), 200, 1500) * slow(d, 2, .7) * .25 + lp(brown(d), 120) * .3) * v
def siren(d, v=1.0):   # a 1960s mechanical siren far away, rising and falling, through the river air
    tt = t_(d); f = 650 + 450 * (.5 - .5 * np.cos(2 * np.pi * tt / 3.2)); ph = 2 * np.pi * np.cumsum(f) / SR
    return lp(np.sin(ph) + .3 * np.sin(2 * ph), 1800) * .07 * v
def typewriter(d, v=1.0):   # keys striking, the bell's ding at the line end
    x = np.zeros(seg(d)); t = 0
    while t < d - .05: c = fit(clack(1.2, .9), .05) * (.5 + .4 * rng.random()); a = seg(t); x[a:a + len(c)] += c[:len(x) - a]; t += .07 + rng.random() * .12
    return x * v
def clank(v=1.0): d = 1.2; tt = t_(d); return (fit(thump(.8, 90), d) * .6 + sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt / .3) * k for f, k in ((420, .1), (690, .07), (1130, .05)))) * v
def cranecall(d=1.0, v=1.0):   # a sandhill crane's rolling, rattling bugle: a trill with a hoarse edge
    tt = t_(d); f = 1050 - 120 * tt; ph = 2 * np.pi * np.cumsum(f) / SR; am = (.5 + .5 * np.sin(2 * np.pi * 24 * tt)) ** 2
    return (np.sin(ph) + .5 * np.sin(2 * ph) + .25 * np.sin(3 * ph)) * am * np.sin(np.pi * np.clip(tt / d, 0, 1)) ** .6 * .12 * v
def hoot(v=1.0):   # a barred owl: two low hoots
    x = np.zeros(seg(1.0))
    for a, f, L in ((0, 380, .28), (.38, 340, .45)): tt = t_(L); h = np.sin(2 * np.pi * f * tt) * np.sin(np.pi * tt / L) ** 1.5 * .15; i = seg(a); x[i:i + len(h)] += h
    return lp(x, 1200) * v

W1 = lambda l, w, n=0: wst(l, w, n); E1 = lambda l, w, n=0: wend(l, w, n); L = V
endt = at('end')
# ---------- the score (D minor): low strings and a pulsing heartbeat for the night chase; a tolling bell for the bridge ----------
sc = []
HIT = lambda t0, v=1.0: [(t0, 'timpani', 'D2', 1.6, .8 * v, 0), (t0, 'piano', 'D1', 2.2, .7 * v, -.15), (t0, 'piano', 'D#2', 2.2, .5 * v, .1), (t0, 'contrabass', 'D1', 2.0, .6 * v, 0),
                          (t0, 'gran_cassa', None, 1.5, .6 * v, 0), (t0 + .02, 'violins_trem', 'D#6', 1.6, .2 * v, .3), (t0 + .02, 'violins_trem', 'D6', 1.6, .2 * v, -.3)]
EERIE = lambda t0, d, v=1.0: [(t0, 'vibraphone_bowed', 'D5', d * .5, .2 * v, .25), (t0 + d * .5, 'vibraphone_bowed', 'D#5', d * .5, .18 * v, .25), (t0, 'glass', 'A5', min(d, 2), .1 * v, -.25)]
def pulse(t0, t1, bpm, v=1.0):   # the chase: spiccato cellos and a low timpani heartbeat driving
    out = []; t = t0; k = 0; step = 60 / bpm / 2
    while t < t1 - .05:
        out.append((t, 'cellos_spic', ['D2', 'D2', 'D#2', 'D2'][k % 4], step * .8, .28 * v, -.2))
        if k % 2 == 0: out.append((t, 'timpani', 'D2', .3, .18 * v, 0))
        t += step; k += 1
    return out
# l1: the hit and the shriek on frame 0, the chase pulse under the whole line, the eerie pair high up
sc += HIT(0.0, 1.0) + [(.05, 'contrabass', 'D1', L['l2'] - .1, .35, 0), (.3, 'violins_trem', 'A5', 5.0, .07, .3)] + EERIE(.3, 5.4, .9) + pulse(.4, L['l2'] - .1, 150, 1)
hd = W1('l1', 'hundred'); sc += [(hd, 'trombone_stac', 'D2', .4, .3, -.1), (hd, 'timpani', 'D2', .8, .4, 0)]
# l2: the map and the date: a held D minor chord, a harp after "1966"
l2 = L['l2']; sc += [(l2, 'cellos', 'D2', L['l3'] - l2, .2, -.2), (l2 + .05, 'violas', 'A2', L['l3'] - l2, .13, 0), (l2, 'harp', 'D2', 1.5, .3, 0), (l2, 'vibraphone_bowed', 'F4', L['l3'] - l2, .11, .2)]
for i, p in enumerate(['D3', 'F3', 'A3', 'D4', 'F4', 'A4']): sc.append((V['l2'] + W['l2']['words'][-1]['t1'] + .02 + i * .08, 'harp', p, 1, .18, .15))
# l3: the plant: low drone, a slow pizzicato walk, uneasy
l3 = L['l3']; sc += [(l3, 'contrabass', 'D1', L['l4'] - l3, .25, 0)]
t = l3; k = 0
while t < L['l4'] - .2: sc.append((t, 'cellos_pizz', ['D2', 'A2', 'D#2', 'A2'][k % 4], .4, .26, -.1)); t += .45; k += 1
# l4: the figure: the music thins to a held high tremolo; "huge wings": a brass swell and a low hit
l4 = L['l4']; hu = W1('l4', 'huge'); sc += [(l4, 'violins_trem', 'D6', hu - l4, .05, .3), (l4 + .2, 'violins_trem', 'D#6', hu - l4 - .2, .045, -.3), (l4, 'contrabass', 'D1', L['l5'] - l4, .25, 0)]
sc += [(hu - .3, 'horn', 'D3', 1.4, .22, -.1), (hu - .3, 'trombone', 'D2', 1.4, .28, .1), (E1('l4', 'wings') + .01, 'timpani', 'D2', 1.0, .5, 0), (E1('l4', 'wings') + .01, 'gran_cassa', None, 1.2, .4, 0)]
# l5: the chase again, faster
l5 = L['l5']; sc += pulse(l5, L['l6'] - .05, 176, 1.1) + [(l5, 'contrabass', 'D1', L['l6'] - l5, .35, 0), (l5, 'violins_trem', 'A5', L['l6'] - l5, .06, .3)]
# l6: the police: a stop; a single low note held
l6 = L['l6']; sc += [(l6, 'cellos', 'D2', L['l7'] - l6, .18, -.2), (l6 + .1, 'trombone_stac', 'D2', .3, .2, 0)]
# l7: the town: glockenspiel and pizzicato, a little lighter; "Mothman": a stab
l7 = L['l7']; mm = W1('l7', 'mothman'); sc += [(l7, 'contrabass', 'D1', L['l8'] - l7, .2, 0)]
for i, p in enumerate(['A4', 'D5', 'F5', 'E5', 'D5', 'A4']): sc.append((l7 + i * .35, 'glockenspiel', p, .4, .06, .25))
sc += [(E1('l7', 'mothman') + .01, 'timpani', 'D2', .8, .4, 0), (E1('l7', 'mothman') + .01, 'piano', 'D1', 1.4, .35, 0), (E1('l7', 'mothman') + .01, 'piano', 'D#2', 1.4, .3, 0)]
# l8: a year: the eerie pair over a low drone
l8 = L['l8']; sc += EERIE(E1('l8', 'and') + .05, L['l9'] - E1('l8', 'and') - .05, 1.0) + [(l8, 'cellos', 'D2', L['l9'] - l8, .2, -.2)]
# l9: December 1967: a tolling bell, the low strings climbing; "collapsed": the big hit
l9 = L['l9']; co = W1('l9', 'collapsed'); sc += [(l9, 'tubular_bells', 'D3', 2.5, .28, 0), (l9 + 1.6, 'tubular_bells', 'D3', 2.5, .22, 0), (l9, 'contrabass', 'D1', co - l9, .3, 0), (l9, 'cellos', 'F2', co - l9, .18, -.2), (l9 + 1.5, 'violas', 'G#2', co - l9 - 1.5, .12, .1)]
sc += HIT(co - .25, .9)
# l10: forty-six people died: silence but a low held D and one soft bell
l10 = L['l10']; sc += [(l10, 'contrabass', 'D1', L['l11'] - l10, .22, 0), (E1('l10', 'died') + .05, 'tubular_bells', 'D3', 3.0, .18, 0), (l10, 'violas', 'F3', L['l11'] - l10, .08, .1)]
# l11: the eyebar: a cold pizzicato; "cracked": a sharp stab; "But a writer": the eerie pair; "warning": a low hit
l11 = L['l11']; sc += [(l11, 'cellos', 'D2', L['l12'] - l11, .16, -.2)]
cr = E1('l11', 'cracked') + .01; sc += [(cr, 'trombone_stac', 'D#2', .3, .25, 0), (cr, 'piano', 'D#1', 1.2, .3, 0)]
bu = W1('l11', 'but'); sc += EERIE(bu, L['l12'] - bu, 1.1) + [(E1('l11', 'warning') + .01, 'timpani', 'D2', 1.0, .45, 0), (E1('l11', 'warning') + .01, 'contrabass', 'D1', 1.5, .35, 0)]
# l12: the scientists: two pizzicato plucks for the two cards
l12 = L['l12']; sc += [(l12, 'contrabass', 'D1', L['l13'] - l12, .2, 0)]
for i, wd in enumerate(['crane', 'owl']): sc.append((W1('l12', wd), 'cellos_pizz', ['D2', 'A2'][i], .4, .3, -.2))
# l13: the question: a long crescendo into frame 0's hit (the loop)
l13 = L['l13']; fin = endt - .02
sc += [(l13, 'contrabass', 'D1', fin - l13, .4, 0), (l13, 'cellos', 'D2', fin - l13, .25, -.2), (l13 + .3, 'violins_trem', 'D6', fin - l13 - .3, .07, .3), (W1('l13', 'dark'), 'violins_trem', 'D#6', fin - W1('l13', 'dark'), .08, -.3)] + EERIE(l13, fin - l13, 1.0) + pulse(W1('l13', 'dark'), fin, 150, .8)
SOFT = ('harp', 'glockenspiel', 'violins_pizz', 'cellos_pizz', 'trombone_stac', 'cellos_spic', 'contrabass_pizz', 'hand_chimes')
sc = [(t, i, p, d, v * (.55 if i in SOFT and inword(t, .03) else 1), pn) for t, i, p, d, v, pn in sc]
score = S.render(sc, DUR + 1, master=False)
score = S.room(score, .7, .3)
n0, n1 = seg(l13), seg(fin); score[n0:n1] *= np.linspace(.6, 1.25, n1 - n0)[:, None]
add2(mus, score[:N], 0)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'score.wav'), score[:int(DUR * SR)], SR)

# ---------- effects and beds ----------
ROAD = {0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 17, 25, 26, 27}; TOWN = {14, 15, 16}; RIVER = {4, 18, 19, 20, 21}; ROOM = {22, 23, 24}
for s in SH:
    d = s['t1'] - s['t0'] + .7; t0 = s['t0'] - .3; k = s['i']
    if k in ROOM: add(bed, fade(roomtone(d, .25), .2, .3), t0, 1)
    elif k in TOWN: add2(bed, fade(st(breeze(d, .12) + lp(brown(d), 120) * .1), .25, .3), t0)
    elif k in RIVER: add2(bed, fade(st(river(d, .3) + breeze(d, .08)), .25, .3), t0)
    else: add2(bed, fade(st(trees(d, .3)), .25, .3), t0)
for e in allt('cut'): add(buf, lp(whoosh(.3, .14), 2500), e['t'] - .2, .3 if inword(e['t'] - .05, 0) else .6, .1)
for e in allt('whoosh') + allt('slap'): add(buf, paper(.35), e['t'], 1, .1)
for e in allt('tear'): add(buf, tear(.4), e['t'], 1, .1)
# l1 the chase: the engine flat out and the tyres, the wing beats over it; the shriek on frame 0; inside, the engine muffled
c1 = S_(1)['t0']; c2 = S_(2)['t0']; c3 = S_(3)['t0']; c4 = S_(4)['t0']
add2(buf, st(engine(c1, 95, 110, .5) + tyres(c1, .35), .3), 0)
add(buf, shriek(.55), 0.0, 1, .15)
add(buf, wings(c1, 1.43, .6), 0.0, 1, -.1)
add(buf, wings(c2 - c1, 1.43, .9), c1, 1, 0); add2(buf, st(lp(engine(c2 - c1, 100, 110, .45), 500), .3), c1)
add2(buf, st(engine(c3 - c2, 105, 115, .55) + tyres(c3 - c2, .4), .3), c2); add(buf, wings(c3 - c2, 1.43, .55), c2, 1, -.1)
add2(buf, st(lp(engine(c4 - c3 + .1, 110, 130, .3), 600) + tyres(c4 - c3 + .1, .2), .2), c3)
# l2: the river at night; "November": the car comes and goes by
add(bed, siren(.1, 0), c4, 1)
p5 = S_(5)['t0']; add2(buf, passby(S_(6)['t0'] - p5 + .4, S_(6)['t0'] - p5 - .2, .45), p5)
# l3: the plant: the car going by, the wires' hum, the mercury lamp's buzz
p6 = S_(6)['t0']; add2(buf, passby(S_(8)['t0'] - p6, 2.6, .35, 75), p6); add2(bed, st(hum(S_(8)['t0'] - p6, 60, .9)), p6)
# l4: the windscreen: the engine slowing; the figure: the lamp buzz, a low breath; the wings opening: a great leathery whump
w8 = S_(8)['t0']; add2(buf, st(lp(engine(S_(9)['t0'] - w8, 70, 45, .4), 600), .2), w8)
add2(bed, st(hum(S_(11)['t0'] - S_(9)['t0'], 120, .6)), S_(9)['t0']); add2(buf, st(engine(S_(11)['t0'] - S_(9)['t0'], 32, 32, .18, .6)), S_(9)['t0'])
add(buf, flap(1.3, .5) + np.pad(bp(noise(.5), 300, 3000) * env_exp(.5, .2) * .3, (0, 0)), W1('l4', 'huge') - .1, 1, 0)
# l5: floored: the engine screams up, the tyres spin; it takes off: heavy wing beats; the chase pulls away
f11 = S_(11)['t0']; f14 = S_(14)['t0']
add2(buf, st(engine(f14 - f11, 40, 120, .4) + tyres(f14 - f11, .25), .3), f11); add(buf, skid(.6, .5), f11 + .05, 1, 0)
add(buf, wings(f14 - S_(12)['t0'], 2.0, .7, S_(12)['t0']), S_(12)['t0'], 1, 0); add(buf, shriek(.35, .7), S_(12)['t0'] + .1, 1, .2)
# l6: the police station: the skid to a stop, doors, running feet up the steps
p14 = S_(14)['t0']; add(buf, skid(.75, .7), p14 + .05, 1, -.1); add2(buf, st(engine(.8, 90, 40, .35), .2), p14)
add(buf, door(.6), p14 + .8, 1, .1); add(buf, door(.5), p14 + .95, 1, -.1); add(buf, runsteps(1.2, 7, .4), p14 + .9, 1, 0)
# l7: the townspeople: a few soft wing beats far overhead
add(buf, lp(wings(S_(16)['t0'] - S_(15)['t0'], 1.2, .4), 1500), S_(15)['t0'], 1, .2)
# l8: the chimney: wind high up, one slow beat
add2(bed, st(trees(S_(18)['t0'] - S_(17)['t0'] + .3, .25)), S_(17)['t0'])
# l9: the bridge: rush-hour traffic, steel groaning; the eyebar's bang; the collapse and the river taking it
b18 = S_(18)['t0']; tb = W1('l9', 'collapsed') - .25
add2(bed, st(traffic(tb - b18 + .2, .55)), b18); add(buf, groan(tb - S_(19)['t0'] + .1, .6), S_(19)['t0'], 1, 0)
add(buf, bang(1.0), tb, 1, 0); add2(buf, st(collapse(S_(21)['t0'] - tb + 1.2, .9), .4), tb + .08)
# l10: after: the river, a siren far off
a21 = S_(21)['t0']; add2(bed, st(river(S_(22)['t0'] - a21 + .3, .5)), a21); add2(buf, st(siren(S_(22)['t0'] - a21 + .2, 1.0), .5), a21)
# l11: the hangar: a clank; the writer: the typewriter, stopping when the eyes open
add(buf, clank(.5), S_(22)['t0'] + .15, 1, -.2)
w24 = S_(24)['t0']; me = W1('l11', 'mothman'); add(buf, typewriter(me - w24, .35), w24, 1, .15); add(buf, shriek(.18, .6), E1('l11', 'warning') + .02, 1, .2)
# l12: the crane's call on "crane" (after the word), the owl after "owl"
add(buf, cranecall(1.0, .7), E1('l12', 'crane') + .02, 1, .1); add(buf, hoot(.8), E1('l12', 'owl') + .02, 1, -.1)
# l13: the car going by in the dark; the eyes; it rises and the chase begins again into frame 0
p26 = S_(26)['t0']; add2(buf, passby(S_(27)['t0'] - p26, .9, .4), p26)
r27 = S_(27)['t0']; add2(buf, st(engine(endt - r27, 90, 95, .35) + tyres(endt - r27, .25), .3), r27); add(buf, wings(endt - r27, 1.43, .6), r27, 1, -.1)
DIPS = ()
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
