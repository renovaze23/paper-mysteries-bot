# Sound effects and a music-box motif for the teaser, made from scratch (no samples): footsteps in the snow and on floorboards,
# thumps in the attic, doors, the model's fronts folding, the blows, the barn door broken in, the stove kept burning. Writes fx.wav (48 kHz stereo) on the timeline in timeline.json.
import json, os, wave
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); TL = json.load(open(os.path.join(here, 'timeline.json')))
SR, D = 48000, TL['dur']; L = {l['id']: l for l in TL['lines']}
rng = np.random.default_rng(7); N = int(SR * D); out = np.zeros((N, 2))
def put(sig, t, pan=0.0, gain=1.0):
    i = int(t * SR); n = min(len(sig), N - i)
    if n <= 0: return
    out[i:i + n, 0] += sig[:n] * gain * np.sqrt((1 - pan) / 2); out[i:i + n, 1] += sig[:n] * gain * np.sqrt((1 + pan) / 2)
def onepole_lp(x, fc):
    """a one-pole low-pass, run sample by sample (the sounds are short)"""
    a = np.exp(-2 * np.pi * fc / SR); y = np.zeros_like(x); acc = 0.0
    for k in range(len(x)):
        acc = (1 - a) * x[k] + a * acc; y[k] = acc
    return y
def hp(x, fc): return x - onepole_lp(x, fc)
def env(n, att, dec): t = np.arange(n) / SR; return np.minimum(t / att, 1) * np.exp(-t / dec)
def reverb(x, secs=1.4, wet=.35):
    n = int(SR * secs); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 4.5); ir /= np.sqrt((ir ** 2).sum())
    m = len(x) + n; F = 1 << (m - 1).bit_length(); y = np.fft.irfft(np.fft.rfft(x, F) * np.fft.rfft(ir, F), F)[:len(x)]
    return x * (1 - wet) + y * wet

E = TL['ev']
# footsteps: a crunch in the snow outside, a knock on floorboards indoors (the walks that leave no prints)
# each lands where the puppet's foot is planted (half a stride after each step start), so sound and picture agree
for wk in TL['walks']:
    half = wk['stride'] / wk['speed'] / 2
    for k, t in enumerate(wk['steps']):
        if t + half > wk['t1']: break
        if wk['prints']:
            n = int(.2 * SR); g = rng.standard_normal(n) * (rng.random(n) < .35)
            s = hp(onepole_lp(g, 3800), 500) * env(n, .006, .06) + onepole_lp(rng.standard_normal(n), 300) * env(n, .004, .03) * .6
            put(s / (np.abs(s).max() + 1e-9), t + half, pan=(-.25 if k % 2 else .25), gain={'andreas': .16}.get(wk['who'], .12))
        else:
            n = int(.18 * SR); tt = np.arange(n) / SR
            s = np.sin(2 * np.pi * (150 + 20 * (k % 3)) * tt) * np.exp(-tt * 38) + onepole_lp(rng.standard_normal(n), 900) * env(n, .001, .02) * 1.5
            put(s / np.abs(s).max(), t + half, pan=(-.2 if k % 2 else .2), gain=.10)

# footsteps in the attic: heavy, slow, muffled thumps while the shadow crosses the window, then a creak
for j, dt in enumerate([.05, .75, 1.45, 2.15]):
    n = int(.5 * SR); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * 58 * tt) * np.exp(-tt * 11) + onepole_lp(rng.standard_normal(n), 180) * env(n, .003, .05) * 3
    put(s / np.abs(s).max(), E['atticSteps'][0] + dt, pan=-.3 + j * .2, gain=.42)
n = int(.6 * SR); tt = np.arange(n) / SR; f = 330 - 60 * tt
creak = np.sin(2 * np.pi * np.cumsum(f) / SR) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 34 * tt))) * env(n, .05, .25)
put(onepole_lp(creak, 1500), E['atticSteps'][1] + .3, pan=-.4, gain=.07)

def hinge_creak(t, pan, gain, dur=.9, f0=210):
    n = int(dur * SR); tt = np.arange(n) / SR; f = f0 + 90 * np.sin(tt * 3.1) - 40 * tt
    h = np.sin(2 * np.pi * np.cumsum(f) / SR) * (.55 + .45 * np.sign(np.sin(2 * np.pi * (22 + 9 * tt) * tt))) * env(n, .08, dur / 3)
    put(onepole_lp(h, 1800), t, pan=pan, gain=gain)
def thud(t, pan, gain, f0=70):
    n = int(.6 * SR); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * 14) + onepole_lp(rng.standard_normal(n), 260) * env(n, .002, .06) * 2.5
    put(s / np.abs(s).max(), t, pan=pan, gain=gain)

# the front door, as the maid goes in: a long hinge creak as it opens, a low thud and a latch click as it shuts
hinge_creak(E['maidDoor'][0], -.15, .05)
thud(E['maidDoor'][1] - .05, -.15, .32)
n = int(.03 * SR); put(hp(rng.standard_normal(n), 2500) * env(n, .0005, .006), E['maidDoor'][1] + .02, pan=-.15, gain=.08)

# the model's fronts folding down and up again: a dry wooden creak, a soft knock as each comes to rest
for k in ['houseOpen1', 'houseClose1', 'nightOpen', 'allClose', 'houseOpen2', 'houseClose2']:
    t0, t1 = E[k]; hinge_creak(t0 + .1, 0, .025, dur=t1 - t0, f0=150); thud(t1 - .05, 0, .16, f0=95)

# the blows: a heavy dull strike with a crack in it, in the barn's own echo; the body going down in the straw
def blow(t, pan, gain):
    n = int(.8 * SR); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * (55 + 45 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 9) + hp(rng.standard_normal(n), 1800) * env(n, .0005, .012) * .8 \
        + onepole_lp(rng.standard_normal(n), 700) * env(n, .001, .05) * 1.6
    s = reverb(s / np.abs(s).max(), .9, .28); put(s / np.abs(s).max(), t, pan=pan, gain=gain)
def fall(t, pan, gain):
    n = int(.5 * SR); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * 48 * tt) * np.exp(-tt * 10) + onepole_lp(rng.standard_normal(n), 1200) * env(n, .004, .09) * 1.2
    put(s / np.abs(s).max(), t, pan=pan, gain=gain)
def whoosh(t, pan, gain, dur=.24):          # the mattock coming down through the air
    n = int(dur * SR); tt = np.arange(n) / SR; x = rng.standard_normal(n); k = tt / dur
    y = np.zeros(n); acc = 0.0; al = np.exp(-2 * np.pi * (900 + 3500 * k) / SR)   # a low-pass that opens as it comes closer
    for j in range(n): acc = (1 - al[j]) * x[j] + al[j] * acc; y[j] = acc
    s = hp(y, 300) * np.sin(np.pi * k) ** 2
    put(s / np.abs(s).max(), t - dur, pan=pan, gain=gain)
def splat(t, pan, gain):                    # wet: blood thrown on straw and boards
    n = int(.35 * SR); s = onepole_lp(rng.standard_normal(n) * (rng.random(n) < .25), 2400) * env(n, .002, .06)
    put(s / np.abs(s).max(), t + .02, pan=pan, gain=gain)
def drag(t0, t1, pan, gain):                # a body pulled over straw and planks: a rough, uneven scrape with tugs
    n = int((t1 - t0) * SR); tt = np.arange(n) / SR
    tug = .55 + .45 * np.abs(np.sin(np.pi * tt * 1.6)) ** 3
    s = onepole_lp(hp(rng.standard_normal(n), 250), 1300) * tug * np.minimum(tt / .15, 1) * np.minimum((t1 - t0 - tt) / .2, 1)
    put(s / np.abs(s).max(), t0, pan=pan, gain=gain)
def rustle(t, dur, pan, gain):              # hay thrown over
    n = int(dur * SR); s = hp(onepole_lp(rng.standard_normal(n) * (rng.random(n) < .5), 5000), 900) * env(n, .05, dur / 2.5)
    put(s / np.abs(s).max(), t, pan=pan, gain=gain)
def moo(t, pan, gain, f0=118, dur=1.3):     # a cow, uneasy
    n = int(dur * SR); tt = np.arange(n) / SR; f = f0 + 25 * np.sin(np.pi * tt / dur) - 18 * tt
    ph = 2 * np.pi * np.cumsum(f) / SR; s = sum(np.sin(ph * h) / h ** .9 for h in range(1, 9)) * env(n, .12, dur / 2.2)
    put(onepole_lp(s, 900) / np.abs(s).max(), t, pan=pan, gain=gain)
V = E['victims']
moo(V['andreas'] - 3.0, -.5, .10); moo(V['andreas'] - 1.4, -.4, .08, f0=104, dur=1.0)
for i, h in enumerate(E['hits']):
    pan = [.2, .15, .1, -.25][i]
    whoosh(h, pan, .22); blow(h, pan, .6 if i != 1 else .5); splat(h, pan, .2)
for name, h in V.items(): fall(h + .38, {'andreas': .2, 'cazilia': .1, 'viktoria': -.25}[name], .34)
n = int(.5 * SR); tt = np.arange(n) / SR                  # his lantern hits the boards and rolls
clat = hp(rng.standard_normal(n), 2000) * env(n, .001, .03) + np.sin(2 * np.pi * 1900 * tt) * np.exp(-tt * 30) * .3
put(clat / np.abs(clat).max(), V['andreas'] + .3, pan=.15, gain=.12)
moo(V['andreas'] + .9, -.5, .12, f0=130, dur=1.6); moo(V['cazilia'] + .7, -.45, .1, f0=112)
for (d0, d1), pan in zip(E['drags'], [.3, .0]): drag(d0, d1, pan, .16)
rustle(E['hayCover'][0], E['hayCover'][1] - E['hayCover'][0] + .4, .35, .16)
blow(E['maidKilled'] + .05, .15, .5); fall(E['maidKilled'] + .38, .15, .26)

# the evidence markers set down one by one: a soft wooden tap each (the same instants as scene.js)
wd = lambda lid, w: next(x for x in L[lid]['words'] if x['w'].lower().startswith(w))['t0']
for i, t in enumerate([wd('l13', 'found') + .2 + i * .25 for i in range(4)] + [wd('l10', 'maid') + .2, wd('l10', 'child') + .1]):
    n = int(.12 * SR); tt = np.arange(n) / SR
    tap = (np.sin(2 * np.pi * 820 * tt) * .6 + np.sin(2 * np.pi * 1340 * tt) * .3) * np.exp(-tt * 55) + hp(rng.standard_normal(n), 1200) * env(n, .0005, .01) * .3
    put(tap, t + .05, pan=-.3 + i * .12, gain=.06)

# the neighbours break the barn door in: a splintering crack and a boom as it swings into the wall
n = int(1.2 * SR); tt = np.arange(n) / SR
crash = np.sin(2 * np.pi * 45 * tt) * np.exp(-tt * 6) + hp(rng.standard_normal(n), 1400) * env(n, .001, .08) * 1.1 + onepole_lp(rng.standard_normal(n), 500) * env(n, .002, .25) * 1.2
crash = reverb(crash / np.abs(crash).max(), 1.2, .3); put(crash / np.abs(crash).max(), E['barnDoor'], pan=.1, gain=.55)
thud(E['barnDoor'] + .42, .25, .25, f0=60)

# the stove crackling in the days the killer kept it burning
t0, t1 = L['l11']['t0'] - 1.0, L['l12']['t1'] + .5; t = t0
while t < t1:
    n = int(.02 * SR); s = hp(rng.standard_normal(n), 1500) * env(n, .0005, .003)
    put(s, t, pan=rng.uniform(-.5, .5), gain=.05 + .05 * rng.random()); t += rng.exponential(.12)

# a music box: a few notes in A minor at the start, the same phrase slower at the end
def note(freq, dur=2.4):
    n = int(dur * SR); tt = np.arange(n) / SR; e = np.exp(-tt * 2.2) * np.minimum(tt / .003, 1)
    return (np.sin(2 * np.pi * freq * tt) + .32 * np.sin(2 * np.pi * freq * 2.0 * tt) * np.exp(-tt * 3) + .12 * np.sin(2 * np.pi * freq * 4.17 * tt) * np.exp(-tt * 6)) * e
A5, B5, C6, D6, E6, G5 = 880, 987.77, 1046.5, 1174.66, 1318.5, 783.99
mb = np.zeros((N, 2)); keep = out; out = mb
for i, f in enumerate([A5, C6, E6, D6, C6, B5, A5]): put(note(f), .9 + i * .72, pan=(-.3 if i % 2 else .3), gain=.07)
for i, f in enumerate([A5, C6, B5, G5, A5]): put(note(f, 3.2), L['l15']['t0'] + .2 + i * .95, pan=(-.3 if i % 2 else .3), gain=.06)
out = keep + np.stack([reverb(mb[:, 0]), reverb(mb[:, 1])], 1)

out = np.clip(out, -1, 1)
with wave.open(os.path.join(here, 'fx.wav'), 'wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((out * 32767).astype('<i2').tobytes())
print('fx.wav', round(D, 2), 's, peak', round(float(np.abs(out).max()), 3))
