# Sound for The Devil's Footprints (Devon, 1855). Cue list from events.json plus the narration.
# Score on sampled instruments (VSCO2 CE strings, brass, harp, glockenspiel; Salamander piano; VCSL percussion), in E minor
# built on the tritone E-Bb (the "devil's interval"): a cold night drone, a tiptoeing pizzicato trail theme, a rise over the
# wall, a dark brass stab on "Satan", a hunting pulse, a sneaky study, a thaw that empties out, and a sting on "go".
# Snow, wind, the wood, the hounds, the study, the drips and the rest are synthesized.
import json, os, sys
import numpy as np, soundfile as sf, soxr
from scipy.signal import fftconvolve
LIB = os.environ.get('LIB', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, t_, noise, brown, lp, hp, bp, env_exp, norm, whoosh, thump, pop, click, ding, heartbeat, compress, limit, add
from sfx import clack, crash as wcrash
import sampler as S

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
DUR = ev['dur']; E = ev['ev']
allt = lambda k: [e for e in E if e['type'] == k]
at = lambda k, n=0: allt(k)[n]['t']
N = int(DUR * SR) + SR
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); mus = np.zeros((N, 2)); rng = np.random.default_rng(1855)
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
    r = x[::-1]   # the same texture played backwards: decorrelated, no comb filter, and no wrap-around seam (np.roll left one .437 s in)
    return np.stack([x, (1 - w) * x + w * r], 1)
def slow(d, rate, depth=.5):   # a slow random swell, 0..1
    n = max(4, int(d * rate) + 3); pts = rng.random(n); xs = np.linspace(0, d, n)
    return 1 - depth + depth * np.interp(t_(d), xs, pts)

# ---------- synthesized sounds ----------
inword = lambda t, pad=.06: any(V[l] + w['t0'] - pad < t < V[l] + w['t1'] for l in V for w in W[l]['words'])
def wind(d, v=1.0, trees=0.0):
    """cold wind: band noise breathing slowly; with trees, a higher airy rush through bare branches"""
    g = slow(d, .5, .7); x = bp(noise(d), 150, 900) * g + bp(noise(d), 700, 2600) * g ** 2 * .25
    if trees: x += bp(noise(d), 1800, 6000) * slow(d, .8, .8) ** 2 * .3 * trees
    return x * v
def hush(d, v=1.0):   # the hush of a snowy night: very soft, very dark
    return lp(brown(d), 300) * .5 * v + lp(noise(d), 1200) * .04 * v
def crunch(v=1.0):
    """a hoof pressing into fresh snow: a soft, short, granular squeak-crunch with no sharp edge"""
    d = .14; tt = t_(d); gr = lp(np.abs(noise(d)), 300); gr /= gr.max() + 1e-9
    x = bp(noise(d), 350, 2600) * gr * np.minimum(1, tt / .012) * np.exp(-tt * 28)
    return lp(x, 2800) * v
def snowtex(times, d, v=1.0):
    """many prints landing fast: a smooth crunching texture whose loudness follows how densely they land (no per-print pulses)"""
    n = seg(d); imp = np.zeros(n)
    for t in times:
        k = seg(t)
        if 0 <= k < n: imp[k] += 1
    w = np.hanning(seg(.45)); den = np.convolve(imp, w / w.sum(), 'same') * .45; den = np.clip(den / 3.0, 0, 1) ** .7
    x = lp(bp(noise(d), 300, 2400), 2600)   # plain band noise: a grain envelope here flutters at 4-20 Hz under the words
    return x * den * v
def creakdoor(v=1.0):
    """a cottage door: a smooth rising hinge groan and a soft knock against the wall"""
    d = 1.0; tt = t_(d); f = 230 + 180 * (tt / d) ** .7; ph = np.cumsum(f) / SR
    x = sum(np.sin(2 * np.pi * ph * h) / h ** 1.5 for h in range(1, 6)); x = lp(bp(x, 180, 1500), 1300) * np.sin(np.pi * np.clip(tt / .8, 0, 1)) ** 1.5 * (tt < .8)
    return (x * .5 + fit(np.pad(fit(thump(.5, 110), .2), (seg(.82), 0)), d)) * v
def chirp(v=1.0):   # a robin at dawn: two or three quick falling whistles
    out = []
    for k in range(2 + int(rng.random() * 2)):
        d = .07 + rng.random() * .05; tt = t_(d); f = (3600 + rng.random() * 900) * (1 - .35 * tt / d) * (1 + .03 * np.sin(2 * np.pi * 60 * tt))
        out += [np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** 2, np.zeros(seg(.04 + rng.random() * .05))]
    return np.concatenate(out) * v
def owl(v=1.0):   # a tawny owl far off in the wood: "hoo... hoo-hoo"
    out = []
    for d, f0, gap in ((.38, 440, .25), (.16, 420, .08), (.5, 410, .0)):
        tt = t_(d); f = f0 * (1 + .04 * np.sin(np.pi * tt / d)) * (1 + .01 * np.sin(2 * np.pi * 6 * tt))
        out += [(np.sin(2 * np.pi * np.cumsum(f) / SR) + .12 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * tt / d) ** 1.2, np.zeros(seg(gap))]
    return lp(np.concatenate(out), 1500) * v
def sniff(v=1.0, n=3):   # a hound's quick sniffs: short soft breaths
    out = []
    for k in range(n):
        d = .07; tt = t_(d); out += [bp(noise(d), 1200, 4500) * np.sin(np.pi * tt / d) ** 2, np.zeros(seg(.06))]
    return lp(np.concatenate(out), 4000) * v
def yelp(v=1.0):   # a frightened dog's yelp off in the trees: a pitched whine that jumps up and falls
    d = .28; tt = t_(d); f = 700 * (1 + .9 * np.exp(-((tt - .07) / .06) ** 2)) * (1 - .35 * tt / d)
    ph = np.cumsum(f) / SR; x = sum(np.sin(2 * np.pi * ph * h) * a for h, a in ((1, 1), (2, .5), (3, .25), (4, .12)))
    return lp(bp(x, 500, 4000), 3500) * np.minimum(1, tt / .015) * np.exp(-tt * 5) * v
def rush(d, v=1.0):   # bodies bolting through snow: a soft low rush, no footfall pulses
    tt = t_(d); return lp(brown(d), 500) * np.sin(np.pi * tt / d) ** .8 * .6 * v + lp(bp(noise(d), 400, 2000), 2000) * np.sin(np.pi * tt / d) ** 2 * .25 * v
def hollow(d, v=1.0):   # air moving in a narrow iron pipe: dull resonant modes, breathing
    tt = t_(d); x = sum(bp(noise(d), f * .96, f * 1.04) * a for f, a in ((160, 1), (480, .5), (800, .2)))
    return lp(x, 1200) * slow(d, 1.2, .6) * np.sin(np.pi * tt / d) ** .6 * v
def river(d, v=1.0):   # a wide slow river: a soft low wash and a gentle lap
    return (lp(brown(d), 350) * .6 + bp(noise(d), 400, 2000) * slow(d, .9, .8) * .25) * v
def pen(d, v=1.0):   # a nib drawn along paper: a smooth hiss, no rhythmic scratching
    tt = t_(d); return lp(bp(noise(d), 1500, 5000), 5000) * np.sin(np.pi * tt / d) ** .6 * slow(d, 3, .3) * v
def bloop(v=1.0, f0=500, up=True):   # a thought-bubble appearing (up) or popping
    d = .16; tt = t_(d); f = f0 * (1 + (1.2 if up else -.5) * tt / d); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** 1.5
    return x * v
def boing(v=1.0):   # a cartoon kangaroo hop: a springy pitch wobble
    d = .32; tt = t_(d); f = 180 * (1 + .6 * tt / d) * (1 + .12 * np.sin(2 * np.pi * 14 * tt) * np.exp(-tt * 6))
    return lp(np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(f) / SR), 1500) * np.minimum(1, tt / .01) * np.exp(-tt * 7) * v
def slapc(v=1.0):   # a paper card slapped down
    return fit(thump(.8, 100), .25) * .6 + lp(noise(.25), 2500) * env_exp(.25, .03) * .4 * v
def drip(v=1.0):   # one meltwater drop into a puddle: a soft rising plip
    pd = .09; pt = t_(pd); return np.sin(2 * np.pi * np.cumsum(650 * (1 + 1.4 * pt / pd)) / SR) * np.sin(np.pi * pt / pd) ** 2 * v
def trickle(d, v=1.0):   # meltwater running off eaves: a soft continuous babble
    return lp(bp(noise(d), 600, 3000), 3000) * slow(d, 2.5, .4) * .3 * v
def roomtone(d, v=1.0):   # a candlelit study: a low warm room tone with the faint breath of a fire
    return (lp(brown(d), 200) * .5 + lp(bp(noise(d), 200, 1200), 1200) * slow(d, 1.5, .6) * .2) * v

# ---------- the score (E minor; the tritone E-Bb is the devil's motif) ----------
sc = []
cut1 = at('cut'); dawn1 = at('dawn'); roof = wend('l1', 'rooftops')
# the hook: a cold low drone; high tremolo rubbing a semitone; a glockenspiel tritone motif like a cracked music box
sc += [(0, 'contrabass', 'E1', cut1 + .3, .5, 0), (0, 'cellos', 'E2', cut1 + .3, .4, -.25), (0, 'gong2', None, 4, .3, 0), (0, 'timpani', 'E2', 2, .6, 0)]
sc += [(.1, 'violins_trem', 'B5', cut1, .13, .3), (.8, 'violins_trem', 'C6', cut1 - .7, .1, -.3)]
for i, p in enumerate(['E6', 'Bb5', 'B5', 'E6', 'Bb5']): sc.append((.15 + i * .62, 'glockenspiel', p, .9, .2 - .02 * i, .25 - .12 * (i % 2)))
sc += [(roof, 'tubular_bells', 'E4', 2.5, .45, .2), (roof, 'contrabass_pizz', 'E1', 1, .65, 0), (roof, 'harp', 'Bb2', 1.6, .4, -.1)]
# dawn and the trail theme: a tiptoeing pizzicato, one step every .42 s, the melody leaning on the flat fifth
hit1 = at('hit'); s5 = allt('dawn')[1]['t']; rise = at('rise'); pipe = at('pipe'); Q = .42
sc += [(dawn1, 'tubular_bells', 'E3', 3, .3, -.3)]   # a church bell at dawn
sc += [(dawn1 + .2, 'cellos', 'E2', pipe - dawn1, .22, -.25), (dawn1 + .2, 'violas', 'B3', rise - dawn1, .14, 0)]
bassl = ['E2', 'B1', 'E2', 'Bb1', 'E2', 'B1', 'G1', 'B1']
mel = ['E4', None, 'G4', None, 'Bb4', None, 'A4', 'G4', 'F#4', None, 'E4', None, None, 'B3', None, None,
       'E4', None, 'G4', None, 'B4', None, 'C5', 'Bb4', 'A4', None, 'G4', None, 'F#4', None, None, None]
def pizz(a, b, k0=0, vol=1.0, skip=()):
    s = a; k = k0
    while s < b - .1:
        if not any(x0 < s < x1 for x0, x1 in skip):
            if k % 2 == 0: sc.append((s, 'cellos_pizz', bassl[(k // 2) % 8], .4, .45 * vol, -.25))
            p = mel[k % 32]
            if p: sc.append((s, 'violins_pizz', p, .25, .36 * vol, .25))
        k += 1; s += Q
    return k
hit = wend('l2', 'snow') + .02
k = pizz(dawn1 + 1.1, rise, 0, 1.0, skip=[(hit - .3, hit + .5)])
sc += [(hit, 'contrabass_pizz', 'E1', 1, .7, 0), (hit, 'piano', 'E1', 1.5, .5, -.1), (hit, 'piano', 'Bb1', 1.5, .45, .1), (hit, 'glockenspiel', 'Bb5', .8, .2, .3)]
mp = at('slap'); sc += [(mp + .05 + i * .15, 'harp', p, 1, .22, .1) for i, p in enumerate(['E4', 'G4', 'B4', 'E5', 'G5', 'Bb5'])]
wl = wend('l5', 'walls') + .02
sc += [(wl, 'timpani', 'E2', .8, .45, 0), (wl, 'contrabass_pizz', 'E1', .8, .5, 0)]
# over the wall: the strings rise in steps to the top
for i, (p, pn) in enumerate((('E3', -.2), ('G3', 0), ('B3', .1), ('E4', .2), ('Bb4', .3))): sc.append((rise + i * .42, 'violins' if i > 1 else 'violas', p, pipe - rise - i * .42 + .1, .12 + .03 * i, pn))
sc += [(rise, 'cellos', 'E2', pipe - rise, .2, -.25)]
# the drainpipe: the theme stops; harp harmonics drip; a held low note; a ping when the prints come out the other end
cut2 = at('cut', 1); popt = at('pop'); wat = at('water')
sc += [(pipe, 'contrabass', 'E1', wat - pipe, .3, 0), (pipe, 'violins_trem', 'Bb5', wat - pipe, .07, .3)]
for i in range(4): sc.append((pipe + .1 + i * .9, 'harp', ['B5', 'E5', 'Bb5', 'E5'][i], 1.2, .2, -.2 + .12 * i))
endw = wend('l6', 'end')
sc += [(endw, 'glockenspiel', 'E6', .9, .2, .2), (endw + .12, 'glockenspiel', 'Bb5', .9, .16, -.2), (endw, 'harp', 'E3', 1.2, .3, 0)]
# the river: a wide slow chord across the water
tms = allt('slap')[1]['t']
sc += [(wat, 'cellos', 'E2', tms - wat, .3, -.25), (wat, 'violas', 'B3', tms - wat, .2, 0), (wat + .3, 'violins', 'G4', tms - wat - .3, .11, .25), (wat + .9, 'violins', 'D5', tms - wat - .9, .07, .3)]
sc += [(endw + .35, 'harp', 'E2', 2, .25, 0)]
# The Times: a low hold; then Satan: the tremolo climbs into a cluster, a low tritone stab, a gong on "himself"
sat0 = wst('l8', 'satan') - .03; him = wend('l8', 'himself'); wood = at('woodnight')
sc += [(tms, 'contrabass', 'E1', wood - tms, .3, 0), (tms + .2, 'cellos', 'Bb1', sat0 - tms, .2, -.2)]
sc += [(at('shadow'), 'violins_trem', 'Bb5', wood - at('shadow'), .09, .3), (at('shadow') + .3, 'violins_trem', 'B5', wood - at('shadow') - .3, .08, -.3)]
sc += [(sat0, 'trombone', 'E2', 1.2, .5, -.1), (sat0, 'trombone', 'Bb2', 1.2, .45, .1), (sat0, 'contrabass', 'E1', 1.4, .55, 0), (sat0, 'timpani', 'E2', 1, .55, 0)]
sc += [(him, 'gong2', None, 3, .3, 0), (him, 'contrabass_pizz', 'E1', 1, .6, 0), (him, 'piano', 'E1', 1.5, .45, -.1), (him, 'piano', 'Bb1', 1.5, .4, .1)]
# the hunt: a slow low pulse under held strings, tightening; then the dogs burst back: a shriek and a low stab
back = at('yelp'); bk = V['l9'] + _w('l9', 'and')['t0'] - .02; study = at('study')
sc += [(wood, 'cellos', 'E2', bk - wood, .25, -.25), (wood + .5, 'violins_trem', 'G5', bk - wood - .5, .06, .3), (wood + 1.5, 'violas', 'B3', bk - wood - 1.5, .12, 0)]
s = wood + .2; per = .75
while s < bk - .2: sc.append((s, 'piano', 'E1', .6, .3, -.1)); sc.append((s, 'timpani', 'E2', .4, .18, 0)); per = max(.5, per - .03); s += per
tw = wst('l9', 'terrified')
sc += [(bk, 'timpani', 'E2', 1.2, .5, 0), (bk, 'contrabass_pizz', 'E1', 1, .6, 0), (bk, 'contrabass', 'E1', study - bk, .35, 0)]
sc += [(tw, 'violins_trem', 'A6', study - tw, .07, .3), (tw, 'violins_trem', 'Bb6', study - tw, .06, -.3)]
ter = wend('l9', 'terrified'); sc += [(ter, 'tubular_bells', 'E4', 1.5, .3, .1)]
# the vicar: a sneaky pizzicato in E minor with a wink; a little harp swirl for the bubble; two sliding trombone notes on "made it up"
the11 = allt('dawn')[2]['t']; up = wend('l10', 'up')
mel2 = ['B3', None, 'E4', None, 'G4', 'F#4', 'E4', None, 'B3', None, 'C4', None, 'B3', None, None, None]
s = study + .25; k = 0
while s < up - .2:
    if k % 2 == 0: sc.append((s, 'cellos_pizz', ['E2', 'B1'][(k // 2) % 2], .35, .4, -.25))
    p = mel2[k % 16]
    if p: sc.append((s, 'violins_pizz', p, .25, .3, .25))
    k += 1; s += .36
sc += [(at('bloop') + i * .08, 'harp', p, 1, .2, .2) for i, p in enumerate(['E5', 'G5', 'B5', 'E6'])] + [(at('bloop'), 'glockenspiel', 'B6', .8, .12, .3)]
sc += [(up + .02, 'trombone', 'A2', .18, .35, 0), (up + .17, 'trombone', 'Ab2', .3, .3, 0)]
# the theories: the trail theme returns, lighter; NO MATCH: a stab
stamp = at('stamp'); thaw = at('thaw')
pizz(the11 + .2, stamp - .1, 0, .75)
sc += [(stamp, 'timpani', 'E2', 1, .6, 0), (stamp, 'trombone_stac', 'E2', .35, .45, -.1), (stamp, 'trombone_stac', 'Bb2', .35, .4, .1), (stamp, 'piano', 'E1', 1.2, .4, 0)]
sc += [(stamp + .1, 'cellos', 'E2', thaw - stamp, .2, -.2), (stamp + .1, 'violas', 'G3', thaw - stamp, .12, 0)]
# the thaw: a harp walking down, a high string thinning away; on "gone" one last tritone ping, then near silence
gone = wend('l12', 'gone'); endn = at('night', 2)
for i, p in enumerate(['E6', 'B5', 'G5', 'E5', 'B4', 'G4', 'E4']): sc.append((thaw + .1 + i * .36, 'harp', p, 1.3, .17 - .015 * i, .2 - .07 * i))
sc += [(thaw, 'violins', 'B4', gone - thaw, .07, .3), (thaw, 'cellos', 'E2', gone - thaw, .16, -.2)]
sc += [(gone, 'glockenspiel', 'E6', 1.2, .14, .2), (gone + .3, 'glockenspiel', 'Bb5', 1.2, .1, -.2)]
# the end: a creeping crescendo; "go": a low piano cluster, timpani, bells and a shrieking cluster to the hard cut
sting = at('sting'); outt = at('cut', 2); gw = wend('l13', 'go')
sc += [(endn, 'contrabass', 'E1', outt - endn, .35, 0), (endn + .3, 'cellos', 'E2', outt - endn, .25, -.2)]
sc += [(endn + .6, 'violins_trem', 'E5', sting - endn - .6, .08, .3), (endn + 1.2, 'violins_trem', 'F5', sting - endn - 1.2, .07, -.3)]
sc += [(sting, 'timpani', 'E2', 2, .9, 0), (sting, 'piano', 'E1', 2.5, .8, -.2), (sting, 'piano', 'E2', 2.5, .7, -.1), (sting, 'piano', 'Bb2', 2.5, .75, 0), (sting, 'piano', 'F3', 2.5, .7, .1),
       (sting, 'contrabass', 'E1', 2.3, .7, 0), (sting, 'cellos', 'E2', 2.3, .6, -.2), (gw, 'violins_trem', 'Bb5', 2.2, .3, .3), (gw, 'violins_trem', 'B5', 2.2, .28, .2), (gw, 'tubular_bells', 'E5', 2.5, .5, .3)]
# plucked and struck notes that would land on a spoken word are played softer, so no attack sits on a consonant
SOFT = ('harp', 'glockenspiel', 'violins_pizz', 'cellos_pizz')
sc = [(t, i, p, d, v * (.55 if i in SOFT and inword(t, .03) else 1), pn) for t, i, p, d, v, pn in sc]
score = S.render(sc, DUR + 1, master=False)
score = S.room(score, .6, .24)
def gate(x, a, b, fa=.12, fb=.25, floor=0.0):
    i, j = seg(a), seg(b); x[i:i + seg(fa)] *= np.linspace(1, floor, seg(fa))[:, None]; x[i + seg(fa):j] *= floor
    x[j:j + seg(fb)] *= np.linspace(floor, 1, seg(fb))[:, None]
gate(score, gone + .05, endn, .3, .1, .15)   # after "gone": the music empties out
add2(mus, score[:N], 0)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'score.wav'), score[:int(DUR * SR)], SR)

# ---------- effects ----------
for e in allt('boom'): add(buf, verb(thump(1.0, 36), 2.5, .6), e['t'], .5)
for e in allt('night'): d = e['dur'] + .4; add2(bed, fade(st(wind(d, .07)), .3, .4), e['t']); add2(bed, fade(st(hush(d, .5)), .3, .4), e['t'])
for e in allt('dawn'):
    d = e['dur'] + .4; add2(bed, fade(st(wind(d, .045)), .3, .4), e['t'])
    s = e['t'] + .3
    while s < e['t'] + d - .5:   # robins, only in the narration's pauses
        if not inword(s, .1) and not inword(s + .3, .1): add(bed, chirp(.025), s, 1, rng.random() * 1.2 - .6); s += 1.6 + rng.random()
        else: s += .1
for e in allt('cut'): add(buf, lp(whoosh(.3, .18), 2500), e['t'] - .2, .45 if inword(e['t'] - .05, 0) else 1, .1)
for e in allt('whoosh'): add(buf, lp(whoosh(.45, .15), 2500), e['t'] - .15, 1, -.1)
# the prints: a smooth crunching texture that follows them; single crunches only where no word is spoken
stp = [e['t'] for e in allt('step')]
add2(buf, st(snowtex(stp, DUR + 1, .16), .3), 0)
last = -9
for t in stp:
    if t - last > .3 and not inword(t, .1) and not inword(t + .12, 0): add(buf, crunch(.32), t, 1, rng.random() * .6 - .3); last = t
for e in allt('door'): add(buf, verb(creakdoor(.32), .9, .3), e['t'], 1, -.25)
for e in allt('slap'): add(buf, slapc(.4 if inword(e['t'] + .12, .02) else .8), e['t'], 1)
for e in allt('scratch'): add(buf, pen(e['dur'], .035), e['t'], 1, .15)
for e in allt('pipe'): add(bed, fade(hollow(e['dur'] + .3, .18), .2, .3), e['t'], 1)
for e in allt('pop'): add(buf, lp(pop(.25), 2000), e['t'], .35 if inword(e['t'], .02) else 1, .1)   # on a word: a soft tick under it, not a click on it
for e in allt('water'): d = e['dur'] + .4; add2(bed, fade(st(river(d, .3)), .4, .4), e['t']); add2(bed, fade(st(wind(d, .05)), .3, .4), e['t'])
for e in allt('shadow'):   # a low swell under the shadow's slide
    d = 1.4; tt = t_(d); add(buf, fade(lp(brown(d), 160) * np.sin(np.pi / 2 * tt / d) ** 2, 0, .35) * .5, e['t'], 1)
for e in allt('woodnight'):
    d = e['dur'] + .4; add2(bed, fade(st(wind(d, .07, 1.0)), .3, .4), e['t']); add2(bed, fade(st(hush(d, .4)), .3, .4), e['t'])
    for s in (e['t'] - .2, wend('l9', 'story') + .02):   # the owl, only between words
        if not inword(s, .05) and not inword(s + .3, .05): add(bed, verb(owl(.05), 1.6, .6), s, 1, -.4)
for e in allt('sniff'):   # sniffing in the gaps between words
    for g0 in (wend('l9', 'story'), wend('l9', 'dogs')):
        if not inword(g0 + .02, 0): add(buf, sniff(.06, 2), g0 + .02, 1, -.2)
for e in allt('yelp'): add(buf, fade(verb(yelp(.13), .5, .3), 0, .05)[:seg(.33)], wend('l9', 'dogs') + .01, 1, .2)
for e in allt('scamper'): add(buf, rush(e['dur'] + .3, .25), e['t'], 1, .2)
for e in allt('study'):
    d = e['dur'] + .3; add(bed, fade(roomtone(d, .2), .3, .3), e['t'], 1)
    s = e['t'] + .5   # a slow clock: soft wooden tocks, only between words
    while s < e['t'] + d - .3:
        if not inword(s, .05): add(buf, lp(click(.6, .5), 1800) * .12, s, 1, .35)
        s += 1.0
for e in allt('bloop'): add(buf, verb(bloop(.06, 520, True), .5, .3), e['t'], 1, .25)
for e in allt('boing'): add(buf, boing(.14), wend('l10', 'kangaroos') + .02, 1, .2)
for e in allt('stamp'): add(buf, fit(thump(1.0, 70), .4) * .7, e['t'], 1)
for e in allt('thaw'):
    d = e['dur'] + .4; add(bed, fade(trickle(d, .12), .4, .4), e['t'], 1, .2)
    for k in range(int(d * 2)):   # drips, placed only in the narration's pauses
        tdr = e['t'] + rng.random() * d
        if not inword(tdr, .12) and not inword(tdr + .3, .05): add(buf, verb(drip(.05), .8, .5), tdr, 1, rng.random() - .5)
add(buf, verb(thump(1.0, 34), 2.0, .5), sting, .7)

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
dmus = M.duck_gain(vo, SR, .24)[:, None]
back = fx * dfx + bed * dbed + mus * dmus * .9
# a few very soft little words ("The", "and", "a") get a short, smooth extra dip of the background under them
dip = np.ones(N)
for lid, wd, n in (('l8', 'the', 0), ('l12', 'and', 0), ('l7', 'they', 0), ('l7', 'a', 0)):
    a0, b0 = seg(wst(lid, wd, n) - .08), seg(wend(lid, wd, n) + .05); dip[a0:b0] = .5
dip = np.convolve(dip, np.hanning(seg(.12)) / np.hanning(seg(.12)).sum(), 'same')
back = back * dip[:, None]
buf = back + vo[:, None]
cut = int(allt('cut')[-1]['t'] * SR); buf[cut:cut + 240] *= np.linspace(1, 0, 240)[:, None]; buf[cut + 240:] = 0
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
if os.environ.get('DIAG2'):
    r = lambda x: round(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9), 1)
    for a0, b0 in ((40.9, 41.7), (42.5, 43.0), (43.85, 44.3), (17.9, 18.2), (28.6, 28.9), (9.0, 9.4)):
        a, b2 = seg(a0), seg(b0); f = lambda x: r(bp(x.mean(1) if x.ndim > 1 else x, 300, 4000)[a:b2])
        print(a0, 'vo', f(vo), 'fx', f(fx * dk(.33)), 'bed', f(bed * dk(.2)), 'mus', f(mus * dk(.26) * .9))
