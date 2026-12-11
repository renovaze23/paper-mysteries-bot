# Sound for the Ellen Austin (1881). Cue list from events.json plus the narration.
# Score on sampled instruments in A minor. Motif: two strokes of a ship's watch bell, heard across the water at the start
# and again, alone, at the end into the loop. A ghostly glockenspiel figure marks the derelict. Sea, wind, rain, creaks,
# oars, thunder, the fog horn, the stamp and the press are synthesized.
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
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); mus = np.zeros((N, 2)); rng = np.random.default_rng(1881)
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
def waves(d, v=1.0, rough=0.0):   # open water: a low wash that swells and breaks every few seconds, spray on top
    g = slow(d, .35, .8); x = lp(brown(d), 380) * .6 * g + bp(noise(d), 400, 2200) * g ** 3 * .22
    x += bp(noise(d), 2000, 7000) * slow(d, .6, .9) ** 4 * .05
    if rough: x += bp(noise(d), 120, 900) * slow(d, 1.2, .8) ** 2 * .5 * rough
    return x * v
def wind(d, v=1.0, howl=0.0):
    g = slow(d, .5, .7); x = bp(noise(d), 150, 900) * g + bp(noise(d), 700, 2600) * g ** 2 * .25
    if howl:   # wind in the rigging: a thin whistle that rises and falls
        f = 700 + 300 * slow(d, .4, 1.0); ph = np.cumsum(f) / SR; x += np.sin(2 * np.pi * ph) * slow(d, .7, .9) ** 3 * .05 * howl + bp(noise(d), 900, 1600) * .15 * howl
    return x * v
def rain(d, v=1.0): return (hp(noise(d), 2500) * .25 + bp(noise(d), 600, 2500) * .15) * slow(d, 2, .3) * v
def hush(d, v=1.0): return lp(brown(d), 300) * .5 * v + lp(noise(d), 1200) * .04 * v
def roomtone(d, v=1.0): return (lp(brown(d), 200) * .5 + lp(bp(noise(d), 200, 1200), 1200) * slow(d, 1.5, .6) * .2) * v
def creak(v=1.0):   # a wooden hull working on the swell: a slow rubbing groan
    d = .9; tt = t_(d); f = 95 + 40 * np.sin(np.pi * tt / d) + 6 * rng.standard_normal(len(tt)).cumsum() / SR * 50
    ph = np.cumsum(f) / SR; x = sum(np.sign(np.sin(2 * np.pi * ph * h)) / h ** 1.3 for h in (1, 2, 3, 5))
    x = bp(x * (1 + .6 * np.sin(2 * np.pi * 31 * tt)), 150, 1400) * np.sin(np.pi * tt / d) ** 1.5
    return lp(x, 1600) * .25 * v
def oar(v=1.0):   # an oar dips, pulls and comes out dripping
    d = .7; x = lp(noise(d), 1800) * env_exp(d, .12) * .5 + fit(thump(.4, 120), d) * .3
    for k in range(6): s = seg(.25 + rng.random() * .35); c = bp(noise(.03), 2500, 6000) * env_exp(.03, .008) * .2; x[s:s + len(c)] += c[:len(x) - s]
    return x * v
def slapc(v=1.0): return fit(thump(.8, 100), .25) * .6 + lp(noise(.25), 2500) * env_exp(.25, .03) * .4 * v
def press(v=1.0):   # a printing press: one heavy clack and the platen's shove
    return (fit(clack(.9, .7), .3) * .5 + fit(thump(.8, 90), .3) * .5 + lp(noise(.3), 2200) * env_exp(.3, .05) * .2) * v
def thunder(d=3.0, v=1.0):
    x = lp(brown(d), 160) * env_exp(d, .45) * slow(d, 1.5, .4) + bp(noise(d), 80, 700) * env_exp(d, .5) * .5
    x[:seg(.4)] += hp(noise(.4), 600) * env_exp(.4, .06) * .6
    return verb(x, 2.5, .5)[:seg(d)] * v

# ---------- the score (A minor) ----------
sc = []
W1 = lambda l, w, n=0: wst(l, w, n); E1 = lambda l, w, n=0: wend(l, w, n); L = V
endt = at('end')
BELL = lambda t0, v=.3, pan=.3: [(t0, 'tubular_bells', 'A4', 2.2, v, pan), (t0 + .32, 'tubular_bells', 'A4', 2.2, v * .8, pan)]   # two bells: a ship's watch bell
# l1, the hook: the bell rings once across the water; a low A, a tremolo on the derelict; a ghostly glockenspiel figure as he looks
sc += [(0, 'contrabass', 'A0', L['l2'] + .3, .45, 0), (0, 'cellos', 'A1', L['l2'], .3, -.25), (.05, 'violins_trem', 'E6', L['l2'], .09, .3), ]
sc += BELL(.0, .22, .35)
for i, p in enumerate(['E6', 'C6', 'B5', 'C6', 'A5']): sc.append((1.3 + i * .38, 'glockenspiel', p, .9, .08, .25))
sent = W1('l1', 'sent'); sc += [(sent, 'harp', 'A2', 1.2, .3, 0), (sent, 'cellos_pizz', 'A1', .4, .4, -.2)]
van = W1('l2', 'vanished'); vanE = E1('l2', 'vanished')
sc += [(L['l2'], 'violins_trem', 'F6', van - L['l2'], .08, -.3), (vanE, 'gong2', None, 2.4, .3, 0), (vanE, 'piano', 'A0', 2, .4, -.1), (vanE, 'piano', 'Bb1', 2, .3, .1), (vanE, 'violins_trem', 'Bb6', 1.0, .07, .3)]
# l2-l4, the legend: a sea-going pizzicato in 6/8, the derelict's bright perfect weather; held strings over it
def pizz(a, b, mel, bass, q=.3, vol=1.0):
    s = a; k = 0
    while s < b - .1:
        if k % 3 == 0: sc.append((s, 'cellos_pizz', bass[(k // 3) % len(bass)], .35, .42 * vol, -.25))
        p = mel[k % len(mel)]
        if p: sc.append((s, 'violins_pizz', p, .25, .3 * vol, .25))
        k += 1; s += q
mel1 = ['A4', 'C5', 'E5', 'D5', 'C5', 'B4', 'A4', None, 'E4', 'A4', 'B4', 'C5', 'B4', 'G#4', 'A4', None, None, None]
leg = W1('l3', 'legend')
sc += [(L['l3'], 'contrabass', 'A0', L['l5'] - L['l3'], .28, 0), (L['l3'] + .1, 'cellos', 'A1', L['l4'] - L['l3'], .18, -.2), (leg, 'harp', 'A2', 1.2, .3, 0)]
for i, p in enumerate(['A3', 'C4', 'E4', 'A4']): sc.append((E1('l3', 'austin') + .02 + i * .09, 'harp', p, 1, .2, .15))
pizz(L['l3'] + .1, L['l5'] + .2, mel1, ['A1', 'E1', 'F1', 'E1'], .3, .8)
sc += [(L['l4'], 'violas', 'E3', L['l5'] - L['l4'], .12, 0), (W1('l4', 'sails'), 'violins', 'C5', 2.0, .06, .3)]
soul = W1('l4', 'soul'); soulE = E1('l4', 'soul')
sc += [(soulE, 'contrabass', 'A0', 1.5, .4, 0), (soulE, 'timpani', 'A1', 1.2, .5, 0), (soulE, 'piano', 'A0', 1.6, .35, -.1), (soulE, 'piano', 'Bb1', 1.6, .26, .1)]
# l5: the prize crew: horns, a hopeful rising line; "home": the bell, warm
sc += [(L['l5'], 'cellos', 'A1', L['l6'] - L['l5'], .2, -.2), (L['l5'] + .2, 'horn', 'E3', 1.5, .18, -.2), (W1('l5', 'sailors'), 'horn', 'A3', 1.5, .16, .2)]
for i, p in enumerate(['C4', 'D4', 'E4', 'G4', 'A4']): sc.append((E1('l5', 'home') + .02 + i * .16, 'violins', p, .3 if i < 4 else 1.0, .07, .25))
# l6: the storm: timpani roll, low brass, strings tremolo; "lost each other": they fall apart, two lines diverging
storm = W1('l6', 'storm'); lost = W1('l6', 'lost')
s = E1('l6', 'hit') + .02; k = 0
while s < W1('l6', 'lost') - .1:
    if not inword(s, .03): sc.append((s, 'timpani', 'A1', .3, .14 + .08 * (k / 12), 0))
    s += .12; k += 1
stE = E1('l6', 'storm') + .01
sc += [(stE, 'trombone_stac', 'A1', .5, .35, -.1), (stE, 'trombone_stac', 'Eb2', .5, .3, .1), (storm, 'contrabass', 'A0', L['l7'] - storm, .4, 0),
       (storm, 'violins_trem', 'A5', lost - storm, .1, .3), (storm, 'violins_trem', 'Bb5', lost - storm, .09, -.3), (storm, 'cellos', 'A1', L['l7'] - storm, .25, -.2)]
for i, (a, b) in enumerate((('E5', 'E3'), ('F5', 'D3'), ('G5', 'C3'), ('A5', 'Bb2'))): sc += [(E1('l6', 'other') + .02 + i * .3, 'violins', a, .35 if i < 3 else 1.0, .07, .3), (E1('l6', 'other') + .02 + i * .3, 'cellos', b, .35 if i < 3 else 1.0, .2, -.3)]
# l7: the fog: out of nothing, the derelict comes back; a fog horn low; the ghost glockenspiel again
sc += [(L['l7'], 'contrabass', 'A0', L['l9'] - L['l7'], .3, 0), (L['l7'] + .2, 'violins_trem', 'E6', L['l8'] - L['l7'], .06, .3), (W1('l7', 'derelict'), 'violins_trem', 'F6', L['l8'] - W1('l7', 'derelict'), .05, -.3)]
for i, p in enumerate(['E6', 'C6', 'B5', 'C6', 'A5']): sc.append((W1('l7', 'drifted') + i * .38, 'glockenspiel', p, .9, .07, .25))
# l8: empty: the music drops away; "gone": the gong and the low cluster
gone = W1('l8', 'gone'); goneE = E1('l8', 'gone'); empty = W1('l8', 'empty')
sc += [(L['l8'], 'cellos', 'A1', gone - L['l8'], .16, -.2)]
sc += [(goneE, 'gong2', None, 3, .35, 0), (goneE, 'piano', 'A0', 2, .45, -.1), (goneE, 'piano', 'Bb1', 2, .35, .1), (goneE, 'timpani', 'A1', 1.2, .55, 0), (goneE, 'contrabass', 'A0', L['l9'] - goneE + .5, .45, 0)]
# l9: the second crew: the pizzicato comes back, thinner; "never": a held high note that thins to nothing
pizz(L['l9'] + .1, W1('l9', 'never'), mel1, ['A1', 'E1'], .3, .55)
nev = W1('l9', 'never')
sc += [(nev, 'violins_trem', 'A6', L['l10'] - nev, .07, .3), (nev, 'harp', 'A1', 1.5, .3, 0), (nev, 'cellos', 'F1', L['l10'] - nev, .2, -.2)]
# l10-l11, the twist: "But Lloyd's": a hard stop, then C major, bright and dry; "missing": the stamp lands on a brass chord
but = W1('l10', 'but'); miss = W1('l11', 'missing'); missE = E1('l11', 'missing')
sc += [(but, 'timpani', 'C2', .8, .5, 0), (but, 'harp', 'C3', 1.2, .35, 0), (but + .05, 'cellos', 'C2', L['l12'] - but, .22, -.2), (but + .05, 'violas', 'G3', L['l12'] - but, .13, 0),
       (W1('l10', 'records'), 'violins', 'E4', L['l12'] - W1('l10', 'records'), .07, .3)]
for i, p in enumerate(['C5', 'E5', 'G5', 'C6']): sc.append((E1('l10', 'safely') + .02 + i * .1, 'glockenspiel', p, .9, .09, .25))
sc += [(missE, 'horn', 'C3', 1.2, .28, -.2), (missE, 'horn', 'G3', 1.2, .24, .2), (missE, 'trumpet_stac', 'C5', .3, .14, .3), (missE, 'timpani', 'C2', .6, .4, 0)]
# l12: the newspaper: a slower, dryer pizzicato, a clockwork of print
pizz(L['l12'] + .1, L['l13'], ['E4', None, 'A4', None, 'G4', 'F4', 'E4', None, 'D4', None, 'E4', None], ['A1', 'E1'], .32, .6)
sc += [(L['l12'], 'contrabass', 'A0', L['l13'] - L['l12'], .25, 0)]
# l13: the question: a creeping swell; "aboard": the bell again, alone, and the sting into the loop
aboard = E1('l13', 'aboard') + .06
sc += [(L['l13'], 'contrabass', 'A0', aboard - L['l13'], .35, 0), (L['l13'] + .3, 'cellos', 'A1', aboard - L['l13'], .25, -.2),
       (L['l13'] + .6, 'violins_trem', 'E6', aboard - L['l13'] - .6, .08, .3), (W1('l13', 'or') + .1, 'violins_trem', 'F6', aboard - W1('l13', 'or'), .07, -.3)]
sc += [(aboard, 'timpani', 'A1', 2, .85, 0), (aboard, 'piano', 'A0', 2.5, .75, -.2), (aboard, 'piano', 'A1', 2.5, .65, -.1), (aboard, 'piano', 'Eb2', 2.5, .66, 0), (aboard, 'piano', 'Bb2', 2.5, .6, .1),
       (aboard, 'contrabass', 'A0', 2.3, .7, 0), (aboard, 'cellos', 'A1', 2.3, .6, -.2), (aboard + .05, 'violins_trem', 'Bb5', 2.2, .28, .3), (aboard + .05, 'violins_trem', 'A5', 2.2, .26, .2)]
sc += BELL(aboard, .45, .3)
SOFT = ('harp', 'glockenspiel', 'violins_pizz', 'cellos_pizz', 'trumpet_stac', 'tubular_bells')
sc = [(t, i, p, d, v * (.55 if i in SOFT and inword(t, .03) else 1), pn) for t, i, p, d, v, pn in sc]
score = S.render(sc, DUR + 1, master=False)
score = S.room(score, .7, .28)
def gate(x, a, b, fa=.12, fb=.25, floor=0.0):
    i, j = seg(a), seg(b); x[i:i + seg(fa)] *= np.linspace(1, floor, seg(fa))[:, None]; x[i + seg(fa):j] *= floor
    x[j:j + seg(fb)] *= np.linspace(floor, 1, seg(fb))[:, None]
gate(score, empty - .2, goneE - .02, .15, .05, .12)   # "empty... gone": the music drains away under the words, then the hit
gate(score, but - .35, but - .02, .1, .02, 0.0)         # "But": a dead stop before the turn
add2(mus, score[:N], 0)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'score.wav'), score[:int(DUR * SR)], SR)

# ---------- effects ----------
def gap(t, need=.25):   # the nearest moment from t on with no word for `need` seconds
    g = t
    while any(inword(g + k * .05, .04) for k in range(int(need / .05) + 1)): g += .05
    return g
for k, s in enumerate(SH):   # beds by place: open sea, the storm, the fog, the study
    d = s['t1'] - s['t0'] + .7; t0 = s['t0'] - .3; vw = s['view']
    if s['set'] == 'open_sea':
        stormy = vw in ('ship_storm',) or (12 <= k <= 13); foggy = vw == 'ghost_fog' or k == 15
        add2(bed, fade(st(waves(d, .5 if not stormy else .55, 1.0 if stormy else 0)), .5, .3), t0)
        add2(bed, fade(st(wind(d, .06 if not stormy else .16, 1.0 if stormy else .3)), .5, .3), t0)
        if stormy: add2(bed, fade(st(rain(d, .25)), .3, .3), t0)
        if foggy: add2(bed, fade(st(hush(d, .5)), .5, .3), t0)
        if vw in ('deck', 'deck_aft', 'other_deck', 'closeup') or k in (0, 10, 15, 16, 20, 23):
            g = gap(s['t0'] + .3, .95)
            if g < s['t1'] - .3: add(bed, creak(.5), g, 1, rng.random() * .6 - .3)
    else:
        add(bed, fade(roomtone(d, .2), .2, .3), t0, 1)
for e in allt('cut'): add(buf, lp(whoosh(.3, .14), 2500), e['t'] - .2, .45 if inword(e['t'] - .05, 0) else 1, .1)
for e in allt('whoosh'): add(buf, lp(whoosh(.45, .15), 2500), e['t'] - .15, 1, -.1)
for e in allt('oars'):
    s = e['t']
    for k in range(3): add(buf, oar(.35), gap(s + k * 1.0, .3), 1, (-.3, .3)[k % 2])
for e in allt('shimmer'): add(buf, lp(whoosh(1.2, .1), 4000)[::-1] * .5, e['t'] - .9, 1, .2)
for k, e in enumerate(allt('thunder')[:1]): add(buf, fade(thunder(2.0, .7)[:seg(W1('l6', 'and') - E1('l6', 'hit') - .1)], 0, .3), E1('l6', 'hit') + .02, 1)
for e in allt('heartbeat'):
    beat = lambda g, f: fade(np.pad(lp(thump(g, f), 160), (0, seg(.1))), .012, .12)
    for k in range(2): add(buf, beat(.9, 55), goneE + .05 + k * .85, 1); add(buf, beat(.63, 50), goneE + .27 + k * .85, 1)
for e in allt('stamp'): add(buf, fit(thump(1.0, 70), .4) * .7 + fit(clack(.8, .6), .4) * .3, missE + .02, 1)
add(buf, press(.5), gap(L['l12'] + .1, .3), 1, .1)
fh = W1('l7', 'derelict') - .9   # a fog horn: one long low note, far off, before "derelict"
d = 2.4; tt = t_(d); fhx = sum(np.sin(2 * np.pi * 82.4 * h * tt) / h ** 1.5 for h in (1, 2, 3, 4)) * np.sin(np.pi * tt / d) ** .6
add(buf, verb(lp(fhx, 700) * .08, 2.0, .6), L['l7'] - .3, 1, -.3)
add(buf, verb(thump(1.0, 34), 2.0, .5), aboard, .7)
# small details: gulls over the bright legend, canvas and rope on "sails set", a barrel knock, the wheel's creak, water at the hull,
# paper for the register and the newspaper, a soft swish on every punch-in
def gull(v=1.0):   # one herring gull call, far: two falling cries
    out = []
    for k in range(2):
        d = .28 - k * .06; tt = t_(d); f = 1500 * (1 - .35 * tt / d) + 120 * np.sin(2 * np.pi * 9 * tt); ph = np.cumsum(f) / SR
        x = (np.sin(2 * np.pi * ph) + .45 * np.sin(4 * np.pi * ph) + .2 * np.sin(6 * np.pi * ph)) * np.sin(np.pi * tt / d) ** .8
        out += [bp(x, 900, 5000), np.zeros(seg(.07))]
    return verb(np.concatenate(out) * v, 1.2, .5)
def flap(v=1.0):   # canvas filling with a gust: a soft thump and a rattle of cloth
    d = .5; tt = t_(d); return (fit(thump(.5, 70), d) * .6 + bp(noise(d), 300, 2500) * env_exp(d, .12) * (1 + .7 * np.sin(2 * np.pi * 14 * tt)) * .5) * v
def knock(v=1.0): return (fit(thump(.8, 140), .25) * .7 + bp(noise(.25), 400, 1800) * env_exp(.25, .04) * .3) * v
def ratchet(d=1.2, v=1.0):   # the wheel turning by itself: slow wooden clicks
    x = np.zeros(seg(d))
    for k in range(int(d / .16)):
        c = lp(fit(click(.6, .6), .04), 2800) * (.6 + .4 * rng.random()); c[:seg(.003)] *= np.linspace(0, 1, seg(.003)); a = seg(k * .16 + rng.random() * .03); x[a:a + len(c)] += c[:len(x) - a]
    return x * v
def lap(d, v=1.0):   # small water slapping the hull
    x = np.zeros(seg(d))
    for k in range(int(d * 2.2)):
        c = lp(noise(.18), 1400) * env_exp(.18, .04) * (.4 + .6 * rng.random()); a = seg(rng.random() * (d - .2)); x[a:a + len(c)] += c
    return x * v
def paper(v=1.0):   # a sheet slid out and laid down
    d = .45; tt = t_(d); return (bp(noise(d), 1500, 7000) * np.sin(np.pi * tt / d) ** 2 * slow(d, 20, .8) * .4 + fit(thump(.3, 120), d) * .2) * v
SHK = {s['i']: s for s in SH}
def quiet_spots(a, b, need=.35, n=2):
    out = []; g = a
    while g < b - need and len(out) < n:
        g = gap(g, need)
        if g < b - need: out.append(g); g += 1.6
    return out
for k in (4, 6, 7, 11, 19, 20):   # gulls only in fair weather
    for g in quiet_spots(SHK[k]['t0'], SHK[k]['t1'], 1.1, 1): add(bed, gull(.05), g, 1, rng.random() * .8 - .4)
for g in quiet_spots(SHK[7]['t0'] - .1, SHK[7]['t1'], .3, 1): add(buf, flap(.35), g, 1, .2)
for g in quiet_spots(SHK[8]['t0'], SHK[8]['t1'], .2, 1): add(buf, knock(.3), g, 1, -.2)
add(buf, lp(ratchet(SHK[9]['t1'] - SHK[9]['t0'], .05), 3000), SHK[9]['t0'] + .05, 1, .25)
for k in (2, 3, 7, 8, 9, 15): add(bed, fade(lap(SHK[k]['t1'] - SHK[k]['t0'] + .4, .12), .2, .2), SHK[k]['t0'] - .2, 1, -.2)
for k in (19, 21): add(buf, paper(.35), gap(SHK[k]['t0'] + .02, .3) if k == 21 else SHK[k]['t0'] + .02, 1, .15)
for t0 in (W1('l2', 'vanished'), W1('l8', 'gone'), W1('l6', 'lost'), W1('l11', 'missing')): add(buf, lp(whoosh(.25, .12), 3000) * .5, t0 - .2, 1, 0)
DIPS = (('l1', 'a', 0), ('l5', 'to', 0, .3), ('l3', 'the', 1), ('l6', 'and', 0), ('l6', 'each', 0), ('l9', 'and', 0))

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
