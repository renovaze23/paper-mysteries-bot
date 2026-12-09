# Clean voice and bus processing for the Paper Mysteries mixes.
# Everything that touches gain is smoothed in the dB domain and stereo-linked, so nothing pumps, wobbles or distorts:
#   voice_chain   zero-phase EQ, de-esser, a gentle RMS compressor, every line matched to the same speech loudness
#   duck_gain     a sidechain from the voice that holds through short pauses (no background swelling between lines)
#   bus_comp      a slow, gentle glue compressor on the whole mix
#   limiter       a look-ahead peak limiter (4x oversampled detection, cosine-free box attack, slow release)
#   lufs          integrated loudness, ITU-R BS.1770-4 (K-weighting, 400 ms blocks, absolute and relative gates)
#   master        set the mix to a loudness target under a true-peak ceiling with one linear gain plus the limiter
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, bilinear, tf2sos, resample_poly
from scipy.ndimage import minimum_filter1d, uniform_filter1d, binary_closing

def _sos(kind, f, sr, o=2): return butter(o, f, kind, fs=sr, output='sos')
def lpz(x, f, sr, o=2): return sosfiltfilt(_sos('low', f, sr, o), x, axis=0)       # zero phase: copies stay in phase when summed
def hpz(x, f, sr, o=2): return sosfiltfilt(_sos('high', f, sr, o), x, axis=0)
def bpz(x, lo, hi, sr, o=2): return sosfiltfilt(_sos('band', [lo, hi], sr, o), x, axis=0)
db = lambda g: 20 * np.log10(np.maximum(g, 1e-12))
undb = lambda d: 10 ** (d / 20)

def onepole(x, att, rel, sr):
    """attack/release follower on a positive signal (per sample; works on 1D)"""
    a, r = np.exp(-1 / (att * sr)), np.exp(-1 / (rel * sr)); y = np.empty_like(x); e = x[0]
    for i in range(len(x)):
        c = x[i]; e = a * e + (1 - a) * c if c > e else r * e + (1 - r) * c; y[i] = e
    return y

def env_db(x, sr, win=.01):
    """short-term RMS level in dB (linked over channels)"""
    p = x ** 2 if x.ndim == 1 else (x ** 2).mean(1)
    return db(np.sqrt(np.maximum(uniform_filter1d(p, max(1, int(win * sr))), 0) + 1e-20))

# ---------- loudness (BS.1770-4) ----------
def _kw(sr):
    # pre-filter (high shelf +4 dB at ~1.7 kHz) and RLB high-pass (~38 Hz), designed by bilinear transform for any rate
    f0, G, Q = 1681.974450955533, 3.999843853973347, .7071752369554196
    K = np.tan(np.pi * f0 / sr); Vh = 10 ** (G / 20); Vb = Vh ** .4996667741545416; a0 = 1 + K / Q + K * K
    b1 = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0]; a1 = [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]
    f0, Q = 38.13547087602444, .5003270373238773; K = np.tan(np.pi * f0 / sr)
    a2 = [1, 2 * (K * K - 1) / (1 + K / Q + K * K), (1 - K / Q + K * K) / (1 + K / Q + K * K)]; b2 = [1, -2, 1]
    return np.vstack([tf2sos(b1, a1), tf2sos(b2, a2)])
def lufs(x, sr):
    x = x[:, None] if x.ndim == 1 else x
    y = sosfilt(_kw(sr), x, axis=0); n, h = int(.4 * sr), int(.1 * sr)
    z = np.array([(y[i:i + n] ** 2).mean(0).sum() for i in range(0, len(y) - n, h)])
    L = -.691 + 10 * np.log10(z + 1e-20); z = z[L > -70]
    if not len(z): return -70.0
    rel = -.691 + 10 * np.log10(z.mean()) - 10; L2 = -.691 + 10 * np.log10(z + 1e-20)
    return float(-.691 + 10 * np.log10(z[L2 > rel].mean()))
def true_peak(x, sr):
    x = x[:, None] if x.ndim == 1 else x
    return float(db(np.abs(resample_poly(x, 4, 1, axis=0)).max()))

# ---------- voice ----------
def speech_rms_db(x, sr):
    """loudness of the speech itself: RMS of the 30 ms frames within 30 dB of the loudest"""
    e = env_db(x, sr, .03); act = e > e.max() - 30
    return float(db(np.sqrt(np.mean(x[act] ** 2))))
def deess(x, sr, lo=5200, thr=-30, ratio=4):
    """split at ~5 kHz (zero phase), compress only the top band when sibilants spike"""
    low = lpz(x, lo, sr, 4); high = x - low
    e = onepole(np.abs(high) ** 2, .002, .06, sr); lev = 10 * np.log10(e + 1e-20)
    ref = speech_rms_db(x, sr) + thr + 30   # threshold relative to the line's speech level
    gr = np.minimum(0, (ref - lev) * (1 - 1 / ratio)); return low + high * undb(gr)
def rms_comp(x, sr, thr, ratio, att=.01, rel=.15, knee=6, makeup=0.0):
    """feed-forward RMS compressor, gain computed and smoothed in dB, stereo-linked"""
    p = x ** 2 if x.ndim == 1 else (x ** 2).mean(1)
    lev = 10 * np.log10(np.maximum(uniform_filter1d(p, int(.005 * sr)), 0) + 1e-20)
    over = lev - thr
    gr = np.where(over <= -knee / 2, 0, np.where(over >= knee / 2, -over * (1 - 1 / ratio), -(over + knee / 2) ** 2 / (2 * knee) * (1 - 1 / ratio)))
    gs = -onepole(-gr, att, rel, sr)   # reduction attacks fast, recovers slowly
    g = undb(gs + makeup); return x * (g if x.ndim == 1 else g[:, None]), gs
def voice_chain(x, sr, target=-20.0):
    x = x - x.mean()
    x = hpz(x, 75, sr, 2)                                        # rumble and plosive thumps
    x = x + .22 * lpz(x, 230, sr) + .12 * bpz(x, 2500, 4500, sr)  # chest warmth and a little presence, all phase-coherent
    x = deess(x, sr)
    x = x * undb(target - speech_rms_db(x, sr))                  # every line at the same speech level
    x, _ = rms_comp(x, sr, target + 5, 2.2, .008, .14, 8)        # only the loudest syllables are touched
    x = x * undb(target - speech_rms_db(x, sr))
    n = int(.004 * sr); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    return x

# ---------- ducking ----------
def duck_gain(vo, sr, floor, att=.04, rel=.35, hold_gap=.7, pre=.15):
    """1 where there is no voice, `floor` (linear) under it. Pauses shorter than hold_gap stay ducked;
    the duck starts `pre` seconds before the first syllable and the gain moves in dB, so the background glides"""
    e = env_db(vo, sr, .03); act = e > e.max() - 40
    hop = int(.01 * sr); a = act[::hop]
    a = binary_closing(np.pad(a, int(hold_gap / .01)), np.ones(int(hold_gap / .01), bool))[int(hold_gap / .01):-int(hold_gap / .01)]
    k = int(pre / .01); a = np.convolve(a.astype(float), np.ones(k + 1), 'full')[k:k + len(a)] > 0   # look ahead a little
    act = np.repeat(a, hop)[:len(vo)]; act = np.pad(act, (0, len(vo) - len(act)))
    tgt = np.where(act, db(floor), 0.0)
    g = -onepole(-tgt, att, rel, sr)
    return undb(g)

# ---------- bus ----------
def bus_comp(x, sr, thr=-11, ratio=1.4): return rms_comp(x, sr, thr, ratio, .03, .3, 10)
def limiter(x, sr, ceil_db=-2.0, look=.006, rel=.12):
    """look-ahead limiter: peak estimate from a 4x oversampled signal, the gain reaches its target exactly at the peak
    (min over the look-ahead window, then a box average of the same length), then releases slowly. Stereo-linked"""
    x2 = x[:, None] if x.ndim == 1 else x
    up = np.abs(resample_poly(x2, 4, 1, axis=0)).max(1)
    pk = up[:len(up) // 4 * 4].reshape(-1, 4).max(1); pk = np.pad(pk, (0, len(x2) - len(pk)), mode='edge')
    req = np.minimum(1, undb(ceil_db) / np.maximum(pk, 1e-12))
    L = max(2, int(look * sr))
    ga = minimum_filter1d(req, L, origin=-(L // 2))                 # min over [i, i+L)
    ga = np.convolve(np.concatenate([np.ones(L), ga]), np.ones(L) / L, 'full')[L:L + len(ga)]   # average over (i-L, i]: reaches the min at the peak (unity before the start)
    ga = np.minimum(ga, req)
    r = np.exp(-1 / (rel * sr)); g = np.empty_like(ga); c = 1.0
    for i in range(len(ga)):
        c = ga[i] if ga[i] < c else min(ga[i], 1 - (1 - c) * r); g[i] = c
    y = x2 * g[:, None]
    return (y[:, 0] if x.ndim == 1 else y), g

def master(x, sr, target=-14.0, ceil_db=-2.0, it=3):
    """one linear gain to the loudness target, the limiter catching only the peaks; repeated because limiting lowers loudness"""
    gain = target - lufs(x, sr)
    for _ in range(it):
        y, g = limiter(x * undb(gain), sr, ceil_db)
        L = lufs(y, sr); gain += target - L
        if abs(target - L) < .1: break
    return y, g, gain
