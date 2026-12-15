"""face.py - a detailed close-up of the man with the flu (the hook of the flu Short), modelled in 3D.

A signed-distance head built like a sculpture: skull, jaw, cheekbones, brow ridge, eye sockets with eyeballs and
lids, nose with nostrils, lips, ears, swept-back ginger hair and a trimmed red beard (a Van Gogh look).
Rendered with a warm key light (a lamp, upper right), a cool fill (the window, left), soft shadows, ambient
occlusion and a sweaty specular sheen, then put into colour ramps with a light ordered dither.

render(state, t) -> (canvas, pts).  state: "sick" | "pre" | "sneeze".
"""
import math, random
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


def mirror(p):
    q = p.copy(); q[:, 0] = np.abs(q[:, 0]); return q


def rot(yaw, pitch, roll):
    cy, sy, cp, sp, cr, sr = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch), math.cos(roll), math.sin(roll)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
    Rz = np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx


# ------------------------------------------------------------------ the head
SKIN, LIP, EYE, HAIR, BEARD, BROW, SWEAT, GLASS, SWEATER, BLANKET, BACK = range(11)
EYES = [np.array([s * 0.27, -0.10, 0.50]) for s in (-1, 1)]
ER = 0.15


class Head:
    def __init__(self, yaw=0.32, pitch=0.10, roll=0.06, lid=0.0, sneeze=False, mouth=0.0, thermo=True):
        self.R = rot(yaw, pitch, roll)
        self.lid, self.sneeze, self.mouth, self.thermo = lid, sneeze, mouth, thermo
        self.gaze = np.array([-0.12, 0.10, 1.0]); self.gaze /= np.linalg.norm(self.gaze)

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
        d = ell(q, [0, -0.18, -0.08], [0.76, 0.95, 0.90])
        d = smin(d, ell(q, [0, 0.30, 0.16], [0.60, 0.74, 0.66]), 0.16)
        d = smin(d, cap(m, [0.60, 0.30, -0.22], [0.24, 0.92, 0.40], 0.11), 0.14)   # jaw line
        d = smin(d, ell(q, [0, 0.92, 0.46], [0.24, 0.17, 0.18]), 0.10)             # chin
        d = smin(d, ell(m, [0.42, 0.05, 0.40], [0.21, 0.13, 0.17]), 0.08)          # cheekbones
        d = smin(d, ell(m, [0.25, -0.30, 0.56], [0.25, 0.09, 0.13]), 0.08)         # brow ridge
        d = smin(d, ell(m, [0.28, 0.36, 0.44], [0.22, 0.20, 0.18]), 0.10)          # cheeks
        d = smin(d, ell(q, [0, -0.62, 0.38], [0.55, 0.36, 0.36]), 0.12)            # forehead
        # eye sockets
        d = ssub(d, ell(m, [0.27, -0.10, 0.62], [0.17, 0.11, 0.13]), 0.06)
        # nose
        d = smin(d, cone(q, [0, -0.24, 0.62], [0, 0.18, 0.86], 0.055, 0.085), 0.06)
        d = smin(d, sph(q, [0, 0.22, 0.86], 0.10), 0.05)
        d = smin(d, ell(m, [0.105, 0.28, 0.76], [0.075, 0.065, 0.075]), 0.04)       # alae
        d = ssub(d, ell(m, [0.055, 0.335, 0.80], [0.032, 0.018, 0.05]), 0.015)      # nostrils
        d = ssub(d, ell(m, [0.17, 0.30, 0.74], [0.035, 0.07, 0.04]), 0.03)          # crease beside the nose
        # mouth: lips are their own material
        lips = smin(ell(q, [0, 0.535, 0.70], [0.19, 0.045, 0.08]), ell(q, [0, 0.615, 0.685], [0.165, 0.055, 0.08]), 0.02)
        lips = ssub(lips, ell(q, [0, 0.572, 0.76], [0.20, 0.010 + 0.05 * self.mouth, 0.12]), 0.008)
        d = ssub(d, ell(q, [0, 0.572, 0.74], [0.18, 0.012 + 0.05 * self.mouth, 0.1]), 0.02)
        d = ssub(d, ell(q, [0, 0.46, 0.76], [0.03, 0.04, 0.03]), 0.02)             # philtrum
        # ears
        ear = ell(m, [0.74, 0.0, -0.06], [0.07, 0.21, 0.14])
        ear = ssub(ear, ell(m, [0.79, 0.0, -0.04], [0.04, 0.14, 0.09]), 0.02)
        d = smin(d, ear, 0.04)
        # neck
        d = smin(d, cap(q, [0, 0.55, -0.15], [0, 1.9, -0.20], 0.40), 0.18)
        skin = d
        # eyeballs and lids
        eyes = np.minimum(sph(q, EYES[0], ER), sph(q, EYES[1], ER))
        for c in EYES:
            rr = np.linalg.norm(q - c, axis=1)
            shell = np.abs(rr - ER - 0.012) - 0.016
            dx = x - c[0]
            top = c[1] - 0.012 + 1.6 * dx * dx + self.lid * 0.10              # heavy, drooping upper lid
            low = c[1] + 0.075 - 1.6 * dx * dx
            front = c[2] + 0.02 - z
            upper = np.maximum(np.maximum(shell, y - top), front)
            lower = np.maximum(np.maximum(shell, low - y), front)
            skin = smin(skin, np.minimum(upper, lower), 0.012)
        # brows: thick, ginger, raised at the inner end
        brow = np.minimum(cap(m, [0.08, -0.33, 0.68], [0.25, -0.33, 0.67], 0.035), cap(m, [0.25, -0.33, 0.67], [0.43, -0.27, 0.55], 0.03))
        brow = np.minimum(brow, 1e3)
        # hair: swept back, a little receding, down over the nape
        lim = -0.66 + 0.95 * np.clip((-z + 0.3) / 1.0, 0, 1) + 0.5 * np.clip((ax - 0.55) / 0.15, 0, 1) * np.clip((0.35 - z) / 0.35, 0, 1)
        lim -= 0.10 * np.exp(-((ax - 0.36) / 0.10) ** 2) * (z > 0.2)
        lim += 0.025 * np.sin(x * 37) * (z > 0.2)
        hair = np.maximum(ell(q, [0, -0.22, -0.12], [0.81, 0.99, 0.96]), y - lim)
        hair = smin(hair, ell(q, [0, -0.84, -0.18], [0.66, 0.34, 0.74]), 0.12)
        hair = np.maximum(hair, y - lim - 0.03)
        # beard: trimmed close over the jaw and chin, sideburns up to the hair, a moustache
        bl = 0.30 - 0.62 * np.clip((ax - 0.16) / 0.38, 0, 1)
        beard = np.maximum(smin(ell(q, [0, 0.31, 0.16], [0.635, 0.775, 0.69]), ell(q, [0, 0.93, 0.47], [0.27, 0.20, 0.21]), 0.08), bl - y)
        beard = np.maximum(beard, -ell(q, [0, 0.58, 0.72], [0.22, 0.075 + 0.05 * self.mouth, 0.2]))
        beard = np.maximum(beard, -ell(m, [0.20, 0.32, 0.62], [0.14, 0.09, 0.2]))      # clean above the cheek line
        beard = np.minimum(beard, ell(q, [0, 0.485, 0.745], [0.22, 0.05, 0.07]))         # moustache
        beard = np.maximum(beard, -ell(q, [0, 0.36, 0.86], [0.09, 0.06, 0.1]))          # not under the nostrils
        # sweat beads on the forehead and temple
        sw = 1e3
        for c in ((-0.22, -0.52, 0.0), (0.10, -0.58, 0.0), (0.34, -0.46, 0.0), (0.50, -0.20, 0.0)):
            c = np.array(c)
            c[2] = 0.0
            sw = np.minimum(sw, ell(q, c + [0, 0, 0.75 - 0.55 * abs(c[0])], [0.028, 0.035, 0.028]))
        # the thermometer, from the corner of his mouth
        glass = cap(q, [0.10, 0.575, 0.70], [0.62, 0.80, 1.05], 0.026) if self.thermo else np.full(len(q), 1e3)
        # sweater, blanket
        sweater = ell(p, [0, 2.15, -0.25], [1.35, 0.62, 0.6])
        sweater = smin(sweater, ell(p, [0, 1.55, -0.12], [0.55, 0.14, 0.48]), 0.08)       # collar
        blanket = np.minimum(ell(p, [-1.0, 1.85, -0.2], [0.55, 0.55, 0.55]), ell(p, [1.0, 1.85, -0.2], [0.55, 0.55, 0.55]))
        back = p[:, 2] + 1.6                                                              # a far plane
        return [skin, lips, eyes, hair, beard, brow, sw, glass, sweater, blanket, back], q

    def sdf(self, p):
        g, _ = self.parts(p)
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
        h = head.sdf(p + n * 0.004 + KEY * tt[:, None])
        sh = np.minimum(sh, 9 * h / tt)
        tt += np.clip(h, 0.006, 0.12)
    sh = np.clip(sh, 0, 1)
    occ = np.zeros(H * W)
    for i, hh in enumerate((0.02, 0.05, 0.09, 0.15, 0.24)):
        occ += (hh - head.sdf(p + n * hh)) / (1.7 ** i)
    ao = np.clip(1 - occ * 2.2, 0.25, 1)
    return p, q, n, grp, sh, ao, s


RAMP = {
    SKIN: ["pk0", "pk1", "pk2", "pk3", "pk4", "pk5"], LIP: ["rd0", "rd1", "rd2", "rd3", "pk4"],
    HAIR: ["ru0", "ru1", "ru2", "ru3", "og1", "og2"], BEARD: ["ru0", "ru1", "ru2", "ru3", "og1", "og2"],
    BROW: ["ru0", "ru1", "ru2", "ru3"], EYE: ["wl0", "wl1", "wl2", "wl3", "bs5"],
    SWEAT: ["pk2", "pk3", "ai1", "bs5"], GLASS: ["bs3", "ai1", "bs4", "bs5"],
    SWEATER: ["hd0", "hd1", "hd2", "hd3", "hd4"], BLANKET: ["sp1", "og0", "og1", "og2"], BACK: ["sk1"],
}


def shade_frame(head, t):
    p, q, n, grp, sh, ao, s = march(head)
    key = np.clip(n @ KEY, 0, 1) * (0.25 + 0.75 * sh)
    fill = np.clip(n @ FILL, 0, 1)
    spec = np.clip(n @ HALF, 0, 1)
    L = 0.10 + 0.78 * key + 0.16 * fill
    L *= 0.45 + 0.55 * ao
    rnd = np.random.default_rng(3).random(H * W) - 0.5
    x, y, z = q[:, 0], q[:, 1], q[:, 2]
    # texture
    hm = grp == HAIR
    flow = np.sin(x[hm] * 46 + 4 * np.sin(z[hm] * 5 + y[hm] * 3)) + 0.5 * np.sin(x[hm] * 97 + z[hm] * 20)
    L[hm] += 0.13 * flow + 0.06 * rnd[hm] + 0.35 * spec[hm] ** 18 * sh[hm]
    bm = grp == BEARD
    L[bm] += 0.10 * np.sin(x[bm] * 120 + np.sin(y[bm] * 60) * 2) + 0.16 * rnd[bm]
    br = grp == BROW
    L[br] += 0.15 * np.sin(x[br] * 140 + y[br] * 80)
    sk = grp == SKIN
    L[sk] += 0.30 * spec[sk] ** 26 * sh[sk]                                     # a sweaty sheen
    L[sk] += 0.025 * rnd[sk]
    sw = grp == SWEAT
    L[sw] += 0.9 * spec[sw] ** 8
    gl = grp == GLASS
    L[gl] += 0.6 * spec[gl] ** 10
    sweater = grp == SWEATER
    L[sweater] += 0.06 * np.sin(p[sweater, 0] * 60) + 0.04 * rnd[sweater]           # knit ribs
    bl = grp == BLANKET
    plaid = (np.floor(p[bl, 0] * 14) % 3 == 0) | (np.floor(p[bl, 1] * 14) % 3 == 0)
    L[bl] -= 0.18 * plaid
    cv = Canvas(W, H)
    flat = cv.a.reshape(-1)
    dith = DITH.reshape(-1)
    for g, ramp in RAMP.items():
        m = grp == g
        idx = np.array([C[c] for c in ramp], np.uint8)
        lvl = np.clip(np.floor(L * (len(ramp) - 1) + 0.5 + dith * 0.6), 0, len(ramp) - 1).astype(int)
        flat[m] = idx[lvl[m]]
    # ---- sick colouring
    lvl5 = np.clip(np.floor(L * 4 + 0.5 + dith * 0.6), 0, 4).astype(int)
    red = np.array([C[c] for c in ("rd0", "rd1", "rd2", "rd3", "pk5")], np.uint8)
    redish = np.array([C[c] for c in ("pk0", "rd1", "rd2", "rd3", "pk5")], np.uint8)
    dn = np.minimum(np.linalg.norm(q - [0, 0.22, 0.86], axis=1), np.linalg.norm(mirror(q) - [0.105, 0.28, 0.76], axis=1))
    nose = sk & (dn < 0.16) & (dith < 0.55 - dn * 3.2)
    flat[nose] = red[lvl5[nose]]
    for c in ([-0.36, 0.20, 0.5], [0.36, 0.20, 0.5]):
        dc = np.linalg.norm((q - c) * [1, 1.3, 1], axis=1)
        fl = sk & (dc < 0.24) & (dith < 0.3 - dc * 2.2)
        flat[fl] = redish[lvl5[fl]]
    for c in EYES:                                                               # sore red eyelid rims, dark rings
        rr = np.linalg.norm(q - c, axis=1)
        rim = sk & (rr < ER + 0.05) & (np.abs(y - (c[1] + 0.07)) < 0.025) & (z > c[2])
        flat[rim] = red[np.minimum(lvl5[rim] + 1, 4)]
        ring = sk & (np.abs(x - c[0]) < 0.15) & (y > c[1] + 0.09) & (y < c[1] + 0.17) & (dith < -0.05)
        flat[ring] = np.array([C["pk1"]], np.uint8)
    # ---- eyes: wet whites, green iris, pupil, highlight
    em = grp == EYE
    for c in EYES:
        mm = em & (np.linalg.norm(q - c, axis=1) < ER + 0.01)
        dirn = (q[mm] - c) / ER
        ang = np.arccos(np.clip(dirn @ head.gaze, -1, 1))
        col = flat[mm].copy()
        col[ang < 0.62] = C["gn1"]
        col[(ang < 0.62) & (dith[mm] < -0.1)] = C["gn0"]
        col[(ang > 0.56) & (ang < 0.62)] = C["gn0"]
        col[ang < 0.28] = C["sk0"]
        bloodshot = (ang > 0.75) & (np.sin(dirn[:, 1] * 60 + dirn[:, 0] * 30) > 0.92)
        col[bloodshot] = C["rd2"]
        flat[mm] = col
        hl = mm & (spec ** 40 > 0.5)
        flat[hl] = C["bs5"]
    # thermometer mercury
    if head.thermo:
        a, b = np.array([0.10, 0.575, 0.70]), np.array([0.62, 0.80, 1.05])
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


def background(cv, gr, t):
    """An out-of-focus bedroom at night: cool window light on the left, a warm lamp glow on the right."""
    bg = gr == BACK
    yy, xx = np.mgrid[0:H, 0:W]
    warm = np.clip((xx - 60) / 210 + 0.2 * np.sin(yy / 90), 0, 1)
    lvl = warm * 3 + DITH * 1.2
    cols = np.array([C[c] for c in ("sk2", "sk3", "gl0", "gl1")], np.uint8)
    v = cols[np.clip(lvl.astype(int), 0, 3)]
    cv.a[bg] = v[bg]
    # a blurred window with rain on the left
    win = bg & (xx > 6) & (xx < 70) & (yy > 40) & (yy < 190)
    cv.a[win & (DITH < 0.3)] = C["sk1"]; cv.a[win & (DITH >= 0.3)] = C["vg1"]
    rnd = random.Random(4)
    for k in range(30):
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
POSES = {"sick": dict(lid=0.0), "pre": dict(lid=0.45, pitch=-0.05, mouth=0.5, thermo=False),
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
    pts = {"face": proj(head, [-0.3, -0.9, 0.3]), "thermo": proj(head, [0.62, 0.80, 1.05]),
           "nose": proj(head, [0, 0.24, 0.92])}
    return cv, pts


if __name__ == "__main__":
    import sys, time
    from PIL import Image
    from px import RGB
    t0 = time.time()
    cv, pts = render("sick", 0.3)
    print(round(time.time() - t0, 1), "s", {k: tuple(int(v) for v in p) for k, p in pts.items()})
    Image.fromarray(RGB[cv.a]).resize((1080, 1920), Image.NEAREST).save(sys.argv[1])
