"""sound.py - the 8-bit sound engine for Pixel Disasters. Everything is synthesised in numpy at
48 kHz stereo float; nothing is sampled or licensed.

Quality rules this file keeps:
  * band-limited oscillators (PolyBLEP) so square and saw waves don't alias into a harsh hiss;
  * every sound starts and ends on a fade (>= 2 ms), so nothing clicks;
  * bass is layered: a clean sub for headphones plus saturated harmonics so it still reads on a phone
    speaker, which can't play below ~150 Hz;
  * the music ducks under impacts (sidechain), so the effects that carry the story are never masked;
  * the master is near-mono (like the reference: L/R correlation 0.97) with a little width on the
    pad and the reverb only;
  * loudness is set by one fixed gain to -14 LUFS, then a 4x-oversampled peak limiter at -1.5 dBTP.
    No loudnorm, no per-section compression.
"""
import math
import subprocess
import tempfile
import os
import numpy as np
from scipy import signal

SR = 48000


# ------------------------------------------------------------------ basics
def secs(n):
    return int(round(n * SR))


def midi_hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


NOTE = {n: i for i, n in enumerate("C C# D D# E F F# G G# A A# B".split())}


def note(s):
    """'D2' -> midi number; 'A#3', 'Bb3' accepted."""
    s = s.replace("Db", "C#").replace("Eb", "D#").replace("Gb", "F#").replace("Ab", "G#").replace("Bb", "A#")
    name, octv = s[:-1], int(s[-1])
    return 12 * (octv + 1) + NOTE[name]


def env_adsr(n, a=0.003, d=0.05, s=0.6, r=0.05, curve=3.0):
    """ADSR over n samples (release is inside n). Exponential-ish segments, never a hard edge."""
    A, D, R = max(secs(a), 96), secs(d), max(secs(r), 96)
    S = max(n - A - D - R, 0)
    t = lambda k: np.linspace(0, 1, k, endpoint=False) if k > 0 else np.zeros(0)
    att = 1 - (1 - t(A)) ** 2
    dec = s + (1 - s) * np.exp(-curve * t(D) * 1.6)
    sus = np.full(S, s)
    last = s if S else (dec[-1] if D else 1.0)
    rel = last * (1 - t(R)) ** 2
    e = np.concatenate([att, dec, sus, rel])[:n]
    if len(e) < n:
        e = np.pad(e, (0, n - len(e)))
    return e


def env_perc(n, a=0.002, decay=0.1):
    t = np.arange(n) / SR
    e = np.exp(-t / max(decay, 1e-4))
    A = max(secs(a), 48)
    e[:A] *= np.linspace(0, 1, A) ** 2
    F = min(secs(0.004), n)
    e[-F:] *= np.linspace(1, 0, F)
    return e


# ------------------------------------------------------------------ oscillators (PolyBLEP)
def _phase(freq, n):
    f = np.broadcast_to(np.asarray(freq, float), (n,))
    dt = f / SR
    ph = np.cumsum(dt) % 1.0
    return ph, dt


def _blep(t, dt):
    out = np.zeros_like(t)
    m1 = t < dt
    x = t[m1] / dt[m1]
    out[m1] = x + x - x * x - 1
    m2 = t > 1 - dt
    x = (t[m2] - 1) / dt[m2]
    out[m2] = x * x + x + x + 1
    return out


def pulse(freq, n, duty=0.5):
    ph, dt = _phase(freq, n)
    y = np.where(ph < duty, 1.0, -1.0)
    y += _blep(ph, dt)
    y -= _blep((ph - duty) % 1.0, dt)
    return y - (2 * duty - 1)          # remove DC of non-50% duty


def saw(freq, n):
    ph, dt = _phase(freq, n)
    return 2 * ph - 1 - _blep(ph, dt)


def tri(freq, n, steps=16):
    """NES-style stepped triangle (4-bit), softened by a gentle lowpass so the steps don't buzz."""
    ph, _ = _phase(freq, n)
    y = 4 * np.abs(ph - 0.5) - 1
    y = np.round((y + 1) / 2 * (steps - 1)) / (steps - 1) * 2 - 1
    return lp(y, 6000)


def sine(freq, n, ph0=0.0):
    ph, _ = _phase(freq, n)
    return np.sin(2 * np.pi * (ph + ph0))


def noise(n, seed=0):
    return np.random.default_rng(seed).standard_normal(n)


def lfsr_noise(n, rate=8000, seed=1, short=False):
    """NES noise channel: a 15-bit LFSR clocked at `rate`, held between clocks."""
    steps = int(n * rate / SR) + 2
    reg, out = (seed * 7919) & 0x7FFF or 1, np.empty(steps)
    tap = 6 if short else 1
    for i in range(steps):
        fb = (reg ^ (reg >> tap)) & 1
        reg = (reg >> 1) | (fb << 14)
        out[i] = 1.0 if reg & 1 else -1.0
    idx = (np.arange(n) * rate / SR).astype(int)
    return out[idx]


# ------------------------------------------------------------------ filters
def _sos(kind, f, order=2, q=None):
    f = np.clip(np.asarray(f, float), 10, SR / 2 * 0.95)
    return signal.butter(order, f, kind, fs=SR, output="sos")


def lp(x, f, order=2):
    return signal.sosfilt(_sos("lowpass", f, order), x, axis=0)


def hp(x, f, order=2):
    return signal.sosfilt(_sos("highpass", f, order), x, axis=0)


def bp(x, f0, f1, order=2):
    return signal.sosfilt(_sos("bandpass", [f0, f1], order), x, axis=0)


def svf_sweep(x, cutoff, res=0.5, mode="lp"):
    """A time-varying state-variable filter (Chamberlin, 2x oversampled) for filter sweeps."""
    n = len(x)
    fc = np.broadcast_to(np.asarray(cutoff, float), (n,))
    fq = 2 * np.sin(np.pi * np.clip(fc, 20, SR / 6) / (2 * SR))
    q = 1.0 / max(res * 2, 0.15)
    low = band = 0.0
    out = np.empty(n)
    for i in range(n):
        xi, f = x[i], fq[i]
        for _ in range(2):
            low += f * band
            high = xi - low - q * band
            band += f * high
        out[i] = low if mode == "lp" else band if mode == "bp" else high
    return out


def peak_eq(x, f0, gain_db, q=1.0):
    A = 10 ** (gain_db / 40)
    w = 2 * np.pi * f0 / SR
    al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]
    a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)


def shelf(x, f0, gain_db, high=True):
    A = 10 ** (gain_db / 40)
    w = 2 * np.pi * f0 / SR
    al = np.sin(w) / 2 * math.sqrt(2)
    c = np.cos(w)
    sA = 2 * math.sqrt(A) * al
    if high:
        b = [A * ((A + 1) + (A - 1) * c + sA), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - sA)]
        a = [(A + 1) - (A - 1) * c + sA, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - sA]
    else:
        b = [A * ((A + 1) - (A - 1) * c + sA), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - sA)]
        a = [(A + 1) + (A - 1) * c + sA, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - sA]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)


def sat(x, drive=1.0):
    """Soft saturation (tanh), level-compensated. Adds harmonics a phone speaker can play."""
    return np.tanh(x * drive) / np.tanh(drive)


def crush(x, bits=6, hold=2):
    """Bit-crush and sample-hold: the 8-bit grit, used sparingly on impacts."""
    q = 2 ** (bits - 1)
    y = np.round(x * q) / q
    if hold > 1:
        y = np.repeat(y[::hold], hold)[:len(x)]
    return lp(y, 9000)


# ------------------------------------------------------------------ space
def reverb(x, size=0.5, damp=4500, seed=3):
    """A small Schroeder/Freeverb-style plate, stereo by using different comb lengths per side.
    x is mono; returns (n, 2) wet signal only."""
    combs = np.array([1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617]) * SR / 44100
    aps = np.array([556, 441, 341, 225]) * SR / 44100
    fb = 0.70 + 0.26 * size
    xin = lp(x, damp)
    out = []
    for spread in (0, 23):
        acc = np.zeros(len(x))
        for d in combs:
            D = int(d + spread)
            a = np.zeros(D + 1); a[0] = 1; a[D] = -fb
            acc += signal.lfilter([1.0], a, xin)
        y = acc / len(combs)
        for d in aps:
            D = int(d + spread)
            b = np.zeros(D + 1); b[0] = -0.5; b[D] = 1
            a = np.zeros(D + 1); a[0] = 1; a[D] = -0.5
            y = signal.lfilter(b, a, y)
        out.append(lp(y, damp))
    return hp(np.stack(out, 1), 180)


# ------------------------------------------------------------------ the mix bus
class Mix:
    """Buses: 'music', 'sfx', 'amb'. add() drops a mono (or stereo) clip in at time t with a pan."""

    def __init__(self, dur):
        self.n = secs(dur) + SR
        self.bus = {k: np.zeros((self.n, 2)) for k in ("music", "sfx", "amb")}
        self.send = np.zeros(self.n)          # reverb send (mono)
        self.key = np.zeros(self.n)           # sidechain key: impacts duck the music
        self.mutes = []                       # (t0, t1): music, ambience and reverb drop out

    def mute(self, t0, t1):
        """Silence between t0 and t1: the bed (music, ambience, reverb) cuts in 15 ms, effects already
        ringing fade over 60 ms so a tail decays into the gap instead of being chopped."""
        self.mutes.append((t0, t1))

    def add(self, bus, t, x, gain_db=0.0, pan=0.0, verb=0.0, duck=0.0):
        i = secs(t)
        if i >= self.n or len(x) == 0:
            return
        x = x[: self.n - i] * 10 ** (gain_db / 20)
        if x.ndim == 1:
            l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
            st = np.stack([x * l, x * r], 1) * math.sqrt(2)
            mono = x
        else:
            st, mono = x, x.mean(1)
        self.bus[bus][i:i + len(x)] += st
        if verb:
            self.send[i:i + len(x)] += mono * verb
        if duck:
            self.key[i:i + len(x)] += np.abs(mono) * duck

    def render(self, duck_db=4.0, verb_size=0.45):
        # sidechain: a smoothed envelope of the impacts pulls the music down by up to duck_db
        k = signal.lfilter([1 - 0.9993], [1, -0.9993], self.key)          # ~30 ms release
        k = k / (k.max() + 1e-9)
        g = 10 ** (-duck_db * np.clip(k * 1.6, 0, 1) / 20)
        music = self.bus["music"] * g[:, None]
        wet = reverb(self.send, size=verb_size)
        bed = music + self.bus["amb"] + wet
        for t0, t1 in self.mutes:                                          # hard 15 ms out, 30 ms back in
            g = np.ones(self.n)
            a, b = secs(t0), secs(t1)
            fo, fi = secs(0.015), secs(0.03)
            g[a:a + fo] = np.linspace(1, 0, fo) ** 2
            g[a + fo:b] = 0
            g[b:b + fi] = np.linspace(0, 1, fi) ** 2
            bed *= g[:, None]
            gs = np.ones(self.n); so = secs(0.06)
            gs[a:a + so] = np.linspace(1, 0, so) ** 2
            gs[a + so:b] = 0                                                # effects return instantly: the crash hits hard
            self.bus["sfx"] *= gs[:, None]
        mix = bed + self.bus["sfx"]
        mix = hp(mix, 28, order=4)                                         # nothing useful below 28 Hz
        mix = glue(mix)
        return mix


def glue(x, thresh_db=-16, ratio=2.0, att=0.010, rel=0.150):
    """Gentle bus compression with a stereo-linked RMS detector (keeps LRA tight like the reference)."""
    lvl = np.mean(x ** 2, 1)
    a_a, a_r = math.exp(-1 / (att * SR)), math.exp(-1 / (rel * SR))
    sm = signal.lfilter([1 - a_r], [1, -a_r], lvl)
    fast = signal.lfilter([1 - a_a], [1, -a_a], lvl)
    env = np.maximum(sm, fast)
    db = 10 * np.log10(env + 1e-12)
    over = np.maximum(db - thresh_db, 0)
    gr = -over * (1 - 1 / ratio)
    gr = signal.lfilter([1 - a_r], [1, -a_r], gr)                         # smooth the gain itself
    return x * (10 ** (gr / 20))[:, None]


# ------------------------------------------------------------------ mastering
def lufs(path):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    I = float(out.split("I:")[-1].split("LUFS")[0])
    tp = float(out.split("Peak:")[-1].split("dBFS")[0])
    lra = float(out.split("LRA:")[-1].split("LU")[0])
    return I, tp, lra


def write_wav(path, x):
    import soundfile as sf
    sf.write(path, x.astype(np.float32), SR, subtype="FLOAT")


def master(x, path, target=-14.0, ceiling=-1.5):
    """One fixed gain to the target loudness, then a 4x-oversampled lookahead limiter.
    Re-measures after limiting and trims once if the limiter cost loudness."""
    with tempfile.TemporaryDirectory() as td:
        raw = os.path.join(td, "raw.wav")
        write_wav(raw, x)
        I, _, _ = lufs(raw)
        y = x
        for _ in range(2):
            y = y * 10 ** ((target - I) / 20)
            y = limit(y, ceiling)
            write_wav(raw, y)
            I, tp, lra = lufs(raw)
            if abs(I - target) < 0.15:
                break
        import soundfile as sf
        sf.write(path, y.astype(np.float32), SR, subtype="PCM_24")
    return lufs(path)


def limit(x, ceiling_db=-1.5, look=0.002, rel=0.08):
    """Peak limiter on a 4x-oversampled copy, so inter-sample (true) peaks are caught.
    The needed gain is min-held over +-look and then averaged over look, so the smoothed gain is
    always at or below what each peak needs (no overshoot), and it never steps (no distortion clicks)."""
    from scipy.ndimage import minimum_filter1d
    up = signal.resample_poly(x, 4, 1, axis=0)
    c = 10 ** ((ceiling_db - 0.2) / 20)
    need = np.minimum(1.0, c / np.maximum(np.max(np.abs(up), 1), 1e-9))
    L = max(int(look * SR * 4), 2)
    need = minimum_filter1d(need, 2 * L + 1)
    a_r = math.exp(-1 / (rel * SR * 4))
    # release: the gain recovers with a one-pole, but may never sit above `need`
    g = need.copy()
    if np.any(need < 1.0):
        cur, g = 1.0, np.empty_like(need)
        for i in range(len(need)):
            v = need[i]
            cur = v if v < cur else v + (cur - v) * a_r
            g[i] = cur
    g = np.convolve(g, np.ones(L) / L, "same")
    y = up * g[:, None]
    return signal.resample_poly(y, 1, 4, axis=0)


# ------------------------------------------------------------------ instruments (music)
def kick(dur=0.35, f0=150, f1=48):
    n = secs(dur); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.035)
    body = sine(f, n) * env_perc(n, 0.001, 0.16)
    click = hp(noise(secs(0.006), 11), 2500) * env_perc(secs(0.006), 0.0005, 0.002)
    body[: len(click)] += click * 0.25
    return sat(body * 1.4, 1.6) * 0.8


def hat(dur=0.05, seed=4, open_=False):
    n = secs(0.22 if open_ else dur)
    x = hp(lfsr_noise(n, 24000, seed), 6500)
    return x * env_perc(n, 0.0005, 0.07 if open_ else 0.015) * 0.5


def snare(dur=0.22, seed=5):
    n = secs(dur)
    tone = tri(np.linspace(240, 170, n), n) * env_perc(n, 0.001, 0.05)
    nz = bp(lfsr_noise(n, 18000, seed), 1200, 9000) * env_perc(n, 0.001, 0.08)
    return (tone * 0.6 + nz * 0.7) * 0.8


def bass(m, dur, gate=0.85):
    """Pulse bass: a clean sine sub (felt on headphones) + a saturated 25% pulse an octave up
    through a lowpass (heard on a phone)."""
    n = secs(dur); f = midi_hz(m)
    ng = int(n * gate)
    e = env_adsr(ng, 0.004, 0.08, 0.7, 0.03)
    sub = sine(f, ng) * e
    body = lp(sat(pulse(f, ng, 0.25) * 1.2, 2.0), 900) * e
    out = np.zeros(n); out[:ng] = sub * 0.75 + body * 0.45
    return out


def arp(m, dur, duty=0.125, bright=3500):
    n = secs(dur)
    f = midi_hz(m) * (1 + 0.002 * np.sin(2 * np.pi * 5.5 * np.arange(n) / SR))   # a hint of vibrato
    x = lp(pulse(f, n, duty), bright, 2)
    return x * env_adsr(n, 0.002, 0.06, 0.35, 0.03) * 0.5


def lead(m, dur, duty=0.25, bright=4500):
    n = secs(dur); t = np.arange(n) / SR
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5.0 * t) * np.clip((t - 0.12) / 0.2, 0, 1)
    x = lp(pulse(midi_hz(m) * vib, n, duty), bright, 2)
    return x * env_adsr(n, 0.004, 0.1, 0.6, 0.06) * 0.45


def pad(ms, dur, bright=1400):
    """Soft chord: two detuned saws per note, lowpassed. Returned stereo (the only wide element)."""
    n = secs(dur)
    L = np.zeros(n); R = np.zeros(n)
    for m in ms:
        f = midi_hz(m)
        L += saw(f * 0.997, n) + saw(f * 1.004, n) * 0.6
        R += saw(f * 1.003, n) + saw(f * 0.995, n) * 0.6
    e = env_adsr(n, 0.25, 0.3, 0.8, 0.35)
    st = np.stack([lp(L, bright), lp(R, bright)], 1) * e[:, None]
    return st / (len(ms) * 1.6) * 0.5


# ------------------------------------------------------------------ sound effects
def blip(m=84, dur=0.028, duty=0.25):
    """One typed letter: a tiny pulse tick, pitched, with a fast fall so it reads as a 'tick' not a beep."""
    n = secs(dur); t = np.arange(n) / SR
    f = midi_hz(m) * (1 + 0.5 * np.exp(-t / 0.004))
    return lp(pulse(f, n, duty), 7000) * env_perc(n, 0.0008, 0.012) * 0.6


def pop(m0=72, m1=91, dur=0.09, duty=0.5):
    """A label appearing: the classic 8-bit upward chirp."""
    n = secs(dur); t = np.linspace(0, 1, n)
    f = midi_hz(m0 + (m1 - m0) * (1 - (1 - t) ** 2))
    return lp(pulse(f, n, duty), 8000) * env_perc(n, 0.001, dur * 0.6) * 0.5


def tick_tag():
    """The time tag flicking to a new value: two quick square ticks."""
    a = blip(96, 0.02, 0.5); b = blip(103, 0.03, 0.5)
    out = np.zeros(secs(0.08)); out[: len(a)] += a; out[secs(0.045): secs(0.045) + len(b)] += b
    return out


def whoosh(dur=0.5, f0=500, f1=2500, seed=7, q=0.7):
    """A vortex peeling off: bandpassed noise whose centre sweeps, with an envelope that swells."""
    n = secs(dur); t = np.linspace(0, 1, n)
    fc = f0 * (f1 / f0) ** (np.sin(t * np.pi / 2))
    x = svf_sweep(noise(n, seed), fc, q, "bp")
    e = np.sin(np.pi * t) ** 1.5
    return x * e * 0.9


def groan(dur=0.6, m=36, bend=-1.5, amt=1.0, seed=9):
    """Steel under load: a low saw with slow pitch bend, a resonant lowpass, and a metallic
    ring (inharmonic partials) on top. amt (0..1) scales intensity: more drive, brighter, louder."""
    n = secs(dur); t = np.arange(n) / SR; u = t / dur
    f = midi_hz(m) * 2 ** (bend * u / 12) * (1 + 0.01 * np.sin(2 * np.pi * 7 * t))
    body = saw(f, n) + 0.5 * pulse(f * 1.5, n, 0.3)
    body = svf_sweep(body, 220 + 700 * amt * np.sin(np.pi * u), 0.9, "lp")
    body = sat(body * (1 + 2 * amt), 1.5 + 2 * amt)
    ring = sum(sine(midi_hz(m) * k, n) * w for k, w in ((5.43, 0.5), (8.91, 0.3), (13.2, 0.15)))
    ring = ring * np.exp(-u * 3) * (0.15 + 0.25 * amt)
    e = env_adsr(n, 0.06, dur * 0.3, 0.7, dur * 0.35)
    return (body * 0.7 + ring) * e * (0.45 + 0.45 * amt)


def thump(dur=0.25, f0=110, f1=45, grit=True):
    """A small impact (the vortex pushing the deck edge): a sine drop + a crushed transient."""
    n = secs(dur); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.03)
    x = sine(f, n) * env_perc(n, 0.001, 0.09)
    if grit:
        tr = crush(lp(noise(secs(0.03), 13), 3000), 5, 3) * env_perc(secs(0.03), 0.0005, 0.01)
        x[: len(tr)] += tr * 0.35
    return sat(x * 1.3, 1.4) * 0.8


def wind_bed(dur, strength, seed=21):
    """Stereo wind: two decorrelated pink-ish noises through a bandpass whose centre and level
    follow `strength` (an array 0..1 sampled at SR, or a scalar). Gusts are slow random swells."""
    n = secs(dur)
    s = np.broadcast_to(np.asarray(strength, float), (n,))
    rng = np.random.default_rng(seed)
    g = signal.resample(rng.standard_normal(int(dur * 3) + 4), n)          # slow gusts
    g = 0.75 + 0.25 * g / (np.abs(g).max() + 1e-9)
    out = []
    for ch in range(2):
        w = rng.standard_normal(n)
        pink = signal.lfilter([0.049922, -0.095993, 0.050612, -0.004408], [1, -2.494956, 2.017265, -0.522189], w)
        fc = 350 + 1300 * s * g
        x = svf_sweep(pink * 6, fc, 0.25, "bp") + 0.35 * lp(pink * 6, 300)   # wide band: air, not a whistle
        out.append(x)
    st = np.stack(out, 1)
    st = (st[:, :1] * 0.7 + st * 0.3)                                          # mostly mono, a little air
    return st * (0.25 + 0.75 * s)[:, None] * g[:, None] * 0.35



# ------------------------------------------------------------------ disaster effects
def riser(dur=1.0, seed=31):
    """Tension into a cut: noise whose bandpass climbs, plus a pulse sweeping up an octave and a half."""
    n = secs(dur); u = np.linspace(0, 1, n)
    nz = svf_sweep(noise(n, seed), 400 * (8000 / 400) ** u, 0.8, "bp")
    tone = lp(pulse(midi_hz(57 + 18 * u ** 1.5), n, 0.25), 6000) * 0.25
    e = u ** 2
    e[-secs(0.01):] *= np.linspace(1, 0, secs(0.01))
    return (nz * 0.8 + tone) * e


def snap(k=0, seed=0):
    """A hanger (suspender cable) parting - 'like gun shots': a crushed crack, a steel twang that whips
    down in pitch, and a short low knock. k raises the twang a whole tone per snap."""
    n = secs(0.7); t = np.arange(n) / SR
    crack_n = secs(0.03)
    crack = crush(bp(noise(crack_n, 40 + k), 700, 7000), 5, 2) * env_perc(crack_n, 0.0003, 0.008) * 1.6
    f = (1800 * 2 ** (2 * k / 12)) * np.exp(-t / 0.08) + 260
    twang = lp(pulse(f, n, 0.25), 7000) * env_perc(n, 0.001, 0.09) * 0.5
    ring = sum(sine(f0 * 2 ** (2 * k / 12), n) * w for f0, w in ((1320, 0.3), (2170, 0.22), (3010, 0.12))) * env_perc(n, 0.001, 0.25) * 0.35
    knock = thump(0.18, 140, 55, grit=False) * 0.6
    out = twang + ring
    out[:crack_n] += crack
    out[:len(knock)] += knock
    return sat(out * 1.2, 1.3)


def tear(dur=1.6, seed=41):
    """Steel and concrete tearing, heard in slow motion: resonant noise bands sweeping down, broken
    into crackle by random grains, over a pitched-down metal groan."""
    n = secs(dur); u = np.linspace(0, 1, n); rng = np.random.default_rng(seed)
    grains = np.zeros(n)
    for _ in range(int(dur * 55)):
        i = rng.integers(0, n - secs(0.03)); L = secs(rng.uniform(0.004, 0.025))
        grains[i:i + L] += rng.uniform(0.3, 1.0) * np.hanning(L)
    grains = lp(grains, 60) * 4 + 0.25
    bands = 0
    for f0, f1, w in ((1900, 500, 0.6), (3100, 900, 0.35), (900, 220, 0.6)):
        bands = bands + svf_sweep(noise(n, seed + int(f0)), f0 * (f1 / f0) ** u, 0.85, "bp") * w
    shriek = bands * grains
    groan_ = groan(dur, 28, -3.0, 1.0, seed) * 0.8
    e = env_adsr(n, 0.01, 0.3, 0.6, dur * 0.5)
    return sat((shriek * 0.9 + groan_) * e * 1.3, 1.6) * 0.8


def boom(size=1.0, dur=2.0):
    """A body hitting water from 190 ft, slowed: a sub drop with a long tail, saturated so the
    impact also exists for phone speakers, plus a lowpassed noise slam."""
    n = secs(dur); t = np.arange(n) / SR
    f = 30 + 45 * np.exp(-t / 0.12)
    sub = sine(f, n) * env_perc(n, 0.002, 0.55 * size)
    harm = lp(sat(sub * 3, 3.0), 700) * 0.35
    slam = lp(noise(n, int(size * 100)), 500) * env_perc(n, 0.001, 0.25) * 0.8
    crk = crush(lp(noise(secs(0.05), 7), 2500), 4, 4) * env_perc(secs(0.05), 0.0005, 0.02)
    out = sub * 0.9 + harm + slam
    out[:len(crk)] += crk * 0.5
    return sat(out * 1.1, 1.3) * (0.7 + 0.3 * size)


def splash(size=1.0, dur=1.8, seed=70):
    """The water thrown up: noise with a falling lowpass, a low 'whump' band, and a spatter tail."""
    n = secs(dur); u = np.linspace(0, 1, n)
    body = svf_sweep(noise(n, seed), 6000 * (500 / 6000) ** (u ** 0.6), 0.6, "lp")
    whump = bp(noise(n, seed + 1), 150, 700) * env_perc(n, 0.004, 0.18)
    e = env_adsr(n, 0.008, 0.25, 0.45, dur * 0.6)
    spatter = np.zeros(n); rng = np.random.default_rng(seed)
    for _ in range(int(60 * size)):
        i = int(rng.uniform(0.2, 0.95) * n); L = secs(0.006)
        if i + L < n:
            spatter[i:i + L] += hp(rng.standard_normal(L), 2500) * np.hanning(L) * rng.uniform(0.2, 0.7)
    return (body * e * 0.9 + whump * 1.2 + spatter * 0.5) * (0.6 + 0.4 * size)


def bubbles(dur=1.5, seed=80):
    """8-bit bubbles: short sine blips that chirp upward, thinning out."""
    n = secs(dur); out = np.zeros(n); rng = np.random.default_rng(seed)
    for k in range(26):
        t0 = (rng.uniform(0, 1) ** 1.8) * (dur - 0.1)
        L = secs(rng.uniform(0.03, 0.07))
        f0 = rng.uniform(350, 1200)
        tt = np.arange(L) / SR
        b = sine(f0 * (1 + 2.5 * tt / tt[-1]), L) * env_perc(L, 0.002, L / SR * 0.4)
        i = secs(t0)
        if i + L < n:
            out[i:i + L] += b * rng.uniform(0.3, 1.0)
    return out * 0.6


def rumble(dur=3.0, seed=90):
    """The aftermath under everything: low noise with harmonics, slowly dying."""
    n = secs(dur)
    x = lp(noise(n, seed), 140, 4)
    x = x / (np.abs(x).max() + 1e-9)
    x = sat(x * 2.5, 2.5) * 0.6 + lp(x, 80) * 0.6
    e = env_adsr(n, 0.3, 0.5, 0.6, dur * 0.6)
    return x * e * 0.8


# ------------------------------------------------------------------ film transitions and small effects
def rewind_fx(dur=0.6, seed=101):
    """VHS rewind: a chirping descending pulse run (the chip 'rewind' trill), tape hiss with 30 Hz
    flutter, and a whine that bends down - ends with a short mechanical clunk."""
    n = secs(dur); t = np.arange(n) / SR; u = t / dur
    trill_f = midi_hz(96 - 30 * u) * (1 + 0.08 * np.sign(np.sin(2 * np.pi * 28 * t)))
    trill = lp(pulse(trill_f, n, 0.25), 7000) * 0.35
    hiss = bp(noise(n, seed), 2000, 9000) * (0.6 + 0.4 * np.sin(2 * np.pi * 30 * t)) * 0.4
    whine = sine(3200 * 2 ** (-2.5 * u), n) * 0.12
    e = env_adsr(n, 0.01, 0.05, 0.9, 0.04)
    out = (trill + hiss + whine) * e
    clunk = thump(0.12, 160, 70) * 0.5
    out[-len(clunk):] += clunk
    return out


def creak(dur=0.5, m=40, seed=111):
    """A softer steel creak for the galloping waves: a groan with little drive and a wobbling pitch."""
    return groan(dur, m, 0.8, 0.25, seed) * 0.8


def clank(k=0, seed=121):
    """The cable band jolting along the cable: a hard metal hit (inharmonic, bright) with a crushed
    transient and a short knock; k nudges the pitch so three jolts don't sound identical."""
    n = secs(0.6); t = np.arange(n) / SR
    base = 420 * 2 ** (k / 12)
    partials = sum(sine(base * r, n) * w * np.exp(-t / d) for r, w, d in ((1.0, 0.5, 0.25), (2.76, 0.35, 0.12), (5.40, 0.25, 0.07), (8.93, 0.15, 0.04)))
    tr_n = secs(0.02)
    tr = crush(hp(noise(tr_n, seed + k), 1500), 5, 2) * env_perc(tr_n, 0.0003, 0.006)
    out = partials * 0.9
    out[:tr_n] += tr * 1.2
    kn = thump(0.15, 180, 70, grit=False)
    out[:len(kn)] += kn * 0.5
    a = secs(0.001); out[:a] *= np.linspace(0, 1, a)
    return sat(out, 1.3) * 0.9


def spark_ticks(dur=0.3, seed=131):
    """Sparks: a spray of tiny bright clicks."""
    n = secs(dur); out = np.zeros(n); rng = np.random.default_rng(seed)
    for _ in range(18):
        i = int((rng.uniform(0, 1) ** 1.5) * (n - 400)); L = secs(0.004)
        out[i:i + L] += hp(rng.standard_normal(L), 5000) * np.hanning(L) * rng.uniform(0.3, 1)
    return out * 0.7


def zoom_whoosh(dur=0.8, up=True, seed=141):
    """Camera zoom: a swelling noise sweep with a faint rising tone under it."""
    n = secs(dur); u = np.linspace(0, 1, n)
    f0, f1 = (300, 4500) if up else (4500, 300)
    x = svf_sweep(noise(n, seed), f0 * (f1 / f0) ** u, 0.5, "bp")
    tone = sine(midi_hz(50 + (24 if up else -24) * u), n) * 0.08
    e = np.sin(np.pi * u) ** 1.2 if not up else u ** 2 * (1 - u ** 8)
    return (x * 0.9 + tone) * e
