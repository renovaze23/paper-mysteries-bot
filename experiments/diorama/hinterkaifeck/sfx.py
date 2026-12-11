# Sound effects and a music-box motif for the teaser, made from scratch (no samples): snow footsteps along the trail, thumps in
# the attic, the stove crackling when the chimney smokes. Writes fx.wav (48 kHz stereo) on the timeline in timeline.json.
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

# footsteps in the snow while the camera follows the trail: a crunch = filtered noise grains under a short envelope
# each crunch lands where the puppet's foot is planted (half a stride after each step start), so sound and picture agree
for wk in TL['walks']:
    half = wk['stride'] / wk['speed'] / 2
    for k, t in enumerate(wk['steps']):
        if t + half > wk['t1']: break
        n = int(.2 * SR); g = rng.standard_normal(n) * (rng.random(n) < .35)
        s = hp(onepole_lp(g, 3800), 500) * env(n, .006, .06) + onepole_lp(rng.standard_normal(n), 300) * env(n, .004, .03) * .6
        put(s / (np.abs(s).max() + 1e-9), t + half, pan=(-.25 if k % 2 else .25), gain={'andreas': .16, 'unseen': .09}.get(wk['who'], .12))

# footsteps in the attic: heavy, slow, muffled thumps over the line "the family heard footsteps in the attic", then a creak
w = next(x for x in L['l6']['words'] if x['w'].startswith('footsteps'))
for j, dt in enumerate([.05, .8, 1.55, 2.35]):
    n = int(.5 * SR); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * 58 * tt) * np.exp(-tt * 11) + onepole_lp(rng.standard_normal(n), 180) * env(n, .003, .05) * 3
    put(s / np.abs(s).max(), w['t0'] + dt, pan=-.3 + j * .2, gain=.42)
n = int(.6 * SR); tt = np.arange(n) / SR; f = 330 - 60 * tt
creak = np.sin(2 * np.pi * np.cumsum(f) / SR) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 34 * tt))) * env(n, .05, .25)
put(onepole_lp(creak, 1500), w['t0'] + 2.9, pan=-.4, gain=.07)

# the front door: a long hinge creak as it opens (same instants as scene.js), and a low thud with a latch click as it shuts
d0 = TL['night']
n = int(.9 * SR); tt = np.arange(n) / SR; f = 210 + 90 * np.sin(tt * 3.1) - 40 * tt
hinge = np.sin(2 * np.pi * np.cumsum(f) / SR) * (.55 + .45 * np.sign(np.sin(2 * np.pi * (22 + 9 * tt) * tt))) * env(n, .08, .3)
put(onepole_lp(hinge, 1800), d0, pan=-.15, gain=.05)
n = int(.6 * SR); tt = np.arange(n) / SR
thud = np.sin(2 * np.pi * 70 * tt) * np.exp(-tt * 14) + onepole_lp(rng.standard_normal(n), 260) * env(n, .002, .06) * 2.5
put(thud / np.abs(thud).max(), TL['night'] + 5.05, pan=-.15, gain=.32)
n = int(.03 * SR); put(hp(rng.standard_normal(n), 2500) * env(n, .0005, .006), TL['night'] + 5.12, pan=-.15, gain=.08)
# the six markers set down in the snow: a soft wooden tap each
w6 = next(x for x in L['l8']['words'] if x['w'].startswith('six'))['t0']
for i in range(6):
    n = int(.12 * SR); tt = np.arange(n) / SR
    tap = (np.sin(2 * np.pi * 820 * tt) * .6 + np.sin(2 * np.pi * 1340 * tt) * .3) * np.exp(-tt * 55) + hp(rng.standard_normal(n), 1200) * env(n, .0005, .01) * .3
    put(tap, w6 + i * .2 + .05, pan=-.3 + i * .12, gain=.06)

# the stove crackling while the chimney smokes
t0, t1 = L['l9']['t0'] - .3, L['l10']['t1'] + 1.0; t = t0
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
for i, f in enumerate([A5, C6, B5, G5, A5]): put(note(f, 3.2), L['l11']['t0'] + .2 + i * .95, pan=(-.3 if i % 2 else .3), gain=.06)
out = keep + np.stack([reverb(mb[:, 0]), reverb(mb[:, 1])], 1)

out = np.clip(out, -1, 1)
with wave.open(os.path.join(here, 'fx.wav'), 'wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((out * 32767).astype('<i2').tobytes())
print('fx.wav', round(D, 2), 's, peak', round(float(np.abs(out).max()), 3))
