"""film.py - the whole Tacoma Narrows Short, extended cut: 59.6 s, 1080x1920, 30 fps, one mastered soundtrack.

Shots (seconds). The music runs on a 100 BPM grid (one beat = 0.6 s) across the cuts:

  0.0   hook        the 1940 bridge twisting: NOV 7 1940 / 4 MONTHS OLD
  2.4   rewind      VHS rewind: << 1938
  3.0   blueprint   plan: 25 ft truss, $11M -> TOO EXPENSIVE -> built: 8 ft solid girder, $6.4M, much less stiff (extended.py)
  9.0   gertie      July 1940, a calm day, and it bounces: GALLOPING GERTIE, people came to ride it
  15.0  gallop      Nov 7, 10 AM, wind 42 mph
  17.4  cable       the cable band slips in 3 jolts
  19.8  twist       the waves turn into twisting
  21.6  dolly       down the deck, dissolving into the cross-section
  22.8  section     the cross-section (shot7.py)
  31.2  myth        MYTH: IT WAS RESONANCE -> FLUTTER: THE TWIST FEEDS ITSELF
  35.4  fall        hangers snap, 600 ft falls (shot89.py)
  40.4  wreck       the gap: no people died; one dog, Tubby, was lost
  44.0  film        a camera shop owner filmed it; National Film Registry
  48.2  truss       the 1950 fix: open truss, wind passes through, wind-tunnel tested first
  52.4  bridge1950  still in use today
  54.8  reef        the wreck today: 180 ft down, an artificial reef, a protected site; dissolves into frame 0 (loop)

    python3 film.py          # out/tacoma_short.mp4, out/tacoma_short.json (events + label boxes), out/cover.png
"""
import json, math, os, random, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE)); sys.path.insert(0, HERE)
from px import Canvas, RGB, BAYER, C, text_width  # noqa: E402
from storyboard import (label, time_tag, outline, rain, section_bg, solid_section, truss_section,  # noqa: E402
                        angle_arc, W, H, OUT, CAM)
import bridge as BR  # noqa: E402
import shot7  # noqa: E402
import shot89  # noqa: E402
import extended as X  # noqa: E402
import sound as S  # noqa: E402

FPS, DRAW_FPS = 30, 15
BEAT = 0.6
_ORDER = [("hook", 2.4), ("rewind", 0.6), ("blueprint", 6.0), ("gertie", 6.0), ("gallop", 2.4), ("cable", 2.4),
          ("twist", 1.8), ("dolly", 1.2), ("section", shot7.DUR), ("myth", 4.2), ("fall", shot89.DUR), ("wreck", 3.6),
          ("film", 4.2), ("truss", 4.2), ("bridge1950", 2.4), ("reef", 4.8)]
SHOTS, _t = [], 0.0               # name, start, duration
for _n, _d in _ORDER:
    SHOTS.append((_n, round(_t, 4), _d)); _t += _d
DUR = round(_t, 4)                # 59.6 s
START = {n: s for n, s, d in SHOTS}
SHOT_DUR = {n: d for n, s, d in SHOTS}
LETTER = BEAT / 8


# ------------------------------------------------------------------ helpers
def ease(u):
    u = min(1.0, max(0.0, u)); return u * u * (3 - 2 * u)


def dissolve(a, b, u):
    """Ordered-dither cross-dissolve between two indexed frames (no blended colours: stays in palette)."""
    if u <= 0:
        return a
    if u >= 1:
        return b
    th = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
    return np.where(th < u * 16, b, a)


def zoom(a, px_, py_, s):
    """Nearest-neighbour zoom of an indexed frame by s, keeping the point (px_, py_) fixed on screen."""
    if s <= 1.0001:
        return a
    ys = np.clip((py_ + (np.arange(H) - py_) / s).astype(int), 0, H - 1)
    xs = np.clip((px_ + (np.arange(W) - px_) / s).astype(int), 0, W - 1)
    return a[ys][:, xs]


def typed(cv, t, t0, t1, s, x, y, tx, ty, boxes, lt=None):
    lt = lt or LETTER
    if not (t0 <= t < t1):
        return
    n = min(len(s), int((t - t0 - 0.06) / lt) + 1) if t - t0 >= 0.06 else 0
    if t1 - t < 3 / DRAW_FPS and int(t * DRAW_FPS) % 2:
        return
    label(cv, x, y, s, int(tx), int(ty), typed=n if n < len(s) else None)
    boxes.append((x - 2, y - 2, x + text_width(s) + 2, y + 9))


def letters(t0, s, lt=None):
    lt = lt or LETTER
    return [(t0 + 0.06 + i * lt, i) for i, ch in enumerate(s) if ch != " "]


def right(s):
    return W - 16 - text_width(s)


# ------------------------------------------------------------------ shot 1: hook
PH0 = math.acos(0.25)                         # frame 0: the deck 10 degrees over, heading for the full swing


def hook_state(t):
    return BR.State(t=t, twist_deg=40.0, twist_phase=PH0 + 2 * math.pi * t / (2 * BEAT))


def hook_extremes():
    """Times in the hook when the twist reaches an extreme (phase = k*pi): one steel groan each."""
    out, k = [], 1
    while True:
        t = (k * math.pi - PH0) / (2 * math.pi) * 2 * BEAT
        if t >= 2.4:
            return out
        out.append(t); k += 1


def f_hook(t, boxes):
    st = hook_state(t)
    cv, P = BR.draw(st)
    time_tag(cv, "NOV 7 1940")
    ex, ey, _ = BR.edge(st, 215, -1)
    s = "4 MONTHS OLD"
    label(cv, right(s), 100, s, *map(int, P(ex, ey, 215)))     # on screen from frame 0 (the cover)
    boxes.append((right(s) - 2, 98, W - 14, 109))
    return cv.a


# ------------------------------------------------------------------ shot 2: rewind
def f_rewind(t, boxes):
    """The hook running backwards at 4x, with VHS tracking wobble, a rolling noise bar and a cool shift."""
    src = 2.4 - t * 4.0
    a = f_hook(max(0.0, src), []).copy()
    rnd = random.Random(int(t * DRAW_FPS))
    for y in range(0, H, 4):                                   # tracking wobble on every 4th row
        a[y] = np.roll(a[y], 3 if (y // 4 + int(t * 30)) % 2 else -2)
    band = int((t * 900) % (H + 40)) - 20                      # a rolling noise bar
    for y in range(max(0, band), min(H, band + 10)):
        row = a[y]
        idx = [rnd.randrange(W) for _ in range(90)]
        row[idx] = C["white"]
    cool = {C[k]: C[v] for k, v in
            (("vx0", "sea1"), ("vx1", "sea2"), ("vx2", "sea3"), ("gr2", "sea2"), ("gr3", "sea3"), ("spark", "air1"), ("yellow", "air1"), ("ld1", "sea1"))}
    if int(t * DRAW_FPS) % 3 == 0:                             # 2-frame palette shift
        lut = np.arange(256, dtype=np.uint8)
        for k, v in cool.items():
            lut[k] = v
        a = lut[a]
    cv = Canvas(W, H); cv.a = a
    cv.rect(14, 60, 16 + text_width("NOV 7 1940") + 3, 71, "sky0")      # clear the hook's own tag underneath
    time_tag(cv, "<< 1938")
    return cv.a


# ------------------------------------------------------------------ shot 3: galloping waves
def gallop_state(t):
    c = CAM
    return BR.State(t=3.0 + t, cam=(c[0], c[1], c[2] * (1 + 0.05 * t / 2.4)), lift_amp=4.0,
                    lift_phase=2 * math.pi * t / (2 * BEAT) + 1.0, car_z=55 + 22 * t)


def f_gallop(t, boxes):
    st = gallop_state(t)
    cv, P = BR.draw(st)
    rnd = random.Random(5)
    yh = int(P(0, 45.0, 5000)[1])
    for _ in range(26):                                        # gusts streaking across the sky
        x0, y, L = rnd.uniform(0, W + 60), rnd.uniform(20, yh - 6), rnd.uniform(14, 30)
        x = (x0 + 260 * t) % (W + 60) - 40
        cv.line(x, y, x + L, y, "air1"); cv.line(x + L * 0.6, y, x + L, y, "air2")
    time_tag(cv, "NOV 7, 10 AM")
    s = "WIND 42 MPH"
    typed(cv, t, 0.3, 9, s, right(s), 100, 190, min(yh - 20, 150), boxes)
    return cv.a


# ------------------------------------------------------------------ shot 4: the cable band slips
JOLTS = [0.6, 1.2, 1.8]                                         # on the beats


def cable_frame(t):
    cv = Canvas(W, H)
    S3.section_bg(cv, 5.4 + t, seed=8)
    cv.poly([(-5, 372), (W + 5, 352), (W + 5, 358), (-5, 379)], "bs1")       # the deck far below, in silhouette
    cv.rect(210, 250, 222, 392, "bs1"); cv.rect(232, 250, 244, 392, "bs1")
    a = math.radians(16); ux, uy = math.cos(a), math.sin(a); nx, ny = -uy, ux
    c0 = (-30, 170)
    def on(s_, n_): return (c0[0] + ux * s_ + nx * n_, c0[1] + uy * s_ + ny * n_)
    R = 38
    for n0, n1, col in [(-R, -R + 3, "st0"), (-R + 3, -R + 10, "st3"), (-R + 10, -R + 17, "st4"), (-R + 17, -6, "st3"),
                        (-6, 12, "st2"), (12, 28, "st1"), (28, R, "st0")]:
        cv.poly([on(0, n0), on(400, n0), on(400, n1), on(0, n1)], col)
    for s_ in range(0, 400, 7):
        cv.line(*on(s_, -R + 4), *on(s_ + 16, R - 4), "st1")
        cv.line(*on(s_ + 1, -R + 10), *on(s_ + 5, -R + 17), "st4")
    done = [j for j in JOLTS if t >= j]
    bs = 120 + 22 * len(done)
    if done and t - done[-1] < 0.1:                             # the slide itself takes 3 frames
        bs -= 22 * (1 - ease((t - done[-1]) / 0.1))
    # scrape marks behind the band, growing with each jolt
    for n_ in range(-R + 6, R - 4, 6):
        if done:
            cv.line(*on(120 - 6, n_), *on(bs - 14, n_), "white" if n_ < 0 else "st4")
    # the hanger: jerks after each jolt, then settles
    sway = sum(6 * math.exp(-(t - j) * 4) * math.sin((t - j) * 18) for j in done)
    for dn in (-6, 6):
        top = on(bs + dn, R)
        bot = (top[0] + sway, 380)
        cv.line(top[0] - 2, top[1], bot[0] - 2, bot[1], "st4"); cv.line(top[0] + 2, top[1], bot[0] + 2, bot[1], "st0")
        for k in (-1, 0, 1):
            cv.line(top[0] + k, top[1], bot[0] + k, bot[1], "st2")
    q = [on(bs - 13, -R - 7), on(bs + 13, -R - 7), on(bs + 13, R + 7), on(bs - 13, R + 7)]
    cv.poly(q, "st3"); outline(cv, q, "st0")
    cv.poly([on(bs - 12, -R - 6), on(bs - 6, -R - 6), on(bs - 6, R + 6), on(bs - 12, R + 6)], "st4")
    for n_ in (-R - 10, R + 10):
        b = on(bs, n_)
        cv.rect(b[0] - 5, b[1] - 4, b[0] + 5, b[1] + 4, "st0"); cv.rect(b[0] - 3, b[1] - 2, b[0] + 3, b[1] + 2, "st3")
        cv.px(b[0] - 2, b[1] - 1, "white")
    for j in done:                                              # sparks off the band at each jolt
        age = t - j
        if age < 0.35:
            e = on(bs + 14, -R)
            srnd = random.Random(int(j * 10))
            for _ in range(90):
                ang = srnd.uniform(-2.9, 0.2); r = srnd.uniform(3, 60) * (0.3 + age * 2)
                x, y = e[0] + math.cos(ang) * r, e[1] + math.sin(ang) * r + 60 * age * age
                cv.rect(x, y, x + 2, y + 2, srnd.choice(("spark", "spark", "white", "vx2", "vx1")))
            if age < 0.07:
                cv.rect(e[0] - 6, e[1] - 6, e[0] + 7, e[1] + 7, "white")
    rr = random.Random(12)
    for _ in range(120):
        x0, y0, L = rr.uniform(-60, W), rr.uniform(0, H), rr.choice((4, 5, 7))
        y = (y0 + 420 * t) % (H + 20) - 10; x = (x0 + 290 * t) % (W + 60) - 60
        cv.line(x, y, x + L * 0.7, y + L, "sky3")
    return cv, on, bs, R


def cable_point():
    st = gallop_state(2.4)
    _, P = BR.draw(st)
    return P(BR.B, BR.cable_y(st, 150), 150)


CABLE_PT = None


def f_cable(t, boxes):
    global CABLE_PT
    cv, on, bs, R = cable_frame(t)
    time_tag(cv, "10 AM")
    s = "CABLE BAND SLIPS"
    lx, ly = on(bs, -R - 8)
    typed(cv, t, 0.3, 9, s, right(s), 100, lx, ly, boxes)
    a = cv.a
    if t < 0.3:                                                # fast zoom from the wide view into the clamp
        if CABLE_PT is None:
            CABLE_PT = cable_point()
        src = f_gallop(2.4, [])
        u = ease(t / 0.3)
        z = zoom(src, CABLE_PT[0], CABLE_PT[1], 1 + 5 * u)
        a = dissolve(z, a, ease((t - 0.12) / 0.18))
    return a


# ------------------------------------------------------------------ shot 5: the waves turn into twisting
def twist_state(t):
    u = ease(t / 1.6)
    return BR.State(t=7.8 + t, lift_amp=4.0 * (1 - u), lift_phase=2 * math.pi * (2.4 + t) / (2 * BEAT) + 1.0,
                    twist_deg=30.0 * u, twist_phase=2 * math.pi * t / (2 * BEAT) + math.pi)


def f_twist(t, boxes):
    st = twist_state(t)
    cv, P = BR.draw(st)
    time_tag(cv, ">> MINUTES" if t > 2 / DRAW_FPS else "")
    s = "NOW IT TWISTS"
    ex, ey, _ = BR.edge(st, 215, -1)
    typed(cv, t, 0.3, 9, s, right(s), 100, *P(ex, ey, 215), boxes)
    a = cv.a
    if t < 0.25:                                                # out of the close-up
        a = dissolve(f_cable(2.4, []), a, ease(t / 0.25))
    return a


# ------------------------------------------------------------------ shot 6: dolly down the deck into the section
DOLLY_END = ((0.0, 2.0, 30.0), (0.0, -0.5, 80.0), 150.0)


def f_dolly(t, boxes):
    u = ease(t / 1.05)
    c = tuple(tuple(CAM[i][k] + (DOLLY_END[i][k] - CAM[i][k]) * u for k in range(3)) for i in range(2))
    st = twist_state(1.8 + t)
    st.t = 9.6 + t
    st.cam = (c[0], c[1], CAM[2] + (DOLLY_END[2] - CAM[2]) * u)
    cv, P = BR.draw(st)
    time_tag(cv, ">> MINUTES")
    a = cv.a
    if t > 0.85:
        a = dissolve(a, shot7.frame(0.0, PARTS).a, ease((t - 0.85) / 0.35))
    return a


# ------------------------------------------------------------------ shot 10: the open truss
TR_CX, TR_CY, TR_HW = 116, 262, 90
import section3 as S3  # noqa: E402


class Through:
    def __init__(self, n=170, seed=4):
        rnd = random.Random(seed)
        lanes = list(range(200, 356, 9))
        self.p = [(rnd.uniform(-20, W), rnd.choice(lanes), rnd.uniform(95, 140), rnd.choice((4, 6, 7, 9))) for _ in range(n)]
        self.lanes = lanes

    def draw(self, cv, t, box):
        x0, x1, y0, y1 = box
        for lane0, lane, v, L in self.p:
            x = (lane0 + v * t) % (W + 40) - 20
            jit = 1 if (x0 < x < x1 and y0 < lane < y1 and int(x / 23) % 2) else 0   # barely nudged by the members
            col = "air2" if v > 128 else "air1" if v > 108 else "air0"
            for k in range(L):
                cv.px(x - k, lane + jit, "white" if k == 0 and col == "air2" else col if k < 3 else "air0")
                cv.px(x - k, lane + jit + 1, "air0" if k else col)


THROUGH = Through()


def truss_frame(t, morph):
    cv = Canvas(W, H)
    S3.section_bg(cv, 27.2 + t)
    box = (TR_CX - TR_HW - 6, TR_CX + TR_HW + 6, TR_CY - 8, TR_CY + 66)
    THROUGH.draw(cv, t, box)
    ang = math.radians(0.6) * math.sin(t * 3)
    if morph < 1:
        solid = Canvas(W, H); solid.a = cv.a.copy()
        S3.solid_section(solid, TR_CX, TR_CY, ang, TR_HW)
        S3.truss_section(cv, TR_CX, TR_CY, TR_HW, 64, ang)
        a = dissolve(solid.a, cv.a, morph)
        cv.a = a
    else:
        S3.truss_section(cv, TR_CX, TR_CY, TR_HW, 64, ang)
    angle_arc(cv, TR_CX, TR_CY, ang)
    return cv, box


def f_truss(t, boxes):
    cv, box = truss_frame(t, ease((t - 0.35) / 0.5))
    time_tag(cv, ">> 10 YEARS LATER" if t > 2 / DRAW_FPS else "")
    s1, s2 = "OPEN TRUSS", "WIND PASSES THROUGH"
    typed(cv, t, 0.6, 9, s1, 16, 92, TR_CX - 40, TR_CY + 40, boxes)
    typed(cv, t, 1.2, 9, s2, right(s2), 120, TR_CX + 40, TR_CY + 33, boxes)
    draw_labels(cv, "truss", t, boxes, {"chord": (TR_CX - 20, TR_CY + 64)})
    a = cv.a
    if t < 0.3:
        a = dissolve(f_film(SHOT_DUR["film"] - 1 / DRAW_FPS, []), a, ease(t / 0.3))
    return a


# ------------------------------------------------------------------ the 1950 bridge (still carrying traffic today)
LOOP_FRAMES = 10


def f_1950(t, boxes):
    u = ease(t / 1.4)
    c = CAM
    st = BR.State(t=27.2 + t, cam=(c[0], c[1], c[2] * (1.35 - 0.35 * u)), truss=True, storm=False)
    cv, P = BR.draw(st)
    time_tag(cv, "1950")
    ex, ey, _ = BR.edge(st, 215, -1)
    draw_labels(cv, "bridge1950", t, boxes, {"deck": P(ex, ey, 215)})
    a = cv.a
    if t < 0.3:
        a = dissolve(f_truss(SHOT_DUR["truss"] - 1 / DRAW_FPS, []), a, ease(t / 0.3))
    return a


PARTS = shot7.Particles()


def f_section(t, boxes):
    return shot7.frame(t, PARTS).a


def f_fall(t, boxes):
    cv, b = shot89.frame(t)
    boxes += b
    return cv.a


# ------------------------------------------------------------------ the knowledge beats (extended.py draws them)
LETTER2 = BEAT / 12                     # a faster typing speed for the longer sentences (a triplet 32nd)
LABELS2 = [  # shot, start, end, text, align, y, target key
    ("blueprint", 0.3, 2.4, "PLAN: 25 FT DEEP TRUSS", "L", 92, "truss_top"),
    ("blueprint", 1.2, 2.4, "COST: $11 MILLION", "L", 120, "truss_bot"),
    ("blueprint", 3.4, 9.0, "BUILT: 8 FT SOLID GIRDER", "L", 92, "girder"),
    ("blueprint", 3.9, 9.0, "COST: $6.4 MILLION", "L", 120, "girder_bot"),
    ("blueprint", 4.6, 9.0, "MUCH LESS STIFF", "L", 300, "girder_mid"),
    ("gertie", 0.3, 9.0, "IT BOUNCED IN LIGHT WIND", "R", 92, "wave"),
    ("gertie", 1.8, 9.0, "NICKNAME: GALLOPING GERTIE", "L", 120, "deck"),
    ("gertie", 3.4, 9.0, "PEOPLE CAME JUST TO RIDE IT", "L", 148, "car"),
    ("wreck", 0.3, 9.0, "NO PEOPLE DIED", "R", 92, "gap"),
    ("wreck", 1.3, 9.0, "ONE DOG, TUBBY, WAS LOST", "R", 120, "water"),
    ("film", 0.3, 9.0, "FILMED BY A CAMERA SHOP OWNER", "R", 92, "camera"),
    ("film", 1.9, 9.0, "NOW IN THE NATIONAL FILM REGISTRY", "R", 120, "strip"),
    ("truss", 2.5, 9.0, "WIND-TUNNEL TESTED FIRST", "L", 345, "chord"),
    ("bridge1950", 0.3, 9.0, "STILL IN USE TODAY", "R", 100, "deck"),
    ("reef", 0.4, 9.0, "WRECK: 180 FT DOWN", "R", 92, "slab"),
    ("reef", 1.4, 9.0, "NOW AN ARTIFICIAL REEF", "L", 120, "anemone"),
    ("reef", 2.6, 9.0, "PROTECTED HISTORIC SITE", "L", 148, "site"),
]


def draw_labels(cv, shot, t, boxes, pts):
    for sh, t0, t1, s, al, y, key in LABELS2:
        if sh != shot:
            continue
        x = 16 if al == "L" else right(s)
        tx, ty = pts[key]
        typed(cv, t, t0, min(t1, SHOT_DUR[shot] + 1), s, x, y, tx, ty, boxes, LETTER2)


def f_blueprint(t, boxes):
    cv = X.blueprint(t)
    time_tag(cv, "1938")
    draw_labels(cv, "blueprint", t, boxes, X.BP_PTS)
    a = cv.a
    if t < 0.2:
        a = dissolve(f_hook(0.0, []), a, ease(t / 0.2))
    return a


def f_gertie(t, boxes):
    cv, st, P = X.gertie(t)
    time_tag(cv, "JULY 1940")
    ex, ey, _ = BR.edge(st, 215, -1)
    dx, dy, _ = BR.edge(st, 120, -1)
    cx, cy, _ = BR.edge(st, st.car_z, 0)
    draw_labels(cv, "gertie", t, boxes, {"wave": P(ex, ey, 215), "deck": P(dx, dy, 120), "car": P(cx, cy + 2, st.car_z)})
    a = cv.a
    if t < 0.3:
        a = dissolve(f_blueprint(SHOT_DUR["blueprint"] - 1 / DRAW_FPS, []), a, ease(t / 0.3))
    return a


def f_myth(t, boxes):
    cv = X.myth(t)
    boxes.append((34, 104, 40 + text_width("IT WAS RESONANCE", 2) + 6, 226))
    return cv.a


def f_wreck(t, boxes):
    cv, st, P = X.wreck(t)
    time_tag(cv, ">> MINUTES LATER" if t > 2 / DRAW_FPS else "")
    gx, gy, _ = BR.edge(st, 150, 0)
    draw_labels(cv, "wreck", t, boxes, {"gap": P(gx, gy, 150), "water": P(0, BR.WATER, 150)})
    a = cv.a
    if t < 0.3:
        a = dissolve(shot89.frame(shot89.DUR - 1 / DRAW_FPS)[0].a, a, ease(t / 0.3))
    return a


def _hook_plain(tt):
    return f_hook(tt, [])


def f_film(t, boxes):
    cv = X.film(t, _hook_plain)
    draw_labels(cv, "film", t, boxes, X.FILM_PTS)
    return cv.a


def f_reef(t, boxes):
    cv = X.reef(t)
    time_tag(cv, "TODAY")
    draw_labels(cv, "reef", t, boxes, X.REEF_PTS)
    a = cv.a
    if t < 0.4:
        a = dissolve(f_1950(SHOT_DUR["bridge1950"] - 1 / DRAW_FPS, []), a, ease(t / 0.4))
    end = SHOT_DUR["reef"] - LOOP_FRAMES / FPS
    if t >= end:                                               # back to the storm: frame 0
        a = dissolve(a, f_hook(0.0, []), (t - end) / (LOOP_FRAMES / FPS))
    return a


FUNCS = {"hook": f_hook, "rewind": f_rewind, "blueprint": f_blueprint, "gertie": f_gertie, "gallop": f_gallop,
         "cable": f_cable, "twist": f_twist, "dolly": f_dolly, "section": f_section, "myth": f_myth, "fall": f_fall,
         "wreck": f_wreck, "film": f_film, "truss": f_truss, "bridge1950": f_1950, "reef": f_reef}


def film_frame(T, boxes):
    for name, s, d in SHOTS:
        if s <= T < s + d or name == SHOTS[-1][0]:
            return FUNCS[name](min(T - s, d - 1e-6), boxes), name


# ------------------------------------------------------------------ the score
def note_seq(mix, t0, seq, fn, **kw):
    t = t0
    for m, l in seq:
        if m:
            mix.add("music", t, fn(m, l * BEAT / 2 * 0.92), **kw)
        t += l * BEAT / 2


def score(mix, ev):
    Dm, Bb, Gm, A = [50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]
    F_, Cc, D, G = [53, 57, 60], [48, 52, 55], [50, 54, 57], [43, 47, 50]
    q8, q16 = BEAT / 2, BEAT / 4
    # hook (0-2.4): the storm theme. Bass 8ths on D, pad, kick on 1 and 3, the motif.
    for b in range(4):
        tb = b * BEAT
        for e in range(2):
            mix.add("music", tb + e * q8, S.bass(38 - 12 + 12 * (e == 1 and b % 2), q8), gain_db=-7)
        if b % 2 == 0:
            mix.add("music", tb, S.kick(), gain_db=-9)
        for s_ in range(4):
            mix.add("music", tb + s_ * q16, S.arp(Dm[s_ % 3] + 24 + 12 * (s_ == 3), q16 * 0.9, 0.25, 4000), gain_db=-12, pan=0.3 - 0.6 * (s_ % 2), verb=0.25)
    mix.add("music", 0, S.pad([m + 12 for m in Dm], 2.4), gain_db=-12, verb=0.3)
    note_seq(mix, 0, [(74, 2), (77, 1), (76, 1), (74, 2), (69, 2)], S.lead, gain_db=-10, verb=0.3)
    # rewind (2.4-3.0): the rewind effect carries it.
    # blueprint (3.0-9.0): a curious drafting groove, a hard stop for the stamp, then a darker climb to C.
    T0 = START["blueprint"]
    for b, ch in enumerate([Dm, Dm, Bb, Bb]):
        tb = T0 + b * BEAT
        mix.add("music", tb, S.bass(ch[0] - 12, BEAT * 0.6, 0.7), gain_db=-10)
        for e in range(2):
            mix.add("music", tb + e * q8, S.arp(ch[(b + e) % 3] + 24, q8 * 0.5, 0.25, 3200), gain_db=-12, pan=0.3 - 0.6 * e, verb=0.3)
        if b >= 2:
            for s_ in (1, 3):
                mix.add("music", tb + s_ * q16, S.hat(seed=b * 4 + s_), gain_db=-16, pan=0.2)
    mix.add("music", T0, S.pad([m + 12 for m in Dm], 2.3, bright=1100), gain_db=-15, verb=0.3)
    for b, ch in enumerate([Gm, Gm, Bb, Cc, Cc]):          # after the stamp
        tb = T0 + (5 + b) * BEAT
        mix.add("music", tb, S.bass(ch[0] - 12, BEAT * 0.9, 0.9), gain_db=-8)
        if b % 2 == 0:
            mix.add("music", tb, S.kick(), gain_db=-11)
        for s_ in range(4):
            mix.add("music", tb + s_ * q16, S.arp(ch[s_ % 3] + 24, q16 * 0.85, 0.125, 3000 + 300 * b), gain_db=-13, pan=0.3 - 0.6 * (s_ % 2), verb=0.25)
    mix.add("music", T0 + 5 * BEAT, S.pad([m + 12 for m in Gm], 3.0), gain_db=-14, verb=0.3)
    # gertie (9.0-15.0): a bouncy oom-pah in F; the last two beats turn to A for the storm.
    T0 = START["gertie"]
    chords = [F_, F_, Cc, Cc, Dm, Dm, Bb, Bb, A, A]
    for b, ch in enumerate(chords):
        tb = T0 + b * BEAT
        mix.add("music", tb, S.bass(ch[0] - 12, q8 * 0.8, 0.8), gain_db=-7)
        mix.add("music", tb, S.kick(), gain_db=-12 if b < 8 else -9)
        for m in ch:
            mix.add("music", tb + q8, S.arp(m + 12, q8 * 0.45, 0.25, 3000), gain_db=-16, verb=0.2)
        mix.add("music", tb + q8, S.hat(seed=40 + b), gain_db=-14, pan=-0.2)
    note_seq(mix, T0, [(77, 1), (81, 1), (84, 2), (81, 1), (79, 1), (77, 2),
                       (74, 1), (77, 1), (81, 2), (79, 1), (77, 1), (76, 2),
                       (73, 2), (76, 2)], S.lead, gain_db=-11, verb=0.3)
    # the storm day (gallop .. dolly): the 30 s cut's score, moved to its new place.
    O = START["gallop"] - 3.0
    for b in range(8):
        tb = O + 3.0 + b * BEAT
        ch = [Dm, Bb, Gm, A][b // 2]
        mix.add("music", tb, S.bass(ch[0] - 12, BEAT * 0.95, 0.9), gain_db=-8)
        for e in range(2):
            mix.add("music", tb + e * q8, S.arp(ch[(b * 2 + e) % 3] + 24, q8 * 0.9, 0.25, 3500), gain_db=-11, pan=0.25 - 0.5 * e, verb=0.3)
        if b >= 4:
            mix.add("music", tb + q8, S.hat(seed=b), gain_db=-13, pan=0.25)
    for i, ch in enumerate([Dm, Bb, Gm, A]):
        mix.add("music", O + 3.0 + i * 2 * BEAT, S.pad([m + 12 for m in ch], 2 * BEAT + 0.2), gain_db=-13, verb=0.3)
    for b in range(5):
        tb = O + 7.8 + b * BEAT
        mix.add("music", tb, S.kick(), gain_db=-8)
        for e in range(2):
            mix.add("music", tb + e * q8, S.bass(26 + 12 * e, q8 * 0.9), gain_db=-7)
        for s_ in range(4):
            mix.add("music", tb + s_ * q16, S.arp(Dm[s_ % 3] + 36, q16 * 0.8, 0.125, 3000 + 600 * b), gain_db=-15 + b, pan=0.3 - 0.6 * (s_ % 2), verb=0.3)
    mix.add("music", O + 7.8, S.pad([m + 12 for m in Dm], 3.0), gain_db=-13, verb=0.3)
    mix.add("music", O + 9.8, S.riser(1.0), gain_db=-13)
    # myth (7 beats): a ticking pulse, a dead stop on the strike-out, then a build into the collapse.
    T0 = START["myth"]
    for b in (0, 1):
        tb = T0 + b * BEAT
        for e in range(2):
            mix.add("music", tb + e * q8, S.bass(38, q8 * 0.7, 0.7), gain_db=-9)
        for s_ in range(4):
            mix.add("music", tb + s_ * q16, S.hat(seed=60 + b * 4 + s_), gain_db=-15 - 3 * (s_ % 2))
    for b in range(3, 7):
        tb = T0 + b * BEAT
        mix.add("music", tb, S.kick(), gain_db=-10 + (b - 3))
        for e in range(2):
            mix.add("music", tb + e * q8, S.bass(38 + (b >= 5) * 1, q8 * 0.9), gain_db=-7)
        for s_ in range(4):
            mix.add("music", tb + s_ * q16, S.arp(Dm[s_ % 3] + 24 + 12 * (b >= 5), q16 * 0.8, 0.125, 2500 + 800 * (b - 3)), gain_db=-14 + (b - 3), pan=0.3 - 0.6 * (s_ % 2), verb=0.25)
        if b == 6:
            for s_ in range(4):
                mix.add("music", tb + s_ * q16, S.snare(), gain_db=-15 + 2 * s_)
    mix.add("music", T0 + 3 * BEAT, S.pad([m + 12 for m in Dm], 2.4), gain_db=-13, verb=0.3)
    mix.add("music", START["fall"] - 1.2, S.riser(1.2, seed=33), gain_db=-11)
    # wreck (6 beats): quiet. A dark pad, the bass held, two slow high notes.
    T0 = START["wreck"]
    mix.add("music", T0, S.pad([50, 53, 57, 62], 3.6, bright=900), gain_db=-12, verb=0.5)
    mix.add("music", T0, S.bass(26, 3.4, 1.0), gain_db=-11)
    note_seq(mix, T0 + 0.6, [(81, 4), (77, 4)], S.lead, gain_db=-15, verb=0.6)
    # film (7 beats): steadier; Bb - F - Gm - A, leading into the D major of the fix.
    T0 = START["film"]
    for b, ch in enumerate([Bb, Bb, F_, F_, Gm, A, A]):
        tb = T0 + b * BEAT
        mix.add("music", tb, S.bass(ch[0] - 12, BEAT * 0.9, 0.9), gain_db=-9)
        for e in range(2):
            mix.add("music", tb + e * q8, S.arp(ch[(b + e) % 3] + 24, q8 * 0.8, 0.25, 2800), gain_db=-13, pan=0.25 - 0.5 * e, verb=0.35)
    mix.add("music", T0, S.pad([m + 12 for m in Bb], 2.4, bright=1100), gain_db=-14, verb=0.4)
    mix.add("music", T0 + 2.4, S.pad([m + 12 for m in F_], 1.8, bright=1200), gain_db=-14, verb=0.4)
    # truss (7 beats): the resolve to D major. Bright arp, the motif answered upward.
    T0 = START["truss"]
    for b, ch in enumerate([D, D, G, G, D, A, A]):
        tb = T0 + b * BEAT
        mix.add("music", tb, S.bass(ch[0] - 12, BEAT * 0.95, 0.9), gain_db=-8)
        if b % 2 == 0:
            mix.add("music", tb, S.kick(), gain_db=-11)
        for s_ in range(4):
            mix.add("music", tb + s_ * q16, S.arp(ch[s_ % 3] + 24 + 12 * (s_ == 3), q16 * 0.9, 0.25, 6000), gain_db=-11, pan=0.3 - 0.6 * (s_ % 2), verb=0.3)
    mix.add("music", T0, S.pad([62, 66, 69], 4.4), gain_db=-11, verb=0.4)
    note_seq(mix, T0 + 0.3, [(74, 1), (78, 1), (81, 2), (79, 1), (78, 1), (81, 3), (78, 1), (76, 2)], S.lead, gain_db=-9, verb=0.35)
    # 1950 (4 beats): one held D major chord and a last high D.
    T0 = START["bridge1950"]
    mix.add("music", T0, S.pad([62, 66, 69, 74], 2.5, bright=1800), gain_db=-11, verb=0.5)
    mix.add("music", T0, S.bass(38, 2.3, 1.0), gain_db=-10)
    mix.add("music", T0, S.lead(86, 1.6, 0.5, 3000), gain_db=-12, verb=0.6)
    # reef (8 beats): under water - everything soft and low-passed, a slow arp, then the loop.
    T0 = START["reef"]
    mix.add("music", T0, S.pad([50, 54, 57, 62], 4.6, bright=800), gain_db=-11, verb=0.6)
    mix.add("music", T0, S.bass(26, 4.2, 1.0), gain_db=-11)
    for b in range(7):
        for e in range(2):
            m = [62, 66, 69, 74][(b * 2 + e) % 4]
            mix.add("music", T0 + b * BEAT + e * q8, S.arp(m + 12, q8 * 0.8, 0.5, 1400), gain_db=-14, pan=0.3 - 0.6 * e, verb=0.6)
    # the loop: a riser and the storm gust build into frame 0's downbeat
    mix.add("music", DUR - 0.75, S.riser(0.75, seed=37), gain_db=-6)
    mix.add("sfx", DUR - 0.5, S.zoom_whoosh(0.5, True, 238), gain_db=-8)


def scratch(dur=0.12, seed=0):
    """A pencil stroke: band-passed noise with a quick swell."""
    n = S.secs(dur)
    x = S.bp(S.noise(n, seed), 2500, 7500)
    e = np.sin(np.linspace(0, np.pi, n)) ** 0.7
    y = (x * e)[:, None] * np.ones((1, 2))
    return y / (np.abs(y).max() + 1e-9) * 0.5


def buzzer(dur=0.36):
    """The game-show 'wrong' buzz: two detuned low saws, driven."""
    n = S.secs(dur)
    x = S.saw(98, n) + S.saw(103.5, n)
    x = S.sat(S.lp(x, 1800), 2.0) * S.env_adsr(n, 0.005, 0.05, 0.85, 0.06)
    y = x[:, None] * np.ones((1, 2))
    return y / (np.abs(y).max() + 1e-9) * 0.7


def projector(dur, seed=150):
    """16mm projector clatter: a click per frame (18 fps) over a low motor hum."""
    n = S.secs(dur)
    y = np.zeros(n)
    for k in range(int(dur * 18)):
        c = S.hat(0.02, seed=seed + k % 3)
        c = c[:, 0] if c.ndim == 2 else c
        i = S.secs(k / 18)
        j = min(n, i + len(c))
        y[i:j] += c[: j - i] * (0.8 + 0.2 * (k % 2))
    y += 0.05 * S.lp(S.saw(60, n), 300)
    y = S.lp(y, 5000)
    return (y / (np.abs(y).max() + 1e-9) * 0.4)[:, None] * np.ones((1, 2))


def sfx(mix, ev):
    def hit(name, t, x, **kw):
        ev.append((name, t)); mix.add("sfx", t, x, **kw)
    for k, t in enumerate(hook_extremes()):                              # hook: a groan on each extreme
        hit("groan", t - 0.08, S.groan(0.62, 31 + k % 2, -1.0, 0.9, seed=200 + k), gain_db=-5, verb=0.2, duck=0.6)
        mix.add("sfx", t, S.thump(0.25, 100, 42), gain_db=-10, duck=0.8)
    hit("rewind", 2.4, S.rewind_fx(0.6), gain_db=-8)
    # blueprint: pencil strokes while the truss is drawn, the stamp, the eraser, the girder ruled in
    T0 = START["blueprint"]
    for k in range(8):
        mix.add("sfx", T0 + 0.15 + k * BEAT / 4, scratch(0.1, seed=300 + k), gain_db=-17, pan=0.3 - 0.6 * (k % 2))
    hit("stamp", T0 + 2.4, S.thump(0.4, 90, 38), gain_db=-4, duck=1.0)
    mix.add("sfx", T0 + 2.4, S.kick(0.3, 120, 40), gain_db=-6)
    mix.add("sfx", T0 + 2.4, S.clank(0, seed=310), gain_db=-12, verb=0.3)
    for k in range(4):
        mix.add("sfx", T0 + 2.9 + k * 0.1, scratch(0.09, seed=320 + k), gain_db=-15)
    mix.add("sfx", T0 + 3.0, S.whoosh(0.35, 900, 3500, seed=330), gain_db=-14)
    # gertie: a soft creak per wave and a little boing for the bouncing car
    T0 = START["gertie"]
    for k in range(9):
        mix.add("sfx", T0 + 0.3 + k * BEAT, S.creak(0.4, 43 + (k % 2) * 2, seed=340 + k), gain_db=-19, verb=0.2)
    for k in range(2, 10, 2):
        mix.add("sfx", T0 + k * BEAT + 0.05, S.pop(79, 67, 0.14), gain_db=-17, pan=-0.2)
    # the storm day: thunder as the sunny day cuts to Nov 7
    hit("thunder", START["gallop"], S.rumble(2.2, seed=91), gain_db=-6, verb=0.3)
    for k in range(4):
        hit("creak", START["gallop"] + 0.3 + k * BEAT, S.creak(0.5, 40 + (k % 2) * 3, seed=210 + k), gain_db=-12, verb=0.2)
    for k, j in enumerate(JOLTS):
        hit("clank", START["cable"] + j, S.clank(k), gain_db=-5 + k, verb=0.25, duck=1.0)
        mix.add("sfx", START["cable"] + j + 0.01, S.spark_ticks(0.3, seed=220 + k), gain_db=-14, pan=0.3)
    hit("zoom", START["cable"] - 0.05, S.zoom_whoosh(0.4, True, 230), gain_db=-12)
    hit("zoom", START["twist"] - 0.05, S.zoom_whoosh(0.4, False, 231), gain_db=-13)
    for k in range(3):
        a = (k + 1) / 3
        hit("groan", START["twist"] + 0.6 + k * BEAT - 0.08, S.groan(0.6, 30 + k, -1.0, 0.4 + 0.5 * a, seed=240 + k), gain_db=-10 + 5 * a, verb=0.2, duck=0.5 * a)
    hit("zoom", START["dolly"] + 0.1, S.zoom_whoosh(1.1, True, 232), gain_db=-10)
    # myth: the header pops, the claim types, the buzzer, FLUTTER lands, the explanation types
    T0 = START["myth"]
    hit("pop", T0 + 0.1, S.pop(62, 81), gain_db=-10, verb=0.2)
    for i, ch in enumerate("IT WAS RESONANCE"):
        if ch != " ":
            mix.add("sfx", T0 + 0.2 + i * 0.05, S.blip([62, 65, 69][i % 3] + 24), gain_db=-15, verb=0.1)
    hit("buzzer", T0 + 1.2, buzzer(), gain_db=-8, duck=1.0)
    hit("flutter", T0 + 1.8, S.thump(0.35, 120, 45), gain_db=-6, duck=0.8)
    mix.add("sfx", T0 + 1.8, S.pop(69, 93, 0.12), gain_db=-9, verb=0.3)
    for i, ch in enumerate("THE TWIST FEEDS ITSELF"):
        if ch != " ":
            mix.add("sfx", T0 + 2.1 + i * 0.05, S.blip([62, 65, 69][i % 3] + 24), gain_db=-16, verb=0.1)
    for k in range(4):                                                   # the mini deck groans as it grows
        mix.add("sfx", T0 + 1.8 + 0.6 + k * BEAT, S.groan(0.5, 34 + k, -1.0, 0.3 + 0.15 * k, seed=360 + k), gain_db=-15 + k, verb=0.2)
    # wreck: the bridge settles, debris drips
    hit("zoom", START["wreck"], S.whoosh(0.8, 300, 900, seed=370), gain_db=-16)
    mix.add("sfx", START["wreck"] + 0.2, S.creak(0.9, 36, seed=371), gain_db=-15, verb=0.4)
    # film: the projector runs under the shot
    hit("projector", START["film"], projector(SHOT_DUR["film"]), gain_db=-13)
    hit("zoom", START["truss"] - 0.1, S.zoom_whoosh(0.5, True, 233), gain_db=-12)
    # reef: the dive, then bubbles
    hit("splash", START["reef"], S.splash(0.5, 1.2, seed=380), gain_db=-12, verb=0.3)
    for k in range(3):
        mix.add("sfx", START["reef"] + 0.6 + k * 1.2, S.bubbles(1.0, seed=381 + k), gain_db=-17, pan=0.4 - 0.4 * k)
    # labels: a pop, then letter blips pitched to the chord of the moment
    labels = [("gallop", 0.3, "WIND 42 MPH", [62, 65, 69], LETTER), ("cable", 0.3, "CABLE BAND SLIPS", [62, 65, 69], LETTER),
              ("twist", 0.3, "NOW IT TWISTS", [62, 65, 69], LETTER), ("truss", 0.6, "OPEN TRUSS", [62, 66, 69], LETTER),
              ("truss", 1.2, "WIND PASSES THROUGH", [62, 66, 69], LETTER)]
    chord_of = {"blueprint": [62, 65, 69], "gertie": [65, 69, 72], "wreck": [62, 65, 69], "film": [62, 65, 70],
                "truss": [62, 66, 69], "bridge1950": [62, 66, 69], "reef": [62, 66, 69]}
    labels += [(sh, t0, s, chord_of[sh], LETTER2) for sh, t0, t1, s, al, y, key in LABELS2]
    for shot, t0, s, ch, lt in labels:
        T0 = START[shot] + t0
        hit("pop", T0, S.pop(ch[0] + 12, ch[0] + 31), gain_db=-10, verb=0.2)
        for tt, i in letters(T0, s, lt):
            mix.add("sfx", tt, S.blip(ch[i % 3] + 24), gain_db=-14 - (i % 2) * 2, verb=0.1)
    for shot, dt in (("blueprint", 0.0), ("gertie", 0.0), ("gallop", 0.0), ("twist", 0.15), ("wreck", 0.15),
                     ("truss", 0.15), ("bridge1950", 0.0), ("reef", 0.0), ("rewind", 0.0)):
        mix.add("sfx", START[shot] + dt, S.tick_tag(), gain_db=-15)


def wind_curve():
    F0 = START["fall"]
    keys = [(0, 1.0), (2.4, 1.0), (2.5, 0.35), (3.0, 0.05), (8.9, 0.05), (9.2, 0.25), (14.9, 0.25), (15.0, 0.8),
            (17.4, 0.8), (19.8, 0.85), (22.8, 0.8), (31.1, 0.8), (31.3, 0.3), (35.2, 0.4), (35.4, 0.95), (F0 + 1.5, 0.95),
            (F0 + 1.8, 0.45), (START["wreck"], 0.45), (START["film"], 0.12), (START["truss"], 0.4), (START["bridge1950"], 0.22),
            (START["reef"], 0.0), (DUR - 0.55, 0.0), (DUR, 1.0)]
    t = np.arange(S.secs(DUR)) / S.SR
    return np.interp(t, [k[0] for k in keys], [k[1] for k in keys])


def soundtrack(path):
    ev = []
    mix = S.Mix(DUR)
    mix.add("amb", 0, S.wind_bed(DUR, wind_curve(), seed=21), gain_db=-4)
    score(mix, ev)
    sfx(mix, ev)
    mix.mute(START["fall"] + shot89.T_SIL, START["fall"] + shot89.T_FALL)       # the held breath, for the wind too
    n = S.secs(DUR)
    x = mix.render(duck_db=4.0)[:n]
    x = S.shelf(x, 3500, 2.0, high=True)
    x = S.peak_eq(x, 1600, 2.0, 0.7)                    # presence: the label blips and arps read on a phone
    # the two finished shots, as stems (their own mixes and EQ), with their reverb tails running on
    for name, mod in (("section", shot7), ("fall", shot89)):
        st = mod.stem(wind=False, tail=0.8)
        i = S.secs(START[name]); j = min(n, i + len(st))
        x[i:j] += st[: j - i]
    F = S.secs(0.03)                                  # AAC overshoots on a hard first sample: ease in over 30 ms
    x[:F] *= np.linspace(0, 1, F)[:, None]
    for name, mod in (("section", shot7), ("fall", shot89)):
        for e in mod.EV:
            ev.append((e[0], START[name] + e[1]))
    I, tp, lra = S.master(x, path, ceiling=-2.2)      # AAC adds ~0.5 dB of overshoot: keep the delivered file under -1.5
    return ev, (I, tp, lra)


# ------------------------------------------------------------------ render
def render():
    from PIL import Image
    os.makedirs(OUT, exist_ok=True)
    wav = os.path.join(OUT, "tacoma_short.wav")
    ev, (I, tp, lra) = soundtrack(wav)
    print(f"soundtrack: {I:.1f} LUFS, TP {tp:.1f} dBTP, LRA {lra:.1f}")
    mp4 = os.path.join(OUT, "tacoma_short.mp4")
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W*4}x{H*4}", "-r", str(FPS),
                           "-i", "-", "-i", wav, "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", "-movflags", "+faststart", mp4], stdin=subprocess.PIPE)
    boxes, shots_at, last, img = [], [], None, None
    n = int(round(DUR * FPS))
    for f in range(n):
        T = f / FPS
        # shots render on twos, except the loop dissolve, which needs every frame
        Td = math.floor(T * DRAW_FPS) / DRAW_FPS
        if T >= DUR - LOOP_FRAMES / FPS:
            Td = T
        if Td != last:
            a, name = film_frame(Td, boxes)
            assert a.max() < len(RGB)
            img = RGB[a].repeat(4, 0).repeat(4, 1)
            last = Td
        shots_at.append(name)
        ff.stdin.write(img.tobytes())
        if f == 0:
            Image.fromarray(img).save(os.path.join(OUT, "frame0.png"))
    ff.stdin.close(); ff.wait()
    # the cover: the hook at its most extreme twist, with the label
    t_ext = hook_extremes()[0]
    Image.fromarray(RGB[f_hook(t_ext, [])].repeat(4, 0).repeat(4, 1)).save(os.path.join(OUT, "cover.png"))
    json.dump({"fps": FPS, "dur": DUR, "boxes": boxes, "events": ev, "palette_ok": True,
               "shots": [(n_, s, d) for n_, s, d in SHOTS]}, open(os.path.join(OUT, "tacoma_short.json"), "w"))
    print("wrote", mp4)


if __name__ == "__main__":
    render()
