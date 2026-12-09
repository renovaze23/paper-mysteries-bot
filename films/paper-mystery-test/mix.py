# Sound for the 3 s tester: day bed (wind, sea, birds, warm pad) -> whoosh + low hit on the cut ->
# night bed (cold wind, crickets, lantern flame + creak, low drone) -> dissonant sting on "NOBODY".
# Voice on top, beds ducked under it.
import json, os, sys
import numpy as np, soundfile as sf, soxr
LIB = os.environ.get('LIB', os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, t_, noise, brown, lp, hp, bp, env_exp, norm, whoosh, thump, rumble, pop, creak, compress, limit, add

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
DUR = ev['dur']; E = ev['ev']
CUT = next(e['t'] for e in E if e['type'] == 'hit')
N = int(DUR * SR) + SR // 2
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); rng = np.random.default_rng(3)

def fade(x, a=.02, b=.02):
    x = x.copy(); na, nb = int(a * SR), int(b * SR)
    if na: x[:na] *= np.linspace(0, 1, na)
    if nb: x[-nb:] *= np.linspace(1, 0, nb)
    return x

# ---- day (0 -> CUT) ----
d = CUT + .02
wind = lp(brown(d), 500) * .35
sea = bp(noise(d), 200, 1400) * (.55 + .45 * np.sin(2 * np.pi * .35 * t_(d) + 1)) * .12
add(bed, fade(wind, .3, .03), 0, 1, -.2); add(bed, fade(sea, .3, .03), 0, 1, -.6)
for k in range(5):  # birds: short rising chirps
    at = .2 + k * .27 + rng.random() * .08; dd = .07 + rng.random() * .05; tt = t_(dd)
    f = 3200 + 1600 * tt / dd + 300 * np.sin(2 * np.pi * 40 * tt)
    ch = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / dd) ** 2
    add(bed, ch, at, .08, .5 if k % 2 else .3)
tt = t_(d)  # warm pad: D major, soft
pad = sum(np.sin(2 * np.pi * f * tt) * a for f, a in [(146.8, .5), (220, .35), (293.7, .3), (370, .2)])
add(bed, fade(pad * .09, .25, .05), 0, 1)

# ---- the cut ----
w = next(e['t'] for e in E if e['type'] == 'whoosh')
add(buf, whoosh(CUT - w + .05, .5), w, 1)
add(buf, thump(1, 48), CUT, .95); add(buf, rumble(1.2, .5), CUT, 1)
add(buf, lp(noise(.25), 2500) * env_exp(.25, .03), CUT, .25)   # paper slap on the hit

# ---- night (CUT -> end) ----
d = DUR - CUT + .4; tt = t_(d)
cold = hp(lp(brown(d), 900), 120) * (.7 + .3 * np.sin(2 * np.pi * .6 * tt)) * .4
add(bed, fade(cold, .15, .3), CUT, 1, .3)
cr = np.zeros(len(tt))
for k in range(int(d * 3.2)):                                   # crickets: trills at ~4.6 kHz
    s0 = int((k / 3.2 + rng.random() * .1) * SR); n = int(.09 * SR)
    if s0 + n < len(cr): ct = t_(.09); cr[s0:s0 + n] += np.sin(2 * np.pi * 4600 * ct) * (np.sin(2 * np.pi * 55 * ct) > 0) * np.sin(np.pi * ct / .09)
add(bed, fade(cr * .035, .2, .3), CUT, 1, -.5)
flame = bp(noise(d), 300, 3000) * (rng.random(len(tt)) > .9993).astype(float)
flame = lp(np.convolve(flame, np.exp(-np.arange(400) / 60), 'same'), 4000)
add(bed, fade(norm(flame) * .12 + lp(noise(d), 180) * .05, .1, .3), CUT, 1, .2)
add(buf, creak(.25), CUT + .08, 1, .25); add(buf, creak(.18), CUT + .55, 1, .25)
drone = (np.sin(2 * np.pi * 55 * tt) + .6 * np.sin(2 * np.pi * 58.3 * tt) + .3 * np.sin(2 * np.pi * 110.5 * tt)) * np.minimum(1, tt / .5)
add(buf, fade(drone * .12, .05, .3), CUT, 1)

# sting on the reveal: dissonant high cluster with vibrato + low boom
s = next(e['t'] for e in E if e['type'] == 'sting'); d2 = DUR - s + .4; t2 = t_(d2)
cl = sum(np.sin(2 * np.pi * f * t2 * (1 + .004 * np.sin(2 * np.pi * 5.5 * t2))) for f in (880, 932.3, 1318.5, 1396.9))
add(buf, fade(cl * np.minimum(1, t2 / .04) * np.exp(-t2 * .8) * .05, .0, .2), s, 1)
add(buf, thump(1, 40), s, .6)

# caption pops: soft paper ticks
for e in E:
    if e['type'] == 'pop': add(buf, pop(.12), e['t'], 1)

# ---- voice, with bed ducked underneath ----
duck = np.ones(N)
for e in E:
    if e['type'] != 'voice': continue
    x, sr = sf.read(os.path.join(HERE, 'voice', e['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    x = x + .15 * np.convolve(x, np.exp(-np.arange(int(.25 * SR)) / (.06 * SR)) * (rng.random(int(.25 * SR)) - .5), 'full')[:len(x)] * .3   # small room
    add(buf, norm(x) * .9, e['t'], 1)
    a, b = int(e['t'] * SR), int((e['t'] + len(x) / SR) * SR); duck[a:b] = .45
duck = np.convolve(duck, np.ones(2400) / 2400, 'same')
buf += bed * duck[:, None]

for c in range(2): buf[:, c] = limit(compress(buf[:, c], .35, 2.5), .9)
buf = buf[:int(DUR * SR)]
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), buf, SR, subtype='PCM_24')
print('mix', round(len(buf) / SR, 2), 's')
