# Sound for the acting test. Everything is synthesized from the cue list (events_move.json):
# dusk bed, whistled tune + pizzicato walk on the steps, footsteps, paper rustle, lantern creaks,
# tension riser over the carving, shock stab, hop/landing, metal + glass clank, comic run music,
# running steps fading into the distance, the flame going out, crickets to the end.
import json, os, sys
import numpy as np, soundfile as sf, soxr
LIB = os.environ.get('LIB', os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, t_, noise, brown, lp, hp, bp, env_exp, norm, whoosh, thump, pop, creak, heartbeat, compress, limit, add

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('OUT', os.path.join(HERE, 'out'))
ev = json.load(open(os.path.join(OUT, 'events_move.json')))
DUR = ev['dur']; E = ev['ev']
at = lambda k: next(e['t'] for e in E if e['type'] == k)
N = int(DUR * SR) + SR
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); mus = np.zeros((N, 2)); rng = np.random.default_rng(7)
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)

def fade(x, a=.02, b=.02):
    x = x.copy(); na, nb = int(a * SR), int(b * SR)
    if na: x[:na] *= np.linspace(0, 1, na)
    if nb: x[-nb:] *= np.linspace(1, 0, nb)
    return x

def pluck(f, d=.5, bright=1.0):
    tt = t_(d); x = sum(np.sin(2 * np.pi * f * h * tt) * (bright / h ** 1.6) * np.exp(-tt * (6 + h * 3)) for h in range(1, 6))
    return x * np.minimum(1, tt / .003)

# ---------- bed: dusk wind, faint sea, crickets ----------
add(bed, fade(lp(brown(DUR + .5), 700) * .28, .5, .8), 0, 1, -.2)
add(bed, fade(bp(noise(DUR + .5), 200, 1200) * (.6 + .4 * np.sin(2 * np.pi * .3 * t_(DUR + .5))) * .07, .5, .8), 0, 1, -.7)
cr = np.zeros(int((DUR + .5) * SR))
for k in range(int(DUR * 2.6)):
    s0 = int((k / 2.6 + rng.random() * .12) * SR); ct = t_(.1)
    if s0 + len(ct) < len(cr): cr[s0:s0 + len(ct)] += np.sin(2 * np.pi * 4500 * ct) * (np.sin(2 * np.pi * 50 * ct) > 0) * np.sin(np.pi * ct / .1)
add(bed, fade(cr * .025, 1.0, .8), 0, 1, .5)

# ---------- walk: pizzicato on the steps (the narrator carries the melody line) ----------
steps = [e['t'] for e in E if e['type'] == 'step']
for i, s in enumerate(steps):
    add(mus, pluck(mtof([43, 50, 47, 50][i % 4]), .45), s, .5, -.1)
    add(mus, pluck(mtof([55, 62, 59, 62][i % 4]), .3, .6), s + .25, .25, .1)
    # footstep: dirt crunch + soft heel
    d = .12; add(buf, (lp(hp(noise(d), 300), 2200) * env_exp(d, .025) + np.sin(2 * np.pi * 90 * t_(d)) * env_exp(d, .02) * .6) * .35, s, 1, (-1) ** i * .15)

# ---------- notice ----------
add(buf, fade(bp(noise(.35), 2000, 7000) * (rng.random(int(.35 * SR)) > .6) * .25, .01, .1), at('rustle'), 1)   # paper rustle
for e in E:
    if e['type'] == 'creak': add(buf, creak(.18), e['t'], 1, .3)
    if e['type'] == 'pop': add(buf, pop(.1), e['t'], 1)

# ---------- riser over the carving (stops dead on the shock) ----------
r0, hit = at('riser'), at('hit'); d = hit - r0; tt = t_(d)
cres = (tt / d) ** 2
drone = (np.sin(2 * np.pi * 55 * tt) + .7 * np.sin(2 * np.pi * 58.27 * tt)) * (.4 + .6 * cres)
trem = sum(np.sin(2 * np.pi * f * tt) for f in (660, 698.5, 932.3)) * (.5 + .5 * np.sin(2 * np.pi * (6 + 10 * tt / d) * tt)) * cres
add(mus, fade(drone * .22 + trem * .05, .3, .005), r0, 1)
for hb in (r0 + .55, r0 + 1.15): add(buf, heartbeat(.5), hb, 1)

# ---------- unease while he looks around: slow low pulse ----------
u0 = at('unease'); d = hit - u0; tt = t_(d)
pulse = np.sin(2 * np.pi * 41 * tt) * (.5 + .5 * np.sin(2 * np.pi * 1.6 * tt)) ** 4 * (.5 + .5 * tt / d)
add(mus, fade(pulse * .35 + np.sin(2 * np.pi * 82.4 * tt) * .05 * tt / d, .3, .01), u0, 1)

# ---------- shock: stab + hop + landing ----------
tt = t_(1.4)
stab = sum(np.sign(np.sin(2 * np.pi * mtof(m) * tt)) * .25 + np.sin(2 * np.pi * mtof(m) * tt) for m in (50, 53, 56, 62, 65)) * np.exp(-tt * 3.2)
add(mus, lp(stab, 3000) * .16 + lp(noise(1.4), 900) * np.exp(-tt * 8) * .2, hit, 1)
add(buf, thump(1, 42), hit, .8)
add(buf, whoosh(.32, .45), at('whoosh'), 1, -.2)
add(buf, thump(.6, 70), at('land'), 1); add(buf, lp(noise(.15), 3000) * env_exp(.15, .02) * .3, at('land'), 1)

# ---------- lantern hits the ground: metal + glass ----------
def clank(v):
    d = .9; tt = t_(d)
    x = sum(np.sin(2 * np.pi * f * tt) * a * np.exp(-tt * k) for f, a, k in ((523, 1, 6), (1427, .7, 9), (2690, .5, 12), (4100, .35, 16), (6230, .2, 22)))
    x += hp(noise(d), 3000) * np.exp(-tt * 40) * .8
    gl = np.zeros(len(tt))
    for j in range(6):
        s0 = int((.01 + rng.random() * .12) * SR); g = t_(.15); f = 5000 + rng.random() * 4000
        gl[s0:s0 + len(g)] += np.sin(2 * np.pi * f * g) * np.exp(-g * 40)
    return norm(x + gl * .5) * v
add(buf, clank(.45), at('clank'), 1, .2); add(buf, clank(.2), at('clank2'), 1, .25)

# ---------- run: comic descending pizzicato + fast steps fading away ----------
r0, fo = at('runmusic'), at('flameout')
for i in range(int((fo - r0) * 8)):
    m = [74, 72, 71, 69, 67, 66, 64, 62][i % 8] - 12 * (i // 8 % 2)
    add(mus, pluck(mtof(m), .2, 1.2), r0 + i / 8, .3 * (1 - .4 * i / ((fo - r0) * 8)), .1 * (-1) ** i)
for e in E:
    if e['type'] != 'runstep': continue
    g = max(.08, 1 - (e['t'] - r0) / 2.6); d = .08
    add(buf, lp(hp(noise(d), 400), 2600 * g + 400) * env_exp(d, .015) * .35 * g, e['t'], 1, -.3)
# the flame gutters and goes out
d = .45; tt = t_(d)
add(buf, lp(noise(d), 1500) * np.exp(-tt * 6) * (1 + np.sin(2 * np.pi * 30 * tt)) * .18, fo, 1, .2)

# ---------- narration: warm, close, a little room; music + bed ducked under it ----------
duck = np.ones(N)
for e in E:
    if e['type'] != 'narr': continue
    x, sr = sf.read(os.path.join(HERE, 'voice_n', e['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR)
    x = x + .25 * lp(x, 220) - .1 * hp(x, 7000)                       # a little chest, less fizz
    room = np.convolve(x, np.exp(-np.arange(int(.3 * SR)) / (.05 * SR)) * (rng.random(int(.3 * SR)) - .5), 'full')[:len(x)]
    x = compress(norm(x + .02 * room) * .9, .3, 2.5)
    add(buf, norm(x) * .9, e['t'], 1)
    a, b = int(e['t'] * SR), int((e['t'] + len(x) / SR) * SR); duck[a:b] = .42
duck = np.convolve(duck, np.ones(2400) / 2400, 'same')[:, None]
buf += bed * duck + mus * duck
# fade out the very end with the picture
n0 = int((DUR - .55) * SR); buf[n0:int(DUR * SR)] *= np.linspace(1, .25, int(DUR * SR) - n0)[:, None]
for c in range(2): buf[:, c] = limit(compress(buf[:, c], .35, 2.5), .9)
buf = buf[:int(DUR * SR)]
sf.write(os.path.join(OUT, 'mix_move.wav'), buf, SR, subtype='PCM_24')
print('mix', round(len(buf) / SR, 2), 's')
