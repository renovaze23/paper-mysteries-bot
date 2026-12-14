"""extended.py - the pictures for the knowledge beats of the extended cut (59.6 s).

Each function draws one frame of a shot at shot-local time t. Labels are drawn by film.py from its LABELS
table, so the typing and its letter blips come from one list.

Facts on screen (checked against WSDOT's Tacoma Narrows Bridge history pages, ASCE, the NPS register record,
Billah & Scanlan 1991, and the Library of Congress registry list):
  * the state's plan: a 25 ft deep stiffening truss, estimated at $11 million; built with an 8 ft plate girder for $6.4 million
  * it moved in light wind from the start; workers nicknamed it "Galloping Gertie"; people came just to ride it
  * textbooks long called the collapse "resonance"; engineers describe it as self-excited torsional flutter
  * no people died; the one death was Tubby, a dog left in a car on the deck
  * the collapse was filmed by Barney Elliott, a local camera shop owner (with Harbine Monroe); the film was added
    to the US National Film Registry in 1998
  * the 1950 replacement was designed with wind-tunnel model tests at the University of Washington
  * the wreck lies about 180 ft down, is one of the largest artificial reefs in the Pacific Northwest and has been on
    the National Register of Historic Places since 1992
"""
import math, random
import numpy as np

import art as A
import bridge as BR
import section3 as S3
from px import Canvas, C, RGB, BAYER, text_width
from storyboard import W, H

# ------------------------------------------------------------------ blueprint: the plan vs what was built
BP_X0, BP_X1, BP_ROAD = 40, 250, 196
FT = 128 / 25                                   # px per foot in the elevation (25 ft truss = 128 px)
TRUSS_D, GIRDER_D = 25 * FT, 8 * FT


SHEET = (8, 34, 262, 430)


def _bp_grid(cv):
    """A blueprint sheet lying on a dark desk: grid, a white border line and a bright title block."""
    cv.rect(0, 0, W, H, "sk0")
    x0, y0, x1, y1 = SHEET
    cv.rect(x0 + 3, y0 + 4, x1 + 3, y1 + 4, "cl0")                  # shadow on the desk
    cv.rect(x0, y0, x1, y1, "bp0")
    for x in range(x0 + 2, x1, 10):
        cv.line(x, y0, x, y1 - 1, "bp2" if (x - x0 - 2) % 50 == 0 else "bp1")
    for y in range(y0 + 2, y1, 10):
        cv.line(x0, y, x1 - 1, y, "bp2" if (y - y0 - 2) % 50 == 0 else "bp1")
    for k in (4, 6):
        cv.rect(x0 + k, y0 + k, x1 - k, y0 + k + 1, "bp3"); cv.rect(x0 + k, y1 - k - 1, x1 - k, y1 - k, "bp3")
        cv.rect(x0 + k, y0 + k, x0 + k + 1, y1 - k, "bp3"); cv.rect(x1 - k - 1, y0 + k, x1 - k, y1 - k, "bp3")
    tb = (x0 + 10, y1 - 52, x0 + 150, y1 - 12)                    # title block
    cv.rect(*tb, "bp3")
    cv.rect(tb[0] + 2, tb[1] + 2, tb[2] - 2, tb[3] - 2, "bp3")
    cv.text(tb[0] + 6, tb[1] + 5, "TACOMA NARROWS BRIDGE", "bp0")
    cv.line(tb[0] + 2, tb[1] + 15, tb[2] - 3, tb[1] + 15, "bp1")
    cv.text(tb[0] + 6, tb[1] + 19, "DECK STIFFENING", "bp1")
    cv.text(tb[0] + 6, tb[1] + 29, "SHEET 1 OF 1", "bp1")


def _dim(cv, x, y0, y1, s, col="bp3"):
    """A dimension line with arrowheads and a two-line figure on it."""
    cv.line(x, y0, x, y1, col)
    for k in range(3):
        cv.line(x - k, y0 + k, x + k, y0 + k, col); cv.line(x - k, y1 - k, x + k, y1 - k, col)
    cv.line(x - 4, y0, x + 6, y0, col); cv.line(x - 4, y1, x + 6, y1, col)
    a, b = s.split()
    ym = (y0 + y1) / 2 - 8
    cv.rect(x - 9, ym - 2, x + 10, ym + 17, "bp0")
    cv.text(x - 8 + (18 - text_width(a)) / 2, ym, a, col)
    cv.text(x - 8 + (18 - text_width(b)) / 2, ym + 9, b, col)


def _person(cv, x, y_feet, col="bp3"):
    """A 6 ft person for scale (6 ft = 31 px here)."""
    h = 6 * FT
    hd = y_feet - h
    cv.disc(x, hd + 3, 3, col)
    cv.line(x, hd + 6, x, y_feet - 12, col)
    cv.line(x, hd + 10, x - 5, hd + 17, col); cv.line(x, hd + 10, x + 5, hd + 17, col)
    cv.line(x, y_feet - 12, x - 4, y_feet, col); cv.line(x, y_feet - 12, x + 4, y_feet, col)


def _truss_members():
    y0, y1 = BP_ROAD + 4, BP_ROAD + 4 + TRUSS_D
    n = 8
    pw = (BP_X1 - BP_X0) / n
    m = [((BP_X0, y0), (BP_X1, y0)), ((BP_X0, y1), (BP_X1, y1))]
    for i in range(n + 1):
        m.append(((BP_X0 + i * pw, y0), (BP_X0 + i * pw, y1)))
    for i in range(n):
        a, b = (BP_X0 + i * pw, y0 if i % 2 == 0 else y1), (BP_X0 + (i + 1) * pw, y1 if i % 2 == 0 else y0)
        m.append((a, b))
    return m


TRUSS_M = _truss_members()


def blueprint(t):
    cv = Canvas(W, H)
    _bp_grid(cv)
    cv.rect(BP_X0 - 6, BP_ROAD, BP_X1 + 6, BP_ROAD + 4, "bp2")                     # the road deck
    cv.line(BP_X0 - 6, BP_ROAD, BP_X1 + 6, BP_ROAD, "bp3"); cv.line(BP_X0 - 6, BP_ROAD + 4, BP_X1 + 6, BP_ROAD + 4, "bp3")
    _person(cv, 150, BP_ROAD - 1)
    # the plan: a 25 ft truss, drawn member by member, rubbed out after the stamp
    T_ERASE0, T_ERASE1 = 2.9, 3.3
    if t < T_ERASE1:
        n = len(TRUSS_M)
        shown = int(n * min(1.0, max(0.0, (t - 0.1) / 1.0)))
        if t > T_ERASE0:
            shown = int(n * (1 - (t - T_ERASE0) / (T_ERASE1 - T_ERASE0)))
        for (a, b) in TRUSS_M[:shown]:
            cv.line(*a, *b, "bp3"); cv.line(a[0] + 1, a[1], b[0] + 1, b[1], "bp3")
        if t < T_ERASE0:
            _dim(cv, BP_X0 - 22, BP_ROAD + 4, BP_ROAD + 4 + TRUSS_D, "25 FT")
    # what was built: an 8 ft solid plate girder (hatched = solid steel)
    if t >= 3.0:
        u = min(1.0, (t - 3.0) / 0.35)
        x1 = BP_X0 + (BP_X1 - BP_X0) * u
        y0, y1 = BP_ROAD + 4, BP_ROAD + 4 + GIRDER_D
        cv.rect(BP_X0, y0, x1, y1, "bp2")
        for x in range(BP_X0 - 40, int(x1), 6):                    # section hatching
            cv.line(max(BP_X0, x), y0 + max(0, BP_X0 - x), min(x1 - 1, x + (y1 - y0)), y0 + min(y1 - y0, x1 - 1 - x), "bp1")
        for x in range(BP_X0, int(x1), 26):                         # stiffeners
            cv.line(x, y0, x, y1, "bp3")
        cv.line(BP_X0, y0, x1, y0, "bp3"); cv.line(BP_X0, y1, x1, y1, "bp3"); cv.line(BP_X0, y0, BP_X0, y1, "bp3")
        if u >= 1:
            cv.line(BP_X1, y0, BP_X1, y1, "bp3")
            _dim(cv, BP_X0 - 22, y0, y1, "8 FT")
    # the stamp: red, double-bordered, slammed down on the beat (one oversized frame first)
    if 2.4 <= t < 3.0:
        s = "TOO EXPENSIVE"
        sc = 3 if t < 2.4 + 1 / 15 else 2
        w, h = text_width(s, sc) + 14, 7 * sc + 12
        x0, y0 = (W - w) // 2, 262 - h // 2
        cv.line(BP_X0, BP_ROAD + 6, BP_X1, BP_ROAD + TRUSS_D, "fr0"); cv.line(BP_X0, BP_ROAD + TRUSS_D, BP_X1, BP_ROAD + 6, "fr0")
        cv.rect(x0, y0, x0 + w, y0 + h, "bp0")
        for k in (0, 1, 4, 5):
            cv.rect(x0 + k, y0 + k, x0 + w - k, y0 + k + 1, "fr0"); cv.rect(x0 + k, y0 + h - k - 1, x0 + w - k, y0 + h - k, "fr0")
            cv.rect(x0 + k, y0 + k, x0 + k + 1, y0 + h - k, "fr0"); cv.rect(x0 + w - k - 1, y0 + k, x0 + w - k, y0 + h - k, "fr0")
        cv.text(x0 + 7, y0 + 6, s, "fr1", sc)
    return cv


BP_PTS = {"truss_top": (70, BP_ROAD + 6), "truss_bot": (175, BP_ROAD + 4 + TRUSS_D), "girder": (70, BP_ROAD + 10),
          "girder_bot": (175, BP_ROAD + 4 + GIRDER_D), "girder_mid": (215, BP_ROAD + 4 + GIRDER_D)}


# ------------------------------------------------------------------ Galloping Gertie: a calm summer day, and it bounces
def gertie_state(t):
    return BR.State(t=t, storm=False, lift_amp=3.2, lift_phase=2 * math.pi * t / (2 * 0.6) + 0.4, car_z=40 + 24 * t)


def gertie(t):
    st = gertie_state(t)
    cv, P = BR.draw(st)
    return cv, st, P


# ------------------------------------------------------------------ myth-buster card
def myth(t):
    cv = Canvas(W, H)
    A.bands(cv, 0, H, ["sk0", "sk1", "sk1", "sk0"], seam=4)
    for y in range(40, H, 8):                                       # a faint scanline grid, like a title card
        cv.line(0, y, W, y, "cl0")
    if t >= 1.8:                                                   # the deck, each swing bigger than the last
        tt = t - 1.8
        amp = math.radians(4 + 14 * min(1.0, tt / 2.2))
        ang = amp * math.sin(2 * math.pi * tt / 1.2)
        S3.solid_section(cv, 150, 300, ang, 52, 22)
        cv.rect(0, 100, W, 228, "sk1")                              # keep the hangers off the text block
        for y in range(104, 228, 8):
            cv.line(0, y, W, y, "cl0")
    if t >= 0.1:
        cv.rect(30, 104, 30 + text_width("MYTH:", 2) + 16, 125, "fr0")                     # a red tab for the myth
        cv.text(38, 108, "MYTH:", "bs5", 2)
    s = "IT WAS RESONANCE"
    n = len(s) if t >= 1.0 else max(0, int((t - 0.2) / 0.05) + 1) if t >= 0.2 else 0
    cv.text(40, 130, s[:n], "bs4", 2, outline="sk0")
    if t >= 1.2:                                                   # struck out, hard
        x1 = 40 + text_width(s, 2)
        cv.rect(34, 136, x1 + 6, 139, "fr0"); cv.rect(34, 136, x1 + 6, 137, "fr1")
    if t >= 1.8:
        cv.text(40, 168, "REAL ANSWER:", "ln", 1, outline="sk0")
        sc = 4 if t < 1.8 + 1 / 15 else 3
        cv.rect(30, 178, 30 + text_width("FLUTTER", 3) + 22, 178 + 7 * sc + 10, "ln")      # a yellow bar: the answer
        cv.rect(30, 178 + 7 * sc + 10, 30 + text_width("FLUTTER", 3) + 22, 178 + 7 * sc + 12, "vo3")
        cv.text(40, 183, "FLUTTER", "sk0", sc)
    s2 = "THE TWIST FEEDS ITSELF"
    if t >= 2.1:
        n2 = min(len(s2), int((t - 2.1) / 0.05) + 1)
        cv.text(40, 220, s2[:n2], "bs5", 1, outline="sk0")
    return cv


# ------------------------------------------------------------------ aftermath: the gap
def wreck_state(t):
    st = BR.State(t=t, storm=True)
    g0, g1 = BR.T1 + 10, BR.T2 - 10
    st.gap = (g0, g1)
    st.piece = lambda z: (0.0, 0.0, True, 0) if g0 <= z <= g1 else None
    st.hanger = lambda z, side: 3.0 + t if g0 <= z <= g1 else None
    st.cable_rise = 9.0
    st.twist_deg = 3.0 * math.exp(-t)
    st.twist_phase = t * 4
    return st


def wreck(t):
    st = wreck_state(t)
    cv, P = BR.draw(st)
    return cv, st, P


# ------------------------------------------------------------------ the film: a strip of sepia frames and the camera
_THUMBS = None


def _sepia_lut():
    lum = RGB.astype(float) @ np.array([0.299, 0.587, 0.114])
    ramp = [C[k] for k in ("sp0", "sp1", "sp2", "sp3", "sp4")]
    return np.array([ramp[min(4, max(0, int((l - 20) / 170 * 5)))] for l in lum], np.uint8)


def thumbs(make_frame):
    """Four moments of the hook, shrunk 3x and toned sepia (cached)."""
    global _THUMBS
    if _THUMBS is None:
        lut = _sepia_lut()
        _THUMBS = [lut[make_frame(tt)[::3, ::3]] for tt in (0.25, 0.85, 1.45, 2.05)]
    return _THUMBS


def film(t, make_frame):
    cv = Canvas(W, H)
    A.bands(cv, 0, H, ["sk0", "sk1", "cl1", "sk1", "sk0"], seam=4)
    th = thumbs(make_frame)
    fw, fh = th[0].shape[1], th[0].shape[0]                        # 90 x 160
    x0 = 22
    sx0, sx1 = x0 - 12, x0 + fw + 12
    pitch = fh + 10
    off = (t * 70) % pitch
    cv.rect(sx0, 0, sx1, H, "sp0")
    for k in range(-1, H // pitch + 2):
        y = int(k * pitch + off) - pitch // 2
        for yy in range(y + 4, y + pitch - 4, 12):                 # sprocket holes on both edges
            cv.rect(sx0 + 3, yy, sx0 + 8, yy + 6, "sk0"); cv.rect(sx1 - 8, yy, sx1 - 3, yy + 6, "sk0")
        img = th[(k - int(t * 70 // pitch)) % len(th)]
        ys, ye = max(0, y), min(H, y + fh)
        if ye > ys:
            cv.a[ys:ye, x0:x0 + fw] = img[ys - y:ye - y]
            cv.rect(x0 - 1, y - 1, x0 + fw + 1, y, "sp1"); cv.rect(x0 - 1, y + fh, x0 + fw + 1, y + fh + 1, "sp1")
    if int(t * 15) % 5 == 0:                                       # film flicker: a scratch now and then
        xs = random.Random(int(t * 15)).uniform(x0 + 5, x0 + fw - 5)
        cv.line(xs, 0, xs + 3, H, "sp4")
    # the 16mm camera, upper right, aimed at the strip
    cx, cy = 190, 236
    for rx in (-15, 15):                                           # two film reels on top
        cv.disc(cx + rx, cy - 32, 16, "bs1"); cv.disc(cx + rx, cy - 32, 14, "bs2")
        ang = t * 9 * (1 if rx < 0 else 1.2)
        for k in range(3):
            a = ang + k * 2.09
            cv.disc(cx + rx + 7 * math.cos(a), cy - 32 + 7 * math.sin(a), 3, "bs1")
        cv.disc(cx + rx, cy - 32, 2, "bs4")
    body = [(cx - 32, cy - 17), (cx + 32, cy - 17), (cx + 32, cy + 22), (cx - 32, cy + 22)]
    A.outline_poly(cv, body, "bs2", "bs0")
    cv.line(cx - 31, cy - 16, cx + 31, cy - 16, "bs4")
    cv.rect(cx - 52, cy - 6, cx - 32, cy + 10, "bs1")
    A.outline_poly(cv, [(cx - 58, cy - 10), (cx - 50, cy - 10), (cx - 50, cy + 14), (cx - 58, cy + 14)], "bs3", "bs0")
    cv.rect(cx - 57, cy - 6, cx - 52, cy + 10, "ai1")               # lens glint
    cv.rect(cx + 8, cy - 9, cx + 26, cy + 4, "bs1"); cv.text(cx + 11, cy - 6, "16", "bs4")
    if int(t * 4) % 2 == 0:
        cv.disc(cx + 23, cy + 14, 3, "fr0")                        # recording
    return cv


FILM_PTS = {"camera": (180, 218), "strip": (70, 300)}


# ------------------------------------------------------------------ today: the wreck as a reef, about 180 ft down
_UP = None


def reef(t):
    global _UP
    if _UP is None:
        _UP = np.arange(256, dtype=np.uint8)
        for a, b in (("se0", "se1"), ("se1", "se2"), ("se2", "se3"), ("se3", "se4"), ("se4", "se5")):
            _UP[C[a]] = C[b]
    cv = Canvas(W, H)
    A.bands(cv, 0, H, ["se4", "se3", "se2", "se1", "se0", "se0"], seam=4)
    for k in range(5):                                             # light shafts swaying down from the surface
        xc = 30 + k * 55 + 10 * math.sin(t * 0.8 + k)
        for y in range(0, 330):
            w_ = 6 + y * 0.06
            x = xc + y * 0.35
            lvl = max(0, 6 - y // 55)
            xs = np.arange(int(x - w_), int(x + w_))
            xs = xs[(xs >= 0) & (xs < W)]
            m = BAYER[y % 4][xs % 4] < lvl
            row = cv.a[y]
            row[xs[m]] = _UP[row[xs[m]]]
    for x in range(0, W, 3):                                       # surface ripple caustics
        cv.px(x, 6 + 3 * math.sin(x * 0.11 + t * 2.4), "se5")
    # seabed
    bed = [(x, 404 + 6 * math.sin(x * 0.04) + 3 * math.sin(x * 0.13)) for x in range(-10, W + 20, 10)]
    cv.poly(bed + [(W + 10, H), (-10, H)], "rk1")
    for i in range(len(bed) - 1):
        cv.line(*bed[i], *bed[i + 1], "rk2")
    A.bands(cv, 440, H, ["rk1", "rk0"], seam=4)
    A.rocks(cv, -10, 280, 470, 77, 14)
    # the wreck: two broken deck slabs lying askew, girder sides crusted with growth
    for (x0, y0, x1, y1, d) in ((8, 384, 152, 350, 18), (126, 406, 264, 366, 16)):
        top = [(x0, y0), (x1, y1), (x1 + 10, y1 - 9), (x0 + 10, y0 - 9)]
        side = [(x0, y0), (x1, y1), (x1, y1 + d), (x0, y0 + d)]
        A.outline_poly(cv, side, "bg1", "bg0")
        for k in range(1, 7):                                      # stiffeners
            u = k / 7
            p = (x0 + (x1 - x0) * u, y0 + (y1 - y0) * u)
            cv.line(p[0], p[1] + 1, p[0], p[1] + d - 1, "bg0")
        A.outline_poly(cv, top, "cc1", "cc0")
        rr = random.Random(x0)
        for _ in range(80):                                        # encrusting growth
            u, v = rr.random(), rr.random()
            cv.px(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + v * d, rr.choice(("lf2", "lf3", "sp3", "bg2")))
        for jx in range(8):                                        # jagged torn end
            cv.line(x1 + (2 * jx) % 5, y1 + jx * 2, x1 + 4 + (jx * 3) % 5, y1 + jx * 2, "bg0")
    # kelp, then plumose anemones (white and orange) on the slabs, swaying
    rr = random.Random(9)
    for k in range(6):
        x = 18 + k * 47 + rr.uniform(-8, 8)
        for s in range(26):
            y = 410 - s * 5
            dx = 5 * math.sin(t * 1.6 + s * 0.35 + k)
            cv.line(x + dx, y, x + dx + 2, y - 5, "lf2" if s % 3 else "lf3")
    for k in range(22):
        if k % 2:
            x = rr.uniform(14, 150); base = 384 + (350 - 384) * (x - 8) / 144 - 9 * rr.random()
        else:
            x = rr.uniform(130, 262); base = 406 + (366 - 406) * (x - 126) / 138 - 9 * rr.random()
        h = rr.uniform(7, 15)
        sw = 2 * math.sin(t * 2 + k)
        col, hi, stalk = (("sp4", "bs5", "sp3") if k % 3 else ("vo2", "vo3", "vo1"))
        cv.line(x, base, x + sw, base - h, stalk)
        cv.disc(x + sw, base - h - 2, 3.5, col); cv.px(x + sw + 1, base - h - 4, hi)
    # a school of fish circling, and rockfish
    for i in range(30):
        ph = t * 0.6 + i * 0.21
        x = 135 + 85 * math.cos(ph) + 8 * math.sin(i * 2.3)
        y = 250 + 28 * math.sin(ph * 1.3) + 6 * math.cos(i * 1.7)
        d = -1 if math.sin(ph) > 0 else 1
        cv.line(x - 2 * d, y, x + 4 * d, y, "ai1"); cv.px(x + 4 * d, y - 1, "ai2"); cv.px(x - 3 * d, y - 1, "ai0"); cv.px(x - 3 * d, y + 1, "ai0")
    for i in range(3):
        d = 1 if i % 2 else -1
        x = (60 + i * 80 + t * 12 * d) % 290 - 10
        y = 318 + i * 12
        cv.rect(x - 5, y - 3, x + 6, y + 3, "vo2"); cv.rect(x - 4, y - 4, x + 4, y - 3, "vo1"); cv.rect(x - 4, y + 2, x + 5, y + 3, "vo1")
        cv.px(x + 4 * d, y - 1, "sk0"); cv.line(x - 6 * d, y - 4, x - 6 * d, y + 4, "vo1")
    br = random.Random(3)
    for _ in range(18):                                            # bubbles rising
        x0, ph = br.uniform(20, 250), br.uniform(0, 6)
        y = 400 - ((t * 40 + ph * 60) % 400)
        cv.px(x0 + 2 * math.sin(y * 0.1), y, "se5")
    return cv


REEF_PTS = {"slab": (80, 362), "anemone": (216, 368), "site": (190, 390)}
