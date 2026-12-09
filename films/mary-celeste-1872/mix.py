# Sound for The Mary Celeste (1872). Cue list from events.json plus the narration.
# Score on sampled instruments (VSCO2 CE strings, brass, harp, glockenspiel; Salamander piano; VCSL percussion):
# an eerie D-minor sea drone, a music-box lullaby for the vanished family, a pizzicato search, a warm flashback,
# a storm ostinato for the tow, silence after the snap, a lament, and a sting on "you".
# The sea, the wind, the rigging, the ship and the rest are synthesized.
import json, os, sys
import numpy as np, soundfile as sf, soxr
from scipy.signal import fftconvolve
LIB = os.environ.get('LIB', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, t_, noise, brown, lp, hp, bp, env_exp, norm, whoosh, thump, pop, click, ding, heartbeat, compress, limit, add
from sfx import clack, crash as wcrash
def wcreak(v=1.0):
    """old timber under load: a slow bending tone through a wooden resonance; smooth, no stick-slip clicks"""
    d = .35 + rng.random() * .25; tt = t_(d); f0 = 140 + rng.random() * 90
    f = f0 * (1 + .25 * np.sin(np.pi * tt / d) + .04 * np.sin(2 * np.pi * 7 * tt)); ph = np.cumsum(f) / SR
    x = sum(np.sin(2 * np.pi * ph * h) / h ** 1.3 for h in range(1, 7))
    return lp(bp(x, 180, 1400), 1100) * np.sin(np.pi * tt / d) ** 2 * .6 * v
import sampler as S

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
DUR = ev['dur']; E = ev['ev']
allt = lambda k: [e for e in E if e['type'] == k]
at = lambda k, n=0: allt(k)[n]['t']
N = int(DUR * SR) + SR
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); mus = np.zeros((N, 2)); rng = np.random.default_rng(1872)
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
    r = np.roll(x, int(.437 * SR))   # a long offset decorrelates a noise bed without the comb filter a short delay makes in mono
    return np.stack([x, (1 - w) * x + w * r], 1)
def slow(d, rate, depth=.5):   # a slow random swell, 0..1
    n = max(4, int(d * rate) + 3); pts = rng.random(n); xs = np.linspace(0, d, n)
    return 1 - depth + depth * np.interp(t_(d), xs, pts)

# ---------- synthesized sounds ----------
def sea(d, v=1.0, heavy=0.0):
    """open ocean: a low rolling body, swells that break and hiss, and a little wash against the hull"""
    tt = t_(d); body = lp(brown(d), 160) * (.6 + .4 * np.sin(2 * np.pi * .11 * tt + 1.3))
    sw = np.zeros(seg(d)); s = rng.random() * 1.5
    while s < d:   # each swell: a rise, a crest that hisses, a long falling wash
        ln = 2.2 + rng.random() * 1.8; lt = t_(ln); e = np.sin(np.pi * np.clip(lt / ln, 0, 1)) ** 2 * np.exp(-np.maximum(0, lt - ln * .45) * 1.2)
        y = bp(noise(ln), 250, 1800 + 1500 * heavy) * e * (.5 + .5 * rng.random())
        a = seg(s); b = min(len(sw), a + len(y)); sw[a:b] += y[:b - a]; s += ln * (.45 + .3 * rng.random())
    wash = hp(noise(d), 2500) * slow(d, .7, .8) * .08
    return (norm(body) * .55 + sw * .5 * (1 + heavy) + wash) * v
def wind(d, v=1.0, howl=0.0):
    """wind over the sea: band noise breathing; with howl, a moaning whistle in the rigging"""
    tt = t_(d); g = slow(d, .6, .7)
    x = bp(noise(d), 180, 1100) * g + bp(noise(d), 900, 3200) * g ** 2 * .3
    if howl:
        f = 420 + 160 * np.interp(tt, np.linspace(0, d, 9), rng.random(9)); ph = np.cumsum(f) / SR
        x += (np.sin(2 * np.pi * ph) * .5 + np.sin(2 * np.pi * ph * 1.51) * .2) * g ** 2 * howl * .35 * (1 + .3 * bp(noise(d), 3, 12))
    return x * v
def flog(d, v=1.0):
    """torn canvas flogging in the wind: bursts of flapping, cracks at the end of each swing"""
    x = np.zeros(seg(d)); s = 0
    while s < d - .15:
        ln = .5 + rng.random() * .7; lt = t_(ln); rate = 4.5 + rng.random() * 2.5
        puls = (.5 + .5 * np.sin(2 * np.pi * rate * lt)) ** 2   # soft canvas pulses: no hard edges, nothing that clicks
        flap = lp(bp(noise(ln), 120, 1100), 1500) * (.35 + .65 * puls) * np.sin(np.pi * lt / ln) ** 1.5
        a = seg(s); b = min(len(x), a + len(flap)); x[a:b] += flap[:b - a] * (.4 + .6 * rng.random())
        s += ln * (.55 + .4 * rng.random())
    return x * v
def ropecreak(v=1.0, f0=None):
    """rope on wood or a block under load: a short rubbed squeal"""
    return tone_creak(v, f0 or 200 + rng.random() * 180)   # smooth: the old square stick pulses buzzed
def groan(d, v=1.0, f0=45):
    tt = t_(d); f = f0 * (1 + .15 * np.sin(2 * np.pi * .7 * tt)) + 6 * bp(noise(d), 2, 10); saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return lp(saw, 500) * np.sin(np.pi * tt / d) * v
def timbers(d, v=1.0, rate=.8):
    """the hull working: deep groans and small creaks scattered"""
    x = np.zeros(seg(d)) ; x[:] = lp(brown(d), 90) * .25
    for k in range(int(d * rate) + 1):
        c = groan(1.0 + rng.random(), .5, 38 + rng.random() * 25) if rng.random() < .5 else lp(wcreak(.5), 1600)
        a = seg(rng.random() * max(.01, d - len(c) / SR)); b = min(len(x), a + len(c)); x[a:b] += c[:b - a] * (.4 + .5 * rng.random())
    return x * v
def gull(v=1.0):
    d = .5 + rng.random() * .2; tt = t_(d); f = (1400 + rng.random() * 400) * (1 + .45 * np.sin(np.pi * tt / d)) * (1 - .3 * tt / d)
    x = sum(np.sin(2 * np.pi * np.cumsum(f * h) / SR) / h ** 1.5 for h in (1, 2, 3)); return bp(x, 900, 5000) * np.sin(np.pi * tt / d) ** 1.5 * v
def splash(v=1.0, d=.5):
    tt = t_(d); return (bp(noise(d), 300, 3000) * np.exp(-tt * 7) + lp(noise(d), 500) * np.exp(-tt * 12) * .6) * v
def oarstroke(v=1.0):
    d = .9; x = fit(thump(.6, 160), d) * .5 + lp(fit(clack(.6, .4), d), 1200) * .5
    return (x + fit(np.pad(splash(.5, .6), (seg(.25), 0)), d)) * v
def shout(v=1.0, f0=170, d=.75):
    """a man hailing across the water ("ahoy!"), heard distant: a buzzy voice through moving vowel formants"""
    tt = t_(d); f = f0 * (1 + .2 * np.sin(np.pi * np.clip(tt / d, 0, 1)) - .12 * (tt / d)) * (1 + .02 * np.sin(2 * np.pi * 5.5 * tt))
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1; k = np.clip(tt / d, 0, 1)
    x = np.zeros_like(saw)
    for i in range(0, len(saw), 2048):   # formant sweep from "a" to "oy"
        j = slice(i, i + 2048); m = k[i]; f1 = 750 - 300 * m; f2 = 1250 - 400 * m + 900 * max(0, m - .7) / .3
        x[j] = (bp(saw[max(0, i - 512):i + 2048], f1 * .8, f1 * 1.2)[-len(saw[j]):] + .6 * bp(saw[max(0, i - 512):i + 2048], f2 * .85, f2 * 1.15)[-len(saw[j]):])
    env = np.minimum(1, tt / .06) * np.minimum(1, (d - tt) / .25) * (1 - .3 * (tt > d * .35) * (tt < d * .45))
    return lp(norm(x) * env, 3000) * v
def door(v=1.0):
    """an old cabin door: a long rising hinge creak and a soft knock against the wall"""
    d = 1.4; tt = t_(d); f = 210 + 260 * (tt / d) ** .7 + 25 * bp(noise(d), 3, 15)
    ph = np.cumsum(f) / SR; stick = (np.sin(2 * np.pi * ph) > .7).astype(float)
    x = bp(stick, 250, 3000) * np.sin(np.pi * np.clip(tt / .95, 0, 1)) ** .8 * (tt < .95)
    return (x * .5 + fit(np.pad(fit(thump(.5, 110), .2), (seg(1.05), 0)), d)) * v
def vanish(v=1.0, f=1200):
    """a figure fading out of the portrait: a soft reversed shimmer swelling into a glassy ping"""
    d = .55; tt = t_(d); sh = hp(noise(d), 3000) * (tt / d) ** 3 * .35
    up = sum(np.sin(2 * np.pi * f * r * tt) * a for r, a in ((1, 1), (2.01, .4), (3.03, .2))) * (tt / d) ** 4
    tail = sum(np.sin(2 * np.pi * f * r * t_(.5)) * a * np.exp(-t_(.5) * 9) for r, a in ((1, 1), (2.01, .4)))
    return np.concatenate([sh + up * .6, tail * .6]) * v
def clink(v=1.0):   # a clay pipe nudged on a sea chest
    d = .2; tt = t_(d); return (sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * k) for f, k in ((2300, 40), (3900, 60), (5200, 80))) + hp(noise(d), 4000) * np.exp(-tt * 200)) * v
def scratch(d, v=1.0, rate=11):   # a quill or a marker on paper
    tt = t_(d); return bp(noise(d), 1800, 7000) * (.4 + .6 * (np.sin(2 * np.pi * rate * tt + 3 * np.sin(2 * np.pi * 1.3 * tt)) > 0)) * np.sin(np.pi * tt / d) ** .5 * v
def flip(v=1.0):   # a calendar page torn and flipped
    d = .18; tt = t_(d); return (bp(noise(d), 1200, 6500) * np.sin(np.pi * tt / d) * .8 + hp(noise(d), 2000) * np.exp(-tt * 60) * .5) * v
def knock(v=1.0, hollow=0.0):
    """knuckles on a barrel head: a thud; on an empty, the cask rings low"""
    d = .45; tt = t_(d); x = fit(thump(.8, 150 - 40 * hollow), d) + lp(bp(noise(d), 300, 1800), 1500) * np.exp(-tt * 70) * np.minimum(1, tt / .002) * .5
    x += sum(np.sin(2 * np.pi * f * tt) * a * np.exp(-tt * (25 - 18 * hollow)) for f, a in ((118, 1), (190, .5), (310, .3))) * (.25 + .9 * hollow)
    return x * v
def hiss(d, v=1.0):
    tt = t_(d); return hp(noise(d), 2500) * (tt / d) ** .6 * slow(d, 2, .4) * v
def thunder(v=1.0, d=3.0):
    tt = t_(d); x = lp(brown(d), 200) * np.exp(-tt * 1.1) * (1 + .6 * slow(d, 6, 1))
    x[:seg(.25)] += bp(noise(.25), 200, 3000) * env_exp(.25, .06) * 2
    return norm(x) * v
def rain(d, v=1.0):
    return lp(bp(noise(d), 1200, 7000), 6000) * (.7 + .3 * slow(d, 1.5, 1)) * .35 * v   # a smooth hiss: no droplet impulses
def snapcrack(v=1.0):
    """the tow rope parting: a sharp crack, a whip of the ends through the air, a slap on the water"""
    d = .9; tt = t_(d); c = np.zeros(seg(d)); c[:seg(.04)] = norm(hp(noise(.04), 1500) * env_exp(.04, .006)) * .9
    w = bp(noise(d), 600, 4000) * np.exp(-((tt - .18) / .09) ** 2) * .8
    return (c + w + fit(thump(.8, 55), d) * .45 + fit(np.pad(splash(.5, .5), (seg(.4), 0)), d)) * v
def tone_creak(v=1.0, f0=200, d=None):
    """a smooth bending timber/rope tone: no square stick-slip pulses, no fast warble"""
    d = d or .3 + rng.random() * .25; tt = t_(d)
    f = f0 * (1 + .12 * np.sin(np.pi * tt / d)); ph = np.cumsum(f) / SR
    x = sum(np.sin(2 * np.pi * ph * h) / h ** 1.6 for h in range(1, 6))
    return lp(bp(x, 150, 1600), 1200) * np.sin(np.pi * tt / d) ** 2 * .5 * v
def strain(d, v=1.0):
    """rope stretched to its limit: squeals climbing in pitch and coming faster"""
    x = np.zeros(seg(d)); s = 0
    while s < d - .3:
        u = s / d; c = tone_creak(.5 + .5 * u, 200 + 260 * u); a = seg(s); b = min(len(x), a + len(c)); x[a:b] += c[:b - a]; s += .45 - .3 * u
    tt = t_(d); f = 90 + 140 * (tt / d) ** 2; x += lp(np.sin(2 * np.pi * np.cumsum(f) / SR), 700) * (tt / d) ** 2 * .2
    return x * v
def wheelcreak(d, v=1.0):   # the unattended wheel turning by itself: slow ratcheting creaks
    x = np.zeros(seg(d)); s = .1
    while s < d - .3: c = tone_creak(.7, 150 + rng.random() * 60, .5); a = seg(s); b = min(len(x), a + len(c)); x[a:b] += c[:b - a]; s += .7 + rng.random() * .5
    return x * v

# ---------- the score ----------
sc = []
cut1 = at('cut'); s13 = at('sea', 3)
gone = wend('l1', 'gone')
# hook: a low drone with harmonics shivering above; a gong swell; a deep bell on "gone"
sc += [(0, 'contrabass', 'D1', cut1 + .3, .55, 0), (0, 'cellos', 'D2', cut1 + .3, .45, -.25), (0, 'gong2', None, 4, .35, 0), (0, 'timpani', 'D2', 2, .75, 0)]
sc += [(.15, 'violins_trem', 'A5', cut1, .16, .3), (.9, 'violins_trem', 'D6', cut1 - .7, .12, -.3), (1.6, 'violas', 'F4', cut1 - 1.5, .2, .1)]
sc += [(gone, 'tubular_bells', 'D4', 2.5, .55, .2), (gone, 'contrabass_pizz', 'D1', 1, .7, 0), (gone, 'harp', 'D2', 2, .5, -.1)]
# the sighting and the boarding: drone holds; a bowed vibraphone figure wanders; harp harmonics drip
nob = at('silence'); nob1 = nob + allt('silence')[0]['dur']
sc += [(cut1, 'cellos', 'D2', nob - cut1, .32, -.25), (cut1, 'violas', 'A3', nob - cut1, .22, 0), (at('spyglass'), 'violins', 'E5', nob - at('spyglass'), .16, .3)]
for i, p in enumerate(['D5', 'F5', 'E5', 'A4', 'C5', 'Bb4', 'A4']):
    s = cut1 + .25 + i * .78
    if s < nob - .4: sc.append((s, 'vibraphone_bowed', p, 1.2, .38, .25 - .1 * (i % 2)))
for s in (cut1 + 1.2, cut1 + 3.1): sc.append((s, 'harp', 'A5', 1.5, .3, .35))
# the silence: nothing. Then, from "so they climb", a held low tremolo creeping up
sc += [(nob1 - .1, 'cellos', 'D2', at('door') - nob1 + .1, .3, -.2), (nob1, 'violins_trem', 'Eb5', at('door') - nob1, .14, .3)]
# the cabin and the portrait: a music box (glockenspiel + harp) plays a lullaby in D minor; each vanishing drops a note out
c0 = at('door') + .25; c1 = at('cabin', 1)
lull = ['A5', 'D6', 'F6', 'E6', 'D6', 'C#6', 'D6', 'A5', 'Bb5', 'A5', 'G5', 'F5', 'E5', 'F5', 'D5']
s = c0; k = 0
while s < c1 - .2:
    p = lull[k % len(lull)]; sc.append((s, 'glockenspiel', p, .7, max(.12, .28 - .012 * k), .2)); sc.append((s, 'harp', S.name(S.midi(p) - 12), .9, .22, -.15))
    k += 1; s += .29 + .02 * k   # the box winds down
sc += [(c0, 'cellos', 'D2', c1 - c0, .25, -.2), (c0, 'violas', 'F3', c1 - c0, .17, 0)]
for e in allt('vanish'): sc.append((e['t'] + .45, 'harp', 'D3', 1.2, .35, 0))
# stores, forecastle, the lifeboat: a pizzicato search, D minor, a step every 0.36 s; a low stab on "missing"
p0, p1 = c1, at('cabin', 2); Q = .36
bassl = ['D2', 'A1', 'D2', 'F2', 'Bb1', 'F2', 'A1', 'E2']
mel = ['D4', None, 'F4', None, 'A4', None, 'G4', 'F4', 'E4', None, 'C#4', None, 'D4', None, None, None,
       'F4', None, 'A4', None, 'D5', None, 'C5', 'Bb4', 'A4', None, 'G4', None, 'A4', None, None, None]
s = p0 + .1; k = 0; miss = wend('l6', 'missing')
while s < p1 - .1:
    if not (miss - .5 < s < miss + .6):
        if k % 2 == 0: sc.append((s, 'cellos_pizz', bassl[(k // 2) % 8], .4, .55, -.25))
        p = mel[k % 32]
        if p: sc.append((s, 'violins_pizz', p, .25, .42, .25))
    k += 1; s += Q
sc += [(miss, 'timpani', 'D2', 1.4, .9, 0), (miss, 'contrabass', 'D1', 1.3, .7, 0), (miss, 'trombone', 'D2', 1.0, .6, -.1), (miss, 'horn', 'F3', 1.0, .5, .1)]
# the logbook and the calendar: harp ripples over the ticking pages
l0 = at('cabin', 2); isl = at('warm')
sc += [(l0, 'cellos', 'D2', isl - l0, .25, -.2), (l0, 'violas', 'A3', isl - l0, .18, 0)]
for i, p in enumerate(['D4', 'F4', 'A4', 'D5', 'E5', 'F5', 'A5', 'D4', 'G4', 'Bb4', 'D5', 'E5']): sc.append((l0 + .2 + i * .22, 'harp', p, 1, .3, .1))
# the flashback: warm F major, strings and piano; an island in sight
s8 = at('slap')
sc += [(isl, 'cellos', 'F2', s8 - isl + .2, .4, -.2), (isl, 'violas', 'C4', s8 - isl + .2, .3, 0), (isl, 'violins', 'A4', s8 - isl + .2, .3, .25), (isl, 'violins', 'F5', s8 - isl + .2, .2, .3)]
sc += [(isl + .05, 'piano', p, 1.4, .32, .1) for p in ('F3',)] + [(isl + .3 + .14 * i, 'piano', p, 1.0, .28, .1) for i, p in enumerate(['A4', 'C5', 'F5'])] + [(isl + .2, 'glockenspiel', 'C6', .8, .18, .3)]
# pirates? a brass stab; then the hold: a low creeping drone and dripping harp; a timpani thud on "empty"
pw = wend('l8', 'pirates')
sc += [(pw, 'trombone_stac', 'D2', .3, .7, -.1), (pw, 'trombone_stac', 'Ab2', .3, .65, .1), (pw, 'horn_stac', 'D4', .3, .55, 0), (pw, 'timpani', 'D2', .6, .6, 0)]
h0 = at('hold'); emp = wend('l9', 'empty'); s10 = at('hiss')
sc += [(h0, 'contrabass', 'D1', s10 - h0, .4, 0), (h0, 'cellos', 'A1', s10 - h0, .3, -.2), (h0 + .4, 'violins_trem', 'G#5', s10 - h0 - .4, .1, .3)]
for i in range(5): sc.append((h0 + .3 + i * 1.05, 'harp', ['A3', 'D4', 'Bb3', 'A3', 'E4'][i], 1.2, .25, -.2 + .1 * i))
sc += [(emp, 'timpani', 'A1', 1.6, .95, 0), (emp, 'contrabass_pizz', 'D1', 1, .8, 0), (emp, 'gong2', None, 3, .35, 0), (emp + .05, 'piano', 'D1', 2, .6, -.1), (emp + .05, 'piano', 'Eb2', 2, .5, .1)]
# "maybe the captain feared an explosion": strings tremolo swelling chromatically over the heartbeat
so10 = at('storm')
for i, (p, pn) in enumerate((('D3', -.2), ('Eb4', 0), ('A4', .25))): sc.append((s10, 'violins_trem' if i else 'cellos', p, so10 - s10, .22 + .1 * i, pn))
sc += [(s10, 'timpani', 'D2', .3, .15, 0), (s10 + .4, 'contrabass', 'A1', so10 - s10 - .4, .3, 0)]   # no stuttering timpani roll under the words
# the storm and the tow: a driving ostinato, 150 bpm sixteenths, D minor, horns rising; a tutti hit and a gong on the snap
snap = at('snap'); sw = wend('l11', 'snapped'); Q = .2
roots = [('D2', 'D3', ['D4', 'F4', 'A4']), ('Bb1', 'Bb2', ['D4', 'F4', 'Bb4']), ('C2', 'C3', ['E4', 'G4', 'C5']), ('A1', 'A2', ['C#4', 'E4', 'A4'])]
pat = [['D5', 'A4', 'F5', 'A4'], ['D5', 'Bb4', 'F5', 'Bb4'], ['E5', 'C5', 'G5', 'C5'], ['E5', 'C#5', 'A5', 'C#5']]
s = so10; k = 0
while s < snap - .25:
    u = (s - so10) / (snap - so10); h = (k // 8) % 4; r1, r2, br = roots[h]
    if k % 8 == 0: hb = min(Q * 8, snap - .1 - s); sc += [(s, 'violins_trem', p, hb, .1 + .06 * u, .25) for p in pat[h][:3]] + [(s, 'cellos', r2, hb, .3 + .15 * u, -.25)]
    if k % 4 == 0: sc.append((s, 'timpani', r1.replace('1', '2') if '1' in r1 else r1, .35, .22 + .2 * u, 0))   # a slow pulse, not a stutter
    if k % 8 == 0: hd = min(Q * 7, snap - .1 - s); sc += [(s, 'contrabass', r1, hd, .5, 0)] + [(s, 'horn', p, hd, .2 + .15 * u, [-.15, .05, .2][i]) for i, p in enumerate(br)] + [(s, 'trombone', r2, hd, .35 + .2 * u, -.2)]
    k += 1; s += Q
sc += [(sw, 'timpani', 'D2', 1.6, .7, 0), (sw, 'clash', None, 1.5, .35, .2), (sw, 'trombone', 'D2', 1.2, .75, -.1), (sw, 'trombone', 'A2', 1.2, .7, .1), (sw, 'horn', 'D4', 1.2, .7, 0), (sw, 'trumpet', 'F4', .9, .6, .2), (sw, 'trumpet', 'D5', .9, .55, -.2), (sw, 'gong', None, 2.5, .25, 0)]
# lost: a lone cello lament over a high cold string; the music box returns, half its notes gone
l12 = at('lost'); s13 = at('sea', 3); you = at('sting'); outt = at('cut', 1)
sc += [(l12 + .3, 'violins', 'A5', s13 - l12, .08, .3)]
for i, (p, d) in enumerate((('A3', .6), ('D4', .6), ('C4', .5), ('Bb3', .9))): sc.append((l12 + .35 + [0, .6, 1.2, 1.7][i], 'cellos', p, d + .2, .18, -.1))
for i, p in enumerate(['A5', None, 'F6', None, 'D6', None, None, 'A5']):
    if p: sc.append((s13 + .1 + i * .38, 'glockenspiel', p, .8, .1, .2))
sc += [(s13, 'contrabass', 'D1', you - s13, .22, 0), (s13, 'cellos', 'D2', you - s13, .14, -.2)]
# "...make YOU abandon": the sting, a low piano cluster, bells and shrieking tremolo, ringing to the hard cut
yw = wend('l13', 'you')
sc += [(you, 'timpani', 'D2', 2, 1, 0), (you, 'piano', 'D1', 2.5, .9, -.2), (you, 'piano', 'D2', 2.5, .8, -.1), (you, 'piano', 'Ab2', 2.5, .85, 0), (you, 'piano', 'C#3', 2.5, .8, .1),
       (you, 'contrabass', 'D1', 2.3, .8, 0), (you, 'cellos', 'D2', 2.3, .7, -.2), (yw, 'violins_trem', 'G#5', 2.2, .4, .3), (yw, 'violins_trem', 'A5', 2.2, .35, .2), (yw, 'tubular_bells', 'D5', 2.5, .55, .3)]
score = S.render(sc, DUR + 1, master=False)
score = S.room(score, .6, .24)
# the silence after "nobody": music gone; and after the snap, everything rings away into nothing
def gate(x, a, b, fa=.12, fb=.25):
    i, j = seg(a), seg(b); x[i:i + seg(fa)] *= np.linspace(1, 0, seg(fa))[:, None]; x[i + seg(fa):j] = 0
    x[j:j + seg(fb)] *= np.linspace(0, 1, seg(fb))[:, None]
gate(score, nob - .05, nob1 - .1)
add2(mus, score[:N], 0)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'score.wav'), score[:int(DUR * SR)], SR)

# ---------- effects ----------
for e in allt('boom'): add(buf, verb(thump(1.0, 36), 2.5, .6), e['t'], .6)
for e in allt('sea'):
    d = e['dur'] + .5; heavy = 0
    add2(bed, fade(st(sea(d, .5 * e.get('vol', 1), heavy)), .3, .5), e['t'] - .05)
for e in allt('flog'): d = e['dur'] + .2; add(buf, fade(flog(d, .5 * e.get('vol', 1)), .1, .2), e['t'], 1, .25)
for e in allt('wheel'): add(buf, wheelcreak(e['dur'] + .2, .2), e['t'], 1, -.2); add2(bed, fade(st(wind(e['dur'] + .3, .07, .3)), .3, .3), e['t'])
for e in allt('cut'): add(buf, whoosh(.3, .22), e['t'] - .2, 1, .1)
for e in allt('gulls'):
    for k in range(max(2, int(e['dur'] * 1.8))): add(bed, gull(.07 if e['t'] < 10 else .035), e['t'] + rng.random() * max(.1, e['dur'] - .5), 1, rng.random() * 1.2 - .6)
for e in allt('spyglass'):   # a brass tube drawn out: a dry slide and a click
    d = .4; tt = t_(d); add(buf, bp(noise(d), 1500, 5000) * np.sin(np.pi * tt / d) * .15 + fit(np.pad(click(1.6, .4), (seg(.36), 0)), d), e['t'], 1, .2)
for e in allt('oars'):
    s = e['t']
    while s < e['t'] + e['dur'] - .2: add(buf, oarstroke(.35), s, 1, .15); s += 1.1
for e in allt('ahoy'): add(buf, verb(shout(.16, 165), 1.6, .7), e['t'], 1, .3)
for e in allt('creak'):
    for k in range(2): add(buf, lp(wcreak(.3 * e.get('vol', 1) ** 2), 1500), e['t'] + k * .35, 1, .3)
    add(buf, verb(groan(1.4, .14 * e.get('vol', 1), 40), 1.0, .3), e['t'] + .15, 1)
for e in allt('silence'):   # only the sea, thin and far, and one rope creak
    d = e['dur']; add(bed, fade(lp(sea(d, .18), 900), .2, .3), e['t'], 1); add(buf, ropecreak(.25), e['t'] + d * .55, 1, -.3)
for e in allt('climb'):
    e = dict(e, t=e['t'] + .15)
    add(buf, fit(thump(.6, 90), .3), e['t'], 1); add(buf, whoosh(.35, .15), e['t'] + .05, 1, .2)
    for k in range(2): add(buf, lp(wcreak(.3), 1800), e['t'] + .15 + k * .3, 1, .2)
    add(buf, fit(thump(.5, 80), .3), e['t'] + .7, 1)
for e in allt('deckwind'):
    d = e['dur'] + .3; add2(bed, fade(st(wind(d, .12, .6)), .2, .3), e['t']); add(buf, lp(flog(d, .12), 2500), e['t'], 1, -.3)
    for k in range(int(d * 1.5)): add(buf, ropecreak(.15), e['t'] + rng.random() * (d - .5), 1, rng.random() - .5)
for e in allt('door'): add(buf, verb(door(.45), 1.0, .35), e['t'], 1, -.25)
for e in allt('cabin'):
    d = e['dur'] + .3; add(bed, fade(timbers(d, .14, .6), .2, .3), e['t'], 1)
    add(bed, fade(lp(sea(d, .18), 500), .2, .3), e['t'], 1)   # the sea heard through the hull
for e in allt('poof'):   # one of the ten vanishes: a soft paper puff and a little pitched pop, each a step higher
    i = e['i']; d = .3; tt = t_(d); f = 520 * 2 ** (i / 12 * 1.6)
    x = bp(noise(d), 900, 6000) * np.exp(-tt * 18) * .5 + np.sin(2 * np.pi * np.cumsum(f * (1 + .6 * np.exp(-tt * 30))) / SR) * np.exp(-tt * 22) * .55
    add(buf, verb(x * .13, .7, .4), e['t'], 1, -.35 + .07 * i)
for i, e in enumerate(allt('vanish')): add(buf, verb(vanish(.13, [1320, 1180, 1570][i % 3]), .9, .5), e['t'] - .25, 1, [-.2, .2, 0][i % 3])
for e in allt('tick'): add(buf, verb(ding(.12), .6, .3), e['t'], 1, .2)
for e in allt('clink'): add(buf, verb(clink(.22), .5, .3), e['t'], 1, -.2)
for i, e in enumerate(allt('dash')): d = .07; tt = t_(d); add(buf, lp(bp(noise(d), 1200, 4000), 3000) * np.sin(np.pi * tt / d) ** 2 * .025, e['t'], 1, -.4 + .08 * i)   # a soft pencil stroke per dash
for e in allt('quill'): add(buf, scratch(e['dur'], .1, 9), e['t'], 1, .15)
for i, e in enumerate(allt('flip')): add(buf, flip(.22 + .02 * i), e['t'], 1, .1 + (i % 2) * .1)
for e in allt('warm'): d = e['dur'] + .3; add2(bed, fade(st(wind(d, .05)), .2, .3), e['t'])
for e in allt('slap'): add(buf, fit(thump(.8, 100), .25) * .6 + lp(noise(.25), 3000) * env_exp(.25, .03) * .45, e['t'], 1)
for e in allt('scrawl'): add(buf, scratch(.22, .3, 18), e['t'], 1, .1)
for e in allt('hold'):
    d = e['dur'] + .3; add(bed, fade(timbers(d, .2, .9), .3, .3), e['t'], 1)
    add(bed, fade(lp(sea(d, .22), 380), .3, .3), e['t'], 1)
    for k in range(int(d * 1.2)):   # drips: soft water plips, placed only in the narration's pauses
        tdr = e['t'] + rng.random() * d
        if any(V[l] + W[l]['speech0'] - .15 < tdr < V[l] + W[l]['speech1'] + .1 for l in V): continue
        pd = .09; pt = t_(pd); pl = np.sin(2 * np.pi * np.cumsum(700 * (1 + 1.5 * pt / pd)) / SR) * np.sin(np.pi * pt / pd) ** 2
        add(buf, verb(pl * .05, .8, .5), tdr, 1, rng.random() - .5)
inword = lambda t: any(V[l] + w['t0'] - .06 < t < V[l] + w['t1'] for l in V for w in W[l]['words'])
for i, e in enumerate(allt('knock')):   # knocks only between words: a fast tapping under a word sounds like the voice stuttering
    if not inword(e['t']): add(buf, verb(knock(.24, .3 + .7 * (i >= 6)), .6, .35), e['t'], 1, .2 - .05 * i)
for e in allt('hollow'): add(buf, verb(knock(.55, 1.0), 1.4, .6), max(e['t'], emp + .02), 1)
for e in allt('hiss'): add(buf, fade(hiss(e['dur'], .045), .3, .3), e['t'], 1, .3)
for e in allt('heartbeat'):
    s = e['t'] + .15; per = .8
    while s < e['t'] + e['dur'] - .2: add(buf, lp(heartbeat(.28), 160), s, 1); per = max(.5, per - .06); s += per
for e in allt('storm'):
    d = e['dur'] + .4; v = e.get('vol', 1)
    add2(bed, fade(st(sea(d, .38 * v, 1.0)), .25, .5), e['t']); add2(bed, fade(st(wind(d, .13 * v, 1.0)), .25, .5), e['t'])
    add2(bed, fade(st(rain(d, .055 * v)), .4, .5), e['t'])
    if v > .8: add(bed, verb(thunder(.5), 2, .5), e['t'] + .05, 1, -.1)
for e in allt('strain'): add(buf, strain(e['dur'], .17), e['t'], 1, .1)
for e in allt('snap'): add(buf, verb(snapcrack(.75), 1.2, .5), sw - .1, 1, .05); add(buf, verb(thump(1.0, 40), 2.0, .5), sw, .3)
for e in allt('lost'): d = e['dur'] + .3; add2(bed, fade(st(wind(d, .09, .8)), .3, .6), e['t'])
add(buf, verb(thump(1.0, 34), 2.0, .5), you, .75)

# ---------- narration: warm and close; beds and music ducked under it ----------
fx = buf.copy(); buf[:] = 0
import mixdsp as M
vo = np.zeros(N)
for e in allt('voice'):
    x, sr = sf.read(os.path.join(HERE, 'voice', e['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR)
    add2(vo, M.voice_chain(x, SR, -16.0), e['t'])   # every line at the same speech level, no pumping
# while the voice speaks, the effects lose their top end (above ~3 kHz), so no tick or transient sits on a consonant
va = ((1 - M.duck_gain(vo, SR, .01)) / .99)[:, None]
fx = fx * (1 - va) + M.lpz(fx, 3000, SR) * va
# the background ducks under the voice and holds through short pauses; the gain glides in dB
dk = lambda lo: M.duck_gain(vo, SR, lo)[:, None]
dfx, dbed = dk(.33), dk(.2)
mfl = np.full(N, .26); mfl[seg(so10):seg(s13)] = .17
ms = np.clip(np.convolve(np.where((np.arange(N) >= seg(so10)) & (np.arange(N) < N), 1.0, 0.0), np.ones(seg(.5)) / seg(.5), 'same'), 0, 1)
dmus = (M.duck_gain(vo, SR, .26) * (1 - ms) + M.duck_gain(vo, SR, .12) * ms)[:, None]   # the floor glides over half a second
back = fx * dfx + bed * dbed + mus * dmus * .9
buf = back + vo[:, None]
cut = int(allt('cut')[-1]['t'] * SR); buf[cut:cut + 240] *= np.linspace(1, 0, 240)[:, None]; buf[cut + 240:] = 0
if os.environ.get('DUMP'): np.save(os.path.join(HERE, 'out', 'prebus.npy'), buf); np.save(os.path.join(HERE, 'out', 'vo.npy'), vo); np.savez(os.path.join(HERE, 'out', 'stems.npz'), fx=fx * dfx, bed=bed * dbed, mus=mus * dmus * .9)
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
if os.environ.get('DIAG2'):
    r = lambda x: round(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9), 1)
    for a0, b0 in ((40.9, 41.7), (42.5, 43.0), (43.85, 44.3), (17.9, 18.2), (28.6, 28.9), (9.0, 9.4)):
        a, b2 = seg(a0), seg(b0); f = lambda x: r(bp(x.mean(1) if x.ndim > 1 else x, 300, 4000)[a:b2])
        print(a0, 'vo', f(vo), 'fx', f(fx * dk(.33)), 'bed', f(bed * dk(.2)), 'mus', f(mus * dk(.26) * .9))
