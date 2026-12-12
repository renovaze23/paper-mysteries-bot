# Sound for the Setagaya case (2000). Cue list from events.json plus the narration.
# Score on sampled instruments in D minor. Motif: a music-box lullaby (glockenspiel) that plays clean at the start, goes
# wrong on the ice cream, runs fast for the clock that never stops, and runs down unfinished at the end into the loop.
# The city at night, the clock, the freezer, the dial-up modem, the CRT hum, the branch, the crow, the steps are synthesized.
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
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); mus = np.zeros((N, 2)); rng = np.random.default_rng(2000)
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
SH = ev['shots']; SHK = {s['i']: s for s in SH}
def gap(t, need=.25):   # the nearest moment from t on with no word for `need` seconds
    g = t
    while any(inword(g + k * .05, .04) for k in range(int(need / .05) + 1)): g += .05
    return g
def quiet_spots(a, b, need=.35, n=2, step=1.6):
    out = []; g = a
    while g < b - need and len(out) < n:
        g = gap(g, need)
        if g < b - need: out.append(g); g += step
    return out
def city(d, v=1.0):   # Tokyo at 1 a.m. in winter: a far low hum of the city, a little wind, no insects
    g = slow(d, .3, .5); return (lp(brown(d), 180) * .6 * g + bp(noise(d), 200, 900) * slow(d, .5, .7) ** 2 * .08) * v
def roomtone(d, v=1.0): return (lp(brown(d), 160) * .45 + bp(noise(d), 150, 700) * .04) * v
def hum(d, f=50, v=1.0, buzz=0.0):   # mains hum (east Tokyo runs at 50 Hz): a fridge, a CRT, a fluorescent tube
    tt = t_(d); x = sum(np.sin(2 * np.pi * f * h * tt + h) / h ** 1.6 for h in (1, 2, 3, 4, 6))
    if buzz: x += np.sign(np.sin(2 * np.pi * f * 2 * tt)) * .08 * buzz
    return lp(x, 900) * v
def tick(v=1.0, f=1.0):   # one clock tick: a small dry click
    return lp(fit(click(1.6 * f, .7), .05), 5000) * v
def ticks(a, b, period, v=1.0, accel=1.0):   # ticks from a to b, the period shrinking by `accel` each tick
    t = a; p = period; k = 0
    while t < b: add(buf, tick(v * (1 if k % 2 else .8), 1 if k % 2 else .85), t, 1, .25); t += p; p = max(.035, p * accel); k += 1
def train(d, v=1.0):   # a far train on its line: a rumble that rises and falls with the wheel clacks in it
    tt = t_(d); env = np.sin(np.pi * tt / d) ** 1.5; x = lp(brown(d), 220) * env
    for k in range(int(d / .19)):
        c = lp(fit(thump(.5, 90), .08), 500); a = seg(k * .19 + (k % 2) * .05); x[a:a + len(c)] += c[:len(x) - a] * env[min(a, len(env) - 1)] * .5
    return verb(x * v, 1.5, .4)[:seg(d)]
def drawer(v=1.0):   # a freezer drawer rolling out on its runners, the seal unsticking
    d = .6; tt = t_(d); x = bp(noise(d), 300, 2500) * np.sin(np.pi * tt / d) ** .7 * (1 + .5 * np.sin(2 * np.pi * 23 * tt)) * .35
    x[:seg(.05)] += bp(noise(.05), 800, 4000) * env_exp(.05, .01) * .6; return x * v
def frost(d, v=1.0): return (hp(noise(d), 3000) * .05 * env_exp(d, d / 2) + lp(brown(d), 120) * .3) * v   # cold air falling out
def spoon(v=1.0): return (bp(fit(click(2.2, .8), .12), 1500, 7000) * env_exp(.12, .03) + bp(noise(.12), 2000, 6000) * env_exp(.12, .01) * .2) * v
def modem(d, v=1.0):   # the 2000 dial-up handshake, far down in the mix: tones, then the warbling screech
    tt = t_(d); x = np.zeros(len(tt)); q = len(tt) // 4
    x[:q] = np.sin(2 * np.pi * 1200 * tt[:q]) * .4 + np.sin(2 * np.pi * 2100 * tt[:q]) * .2 * (np.sin(2 * np.pi * 12 * tt[:q]) > 0)
    f = 1800 + 600 * np.sign(np.sin(2 * np.pi * 37 * tt[q:])) + 400 * np.sin(2 * np.pi * 3 * tt[q:]); ph = np.cumsum(f) / SR
    x[q:] = np.sin(2 * np.pi * ph) * .25 + bp(noise(d - q / SR + 1e-9)[:len(tt) - q], 1000, 5000) * .25
    return bp(x, 400, 3400) * np.minimum(1, tt / .05) * v
def crt(d, v=1.0): return (hum(d, 50, .5) + bp(noise(d), 6000, 9000) * .03) * v
def creakb(v=1.0):   # one floorboard, under a slow weight
    d = .5; tt = t_(d); f = 160 + 60 * np.sin(np.pi * tt / d); ph = np.cumsum(f) / SR
    x = bp(sum(np.sign(np.sin(2 * np.pi * ph * h)) / h ** 1.4 for h in (1, 2, 3)), 200, 1600) * np.sin(np.pi * tt / d) ** 2
    return lp(x, 1800) * .3 * v
def tapb(v=1.0):   # a bare branch tapping the window frame
    return lp(fit(click(1.1, .6), .06), 2500) * v
def wind(d, v=1.0): g = slow(d, .5, .7); return (bp(noise(d), 200, 1100) * g + bp(noise(d), 900, 2400) * g ** 3 * .2) * v
def crow(v=1.0):   # one crow far off at first light: two hoarse caws
    out = []
    for k in range(2):
        d = .24; tt = t_(d); f = 520 - 80 * tt / d; ph = np.cumsum(f) / SR
        x = sum(np.sin(2 * np.pi * ph * h) / h for h in range(1, 9)) * (1 + .8 * np.sign(np.sin(2 * np.pi * 70 * tt))) * np.sin(np.pi * tt / d) ** .5
        out += [bp(x + bp(noise(d), 600, 3000) * .6, 400, 3500), np.zeros(seg(.12))]
    return verb(np.concatenate(out) * v, 1.4, .6)
def rustle(d=.6, v=1.0): tt = t_(d); return bp(noise(d), 1200, 7000) * slow(d, 25, .9) ** 2 * np.sin(np.pi * tt / d) * .3 * v   # gauze, paper, a bag
def fstep(v=1.0):   # a slipper on the morning asphalt
    return (lp(fit(thump(.4, 110), .14), 700) * .7 + bp(noise(.14), 400, 2500) * env_exp(.14, .03) * .25) * v
def latch(v=1.0): return (fit(clack(1.3, .7), .2) * .6 + bp(noise(.2), 2000, 6000) * env_exp(.2, .02) * .2) * v
def scanner(d=.7, v=1.0):   # the comparison machine sweeping a print: a soft motor whirr that glides up
    tt = t_(d); f = 220 + 140 * tt / d; ph = np.cumsum(f) / SR
    return bp(np.sign(np.sin(2 * np.pi * ph)) * .3 + noise(d) * .2, 200, 2000) * np.sin(np.pi * tt / d) ** .6 * v
def switch(v=1.0): return (fit(click(1.4, .8), .08) * .8 + lp(fit(thump(.3, 180), .08), 1200) * .3) * v
def paper(v=1.0): d = .45; tt = t_(d); return (bp(noise(d), 1500, 7000) * np.sin(np.pi * tt / d) ** 2 * slow(d, 20, .8) * .4 + fit(thump(.3, 120), d) * .2) * v

# ---------- the score (D minor): a music-box lullaby that goes wrong; low strings; dead air where it hurts ----------
sc = []
W1 = lambda l, w, n=0: wst(l, w, n); E1 = lambda l, w, n=0: wend(l, w, n); L = V
endt = at('end')
LULL = ['D6', 'F6', 'A6', 'G6', 'F6', 'E6', 'D6', None, 'A5', 'D6', 'E6', 'F6', 'E6', 'C#6', 'D6']
def box(a, b, q=.3, vol=1.0, skip=()):   # the music box: glockenspiel, softly, a little uneven like a wound-down spring
    s = a; k = 0
    while s < b - .05:
        p = LULL[k % len(LULL)]
        if p and k not in skip: sc.append((s + (rng.random() - .5) * .02, 'glockenspiel', p, 1.0, .055 * vol, .3))
        k += 1; s += q * (1 + .015 * k)
# l1: the box plays; a low D drone under the house; "killed a family": the strings sink a semitone; "didn't leave": the cluster
leave = E1('l1', 'leave')
sc += [(0, 'contrabass', 'D1', leave, .35, 0), (.1, 'cellos', 'D2', W1('l1', 'killed'), .16, -.25), (W1('l1', 'killed'), 'cellos', 'C#2', leave - W1('l1', 'killed'), .2, -.25),
       (W1('l1', 'an'), 'violins_trem', 'A5', leave - W1('l1', 'an'), .05, .3), (W1('l1', 'then'), 'violins_trem', 'Bb5', leave - W1('l1', 'then'), .06, -.3)]
box(.05, W1('l1', 'killed') - .1, .32, 1.0)
sc += [(leave + .02, 'piano', 'D1', 2.2, .5, -.1), (leave + .02, 'piano', 'Eb2', 2.2, .36, .05), (leave + .02, 'piano', 'A2', 2.2, .3, .1), (leave + .02, 'contrabass', 'D1', L['l3'] - leave, .4, 0)]
# l2-l3: hours: the bowed vibraphone, a held air; the freezer: a thin high cluster; "ate their ice cream": the box again, slower, wrong notes
sc += [(L['l2'], 'vibraphone_bowed', 'F4', L['l3'] - L['l2'], .12, .2), (L['l2'] + .1, 'violas', 'A3', L['l4'] - L['l2'], .08, 0), (E1('l2', 'hours'), 'piano', 'D1', 1.6, .35, -.1)]
sc += [(L['l3'], 'violins_trem', 'E6', L['l4'] - L['l3'], .04, .3), (L['l3'], 'contrabass', 'D1', L['l5'] - L['l3'], .3, 0)]
for i, p in enumerate(['D6', 'F6', 'A6', 'Ab6', 'F6']): sc.append((W1('l3', 'ate') + i * .4, 'glockenspiel', p, 1.0, .05, .3))
# l4: 1:18: a pulse begins, two low notes like a slow heart; "online": the high tremolo cracks open
s = L['l4'] + .1; k = 0
while s < L['l5'] - .1: sc.append((s, 'cellos_pizz', 'D2' if k % 2 == 0 else 'A1', .4, .35, -.2)); s += .42; k += 1
sc += [(W1('l4', '1:18'), 'harp', 'D2', 1.2, .3, 0), (W1('l4', 'family'), 'violins_trem', 'F6', L['l5'] - W1('l4', 'family'), .05, .3)]
# l5: the title: one low gong and the box's first phrase, clean, on "Setagaya"
sg = W1('l5', 'setagaya')
sc += [(L['l5'], 'gong2', None, 2.6, .2, 0), (L['l5'], 'contrabass', 'D1', L['l6'] - L['l5'], .3, 0), (sg, 'cellos', 'D2', L['l6'] - sg, .14, -.2), (sg, 'tubular_bells', 'D5', 2.0, .14, .2)]
box(W1('l5', 'tokyo'), L['l6'] - .1, .3, .9)
# l6-l7: the window, the wound: creeping strings, a minor second rubbing
sc += [(L['l6'], 'cellos', 'D2', L['l8'] - L['l6'], .16, -.2), (L['l6'] + .1, 'violins_trem', 'A5', L['l7'] - L['l6'], .05, .3), (W1('l6', 'bathroom'), 'violins_trem', 'Bb5', L['l7'] - W1('l6', 'bathroom'), .05, -.3),
       (L['l7'], 'contrabass', 'D1', L['l8'] - L['l7'], .3, 0), (W1('l7', 'hurt'), 'piano', 'D2', 1.4, .2, -.1), (W1('l7', 'hurt'), 'piano', 'Eb2', 1.4, .17, .1)]
# l8-l9: "he left almost everything behind": a low brass swell into the list; the list gets a hit on each item
ev_ = W1('l8', 'everything')
sc += [(L['l8'], 'cellos', 'D2', L['l9'] - L['l8'], .18, -.2), (W1('l8', 'left', 1), 'trombone', 'D2', E1('l8', 'behind') - W1('l8', 'left', 1), .14, 0), (ev_, 'horn', 'A2', E1('l8', 'behind') - ev_, .12, .2)]
sc += [(L['l9'], 'contrabass', 'D1', L['l10'] - L['l9'], .32, 0)]
for w, n in (('fingerprints', 0), ('blood', 0), ('jacket', 0), ('hat', 0), ('bag', 0)): sc += [(W1('l9', w, n), 'timpani', 'D2', .8, .3, 0), (W1('l9', w, n), 'cellos_pizz', 'D2', .4, .35, -.2)]
# l10: the morning: the drone lifts to a cold open fifth, high and thin; "found": silence, then one low note
found = W1('l10', 'found')
sc += [(L['l10'], 'violins', 'A5', found - L['l10'], .04, .3), (L['l10'], 'violas', 'D4', found - L['l10'], .06, -.1), (E1('l10', 'them') + .05, 'piano', 'D1', 2.0, .4, 0), (E1('l10', 'them') + .05, 'contrabass', 'D1', L['l11'] - E1('l10', 'them'), .28, 0)]
# l11: the search: a clockwork ostinato, again and again, rising a step each time; "abroad": it opens out
s = L['l11'] + .1; k = 0; seq = ['D3', 'F3', 'A3', 'F3']
while s < W1('l11', 'abroad') + .3:
    lift = 0 if s < W1('l11', 'again') else (1 if s < W1('l11', 'again', 1) else 2)
    sc.append((s, 'violins_spic', ['D4', 'E4', 'F4'][lift] if k % 4 == 0 else seq[k % 4].replace('3', '4'), .2, .14, .25)); sc.append((s, 'cellos_spic', 'D2', .2, .18, -.25)) if k % 2 == 0 else None
    s += .19; k += 1
sc += [(L['l11'], 'contrabass', 'D1', L['l12'] - L['l11'] - .1, .3, 0)]
# l12: "not one match": dead stop; the stamp alone; a long low cluster after "match"
match = E1('l12', 'match')
sc += [(match + .02, 'piano', 'D1', 2.2, .55, -.1), (match + .02, 'piano', 'Eb2', 2.2, .45, 0), (match + .02, 'piano', 'Ab2', 2.2, .4, .1), (match + .02, 'contrabass', 'D1', L['l13'] - match + .4, .4, 0), (match + .02, 'gong2', None, 2.2, .22, 0)]
# l13: the law: a slow chorale in the low brass and strings, a little hope; "never expire": the clock music: the box sped up
sc += [(L['l13'], 'cellos', 'F2', W1('l13', 'so') - L['l13'], .16, -.2), (L['l13'], 'violas', 'A3', W1('l13', 'so') - L['l13'], .08, 0), (W1('l13', 'scrapped'), 'horn', 'D3', W1('l13', 'so') - W1('l13', 'scrapped'), .1, .2),
       (W1('l13', 'so'), 'contrabass', 'D1', L['l14'] - W1('l13', 'so'), .3, 0), (W1('l13', 'never'), 'violins_trem', 'A6', L['l14'] - W1('l13', 'never'), .04, .3)]
box(W1('l13', 'so'), L['l14'] - .05, .16, .8)
# l14-l15: twenty-six years: the low pulse again under the list; "name": everything stops, one high bell
sc += [(L['l14'], 'contrabass', 'D1', L['l15'] - L['l14'], .3, 0), (L['l14'], 'cellos', 'D2', L['l15'] - L['l14'], .15, -.2)]
s = L['l14'] + .1; k = 0
while s < L['l15'] - .1: sc.append((s, 'cellos_pizz', 'D2' if k % 2 == 0 else 'A1', .4, .3, -.2)); s += .42; k += 1
name = E1('l15', 'name')
sc += [(L['l15'], 'violins_trem', 'A5', name - L['l15'], .05, .3), (name + .03, 'tubular_bells', 'D5', 2.0, .2, .2), (name + .03, 'piano', 'D1', 1.8, .4, 0)]
# l16: "the man who stayed?": the music box, its first four notes, slowing, the spring running down; the last note never comes
stayed = E1('l16', 'stayed')
sc += [(L['l16'], 'contrabass', 'D1', endt - L['l16'] + .2, .32, 0), (L['l16'], 'violins_trem', 'Bb5', stayed - L['l16'], .04, -.3)]
for i, (p, dt) in enumerate((('D6', 0), ('F6', .36), ('A6', .8), ('G6', 1.32))):
    if stayed - .9 + dt < endt - .2: sc.append((L['l16'] + .05 + dt, 'glockenspiel', p, 1.0, .06, .3))
SOFT = ('harp', 'glockenspiel', 'violins_pizz', 'cellos_pizz', 'violins_spic', 'cellos_spic', 'tubular_bells', 'timpani')
sc = [(t, i, p, d, v * (.55 if i in SOFT and inword(t, .03) else 1), pn) for t, i, p, d, v, pn in sc]
score = S.render(sc, DUR + 1, master=False)
score = S.room(score, .8, .3)
def gate(x, a, b, fa=.12, fb=.25, floor=0.0):
    i, j = seg(a), seg(b); x[i:i + seg(fa)] *= np.linspace(1, floor, seg(fa))[:, None]; x[i + seg(fa):j] *= floor
    x[j:j + seg(fb)] *= np.linspace(floor, 1, seg(fb))[:, None]
gate(score, L['l12'] - .3, match, .12, .02, 0.0)   # "Not one match": dead air before the hit
gate(score, found - .25, E1('l10', 'them') + .03, .1, .02, .15)   # "found them": the music holds its breath
add2(mus, score[:N], 0)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'score.wav'), score[:int(DUR * SR)], SR)

# ---------- effects: beds by place, then the small things ----------
OUTSIDE = {'house_night', 'lane_wide', 'window_up', 'park_side', 'gate_morning'}
LIVING = {'living_pc', 'screen', 'living_clock', 'photo', 'first_aid', 'living_wide'}
for k, s in enumerate(SH):
    t0 = max(0, s['t0'] - .3); d = s['t1'] - t0 + .3; vw = s['view']
    if vw in OUTSIDE:
        morning = vw == 'gate_morning'
        add2(bed, fade(st(city(d, .5 if not morning else .35)), .3, .3), t0)
        add2(bed, fade(st(wind(d, .05 if not morning else .03)), .3, .3), t0)
    elif vw == 'evidence' or vw == 'poster':
        add(bed, fade(roomtone(d, .25) + hum(d, 100, .012, 1.0), .2, .3), t0, 1)   # the strip lights' buzz
    else:
        add(bed, fade(roomtone(d, .3), .2, .3), t0, 1)
        if vw in LIVING: add(bed, fade(crt(d, .01), .2, .3), t0, 1, .3)
        if vw in ('freezer', 'cups'): add(bed, fade(hum(d, 50, .02), .2, .3), t0, 1, .3)
        if vw == 'bath_window': add2(bed, fade(st(wind(d, .1)), .3, .3), t0)
for e in allt('cut'): add(buf, lp(whoosh(.3, .1), 2200), e['t'] - .2, .4 if inword(e['t'] - .05, 0) else .8, .1)
for e in allt('whoosh'): add(buf, paper(.4), e['t'] - .1, 1, -.1)
# the far train behind the opening and the end, the vending machine's hum in the lane
add(bed, fade(train(4.0, .12), .5, .8), .2, 1, -.4)
add(bed, fade(train(2.6, .08), .4, .6), SHK[29]['t0'] - .2, 1, -.4)
for k in (9, 10, 26): s = SHK[k]; add(bed, fade(hum(s['t1'] - s['t0'] + .4, 50, .01, .5), .2, .2), s['t0'] - .2, 1, .4)
# l1 "didn't leave": a floorboard upstairs takes his weight
add(buf, creakb(.55), gap(E1('l1', 'leave') + .02, .45), 1, -.2)
# l2: the clock: ticks, then racing as the hands spin; l13: racing again, faster
ticks(SHK[4]['t0'] + .05, SHK[4]['t1'] - .05, .5, .1, .86)
ticks(SHK[25]['t0'] + .05, SHK[25]['t1'] - .05, .25, .08, .93)
# l3: the drawer slides out, cold air; a spoon on the cup
add(buf, drawer(.6), SHK[5]['t0'] + .02, 1, .2); add(bed, fade(frost(1.4, .4), .1, .5), SHK[5]['t0'] + .2, 1, .2)
for g in quiet_spots(SHK[6]['t0'], SHK[6]['t1'], .15, 2, .3): add(buf, spoon(.18), g, 1, -.1)
# l4: the modem connecting, small and far, under the screen
s = SHK[8]; add(buf, fade(modem(s['t1'] - s['t0'] + .3, .02), .05, .3), s['t0'], 1, .25)
# l6: a bare branch taps the open window; l7: gauze unrolling
for g in quiet_spots(SHK[12]['t0'], SHK[12]['t1'] + .3, .12, 3, .35): add(buf, tapb(.15), g, 1, .3)
for g in quiet_spots(SHK[13]['t0'] + .1, SHK[13]['t1'], .55, 2, 1.0): add(buf, rustle(.6, .5), g, 1, -.1)
# l8: first light at the window: a crow
for g in quiet_spots(SHK[14]['t0'] + .2, SHK[14]['t1'] + .5, .9, 1): add(bed, crow(.05), g, 1, -.4)
# the evidence: a bag set down; the papers
for k in (15, 18, 27):
    for g in quiet_spots(SHK[k]['t0'], SHK[k]['t1'], .45, 1): add(buf, rustle(.45, .4), g, 1, .15)
# l10: the grandmother's steps on the lane; the gate latch as the door shot comes in
for e in allt('step'): add(buf, fstep(.25), e['t'], 1, -.15 if int(e['t'] * 10) % 2 else .15)
add(buf, latch(.35), gap(SHK[20]['t0'], .2), 1, .1)
# l11: the comparison scanner, sweep after sweep
s = SHK[22]; t = s['t0'] + .02
while t < s['t1'] - .2: add(buf, scanner(.68, .06), t, 1, .2); t += .7
for e in allt('stamp'): add(buf, fit(thump(1.0, 65), .4) * .75 + fit(clack(.8, .6), .4) * .3, match + .02, 1)
for e in allt('tick'):
    for k in range(8): add(buf, tick(.07, 1.2), e['t'] + k * .11, 1, .2)
# l16: the upstairs light switched off on "stayed"
add(buf, switch(.4), E1('l16', 'stayed') + .33, 1, -.25)
for t0 in (W1('l1', 'leave'), W1('l12', 'match'), W1('l15', 'name')): add(buf, lp(whoosh(.25, .1), 3000) * .5, t0 - .2, 1, 0)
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
