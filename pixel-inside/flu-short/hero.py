"""hero.py - the man with the flu, painted in pixels after Van Gogh (the hook of the flu Short).

portrait(t, state) returns (canvas, pts). state: "sick" (tired, thermometer), "pre" (ah... ah...),
"sneeze" (ah-choo, a spray of droplets).

Three passes, like a painter:
  1. underpainting - every surface shaded per pixel (lamp from the upper right);
  2. brushwork      - short directional strokes laid over it: around the face, out along the hair, swirling in
                      the wall, in rings round the lamp; colours pushed the post-impressionist way (ochre light,
                      green and blue shadow); the strokes re-seed a few times a second so the painting breathes;
  3. drawing        - eyes, brows, nose, mouth, thermometer and dark blue contour lines, kept crisp on top.
"""
import math, random
import numpy as np
from px import Canvas, C, BAYER, _PAL

W, H = 270, 480
YY, XX = np.mgrid[0:H, 0:W].astype(float)
DITH = (BAYER[np.arange(H)[:, None] % 4, np.arange(W)[None, :] % 4] + 0.5) / 16.0 - 0.5
SKIN = ["sn1", "sn2", "sn3", "sn4", "sn5"]
HAIR = ["ru0", "ru1", "ru2", "ru3"]
HOOD = ["hd0", "hd1", "hd2", "hd3"]
LIGHT = np.array([0.55, -0.55, 0.63]); LIGHT /= np.linalg.norm(LIGHT)       # the lamp, upper right
LAMP = (236, 62)
NAME = [n for n, _ in _PAL]
INK = "vg0"                                                                  # contour colour: prussian blue


def put(cv, mask, col):
    cv.a[mask] = C[col] if isinstance(col, str) else col


def shade(cv, mask, nx, ny, ramp, amb=0.25, gain=1.0, bias=0.0, dith=0.9):
    nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1))
    lum = amb + gain * np.clip(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2], 0, 1) + bias
    lvl = np.clip(np.floor(lum * (len(ramp) - 1) + 0.5 + DITH * dith), 0, len(ramp) - 1).astype(int)
    idx = np.array([C[c] for c in ramp], np.uint8)
    cv.a[mask] = idx[lvl[mask]]


def ellipse(cx, cy, rx, ry):
    return ((XX + 0.5 - cx) / rx) ** 2 + ((YY + 0.5 - cy) / ry) ** 2 <= 1


def edge(mask):
    inner = mask.copy()
    inner[1:, :] &= mask[:-1, :]; inner[:-1, :] &= mask[1:, :]; inner[:, 1:] &= mask[:, :-1]; inner[:, :-1] &= mask[:, 1:]
    return mask & ~inner


def grow(mask, n=1):
    m = mask.copy()
    for _ in range(n):
        g = m.copy()
        g[1:, :] |= m[:-1, :]; g[:-1, :] |= m[1:, :]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]
        m = g
    return m


def thick_line(cv, x0, y0, x1, y1, col, w=1):
    for k in range(w):
        cv.line(x0, y0 + k, x1, y1 + k, col)


# ------------------------------------------------------------------ geometry shared by the passes
class Pose:
    def __init__(self, t, state):
        self.t, self.state = t, state
        shake = 0 if state != "sick" else (1 if int(t * 15) % 2 else 0)        # shivers
        self.cx = 135 + shake
        self.cy = 196 + (-5 if state == "pre" else 3 if state == "sneeze" else 0)
        self.bx = 135 + shake
        cx, cy = self.cx, self.cy
        v = (YY + 0.5 - cy) / 64
        self.hw = 52 * np.sqrt(np.clip(1 - v * v, 0, 1)) * np.where(v > 0.1, 1 - 0.30 * np.clip((v - 0.1) / 0.9, 0, 1) ** 1.2, 1)
        self.v = v
        self.face = (np.abs(XX + 0.5 - cx) < self.hw) & (np.abs(v) < 1)
        self.neck = (np.abs(XX - cx) < 19 - np.clip(YY - cy - 40, 0, 30) * -0.1) & (YY > cy + 30) & (YY < cy + 86)
        self.ears = [ellipse(cx + s * 49, cy + 8, 10, 15) for s in (-1, 1)]
        # hair: a rounded mass, a fringe of pointed tufts, tufts sticking up after two days in bed
        th = np.arctan2(YY - cy, XX - cx)
        wob = 1 + 0.05 * np.sin(th * 9 + 0.6) + 0.03 * np.sin(th * 17 + 2.0)
        outer = ((XX + 0.5 - cx) / 57) ** 2 + ((YY + 0.5 - cy + 4) / 70) ** 2 <= wob ** 2
        fx = XX - cx
        tri = np.abs(((fx + 300) / 13) % 1.0 - 0.5) * 2                        # pointed tufts
        fringe = cy - 36 + 14 * (1 - tri) * (np.abs(fx) < 40) + np.where(np.abs(fx) > 36, (np.abs(fx) - 36) * 1.4 + 6, 0)
        fringe = np.minimum(fringe, cy - 4)
        m = outer & (YY < fringe)
        m |= outer & (np.abs(fx) > 46) & (YY < cy - 2)
        for tx, tl in ((-24, 12), (-6, 16), (12, 11), (30, 8)):
            m |= (np.abs(XX - cx - tx - (cy - 60 - YY) * 0.35) < (YY - (cy - 66 - tl)) * 0.35) & (YY < cy - 56) & (YY > cy - 66 - tl)
        self.hair = m


# ------------------------------------------------------------------ pass 1: underpainting
def room(cv, t):
    cv.vgrad(0, H, ["sk1", "sk2", "sk3", "sk2"])
    glow = np.hypot(XX - LAMP[0], YY - LAMP[1])
    put(cv, glow < 95, "gl0"); put(cv, glow < 60, "gl1")
    cv.rect(10, 44, 88, 156, "sp1")                                           # window frame (sky painted later)
    cv.rect(18, 238, 252, 400, "sp1"); cv.rect(18, 238, 252, 243, "sp2")     # headboard
    pil = (ellipse(70, 302, 66, 40) | ellipse(200, 302, 66, 40)) & (YY < 360)
    shade(cv, pil, (XX - 135) / 140, (YY - 300) / 60, ["bs2", "bs3", "bs4", "bs5"], amb=0.2)
    return pil


def body_base(cv, P):
    cx, top = P.bx, 272
    hw = np.where(YY < top + 40, 36 + (YY - top) * 2.4, 136)
    torso = (np.abs(XX - cx) < hw) & (YY >= top)
    shade(cv, torso, (XX - cx) / np.maximum(hw, 1) * 0.9, np.full_like(XX, -0.2), HOOD, amb=0.15)
    hood = ellipse(cx, top + 6, 44, 17) & ~ellipse(cx, top + 2, 28, 11)
    shade(cv, hood, (XX - cx) / 50, (YY - top - 6) / 22, HOOD, amb=0.2)
    blankets = []
    for side in (-1, 1):
        x0 = cx + side * 40
        bl = (YY > top + 4 + np.abs(XX - x0) * 0.25) & (side * (XX - x0) > -6 - (YY - top) * 0.12) & (side * (XX - x0) < 120)
        u, v = XX.astype(int), YY.astype(int)
        base = np.full(bl.shape, C["bp2"], np.uint8)
        base[(u % 22 < 6) | (v % 22 < 6)] = C["bp1"]
        base[(u % 22 < 6) & (v % 22 < 6)] = C["bp0"]
        base[(u % 22 == 13) | (v % 22 == 13)] = C["vo1"]
        cv.a[bl] = base[bl]
        put(cv, bl & (side * (XX - x0) < 14) & (DITH < 0.2), "bp0")
        blankets.append(bl)
    # the arm comes up out of the blanket, his hand holding a crumpled tissue
    hx, hy = cx - 72, 352
    sleeve = ellipse(hx + 4, hy + 34, 19, 22) & (YY > hy + 16)
    shade(cv, sleeve, (XX - hx) / 24, (YY - hy - 34) / 26, HOOD, amb=0.2)
    fold = ellipse(hx + 4, hy + 62, 34, 14)                                   # blanket folds over the sleeve
    put(cv, fold, "bp2"); put(cv, fold & ((XX.astype(int) % 22 < 6) | (YY.astype(int) % 22 < 6)), "bp1")
    tissue = ellipse(hx + 2, hy - 18, 21, 17) | ellipse(hx - 10, hy - 26, 9, 8) | ellipse(hx + 14, hy - 28, 8, 7)
    shade(cv, tissue, (XX - hx) / 24, (YY - hy + 18) / 22, ["bs3", "bs4", "bs5", "bs5"], amb=0.35)
    fist = ellipse(hx + 2, hy + 6, 19, 15)
    shade(cv, fist, (XX - hx) / 22, (YY - hy - 6) / 18, SKIN, amb=0.2)
    return dict(torso=torso, hood=hood, blankets=blankets, sleeve=sleeve, fold=fold, tissue=tissue, fist=fist, hx=hx, hy=hy)


def head_base(cv, P):
    cx, cy = P.cx, P.cy
    shade(cv, P.neck, (XX - cx) / 26 * 0.9, np.full_like(XX, 0.2), SKIN, amb=0.05, gain=0.8)
    put(cv, P.neck & (YY < cy + 66) & (DITH < 0.2), "sn1")                   # shadow under the jaw
    for s, ear in zip((-1, 1), P.ears):
        shade(cv, ear, (XX - cx - s * 49) / 11, (YY - cy - 8) / 16, SKIN, amb=0.2)
    shade(cv, P.face, (XX + 0.5 - cx) / np.maximum(P.hw, 1) * 0.95, P.v * 0.8, SKIN, amb=0.25)
    # fever flush on both cheeks
    for fx in (cx - 31, cx + 31):
        d = np.hypot(XX - fx, (YY - cy - 24) * 1.2) / 15
        put(cv, P.face & (d < 1) & (DITH < 0.45 - d * 0.6), "ti3")
        put(cv, P.face & (d < 0.5) & (DITH < 0.1 - d * 0.4), "fr1")
    put(cv, P.face & (P.v > 0.8) & (DITH < 0.0), "sn2")
    for s in (-1, 1):                                                         # sunken eye sockets
        put(cv, ellipse(cx + s * 21, cy + 6, 16, 11) & P.face & (DITH < -0.1), "sn3")
    put(cv, grow(P.hair, 2) & ~P.hair & P.face & (DITH < 0.25), "sn2")      # hair shadow on the forehead
    shade(cv, P.hair, (XX - cx) / 60, (YY - cy + 10) / 70, HAIR, amb=0.15)


# ------------------------------------------------------------------ pass 2: brushwork
FAMILY = {}
for _n in NAME:
    p = _n[:2]
    FAMILY[_n] = {"sk": 1, "gl": 1, "sn": 2, "ti": 2, "fr": 2, "ru": 3, "hd": 4, "bp": 5, "vo": 5, "bs": 6, "sp": 7}.get(p, 0)
FAM = np.array([FAMILY[n] for n in NAME], np.uint8)
MIX = {  # underpainting colour -> brush colours (first one most often)
    "sn1": ["sn1", "gn0", "vg2"], "sn2": ["sn2", "gn1", "og0", "sn1"], "sn3": ["sn3", "og1", "sn2", "gn1"],
    "sn4": ["sn4", "og2", "sn3", "sn5"], "sn5": ["sn5", "og2", "sn4"], "ti3": ["ti3", "fr1", "vo2"], "fr1": ["fr1", "ti3", "og2"],
    "ru0": ["ru0", "vg1", "ru1"], "ru1": ["ru1", "vo1", "ru0", "ru2"], "ru2": ["ru2", "vo2", "ru1", "ru3"], "ru3": ["ru3", "vo3", "og2"],
    "hd0": ["hd0", "vg0", "hd1"], "hd1": ["hd1", "vg2", "gn0"], "hd2": ["hd2", "gn1", "hd3", "vg3"], "hd3": ["hd3", "gn2", "hd2"],
    "bp0": ["bp0", "vg0", "bp1"], "bp1": ["bp1", "vg1", "bp0"], "bp2": ["bp2", "vg2", "vg3", "bp1"], "vo1": ["vo1", "fr0"],
    "bs2": ["bs2", "vg2"], "bs3": ["bs3", "vg3", "gn1"], "bs4": ["bs4", "vg4", "bs3"], "bs5": ["bs5", "vg4", "og2"],
    "sp0": ["sp0", "ru0"], "sp1": ["sp1", "ru1", "sp0"], "sp2": ["sp2", "og0", "ru2"],
}
MIXI = {C[k]: [C[c] for c in v] for k, v in MIX.items()}
BG_COOL = [C[c] for c in ("vg1", "vg2", "vg2", "vg3", "vg3", "vg4", "gn1")]
BG_WARM = [C[c] for c in ("og1", "og2", "og2", "ln", "vo3", "gl2")]


def brushwork(cv, P, seed):
    lab = FAM[cv.a]
    src = cv.a.copy()
    rnd = random.Random(seed)
    cx, cy = P.cx, P.cy
    pts = [(x + rnd.uniform(0, 2.5), y + rnd.uniform(0, 2.5)) for y in range(0, H, 2) for x in range(0, W, 2)]
    rnd.shuffle(pts)
    for x0, y0 in pts:
        xi, yi = int(x0), int(y0)
        if not (0 <= xi < W and 0 <= yi < H):
            continue
        f = lab[yi, xi]
        if f == 0:
            continue
        dxh, dyh = x0 - cx, y0 - (cy + 6)
        if f == 1:                                                            # the wall: swirls, rings round the lamp
            dl = math.hypot(x0 - LAMP[0], y0 - LAMP[1])
            if dl < 100:
                ang = math.atan2(y0 - LAMP[1], x0 - LAMP[0]) + math.pi / 2
                warm = rnd.random() < (1 - dl / 100) ** 0.7
            else:
                dh = math.hypot(dxh, dyh)
                swirl = math.atan2(dyh, dxh) + math.pi / 2
                wave = 0.9 * math.sin(x0 / 37 + y0 / 51) + 0.6 * math.cos(y0 / 23 - x0 / 61)
                k = max(0.0, 1 - dh / 150)
                ang = swirl * k + wave * (1 - k)
                warm = False
            pal = BG_WARM if warm else BG_COOL
            phase = 0.5 + 0.5 * math.sin(x0 / 17 + math.sin(y0 / 21) * 2.0 + y0 / 40)
            col = pal[min(len(pal) - 1, int(phase * len(pal) + rnd.uniform(-1.2, 1.2)) % len(pal))]
            L, wide = rnd.randint(5, 9), True
        else:
            if f == 2:
                ang = math.atan2(dyh, dxh) + math.pi / 2 if y0 < cy + 58 else math.pi / 2
                L = rnd.randint(3, 6)
            elif f == 3:
                ang = math.atan2(y0 - (cy + 30), x0 - cx) + 0.35 * math.sin(y0 / 9)
                L = rnd.randint(5, 9)
            elif f == 4:
                ang = math.pi / 2 + 0.3 * (x0 - cx) / 100 + 0.15 * math.sin(y0 / 15)
                L = rnd.randint(5, 9)
            elif f == 5:
                ang = math.pi / 2 + 0.25 * math.sin(x0 / 19) + (0.6 if rnd.random() < 0.35 else 0)
                L = rnd.randint(4, 7)
            elif f == 6:
                ang = 0.25 * math.sin(x0 / 25 + y0 / 30)
                L = rnd.randint(4, 7)
            else:
                ang = 0.05 * math.sin(y0 / 7)
                L = rnd.randint(6, 10)
            ch = MIXI.get(src[yi, xi])
            col = src[yi, xi] if ch is None or rnd.random() < 0.5 else ch[rnd.randrange(len(ch))]
            wide = False
        ca, sa = math.cos(ang), math.sin(ang)
        for k in range(-L // 2, L - L // 2):
            for w in ((0, 1) if wide else (0,)):
                x = int(x0 + ca * k - sa * w); y = int(y0 + sa * k + ca * w)
                if 0 <= x < W and 0 <= y < H and lab[y, x] == f:
                    cv.a[y, x] = col


# ------------------------------------------------------------------ pass 3: drawing
def window(cv, t):
    """A small starry night in the window: swirling sky, ringed stars, a crescent moon, a cypress."""
    x0, y0, x1, y1 = 16, 50, 82, 150
    sub = (XX >= x0) & (XX < x1) & (YY >= y0) & (YY < y1)
    ph = np.sin((XX - x0) / 9 + np.sin((YY - y0) / 11 + t * 1.5) * 1.6) + 0.4 * np.sin((YY - y0) / 6)
    lvl = np.clip(((ph + 1.4) / 2.8 * 4 + DITH * 1.2).astype(int), 0, 3)
    idx = np.array([C[c] for c in ("vg0", "vg1", "vg2", "vg3")], np.uint8)
    cv.a[sub] = idx[lvl[sub]]
    for sx, sy, r in ((30, 66, 5), (62, 80, 4), (44, 104, 3)):
        tw = 1 if int(t * 4 + sx) % 2 else 0
        for rr, col in ((r + 3 + tw, "og1"), (r + 1, "og2"), (r - 1, "ln")):
            ring = ellipse(sx, sy, rr, rr) & ~ellipse(sx, sy, rr - 1.2, rr - 1.2) if rr > r else ellipse(sx, sy, rr, rr)
            put(cv, ring & sub, col)
    put(cv, ellipse(70, 60, 6, 6) & ~ellipse(73, 58, 5, 5) & sub, "og2")
    cyp = sub & (np.abs(XX - 24 - np.sin(YY / 6) * 1.5) < (YY - 88) * 0.12) & (YY > 88)
    put(cv, cyp, "gn0"); put(cv, cyp & (DITH < -0.2), "vg0")
    cv.rect(47, 50, 50, 150, "sp0"); cv.rect(16, 98, 82, 101, "sp0")
    put(cv, edge((XX >= 10) & (XX < 88) & (YY >= 44) & (YY < 156)), INK)


def lamp(cv):
    cv.poly([(218, 40), (254, 40), (264, 74), (208, 74)], "vo3")
    cv.poly([(218, 40), (236, 40), (232, 74), (208, 74)], "vo4")
    cv.line(208, 74, 264, 74, "vo2"); cv.line(218, 40, 254, 40, "og1")
    cv.rect(234, 75, 238, 96, "sp0")
    for k in range(5):
        cv.line(222 + k * 7, 42, 216 + k * 9, 72, "og2")


def body_lines(cv, P, B):
    for m in B["blankets"] + [B["torso"], B["hood"], B["sleeve"], B["fold"]]:
        put(cv, edge(m), INK)
    cx, top = P.bx, 272
    for k in (-60, -30, 25, 58):
        cv.line(cx + k, top + 50, cx + k * 1.2, H, "hd0")
    for sx in (-12, 12):                                                      # drawstrings
        cv.line(cx + sx, top + 18, cx + sx * 1.4, top + 70, "bs4"); cv.line(cx + sx + 1, top + 18, cx + sx * 1.4 + 1, top + 70, "bs3")
        cv.rect(cx + sx * 1.4 - 1, top + 70, cx + sx * 1.4 + 3, top + 76, "bs5")
    hx, hy = B["hx"], B["hy"]
    rnd = random.Random(7)
    for _ in range(8):                                                        # tissue creases
        a = rnd.uniform(0, 6.28); r0 = rnd.uniform(2, 12)
        x1, y1 = hx + math.cos(a) * r0, hy - 20 + math.sin(a) * r0 * 0.8
        cv.line(x1, y1, x1 + rnd.uniform(-6, 6), y1 + rnd.uniform(-4, 4), "bs3")
    put(cv, edge(B["tissue"]) & ~B["fist"], "bs2")
    # fingers wrapped round the front of the tissue, the thumb across the top
    for k in range(4):
        fy = hy - 4 + k * 6
        f = ellipse(hx + 6, fy, 15 - k, 3.6)
        shade(cv, f, (XX - hx - 6) / 16, (YY - fy) / 4.5, SKIN, amb=0.3)
        put(cv, edge(f) & (YY > fy), "sn1")
        cv.px(hx + 20 - k, fy, "sn1")
    th = ellipse(hx - 2, hy - 10, 13, 4.5)
    shade(cv, th, (XX - hx + 2) / 14, (YY - hy + 10) / 5, SKIN, amb=0.35)
    put(cv, edge(th), "sn1")
    put(cv, edge(B["fist"]) & ~grow(th) & (XX < hx + 2), INK)


def head_lines(cv, P):
    cx, cy, t, state = P.cx, P.cy, P.t, P.state
    put(cv, edge(P.neck) & ~P.face, INK)
    for s, ear in zip((-1, 1), P.ears):
        put(cv, ear & ellipse(cx + s * 51, cy + 9, 5, 10) & ~ellipse(cx + s * 50, cy + 7, 4, 8), "sn1")
        put(cv, edge(ear) & ~P.face, INK)
    rim = edge(P.face) & (XX > cx + 20) & (YY < cy + 40)
    put(cv, grow(rim) & P.face & (XX > cx + 20), "og2")
    put(cv, edge(P.face) & ~P.hair, INK)
    put(cv, edge(P.hair), "ru0")
    put(cv, edge(P.hair) & ~P.face, INK)
    closed = state in ("pre", "sneeze")
    # brows, raised at the inner end (miserable)
    for s in (-1, 1):
        ex = cx + s * 21
        inner_y, outer_y = cy - 15 - (3 if closed else 0), cy - 9
        for k in range(26):
            u = k / 25
            x = ex - s * 13 + s * 26 * u
            y = outer_y + (inner_y - outer_y) * u - 2 * math.sin(u * math.pi)
            cv.rect(x, y, x + 1, y + 4 - int(2 * abs(u - 0.4)), "ru0")
            if k % 3 == 0:
                cv.px(x, y, "vo1")
    if not closed:
        cv.line(cx - 3, cy - 12, cx - 2, cy - 6, "sn2"); cv.line(cx + 3, cy - 12, cx + 2, cy - 6, "sn2")
    # eyes
    for s in (-1, 1):
        ex, ey = cx + s * 21, cy + 4
        bag = ellipse(ex, ey + 9, 12, 4) & ~ellipse(ex, ey + 6, 12, 4) & P.face
        put(cv, bag, "gn0"); put(cv, bag & (DITH < -0.1), "ti2")
        if closed:
            sq = state == "sneeze"
            for k in range(-10, 11):
                yy = ey + 1 - int(3 * (1 - (k / 10) ** 2) * (1 if sq else 0.6))
                cv.rect(ex + k, yy, ex + k + 1, yy + 2, INK)
            for k in range(3):
                cv.line(ex + s * 12, ey - 2 + k * 3, ex + s * 16, ey - 4 + k * 4, "sn2")
            continue
        dx = (XX + 0.5 - ex) / 11
        hh = 6 * np.clip(1 - dx * dx, 0, 1) ** 0.7
        lid = ey - 1.0
        eye = (np.abs(dx) < 1) & (YY + 0.5 > lid) & (YY + 0.5 < ey + hh * 0.85)
        put(cv, eye, "bs4"); put(cv, eye & (YY > ey + 1), "bs5")
        put(cv, eye & (np.abs(XX - ex) > 7) & (DITH < 0.1), "ti4")
        iris = ellipse(ex - s, ey + 1, 5, 5.5) & eye
        put(cv, iris, "gn0"); put(cv, iris & (YY > ey + 2), "gn1")       # green eyes, like the 1889 portrait
        put(cv, ellipse(ex - s, ey + 1, 2.4, 2.6) & eye, "sk0")
        cv.px(ex - s - 2, int(lid) + 1, "bs5")
        lidm = (np.abs(dx) < 1.05) & (YY + 0.5 > ey - 7) & (YY + 0.5 <= lid) & P.face
        shade(cv, lidm, (XX - ex) / 14 * 0.6, np.full_like(XX, -0.1), SKIN, amb=0.15, gain=0.7)
        for k in range(-11, 12):
            ly = int(lid + 0.5 - 0.3 * (1 - (k / 11) ** 2))
            cv.rect(ex + k, ly, ex + k + 1, ly + (2 if abs(k) < 9 else 1), INK)
        cv.line(ex + s * 11, int(lid), ex + s * 14, int(lid) - 2, INK)
        for k in range(-9, 10):
            cv.px(ex + k, int(ey - 9 + 2 * (k / 9) ** 2), "sn2")
        for k in range(-8, 9):
            cv.px(ex + k, int(ey + 5.6 - 1.2 * (k / 8) ** 2), "ti3")
        cv.px(ex + s * 8, ey + 5, "ai1")
    # nose: a lit bridge, a sore red tip
    cv.line(cx + 6, cy + 4, cx + 8, cy + 22, "sn2"); cv.line(cx - 2, cy + 6, cx - 2, cy + 20, "sn5")
    for s in (-1, 1):
        al = ellipse(cx + s * 9, cy + 30, 6, 5)
        shade(cv, al, (XX - cx - s * 9) / 7, (YY - cy - 30) / 6, ["ti2", "ti3", "fr1", "sn4"], amb=0.25)
        put(cv, edge(al) & (YY > cy + 29), "sn1")
    tip = ellipse(cx, cy + 27, 9, 7.5)
    shade(cv, tip, (XX - cx) / 10, (YY - cy - 27) / 9, ["ti2", "fr0", "ti3", "fr1", "ti4"], amb=0.3)
    put(cv, edge(tip) & (YY > cy + 30), "ti1")
    cv.px(cx + 3, cy + 23, "bs5"); cv.px(cx + 4, cy + 23, "ti4")
    for s in (-1, 1):
        put(cv, ellipse(cx + s * 5, cy + 34, 2.6, 1.6), "ti0")
    cv.line(cx - 10, cy + 37, cx + 10, cy + 37, "sn2")
    cv.line(cx - 2, cy + 38, cx - 2, cy + 42, "sn3"); cv.line(cx + 2, cy + 38, cx + 2, cy + 42, "sn3")
    if state != "sneeze":                                                     # runny nose
        L = int(3 + 7 * ((t * 0.6) % 1.0))
        cv.rect(cx - 6, cy + 35, cx - 4, cy + 35 + L, "mu1")
        put(cv, ellipse(cx - 5, cy + 36 + L, 2.4, 2.8), "mu1")
        cv.px(cx - 6, cy + 35 + L, "mu2"); cv.px(cx - 6, cy + 37, "mu2")
    # mouth
    my = cy + 47
    if state == "sneeze":
        mo = ellipse(cx, my, 10, 7)
        put(cv, mo, "ti0"); put(cv, mo & (YY > my + 3), "ti1")
        put(cv, edge(mo) & (YY < my), "ti2"); put(cv, edge(mo) & (YY >= my), "ti3")
    elif state == "pre":
        mo = ellipse(cx, my + 1, 7, 5)
        put(cv, mo, "ti0"); put(cv, edge(mo), "ti2")
    else:
        upper = (np.abs(XX - cx) < 13 - (my - YY) * 1.2) & (YY >= my - 3) & (YY < my)
        upper &= ~((np.abs(XX - cx) < 2) & (YY == my - 3))
        put(cv, upper, "ti2")
        cv.line(cx - 13, my, cx + 13, my, "ti0"); cv.line(cx - 9, my + 1, cx + 6, my + 1, "ti0")
        lower = ellipse(cx, my + 3, 11, 3) & (YY > my + 1)
        put(cv, lower, "ti3"); put(cv, lower & (YY == my + 3) & (np.abs(XX - cx + 2) < 4), "ti4")
        cv.px(cx - 14, my - 1, "sn1"); cv.px(cx + 14, my - 1, "sn1")
        x0, y0, x1, y1 = cx + 7, my, cx + 74, my + 20                        # the thermometer
        thick_line(cv, x0, y0 - 2, x1, y1 - 2, "bs5", 2)
        thick_line(cv, x0, y0, x1, y1, "ai1", 1)
        thick_line(cv, x0, y0 + 1, x1, y1 + 1, INK, 1)
        thick_line(cv, x0, y0 - 3, x1, y1 - 3, INK, 1)
        thick_line(cv, x0 + 16, y0 + 4, x1 - 6, y1 - 1, "fr0", 1)
        put(cv, ellipse(x1 + 1, y1 - 1, 3, 3), "bs4"); cv.px(x1, y1 - 3, "bs5")
        cv.rect(cx + 5, my - 2, cx + 10, my + 3, "ti2")
    for k, (sx, sy) in enumerate(((-30, -20), (24, -16), (42, 0), (-44, 6))):   # sweat beads
        bx, by = cx + sx, cy + sy + (t * 6 + k * 3.7) % 9
        put(cv, ellipse(bx, by + 1, 2.3, 3), "ai1")
        cv.px(bx, by - 2, "ai1"); cv.px(bx - 1, by, "bs5"); cv.px(bx + 1, by + 3, "ai0")


# ------------------------------------------------------------------ the whole picture
def portrait(t=0.0, state="sick"):
    P = Pose(t, state)
    cv = Canvas(W, H)
    pil = room(cv, t)
    B = body_base(cv, P)
    head_base(cv, P)
    brushwork(cv, P, seed=int(t * 5))                                       # strokes re-seed 5x a second
    window(cv, t); lamp(cv)
    put(cv, edge(pil) & ~B["torso"], INK)
    body_lines(cv, P, B)
    head_lines(cv, P)
    cx, cy = P.cx, P.cy
    for k in range(3):                                                        # fever heat shimmer
        ph = (t * 1.2 + k / 3) % 1.0
        for j in range(16):
            if (j + k) % 2 == 0 and ph < 0.85:
                cv.px(cx - 30 + k * 30 + 3 * math.sin(j * 0.8 + t * 6 + k), cy - 96 - ph * 30 + j, "fr1" if j < 8 else "og2")
    if state == "sneeze":
        rnd = random.Random(11)
        for k in range(160):
            a = rnd.uniform(0, 2 * math.pi); vv = rnd.uniform(14, 150) * (0.5 + 0.5 * ((t * 4) % 1))
            cv.disc(cx + math.cos(a) * vv, cy + 36 + math.sin(a) * vv * 0.75, 1 if k % 3 else 2, "ai1" if k % 4 else "bs5")
    pts = {"face": (cx - 30, cy - 70), "thermo": (cx + 74, cy + 66), "nose": (cx, cy + 27),
           "tissue": (B["hx"], B["hy"] - 20), "heat": (cx, cy - 96)}
    return cv, pts


NOSE = (135, 223)


if __name__ == "__main__":
    import sys
    from PIL import Image
    from px import RGB
    out = sys.argv[1]
    ims = [RGB[portrait(t, s)[0].a] for t, s in ((0.5, "sick"), (1.2, "pre"), (1.6, "sneeze"))]
    Image.fromarray(ims[0]).resize((1080, 1920), Image.NEAREST).save(out + "_hero.png")
    Image.fromarray(np.hstack(ims)).resize((810 * 2, 480 * 2), Image.NEAREST).save(out + "_states.png")
