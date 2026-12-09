# Sound for The Corpse on Trial (Rome, 897). Everything synthesized from the cue list (events.json) plus the narration:
# a low choir and a stone-hall hum in the basilica, night crickets and an owl in the graveyard, shovels and a creaking coffin,
# a creeping pizzicato under the trial, a buzzing fly in the silence, a gavel-like slam and a stamp for the verdict,
# a scissor snip, the Tiber at night, a splash and bubbles, dawn birds and whispers, an angry mob, a prison drip,
# a heartbeat, a candle snuffed, and one last boom into black.
import json, os, sys
import numpy as np, soundfile as sf, soxr
from scipy.signal import fftconvolve
LIB = os.environ.get('LIB', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, t_, noise, brown, lp, hp, bp, env_exp, norm, whoosh, thump, pop, creak, compress, limit, add

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
DUR = ev['dur']; E = ev['ev']
at = lambda k, n=0: [e['t'] for e in E if e['type'] == k][n]
allt = lambda k: [e for e in E if e['type'] == k]
N = int(DUR * SR) + SR
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); mus = np.zeros((N, 2)); rng = np.random.default_rng(897)
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
V = {e['id']: e['t'] for e in allt('voice')}

def fade(x, a=.02, b=.02):
    x = x.copy(); na, nb = int(a * SR), int(b * SR)
    if na: x[:na] *= np.linspace(0, 1, na)
    if nb: x[-nb:] *= np.linspace(1, 0, nb)
    return x
def seg(d): return int(round(d * SR))
def pluck(f, d=.5, bright=1.0):
    tt = t_(d); x = sum(np.sin(2 * np.pi * f * h * tt) * (bright / h ** 1.6) * np.exp(-tt * (6 + h * 3)) for h in range(1, 6))
    return x * np.minimum(1, tt / .003)
def verb(x, d=1.2, k=.25):
    ir = rng.standard_normal(seg(d)) * np.exp(-t_(d) / (d / 5)); ir = lp(ir, 3500)
    out = np.concatenate([x, np.zeros(seg(d))])
    w = fftconvolve(x, ir)[:len(out)] / 30; w = np.pad(w, (0, len(out) - len(w)))
    return out + w * k

# ---------- instruments ----------
def bell(v=1.0, f0=196, d=5.0):
    tt = t_(d)
    parts = ((.5, 1, 1.1), (1, .8, 1.6), (1.19, .55, 2.0), (1.5, .45, 2.6), (2, .4, 3.0), (2.51, .3, 4.0), (2.99, .22, 5.0), (4.2, .12, 7.0))
    x = sum(a * np.sin(2 * np.pi * f0 * r * tt + r) * np.exp(-tt * k * .5) for r, a, k in parts)
    x += hp(noise(d), 2000) * np.exp(-tt * 60) * .4                     # the clapper strike
    return norm(x) * v
def clog(v=1.0, pitch=1.0):
    d = .09; tt = t_(d)
    x = bp(noise(d), 700 * pitch, 3200 * pitch) * np.exp(-tt * 70) + np.sin(2 * np.pi * 420 * pitch * tt) * np.exp(-tt * 55) * .8 + np.sin(2 * np.pi * 180 * tt) * np.exp(-tt * 40) * .5
    return norm(x) * v
def fit(x, d): n = seg(d); x = x[:n]; return np.pad(x, (0, n - len(x)))
def knock(v=1.0, f=160):
    d = .3; tt = t_(d); return norm(np.sin(2 * np.pi * f * tt) * np.exp(-tt * 18) + bp(noise(d), 300, 2500) * np.exp(-tt * 40) * .9) * v
def murmur(d, v=1.0):
    x = np.zeros(seg(d))
    for lo, hi, r in ((250, 700, .7), (600, 1400, .5), (1500, 2800, .25)):
        x += bp(noise(d), lo, hi) * r * (.6 + .4 * np.sin(2 * np.pi * (.3 + rng.random() * .5) * t_(d) + rng.random() * 6))
    return x * v
def choir(midis, d, v=1.0, vowel=(700, 1150)):
    # "ah" voices: detuned saws through two formants, a slow swell
    tt = t_(d); x = np.zeros(len(tt))
    for m in midis:
        for det in (-.004, 0, .005):
            f = mtof(m) * (1 + det) * (1 + .003 * np.sin(2 * np.pi * (4.8 + rng.random()) * tt))
            ph = np.cumsum(f) / SR; x += 2 * (ph % 1) - 1
    x = bp(x, vowel[0] * .8, vowel[0] * 1.3) + .6 * bp(x, vowel[1] * .85, vowel[1] * 1.2) + .3 * lp(x, 400)
    return fade(norm(x) * v * np.minimum(1, tt / 1.2), .3, .8)
def pizz(f, v=1.0): return pluck(f, .35, 1.4) * v
def sweep(d, f0, f1, v=1.0):
    tt = t_(d); f = f0 * (f1 / f0) ** (tt / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * v
def water(d, v=1.0, lo=200, hi=1800): return lp(bp(noise(d), lo, hi) * (.6 + .4 * np.sin(2 * np.pi * .3 * t_(d))), 2500) * v
def amb(k): return [(e['t'], e.get('dur', 1)) for e in allt(k)]

# ---------- ambiences ----------
for a, d in amb('amb_church'):   # big stone hall: low air, a far murmur, candle hiss
    d += .4; tt = t_(d); add(bed, fade(lp(brown(d), 160) * .35 + verb(murmur(d, .03), 1.5, .5)[:seg(d)] + hp(noise(d), 5000) * .004, .25, .3), a, 1)
for a, d in amb('amb_night'):    # crickets and wind
    d += .4; tt = t_(d); cr = np.zeros(seg(d))
    for k in range(int(d * 5)):
        s0 = seg(rng.random() * (d - .2)); c = np.sin(2 * np.pi * 4400 * t_(.12)) * (np.sin(2 * np.pi * 32 * t_(.12)) > 0) * np.sin(np.pi * t_(.12) / .12); cr[s0:s0 + len(c)] += c * (.3 + rng.random() * .7)
    add(bed, fade(cr * .03 + bp(noise(d), 120, 600) * .1, .3, .3), a, 1, .2)
for a, d in amb('amb_river'): d += .4; add(bed, fade(water(d, .16) + bp(noise(d), 120, 500) * .06, .3, .4), a, 1)
for a, d in amb('amb_dawn'):
    d += .4; add(bed, fade(water(d, .1, 300, 2400), .4, .4), a, 1)
    for k in range(int(d * 2)):
        s = a + rng.random() * (d - .5)
        for j in range(rng.integers(3, 6)):
            cd = .06 + rng.random() * .1; ct = t_(cd); f0 = 2400 + rng.random() * 1600
            add(bed, np.sin(2 * np.pi * (f0 + 500 * np.sin(2 * np.pi * 14 * ct)) * ct) * np.sin(np.pi * ct / cd) * .025, s + j * .11, 1, rng.random() - .5)
for a, d in amb('amb_cell'):
    d += .4; add(bed, fade(lp(brown(d), 120) * .3, .2, .3), a, 1)
    for k in range(int(d / .9)): add(bed, verb(np.sin(2 * np.pi * (1800 - 600 * t_(.05)) * t_(.05)) * np.exp(-t_(.05) * 60) * .12, 1.2, .6), a + .4 + k * .9, 1, .4)   # drip
# ---------- music: a choir that follows the story, a creeping pizzicato under the trial ----------
s2, s3, s4, s5 = at('amb_night'), at('amb_church', 1), at('amb_night', 1), at('amb_church', 2)
add(mus, choir((50, 57, 62), s2 + .3, .16), 0, 1)                        # D minor open
add(mus, choir((46, 53, 58), s4 - s2 + .4, .1, (500, 900)), s2, 1)         # Bb: the grave, "oo"
add(mus, choir((50, 53, 57, 62), at('amb_church', 3) - s5 + .5, .13), s5, 1)
for m, a in ((38, 0), (38, s5 + .1)): tt = t_(4); add(mus, np.sin(2 * np.pi * mtof(m) * tt) * np.exp(-tt * .8) * .25, a, 1)   # organ-ish low D
# the boom at the open and at "the trial began"
for e in allt('boom'): add(buf, verb(thump(1.0, 42), 2.5, .6), e['t'], 1); add(buf, verb(lp(noise(.4), 300) * env_exp(.4, .1) * .5, 2.5, .6), e['t'], 1)
# creeping pizzicato from the trial to the verdict: D minor, staccato, quickening
a, b = at('amb_church', 2) + 1.6, at('slam'); i = 0; s = a
seq = [62, 65, 64, 62, 61, 62, 65, 69, 67, 65, 64, 61]
while s < b - .2:
    if not (at('fly') - .1 < s < at('fly') + allt('fly')[0]['dur']):
        add(mus, pizz(mtof(seq[i % len(seq)] - 12), .2), s, 1, .2 if i % 2 else -.2)
        if i % 4 == 0: add(mus, pizz(mtof(38), .25), s, 1)
    i += 1; s += .32 - .1 * (s - a) / (b - a)
# sting on "hated him"
tt = t_(1.2); st = sum(np.sign(np.sin(2 * np.pi * mtof(m) * tt)) * np.exp(-tt * 3) for m in (50, 56, 62)); add(mus, lp(st, 2500) * .07, at('sting') - .02, 1)
add(buf, thump(.5, 60), at('sting'), 1)
# ---------- the graveyard ----------
o = at('owl'); tt = t_(.5)
for k, dl in enumerate((0, .55, .75)): add(bed, verb(np.sin(2 * np.pi * (420 - 40 * tt / .5) * tt) * np.sin(np.pi * tt / .5) * .08, 1.5, .5), o + dl, 1, -.5)
for e in allt('dig'): d = .25; tt = t_(d); add(buf, verb(bp(noise(d), 200, 1800) * np.exp(-tt * 14) * .5 + fit(thump(.25, 90), d), .5, .2), e['t'], 1, rng.random() * .6 - .3); add(buf, lp(noise(.3), 900) * env_exp(.3, .08) * .15, e['t'] + .25, 1)
for e in allt('creak'): add(buf, verb(creak(.4), .8, .3), e['t'], 1, .2)
add(buf, verb(knock(.5, 120), .6, .3), at('lid'), 1); add(buf, lp(noise(.3), 1500) * env_exp(.3, .05) * .3, at('lid'), 1)
add(buf, thump(.7, 65), at('thud'), 1); add(buf, pop(.3), at('pop'), 1)
# ---------- the trial ----------
for e in allt('crowd'): d = e['dur'] + .3; add(bed, fade(verb(murmur(d, .07 * e.get('vol', 1)), 1.5, .5)[:seg(d)], .3, .4), e['t'], 1)
for e in allt('hit'): add(buf, verb(thump(.45, 80), 1.2, .4), e['t'], 1, -.2); add(mus, pizz(mtof(50), .3), e['t'], 1)
f = at('fly'); d = allt('fly')[0]['dur']; tt = t_(d)
buzz = np.sign(np.sin(2 * np.pi * (180 + 20 * np.sin(2 * np.pi * 3 * tt)) * tt)) * (.5 + .5 * np.sin(2 * np.pi * .9 * tt)); add(buf, fade(bp(buzz, 150, 3000) * .05, .2, .2), f, 1, 0)
for e in allt('steps'):
    for k in range(4): d = .1; tt = t_(d); add(buf, verb(lp(hp(noise(d), 200), 2500) * np.exp(-tt * 45) * .25, .8, .4), e['t'] + k * .33, 1, .3)
g = at('gulp'); tt = t_(.18); add(buf, np.sin(2 * np.pi * (300 - 500 * tt) * tt) * np.exp(-tt * 20) * .25, g + .6, 1, .3)
# the verdict: slam, a stamp, a choir stab
sl = at('slam'); add(buf, verb(thump(1.0, 55), 1.8, .5), sl, 1); add(buf, verb(knock(.9, 110), 1.8, .5), sl, 1)
add(buf, lp(noise(.12), 3000) * env_exp(.12, .02) * .5 + fit(thump(.5, 140), .12), at('stamp') + .06, 1)
add(mus, choir((50, 53, 56, 62), 2.2, .2, (650, 1100)), sl, 1)
# ---------- the fingers: a sharp snip, paper scraps ----------
sn = at('snip'); add(buf, hp(noise(.05), 3000) * env_exp(.05, .008) * .6 + np.sin(2 * np.pi * 3200 * t_(.05)) * env_exp(.05, .01) * .3, sn, 1)
add(buf, hp(noise(.06), 2500) * env_exp(.06, .01) * .4, sn + .08, 1)
for k in range(3): add(buf, bp(noise(.08), 1500, 6000) * env_exp(.08, .02) * .12, at('scraps') + k * .1, 1, k * .3 - .3)
d = 2.6; tt = t_(d); add(mus, fade((np.sin(2 * np.pi * 73.4 * tt) + .5 * np.sin(2 * np.pi * 77.8 * tt)) * .07, .2, .5), sn - .3, 1)
# ---------- the river ----------
add(buf, whoosh(.9, .6), at('whoosh'), 1, .3)
sp = at('splash'); d = 1.2; tt = t_(d)
add(buf, verb(lp(noise(d), 2500) * np.exp(-tt * 5) * .6 + fit(thump(.6, 50), d) * 1 + bp(noise(d), 800, 4000) * np.exp(-tt * 9) * .3, 1.2, .4), sp, 1)
for k in range(10): add(buf, np.sin(2 * np.pi * (800 + rng.random() * 900) * t_(.06)) * env_exp(.06, .015) * .08, sp + .2 + rng.random() * .8, 1, rng.random() - .5)
for e in allt('bubbles'):
    for k in range(int(e['dur'] * 5)):
        bt = t_(.07); add(buf, np.sin(2 * np.pi * (500 + 900 * bt / .07 + rng.random() * 200) * bt) * np.sin(np.pi * bt / .07) * .06, e['t'] + rng.random() * e['dur'], 1)
bl = at('bloop'); bt = t_(.25); add(buf, np.sin(2 * np.pi * (180 + 500 * bt) * bt) * np.sin(np.pi * bt / .25) * .3, bl, 1)
add(mus, choir((53, 57, 60, 65), 2.8, .07, (500, 900)), bl, 1)                 # a strange calm as he surfaces
for k in range(5): d = .3; tt = t_(d); add(buf, lp(bp(noise(d), 300, 1500) * np.sin(np.pi * tt / d), 2000) * .1, at('wade') + k * .38, 1, .2)
for e in allt('whisper'):
    d = e['dur'] + .2
    for k in range(int(d * 4)): wd = .25 + rng.random() * .3; add(bed, fade(bp(noise(wd), 2500, 7000) * np.sin(np.pi * t_(wd) / wd) * .05, .02, .02), e['t'] + rng.random() * (d - wd), 1, rng.random() * 1.4 - .7)
sh = at('shimmer'); d = 2.4; tt = t_(d); add(mus, fade(sum(np.sin(2 * np.pi * mtof(m) * tt) * np.exp(-tt * .6) for m in (74, 78, 81, 86)) * .035, .05, .6), sh, 1)
add(mus, choir((53, 57, 60, 65), 2.6, .08), sh, 1)
# ---------- Rome turns: the mob ----------
for e in allt('angry'):
    d = e['dur'] + .3; tt = t_(d); x = murmur(d, .25) * (.7 + .3 * np.abs(np.sin(2 * np.pi * 2.1 * tt)))
    add(bed, fade(verb(x, 1.4, .5)[:seg(d)], .1, .3), e['t'], 1)
    for k in range(int(d * 3)): add(buf, verb(bp(noise(.2), 400, 1800) * np.sin(np.pi * t_(.2) / .2) * .15, 1, .4), e['t'] + rng.random() * d, 1, rng.random() * 1.4 - .7)
    add(mus, lp(sweep(d, 60, 120, .08), 800), e['t'], 1)
# ---------- prison: the door, a heartbeat, the candle snuffed, the final boom ----------
add(buf, verb(knock(.7, 70), 2.0, .6), at('door'), 1, -.3); add(buf, verb(hp(noise(.4), 1500) * env_exp(.4, .12) * .1, 2, .6), at('door') + .1, 1, -.3)
from sfx import heartbeat
for e in allt('heart'):
    n = int(e['dur'] / .55)
    for k in range(n): add(buf, heartbeat(.5 + .4 * k / max(1, n)), e['t'] + k * (.62 - .2 * k / max(1, n)), 1)
a = at('amb_cell'); d = at('snuff') - a; tt = t_(d); add(mus, fade((np.sin(2 * np.pi * 55 * tt) + .7 * np.sin(2 * np.pi * 58.3 * tt)) * .1 * (tt / d), .5, .05), a, 1)
sf_ = at('snuff'); d = .35; tt = t_(d); add(buf, lp(noise(d), 1200) * np.exp(-tt * 10) * .25 + hp(noise(d), 4000) * np.exp(-tt * 25) * .06, sf_, 1)
fi = at('final'); add(buf, verb(thump(1.0, 38), 3.0, .7), fi, 1); add(mus, verb(choir((38, 50, 53, 57), 2.5, .25), 3, .7), fi, 1)
# ---------- narration: warm, close; beds and music ducked under it ----------
duck = np.ones(N)
for e in allt('voice'):
    x, sr = sf.read(os.path.join(HERE, 'voice', e['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR)
    x = x + .25 * lp(x, 220) - .1 * hp(x, 7000)
    x = compress(norm(x) * .9, .3, 2.5)
    add(buf, norm(x) * .9, e['t'], 1)
    a, b = int(e['t'] * SR), int((e['t'] + len(x) / SR) * SR); duck[a:b] = .45
duck = fftconvolve(duck, np.ones(2400) / 2400, 'same')[:, None]
buf += bed * duck + mus * duck
n0 = int((DUR - .6) * SR); buf[n0:int(DUR * SR)] *= np.linspace(1, 0, int(DUR * SR) - n0)[:, None]
for c in range(2): buf[:, c] = limit(compress(buf[:, c], .35, 2.5), .9)
buf = buf[:int(DUR * SR)]
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), buf, SR, subtype='PCM_24')
print('mix', round(len(buf) / SR, 2), 's')
