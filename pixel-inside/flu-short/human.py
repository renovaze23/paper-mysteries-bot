"""human.py - a properly proportioned person for Pixel Inside, modelled in 3D and rendered as pixel art.

The man with the flu (video 1's hook) looks like Vincent van Gogh: ginger hair swept back, a short red beard, a
gaunt face. He sits on a sofa wrapped in a blanket, a hot mug in both hands, thermometer in his mouth.

How: the body is a signed-distance model (ellipsoids, capsules, rounded boxes, smoothly blended) seen by a camera
looking slightly down. It is ray-marched with soft shadows and ambient occlusion, then every pixel is put into
a colour ramp with an ordered dither, and silhouettes get a dark outline. Eyes, brows, mouth, sweat and the
thermometer are drawn on top in 2D at the projected positions, so the face stays crisp.

render(state, t) -> (canvas, pts).  state: "sick" | "pre" | "sneeze".
"""
import math, random
import numpy as np
from px import Canvas, C, BAYER

W, H = 270, 480
PITCH = math.radians(20)
TAN = math.tan(PITCH)
DIR = np.array([0.0, math.sin(PITCH), -math.cos(PITCH)])
LIGHT = np.array([-0.45, -0.75, 0.5]); LIGHT /= np.linalg.norm(LIGHT)
DITH = (BAYER[np.arange(H)[:, None] % 4, np.arange(W)[None, :] % 4] + 0.5) / 16.0 - 0.5

# ------------------------------------------------------------------ SDF primitives (p: (N,3))
def ell(p, c, r):
    q = (p - c) / r
    k0 = np.linalg.norm(q, axis=1)
    k1 = np.linalg.norm(q / r, axis=1)
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-6)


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


def rbox(p, c, half, r):
    q = np.abs(p - c) - (np.asarray(half, float) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0) - r


def cyl(p, c, r, h):
    q = p - c
    d = np.stack([np.hypot(q[:, 0], q[:, 2]) - r, np.abs(q[:, 1]) - h], 1)
    return np.minimum(d.max(1), 0) + np.linalg.norm(np.maximum(d, 0), axis=1)


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def rot(yaw, pitch, roll):
    cy, sy, cp, sp, cr, sr = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch), math.cos(roll), math.sin(roll)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
    Rz = np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx


# ------------------------------------------------------------------ the model
G_SKIN, G_HAIR, G_BEARD, G_SHIRT, G_HAND, G_PANTS, G_SOCK, G_BLANKET, G_SOFA, G_MUG, G_FLOOR, G_WALL = range(12)
RAMPS = {
    G_SKIN: ["pk0", "pk1", "pk2", "pk3", "pk4"], G_HAND: ["pk0", "pk1", "pk2", "pk3", "pk4"],
    G_HAIR: ["ru0", "ru1", "ru2", "ru3", "og2"], G_BEARD: ["ru0", "ru1", "ru2", "ru3", "og2"],
    G_SHIRT: ["hd0", "hd1", "hd2", "hd3", "hd4"], G_PANTS: ["bs0", "bs1", "bs2", "bs3"],
    G_SOCK: ["ro0", "ro1", "ro2", "ro3"], G_BLANKET: ["sp1", "og0", "og1", "og2"],
    G_SOFA: ["sp1", "sp2", "sp3", "sp4"], G_MUG: ["bs2", "bs3", "bs4", "bs5"],
    G_FLOOR: ["sp0", "sp1", "ru1", "sp2"], G_WALL: ["wl0", "wl1", "wl2", "wl3"],
}
RED = ["sr0", "sr1", "sr2", "sr3", "pk4"]
FLUSH = ["pk1", "sr1", "sr2", "sr3", "pk4"]


class Man:
    def __init__(self, head_yaw=-0.30, head_pitch=0.10, head_roll=0.07, lean=0.0):
        self.H0 = np.array([135.0, 168.0 + lean, 2.0 + lean * 0.5])
        self.R = rot(head_yaw, head_pitch, head_roll)

    def local(self, p):
        return (p - self.H0) @ self.R          # world -> head-local (rows: p·R == R^T p)

    def world(self, q):
        return self.H0 + np.asarray(q, float) @ self.R.T

    def groups(self, p):
        q = self.local(p)
        ax = np.abs(q[:, 0])
        # ---- head (local coords: x right, y down, z forward; ~46 px tall)
        d = ell(q, [0, -4, -2], [17.5, 21, 20])
        d = smin(d, ell(q, [0, 8, 4], [14, 15, 14.5]), 5)                      # gaunt lower face
        d = smin(d, ell(np.c_[ax, q[:, 1:]], [9, 2, 10], [6.5, 5, 6]), 3)      # cheekbones
        d = smin(d, ell(q, [0, -6, 13.5], [13, 4, 6]), 3)                     # brow ridge
        d = smin(d, cap(q, [0, -3, 17.5], [0, 7, 22], 3.0), 2)                 # nose bridge
        d = smin(d, ell(q, [0, 8, 21], [3.8, 3.2, 3.2]), 1.5)                  # nose tip
        d = smin(d, ell(q, [0, 19, 8], [7, 5, 6]), 3)                          # chin
        d = np.minimum(d, ell(np.c_[ax, q[:, 1:]], [17, 2, -2], [3, 6.5, 4]))  # ears
        neck = cap(p, [135, 182, -2], [135, 218, -6], 9)
        skin = smin(d, neck, 4)
        # ---- hair: swept back, receding a little at the temples, down to the nape
        lim = -12 + 17 * np.clip((-q[:, 2] + 6) / 20, 0, 1) + 8 * np.clip((ax - 12) / 4, 0, 1) * np.clip((8 - q[:, 2]) / 8, 0, 1)
        lim = lim - 2.5 * np.exp(-((ax - 8) / 3.5) ** 2) * (q[:, 2] > 8)     # the temples recede
        hair = np.maximum(ell(q, [0, -5, -3], [19.3, 22.8, 21.8]), q[:, 1] - lim)
        hair = smin(hair, ell(q, [0, -17, -6], [15, 8, 15]), 4)                # volume on top, combed back
        hair = np.maximum(hair, q[:, 1] - lim - 1)
        # ---- short trimmed beard and moustache
        limb = 3.5 - 9 * np.clip((ax - 7) / 8, 0, 1)
        beard = np.maximum(ell(q, [0, 8.5, 4], [15.8, 17.2, 16.2]), limb - q[:, 1])
        beard = np.minimum(beard, ell(q, [0, 20, 8], [9, 5.5, 7.5]))
        beard = np.maximum(beard, -ell(q, [0, 14.2, 17], [5.2, 2.4, 5]))      # lips show through
        beard = np.minimum(beard, ell(q, [0, 11.6, 17.2], [7.5, 2.2, 3.2]))   # moustache
        # ---- body: a sweater, seated
        tor = ell(p, [135, 250, -8], [40, 28, 20])
        tor = smin(tor, ell(p, [135, 290, -6], [35, 26, 19]), 10)
        tor = smin(tor, cap(p, [92, 230, -8], [178, 230, -8], 13), 10)        # shoulders
        tor = smin(tor, cap(p, [92, 230, -8], [84, 290, 6], 10.5), 5)          # upper arms
        tor = smin(tor, cap(p, [178, 230, -8], [188, 288, 6], 10.5), 5)
        tor = smin(tor, cone(p, [84, 290, 6], [118, 306, 36], 9, 7.5), 4)      # forearms to the mug
        tor = smin(tor, cone(p, [188, 288, 6], [154, 307, 36], 9, 7.5), 4)
        tor = np.minimum(tor, cap(p, [128, 214, -2], [142, 214, -2], 9.5) + 0.5)   # collar
        hands = np.minimum(ell(p, [124, 307, 43], [6.5, 8.5, 7]), ell(p, [152, 308, 43], [6.5, 8.5, 7]))
        hands = np.minimum(hands, cap(p, [124, 304, 46], [132, 300, 49], 2.4))     # fingers wrapped on the mug
        hands = np.minimum(hands, cap(p, [152, 304, 46], [144, 300, 49], 2.4))
        pants = ell(p, [135, 318, -8], [38, 16, 22])
        pants = smin(pants, cap(p, [118, 318, -2], [114, 330, 62], 15), 6)
        pants = smin(pants, cap(p, [152, 318, -2], [158, 330, 62], 15), 6)
        pants = smin(pants, cone(p, [114, 332, 62], [110, 410, 66], 12, 8.5), 4)
        pants = smin(pants, cone(p, [158, 332, 62], [164, 410, 66], 12, 8.5), 4)
        socks = np.minimum(cap(p, [110, 412, 64], [106, 420, 84], 7), cap(p, [164, 412, 64], [168, 420, 84], 7))
        blanket = ell(p, [135, 258, -32], [54, 50, 14])
        blanket = smin(blanket, cap(p, [86, 220, -12], [66, 332, -2], 17), 10)
        blanket = smin(blanket, cap(p, [184, 220, -12], [204, 332, -2], 17), 10)
        blanket = smin(blanket, ell(p, [135, 222, -18], [36, 10, 15]), 8)
        mug = cyl(p, np.array([138.0, 302.0, 42.0]), 9.5, 11)
        mug = np.maximum(mug, -cyl(p, np.array([138.0, 290.0, 42.0]), 8, 3))  # it's hollow at the top
        # ---- room
        sofa = rbox(p, [135, 352, -22], [122, 20, 54], 7)
        sofa = np.minimum(sofa, rbox(p, [135, 268, -62], [122, 58, 16], 9))
        sofa = np.minimum(sofa, rbox(p, [18, 318, -16], [16, 34, 58], 9))
        sofa = np.minimum(sofa, rbox(p, [252, 318, -16], [16, 34, 58], 9))
        sofa = np.minimum(sofa, ell(p, [78, 286, -40], [44, 32, 12]))
        sofa = np.minimum(sofa, ell(p, [192, 286, -40], [44, 32, 12]))
        for lx in (12, 258):
            sofa = np.minimum(sofa, rbox(p, [lx, 398, 26], [4, 28, 4], 1.5))
        floor = 427.0 - p[:, 1]
        wall = p[:, 2] + 112.0
        return [skin, hair, beard, tor, hands, pants, socks, blanket, sofa, mug, floor, wall]

    def sdf(self, p):
        return np.min(np.stack(self.groups(p)), axis=0)


# ------------------------------------------------------------------ rendering
def render_body(man):
    v, u = np.mgrid[0:H, 0:W].astype(float)
    o = np.stack([u.ravel() + 0.5, v.ravel() + 0.5, np.zeros(H * W)], 1) - DIR * 320
    s = np.zeros(H * W)
    act = np.arange(H * W)
    for _ in range(140):
        if act.size == 0:
            break
        d = man.sdf(o[act] + DIR * s[act, None])
        s[act] += d * 0.9
        act = act[(d > 0.25) & (s[act] < 900)]
    p = o + DIR * s[:, None]
    gs = np.stack(man.groups(p))
    grp = np.argmin(gs, axis=0)
    e = 0.6
    n = np.stack([man.sdf(p + [e, 0, 0]) - man.sdf(p - [e, 0, 0]),
                  man.sdf(p + [0, e, 0]) - man.sdf(p - [0, e, 0]),
                  man.sdf(p + [0, 0, e]) - man.sdf(p - [0, 0, e])], 1)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6)
    # soft shadow toward the light
    sh = np.ones(H * W); tt = np.full(H * W, 2.0)
    for _ in range(36):
        h = man.sdf(p + n * 0.8 + LIGHT * tt[:, None])
        sh = np.minimum(sh, 10 * h / tt)
        tt += np.clip(h, 1.0, 12.0)
    sh = np.clip(sh, 0, 1)
    # ambient occlusion
    occ = np.zeros(H * W)
    for i, hh in enumerate((2, 4, 7, 11, 16)):
        occ += (hh - man.sdf(p + n * hh)) / (1.6 ** i)
    ao = np.clip(1 - occ * 0.05, 0.35, 1)
    dif = np.clip(n @ LIGHT, 0, 1)
    lum = (0.16 + 0.84 * dif * (0.35 + 0.65 * sh)) * (0.55 + 0.45 * ao)
    return p, n, grp.reshape(H, W), lum.reshape(H, W), s.reshape(H, W)


def colourise(man, p, n, grp, lum, depth):
    cv = Canvas(W, H)
    q = man.local(p)
    rnd = np.random.default_rng(4).random(H * W).reshape(H, W) - 0.5
    P = p.reshape(H, W, 3); Q = q.reshape(H, W, 3)
    L = lum.copy()
    # textures
    hair = grp == G_HAIR
    L[hair] += 0.16 * np.sin(Q[..., 0][hair] * 1.6 + Q[..., 1][hair] * 0.25 + np.sin(Q[..., 2][hair] * 0.4) * 2)
    beard = grp == G_BEARD
    L[beard] += 0.22 * rnd[beard] + 0.08 * np.sin(Q[..., 0][beard] * 2.1 + Q[..., 1][beard])
    sh = grp == G_SHIRT
    L[sh] += 0.05 * rnd[sh]
    bl = grp == G_BLANKET
    plaid = ((np.floor(P[..., 0] / 9) % 3 == 0) | (np.floor(P[..., 1] / 9) % 3 == 0))
    L[bl & plaid] -= 0.17
    L[bl] += 0.06 * rnd[bl]
    so = grp == G_SOFA
    L[so] += 0.1 * rnd[so]
    seam = so & (np.abs((P[..., 0] - 135) % 82 - 41) > 40) & (P[..., 1] > 320) & (P[..., 2] > -40)
    L[seam] -= 0.2
    fl = grp == G_FLOOR
    plank = np.floor(P[..., 2] / 14)
    L[fl] += 0.12 * np.sin(plank[fl] * 7.3) + 0.06 * np.sin(P[..., 0][fl] * 0.05 + plank[fl] * 3.1)
    L[fl & (np.abs(P[..., 2] % 14) < 1.2)] -= 0.25
    wl = grp == G_WALL
    L[wl] = 0.55 + 0.45 * L[wl] + 0.05 * rnd[wl]
    mug = grp == G_MUG
    L[mug & (np.abs(P[..., 1] - 302) < 3)] -= 0.45                         # a red band round the mug
    # colour lookup with dither
    for g, ramp in RAMPS.items():
        m = grp == g
        r = ramp
        idx = np.array([C[c] for c in r], np.uint8)
        lvl = np.clip(np.floor(L * (len(r) - 1) + 0.5 + DITH * 0.85), 0, len(r) - 1).astype(int)
        cv.a[m] = idx[lvl[m]]
    band = mug & (np.abs(P[..., 1] - 302) < 3)
    cv.a[band] = np.where(L[band] > 0.2, C["sr1"], C["sr0"])
    # sick colouring of the face: red sore nose, flushed cheekbones
    sk = grp == G_SKIN
    dn = np.linalg.norm(Q - np.array([0, 7, 21]), axis=2)
    nose = sk & (dn < 6.5)
    idx = np.array([C[c] for c in RED], np.uint8)
    lvl = np.clip(np.floor(L * 4 + 0.5 + DITH * 0.85), 0, 4).astype(int)
    cv.a[nose & (DITH < 0.45 - dn / 14)] = idx[lvl[nose & (DITH < 0.45 - dn / 14)]]
    for sx in (-9, 9):
        dc = np.linalg.norm(Q - np.array([sx, 3, 12]), axis=2)
        fl_ = sk & (dc < 7) & (DITH < 0.3 - dc / 14)
        idx2 = np.array([C[c] for c in FLUSH], np.uint8)
        cv.a[fl_] = idx2[lvl[fl_]]
    # outlines: a pixel in front of a much deeper neighbour is a silhouette
    sil = np.zeros((H, W), bool)
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        nb = np.roll(np.roll(depth, dy, 0), dx, 1)
        sil |= nb - depth > 7
    sil &= ~np.isin(grp, [G_FLOOR, G_WALL])
    dark = np.zeros(len(RAMPS) + 1, np.uint8)
    for g, ramp in RAMPS.items():
        dark[g] = C[ramp[0]]
    cv.a[sil] = dark[grp[sil]]
    return cv


def proj(pw):
    return float(pw[0]), float(pw[1] + pw[2] * TAN)


# ------------------------------------------------------------------ the 2D details on top
def room_details(cv, grp, t):
    wall = grp == G_WALL
    def wrect(x0, y0, x1, y1, c):
        sub = np.zeros_like(wall); sub[y0:y1, x0:x1] = True
        cv.a[sub & wall] = C[c]
    # a framed picture (a little starry night - he painted it) and a window with rain
    wrect(14, 64, 92, 128, "sp0"); wrect(18, 68, 88, 124, "vg1")
    for sx, sy in ((32, 80), (60, 76), (76, 92)):
        wrect(sx - 2, sy - 2, sx + 3, sy + 3, "og2"); wrect(sx - 1, sy - 1, sx + 2, sy + 2, "ln")
    for k in range(18, 88, 6):
        wrect(k, 96 + (k // 6) % 3, k + 4, 98 + (k // 6) % 3, "vg3")
    wrect(24, 100, 30, 124, "gn0")
    wrect(176, 44, 256, 160, "wl0"); wrect(180, 48, 252, 156, "sk1")
    wrect(214, 48, 218, 156, "wl0"); wrect(180, 100, 252, 104, "wl0")
    rnd = random.Random(2)
    for k in range(22):
        x = rnd.randint(182, 250); y = int((rnd.randint(50, 154) + t * 80) % 104) + 50
        if not (212 <= x <= 219 or 98 <= y <= 105):
            wrect(x, y, x + 1, y + 4, "sk3")
    wrect(172, 160, 260, 164, "wl1")


def face(cv, man, state, t):
    M = lambda q: proj(man.world(q))
    closed = state in ("pre", "sneeze")
    for s in (-1, 1):
        ex, ey = M([s * 7.5, -1, 16.4])
        ex, ey = int(round(ex)), int(round(ey))
        if s == 1 and man.R[0, 2] < -0.2:                                     # far eye, turned away: narrower
            w = 3
        else:
            w = 4
        # brows: ginger, furrowed up at the inner end
        bx0, by0 = M([s * 13, -6.5, 14]); bx1, by1 = M([s * 3, -8.5, 17])
        cv.line(bx0, by0, bx1, by1, "ru1"); cv.line(bx0, by0 + 1, bx1, by1 + 1, "ru0")
        if closed:
            cv.line(ex - w, ey, ex + w, ey + (1 if state == "sneeze" else 0), "pk0")
            continue
        cv.rect(ex - w, ey - 1, ex + w + 1, ey + 2, "wl3")                    # eye white
        ix = ex - 1 if man.R[0, 2] < 0 else ex
        cv.rect(ix - 1, ey - 1, ix + 2, ey + 2, "gn0")                        # green iris
        cv.px(ix, ey, "sk0"); cv.px(ix - 1, ey - 1, "gn1")
        cv.line(ex - w - 1, ey - 2, ex + w + 1, ey - 2, "pk0")                # heavy upper lid
        cv.line(ex - w, ey - 1, ex + w, ey - 1, "pk1")
        cv.line(ex - w, ey + 2, ex + w, ey + 2, "sr2")                        # red, watery lower rim
        cv.line(ex - w + 1, ey + 4, ex + w - 1, ey + 4, "pk1")                # dark rings
    mx, my = M([0, 14.4, 18.5])
    mx, my = int(round(mx)), int(round(my))
    if state == "sneeze":
        cv.rect(mx - 3, my - 2, mx + 3, my + 3, "sr0")
    else:
        cv.line(mx - 4, my, mx + 3, my, "sr0"); cv.line(mx - 3, my + 1, mx + 2, my + 1, "sr2")
    if state == "sick":                                                       # the thermometer
        x1, y1 = mx + 24, my + 10
        cv.line(mx + 1, my - 1, x1, y1 - 1, "bs5"); cv.line(mx + 1, my, x1, y1, "ai1"); cv.line(mx + 1, my + 1, x1, y1 + 1, "bs2")
        cv.line(mx + 8, my + 3, x1 - 3, y1 - 1, "fr0")
        cv.px(x1 + 1, y1, "bs4")
    # runny nose and sweat
    nx, ny = M([-1.5, 10.5, 21])
    if state != "sneeze":
        L = int(1 + 3 * ((t * 0.6) % 1))
        cv.line(nx, ny, nx, ny + L, "mu1"); cv.px(nx, ny + L + 1, "mu2")
    for k, q in enumerate(([-9, -10, 16], [6, -12, 17], [14, -4, 11])):
        sx, sy = M(q)
        sy += (t * 4 + k * 2.3) % 4
        cv.px(sx, sy, "ai1"); cv.px(sx, sy + 1, "ai1"); cv.px(sx - 1, sy, "bs5")


def steam(cv, t):
    for k in range(3):
        for j in range(14):
            ph = (t * 0.8 + k * 0.33) % 1.0
            y = 280 - j * 2 - ph * 10
            x = 134 + k * 4 + 2.5 * math.sin(j * 0.6 + t * 4 + k * 2)
            if (j + int(t * 15)) % 3 and j < 14 - ph * 8:
                cv.px(x, y, "wl3")


# ------------------------------------------------------------------ public
_CACHE = {}


def render(state="sick", t=0.0):
    pose = {"sick": dict(head_yaw=-0.30, head_pitch=0.10, head_roll=0.07),
            "pre": dict(head_yaw=-0.25, head_pitch=-0.18, head_roll=0.03),
            "sneeze": dict(head_yaw=-0.30, head_pitch=0.30, head_roll=0.05, lean=4)}[state]
    if state not in _CACHE:
        man = Man(**pose)
        p, n, grp, lum, depth = render_body(man)
        _CACHE[state] = (man, grp, colourise(man, p, n, grp, lum, depth).a.copy())
    man, grp, base = _CACHE[state]
    cv = Canvas(W, H); cv.a[:] = base
    room_details(cv, grp, t)
    face(cv, man, state, t)
    steam(cv, t)
    if state == "sick" and int(t * 15) % 2:                                  # shivering: the whole body jitters
        fig = ~np.isin(grp, [G_WALL, G_FLOOR, G_SOFA])
        sh = np.roll(np.where(fig, cv.a, 255), 1, axis=1)
        cv.a[(sh != 255)] = sh[sh != 255]
    if state == "sneeze":
        cx, cy = proj(man.world([0, 10, 22]))
        rnd = random.Random(11)
        for k in range(110):
            a = rnd.uniform(-0.6, 3.7); vv = rnd.uniform(6, 90) * (0.4 + 0.6 * ((t * 4) % 1))
            cv.disc(cx + math.cos(a) * vv, cy + 6 + math.sin(a) * vv * 0.7, 1 if k % 3 else 1.5, "ai1" if k % 4 else "bs5")
    pts = {"face": proj(man.world([-10, -22, 0])), "thermo": proj(man.world([0, 14, 18])),
           "nose": proj(man.world([0, 8, 22])), "mug": (138, 302 + 42 * TAN)}
    pts["thermo"] = (pts["thermo"][0] + 24, pts["thermo"][1] + 10)
    return cv, pts


if __name__ == "__main__":
    import sys, time
    from PIL import Image
    from px import RGB
    t0 = time.time()
    cv, pts = render("sick", 0.4)
    print("render", round(time.time() - t0, 1), "s", {k: tuple(round(x) for x in v) for k, v in pts.items()})
    Image.fromarray(RGB[cv.a]).resize((1080, 1920), Image.NEAREST).save(sys.argv[1])
