"""face.py - a detailed close-up of the man with the flu (the hook of the flu Short), modelled in 3D.

A signed-distance head built like a sculpture: skull, jaw, cheekbones, brow ridge, eye sockets with eyeballs and
lids, nose with nostrils, lips, ears, swept-back ginger hair and a trimmed red beard (a Van Gogh look).
Rendered with a warm key light (a lamp, upper right), a cool fill (the window, left), soft shadows, ambient
occlusion and a sweaty specular sheen, then put into colour ramps with a light ordered dither.

render(state, t) -> (canvas, pts).  state: "sick" | "pre" | "sneeze".
"""
import math, os, random
import numpy as np
from px import Canvas, C, BAYER

W, H = 270, 480
S = 132.0                                    # pixels per head unit
CX, CY = 135.0, 222.0                        # screen position of the head origin
DITH = (BAYER[np.arange(H)[:, None] % 4, np.arange(W)[None, :] % 4] + 0.5) / 16.0 - 0.5
KEY = np.array([0.62, -0.55, 0.56]); KEY /= np.linalg.norm(KEY)       # the lamp
FILL = np.array([-0.8, -0.15, 0.55]); FILL /= np.linalg.norm(FILL)    # the window
VIEW = np.array([0.0, 0.0, 1.0])
HALF = KEY + VIEW; HALF /= np.linalg.norm(HALF)


# ------------------------------------------------------------------ SDF toolkit (p: (N,3))
def ell(p, c, r):
    q = (p - c) / r
    k0 = np.linalg.norm(q, axis=1)
    k1 = np.linalg.norm(q / r, axis=1)
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-9)


def sph(p, c, r):
    return np.linalg.norm(p - c, axis=1) - r


def cap(p, a, b, r):
    a, b = np.asarray(a, float), np.asarray(b, float)
    pa, ba = p - a, b - a
    h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return np.linalg.norm(pa - h[:, None] * ba, axis=1) - r


def cone(p, a, b, ra, rb):
    a, b = np.asarray(a, float), np.asarray(b, float)
    pa, ba = p - a, b - a
    h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return np.linalg.norm(pa - h[:, None] * ba, axis=1) - (ra + (rb - ra) * h)


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def ssub(base, cut, k):
    h = np.clip(0.5 - 0.5 * (base + cut) / k, 0, 1)
    return base * (1 - h) - cut * h + k * h * (1 - h)


def vnoise(p, seed=0):
    """Smooth 3D value noise in [-1, 1]."""
    i = np.floor(p).astype(np.int64); f = p - i
    f = f * f * (3 - 2 * f)
    def h(ix, iy, iz):
        n = (ix * 73856093) ^ (iy * 19349663) ^ (iz * 83492791) ^ (seed * 2654435761)
        n = (n ^ (n >> 13)) * 1274126177
        return ((n ^ (n >> 16)) & 0xFFFF) / 32767.5 - 1.0
    x0, y0, z0 = i[:, 0], i[:, 1], i[:, 2]
    fx, fy, fz = f[:, 0], f[:, 1], f[:, 2]
    def lerp(a, b, t):
        return a + (b - a) * t
    c00 = lerp(h(x0, y0, z0), h(x0 + 1, y0, z0), fx); c10 = lerp(h(x0, y0 + 1, z0), h(x0 + 1, y0 + 1, z0), fx)
    c01 = lerp(h(x0, y0, z0 + 1), h(x0 + 1, y0, z0 + 1), fx); c11 = lerp(h(x0, y0 + 1, z0 + 1), h(x0 + 1, y0 + 1, z0 + 1), fx)
    return lerp(lerp(c00, c10, fy), lerp(c01, c11, fy), fz)


def mirror(p):
    q = p.copy(); q[:, 0] = np.abs(q[:, 0]); return q


def rot(yaw, pitch, roll):
    cy, sy, cp, sp, cr, sr = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch), math.cos(roll), math.sin(roll)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
    Rz = np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx


# ------------------------------------------------------------------ the head
SKIN, LIP, EYE, HAIR, BEARD, BROW, SWEAT, GLASS, SWEATER, BLANKET, BACK, MASK = range(12)
EYES = [np.array([s * 0.27, -0.10, 0.50]) for s in (-1, 1)]
ER = 0.185


class Head:
    def __init__(self, yaw=0.32, pitch=0.10, roll=0.06, lid=0.0, sneeze=False, mouth=0.0, thermo=True, look="flu", smile=0.0):
        self.look, self.smile = look, smile
        self.R = rot(yaw, pitch, roll)
        self.lid, self.sneeze, self.mouth, self.thermo = lid, sneeze, mouth, thermo
        self.gaze = self.local(np.array([[0.0, 0.10, 1.0]]))[0]; self.gaze /= np.linalg.norm(self.gaze)

    def local(self, p):
        return p @ self.R

    def world(self, q):
        return np.asarray(q, float) @ self.R.T

    def parts(self, p):
        q = self.local(p)
        m = mirror(q)
        x, y, z = q[:, 0], q[:, 1], q[:, 2]
        ax = np.abs(x)
        # skull + face mass + jaw
        d = ell(q, [0, -0.20, -0.10], [0.72, 0.93, 0.90])
        d = smin(d, ell(q, [0, 0.22, 0.17], [0.54, 0.66, 0.665]), 0.15)
        d = smin(d, cap(m, [0.47, 0.42, -0.12], [0.08, 0.84, 0.38], 0.075), 0.14)   # jaw line
        d = smin(d, ell(q, [0, 0.83, 0.45], [0.17, 0.12, 0.16]), 0.09)             # chin
        d = smin(d, cap(m, [0.50, 0.10, -0.18], [0.47, 0.42, -0.12], 0.08), 0.12)   # the back of the jaw, up to the ear
        d = smin(d, ell(m, [0.43, 0.02, 0.38], [0.17, 0.10, 0.15]), 0.07)          # cheekbones
        d = smin(d, ell(m, [0.25, -0.30, 0.56], [0.25, 0.09, 0.13]), 0.08)         # brow ridge
        d = smin(d, ell(m, [0.27, 0.30, 0.45], [0.18, 0.16, 0.16]), 0.10)          # cheeks
        d = smin(d, ell(q, [0, -0.55, 0.36], [0.50, 0.30, 0.33]), 0.12)            # forehead
        d = ssub(d, ell(m, [0.40, 0.30, 0.47], [0.11, 0.09, 0.05]), 0.06)          # gaunt hollows under the cheekbones
        d = ssub(d, ell(m, [0.62, -0.26, 0.30], [0.08, 0.10, 0.04]), 0.06)         # temples
        d = smin(d, ell(m, [0.27, 0.065, 0.60], [0.12, 0.032, 0.05]), 0.03)       # puffy bags under the eyes
        # eye sockets
        d = ssub(d, ell(m, [0.27, -0.10, 0.64], [0.185, 0.135, 0.115]), 0.05)
        # nose
        d = smin(d, cone(q, [0, -0.24, 0.62], [0, 0.18, 0.86], 0.055, 0.085), 0.06)
        d = smin(d, sph(q, [0, 0.21, 0.85], 0.085), 0.05)
        d = smin(d, ell(m, [0.09, 0.27, 0.76], [0.062, 0.055, 0.065]), 0.04)       # alae
        d = ssub(d, ell(m, [0.048, 0.315, 0.79], [0.028, 0.016, 0.05]), 0.015)      # nostrils
        d = ssub(d, ell(m, [0.17, 0.30, 0.74], [0.035, 0.07, 0.04]), 0.03)          # crease beside the nose
        d = ssub(d, cap(m, [0.145, 0.30, 0.75], [0.22, 0.54, 0.63], 0.016), 0.03)  # nose-to-mouth folds
        d = smin(d, cap(m, [0.026, 0.36, 0.80], [0.032, 0.465, 0.755], 0.011), 0.02)   # philtrum ridges
        # mouth: lips are their own material
        qs = q.copy(); qs[:, 1] += self.smile * 1.8 * x * x                            # a smile lifts the corners
        lips = smin(ell(qs, [0, 0.495, 0.685], [0.18, 0.038, 0.07]), ell(qs, [0, 0.562, 0.675], [0.155, 0.045, 0.07]), 0.02)
        lips = ssub(lips, ell(qs, [0, 0.530, 0.76], [0.20, 0.010 + 0.05 * self.mouth, 0.12]), 0.008)
        d = ssub(d, ell(qs, [0, 0.530, 0.74], [0.18, 0.012 + 0.05 * self.mouth, 0.1]), 0.02)
        if self.smile > 0:
            d = smin(d, ell(m, [0.30, 0.30, 0.50], [0.15, 0.11, 0.12]), 0.08 * self.smile)   # cheeks lift
        # ears
        # the ear lives in its own frame, flared out ~30 degrees from the head (ears angle forward)
        ec = np.array([0.79, -0.01, -0.10]); fa = 0.42
        rel = m - ec
        ef = np.stack([rel[:, 0] * math.cos(fa) + rel[:, 2] * math.sin(fa), rel[:, 1],
                       -rel[:, 0] * math.sin(fa) + rel[:, 2] * math.cos(fa)], 1)       # (thickness, height, length)
        ear = ell(ef, [-0.01, -0.01, 0], [0.05, 0.20, 0.13])
        ear = smin(ear, ell(ef, [-0.005, 0.17, 0.02], [0.038, 0.05, 0.05]), 0.03)     # lobe
        ear = ssub(ear, ell(ef, [0.04, -0.01, 0.01], [0.035, 0.165, 0.10]), 0.015)     # hollow inside the rim
        ear = smin(ear, cap(ef, [0.015, -0.12, -0.03], [0.015, 0.07, 0.0], 0.020), 0.02)   # inner ridge
        ear = ssub(ear, ell(ef, [0.035, 0.07, 0.035], [0.03, 0.05, 0.04]), 0.012)      # the bowl by the ear hole
        ear = smin(ear, cap(m, [0.70, -0.01, -0.12], ec + [-0.02, 0.0, -0.02], 0.08), 0.04)   # joins the head
        d = smin(d, ear, 0.05)
        # neck
        skin = smin(d, cap(p, [0, 0.50, -0.26], [0, 1.12, -0.36], 0.32), 0.14)          # the neck stays with the body
        skin = smin(skin, ell(p, [0.0, 0.93, -0.03], [0.045, 0.06, 0.04]), 0.04)        # Adam's apple
        # eyeballs and lids
        eyes = np.minimum(sph(q, EYES[0], ER), sph(q, EYES[1], ER))
        for c in EYES:
            rr = np.linalg.norm(q - c, axis=1)
            shell = np.abs(rr - ER - 0.012) - 0.016
            dx = x - c[0]
            top = c[1] - 0.080 + 1.2 * dx * dx + self.lid * 0.17              # heavy, drooping upper lid
            low = c[1] + 0.092 - 1.15 * dx * dx
            front = c[2] + 0.02 - z
            upper = np.maximum(np.maximum(shell, y - top), front)
            lower = np.maximum(np.maximum(shell, low - y), front)
            skin = smin(skin, np.minimum(upper, lower), 0.012)
        # brows: thick, ginger, raised at the inner end
        brow = np.full(len(q), 1e3)
        # hair: swept back, a little receding, down over the nape
        lim = -0.57 + 0.06 * (ax / 0.4) ** 2 + 0.95 * np.clip((-z + 0.25) / 1.0, 0, 1)
        lim += 0.55 * np.clip((ax - 0.58) / 0.12, 0, 1) * np.clip((0.35 - z) / 0.35, 0, 1)
        lim -= 0.09 * np.exp(-((ax - 0.42) / 0.09) ** 2) * (z > 0.2)
        lim += (0.008 * np.sin(x * 41 + 1.3) + 0.006 * np.sin(x * 97)) * (z > 0.2)
        lim = np.minimum(lim, -0.05 + 0.25 * np.clip((-z - 0.25) / 0.4, 0, 1))      # short at the back and sides
        hair = np.maximum(ell(q, [0, -0.20, -0.10], [0.77, 0.98, 0.95]), y - lim)
        hair = smin(hair, ell(q, [0.05, -0.80, -0.10], [0.62, 0.22, 0.72]), 0.14)
        hair = smin(hair, ell(q, [-0.10, -0.66, 0.36], [0.44, 0.12, 0.26]), 0.10)      # the quiff swept back
        hair = np.maximum(hair, y - lim - 0.03)
        hair += 0.045 * np.clip(1 - (lim - y) / 0.16, 0, 1)                         # thins out to the hairline
        hair = ssub(hair, ell(m, [0.80, 0.0, -0.08], [0.16, 0.27, 0.20]), 0.04)      # hair cut round the ears
        near = hair < 0.12
        if near.any():
            qq = q[near]
            clumps = vnoise(qq * [18, 7, 3], 1) * 0.026 + vnoise(qq * [45, 16, 6], 2) * 0.008
            hair[near] -= clumps + 0.012
        # beard: trimmed close over the jaw and chin, sideburns up to the hair, a moustache
        beard = np.full(len(q), 1e3)
        # sweat beads on the forehead and temple
        sw = 1e3
        for c in ((-0.22, -0.52, 0.0), (0.10, -0.58, 0.0), (0.34, -0.46, 0.0), (0.50, -0.20, 0.0)):
            c = np.array(c)
            c[2] = 0.0
            sw = np.minimum(sw, ell(q, c + [0, 0, 0.75 - 0.55 * abs(c[0])], [0.028, 0.035, 0.028]))
        if self.look == "well":
            sw = np.full(len(q), 1e3)                                                     # no fever sweat
        # the thermometer, from the corner of his mouth
        glass = cap(q, [0.10, 0.533, 0.70], [0.62, 0.76, 1.05], 0.026) if self.thermo else np.full(len(q), 1e3)
        # sweater, blanket
        sweater = np.minimum(cap(mirror(p), [0.22, 1.36, -0.34], [0.92, 1.64, -0.34], 0.27), cap(p, [-0.22, 1.36, -0.34], [0.22, 1.36, -0.34], 0.27))
        sweater = smin(sweater, ell(p, [0, 1.95, -0.30], [0.95, 0.62, 0.42]), 0.25)
        tq = np.stack([np.hypot(p[:, 0] + 0.08, (p[:, 2] + 0.30) * 1.0) - 0.42, (p[:, 1] - 1.28) * 1.5], 1)
        sweater = smin(sweater, np.linalg.norm(tq, axis=1) - 0.075, 0.05)                 # ribbed crew neck
        blanket = np.maximum(sweater - 0.075, 0.40 + 0.30 * np.clip(p[:, 1] - 1.4, 0, 2) - np.abs(p[:, 0]))
        blanket = np.maximum(blanket, 1.34 - p[:, 1] - 0.06 * np.sin(p[:, 0] * 7))
        blanket -= 0.018 * np.sin(p[:, 0] * 11 + p[:, 1] * 3) + 0.010 * np.sin(p[:, 1] * 17 - p[:, 0] * 5)
        blanket = np.full(len(p), 1e3)                                                  # (no blanket: just the sweater)
        back = p[:, 2] + 1.6                                                              # a far plane
        mask = np.full(len(q), 1e3)
        if self.look == "covid":                   # a blue surgical mask, pulled down under his chin
            sh_ = np.abs(ell(q, [0, 0.70, 0.14], [0.52, 0.40, 0.55])) - 0.010
            sh_ -= 0.003 * np.sin(y * 95)                                                 # the pleats
            mask = np.maximum(np.maximum(sh_, 0.79 - y), np.maximum(y - 0.99, -z + 0.10))
            loop = cap(m, [0.47, 0.82, 0.22], [0.76, 0.02, -0.04], 0.011)                 # ear loops
            mask = np.minimum(mask, np.maximum(loop, -d - 0.005))
        return [skin, lips, eyes, hair, beard, brow, sw, glass, sweater, blanket, back, mask], q

    def sdf(self, p, skip=None):
        g, _ = self.parts(p)
        if skip is not None:
            g = [d for i, d in enumerate(g) if i != skip]
        return np.min(np.stack(g), axis=0)


# ------------------------------------------------------------------ rendering
def march(head):
    v, u = np.mgrid[0:H, 0:W].astype(float)
    o = np.stack([(u.ravel() + 0.5 - CX) / S, (v.ravel() + 0.5 - CY) / S, np.full(H * W, 3.0)], 1)
    d_ = np.array([0, 0, -1.0])
    s = np.zeros(H * W)
    act = np.arange(H * W)
    for _ in range(160):
        if act.size == 0:
            break
        d = head.sdf(o[act] + d_ * s[act, None])
        s[act] += d * 0.85
        act = act[(d > 0.0012) & (s[act] < 6)]
    p = o + d_ * s[:, None]
    g, q = head.parts(p)
    grp = np.argmin(np.stack(g), axis=0)
    e = 0.002
    n = np.stack([head.sdf(p + [e, 0, 0]) - head.sdf(p - [e, 0, 0]),
                  head.sdf(p + [0, e, 0]) - head.sdf(p - [0, e, 0]),
                  head.sdf(p + [0, 0, e]) - head.sdf(p - [0, 0, e])], 1)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    sh = np.ones(H * W); tt = np.full(H * W, 0.01)
    for _ in range(40):
        h = head.sdf(p + n * 0.004 + KEY * tt[:, None], skip=GLASS)
        sh = np.minimum(sh, 9 * h / tt)
        tt += np.clip(h, 0.006, 0.12)
    sh = np.clip(sh, 0, 1)
    occ = np.zeros(H * W)
    for i, hh in enumerate((0.02, 0.05, 0.09, 0.15, 0.24)):
        occ += (hh - head.sdf(p + n * hh)) / (1.7 ** i)
    ao = np.clip(1 - occ * 2.2, 0.25, 1)
    return p, q, n, grp, sh, ao, s


RAMP = {
    SKIN: ["pk0", "pk1", "pk2", "pk3", "pk4", "pk5"], LIP: ["sr0", "sr1", "sr2", "sr3", "pk4"],
    HAIR: ["ru0", "ru1", "ru1", "ru2", "ru3", "og1"], BEARD: ["ru0", "ru1", "ru2", "ru3", "og1", "og2"],
    BROW: ["ru0", "ru1", "ru2", "ru3"], EYE: ["pk1", "wl0", "wl1", "wl2", "wl3"],
    SWEAT: ["pk2", "pk3", "ai1", "bs5"], GLASS: ["bs3", "ai1", "bs4", "bs5"],
    SWEATER: ["hd0", "hd1", "hd2", "hd3", "hd4"], BLANKET: ["sp1", "og0", "og1", "og2"], BACK: ["sk1"],
    MASK: ["vg2", "vg3", "vg3", "vg4", "bp3"],
}
# (COVID uses normal skin: pale, grey or blue skin is a CDC emergency warning sign, not how a mild case looks)


def shade_frame(head, t):
    p, q, n, grp, sh, ao, s = march(head)
    key = np.clip(n @ KEY, 0, 1) * (0.25 + 0.75 * sh)
    fill = np.clip(n @ FILL, 0, 1)
    spec = np.clip(n @ HALF, 0, 1)
    L = 0.04 + 0.86 * key + 0.14 * fill
    rim = np.clip(1 - np.abs(n[:, 2]), 0, 1) ** 3 * np.clip(n[:, 0] * 0.8 - n[:, 1] * 0.3, 0, 1) * sh
    L += 0.45 * rim
    L *= 0.45 + 0.55 * ao
    rnd = np.random.default_rng(3).random(H * W) - 0.5
    x, y, z = q[:, 0], q[:, 1], q[:, 2]
    # texture
    hm = grp == HAIR
    u_ = x[hm] * (1 + 0.25 * z[hm]) + 0.03 * np.sin(z[hm] * 9)
    clump = np.sin(u_ * 47 + 1.7 + 2 * np.sin(z[hm] * 3)) * 0.4 + np.sin(u_ * 113 + z[hm] * 6) * 0.6
    L[hm] += 0.07 * clump + 0.05 * rnd[hm] + 0.18 * spec[hm] ** 16 * sh[hm] - 0.06
    bm = grp == BEARD
    L[bm] += 0.10 * np.sin(x[bm] * 120 + np.sin(y[bm] * 60) * 2) + 0.16 * rnd[bm]
    br = grp == BROW
    L[br] += 0.15 * np.sin(x[br] * 140 + y[br] * 80)
    sk = grp == SKIN
    L[sk] += 0.16 * spec[sk] ** 34 * sh[sk]                                     # a sweaty sheen
    L[sk] += 0.025 * rnd[sk] + 0.03 * vnoise(q[sk] * 60, 5)                    # skin texture
    sw = grp == SWEAT
    L[sw] += 0.9 * spec[sw] ** 8
    gl = grp == GLASS
    L[gl] += 0.6 * spec[gl] ** 10
    mk = grp == MASK
    L[mk] += 0.05 * np.sin(y[mk] * 95 + 0.8) + 0.12                                 # pleats catching the light
    sweater = grp == SWEATER
    L[sweater] += 0.06 * np.sin(p[sweater, 0] * 60) + 0.04 * rnd[sweater]           # knit ribs
    bl = grp == BLANKET
    gx, gy = (p[bl, 0] * 3.2) % 1.0, (p[bl, 1] * 3.2 + 0.3) % 1.0
    L[bl] -= 0.20 * ((gx < 0.3) | (gy < 0.3)) + 0.12 * ((gx < 0.3) & (gy < 0.3))
    L[bl] += 0.05 * rnd[bl]
    cv = Canvas(W, H)
    flat = cv.a.reshape(-1)
    dith = DITH.reshape(-1)
    covid = head.look == "covid"
    well = head.look == "well"
    for g, ramp in RAMP.items():
        m = grp == g
        idx = np.array([C[c] for c in ramp], np.uint8)
        lvl = np.clip(np.floor(L * (len(ramp) - 1) + 0.5 + dith * (0.38 if g == SKIN else 0.55)), 0, len(ramp) - 1).astype(int)
        flat[m] = idx[lvl[m]]
    # cool, mauve shadows on the window side of the skin
    cool = sk & (key < 0.10) & (fill > 0.35) & (L < 0.30) & (ao > 0.6)
    cramp = np.array([C[c] for c in ("cs0", "cs1", "cs1", "cs2")], np.uint8)
    cl = np.clip(np.floor(L * 7 + 0.5 + dith * 0.6), 0, 3).astype(int)
    # (cool shadows left off: on this palette they read as bruises)
    # ---- sick colouring
    lvl5 = np.clip(np.floor(L * 4 + 0.5 + dith * 0.6), 0, 4).astype(int)
    red = np.array([C[c] for c in ("sr0", "sr1", "sr2", "sr3", "pk5")], np.uint8)
    redish = np.array([C[c] for c in ("pk1", "sr1", "sr2", "sr3", "pk4")], np.uint8)
    dn = np.minimum(np.linalg.norm(q - [0, 0.21, 0.85], axis=1), np.linalg.norm(mirror(q) - [0.09, 0.27, 0.76], axis=1))
    nose = sk & (dn < 0.11) & (dith < (0.40 if not (covid or well) else 0.20 if covid else -1.0) - dn * 4.2)   # runny nose: pink nostrils
    flat[nose] = red[lvl5[nose]]
    for c in ([-0.36, 0.20, 0.5], [0.36, 0.20, 0.5]):
        dc = np.linalg.norm((q - c) * [1, 1.3, 1], axis=1)
        fl = sk & (dc < 0.24) & (dith < (0.3 if not covid else 0.22) - dc * 2.2 - (0.12 if well else 0))
        flat[fl] = redish[lvl5[fl]]
    for c in EYES:                                                               # sore red eyelid rims, dark rings
        rr = np.linalg.norm(q - c, axis=1)
        rim = sk & (rr < ER + 0.05) & (np.abs(y - (c[1] + 0.092)) < 0.022) & (z > c[2]) & (not well)
        flat[rim] = red[np.minimum(lvl5[rim] + 1, 4)]
        dr = np.linalg.norm((q - (c + [0, 0.12, 0.08])) * [1, 2.2, 1], axis=1)
        ring = sk & (dr < 0.15) & (dith < (0.1 if not covid else 0.30) - dr * 2.5 - (1.0 if well else 0))
        flat[ring] = np.array([C["pk1"], C["pk2"], C["pk2"], C["pk3"], C["pk3"]] if not covid else
                              [C["pk0"], C["pk1"], C["pk1"], C["pk2"], C["pk3"]], np.uint8)[lvl5[ring]]   # tired, not bruised
        crease = sk & (np.abs(rr - ER - 0.045) < 0.008) & (y < c[1] - 0.03) & (z > c[2] + 0.02) & (np.abs(x - c[0]) < 0.15)
        flat[crease] = np.array([C["pk0"], C["pk1"], C["pk1"], C["pk2"], C["pk3"]], np.uint8)[lvl5[crease]]
    # two-day stubble on the jaw, chin and upper lip
    stub_zone = sk & (((y > 0.30) & (np.abs(x) > 0.16)) | (y > 0.62) | ((y > 0.40) & (y < 0.47) & (np.abs(x) < 0.16))) & (y < 1.0) & (z > -0.3)
    stub_zone &= ~((np.abs(x) < 0.2) & (y > 0.47) & (y < 0.6))
    grain = (vnoise(q * 260, 9) > 0.55) & (dith < 0.2)
    st = stub_zone & grain
    flat[st] = np.array([C[c] for c in ("pk0", "pk1", "pk2", "pk2", "pk3")], np.uint8)[lvl5[st]]
    # worry lines across the forehead
    for k, yl in enumerate((-0.44, -0.495)):
        span = 0.13 - k * 0.03
        wl = sk & (np.abs(x) < span) & (np.abs(y - yl + 0.9 * x * x - 0.015 * np.sin(x * 30)) < 0.005) & (z > 0.4) & (dith < 0.3 - 2 * np.abs(x)) & (not well)
        flat[wl] = np.array([C[c] for c in ("pk1", "pk2", "pk2", "pk3", "pk4")], np.uint8)[lvl5[wl]]
    for sgn in (-1, 1):
        de = np.linalg.norm((q - [sgn * 0.80, 0.0, -0.08]) * [1, 0.7, 1], axis=1)
        ef = sk & (de < 0.17) & (np.abs(x) > 0.72) & (dith < -0.2)
        flat[ef] = redish[lvl5[ef]]
        # the rim of the ear: where the surface turns sharply away, draw a soft dark contour
    # ear detail, painted in the ear's own frame: the inner edge of the rim, the bowl, the ridge
    mq = mirror(q); ec = np.array([0.79, -0.01, -0.10]); fa = 0.42
    rel = mq - ec
    e_y = rel[:, 1]; e_z = -rel[:, 0] * math.sin(fa) + rel[:, 2] * math.cos(fa)
    earz = sk & (np.abs(x) > 0.70) & (np.abs(e_y) < 0.27) & (np.abs(e_z) < 0.17)
    er_ = np.hypot((e_y + 0.01) / 0.165, (e_z - 0.01) / 0.10)
    rimline = earz & (er_ > 0.80) & (er_ < 0.98) & (e_y < 0.12) & (e_z > -0.06)
    flat[rimline] = np.array([C[c] for c in ("pk0", "pk0", "pk1", "pk1", "pk2")], np.uint8)[lvl5[rimline]]
    bowl = earz & (np.hypot((e_y - 0.05) / 0.07, (e_z - 0.035) / 0.05) < 1)
    flat[bowl] = np.array([C[c] for c in ("cs0", "pk0", "pk0", "pk1", "pk1")], np.uint8)[lvl5[bowl]]
    ridge = earz & (np.abs(e_z + 0.015 - 0.0 * e_y) < 0.012) & (e_y > -0.12) & (e_y < 0.03)
    flat[ridge] = np.array([C[c] for c in ("pk2", "pk2", "pk3", "pk4", "pk4")], np.uint8)[lvl5[ridge]]
    # ---- eyebrows: ginger, thick at the inner end which is raised (miserable)
    axq = np.abs(x)
    u = np.clip((axq - 0.06) / 0.38, 0, 1)
    by = -0.335 - 0.035 * (1 - u) + 0.07 * u * u - (0.03 if head.sneeze else 0)
    if well:
        by = -0.37 + 0.06 * u * u                                                  # relaxed, gently arched
    thick = 0.036 * (1 - 0.55 * u)
    bw = sk & (axq > 0.06) & (axq < 0.45) & (np.abs(y - by) < thick) & (z > 0.3)
    bw &= (np.sin(axq[...] * 150 + y * 60) > -0.6) | (np.abs(y - by) < thick * 0.5)
    browr = np.array([C[c] for c in ("ru0", "ru0", "ru1", "ru2", "ru3")], np.uint8)
    flat[bw] = browr[lvl5[bw]]
    # ---- eyes: wet whites, green iris, pupil, highlight
    em = grp == EYE
    for c in EYES:
        mm = em & (np.linalg.norm(q - c, axis=1) < ER + 0.01)
        dirn = (q[mm] - c) / ER
        g = 0.55 * head.gaze + 0.45 * np.array([-np.sign(c[0]) * 0.05, 0.06, 1.0])   # half to camera, half ahead, slight convergence
        g = g / np.linalg.norm(g)
        ang = np.arccos(np.clip(dirn @ g, -1, 1))
        col = flat[mm].copy()
        u1 = np.cross(g, [0, 1.0, 0]); u1 /= np.linalg.norm(u1); u2 = np.cross(g, u1)
        around = np.arctan2(dirn @ u2, dirn @ u1)                                # angle round the iris
        below = (dirn @ u2) > 0.0                                                # lower half of the iris (y down)
        IR, PR = 0.55, 0.19
        iris = ang < IR
        fib = np.sin(around * 22) * 0.5 + np.sin(around * 9 + 1) * 0.5
        icol = np.where(below, C["gn2"], C["gn1"]).astype(np.uint8)
        icol = np.where((fib > 0.35) & ~below, C["gn0"], icol)
        icol = np.where((fib < -0.55) & below, C["gn1"], icol)
        col[iris] = icol[iris]
        col[(ang > IR - 0.08) & iris] = C["hd0"]                                 # dark ring at the edge of the iris
        col[(ang < PR + 0.07) & (ang >= PR) ] = C["gn0"]
        col[ang < PR] = C["sk0"]                                                 # pupil
        sclera_top = (~iris) & (dirn @ u2 < -0.35)
        col[sclera_top & (dith[mm] < 0.2)] = C["wl0"]                            # shadow of the upper lid on the white
        inner = (~iris) & (np.sign(c[0]) * (dirn @ u1) * -1 > 0.75)
        col[inner & (dith[mm] < 0.2)] = C["sr3"]                                  # pink inner corner
        bloodshot = (~iris) & (ang > 0.75) & (np.sin(dirn[:, 1] * 60 + dirn[:, 0] * 30) > 0.93) & (not well)
        col[bloodshot] = C["sr2"]
        flat[mm] = col
        hl_dir = head.local(np.array([[0.45, -0.45, 1.0]]))[0]; hl_dir /= np.linalg.norm(hl_dir)
        hl = np.zeros_like(mm); idx_ = np.where(mm)[0]
        hl[idx_[np.arccos(np.clip(dirn @ hl_dir, -1, 1)) < 0.16]] = True        # catch-light from the lamp
        flat[hl] = C["bs5"]
    # closed eyes: a dark lash seam, and squeezed wrinkles at the outer corners for the sneeze
    if head.lid > 0.8:
        for c in EYES:
            dx = x - c[0]
            seam = c[1] + 0.082 - 1.0 * dx * dx
            lm = sk & (np.abs(dx) < 0.16) & (np.abs(y - seam) < 0.011) & (z > c[2] + 0.04)
            flat[lm] = C["sk0"]
            lm2 = sk & (np.abs(dx) < 0.14) & (np.abs(y - seam + 0.02) < 0.008) & (z > c[2] + 0.04)
            flat[lm2] = np.array([C["pk1"], C["pk1"], C["pk2"], C["pk2"], C["pk3"]], np.uint8)[lvl5[lm2]]
            if head.sneeze:
                side = np.sign(c[0])
                for k, off in enumerate((-0.03, 0.0, 0.03)):
                    wl = sk & (side * dx > 0.14) & (side * dx < 0.22) & (np.abs(y - (c[1] + 0.05 + off + (side * dx - 0.14) * (0.5 * off / 0.03))) < 0.006)
                    flat[wl] = C["pk1"]
                nz_ = sk & (np.abs(x) < 0.05) & (np.abs(y - (-0.20)) < 0.006 + 0.0 * x) & (z > 0.6)
                flat[nz_] = C["pk1"]
    # lash line along the upper lid, a wet red rim along the lower one (screen-space)
    g2 = grp.reshape(H, W); f2 = flat.reshape(H, W)
    e2 = g2 == EYE
    above = np.zeros_like(e2); above[:-1] = e2[1:]                    # pixel directly above an eye pixel
    lash = above & (g2 == SKIN)
    lash2 = np.zeros_like(lash); lash2[:-1] = lash[1:]
    f2[lash] = C["sk0"]; f2[lash2 & (g2 == SKIN)] = C["pk0"]
    lash3 = np.zeros_like(lash); lash3[:-1, 1:] = lash2[1:, :-1]
    f2[lash3 & (g2 == SKIN) & (DITH < -0.1)] = C["pk0"]
    below = np.zeros_like(e2); below[1:] = e2[:-1]
    f2[below & (g2 == SKIN)] = C["sr2"]
    tl = bl & (((((p[:, 0] * 3.2) % 1.0) > 0.63) & (((p[:, 0] * 3.2) % 1.0) < 0.655)) | ((((p[:, 1] * 3.2 + 0.3) % 1.0) > 0.63) & (((p[:, 1] * 3.2 + 0.3) % 1.0) < 0.655)))
    flat[tl] = C["vo1"]                                                          # thin red tartan lines
    # thermometer mercury
    if head.thermo:
        a, b = np.array([0.10, 0.533, 0.70]), np.array([0.62, 0.76, 1.05])
        ba = b - a
        hpos = np.clip(((q - a) @ ba) / (ba @ ba), 0, 1)
        core = gl & (np.linalg.norm(q - a - hpos[:, None] * ba, axis=1) < 0.011) & (hpos > 0.18) & (hpos < 0.86)
        flat[core] = C["fr0"]
        tip = gl & (hpos > 0.95)
        flat[tip] = C["bs3"]
    # outline against the background
    gr = grp.reshape(H, W)
    bg = gr == BACK
    edge = np.zeros((H, W), bool)
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        edge |= np.roll(np.roll(bg, dy, 0), dx, 1)
    edge &= ~bg
    cv.a[edge] = C["pk0"]
    return cv, gr


def background(cv, gr, t, tf=None):
    """An out-of-focus bedroom at night: cool window light on the left, a warm lamp glow on the right.
    tf = (z, c0x, c0y, fx, fy): the zoom transform, so the room zooms with him."""
    bg = gr == BACK
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    if tf is not None:
        z, c0x, c0y, fx, fy = tf
        xx = fx + (xx - c0x) / z; yy = fy + (yy - c0y) / z
    warm = np.clip((xx - 60) / 210 + 0.2 * np.sin(yy / 90), 0, 1)
    lvl = warm * 3 + DITH * 1.2
    cols = np.array([C[c] for c in ("sk2", "sk3", "gl0", "gl1")], np.uint8)
    v = cols[np.clip(lvl.astype(int), 0, 3)]
    cv.a[bg] = v[bg]
    # a blurred window with rain on the left
    win = bg & (xx > 6) & (xx < 70) & (yy > 40) & (yy < 190)
    cv.a[win & (DITH < 0.3)] = C["sk1"]; cv.a[win & (DITH >= 0.3)] = C["vg1"]
    rnd = random.Random(4)
    for k in range(30 if tf is None or tf[0] < 1.02 else 0):
        rx_, ry_ = rnd.uniform(8, 68), (rnd.uniform(40, 190) + t * 70) % 150 + 40
        for j in range(5):
            yi, xi = int(ry_ + j), int(rx_)
            if 0 <= yi < H and bg[yi, xi] and win[yi, xi]:
                cv.a[yi, xi] = C["vg3"]
    # lamp bokeh
    for bx, by, r in ((244, 70, 22), (210, 40, 12), (258, 150, 10)):
        d = np.hypot(xx - bx, yy - by)
        cv.a[bg & (d < r) & (DITH < 0.4)] = C["gl2"]
        cv.a[bg & (d < r * 0.6)] = C["gl3"]


_CACHE = {}
POSES = {"sick": dict(lid=0.0), "covid": dict(lid=0.38, thermo=False, look="covid"),
         "cpre": dict(lid=0.5, pitch=-0.05, mouth=0.5, thermo=False, look="covid"),
         "cpill": dict(lid=0.3, pitch=-0.02, mouth=0.7, thermo=False, look="covid"),
         "happy": dict(lid=0.0, pitch=0.04, mouth=0.25, thermo=False, look="well", smile=1.5),
         "ccough": dict(lid=1.0, pitch=0.22, mouth=1.0, thermo=False, sneeze=True, look="covid"), "pre": dict(lid=0.45, pitch=-0.05, mouth=0.5, thermo=False),
         "sneeze": dict(lid=1.0, pitch=0.22, mouth=1.0, thermo=False, sneeze=True)}


def proj(head, qp):
    w = head.world(qp)
    return CX + w[0] * S, CY + w[1] * S


def render(state="sick", t=0.0):
    if state not in _CACHE:
        head = Head(**POSES[state])
        cv, gr = shade_frame(head, t)
        _CACHE[state] = (head, cv.a.copy(), gr)
    head, base, gr = _CACHE[state]
    cv = Canvas(W, H); cv.a[:] = base
    background(cv, gr, t)
    # runny nose: a drip that grows and falls
    nx, ny = proj(head, [-0.055, 0.35, 0.82])
    if state != "sneeze":
        L = int(2 + 7 * ((t * 0.55) % 1.0))
        for k in range(L):
            cv.px(nx, ny + k, "mu1"); cv.px(nx + 1, ny + k, "mu1" if k > 1 else "mu2")
        cv.disc(nx + 0.5, ny + L, 2, "mu1"); cv.px(nx, ny + L - 1, "mu2")
    else:
        rnd = random.Random(11)
        ox, oy = proj(head, [0, 0.45, 0.9])
        for k in range(150):
            a = rnd.uniform(-1.2, 4.3); vv = rnd.uniform(8, 150) * (0.4 + 0.6 * ((t * 4) % 1))
            cv.disc(ox + math.cos(a) * vv, oy + math.sin(a) * vv * 0.7, 1 if k % 3 else 1.6, "ai1" if k % 4 else "bs5")
    if state == "sick" and int(t * 15) % 2:                                   # shivers
        fig = gr != BACK
        sh = np.roll(np.where(fig, cv.a, 255), 1, axis=1)
        cv.a[sh != 255] = sh[sh != 255]
    pts = {"face": proj(head, [-0.3, -0.9, 0.3]), "thermo": proj(head, [0.62, 0.76, 1.05]),
           "nose": proj(head, [0, 0.24, 0.92])}
    return cv, pts


# ------------------------------------------------------------------ the zooming camera
CACHE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "cache")
TARGET = (135.0, 292.0)                      # where the focus point ends up on screen at full zoom


def cam(z, F, Z):
    """Camera for zoom z (1..Z) towards focus F (screen point at zoom 1): returns (S, CX, CY, c0x, c0y)."""
    k = 0.0 if Z <= 1 else (z - 1) / (Z - 1)
    c0x = F[0] + (TARGET[0] - F[0]) * k; c0y = F[1] + (TARGET[1] - F[1]) * k
    return S0 * z, c0x + (CX0 - F[0]) * z, c0y + (CY0 - F[1]) * z, c0x, c0y


S0, CX0, CY0 = S, CX, CY


def zoom_key(state, z, F, Z):
    return f"{state}_{z:.4f}_{F[0]:.1f}_{F[1]:.1f}_{Z:.3f}"


def zoom_base(args):
    """Ray-march one zoomed frame (cached on disk). args = (state, z, F, Z)."""
    global S, CX, CY
    state, z, F, Z = args
    os.makedirs(CACHE_DIR, exist_ok=True)
    path = os.path.join(CACHE_DIR, zoom_key(state, z, F, Z) + ".npz")
    if os.path.exists(path):
        d = np.load(path); return d["a"], d["g"]
    S, CX, CY = cam(z, F, Z)[:3]
    try:
        head = Head(**POSES[state])
        cv, gr = shade_frame(head, 0.3)
    finally:
        S, CX, CY = S0, CX0, CY0
    np.savez_compressed(path, a=cv.a, g=gr)
    return cv.a, gr


_HEADS = {}


def render_zoom(state, t, z, F, Z, drip=True):
    """A frame of him at zoom z towards F, with the room and the runny nose. Returns (canvas, prj):
    prj(q) maps a point on his head (head coordinates) to the screen; prjw(p) does the same for body points."""
    a, gr = zoom_base((state, z, F, Z))
    if state not in _HEADS:
        _HEADS[state] = Head(**POSES[state])
    head = _HEADS[state]
    Sz, cx, cy, c0x, c0y = cam(z, F, Z)
    cv = Canvas(W, H); cv.a[:] = a
    background(cv, gr, t, (z, c0x, c0y, F[0], F[1]))

    def prj(q):
        w = head.world(q); return cx + w[0] * Sz, cy + w[1] * Sz

    def prjw(p):
        return cx + p[0] * Sz, cy + p[1] * Sz
    if drip and state != "sneeze":
        nx, ny = prj([-0.055, 0.35, 0.82])
        L = (2 + 7 * ((t * 0.55) % 1.0)) * z
        r = max(1.0, z * 0.7)
        for k in range(int(L)):
            cv.disc(nx + 0.5 * z, ny + k, r * 0.8, "mu1")
        cv.disc(nx + 0.5 * z, ny + L, 2 * z, "mu1"); cv.disc(nx - 0.3 * z, ny + L - z, 0.8 * z, "mu2")
    return cv, prj, prjw, head, gr


def screen_point(state, q=None, p=None):
    """Where a head point (q) or body point (p) is on screen at zoom 1."""
    if state not in _HEADS:
        _HEADS[state] = Head(**POSES[state])
    head = _HEADS[state]
    w = head.world(q) if q is not None else np.asarray(p, float)
    return (CX0 + w[0] * S0, CY0 + w[1] * S0)


if __name__ == "__main__":
    import sys, time
    from PIL import Image
    from px import RGB
    t0 = time.time()
    ims = []
    for st, tt_ in (("sick", 0.3), ("pre", 1.2), ("sneeze", 1.6)):
        cv, pts = render(st, tt_)
        ims.append(RGB[cv.a])
        if st == "sick":
            Image.fromarray(RGB[cv.a]).resize((1080, 1920), Image.NEAREST).save(sys.argv[1])
    print(round(time.time() - t0, 1), "s", {k: tuple(int(v) for v in p) for k, p in pts.items()})
    Image.fromarray(np.hstack(ims)).resize((810 * 2, 480 * 2), Image.NEAREST).save(sys.argv[1].replace(".png", "_states.png"))
