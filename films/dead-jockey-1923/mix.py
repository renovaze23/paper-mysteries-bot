# Sound for The Dead Jockey (Belmont Park, 1923). Cue list from events.json plus the narration.
# Real sampled instruments (piano: Salamander; orchestra: VSCO2 CE; bells and drums: VCSL) for the score;
# crowd, hooves, horse, rain and the rest synthesized.
import json, os, sys
import numpy as np, soundfile as sf, soxr
from scipy.signal import fftconvolve
LIB = os.environ.get('LIB', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, t_, noise, brown, lp, hp, bp, env_exp, norm, whoosh, thump, pop, click, ding, heartbeat, compress, limit, add
import sampler as S

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
DUR = ev['dur']; E = ev['ev']
allt = lambda k: [e for e in E if e['type'] == k]
at = lambda k, n=0: allt(k)[n]['t']
N = int(DUR * SR) + SR
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); mus = np.zeros((N, 2)); rng = np.random.default_rng(1923)
seg = lambda d: int(round(d * SR))
V = {e['id']: e['t'] for e in allt('voice')}

def fade(x, a=.02, b=.02):
    x = x.copy(); na, nb = int(a * SR), int(b * SR)
    if na: x[:na] *= np.linspace(0, 1, na)[(...,) + (None,) * (x.ndim - 1)]
    if nb: x[-nb:] *= np.linspace(1, 0, nb)[(...,) + (None,) * (x.ndim - 1)]
    return x
def fit(x, d): n = seg(d); x = x[:n]; return np.pad(x, (0, n - len(x)))
def add2(dst, x, t0, g=1.0):   # stereo into stereo
    s = int(t0 * SR); e = min(len(dst), s + len(x))
    if e > s: dst[s:e] += x[:e - s] * g
def verb(x, d=1.2, k=.25):
    ir = rng.standard_normal(seg(d)) * np.exp(-t_(d) / (d / 5)); ir = lp(ir, 3500)
    out = np.concatenate([x, np.zeros(seg(d))]); w = fftconvolve(x, ir)[:len(out)] / 30
    return out + np.pad(w, (0, len(out) - len(w))) * k

# ---------- synthesized sounds ----------
def hoof(v=1.0, soft=0.0):
    d = .12; tt = t_(d)
    x = thump(1, 95 + rng.random() * 20)[:seg(d)] * 1.0 + bp(noise(d), 600, 3500) * np.exp(-tt * 70) * (.7 - .5 * soft) + lp(noise(d), 400) * np.exp(-tt * 30) * .6
    return fit(x, d) * v
def gallop(t0, dur, n=3, vol=1.0, muffled=False, rate=2.3):
    for h in range(n):
        ph = rng.random() / rate; pan = [-.25, .3, -.05][h % 3]; g = [1, .7, .55][h % 3] * vol
        s = t0 + ph
        while s < t0 + dur:
            for off in (0, .055, .15, .2):
                x = hoof(.5 + rng.random() * .2, .5 if muffled else 0)
                if muffled: x = lp(x, 700)
                if s + off < t0 + dur: add(buf, x, s + off, g, pan)
            s += 1 / rate
def walkhooves(t0, dur, rate=1.4, vol=.5):
    s = t0
    while s < t0 + dur: add(buf, lp(hoof(.5, .7), 1500), s, vol, .1); s += 1 / rate / 2 * (1 + .1 * rng.random())
def crowd(d, v=1.0, cheer=1.0):
    tt = t_(d); x = bp(noise(d), 350, 2600) * (.6 + .4 * np.sin(2 * np.pi * .7 * tt + rng.random() * 6))
    for k in range(int(28 * cheer)):    # many "hey!" voices: buzzy pitches through vowel formants
        a = rng.random() * d; vd = .3 + rng.random() * .7; vt = t_(vd); f0 = 160 + rng.random() * 260
        f = f0 * (1 + .15 * np.sin(np.pi * vt / vd)); ph = np.cumsum(f) / SR; saw = 2 * (ph % 1) - 1
        vv = bp(saw, 500 + rng.random() * 300, 1300 + rng.random() * 700) * np.sin(np.pi * vt / vd) ** 1.5
        s = seg(a); e = min(len(x), s + len(vv)); x[s:e] += vv[:e - s] * .5
    return lp(x, 4000) * v
def snort(v=1.0):
    d = .5; tt = t_(d); env = np.where(tt < .2, np.sin(np.pi * tt / .2), 0) + np.where(tt > .25, np.sin(np.pi * np.clip(tt - .25, 0, .22) / .22) * .7, 0)
    return lp(bp(noise(d), 250, 1600) * env + bp(noise(d), 60, 180) * env * .4 * (np.sin(2 * np.pi * 30 * tt) > 0), 2500) * v
def whinny(v=1.0, sad=False):
    d = 1.1 if not sad else .8; tt = t_(d)
    f = (950 if not sad else 650) * (1 - .45 * tt / d) * (1 + .09 * np.sin(2 * np.pi * (14 - 6 * tt / d) * tt))
    ph = np.cumsum(f) / SR; x = sum(np.sin(2 * np.pi * ph * h) / h ** 1.2 for h in range(1, 7))
    x = bp(x, 400, 4000) * np.sin(np.pi * tt / d) ** .6 + bp(noise(d), 1500, 5000) * .08 * np.sin(np.pi * tt / d)
    return norm(x) * v
def chalk(d=.35, v=1.0):
    tt = t_(d); sq = np.sin(2 * np.pi * (2600 + 400 * np.sin(2 * np.pi * 9 * tt)) * tt) * (np.sin(2 * np.pi * 40 * tt) > .3)
    return (hp(noise(d), 2500) * .5 + sq * .15) * np.sin(np.pi * tt / d) * v
def straw(v=1.0):
    d = .35; tt = t_(d); return (bp(noise(d), 1800, 7000) * np.exp(-tt * 9) * .7 + fit(thump(.4, 120), d)) * v
def clank(v=1.0):
    d = 1.2; tt = t_(d); return norm(sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt * k) for f, a, k in ((420, 1, 5), (1130, .6, 7), (1870, .4, 9), (2950, .25, 12))) + hp(noise(d), 2000) * np.exp(-tt * 60)) * v
def stomach(v=1.0):
    d = 1.0; tt = t_(d); f = 90 + 50 * np.sin(2 * np.pi * 2.3 * tt) + 30 * np.sin(2 * np.pi * 7 * tt)
    return lp(np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 + .5 * bp(noise(d), 20, 60)) + bp(noise(d), 80, 300) * .5, 600) * np.sin(np.pi * tt / d) * v
def gasp(v=1.0):
    d = .45; tt = t_(d); return bp(noise(d), 700, 3500) * (tt / d) ** 2 * np.where(tt > .4, (d - tt) / .05, 1) * v
def rainbed(d, v=1.0):
    x = hp(noise(d), 1500) * .4 + bp(noise(d), 300, 1200) * .3
    for k in range(int(d * 40)):
        dt = t_(.02); s = seg(rng.random() * (d - .03)); x[s:s + len(dt)] += np.sin(2 * np.pi * (2000 + rng.random() * 3000) * dt) * np.exp(-dt * 300) * .3
    return x * v
def thunder(v=1.0):
    d = 3.5; tt = t_(d); return lp(brown(d), 200) * (np.exp(-tt * 1.2) * (1 + .6 * np.sin(2 * np.pi * 1.7 * tt))) * v + lp(noise(d), 1200) * np.exp(-tt * 6) * .3 * v
def crickets(d, v=1.0):
    x = np.zeros(seg(d))
    for k in range(int(d * 4)):
        s0 = seg(rng.random() * (d - .2)); ct = t_(.12); c = np.sin(2 * np.pi * 4300 * ct) * (np.sin(2 * np.pi * 30 * ct) > 0) * np.sin(np.pi * ct / .12); x[s0:s0 + len(c)] += c * (.3 + rng.random() * .7)
    return x * v

# ---------- the score ----------
sc = []   # (t, inst, pitch, dur, vel, pan)
# 1. the open: a timpani hit, a brass chord over the roar (D major, the cheering finish)
sc += [(0, 'timpani', 'D2', 1.2, .95, 0), (0, 'trumpet', 'D5', .9, .8, .2), (0, 'trumpet', 'F#4', .9, .7, -.2), (0, 'horn', 'A3', 1.2, .8, 0), (0, 'trombone', 'D3', 1.2, .8, 0)]
sc += [(1.71 + .0, 'cellos', 'D2', .9, .7, 0), (1.71, 'contrabass', 'D1', .9, .7, 0)]   # the floor drops away on "dead"
# 2. ragtime piano for the backstory (C major, 2-beat stride, 0.25 s per eighth)
r0, r1 = at('rag'), at('rag') + allt('rag')[0]['dur']; B = .5
prog = [('C2', ['E3', 'G3', 'C4']), ('A1', ['E3', 'G3', 'C#4']), ('D2', ['F#3', 'A3', 'C4']), ('G1', ['F3', 'G3', 'B3'])]
mel = [['E5', None, 'G5', 'E5', None, 'C5', 'D5', 'E5'], ['A5', None, 'G5', 'E5', 'C#5', None, 'E5', None], ['D5', None, 'F#5', 'A5', None, 'F#5', 'D5', 'C5'], ['B4', 'D5', None, 'G5', None, 'F5', 'D5', 'B4']]
bar = 0; s = r0
while s < r1 - .3:
    root, ch = prog[bar % 4]
    for b in range(4):
        tb = s + b * B
        if tb >= r1 - .2: break
        if b % 2 == 0: sc.append((tb, 'piano', root, .3, .62, -.25))
        else: sc += [(tb, 'piano', p, .22, .45, -.15) for p in ch]
    for k, p in enumerate(mel[bar % 4]):
        tk = s + k * B / 2 + (.04 if k % 2 else 0)
        if p and tk < r1 - .2: sc.append((tk, 'piano', p, .2, .55 + .1 * (k % 3 == 0), .2))
    bar += 1; s += 4 * B
# a pizzicato "boing" on "real jockey"
sc += [(at('boing'), 'violins_pizz', 'G4', .2, .8, .3), (at('boing') + .14, 'violins_pizz', 'D4', .3, .8, .3)]
sc += [(at('ding'), 'glockenspiel', 'C6', .8, .6, .2), (at('ding') + .08, 'glockenspiel', 'G6', .8, .5, .2)]
sc += [(at('tick'), 'glockenspiel', 'E6', .5, .35, -.3)]
# 3. the race: bugle call, then a galop in D minor (spiccato strings, timpani pulse, snare roll building to the finish)
b0 = at('bugle') - .55
for k, (p, d) in enumerate([('G4', .12), ('C5', .12), ('E5', .12), ('G5', .3)]): sc.append((b0 + [0, .13, .26, .39][k], 'trumpet', p, d, .85, .25))
g0, g1 = at('race'), at('race') + allt('race')[0]['dur']; Q = .2   # eighths at 150 bpm
hd = at('flash'); harm = [('D', ['D5', 'A4', 'F5', 'A4']), ('D', ['D5', 'A4', 'F5', 'A4']), ('Bb', ['D5', 'Bb4', 'F5', 'Bb4']), ('A', ['C#5', 'A4', 'E5', 'A4'])]
roots = {'D': ('D2', 'D3'), 'Bb': ('Bb1', 'Bb2'), 'A': ('A1', 'A2')}
k = 0; s = g0
while s < hd - .05:
    hname, pat = harm[(k // 8) % 4]; u = (s - g0) / (hd - g0)
    sc.append((s, 'violins_spic', pat[k % 4], .15, .55 + .3 * u, .25))
    if k % 2 == 0: sc.append((s, 'cellos_spic', roots[hname][1], .18, .6 + .3 * u, -.25))
    if k % 4 == 0: sc.append((s, 'timpani', roots[hname][0].replace('1', '2'), .4, .55 + .35 * u, 0))
    if k % 8 == 0: sc.append((s, 'contrabass', roots[hname][0], 1.5, .6, -.1))
    if k % 16 == 0 and u > .35: sc.append((s, 'horn', {'D': 'D4', 'Bb': 'F4', 'A': 'E4'}[hname], 1.5, .55 + .3 * u, .1))
    if u > .6: sc.append((s, 'snare2', None, .1, .25 + .5 * (u - .6) / .4, -.1)); sc.append((s + Q / 2, 'snare2', None, .1, .2 + .5 * (u - .6) / .4, -.1))
    k += 1; s += Q
# the finish: a triumphant D major stab, bell and cymbal-like tubular bell on the flash
sc += [(hd, 'timpani', 'D2', 1.5, 1, 0), (hd, 'trumpet', 'D5', 1.0, .9, .2), (hd, 'trumpet', 'A4', 1.0, .85, -.2), (hd, 'horn', 'F#4', 1.2, .85, 0), (hd, 'trombone', 'D3', 1.2, .85, 0), (hd, 'tubular_bells', 'D5', 2, .7, .3)]
# 4. the hush: low strings, a single high violin, the drone under the reveal
h0 = at('hush'); hdur = allt('hush')[0]['dur']
sc += [(h0 + .1, 'cellos', 'D2', hdur, .45, -.2), (h0 + .1, 'contrabass', 'D1', hdur, .4, 0), (h0 + .8, 'violins_trem', 'A5', hdur - .8, .25, .3)]
d0 = at('drone'); ddur = allt('drone')[0]['dur']
sc += [(d0, 'cellos', 'D2', ddur, .55, -.2), (d0, 'violas', 'F3', ddur, .4, .1), (d0, 'contrabass', 'D1', ddur, .5, 0), (d0, 'timpani', 'D2', 1.5, .7, 0)]
# 5. the funeral and the end: a slow, sad piano in A minor with soft strings; the sting on "Death"
f0 = at('sad'); f1 = at('cut'); BB = .62
sadprog = [('A2', ['A3', 'C4', 'E4']), ('F2', ['A3', 'C4', 'F4']), ('C3', ['G3', 'C4', 'E4']), ('E2', ['G#3', 'B3', 'E4'])]
sadmel = ['E5', None, 'C5', 'B4', 'A4', None, 'C5', 'F5', 'E5', 'D5', 'C5', None, 'B4', None, 'G#4', None]
st = at('sting')
k = 0; s = f0 + .2
while s < st - .3:
    root, ch = sadprog[(k // 4) % 4]
    if k % 4 == 0:
        sc.append((s, 'piano', root, BB * 4, .5, -.2)); sc += [(s + .03 * i, 'piano', p, BB * 3.5, .32, -.1) for i, p in enumerate(ch)]
        sc.append((s, 'violins', ch[-1].replace('4', '5'), BB * 4, .28, .25)); sc.append((s, 'cellos', root.replace('2', '3') if '2' in root else root, BB * 4, .3, -.25))
    p = sadmel[k % len(sadmel)]
    if p: sc.append((s, 'piano', p, BB * 1.5, .5, .15))
    k += 1; s += BB
sc += [(st, 'timpani', 'A1', 2, 1, 0), (st, 'piano', 'A1', 2, .9, -.2), (st, 'piano', 'A0', 2, .8, -.2), (st, 'piano', 'C2', 2, .8, 0), (st, 'piano', 'D#2', 2, .8, .1),
       (st, 'cellos', 'A2', 1.6, .8, -.2), (st, 'contrabass', 'A1', 1.6, .8, 0), (st, 'violins_trem', 'D#5', 1.6, .55, .3), (st, 'tubular_bells', 'A4', 2, .6, .3)]
# the weigh-in skipped: a ticking pizzicato pulse up to the stamp
w0 = allt('amb_stable')[1]['t']; ws = at('stamp'); s = w0 + .1; k = 0
while s < ws - .1: sc.append((s, 'cellos_pizz', ['D2', 'A2', 'D2', 'F2'][k % 4], .3, .55, -.2)); sc.append((s + .25, 'violins_pizz', ['A4', 'F4', 'D5', 'A4'][k % 4], .2, .35, .25)); s += .5; k += 1
sc += [(ws, 'timpani', 'D2', 1, .85, 0), (ws, 'contrabass_pizz', 'D1', .6, .8, 0)]
score = S.render(sc, DUR + 1, master=False)
score = S.room(score, .45, .18)
add2(mus, score, 0); sf.write(os.path.join(HERE, 'out', 'score.wav'), score[:int(DUR * SR)], SR)
# sustain the funeral strings under the last held chord to the cut
# ---------- effects ----------
for e in allt('boom'): add(buf, verb(thump(1.0, 40), 2.5, .6), e['t'], .9)
for e in allt('crowd'):
    d = e['dur'] + .3; x = crowd(d, .16 * e.get('vol', 1))
    if e.get('swell'): x = x * np.clip(np.linspace(.4, 1.3, len(x)), 0, 1.2)
    add(bed, fade(verb(x, 1.2, .3)[:seg(d)], .15, .25), e['t'], 1)
for e in allt('cheer'): d = 2.0; add(bed, fade(crowd(d, .22, 2.0) * np.exp(-t_(d) * .5), .02, .3), e['t'], 1)
for e in allt('gallop'): gallop(e['t'], e['dur'], e.get('n', 3), e.get('vol', 1) * .55, bool(e.get('muffled')))
for e in allt('trot'): walkhooves(e['t'], e['dur'], 1.6, .45)
hs = at('heartstop'); add(buf, heartbeat(.8), hs, 1); add(buf, lp(noise(.6), 200) * env_exp(.6, .2) * .5, hs, 1)
for e in allt('whoosh'): add(buf, whoosh(.6, .6), e['t'] - .1, 1, .2)
for e in allt('amb_stable'):
    d = e['dur'] + .3; add(bed, fade(lp(brown(d), 180) * .2 + hp(noise(d), 4000) * .004, .2, .3) * e.get('vol', 1), e['t'], 1)
for e in allt('fork'): add(buf, straw(.5), e['t'], 1, .2)
for e in allt('snort'): add(buf, verb(snort(.4), .6, .3), e['t'], 1, -.3)
cs = allt('chalk'); add(buf, chalk(.3, .25), cs[0]['t'], 1, .3); add(buf, chalk(.25, .25), cs[1]['t'] + .1, 1, .2)
add(buf, chalk(.55, .25), at('chalkring'), 1, .3)
for e in allt('steps'):
    rate = .17 if e.get('fast') else .32; s = e['t']
    while s < e['t'] + e['dur']:
        d = .09; tt = t_(d); add(buf, lp(hp(noise(d), 200), 2200) * np.exp(-tt * 45) * .3 * e.get('vol', 1) + fit(thump(.2, 120), d) * .5, s, 1, .1); s += rate
for e in allt('whinny'): add(buf, verb(whinny(.35 * e.get('vol', 1) / .5, bool(e.get('sad'))), 1.0, .3), e['t'], 1, -.2)
add(buf, stomach(.5), at('stomach'), 1)
add(buf, verb(clank(.35), .6, .3), at('clank'), 1, -.2)
for k in range(3): add(buf, click(1.4, .2), at('tick') - .3 + k * .12, 1, -.3)
b = at('bell'); bt = t_(1.2)
for k in range(8): add(buf, np.sin(2 * np.pi * 1450 * bt) * np.exp(-bt * 9) * .12 + np.sin(2 * np.pi * 2900 * bt) * np.exp(-bt * 14) * .05, b + k * .06, 1, .4)
add(buf, thump(.6, 70), at('thud'), 1)
lb = at('heartbeat2')
for k in range(3): add(buf, heartbeat(.45 - k * .1), lb + k * (.7 + k * .15), 1)
fl = at('flash'); add(buf, click(.6, .6), fl - .03, 1, .2); add(buf, hp(noise(.3), 1500) * env_exp(.3, .06) * .3 + lp(noise(.3), 300) * env_exp(.3, .1) * .4, fl, 1)
add(buf, verb(thump(.9, 48), 1.2, .4), at('body'), 1); add(buf, bp(noise(.4), 1000, 5000) * env_exp(.4, .08) * .2, at('body'), 1)
add(buf, verb(gasp(.35), .8, .3), at('gasp'), 1, -.3)
# heart monitor: beeps on each spike of the trace, then the flat tone
ec = allt('ecg')[0]; t0e = ec['t'] + .05; per = .18 / .88 * 2.6; fla = ec['flat']; k = 0
while True:
    tb = t0e + (k + .44) * per
    if tb >= fla: break
    add(buf, np.sin(2 * np.pi * 1000 * t_(.09)) * np.minimum(1, (.09 - t_(.09)) / .01) * .12, tb, 1); k += 1
fd = ec['t'] + ec['dur'] - fla; tt = t_(fd); add(buf, fade(np.sin(2 * np.pi * 1000 * tt) * .1 * np.where(tt > fd - .4, (fd - tt) / .4, 1), .005, .05), fla + .02, 1)
for e in allt('paper'): add(buf, bp(noise(.4), 1500, 7000) * np.sin(np.pi * t_(.4) / .4) * .25 + whoosh(.4, .3)[:seg(.4)], e['t'], 1, .2)
so = at('stamp'); add(buf, verb(thump(.9, 90), .5, .2), so, 1); add(buf, lp(noise(.12), 3000) * env_exp(.12, .02) * .5, so, 1)
for e in allt('rain'): d = e['dur']; add(bed, fade(lp(rainbed(d, .055), 8000), .3, .3), e['t'], 1)
add(bed, thunder(.6), at('thunder'), 1, -.2)
for e in allt('amb_dusk'): d = e['dur']; add(bed, fade(crickets(d, .025) + bp(noise(d), 100, 500) * .05, .4, .1), e['t'], 1)
add(buf, verb(thump(1.0, 36), 2.0, .5), st, .8)
# ---------- narration: warm, close; beds and music ducked under it ----------
duck = np.ones(N)
for e in allt('voice'):
    x, sr = sf.read(os.path.join(HERE, 'voice', e['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR)
    x = x + .25 * lp(x, 220) - .1 * hp(x, 7000)
    x = compress(norm(x) * .9, .3, 2.5)
    add(buf, norm(x) * .95, e['t'], 1)
    a, b = int(e['t'] * SR), int((e['t'] + len(x) / SR) * SR); duck[a:b] = .42
duck = fftconvolve(duck, np.ones(2400) / 2400, 'same')[:, None]
buf += bed * duck + mus * duck * .9
# hard cut to black: everything stops at the cut, a last breath of room tone
cut = int(at('cut') * SR); buf[cut:cut + 240] *= np.linspace(1, 0, 240)[:, None]; buf[cut + 240:] = 0
for c in range(2): buf[:, c] = limit(compress(buf[:, c], .35, 2.5), .9)
buf = buf[:int(DUR * SR)]
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), buf, SR, subtype='PCM_24')
print('mix', round(len(buf) / SR, 2), 's')
