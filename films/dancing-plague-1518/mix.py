# Sound for The Dancing Plague of 1518. Everything synthesized from the cue list (events.json) plus the narration:
# church bell, a warm town afternoon, her clogs on the cobbles (and nothing else: "no music"), a time-lapse rush,
# pops as neighbours join, the crowd's murmur and hundreds of clogs, a comic sting, three hammer blows,
# a tabor-and-pipe jig that stops like a dropped record, a body thud, wind and birds on the hill, a far bell,
# a dusk hush, a low drone, one last drumbeat and a torch guttering out.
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
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); mus = np.zeros((N, 2)); rng = np.random.default_rng(1518)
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
def footstep(v=1.0):
    d = .1; tt = t_(d); return norm(lp(hp(noise(d), 250), 3000) * np.exp(-tt * 45) + np.sin(2 * np.pi * 110 * tt) * np.exp(-tt * 35) * .5) * v
def knock(v=1.0, f=160):
    d = .3; tt = t_(d); return norm(np.sin(2 * np.pi * f * tt) * np.exp(-tt * 18) + bp(noise(d), 300, 2500) * np.exp(-tt * 40) * .9) * v
def tabor(v=1.0):
    d = .45; tt = t_(d)
    x = np.sin(2 * np.pi * (95 + 40 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 9) + bp(noise(d), 1500, 6000) * np.exp(-tt * 14) * .35   # skin + snare rope
    return norm(x) * v
def pipe(f, d, v=1.0):
    tt = t_(d); vib = 1 + .006 * np.sin(2 * np.pi * 5.5 * tt) * np.minimum(1, tt / .12)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    x = np.sin(ph) + .28 * np.sin(2 * ph) + .12 * np.sin(3 * ph) + bp(noise(d), f * .8, f * 3.5) * .06
    env = np.minimum(1, tt / .015) * np.minimum(1, (d - tt) / .03)
    return x * env * v
def murmur(d, v=1.0):
    # many voices far off: formant-ish bands, slowly breathing in level
    x = np.zeros(seg(d))
    for lo, hi, r in ((250, 700, .7), (600, 1400, .5), (1500, 2800, .25)):
        x += bp(noise(d), lo, hi) * r * (.6 + .4 * np.sin(2 * np.pi * (.3 + rng.random() * .5) * t_(d) + rng.random() * 6))
    return x * v

# ---------- 1: bell, a warm town afternoon (birds, distant voices) up to the "no music" beat ----------
for k, e in enumerate(allt('bell')): add(buf, verb(bell(.38, 196 if k == 0 else 174.6), 2.5, .4), e['t'], 1, -.2)
day = [(0, V['l2'] + .1), (V['l4'] - .1, V['l5'] + .3)]
for a, b in day:
    d = b - a + 1; x = lp(brown(d), 500) * .22 + murmur(d, .02)
    add(bed, fade(x, .4, 1.0), a, 1, 0)
    for k in range(int(d * 1.6)):   # swifts and sparrows
        s = a + rng.random() * d; cd = .05 + rng.random() * .08; tt = t_(cd); f0 = 3200 + rng.random() * 2500
        add(bed, np.sin(2 * np.pi * (f0 + 800 * np.sin(2 * np.pi * 30 * tt)) * tt) * np.sin(np.pi * tt / cd) * .025, s, 1, rng.random() * 1.6 - .8)
add(buf, creak(.35), at('door'), 1, -.2); add(buf, knock(.3, 120), at('door') + .42, 1, -.2)
for i, e in enumerate(allt('step')): add(buf, footstep(.3), e['t'], 1, -.2 + .05 * (-1) ** i)
# her clogs: the only sound under "No music. No party." (a dry little room of cobbled walls)
for i, e in enumerate(allt('clog')):
    lone = V['l2'] - .3 < e['t'] < V['l3']
    add(buf, verb(clog((.55 if lone else .35) * e.get('vol', 1), 1 + .06 * (i % 3)), .5, .35 if lone else .15), e['t'], 1, -.15 + .1 * (-1) ** i)
# a playful pizzicato as soon as she dances, cut dead for "No music."
d0 = [e['t'] for e in allt('clog')][0]
for i in range(int((V['l2'] - d0) * 4.4)):
    m = [62, 66, 69, 66, 64, 67, 71, 67][i % 8]
    add(mus, pluck(mtof(m), .35), d0 + i / 4.4, .35, .2 * (-1) ** i)

# ---------- 3: time-lapse ----------
tl = at('timelapse'); d = V['l4'] - .35 - tl
add(buf, whoosh(.5, .5), at('whoosh'), 1)
tt = t_(d); sw = np.sin(2 * np.pi * np.cumsum(180 + 600 * (tt / d)) / SR) * .05
ticks = np.zeros(seg(d))
for k in range(int(d * 14)): s0 = seg(k / 14); ticks[s0:s0 + seg(.012)] += hp(noise(.012), 3000) * (.5 if k % 2 else .8)
add(buf, fade(sw + ticks * .12 + bp(noise(d), 400, 3000) * .04 * np.sin(np.pi * tt / d), .1, .2), tl, 1)
for k, f0 in enumerate((196, 174.6)): add(buf, verb(bell(.12, f0 * 2), 1.0, .3), tl + .7 + k * 1.4, 1, .4)

# ---------- 4: neighbours join: pops on each, a bouncier pizzicato that grows ----------
for e in allt('pop'): add(buf, pop(.45), e['t'], 1, .1)
j0 = at('pop', 0)
for i in range(int((V['l5'] - j0) * 4.8)):
    m = [62, 69, 66, 69, 64, 71, 67, 71][i % 8] + (12 if i > 12 else 0) * (i % 2)
    add(mus, pluck(mtof(m), .3, 1.1), j0 + i / 4.8, .4, .25 * (-1) ** i)
    if i % 2 == 0: add(mus, pluck(mtof(m - 24), .5, .7), j0 + i / 4.8, .45)

# ---------- 5-10: the crowd at night: murmur, hundreds of clogs, laughter; crickets and torch crackle ----------
c0 = at('crowd'); cd = allt('crowd')[0]['dur']
add(bed, fade(murmur(cd, .09) + lp(brown(cd), 300) * .15, .8, 1.2), c0, 1)
for k in range(int(cd * 22)):   # the floor of clogs, thinning out as they tire after "It did not go well"
    s = c0 + rng.random() * cd
    add(bed, clog(.09 * rng.random() + .03, .85 + rng.random() * .3), s, 1, rng.random() * 1.8 - .9)
for k in range(10):
    s = c0 + rng.random() * (cd - 1); lt = t_(.5); f0 = 260 + rng.random() * 200
    add(bed, bp(np.sin(2 * np.pi * f0 * lt) * (np.sin(2 * np.pi * 7 * lt) > 0), 300, 2500) * np.sin(np.pi * lt / .5) * .025, s, 1, rng.random() - .5)
n0, n1 = V['l5'], V['l11'] - .2; d = n1 - n0
cr = np.zeros(seg(d + .5))
for k in range(int(d * 2.4)):
    s0 = seg(k / 2.4 + rng.random() * .1); ct = t_(.09)
    if s0 + len(ct) < len(cr): cr[s0:s0 + len(ct)] += np.sin(2 * np.pi * 4700 * ct) * (np.sin(2 * np.pi * 45 * ct) > 0) * np.sin(np.pi * ct / .09)
crack = np.zeros(seg(d + .5))
for k in range(int(d * 9)): s0 = seg(rng.random() * d); crack[s0:s0 + seg(.006)] += hp(noise(.006), 2500) * rng.random()
add(bed, fade(cr * .018 + crack * .12 + lp(noise(d + .5), 900) * .03, 1.0, .5), n0, 1, .3)
# the tired crowd after the music stops: the clog floor goes slack, breathing, shuffling
s9 = at('recordstop')
for k in range(int((V['l11'] - s9) * 6)):
    s = s9 + .3 + rng.random() * (V['l11'] - s9 - .6); add(bed, footstep(.05 + .04 * rng.random()), s, 1, rng.random() * 1.6 - .8)

# ---------- 7: comic sting on "More dancing." ----------
tt = t_(1.1)
st = sum((np.sin(2 * np.pi * mtof(m) * tt) + .3 * np.sign(np.sin(2 * np.pi * mtof(m) * tt))) * np.exp(-tt * 3.5) * (tt > dl) for m, dl in ((60, 0), (64, .07), (67, .14), (72, .21)))
add(mus, lp(st, 3500) * .14, at('sting') - .03, 1.4)
add(buf, pop(.35), at('sting'), 1, -.1)

# ---------- 8: hammer, then tabor and pipe ----------
for e in allt('hammer'): add(buf, verb(knock(.6, 140), .6, .3), e['t'], 1, .3); add(buf, thump(.4, 60), e['t'], 1, .3)
m0 = at('music'); md = allt('music')[0]['dur']; eighth = 1 / 2.2 / 3
# a jig in D (6/8): the pipe tune, the tabor on the beat with a lighter tap on the last eighth
tune = [74, 76, 78, 76, 74, 71, 69, 71, 74, 74, 71, 69, 74, 76, 78, 79, 78, 76, 74, 76, 74, 71, 69, 71]
for i in range(int(md / eighth) + 1):
    s = m0 + i * eighth
    if s > m0 + md: break
    m = tune[i % len(tune)]; long = (i % 3 == 0) and (i % 6 == 3)
    add(mus, pipe(mtof(m), eighth * (1.9 if long else .95), .13), s, 1, .25)
    if i % 3 == 0: add(mus, tabor(.38 if i % 6 == 0 else .3), s, 1, -.25)
    elif i % 3 == 2: add(mus, tabor(.12), s, 1, -.25)
    if i % 6 == 0: add(mus, pluck(mtof(50 if (i // 6) % 2 == 0 else 45), .6, .6) * .5, s, 1)
# the record stops: a tape slow-down of a held note, then nothing
d = .45; tt = t_(d); fq = mtof(74) * (1 - tt / d * .85)
x = np.sin(2 * np.pi * np.cumsum(fq) / SR) * (1 - tt / d) ** 1.5
add(mus, x * .16 + tabor(.2)[:seg(d)] * np.linspace(1, 0, seg(d)) * 0, s9, 1)
add(buf, lp(noise(.25), 800) * env_exp(.25, .05) * .12, s9 + .35, 1)

# ---------- 10: a body hits the cobbles ----------
add(buf, thump(.9, 55), at('thud'), 1, -.3); add(buf, lp(noise(.3), 1200) * env_exp(.3, .06) * .3, at('thud'), 1, -.3)
# a low, serious tone under "Some say a few never got up"
a, b = at('thud'), V['l11'] - .1; d = b - a; tt = t_(d)
add(mus, fade((np.sin(2 * np.pi * 73.4 * tt) + .5 * np.sin(2 * np.pi * 110 * tt) + .25 * np.sin(2 * np.pi * 87.3 * tt)) * .06 * np.minimum(1, tt / 1.5), .5, .4), a, 1)

# ---------- 11: dawn on the hill ----------
a = at('amb_hill'); d = allt('amb_hill')[0]['dur'] + .4; tt = t_(d)
add(bed, fade(bp(noise(d), 150, 900) * (.6 + .4 * np.sin(2 * np.pi * .12 * tt)) * .12 + lp(brown(d), 400) * .12, .6, .6), a, 1, -.3)
for k in range(int(d * 2.2)):   # blackbird / robin phrases
    s = a + rng.random() * (d - .5); ph = rng.integers(3, 7)
    for j in range(ph):
        cd = .06 + rng.random() * .1; ct = t_(cd); f0 = 2200 + rng.random() * 1800
        add(bed, np.sin(2 * np.pi * (f0 + 600 * np.sin(2 * np.pi * (8 + rng.random() * 20) * ct)) * ct) * np.sin(np.pi * ct / cd) * .03, s + j * .11, 1, rng.random() - .5)
for i, e in enumerate(allt('step')): pass
# a gentle warm chord for the red shoes, then the far chapel bell as it stops
tt = t_(4.5)
pad = sum(np.sin(2 * np.pi * mtof(m) * tt) * .3 for m in (62, 66, 69, 74)) * np.minimum(1, tt / 1.2) * np.minimum(1, (4.5 - tt) / 1.5)
add(mus, lp(pad, 2500) * .09, V['l11'] + 3.0, 1)
add(buf, verb(lp(bell(.22, 330), 2500), 2.5, .5), at('bell_far'), 1, .3)

# ---------- 12: dusk, empty square: wind, a far dog, a cold drone starting ----------
a = at('amb_dusk'); d = allt('amb_dusk')[0]['dur'] + .5; tt = t_(d)
add(bed, fade(bp(noise(d), 120, 700) * (.5 + .5 * np.sin(2 * np.pi * .2 * tt)) * .14, .4, .6), a, 1, .2)
for s in (a + 1.1, a + 1.5): bk = t_(.18); add(bed, bp(np.sign(np.sin(2 * np.pi * 380 * bk)) * np.exp(-bk * 14), 300, 1500) * .025, s, 1, -.8)
# ---------- 13: the drone deepens; torch crackle; the last drumbeat; the torch gutters out ----------
a = V['l12']; b = DUR; d = b - a; tt = t_(d)
dr = (np.sin(2 * np.pi * 55 * tt) + .7 * np.sin(2 * np.pi * 58.27 * tt) + .3 * np.sin(2 * np.pi * 82.4 * tt)) * (.3 + .7 * np.minimum(1, tt / d * 1.4))
add(mus, fade(dr * .09, 1.5, 1.0), a, 1)
a = at('amb_torch'); d = allt('amb_torch')[0]['dur']
crack = np.zeros(seg(d))
for k in range(int(d * 14)): s0 = seg(rng.random() * (d - .01)); crack[s0:s0 + seg(.006)] += hp(noise(.006), 2000) * rng.random()
add(bed, fade(crack * .25 + lp(noise(d), 600) * .06, .5, .1), a, 1, .3)
add(buf, verb(tabor(.9), 3.0, .7), at('drum'), 1)
add(buf, thump(.7, 45), at('drum'), 1)
g = at('gutter'); d = .7; tt = t_(d)
add(buf, lp(noise(d), 1500) * np.exp(-tt * 4) * (1 + np.sin(2 * np.pi * 26 * tt)) * .2 + hp(noise(d), 3000) * np.exp(-tt * 9) * .05, g, 1, .2)

# ---------- narration: warm, close, a little room; beds and music ducked under it ----------
duck = np.ones(N)
for e in allt('voice'):
    x, sr = sf.read(os.path.join(HERE, 'voice', e['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR)
    x = x + .25 * lp(x, 220) - .1 * hp(x, 7000)
    room = fftconvolve(x, np.exp(-np.arange(seg(.3)) / (.05 * SR)) * (rng.random(seg(.3)) - .5), 'full')[:len(x)]
    x = compress(norm(x + .02 * room) * .9, .3, 2.5)
    add(buf, norm(x) * .9, e['t'], 1)
    a, b = int(e['t'] * SR), int((e['t'] + len(x) / SR) * SR); duck[a:b] = .45
duck = fftconvolve(duck, np.ones(2400) / 2400, 'same')[:, None]
buf += bed * duck + mus * duck
n0 = int((DUR - 1.0) * SR); buf[n0:int(DUR * SR)] *= np.linspace(1, 0, int(DUR * SR) - n0)[:, None]
for c in range(2): buf[:, c] = limit(compress(buf[:, c], .35, 2.5), .9)
buf = buf[:int(DUR * SR)]
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), buf, SR, subtype='PCM_24')
print('mix', round(len(buf) / SR, 2), 's')
