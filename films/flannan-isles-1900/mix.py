# Sound for The Flannan Isles (1900). Cue list from events.json plus the narration.
# Score on sampled instruments (VSCO2 CE strings, brass, harp, glockenspiel, glockenspiel; Salamander piano; VCSL percussion) in
# D minor: a turning music-box figure for the lamp (D5 A4 F5 E5, like the light going round), a storm ostinato, a lonely climb,
# three hits on "shut", a reveal on the one coat, a warm flashback that breaks into a run, a rising ruler, the wave, the empty sea,
# and a sting on "coat". The storm, the sea, the ships, the doors, the gate and the rest are synthesized.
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
buf = np.zeros((N, 2)); bed = np.zeros((N, 2)); mus = np.zeros((N, 2)); rng = np.random.default_rng(1900)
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
def gale(d, v=1.0, howl=1.0):
    """a North Atlantic gale: a broad roar breathing slowly, with three narrow howling bands that swell on their own"""
    x = bp(noise(d), 120, 900) * slow(d, .45, .6) + bp(noise(d), 600, 2200) * slow(d, .6, .8) ** 2 * .25
    for f in (380, 520, 690): x += bp(noise(d), f * .97, f * 1.03) * slow(d, .35, .95) ** 3 * 1.4 * howl
    return x * v
def rainh(d, v=1.0):   # rain driven against stone: a bright hiss with a slow surge
    return lp(hp(noise(d), 1800), 8000) * slow(d, .7, .4) * .35 * v
def surf(d, v=1.0):    # heavy sea on rock below: a deep wash with slow wave swells
    tt = t_(d); w = slow(d, .18, .85) ** 1.5
    return (lp(brown(d), 380) * (.4 + .6 * w) + bp(noise(d), 300, 1800) * w ** 2 * .22) * v
def engine(d, v=1.0):  # a coal steamer's engine heard from her deck: a soft low chug, no sharp beats
    tt = t_(d); ch = (.55 + .45 * np.sin(2 * np.pi * 1.7 * tt)) ** 2
    return (lp(brown(d), 160) * ch * .7 + np.sin(2 * np.pi * 46 * tt) * .15 * ch) * v
def roomt(d, v=1.0):   # an empty stone room in a storm: low room tone and the gale muffled behind thick walls
    return (lp(brown(d), 180) * .4 + lp(gale(d, 1.0, .6), 500) * .5) * v
def tick(v=1.0):       # a wall clock's tick: a dry little wooden click
    return lp(click(.55, 1.0), 2600) * v
def tear(v=1.0):       # a calendar page ripped off: a short crackling rip
    d = .2; tt = t_(d); g = (rng.random(len(tt)) > .7) * 1.0; g = np.convolve(g, np.ones(40) / 40, 'same')
    return bp(noise(d), 1200, 6000) * g * np.sin(np.pi * tt / d) ** .5 * np.exp(-tt * 6) * v
def slapc(v=1.0):      # a paper card slapped down
    return (fit(thump(.8, 100), .25) * .6 + lp(noise(.25), 2500) * env_exp(.25, .03) * .4) * v
def steamwhistle(v=1.0):   # a ship's steam whistle: a chord of three pipes over breathy steam, swelling in, then cut off
    d = 1.4; tt = t_(d); f = 1 + .02 * np.minimum(1, tt / .15); env = np.minimum(1, tt / .08) * np.clip((d - tt) / .25, 0, 1)
    x = sum(a * np.sin(2 * np.pi * f0 * np.cumsum(f) / SR) for f0, a in ((277, 1), (349, .8), (415, .7), (554, .25)))
    return lp(x * .5 + bp(noise(d), 600, 3000) * .5, 3500) * env * v
def rocket(v=1.0):     # the flare going up: a rising hiss, then a distant soft pop
    d = 1.0; tt = t_(d); x = bp(noise(d), 800, 5000) * (tt / d) ** .5 * np.exp(-((tt - .5) / .45) ** 2)
    return lp(x, 4500) * v
def halyard(v=1.0):    # a halyard slapping against a hollow flagstaff: a dull metallic ping
    d = .3; tt = t_(d); x = sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt * k) for f, a, k in ((620, 1, 18), (1490, .5, 24), (2330, .3, 30)))
    return (x + hp(noise(d), 2000) * np.exp(-tt * 200) * .5) * v
def bootstep(v=1.0):   # a sea boot on a wet stone step: a soft scuff and a low tap
    d = .16; tt = t_(d); return (lp(noise(d), 1400) * np.exp(-tt * 35) * .6 + np.sin(2 * np.pi * 95 * tt) * np.exp(-tt * 30) * .5) * v
def ironclank(v=1.0):  # an iron gate swinging to: a groan and a clank of iron on iron
    d = 1.0; tt = t_(d); f = 160 + 60 * tt; gr = lp(bp(2 * ((np.cumsum(f) / SR) % 1) - 1, 300, 2200), 2000) * np.sin(np.pi * np.clip(tt / .55, 0, 1)) * (tt < .55) * .25
    k = np.clip(tt - .55, 0, None); cl = sum(a * np.sin(2 * np.pi * fr * k) * np.exp(-k * kk) for fr, a, kk in ((523, 1, 9), (1187, .6, 12), (1876, .4, 16), (2730, .25, 22))) * (tt >= .55)
    return (gr + cl * .6) * v
def knock(v=1.0):      # a fist on a heavy wooden door: a low hollow knock
    d = .2; tt = t_(d); return (np.sin(2 * np.pi * 120 * tt) * np.exp(-tt * 28) + lp(noise(d), 900) * np.exp(-tt * 60) * .5) * v
def creakdoor(v=1.0):  # a heavy door on rusty hinges: a slow rising groan
    d = .9; tt = t_(d); f = 210 + 160 * (tt / d) ** .7; ph = np.cumsum(f) / SR
    x = sum(np.sin(2 * np.pi * ph * h) / h ** 1.5 for h in range(1, 6)); return lp(bp(x, 180, 1500), 1300) * np.sin(np.pi * tt / d) ** 1.5 * v
def doorbang(v=1.0):   # a door thrown open against a wall
    return (fit(thump(1.0, 85), .4) + fit(np.pad(lp(click(.5, .6), 2500), (seg(.02), 0)), .4) * .5) * v
def rush(d, v=1.0):    # running feet: a soft low rush, no footfall pulses under the words
    tt = t_(d); return (lp(brown(d), 500) * np.sin(np.pi * tt / d) ** .8 * .6 + lp(bp(noise(d), 400, 2000), 2000) * np.sin(np.pi * tt / d) ** 2 * .25) * v
def groan(d, v=1.0):   # bent iron under strain: a slow low metallic groan
    tt = t_(d); f = 70 * (1 + .15 * np.sin(2 * np.pi * .7 * tt)); ph = np.cumsum(f) / SR
    x = sum(np.sin(2 * np.pi * ph * h * (1 + .003 * h)) / h for h in range(1, 9)); return lp(bp(x, 120, 1600), 1400) * np.sin(np.pi * tt / d) ** 1.2 * v
def swell(d, v=1.0):   # the wave building: a roar that grows and brightens
    tt = t_(d); u = tt / d; return (lp(brown(d), 300) * u ** 1.5 + bp(noise(d), 300, 2500) * u ** 3 * .5) * v
def wavecrash(v=1.0):  # the wave breaking over the landing: a heavy boom and a long hiss of spray
    d = 2.6; tt = t_(d); return (lp(brown(d), 250) * np.exp(-tt * 1.6) * 1.2 + bp(noise(d), 500, 6000) * np.minimum(1, tt / .05) * np.exp(-tt * 1.3) * .5 + fit(thump(1.0, 40), d) * .6) * v
def whisperbed(d, v=1.0):   # voices whispering far off: breathy syllables, never words
    tt = t_(d); env = np.clip(np.convolve((rng.random(len(tt)) > .99985) * 1.0, np.hanning(seg(.18)), 'same'), 0, 1)
    return lp(bp(noise(d), 1500, 5000), 5000) * env * np.sin(np.pi * tt / d) ** .5 * v
def clear(x, t0, floor=.18, pad=.04):
    """keep a sound off the words: wherever it overlaps a spoken word it drops to floor, gliding in and out over 40 ms"""
    g = np.ones(len(x))
    for l in V:
        for w in W[l]['words']:
            a, b = seg(V[l] + w['t0'] - pad - t0), seg(V[l] + w['t1'] + pad - t0)
            a, b = max(0, a), min(len(x), b)
            if b > a: g[a:b] = floor
    k = np.hanning(seg(.08)); g = np.convolve(np.pad(g, (len(k), len(k)), 'edge'), k / k.sum(), 'same')[len(k):-len(k)]
    return x * (g if x.ndim == 1 else g[:, None])
def shimmer(v=1.0):    # into the flashback: a reversed swell
    d = .7; tt = t_(d); return bp(noise(d), 800, 5000) * (tt / d) ** 3 * v

# ---------- the score (D minor; the lamp figure D5 A4 F5 E5 turns like the light) ----------
sc = []
ev1 = lambda k, n=0: allt(k)[n]['t']
LAMP = ['D5', 'A4', 'F5', 'E5']
wipe = ev1('gust'); isle = ev1('cut'); clk = ev1('tick'); hitc = ev1('hit'); s2 = V['l2'] - .05; ship = ev1('whoosh'); s3 = V['l3'] - .05
cal = ev1('slap', 1); s4 = V['l4'] - .05; wh = ev1('whistle'); fired = ev1('flare'); nob = ev1('silence'); nof = ev1('flap'); s5 = V['l5'] - .05
s6 = V['l6'] - .05; beds = ev1('low', 1); s7 = V['l7'] - .05; s8 = V['l8'] - .05; but8 = ev1('reveal'); s9 = V['l9'] - .05; out9 = ev1('gust', 1)
s10 = V['l10'] - .05; iron = ev1('metal'); rise = ev1('rise'); stampt = ev1('stamp'); sw = ev1('swell'); wc = wend('l11', 'wave') + .02; oth = ev1('whisper')
s12 = V['l12'] - .05; s13 = V['l13'] - .05; sting = wend('l13', 'coat') + .02; outt = ev1('cut', 1)
# 1. the hook: a low D drone and a semitone rub high up; the lamp figure on a glockenspiel, a stab on "vanished", a bell when the clock stops
sc += [(0, 'contrabass', 'D1', clk + .3, .45, 0), (0, 'cellos', 'D2', clk + .3, .32, -.25), (0, 'gong2', None, 4, .25, 0), (0, 'timpani', 'D2', 2, .5, 0)]
sc += [(.1, 'violins_trem', 'A5', wipe, .1, .3), (.4, 'violins_trem', 'Bb5', wipe - .4, .08, -.3)]
for i in range(4): sc.append((.1 + i * .28, 'glockenspiel', LAMP[i % 4], .9, .22, .25 - .15 * (i % 2)))
van = wend('l1', 'vanished')
sc += [(wipe, 'timpani', 'D2', 1.2, .6, 0), (wipe, 'piano', 'D1', 1.6, .5, -.1), (wipe, 'piano', 'Ab1', 1.6, .45, .1), (wipe, 'contrabass_pizz', 'D1', 1, .6, 0)]
sc += [(isle, 'cellos', 'D2', hitc - isle, .25, -.2), (isle, 'violas', 'A3', hitc - isle, .14, 0), (isle + .2, 'violins_trem', 'F5', hitc - isle - .2, .06, .3)]
sc += [(hitc, 'tubular_bells', 'D4', 2.5, .45, .2), (hitc, 'contrabass_pizz', 'D1', 1, .6, 0), (hitc, 'harp', 'Ab2', 1.6, .35, -.1)]
# 2. Scotland, December 1900: a harp spreads the map; the ship's passage under a low cello; "dark": the lamp figure, low and slow
sc += [(s2 + .05 + i * .14, 'harp', p, 1, .22, .1) for i, p in enumerate(['D4', 'F4', 'A4', 'D5', 'F5', 'A5'])]
sc += [(s2, 'cellos', 'D2', s3 - s2, .2, -.25), (s2 + .3, 'violas', 'F3', ship - s2, .12, 0), (ship, 'violas', 'E3', s3 - ship, .12, 0), (ship, 'contrabass', 'D1', s3 - ship, .28, 0)]
dk_ = wend('l2', 'dark')
for i in range(2): sc.append((dk_ + .02 + i * .2, 'glockenspiel', ['D5', 'A4'][i], 1.0, .14, .2 - .2 * i))
# 3. the storm: a driving spiccato ostinato on D, timpani under it; the calendar tears on top
spq = .29; s = s3 + .05; k = 0
while s < s4 - .15:
    sc.append((s, 'cellos_spic', ['D2', 'D2', 'A1', 'D2', 'D2', 'Bb1', 'C2', 'A1'][k % 8], .25, .26, -.2))
    if k % 4 == 0 and not inword(s, .05): sc.append((s, 'timpani', 'D2', .5, .2, 0))
    if k % 8 == 4: sc.append((s, 'violins_trem', ['A4', 'Bb4'][(k // 8) % 2], spq * 4, .07, .3))
    k += 1; s += spq
sc += [(s3, 'contrabass', 'D1', s4 - s3, .3, 0), (s3, 'horn', 'D3', 1.2, .14, -.1), (cal, 'violas', 'F3', s4 - cal, .14, .1)]
xm = wend('l3', 'christmas'); sc += [(xm, 'tubular_bells', 'A4', 1.6, .28, .2)]
# 4. whistle, flare, nobody: the strings hold; at "nobody" it drops out to one thin high harmonic
sc += [(s4, 'cellos', 'D2', nob - s4, .22, -.25), (s4, 'violas', 'A3', nob - s4, .12, 0), (fired + .55, 'glockenspiel', 'A5', .9, .14, .3)]
sc += [(nob, 'violins', 'A5', s5 - nob, .06, .3), (nob, 'contrabass', 'D1', s5 - nob, .2, 0)]
# 5. the climb alone: a slow pizzicato walking up the scale on every other step, under a held viola
stp = [e['t'] for e in allt('step')]
for i, t in enumerate(stp[::2]): sc.append((t, 'cellos_pizz', ['D2', 'E2', 'F2', 'G2', 'A2', 'Bb2', 'C3'][i % 7], .4, .36, -.2))
sc += [(s5, 'violas', 'D3', s6 - s5, .12, 0), (s5 + .4, 'violins_trem', 'D5', s6 - s5 - .4, .05, .3)]
# 6. shut, shut, unmade: a low hit on each "shut"; the beds get the lamp figure on the glockenspiel, slow and out of tune with itself
for n in range(2): sh = wst('l6', 'shut', n); sc += [(sh, 'piano', 'D1', 1.2, .4, -.1), (sh, 'timpani', 'D2', .8, .4, 0), (sh, 'contrabass_pizz', 'D1', .8, .45, 0)]
sc += [(s6, 'contrabass', 'D1', s7 - s6, .22, 0), (s6 + .2, 'violins_trem', 'Ab5', s7 - s6 - .2, .05, .3)]
um = wend('l6', 'unmade') + .03
for i in range(4): sc.append((um + i * .4, 'glockenspiel', LAMP[i], 1.0, .16, .2 - .12 * i))
# 7. the cold fire: a bare low fifth and a single high note
sc += [(s7, 'cellos', 'D2', s8 - s7, .2, -.2), (s7, 'cellos', 'A2', s8 - s7, .12, .1), (s7 + .5, 'violins', 'F5', s8 - s7 - .5, .05, .3)]
# 8. two coats gone (a low hold)... but one still hung: harp, bowed vibraphone and glockenspiel on the reveal
sc += [(s8, 'contrabass', 'D1', but8 - s8, .22, 0), (s8, 'violas', 'F3', but8 - s8, .12, 0)]
sc += [(but8 + i * .09, 'harp', p, 1.3, .2, .2) for i, p in enumerate(['D4', 'A4', 'D5', 'F5', 'A5'])] + [(but8, 'vibraphone_bowed', 'A4', 2.2, .3, -.1), (but8 + .3, 'glockenspiel', 'D6', 1, .12, .3)]
sc += [(but8, 'cellos', 'D2', s9 - but8, .18, -.2)]
# 9. FLASHBACK: warm, close and wrong: a bowed vibraphone chord in Bb, then the door bangs and the strings break into a run
bang = ev1('doorbang', 1)
sc += [(s9, 'vibraphone_bowed', 'Bb3', bang - s9, .3, -.2), (s9, 'vibraphone_bowed', 'D4', bang - s9, .26, .1), (s9, 'vibraphone_bowed', 'F4', bang - s9, .24, .3), (s9, 'cellos', 'Bb1', bang - s9, .2, -.2)]
sc += [(bang, 'timpani', 'D2', 1, .5, 0), (bang, 'piano', 'D1', 1.4, .45, 0)]
s = bang + .15; k = 0
while s < s10 - .15:
    sc.append((s, 'cellos_spic', ['D2', 'D2', 'F2', 'D2', 'E2', 'D2', 'C2', 'A1'][k % 8], .2, .32, -.2))
    if k % 2 == 0: sc.append((s, 'violins_spic', ['A4', 'Bb4', 'A4', 'G4'][(k // 2) % 4], .2, .14, .25))
    k += 1; s += .22
sc += [(bang, 'violins_trem', 'D5', s10 - bang, .08, .3), (bang, 'contrabass', 'D1', s10 - bang, .3, 0)]
# 10. the west landing: low horns; the twisted railings groan; the ruler climbs a rising string line; "gone": a stab
sc += [(s10, 'horn', 'D3', iron - s10 + .3, .22, -.1), (s10, 'horn', 'A2', iron - s10 + .3, .18, .1), (s10, 'contrabass', 'D1', stampt - s10, .28, 0)]
sc += [(iron, 'cellos', 'D2', rise - iron, .2, -.2), (iron, 'violins_trem', 'Ab5', rise - iron, .05, .3)]
rd = ev1('rise') and allt('rise')[0]['dur']
for i, p in enumerate(['D3', 'F3', 'A3', 'D4', 'F4', 'A4']): sc.append((rise + i * rd / 6, 'violins' if i > 2 else 'violas', p, stampt - rise - i * rd / 6 + .1, .1 + .02 * i, -.2 + .1 * i))
sc += [(stampt, 'timpani', 'D2', 1, .55, 0), (stampt, 'trombone_stac', 'D2', .35, .42, -.1), (stampt, 'trombone_stac', 'Ab2', .35, .38, .1), (stampt, 'piano', 'D1', 1.2, .4, 0)]
sc += [(stampt + .1, 'cellos', 'D2', sw - stampt, .2, -.2)]
# 11. the wave: a crescendo of tremolo strings and timpani roll; the crash: gong, low piano, bass. Whispers: a thin cluster
sc += [(sw, 'violins_trem', 'D5', wc - sw, .06, .3), (sw, 'violas', 'A3', wc - sw, .1, 0), (sw, 'cellos', 'D2', wc - sw, .2, -.2)]
s = sw; k = 0
while s < wc - .05:
    if not inword(s, .08): sc.append((s, 'timpani', 'D2', .2, .12 + .3 * (s - sw) / max(.1, wc - sw), 0))
    s += .09
sc += [(wc, 'gong2', None, 3, .4, 0), (wc, 'piano', 'D1', 2, .5, -.1), (wc, 'contrabass', 'D1', oth - wc, .4, 0), (wc, 'timpani', 'D2', 1.2, .5, 0)]
sc += [(oth, 'violins_trem', 'A5', s12 - oth, .05, .3), (oth + .3, 'violins_trem', 'Bb5', s12 - oth - .3, .04, -.3), (oth, 'cellos', 'D2', s12 - oth, .18, -.2)]
for n, (wd, p) in enumerate((('sea', 'A4'), ('kidnappers', 'Bb4'), ('murder', 'D4'))): sc.append((ev1('slap', 2 + n), 'harp', p, 1, .2, .2 - .2 * n))
sc += [(ev1('slap', 4), 'contrabass_pizz', 'D1', 1, .5, 0), (ev1('slap', 4), 'timpani', 'D2', .8, .4, 0)]
# 12. never found: near silence; the lamp figure once more, slowly, very far away
sc += [(s12, 'contrabass', 'D1', s13 - s12, .22, 0), (s12, 'violins', 'A5', s13 - s12, .05, .3)]
for i in range(4): sc.append((s12 + .3 + i * .5, 'glockenspiel', LAMP[i], 1.2, .14, .2 - .12 * i))
# 13. why did one man run out without his coat? a creeping crescendo; "coat": a low cluster, timpani, bell and a shriek to the cut
sc += [(s13, 'contrabass', 'D1', outt - s13, .3, 0), (s13 + .2, 'cellos', 'D2', outt - s13, .22, -.2)]
sc += [(s13 + .4, 'violins_trem', 'D5', sting - s13 - .4, .07, .3), (s13 + 1.0, 'violins_trem', 'Eb5', sting - s13 - 1.0, .06, -.3)]
sc += [(sting, 'timpani', 'D2', 2, .8, 0), (sting, 'piano', 'D1', 2.5, .75, -.2), (sting, 'piano', 'D2', 2.5, .65, -.1), (sting, 'piano', 'Ab2', 2.5, .7, 0), (sting, 'piano', 'Eb3', 2.5, .65, .1),
       (sting, 'contrabass', 'D1', 2.3, .6, 0), (sting, 'violins_trem', 'A5', 2.2, .26, .3), (sting, 'violins_trem', 'Bb5', 2.2, .24, .2), (sting, 'tubular_bells', 'D5', 2.5, .45, .3)]
SOFT = ('harp', 'glockenspiel', 'glockenspiel', 'violins_pizz', 'cellos_pizz', 'cellos_spic', 'violins_spic')
sc = [(t, i, p, d, v * (.55 if i in SOFT and inword(t, .03) else 1), pn) for t, i, p, d, v, pn in sc if d > 0]
if os.environ.get("AT"): q = float(os.environ["AT"]); print([n for n in sc if n[0] - .6 < q < n[0] + n[3] + .4])
score = S.render(sc, DUR + 1, master=False)
score = S.room(score, .6, .24)
def gate(x, a, b, fa=.12, fb=.25, floor=0.0):
    i, j = seg(a), seg(b); x[i:i + seg(fa)] *= np.linspace(1, floor, seg(fa))[:, None]; x[i + seg(fa):j] *= floor
    x[j:j + seg(fb)] *= np.linspace(floor, 1, seg(fb))[:, None]
add2(mus, score[:N], 0)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'score.wav'), score[:int(DUR * SR)], SR)

# ---------- effects ----------
for e in allt('boom'): add(buf, verb(thump(1.0, 36), 2.5, .6), e['t'], .5)
def bedx(x, t0, g=1.0): add2(bed, fade(st(x), .35, .45), t0, g)
for e in allt('stormbed'): d = e['dur'] + .45; bedx(gale(d, .08), e['t']); bedx(surf(d, .17), e['t'])
for e in allt('gale'): d = e['dur'] + .45; bedx(gale(d, .085, .9), e['t']); bedx(surf(d, .22), e['t'])
for e in allt('seabed'): d = e['dur'] + .45; bedx(gale(d, .05, .6), e['t']); bedx(surf(d, .19), e['t'])
for e in allt('rain'): d = e['dur'] + .45; bedx(rainh(d, .12), e['t'])
for e in allt('roomtone'): d = e['dur'] + .45; bedx(roomt(d, .14), e['t'])
for e in allt('engine'): add(bed, fade(engine(e['dur'] + .3, .3), .4, .4), e['t'], 1, .2)
for e in allt('silence'):   # nobody answered: the storm itself drops back for a moment
    a0, b0 = seg(e['t']), seg(e['t'] + e['dur']); g = np.ones(N); g[a0:b0] = .45; g = np.convolve(g, np.hanning(seg(.3)) / np.hanning(seg(.3)).sum(), 'same'); bed *= g[:, None]
for e in allt('gust'): add(buf, clear(lp(whoosh(.9, .5), 2200), e['t'] - .35, .15), e['t'] - .35, .8, .3)
for e in allt('doorbang'): add(buf, verb(doorbang(.5), .8, .35), e['t'], .5 if inword(e['t'], .02) else 1, -.2)
for e in allt('cut'): add(buf, lp(whoosh(.3, .18), 2500), e['t'] - .2, .45 if inword(e['t'] - .05, 0) else 1, .1)
for e in allt('whoosh'): add(buf, lp(whoosh(.45, .15), 2500), e['t'] - .15, 1, -.1)
for e in allt('tick'):   # the clock ticking, then silent from "stopped"; ticks inside a word drop under it
    s = e['t'] + .05
    while s < e['t'] + e['dur'] - .05: add(buf, tick(.09 if inword(s, .02) else .2), s, 1, -.35); s += .5
for e in allt('hit'): add(buf, verb(thump(1.0, 42), 1.6, .5), e['t'], .5)
for e in allt('slap'): add(buf, clear(slapc(.75), e['t'], .2), e['t'], 1)
for e in allt('pin'): add(buf, lp(click(1.2, .5), 4000), e['t'], .35 if inword(e['t'], .02) else .8, -.4)
for e in allt('low'): d = 1.6; add(buf, clear(fade(lp(brown(d), 140) * np.exp(-t_(d) * 1.2), .05, .4) * .4, e['t'], .3), e['t'], 1); continue; tt = t_(d); add(buf, fade(lp(brown(d), 140) * np.sin(np.pi / 2 * np.minimum(1, tt / .5)) * np.exp(-tt * 1.2), 0, .4) * .5, e['t'], 1)
for e in allt('crash'): add(buf, clear(fade(wavecrash(.3), 0, .5)[:seg(1.6)], e['t'], .15), e['t'], 1, .2)
for e in allt('tear'): add(buf, tear(.16 if inword(e['t'], .02) else .35), e['t'], 1, rng.random() * .6 - .3)
for e in allt('whistle'): t0 = e['t'] - .02; add(buf, clear(verb(steamwhistle(.3), 2.0, .55), t0, .1), t0, 1, .25)
for e in allt('flare'): add(buf, clear(rocket(.2), e['t'], .1), e['t'], 1, .2)
for e in allt('pop'): add(buf, lp(verb(thump(.6, 60), 1.5, .6), 1500), e['t'], .45, .1)
for e in allt('flap'):   # the halyard pinging the bare staff, only between words
    s = e['t'] + .15
    while s < e['t'] + e['dur'] - .2:
        if not inword(s, .06): add(buf, verb(halyard(.07), .5, .3), s, 1, rng.random() * .6 - .3)
        s += .38 + rng.random() * .4
last = -9
for t in stp:   # boots on the stair; one inside a word only as a soft low tap
    add(buf, bootstep(.08 if inword(t, .04) else .22), t, 1, rng.random() * .4 - .2)
for e in allt('gate'): add(buf, verb(ironclank(.25), .7, .3), e['t'], .5 if inword(e['t'] + .55, .02) else 1, -.2)
for e in allt('knock'):
    for i in range(3): tk = e['t'] + i * .2; add(buf, knock(.12 if inword(tk, .02) else .4), tk, 1, -.1)
for e in allt('creak'): add(buf, clear(verb(creakdoor(.18), .8, .3), e['t'], .12), e['t'], 1, -.2)
for e in allt('reveal'): add(buf, shimmer(.05), e['t'] - .7, 1, .1)
for e in allt('flash'): add(buf, shimmer(.12), e['t'] - .7, 1, 0)
for e in allt('run'): add(buf, rush(e['dur'] + .3, .25), e['t'], 1, -.2)
for e in allt('flashout'): add(buf, lp(whoosh(.5, .3), 2500), e['t'] - .25, .5 if inword(e['t'], .02) else 1, .2)
for e in allt('metal'): add(buf, groan(1.6, .12), e['t'], 1, -.2)
for e in allt('stamp'): add(buf, fit(thump(1.0, 70), .4) * .6, e['t'], 1)
for e in allt('swell'): add(buf, clear(fade(swell(e['dur'], .35), .2, .02), e['t'], .3), e['t'], 1, .1)
for e in allt('wavecrash'): t0 = wend('l11', 'wave') + .02; add(buf, clear(verb(wavecrash(.55), 1.5, .4), t0, .25), t0, 1, 0)
for e in allt('whisper'): add2(bed, fade(st(whisperbed(e['dur'], .05), .6), .3, .4), e['t'])
for e in allt('doorknock'):   # the empty kitchen: the door knocking in the wind, only between words
    s = e['t'] + .2
    while s < e['t'] + e['dur'] - .1:
        if not inword(s, .05) and not inword(s + .1, 0): add(buf, knock(.12), s, 1, -.4)
        s += .9 + rng.random() * .5
add(buf, verb(thump(1.0, 34), 2.0, .5), wend('l13', 'coat') + .02, .7)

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
back = fx * dfx + bed * dbed * 1.3 + mus * dmus * 1.3
# a few very soft little words ("The", "and", "a") get a short, smooth extra dip of the background under them
dip = np.ones(N)
for lid, wd, n in (('l3', 'the', 0), ('l5', 'the', 0), ('l6', 'the', 2), ('l6', 'the', 0), ('l11', 'wave', 0)):
    a0, b0 = seg(wst(lid, wd, n) - .08), seg(wend(lid, wd, n) + .05); dip[a0:b0] = .5
dip = np.convolve(dip, np.hanning(seg(.12)) / np.hanning(seg(.12)).sum(), 'same')
back = back * dip[:, None]
buf = back + vo[:, None]
cut = int(allt('cut')[-1]['t'] * SR); buf[cut:cut + 240] *= np.linspace(1, 0, 240)[:, None]; buf[cut + 240:] = 0
if os.environ.get('DUMP'): np.save(os.path.join(HERE, 'out', 'prebus.npy'), buf); np.save(os.path.join(HERE, 'out', 'vo.npy'), vo); np.savez(os.path.join(HERE, 'out', 'stems.npz'), fx=fx * dfx * dip[:, None], bed=bed * dbed * 1.3 * dip[:, None], mus=mus * dmus * 1.3 * dip[:, None])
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
