# Sound for Benjamin Bathurst (Perleberg, 1809). Cue list from events.json plus the narration.
# Score on sampled instruments (VSCO2 CE strings, horn, brass, harp, glockenspiel, timpani; Salamander piano) in D minor.
# Two motifs: a distant post horn (the Prussian mail coach's call, D-F-A-D), heard as he walks out and again, unanswered,
# at the end; and a pocket-watch tick that runs while the clues pile up and stops dead on "empty". Harness, hooves,
# the yard, the wood, the rooms and the shots are synthesized.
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
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); mus = np.zeros((N, 2)); rng = np.random.default_rng(1809)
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
SH = ev['shots']
def wind(d, v=1.0, trees=0.0):
    g = slow(d, .5, .7); x = bp(noise(d), 150, 900) * g + bp(noise(d), 700, 2600) * g ** 2 * .25
    if trees: x += bp(noise(d), 1800, 6000) * slow(d, .8, .8) ** 2 * .3 * trees
    return x * v
def hush(d, v=1.0): return lp(brown(d), 300) * .5 * v + lp(noise(d), 1200) * .04 * v
def roomtone(d, v=1.0): return (lp(brown(d), 200) * .5 + lp(bp(noise(d), 200, 1200), 1200) * slow(d, 1.5, .6) * .2) * v
def fire(d, v=1.0):   # a hearth: a soft roar and the odd crackle
    x = lp(brown(d), 400) * .4 + bp(noise(d), 500, 2500) * slow(d, 3, .7) * .12
    for k in range(int(d * 3)):
        s = rng.random() * d; a = seg(s); c = bp(noise(.02), 2000, 7000) * env_exp(.02, .004) * (.2 + rng.random() * .3); x[a:a + len(c)] += c[:len(x) - a]
    return x * v
def jingle(v=1.0):   # harness: a few small brass buckles and a chain link shaken once
    d = .5; x = np.zeros(seg(d))
    for k in range(5):
        s = seg(rng.random() * .25); f = 2400 + rng.random() * 2600; tt = t_(.18)
        n = (np.sin(2 * np.pi * f * tt) + .5 * np.sin(2 * np.pi * f * 2.7 * tt)) * np.exp(-tt * 30) * (.4 + rng.random() * .6); x[s:s + len(n)] += n[:len(x) - s]
    return lp(x, 7000) * .3 * v
def hoof(v=1.0):   # a horse shifting its weight on cobbles: a dull knock and a scrape
    return (fit(thump(1.0, 140), .2) * .6 + fit(clack(.7, .5), .2) * .35 + bp(noise(.2), 800, 3000) * env_exp(.2, .05) * .12) * v
def snort(v=1.0):   # a horse blowing out through its nose in the cold
    d = .55; tt = t_(d); return lp(bp(noise(d), 300, 2500) * np.sin(np.pi * tt / d) ** 1.5 * (1 + .5 * np.sin(2 * np.pi * 22 * tt)), 2600) * v
def footc(v=1.0):   # a boot on cobbles, attack rounded
    x = lp(fit(click(.55, .7), .12), 3500) * .5 + fit(thump(.6, 160), .12) * .4; x[:seg(.003)] *= np.linspace(0, 1, seg(.003)); return x * v
def gunshot(v=1.0):   # a flintlock in a wood, far: a crack and a long rolling tail
    d = 2.2; x = np.zeros(seg(d)); cr = hp(noise(.03), 800) * env_exp(.03, .006); x[:len(cr)] += cr * 1.2
    x += fit(thump(1.0, 55), d) * .8; x += lp(noise(d), 900) * env_exp(d, .45) * .35
    return verb(x, 2.0, .7)[:seg(d)] * v
def crack(v=1.0):   # bone: a short dry snap
    d = .12; return (bp(noise(d), 1500, 6000) * env_exp(d, .012) + fit(click(1.6, 1.0), d) * .6) * v
def spade(v=1.0):   # a spade into packed earth
    d = .35; return (lp(noise(d), 1800) * env_exp(d, .06) * .6 + fit(thump(.8, 90), d) * .5) * v
def crows(v=1.0):   # a crow, far off in the trees
    out = []
    for k in range(2):
        d = .22; tt = t_(d); f = 520 * (1 - .25 * tt / d); ph = np.cumsum(f) / SR
        x = sum(np.sign(np.sin(2 * np.pi * ph * h)) / h ** 1.6 for h in (1, 2, 3)); out += [bp(x, 400, 3000) * np.sin(np.pi * tt / d) ** .7, np.zeros(seg(.12))]
    return lp(np.concatenate(out), 3000) * v
def slapc(v=1.0): return fit(thump(.8, 100), .25) * .6 + lp(noise(.25), 2500) * env_exp(.25, .03) * .4 * v
def tick(v=1.0, f=1.0):   # a pocket watch: a tiny bright tick, its attack rounded so it is not a click
    x = lp(fit(click(2.2 * f, 1.0), .03), 4500); x[:seg(.002)] *= np.linspace(0, 1, seg(.002)); return x * v

# ---------- the score (D minor) ----------
sc = []
W1 = lambda l, w, n=0: wst(l, w, n); E1 = lambda l, w, n=0: wend(l, w, n)
t_never = W1('l1', 'never'); L = V
POST = ['D4', 'F4', 'A4', 'D5']
# l1, the hook: a cold low D, a high tremolo; far off, the post horn calls (he is about to leave); a glockenspiel figure
sc += [(0, 'contrabass', 'D1', L['l2'] + .2, .45, 0), (0, 'cellos', 'D2', t_never, .32, -.25), (.05, 'violins_trem', 'A5', t_never, .1, .3), (0, 'timpani', 'D2', 1.6, .5, 0)]
for i, p in enumerate(POST): sc.append((.25 + i * .19, 'horn', p, .3 if i < 3 else .5, .1, -.35))
for i, p in enumerate(['D6', 'A5', 'Bb5', 'A5']): sc.append((2.0 + i * .42, 'glockenspiel', p, .9, .09, .25))
sc += [(t_never, 'gong2', None, 3.2, .3, 0), (t_never, 'violins_trem', 'Eb6', 1.2, .08, .3), (t_never, 'harp', 'D2', 2, .4, 0), (t_never, 'piano', 'D1', 2, .35, -.1)]
# l2-l3, who he was, and his fear: a hurrying pizzicato (he is rushing home), then held strings and a soft drum for the soldiers
def pizz(a, b, mel, bass, q=.36, vol=1.0):
    s = a; k = 0
    while s < b - .1:
        if k % 2 == 0: sc.append((s, 'cellos_pizz', bass[(k // 2) % len(bass)], .35, .42 * vol, -.25))
        p = mel[k % len(mel)]
        if p: sc.append((s, 'violins_pizz', p, .25, .32 * vol, .25))
        k += 1; s += q
mel1 = ['D4', None, 'F4', 'E4', 'D4', None, 'A4', None, 'Bb4', 'A4', 'G4', None, 'F4', 'E4', 'D4', None]
sc += [(L['l2'], 'harp', 'D3', 1.5, .3, 0), (L['l2'], 'cellos', 'D2', L['l3'] - L['l2'], .16, -.2)]
pizz(L['l2'] + .1, L['l3'], mel1, ['D2', 'A1', 'Bb1', 'A1'])
fal = E1('l2', 'name'); sc += [(fal, 'contrabass_pizz', 'D1', 1, .5, 0), (fal, 'glockenspiel', 'Eb6', .8, .12, .3)]
sol = W1('l3', 'soldiers'); sent = W1('l3', 'sent')
sc += [(L['l3'], 'contrabass', 'D1', L['l4'] - L['l3'], .3, 0), (L['l3'] + .1, 'violas', 'A3', sent - L['l3'], .14, 0), (L['l3'] + .4, 'violins_trem', 'D5', sent - L['l3'] - .4, .06, .3)]
s = sol; k = 0
while s < sent - .1: sc.append((s, 'snare2', None, .3, .12 if k % 2 else .18, .1)); k += 1; s += .3   # a soft march under the guards
sc += [(sent, 'horn', 'A3', 1.0, .2, -.2), (E1('l3', 'away'), 'horn', 'D3', 1.2, .18, -.2)]   # the guard marches off
# l4-l5: nine o'clock; the watch starts ticking; he steps out; the courier follows; then "empty": everything stops
nine = W1('l4', 'nine'); empty = W1('l5', 'empty'); emptyE = E1('l5', 'empty')
for i in range(2): sc.append((nine - .05 + i * 1.25, 'tubular_bells', 'D4', 2.0, .22 - .07 * i, .2))   # the clock strikes
sc += [(L['l4'], 'cellos', 'D2', empty - L['l4'], .2, -.2), (L['l4'] + .3, 'violas', 'F3', empty - L['l4'] - .3, .12, 0)]
sc += [(L['l5'], 'violins_trem', 'A5', empty - L['l5'], .07, .3), (L['l5'] + .6, 'violins_trem', 'Bb5', empty - L['l5'] - .6, .07, -.3)]
sc += [(emptyE, 'contrabass', 'D1', L['l6'] - emptyE + .3, .45, 0), (emptyE, 'timpani', 'D2', 1.5, .55, 0), (emptyE, 'piano', 'D1', 2, .4, -.1), (emptyE, 'piano', 'Eb2', 2, .3, .1)]
# l6-l7: the clues: a walking pizzicato, the watch under it; a harp turn for each find; the wood: two shots, NO BLOOD
mel2 = ['A3', None, 'D4', None, 'F4', None, 'E4', 'D4', 'C#4', None, 'D4', None, None, None, 'A3', None]
pizz(L['l6'] + .15, L['l7'] + 1.7, mel2, ['D2', 'A1'], .38, .8)
sc += [(W1('l6', 'coat'), 'harp', p, 1, .2, .15) for p in ()]
for i, p in enumerate(['D4', 'F4', 'A4', 'D5']): sc.append((E1('l6', 'coat') + .02 + i * .09, 'harp', p, 1, .2, .15))
sc += [(W1('l6', 'hidden'), 'cellos', 'D2', L['l7'] - W1('l6', 'hidden'), .18, -.2)]
b2 = W1('l7', '2'); blood = E1('l7', 'blood')
sc += [(b2, 'contrabass', 'D1', blood - b2 + .5, .35, 0), (b2 + .2, 'violins_trem', 'D6', blood - b2, .06, .3)]
sc += [(blood, 'timpani', 'D2', 1, .6, 0), (blood, 'trombone_stac', 'D2', .35, .4, -.1), (blood, 'trombone_stac', 'Ab2', .35, .38, .1), (blood, 'piano', 'D1', 1.2, .4, 0)]
# l8: his wife's journey and the emperor: horns, a stiff little trumpet figure; "nothing" falls away
nap = W1('l8', 'napoleon'); swore = W1('l8', 'swore'); noth = E1('l8', 'nothing')
sc += [(L['l8'], 'cellos', 'D2', nap - L['l8'], .2, -.2), (L['l8'] + .2, 'violins', 'F4', nap - L['l8'] - .2, .08, .25)]
sc += [(nap, 'horn', 'D3', 1.6, .3, -.2), (nap, 'horn', 'A3', 1.6, .26, .2), (nap, 'timpani', 'D2', .6, .4, 0)]
for i, p in enumerate(['A4', 'A4', 'D5']): sc.append((nap + .05 + i * .16, 'trumpet_stac', p, .2, .14, .3))
sc += [(swore, 'cellos', 'A2', noth - swore, .2, -.2), (swore, 'violas', 'E3', noth - swore, .12, 0), (noth, 'cellos', 'D2', 1.2, .18, -.2), (noth, 'harp', 'A2', 1.2, .25, 0)]
# l9-l10: 43 years: the watch races; the skeleton: a low cluster; the skull: a dry hit; the servant: a sour chord
skel = W1('l9', 'skeleton'); stab = W1('l9', 'stable'); sm = E1('l10', 'smashed'); serv = W1('l10', 'servant')
sc += [(L['l9'], 'contrabass', 'D1', L['l11'] - L['l9'], .32, 0), (L['l9'] + .2, 'cellos', 'D2', skel - L['l9'], .18, -.2)]
sc += [(skel, 'piano', 'D1', 2, .5, -.1), (skel, 'piano', 'Eb2', 2, .4, .1), (skel, 'timpani', 'D2', 1.2, .5, 0), (skel, 'violins_trem', 'D6', L['l10'] - skel, .06, .3), (skel + .1, 'violins_trem', 'Eb6', L['l10'] - skel, .05, -.3)]
sc += [(sm, 'timpani', 'D2', .8, .55, 0), (sm, 'contrabass_pizz', 'D1', .8, .6, 0), (sm, 'glockenspiel', 'Eb6', .7, .12, .3)]
sc += [(W1('l10', 'and'), 'cellos', 'Bb1', L['l11'] - W1('l10', 'and'), .2, -.2), (W1('l10', 'and') + .2, 'violas', 'F3', serv - W1('l10', 'and'), .12, 0)]
sc += [(serv, 'horn', 'Bb2', 1.4, .26, -.2), (serv, 'horn', 'E3', 1.4, .22, .2), (serv, 'harp', 'Bb2', 1.4, .3, 0)]
# l11: the sister: a lone cello line, falling
sis = L['l11']
for i, (p, d) in enumerate((('D3', .7), ('C3', .6), ('Bb2', .6), ('A2', 1.2))): sc.append((sis + .1 + i * .6, 'cellos', p, d, .24, -.1))
sc += [(sis, 'violins', 'F4', L['l12'] - sis, .06, .3)]
# l12: back in the yard: the post horn again, far, unanswered; a creeping swell; "yard": the sting and a hard cut
yard = E1('l12', 'yard') - .02; endt = at('end')
for i, p in enumerate(POST[:3]): sc.append((L['l12'] + .2 + i * .22, 'horn', p, .35 if i < 2 else 1.4, .12, -.35))
sc += [(L['l12'], 'contrabass', 'D1', yard - L['l12'], .35, 0), (L['l12'] + .3, 'cellos', 'D2', yard - L['l12'], .25, -.2)]
sc += [(L['l12'] + .6, 'violins_trem', 'A5', yard - L['l12'] - .6, .08, .3), (L['l12'] + 1.0, 'violins_trem', 'Bb5', yard - L['l12'] - 1.0, .07, -.3)]
sc += [(yard, 'timpani', 'D2', 2, .9, 0), (yard, 'piano', 'D1', 2.5, .8, -.2), (yard, 'piano', 'D2', 2.5, .7, -.1), (yard, 'piano', 'Ab2', 2.5, .72, 0), (yard, 'piano', 'Eb3', 2.5, .66, .1),
       (yard, 'contrabass', 'D1', 2.3, .7, 0), (yard, 'cellos', 'D2', 2.3, .6, -.2), (yard + .05, 'violins_trem', 'Ab5', 2.2, .3, .3), (yard + .05, 'violins_trem', 'A5', 2.2, .28, .2), (yard, 'tubular_bells', 'D5', 2.5, .45, .3)]
SOFT = ('harp', 'glockenspiel', 'violins_pizz', 'cellos_pizz', 'snare2', 'trumpet_stac', 'tubular_bells')
sc = [(t, i, p, d, v * (.55 if i in SOFT and inword(t, .03) else 1), pn) for t, i, p, d, v, pn in sc]
score = S.render(sc, DUR + 1, master=False)
score = S.room(score, .6, .24)
def gate(x, a, b, fa=.12, fb=.25, floor=0.0):
    i, j = seg(a), seg(b); x[i:i + seg(fa)] *= np.linspace(1, floor, seg(fa))[:, None]; x[i + seg(fa):j] *= floor
    x[j:j + seg(fb)] *= np.linspace(floor, 1, seg(fb))[:, None]
gate(score, empty - .15, emptyE - .02, .12, .05, .1)   # "empty": the music drops out under the word, then the low hit
add2(mus, score[:N], 0)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'score.wav'), score[:int(DUR * SR)], SR)

# ---------- effects ----------
# beds by place: the yard at night, the town, the rooms, the wood, the stable
for s in SH:
    d = s['t1'] - s['t0'] + .7; t0 = s['t0'] - .3; st_, vw = s['set'], s['view']
    if st_ == 'inn_yard':
        add2(bed, fade(st(wind(d, .06)), .5, .3), t0); add2(bed, fade(st(hush(d, .5)), .5, .3), t0)
    elif st_ == 'town' and vw == 'forest_path':
        add2(bed, fade(st(wind(d, .05, 1.0)), .2, .3), t0)
        if not inword(t0 + .3, .05) and not inword(t0 + .9, .05): add(bed, verb(crows(.03), 1.4, .5), t0 + .3, 1, -.4)
    elif st_ == 'town': add2(bed, fade(st(wind(d, .05)), .2, .3), t0)
    elif st_ in ('manor', 'interiors'):
        add(bed, fade(roomtone(d, .2), .2, .3), t0, 1); add(bed, fade(fire(d, .12), .2, .3), t0, 1, -.3)
    elif st_ == 'farm':
        add(bed, fade(roomtone(d, .18), .2, .3), t0, 1); add2(bed, fade(st(wind(d, .025)), .2, .3), t0)
for e in allt('cut'): add(buf, lp(whoosh(.3, .14), 2500), e['t'] - .2, .45 if inword(e['t'] - .05, 0) else 1, .1)
for e in allt('whoosh'): add(buf, lp(whoosh(.45, .15), 2500), e['t'] - .15, 1, -.1)
for e in allt('step'):
    if not inword(e['t'], .04): add(buf, footc(.26), e['t'], 1, rng.random() * .4 - .2)
def gap(t, need=.25):   # the nearest moment from t on with no word for `need` seconds
    g = t
    while any(inword(g + k * .05, .04) for k in range(int(need / .05) + 1)): g += .05
    return g
for e in allt('harness'): add(buf, jingle(.6), gap(e['t'], .3), 1, -.3)
for e in allt('hoof'): add(buf, hoof(.35), gap(e['t'], .2), 1, -.35)
for s in SH:   # the horses blow in the cold, in the gaps
    if s['set'] == 'inn_yard':
        g = s['t0'] + .2
        while g < s['t1'] - .4 and any(inword(g + k * .1, .05) for k in range(6)): g += .1
        if g < s['t1'] - .4: add(bed, snort(.06), g, 1, -.4)
for e in allt('slap'): add(buf, slapc(.4 if inword(e['t'] + .12, .02) else .8), e['t'], 1)
for e in allt('shimmer'): add(buf, lp(whoosh(1.2, .1), 4000)[::-1] * .5, e['t'] - .9, 1, .2)
for e in allt('heartbeat'):
    beat = lambda g, f: fade(np.pad(lp(thump(g, f), 160), (0, seg(.1))), .012, .12)
    for k in range(2): add(buf, beat(.9, 55), emptyE + .05 + k * .85, 1); add(buf, beat(.63, 50), emptyE + .27 + k * .85, 1)
for k, gt in enumerate((W1('l7', '2') - .28, E1('l7', 'holes') + .01)): add(buf, gunshot(.8) if k == 0 else fade(gunshot(.45)[:seg(.6)], 0, .3), gt, 1, (-.2, .25)[k])
for e in allt('stamp'): add(buf, fit(thump(1.0, 70), .4) * .7, E1('l7', 'blood') + .02, 1)
for e in allt('thud'): add(buf, verb(spade(.9), .8, .3), e['t'], 1)
for g in (W1('l9', 'dug') - .25, ): add(buf, spade(.35), g, 1, .2)
add(buf, crack(.35), W1('l10', 'smashed') + .08, 1, .1)
# the pocket watch: ticking under the clues, at four a second, stopping dead before "empty"; again, racing, over the 43 years
for a, b2, q, v0 in ((nine + .3, empty - .1, .25, .05), (L['l6'] + .2, L['l8'] - .2, .5, .04)):
    s = a; k = 0
    while s < b2: add(buf, tick(v0 * (1 if k % 2 else .75), 1 if k % 2 else .8), s, 1, .3); s += q; k += 1
for e in allt('tick'):
    s = e['t']; k = 0
    while s < e['t'] + e['dur'] + .6: add(buf, tick(.05, 1 if k % 2 else .8), s, 1, .3); s += max(.06, .2 - k * .012); k += 1
add(buf, verb(thump(1.0, 34), 2.0, .5), yard, .7)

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
for lid, wd, n in (('l3', 'he', 0), ('l1', 'to', 0), ('l7', 'and', 0), ('l9', 'a', 0), ('l10', 'and', 0)):
    a0, b0 = seg(wst(lid, wd, n) - .08), seg(wend(lid, wd, n) + .05); dip[a0:b0] = .5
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
