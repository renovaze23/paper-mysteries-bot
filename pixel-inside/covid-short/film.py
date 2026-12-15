"""film.py - Pixel Inside #2, "What COVID-19 Does Inside You": 36.0 s, 1080x1920, 30 fps (drawn on twos).

Same build as the flu Short: the animation explains, labels are one or two words, a time tag carries the clock.

  0.0   hook     DAY 3: opens mid-cough - DROPLETS, TINY PARTICLES
  3.6   dive     into his nose
  4.8   inA      the smell lining (olf.py), << 3 DAYS EARLIER -> DAY 3:
                 VIRUS, SPIKES, ACE2, NEW VIRUSES, SMELL NERVE, NO SMELL, IMMUNE CELLS
  16.8  back     out to the boy
  18.0  tour     zoom in, out: COUGH (throat), ACHES (shoulder)
  24.0  dive2    into his chest
  25.2  inB      the air sacs (lung.py): AIR SAC, OXYGEN; >> IF IT SPREADS: IMMUNE CELLS, FLUID, LESS OXYGEN;
                 >> DAYS TO WEEKS: ANTIBODIES, MOST RECOVER; the last frames dissolve back to frame 0 (a loop)

Facts are from CDC / WHO / NIH / Harvard Medical School pages (see UPLOAD.md).

    python3 film.py            # out/covid_short.mp4, .json, cover.png
    python3 film.py sheet x.png
"""
import json, math, os, random, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(os.path.dirname(os.path.dirname(HERE)), "pixel-disasters")
FLU = os.path.join(os.path.dirname(HERE), "flu-short")
sys.path.insert(0, ROOT); sys.path.insert(0, FLU); sys.path.insert(0, HERE)
from px import Canvas, RGB, BAYER, C, text_width  # noqa: E402
import sound as S  # noqa: E402
import face as Fc  # noqa: E402
import olf as Sx  # noqa: E402
import lung as Lg  # noqa: E402
import cure as Cu  # noqa: E402
import importlib.util  # noqa: E402
_spec = importlib.util.spec_from_file_location("flu_film", os.path.join(FLU, "film.py"))
FL = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(FL)   # the flu film: shared helpers

W, H = 270, 480
OUT = os.path.join(HERE, "out")
NAME = "covid_short"
FPS, DRAW_FPS = 30, 15
BEAT = 0.6
ZIN = 0.6
BOY = "covid"                                   # the boy, no thermometer
_ORDER = [("hook", 3.6), ("dive", 1.2), ("inA", 12.0), ("back", 1.2), ("ache", 3.0),
          ("dive2", 1.2), ("inB", 7.8), ("card", 7.2), ("why", 6.6), ("pill", 3.6), ("inC", 6.0), ("inB2", 3.0), ("well", 3.0)]
TOUR = ("ache",)
LUNG_SPLIT = 7.8                                 # the lungs scene is cut here: the medicine, then the recovery
SHOTS, _t = [], 0.0
for _n, _d in _ORDER:
    SHOTS.append((_n, round(_t, 4), _d)); _t += _d
DUR = round(_t, 4)
START = {n: s for n, s, d in SHOTS}
SHOT_DUR = {n: d for n, s, d in SHOTS}
LOOP_FRAMES = 10
TH = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]

PARTS = {"cough": (dict(p=[0.0, 0.92, 0.1]), 2.3), "ache": (dict(p=[-0.45, 1.25, 0.0]), 1.8)}
NOSTRIL = dict(q=[-0.05, 0.31, 0.80])
CHEST = (dict(p=[0.22, 1.62, 0.0]), 2.6)
DIVE_Z, DIVE_N, TOUR_N, CHEST_N = 6.0, 15, 9, 11

ease, lerp, dissolve = FL.ease, FL.lerp, FL.dissolve
zlevel, lens, shiver = FL.zlevel, FL.lens, FL.shiver

LABELS = [  # shot, start, end, text (*word* = highlighted), align, y, target key
    ("hook", 0.5, 1.9, "*DROPLETS* FLY OUT", "C", 104, "spray"),
    ("hook", 2.0, 3.6, "*TINY BITS* HANG IN AIR", "C", 104, "particles"),
    ("inA", 0.45, 12, "A *VIRUS* LANDS", "C", 104, "virus"),
    ("inA", 1.45, 12, "ITS *SPIKES* = KEYS", "C", 104, "spike"),
    ("inA", 2.45, 12, "*ACE2* = THE LOCK", "C", 104, "ace2"),
    ("inA", 3.5, 12, "IT BREAKS *IN*!", "C", 104, "ace2"),
    ("inA", 5.2, 12, "CELL MAKES *COPIES*", "C", 104, "copies"),
    ("inA", 6.5, 12, "*SMELL* NERVE CELL", "C", 104, "nervecell"),
    ("inA", 7.6, 12, "ITS HELPERS DIE...", "C", 104, "nervecell"),
    ("inA", 8.6, 12, "...SO *NO SMELL*", "C", 104, "nosmell"),
    ("inA", 10.2, 12, "*IMMUNE CELLS* ATTACK", "C", 104, "wbc"),
    ("ache", 0.3, 3, "*BODY ACHES*", "C", 104, "shoulder"),
    ("ache", 1.2, 3, "IMMUNE FIGHT = *SORE*", "C", 104, "muscle"),
    ("ache", 2.1, 3, "+ *HEADACHE*", "C", 104, "head"),
    ("inB", 0.4, 9, "*AIR SACS* IN LUNGS", "C", 104, "sac"),
    ("inB", 1.4, 9, "*OXYGEN* TO BLOOD", "C", 104, "oxygen"),
    ("inB", 3.9, 9, "*IMMUNE CELLS* FIGHT", "C", 104, "imm"),
    ("inB", 5.2, 9, "*FLUID* LEAKS IN", "C", 104, "fluid"),
    ("inB", 6.4, 9, "*LESS OXYGEN* GETS IN", "C", 104, "rbc"),
    ("card", 0.3, 9, "*PAXLOVID* = ANTIVIRAL", "C", 104, "pack"),
    ("card", 1.5, 9, "*PINK*: JAMS THE VIRUS", "C", 150, "pink"),
    ("card", 2.8, 9, "*WHITE*: MAKES IT LAST", "L", 342, "white"),
    ("card", 4.4, 9, "FOR *HIGH-RISK* PEOPLE", "C", 104, "pack"),
    ("card", 5.7, 9, "ONLY FROM A *DOCTOR*", "C", 104, "pack"),
    ("why", 0.3, 9, "*VIRUS GENES* GET IN", "C", 104, "rna"),
    ("why", 1.1, 9, "CELL BUILDS *A LONG CHAIN*", "C", 104, "chain"),
    ("why", 2.1, 9, "*SCISSORS* CUT IT UP", "C", 104, "scissors"),
    ("why", 3.3, 9, "PIECES = *COPY MACHINE*", "C", 104, "copier"),
    ("why", 4.4, 9, "*NEW VIRUSES* POUR OUT", "C", 104, "newvirus"),
    ("why", 5.5, 9, "JAM THESE = *NO COPIES*", "C", 104, "scissors"),
    ("pill", 0.7, 1.75, "*ANTIVIRAL* PILL", "C", 104, "pill"),
    ("inC", 0.3, 9, "THE *MEDICINE* ARRIVES", "C", 104, "drug"),
    ("inC", 2.55, 9, "IT *JAMS* THE SCISSORS", "C", 104, "block"),
    ("inC", 3.4, 9, "CHAIN STAYS *UNCUT*", "C", 104, "uncut"),
    ("inC", 4.5, 9, "*NO NEW VIRUSES*", "C", 104, "nocopy"),
    ("inB2", 0.2, 9, "*ANTIBODIES* FINISH IT", "C", 104, "ab"),
    ("inB2", 1.5, 9, "YOUR BODY *WINS*", "C", 104, "sac"),
    ("well", 0.5, 9, "*HEALTHY AGAIN!*", "C", 104, "face"),
]
TAGS = {"dive": [(0, "DAY 3")],
        "inA": [(0, "<< 3 DAYS EARLIER"), (3.0, ">> HOURS"), (6.0, ">> DAY 2"), (9.0, ">> DAY 3")],
        "back": [(0, "DAY 3")], "ache": [(0, "DAY 3")], "dive2": [(0, "DAY 3")],
        "inB": [(0, "LUNGS"), (2.4, ">> IF IT SPREADS")], "why": [(0, "INSIDE A CELL")], "pill": [(0, "DAY 3")],
        "inC": [(0, "INSIDE A CELL"), (1.2, ">> HOURS")], "inB2": [(0, ">> DAYS")], "well": [(0, ">> 1-2 WEEKS")]}
TS = 1.5                                         # text scale: drawn at full output resolution, 6 output px per font pixel
LETTER = 0.035                                   # typing speed (s per letter)
HI = "ln"                                        # highlight colour (warm yellow)
TEXTQ = []                                       # text queued for the 1080p pass: (x, y, s, col)


def plain(s):
    return s.replace("*", "")


def letters(t0, s):
    s = plain(s)
    return [(t0 + 0.06 + i * LETTER, i) for i, ch in enumerate(s) if ch != " "]


TITLE, TITLE_END = "COVID-19", 2.0              # big title on the opening cough (readable with the sound off)


def big_text(cv, s, y, scale=2, fg="white", bg="sky0"):
    """Text drawn at scale x the font size, centred, on a dark box."""
    w = text_width(s)
    tmp = Canvas(w + 2, 10)
    tmp.a[:] = 255
    tmp.text(1, 1, s, fg)
    big = tmp.a.repeat(scale, 0).repeat(scale, 1)
    x0 = int((W - big.shape[1]) / 2)
    cv.rect(x0 - 4, y - 4, x0 + big.shape[1] + 4, y + big.shape[0] + 2, bg)
    sub = cv.a[y:y + big.shape[0], x0:x0 + big.shape[1]]
    m = big != 255
    sub[m] = big[m]
    return (x0 - 4, y - 4, x0 + big.shape[1] + 4, y + big.shape[0] + 2)


def stext(cv, x, y, s, col="white", n=None):
    """Queue text for the hi-res pass (1.5x the pixel font, crisp at 1080p). *word* is highlighted; n = letters shown."""
    if n is None:
        n = len(plain(s))
    TEXTQ.append((x, y, s, col, n))


def swidth(s):
    return text_width(plain(s)) * TS


def draw_textq(img, q):
    """Stamp the queued text onto the 4x-upscaled RGB frame."""
    k = int(4 * TS)
    for x, y, s, col, n in q:
        p = plain(s)[:n]
        if not p:
            continue
        tmp = Canvas(text_width(p) + 2, 8)
        tmp.a[:] = 255
        cx, on, i = 0, False, 0
        for ch in s:
            if ch == "*":
                on = not on; continue
            if i >= n:
                break
            if ch != " ":
                tmp.text(cx, 0, ch, HI if on else col)
            cx += 6; i += 1
        big = tmp.a.repeat(k, 0).repeat(k, 1)
        X, Y = int(round(x * 4)), int(round(y * 4))
        h, w = big.shape
        x0, y0, x1, y1 = max(X, 0), max(Y, 0), min(X + w, img.shape[1]), min(Y + h, img.shape[0])
        if x1 <= x0 or y1 <= y0:
            continue
        b = big[y0 - Y:y1 - Y, x0 - X:x1 - X]
        sub = img[y0:y1, x0:x1]
        m = b != 255
        sub[m] = RGB[b[m]]
    return img


def time_tag(cv, s):
    x, y = 16, 72
    if not s:
        return None
    def tri(x0, d):
        cv.poly([(x0, y + 1), (x0 + 5 * d, y + 5.5), (x0, y + 10)], "white")
    if s[:2] in (">>", "<<"):
        txt = s[2:].strip()
        box = (x - 3, y - 3, x + 17 + swidth(txt) + 2, y + 13)
        cv.rect(*box, "sky0")
        if s.startswith(">>"):
            tri(x, 1); tri(x + 5, 1)
        else:
            tri(x + 5, -1); tri(x + 10, -1)
        stext(cv, x + 16, y, txt, "white" if s.startswith(">>") else "spark")
    else:
        box = (x - 3, y - 3, x + swidth(s) + 2, y + 13)
        cv.rect(*box, "sky0")
        stext(cv, x, y, s)
    return box


def label(cv, x, y, s, tx, ty, typed=None):
    w = swidth(s)
    n = len(plain(s)) if typed is None else typed
    cv.rect(x - 4, y - 4, x + w + 3, y + 14, "sky0")
    cv.rect(x - 4, y + 14, x + w + 3, y + 15, "ln")                       # a warm underline
    stext(cv, x, y, s, "white", n)
    if typed is not None and typed < len(plain(s)):
        cx = x + typed * 6 * TS + 1
        cv.rect(cx, y, cx + 6, y + 11, "white")
    ax = min(max(tx, x), x + w)
    ay = y + 15 if ty > y else y - 4
    for o in (1, 2):
        cv.line(ax + o, ay + 1, tx + o, ty + 1, "sky0")
    cv.line(ax, ay, tx, ty, "white")
    cv.rect(tx - 2, ty - 2, tx + 3, ty + 3, "sky0"); cv.rect(tx - 1, ty - 1, tx + 2, ty + 2, "ln")


def tag_for(shot, t):
    s = ""
    for t0, v in TAGS.get(shot, []):
        if t >= t0:
            s = v
    return s


def label_end(i):
    sh, t0, t1 = LABELS[i][:3]
    nxt = [L[1] for L in LABELS[i + 1:] if L[0] == sh and L[5] == LABELS[i][5]]   # a label at another height stays up
    return min([t1] + nxt[:1])


def draw_labels(cv, shot, t, boxes, pts):
    for i, (sh, t0, t1, s, al, y, key) in enumerate(LABELS):
        if sh != shot or t < t0 or t >= label_end(i) or key not in pts:
            continue
        tx, ty = pts[key]
        w = swidth(s)
        x = 16 if al == "L" else W - 16 - w if al == "R" else int(min(max(tx - w / 2, 16), W - 16 - w))
        L_ = len(plain(s))
        n = min(L_, int((t - t0 - 0.06) / LETTER) + 1) if t - t0 >= 0.06 else 0
        label(cv, int(x), y, s, int(tx), int(ty), typed=n if n < L_ else None)
        boxes.append((int(x) - 4, y - 4, int(x) + w + 3, y + 15))


# ------------------------------------------------------------------ the boy
def focus(spec):
    return tuple(float(v) for v in Fc.screen_point(BOY, **spec))


def zoom_job(state, z, F, Z):
    if z <= 1.0001:
        return (state, 1.0, (135.0, 222.0), 1.0)
    return (state, round(z, 4), F, Z)


def boy(state, t, z, F, Z, drip=False):
    job = zoom_job(state, z, F, Z)
    return Fc.render_zoom(job[0], t, job[1], job[2], job[3], drip=drip)


COUGH_AT = (0.013, 0.32)                        # the hook opens mid-cough (frame 0 is the most dramatic moment)
PRE = 0.15                                      # the droplet cloud is already this many seconds out at frame 0


def mouth_spray(cv, u, seed, n=160, reach=170):
    rnd = random.Random(seed)
    ox, oy = Fc.screen_point("ccough", q=[0.1, 0.55, 0.85])
    for k in range(n):
        an = rnd.uniform(-0.7, 0.9); vv = rnd.uniform(15, reach) * (1 - math.exp(-u * 3.5))
        x, y = ox + math.cos(an) * vv + 12 * u, oy + math.sin(an) * vv * 0.8 + 20 * u * u * (k % 3)
        cv.disc(x, y, 1 if k % 3 else 1.6, "ai1" if k % 4 else "bs5")
    return ox + 80 * (1 - math.exp(-u * 3.5)), oy + 24


def f_hook(t, boxes):
    """Frame 0: he is mid-cough, a cloud of droplets bursting out. A second cough, then he sags;
    the finest particles keep floating in the air."""
    c1, c2 = COUGH_AT
    if t < c1 + 0.22 or c2 <= t < c2 + 0.3:
        state = "ccough"
    elif t < c2:
        state = "cpre"
    else:
        state = BOY
    cv, prj, prjw, head, gr = boy(state, t, 1.0, None, 1.0)
    pts = {}
    if state == BOY and t > 1.2:
        shiver(cv, gr, t)
    if 0 < t - c2 < 0.1:
        cv.a[:] = np.roll(cv.a, 3, axis=0)
    u = t + PRE
    sx, sy = mouth_spray(cv, u, 11, 150)
    if t >= c2:
        mouth_spray(cv, t - c2, 12, 120, 150)
    pts["spray"] = (sx, sy)
    rnd = random.Random(3)                                       # the finest particles hang in the air
    k_on = int(min(1.0, max(0.0, (t - 0.9) / 0.8)) * 46)
    for k in range(k_on):
        x = 150 + rnd.uniform(0, 110) + 6 * math.sin(t * 1.3 + k)
        y = 250 + rnd.uniform(-50, 70) + 4 * math.cos(t * 1.1 + k * 2)
        cv.px(x, y, "ai2"); cv.px(x + 1, y, "ai1")
        if k == 7:
            pts["particles"] = (x, y)
    return cv, pts


def f_dive(t):
    F = focus(NOSTRIL)
    u = min(1.0, t / 1.0)
    z = zlevel(u ** 1.6 if u < 1 else 1.0, DIVE_Z, DIVE_N)
    cv, prj, *_ = boy(BOY, t, z, F, DIVE_Z)
    if t > 0.75:
        nx, ny = prj(NOSTRIL["q"])
        cv.disc(nx, ny, (ease((t - 0.75) / 0.45)) ** 2 * 420, "sk0")
    return cv, {}


def f_dive2(t):
    """Into his chest: the camera closes in on his shirt, and the lungs open up in a circle."""
    spec, Z = CHEST
    F = focus(spec)
    u = min(1.0, t / 0.8)
    z = zlevel(u, Z, CHEST_N)
    cv, prj, prjw, head, gr = boy(BOY, t, z, F, Z, drip=False)
    if t > 0.55:
        cx, cy = prjw(spec["p"])
        r = ease((t - 0.55) / 0.6) ** 1.6 * 420
        src = Lg.section(0.0)[0].a
        yy, xx = np.mgrid[0:H, 0:W]
        d = np.hypot(xx - cx, yy - cy)
        m = d < r
        cv.a[m] = src[m]
        cv.a[(d >= r) & (d < r + 3)] = C["white"]
    return cv, {}


def f_back(t, d=1.2):
    F = focus(NOSTRIL)
    u = min(1.0, t / (d - 0.2))
    z = zlevel(1 - u, DIVE_Z, DIVE_N)
    cv, prj, prjw, head, gr = boy(BOY, t, z, F, DIVE_Z)
    if t < 0.35:
        nx, ny = prj(NOSTRIL["q"])
        yy, xx = np.mgrid[0:H, 0:W]
        cv.a[np.hypot(xx - nx, yy - ny) > (t / 0.35) ** 2 * 420] = C["sk0"]
    return cv, {}


def tour_zoom(name, t):
    d = SHOT_DUR[name]
    spec, Z = PARTS[name]
    u = t / ZIN if t < ZIN else (d - t) / ZIN if t > d - ZIN else 1.0
    return zlevel(u, Z, TOUR_N), focus(spec), Z


def appear(name, t, delay=0.05):
    d = SHOT_DUR[name]
    return ease((t - ZIN - delay) / 0.25) * ease((d - ZIN - t) / 0.15)


ACHE_SPOTS = [  # (world point, when it starts to throb): aches spread over his body, then his head
    ([-0.62, 1.34, 0.05], 0.2), ([0.62, 1.34, 0.05], 0.55), ([0.0, 1.15, -0.25], 0.9),
    ([-0.30, 1.75, 0.38], 1.25), ([0.40, 1.80, 0.36], 1.5)]
HEAD_SPOT = dict(q=[0.22, -0.42, 0.80])


def throb(cv, x, y, t, a, big=1.0):
    """Red pain rings pulsing on the beat."""
    for k in range(2):
        ph = ((t + k * BEAT / 2) % BEAT) / BEAT
        r = (6 + ph * 30) * big
        for j in range(40):
            an = 2 * math.pi * j / 40
            if (j + int(t * 15)) % 4 and a > 0:
                px_, py_ = x + math.cos(an) * r, y + math.sin(an) * r * 0.6
                cv.rect(px_ - 1, py_ - 1, px_ + 2, py_ + 2, "sky0")
                cv.rect(px_, py_, px_ + 2, py_ + 2, "fr1" if ph < 0.5 else "fr0")
    p = 1 + 0.25 * math.sin(t * 2 * math.pi / BEAT)
    cv.disc(x, y, 5 * big * p, "sky0"); cv.disc(x, y, 4 * big * p, "sr2"); cv.disc(x, y, 2 * big * p, "fr1")


def f_tour(name, t):
    """BODY ACHES: he slumps and shivers; pain throbs in both shoulders, his back, his chest, then his head.
    A magnifier shows the sore, inflamed muscle."""
    cv, prj, prjw, head, gr = boy(BOY, t, 1.0, None, 1.0)
    shiver(cv, gr, t)
    pts = {}
    for k, (pw, t0) in enumerate(ACHE_SPOTS):
        if t >= t0:
            x, y = prjw(pw)
            if 0 <= x < W and 0 <= y < H:
                throb(cv, x, y, t - t0, 1, 1.0)
            if k == 0:
                pts["shoulder"] = (x, y)
    hx, hy = Fc.screen_point(BOY, **HEAD_SPOT)
    if t >= 2.0:
        throb(cv, hx, hy, t - 2.0, 1, 0.8)
    pts["head"] = (hx, hy)
    a = ease((t - 1.0) / 0.3)
    if a > 0:
        sp = pts.get("shoulder", (60, 400))
        lens(cv, 205, 380, int(44 * a) + 1, FL.muscle_inside(t), 135, 240, link=(sp[0] + 4, sp[1]) if a > 0.9 else None)
        pts["muscle"] = (205, 380 - 30)
    return cv, pts


# ------------------------------------------------------------------ the cure
PILL_IN = 1.62                                  # the capsule reaches his mouth
GULP = 1.78                                     # ... and he swallows


def capsule(cv, x, y, ang, r=5.5, L=9):
    """A red-and-white capsule, drawn big enough to read."""
    ca, sa = math.cos(ang), math.sin(ang)
    for k in range(-L, L + 1):
        cv.disc(x + ca * k, y + sa * k, r + 1, "sky0")
    for k in range(-L, L + 1):
        col = "red" if k < 0 else "white"
        cv.disc(x + ca * k, y + sa * k, r, col)
    for k in range(-L, L + 1, 2):
        cv.px(x + ca * k - sa * (r - 2), y + sa * k + ca * (r - 2), "sr3" if k < 0 else "sky_light")
    cv.line(x - sa * r, y + ca * r, x + sa * r, y - ca * r, "sky0")


def iris(cv, cx, cy, r, src):
    yy, xx = np.mgrid[0:H, 0:W]
    d = np.hypot(xx - cx, yy - cy)
    cv.a[d < r] = src[d < r]
    cv.a[(d >= r) & (d < r + 3)] = C["white"]


def tablet(cv, x, y, ang, r=1.0):
    """A pink nirmatrelvir tablet, seen from above."""
    ca, sa = math.cos(ang), math.sin(ang)
    for k in range(-8, 9):
        cv.disc(x + ca * k * r, y + sa * k * r, 7.5 * r, "sky0")
    for k in range(-8, 9):
        cv.disc(x + ca * k * r, y + sa * k * r, 6.3 * r, "ti3")
    for k in range(-5, 3):
        cv.disc(x + ca * k * r + sa * 2.5 * r, y + sa * k * r - ca * 2.5 * r, 2 * r, "ti4")
    cv.line(x - sa * 5 * r, y + ca * 5 * r, x + sa * 5 * r, y - ca * 5 * r, "ti2")


def f_pill(t):
    """He takes the antiviral pill; then the camera dives into his chest, to an infected cell."""
    pts = {}
    if t < 2.4:
        state = "cpill" if 1.15 <= t < GULP else BOY
        cv, prj, prjw, head, gr = boy(state, t, 1.0, None, 1.0)
        mx, my = Fc.screen_point("cpill", q=[0.04, 0.54, 0.86])
        if t < PILL_IN:                                             # the tablet rises to his lips, turning slowly
            u = ease((t - 0.3) / (PILL_IN - 0.3))
            x, y = lerp(150.0, mx, u), lerp(440.0, my, u) - 26 * math.sin(math.pi * u)
            tablet(cv, x, y, 0.4 + 1.4 * u, 1.3 - 0.75 * u)
            for k in range(4):                                      # a glint
                if int(t * 15 + k) % 4 == 0:
                    cv.px(x - 6 + k * 4, y - 12, "spark")
            pts["pill"] = (x, y - 6)
        else:
            pts["pill"] = (mx, my)
        if GULP <= t < GULP + 0.35:                                  # the gulp travels down his throat
            gx, gy = Fc.screen_point(BOY, q=[0.0, 0.78, 0.62])
            gy += (t - GULP) / 0.35 * 40
            cv.disc(gx, gy, 3, "sk1"); cv.disc(gx - 1, gy - 1, 1.5, "pk3")
        return cv, pts
    tt = t - 2.4                                                    # dive into his chest, to an infected cell
    spec, Z = CHEST
    u = ease(min(1.0, tt / 0.8))
    cv, prj, prjw, head, gr = boy(BOY, t, zlevel(u, Z, CHEST_N), focus(spec), Z)
    if tt > 0.6:
        cx, cy = prjw(spec["p"])
        iris(cv, cx, cy, ease((tt - 0.6) / 0.6) ** 1.6 * 420, Cu.section(0.0, True)[0].a)
    return cv, pts


SUN = np.zeros((H, W), np.uint8)


def sunny_back():
    """A warm, bright morning behind him: dithered gradient with sun rays."""
    if SUN.any():
        return SUN
    yy, xx = np.mgrid[0:H, 0:W]
    v = np.clip(yy / H, 0, 1) * 2.0
    ang = np.arctan2(yy - 40, xx - 230)
    ray = (np.sin(ang * 14) > 0.55) & (np.hypot(xx - 230, yy - 40) > 40)
    v = v - ray * 0.35
    ramp = ["gl3", "sn5", "gl2", "gl2"]
    i = np.clip(v.astype(int), 0, 2)
    f = v - np.floor(v)
    pick = np.where(TH < f * 16, i + 1, i)
    for k, nm in enumerate(ramp):
        SUN[pick == k] = C[nm]
    d = np.hypot(xx - 230, yy - 40)
    SUN[d < 26] = C["yellow"]; SUN[d < 20] = C["gl3"]
    return SUN


def f_well(t):
    """Back to normal: mask off, colour back in his face, a big smile in the morning sun."""
    cv, prj, prjw, head, gr = boy("happy", t, 1.0, None, 1.0)
    m = gr == Fc.BACK
    cv.a[m] = sunny_back()[m]
    rnd = random.Random(5)
    for k in range(18):                                             # twinkles around him
        x, y = rnd.uniform(20, 250), rnd.uniform(60, 330)
        ph = (t * 1.6 + k * 0.37) % 1.0
        if ph < 0.5 and m[int(y), int(x)]:
            r = 1 + int(4 * math.sin(ph * 2 * math.pi))
            cv.rect(x - r, y, x + r + 1, y + 1, "white"); cv.rect(x, y - r, x + 1, y + r + 1, "white")
    return cv, {"face": Fc.screen_point("happy", q=[0.25, 0.75, 0.75])}


# ------------------------------------------------------------------ assembling the film
def scene_pts_a(t, pts):
    """Extra pointer targets inside the smell lining."""
    pts["nervecell"] = (Sx.cx_(4), Sx.EP_B - 24)
    return pts


def shot_frame(name, t, boxes):
    if name == "hook":
        cv, pts = f_hook(t, boxes)
    elif name == "dive":
        cv, pts = f_dive(t)
    elif name == "dive2":
        cv, pts = f_dive2(t)
    elif name == "back":
        cv, pts = f_back(t, SHOT_DUR[name])
    elif name in TOUR:
        cv, pts = f_tour(name, t)
    elif name == "inA":
        cv, pts = Sx.section(t)
        scene_pts_a(t, pts)
    elif name == "inB":
        cv, pts = Lg.section(t)
    elif name == "pill":
        cv, pts = f_pill(t)
    elif name == "card":
        cv, pts = Cu.card(t)
    elif name == "why":
        cv, pts = Cu.section(t)
    elif name == "inC":
        cv, pts = Cu.section(t, True)
    elif name == "inB2":
        cv, pts = Lg.section(LUNG_SPLIT + t)
    elif name == "well":
        cv, pts = f_well(t)
    time_tag(cv, tag_for(name, t))
    if name == "hook" and t < TITLE_END:
        boxes.append(big_text(cv, TITLE, 47, scale=3))
    if name == "card":
        boxes.append(big_text(cv, "THE CURE", 47, scale=3))
    draw_labels(cv, name, t, boxes, pts)
    return cv.a


TRANS = {"inA": 0.3, "card": 0.3, "why": 0.3, "pill": 0.3, "inB2": 0.3, "well": 0.4}


def film_frame(T, boxes):
    for i, (name, s, d) in enumerate(SHOTS):
        if s <= T < s + d or i == len(SHOTS) - 1:
            t = min(T - s, d - 1e-6)
            a = shot_frame(name, t, boxes)
            td = TRANS.get(name, 0)
            if td and t < td and i > 0:
                pn, ps, pd = SHOTS[i - 1]
                k = len(TEXTQ)
                a = dissolve(shot_frame(pn, pd - 1 / DRAW_FPS, []), a, ease(t / td))
                del TEXTQ[k:]
            if i == len(SHOTS) - 1:
                end = d - LOOP_FRAMES / FPS
                if t >= end:
                    k = len(TEXTQ)
                    a = dissolve(a, shot_frame("hook", 0.0, []), (t - end) / (LOOP_FRAMES / FPS))
                    del TEXTQ[k:]
            return a, name


def zoom_jobs():
    jobs = {zoom_job(s, 1.0, None, 1.0) for s in (BOY, "cpre", "ccough", "cpill", "happy")}
    F = focus(NOSTRIL)
    for i in range(DIVE_N):
        jobs.add(zoom_job(BOY, DIVE_Z ** (i / (DIVE_N - 1)), F, DIVE_Z))
    for name in TOUR:
        spec, Z = PARTS[name]
        for i in range(TOUR_N):
            jobs.add(zoom_job(BOY, Z ** (i / (TOUR_N - 1)), focus(spec), Z))
    spec, Z = CHEST
    for i in range(CHEST_N):
        jobs.add(zoom_job(BOY, Z ** (i / (CHEST_N - 1)), focus(spec), Z))
    return sorted(jobs, key=str)


def prerender():
    from multiprocessing import Pool
    jobs = [j for j in zoom_jobs() if not os.path.exists(os.path.join(Fc.CACHE_DIR, Fc.zoom_key(*j) + ".npz"))]
    print(f"ray-marching {len(jobs)} pictures of him")
    if jobs:
        with Pool(4) as pl:
            pl.map(Fc.zoom_base, jobs)


# ------------------------------------------------------------------ sound
stereo, cough, sniff, heartbeat, beep, hiss, note_seq, bar_groove, inhale = (
    FL.stereo, FL.cough, FL.sniff, FL.heartbeat, FL.beep, FL.hiss, FL.note_seq, FL.bar_groove, FL.inhale)
Am, F_, Cm_, G, Em, Dm, E, D = FL.Am, FL.F_, FL.Cm_, FL.G, FL.Em, FL.Dm, FL.E, FL.D


VOICE = os.path.join(HERE, "voice")      # the boy's own sounds (generated sound effects, see voice/README.md)
_VC = {}


def voice(name, peak_db=-1.0):
    """One of the boy's sounds, decoded to the mix rate, stereo, peak-normalised."""
    if name not in _VC:
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(VOICE, name + ".mp3"), "-f", "f32le", "-ac", "2",
                              "-ar", str(S.SR), "-"], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)
        x = x - x.mean(0)
        n = min(len(x), S.secs(0.01))
        x[:n] *= np.linspace(0, 1, n)[:, None]; x[-n:] *= np.linspace(1, 0, n)[:, None]
        _VC[name] = x / (np.abs(x).max() + 1e-9) * 10 ** (peak_db / 20)
    return _VC[name]


def breath_snd(dur, up, seed):
    """A breath in (up) or out: soft noise through a moving bandpass."""
    n = S.secs(dur); u = np.linspace(0, 1, n)
    f = 400 * (1800 / 400) ** (u if up else 1 - u)
    x = S.svf_sweep(S.noise(n, seed), f, 0.5, "bp")
    return stereo(x * np.sin(np.pi * u) ** 1.2, 0.35)


def bars(name):
    return int(round(SHOT_DUR[name] / BEAT))


def score(mix):
    q8 = BEAT / 2
    mix.add("music", 0, S.pad([57, 60, 64], 1.8, bright=900), gain_db=-12, verb=0.5)
    for b in range(3):
        mix.add("music", b * BEAT, S.bass(33, BEAT * 0.8, 0.7), gain_db=-9)
    note_seq(mix, 0.0, [(76, 1), (72, 1), (71, 2)], S.arp, gain_db=-13, verb=0.5)
    mix.add("music", 0.0, S.kick(), gain_db=-6)
    bar_groove(mix, 1.8, [Am, Am, F_], kick_every=2, gain=-2, bright=3200)
    mix.add("music", START["dive"] - 0.1, S.riser(1.2, seed=701), gain_db=-9)
    T0 = START["inA"]
    bar_groove(mix, T0, [Am, Am, F_, F_, Cm_], kick_every=2, gain=-4, bright=2400)
    bar_groove(mix, T0 + 3.0, [Am, Am, F_, F_, Dm], kick_every=1, gain=-3, bright=2800)
    bar_groove(mix, T0 + 6.0, [Dm, Dm, Am, Am, E], kick_every=1, hats=True, gain=-1, bright=3200, snare=True)
    bar_groove(mix, T0 + 9.0, [Am, F_, Dm, E, Am], kick_every=1, hats=True, gain=0, bright=3800, snare=True)
    for i, ch in enumerate((Am, Am, Dm, Am)):
        mix.add("music", T0 + i * 3.0, S.pad([m + 12 for m in ch], 3.0, bright=800), gain_db=-15, verb=0.4)
    note_seq(mix, T0 + 9.0, [(81, 2), (79, 1), (76, 1), (77, 2), (76, 2), (74, 4)], S.lead, gain_db=-12, verb=0.35)
    T0 = START["back"]
    tour = sum(bars(n) for n in ("back",) + TOUR + ("dive2",))
    prog = [Am, Am, F_, F_, Cm_, Cm_, G, G]
    for b in range(tour):
        ch = prog[b % 8]
        tb = T0 + b * BEAT
        mix.add("music", tb, S.bass(ch[0] - 12, BEAT * 0.9, 0.8), gain_db=-9)
        if b % 2 == 0:
            mix.add("music", tb, S.kick(), gain_db=-12)
        for e in range(2):
            mix.add("music", tb + e * q8, S.arp(ch[(b + e) % 3] + 24, q8 * 0.7, 0.5, 2400), gain_db=-14, pan=0.25 - 0.5 * e, verb=0.4)
        if b % 2 == 1:
            mix.add("music", tb + q8, S.hat(seed=b), gain_db=-17)
    for i in range(0, tour, 4):
        mix.add("music", T0 + i * BEAT, S.pad([m + 12 for m in prog[i % 8]], 4 * BEAT + 0.2, bright=900), gain_db=-16, verb=0.4)
    mix.add("music", START["dive2"] - 0.1, S.riser(1.2, seed=703), gain_db=-10)
    # inB: calm lungs, then trouble
    T0 = START["inB"]
    bar_groove(mix, T0, [Am, Am, F_, Cm_], kick_every=2, gain=-4, bright=2600)
    bar_groove(mix, T0 + 2.4, [Dm, Dm, Am, Am, Dm, Dm, E, E, E], kick_every=1, hats=True, gain=-1, bright=3000, snare=True)
    mix.add("music", T0 + 2.4, S.pad([62, 65, 69], 5.2, bright=700), gain_db=-15, verb=0.4)
    # the cure card: hopeful, bright, unhurried
    T0 = START["card"]
    for i, ch in enumerate((F_, Cm_, G, Am)):
        mix.add("music", T0 + i * 1.8, S.pad([m + 12 for m in ch], 1.9, bright=1100), gain_db=-12, verb=0.5)
        mix.add("music", T0 + i * 1.8, S.bass(ch[0] - 12, 1.6, 0.6), gain_db=-11)
    note_seq(mix, T0 + 0.3, [(72, 1), (76, 1), (79, 2), (77, 1), (76, 1), (74, 2), (72, 2), (76, 2)], S.arp, gain_db=-13, verb=0.5)
    # why it works: a busy, ticking factory groove
    T0 = START["why"]
    bar_groove(mix, T0, [Dm, Dm, Am, Am, Dm, Dm], kick_every=2, gain=-4, bright=2600)
    bar_groove(mix, T0 + 3.6, [F_, F_, G, G, E], kick_every=1, hats=True, gain=-2, bright=3200, snare=True)
    # the pill: soft and hopeful
    T0 = START["pill"]
    mix.add("music", T0, S.pad([57, 60, 64], 2.4, bright=1200), gain_db=-8, verb=0.5)
    for b in range(4):
        mix.add("music", T0 + b * BEAT, S.bass(33 + (0, 0, 5, 7)[b], BEAT * 0.9, 0.7), gain_db=-8)
    note_seq(mix, T0 + 0.3, [(72, 1), (76, 1), (79, 1), (84, 1)], S.arp, gain_db=-10, verb=0.5)
    mix.add("music", T0 + 2.4, S.riser(1.2, seed=741), gain_db=-10)
    # inside the cell: tense until the scissors jam, then it opens into major
    T0 = START["inC"]
    bar_groove(mix, T0, [Dm, Dm, F_, E], kick_every=2, gain=-4, bright=2400)
    bar_groove(mix, T0 + 2.4, [Cm_, Cm_, G, G, F_, F_], kick_every=1, hats=True, gain=-2, bright=3400)
    mix.add("music", T0 + 2.4, S.pad([72, 76, 79], 3.6, bright=900), gain_db=-14, verb=0.4)
    A_, D_, E_ = [45, 49, 52], [50, 54, 57], [40, 44, 47]
    T1 = START["inB2"]
    bar_groove(mix, T1, [A_, A_, D_, D_, E_], kick_every=1, hats=True, gain=-1, bright=4400, snare=True)
    mix.add("music", T1, S.pad([69, 73, 76], 3.0), gain_db=-13, verb=0.4)
    T2 = START["well"]
    bar_groove(mix, T2, [A_, D_, A_, E_, A_], kick_every=1, hats=True, gain=0, bright=5200, snare=True)
    mix.add("music", T2, S.pad([69, 73, 76], 3.0, bright=1400), gain_db=-12, verb=0.4)
    note_seq(mix, T2 + 0.3, [(76, 1), (81, 1), (85, 2), (83, 1), (81, 1), (88, 2)], S.lead, gain_db=-9, verb=0.35)
    mix.add("music", DUR - 0.75, S.riser(0.75, seed=37), gain_db=-2)


def sfx(mix, ev):
    def hit(name, t, x, **kw):
        ev.append((name, t)); mix.add("sfx", t, x, **kw)
    # the boy's sounds follow the commonest COVID symptoms (UKHSA/ZOE Omicron data, CDC): dry cough, sore throat,
    # runny nose, aches, shortness of breath only when the lungs are hit. No moaning.
    mix.add("sfx", 0.0, voice("cough_dry"), gain_db=-1, duck=1.0)
    for c in COUGH_AT:
        ev.append(("cough", c))
    mix.add("sfx", 0.1, hiss(1.2, 761), gain_db=-15)
    mix.add("sfx", 1.3, voice("throat_clear"), gain_db=-6)                # sore throat
    mix.add("sfx", 2.5, voice("sniffle"), gain_db=-7)                     # runny nose
    mix.add("sfx", DUR - 0.22, voice("inhale_cough"), gain_db=4)            # the loop: he breathes in... and coughs at frame 0
    for nm in ("dive",):
        mix.add("sfx", START[nm], S.zoom_whoosh(1.0, True, 703), gain_db=-8)
        hit("gulp", START[nm] + 0.95, S.thump(0.35, 90, 38), gain_db=-6, duck=0.6)
        mix.add("sfx", START[nm] + 1.0, S.bubbles(0.8, seed=704), gain_db=-14)
    mix.add("sfx", START["dive2"], S.zoom_whoosh(1.0, True, 705), gain_db=-8)
    mix.add("sfx", START["dive2"] + 0.6, S.whoosh(0.6, 400, 2400, seed=706), gain_db=-11)
    mix.add("sfx", START["back"], S.zoom_whoosh(SHOT_DUR["back"], False, 709), gain_db=-9)
    # inA
    T0 = START["inA"]
    base = Sx.EP_T - 4
    for k, (x, t0) in enumerate(Sx.DROPS):
        ti = t0 + (base - 13 + 20) / Sx.FALL
        hit("splat", T0 + ti, S.splash(0.25, 0.5, seed=705 + k), gain_db=-9, pan=(x - 135) / 200)
        mix.add("sfx", T0 + ti, S.pop(55, 43, 0.08), gain_db=-13)
    mix.add("sfx", T0 + 2.3, S.snap(), gain_db=-10)                       # the spike locks on
    for k in range(5):
        mix.add("sfx", T0 + 2.35 + k * 0.2, S.blip(88, 0.03), gain_db=-18)
    mix.add("sfx", T0 + 3.4, S.whoosh(0.5, 1500, 400, seed=711), gain_db=-14)
    mix.add("sfx", T0 + 3.5, S.bubbles(1.4, seed=712), gain_db=-17)
    for i in range(Sx.NC):
        tb = Sx.t_burst(i)
        if tb is not None and tb < 12.0:
            hit("burst" if i == Sx.I0 else "burst_n", T0 + tb, S.pop(72 + (i % 3) * 2, 88, 0.07),
                gain_db=-10 if i == Sx.I0 else -14, pan=(Sx.cx_(i) - 135) / 200)
            mix.add("sfx", T0 + tb, S.spark_ticks(0.2, seed=720 + i), gain_db=-18)
    # smell signals: soft pings that thin out as the nerve cells go quiet
    for k in range(int(12.0 / 0.3)):
        tt = k * 0.3
        on = [n for n in Sx.NERVES if Sx.nerve_on(n, tt) and 0 <= Sx.cx_(n) < W]
        if on and k % max(1, 6 - len(on)) == 0:
            mix.add("sfx", T0 + tt, S.blip(96 + (k % 3) * 3, 0.025, 0.4), gain_db=-20 + len(on), verb=0.4)
    mix.add("sfx", T0 + 8.8, S.rumble(2.0, seed=730), gain_db=-15)
    for k, (x0, t0, ci) in enumerate(Sx.IMM):
        mix.add("sfx", T0 + t0, S.blip(60 + k * 2, 0.06, 0.5), gain_db=-15, pan=(x0 - 135) / 200)
    # the tour
    for k, (pw, t0) in enumerate(ACHE_SPOTS + [(None, 2.0)]):          # a dull thud as each ache lights up
        mix.add("sfx", START["ache"] + t0, S.thump(0.3, 70 - k * 3, 36), gain_db=-11, pan=(-0.4, 0.4, 0, -0.2, 0.2, 0)[k])
    mix.add("sfx", START["back"] + 0.1, voice("sniff_puzzled"), gain_db=-5)       # he can't smell a thing
    for b in range(5):
        mix.add("sfx", START["ache"] + b * BEAT, heartbeat(), gain_db=-15)
    mix.add("sfx", START["ache"] + 0.35, voice("wince"), gain_db=-11, duck=0.3)   # a sore muscle: a short wince
    # inB: breathing, then wet bubbling as fluid rises, antibodies clicking on
    T0 = START["inB"]
    for k in range(int(SHOT_DUR["inB"] / Lg.BREATH)):
        tb = T0 + k * Lg.BREATH
        wet = 4.6 < k * Lg.BREATH < 8.6
        if tb + 1.1 > DUR - 0.5:
            break                                       # leave the last moment to his breath in, for the loop
        mix.add("sfx", tb, breath_snd(1.1, True, 780 + k), gain_db=-12)
        mix.add("sfx", tb + 1.2, breath_snd(1.1, False, 790 + k), gain_db=-13)
        if wet:
            mix.add("sfx", tb + 0.3, S.bubbles(1.6, seed=800 + k), gain_db=-15)
    mix.add("sfx", T0 + 4.5, voice("breath_labored"), gain_db=-7)               # short of breath while the sacs flood
    for k in range(len(Lg.VIR)):
        mix.add("sfx", T0 + Lg.VIR[k][0] + 1.4, S.pop(60 + k, 50, 0.06), gain_db=-15)
    # the cure card: a chime as the pills appear, a ping per tablet label
    T0 = START["card"]
    for k, m in enumerate((84, 88, 91, 96)):
        mix.add("sfx", T0 + 0.05 + k * 0.06, S.blip(m, 0.12, 0.6), gain_db=-14, verb=0.5)
    mix.add("sfx", T0, S.spark_ticks(0.6, seed=748), gain_db=-15)
    # why it works: the ribosome ticking out beads, a snip at every cut, viruses popping out
    T0 = START["why"]
    for k in range(int(SHOT_DUR["why"] * Cu.RATE)):
        mix.add("sfx", T0 + k / Cu.RATE, S.blip(79 + (k % 4) * 2, 0.02, 0.3), gain_db=-22, pan=-0.3)
    for j in range(20):
        tc = Cu.cut_time(j) - 1.2
        if 0 < tc < SHOT_DUR["why"]:
            hit("snip", T0 + tc, S.snap(), gain_db=-12, pan=0.2)
    for k in range(40):
        tb = Cu.cut_time(3) + Cu.FLY + 0.15 + k * 0.42 - 1.2
        if 0 < tb < SHOT_DUR["why"]:
            mix.add("sfx", T0 + tb, S.pop(64 + k % 5, 70, 0.06), gain_db=-15, pan=0.3)
    # the pill: a sparkle, he swallows, then into his chest
    T0 = START["pill"]
    mix.add("sfx", T0 + 0.3, S.spark_ticks(0.5, seed=752), gain_db=-14)
    mix.add("sfx", T0 + 0.3, S.whoosh(1.0, 600, 1800, seed=753), gain_db=-17)
    mix.add("sfx", T0 + GULP - 0.4, voice("swallow"), gain_db=-2, duck=0.5)
    ev.append(("gulp", T0 + GULP))
    mix.add("sfx", T0 + 2.4, S.zoom_whoosh(1.2, True, 754), gain_db=-9)
    # inside the cell: the factory still snipping, the medicine locks the scissors, the machine winds down
    T0 = START["inC"]
    for j in range(30):
        tc = Cu.cut_time(j) - Cu.OFFSET
        if 0 < tc < Cu.T_DOCK[0]:
            mix.add("sfx", T0 + tc, S.snap(), gain_db=-15, pan=0.2)
    mix.add("sfx", T0 + 0.3, S.bubbles(1.2, seed=760), gain_db=-17)
    for k, td in enumerate(Cu.T_DOCK):
        hit("lock", T0 + td, S.snap(), gain_db=-7, pan=(Cu.SCIS[k]["body"][0] - 135) / 200)
        mix.add("sfx", T0 + td + 0.02, S.blip(76 + k * 4, 0.08, 0.5), gain_db=-12)
    ts = Cu.T_DOCK[0] + Cu.FLY + 0.6
    for k in range(6):                                                  # the copy machine powers down
        mix.add("sfx", T0 + ts + k * 0.15, S.blip(84 - k * 3, 0.07, 0.5), gain_db=-15 - k)
    # inB2: antibodies click on, the virus is gone
    T0 = START["inB2"]
    for k in range(14):
        mix.add("sfx", T0 + k * 0.08, S.blip(84 + (k % 5) * 2, 0.025), gain_db=-17, pan=0.4 - 0.06 * k)
    for k in range(8):
        mix.add("sfx", T0 + 1.2 + k * 0.12, S.blip(72 + k * 2, 0.05, 0.5), gain_db=-17, verb=0.3)
    for k in range(2):
        mix.add("sfx", T0 + k * Lg.BREATH, breath_snd(1.1, True, 840 + k), gain_db=-13)
        mix.add("sfx", T0 + k * Lg.BREATH + 1.2, breath_snd(1.1, False, 850 + k), gain_db=-14)
    # well again: a bright chime, and he laughs
    T0 = START["well"]
    for k, m in enumerate((81, 85, 88, 93)):
        mix.add("sfx", T0 + k * 0.07, S.blip(m, 0.12, 0.6), gain_db=-13, verb=0.5)
    mix.add("sfx", T0 + 0.35, voice("laugh"), gain_db=-3)
    mix.add("sfx", DUR - 0.5, S.zoom_whoosh(0.5, True, 238), gain_db=-18)
    prev = ""
    for name, s, d in SHOTS:
        for t0, v in TAGS.get(name, []):
            if v != prev:
                mix.add("sfx", s + t0, S.tick_tag(), gain_db=-15)
            prev = v
    for sh, t0, t1, s, al, y, k_ in LABELS:
        ch = [69, 73, 76] if sh in ("inB2", "well", "card") or (sh == "inC" and t0 >= 2.3) else [69, 72, 76]
        T = START[sh] + t0
        hit("label", T, S.pop(ch[0] + 12, ch[0] + 31), gain_db=-10, verb=0.2)
        for tt, i in letters(T, s):
            mix.add("sfx", tt, S.blip(ch[i % 3] + 24), gain_db=-14 - (i % 2) * 2, verb=0.1)


def bed_curve():
    room = {"inA": 0.15, "inB": 0.15, "why": 0.15, "inC": 0.15, "inB2": 0.15, "card": 0.1}
    keys = []
    for n_, s_, d_ in SHOTS:
        v = room.get(n_, 0.4)
        keys += [(s_ + 0.01, v), (s_ + d_ - 0.01, v)]
    t = np.arange(S.secs(DUR)) / S.SR
    return np.interp(t, [k[0] for k in keys], [k[1] for k in keys])


def soundtrack(path):
    ev = []
    mix = S.Mix(DUR)
    mix.add("amb", 0, S.wind_bed(DUR, bed_curve(), seed=29), gain_db=-9)
    for nm in ("inA", "inB", "why", "inC", "inB2"):
        for b in range(int(SHOT_DUR[nm] / (2 * BEAT))):
            mix.add("amb", START[nm] + b * 2 * BEAT, heartbeat(), gain_db=-14)
    score(mix)
    sfx(mix, ev)
    n = S.secs(DUR)
    x = mix.render(duck_db=4.0)[:n]
    x = S.shelf(x, 3500, 2.0, high=True)
    x = S.peak_eq(x, 1600, 2.0, 0.7)
    x = S.peak_eq(x, 200, 3.6, 0.8)
    F = S.secs(0.03)
    x[:F] *= np.linspace(0, 1, F)[:, None]
    E = S.secs(0.35)                                        # swell into the loop: the end builds into the cough at frame 0
    x[-E:] *= np.linspace(0.4, 1.0, E)[:, None] ** 1.5
    I, tp, lra = S.master(x, path, ceiling=-2.2)
    return ev, (I, tp, lra)


# ------------------------------------------------------------------ render
def render():
    from PIL import Image
    os.makedirs(OUT, exist_ok=True)
    prerender()
    wav = os.path.join(OUT, NAME + ".wav")
    ev, (I, tp, lra) = soundtrack(wav)
    print(f"soundtrack: {I:.1f} LUFS, TP {tp:.1f} dBTP, LRA {lra:.1f}")
    mp4 = os.path.join(OUT, NAME + ".mp4")
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W*4}x{H*4}", "-r", str(FPS),
                           "-i", "-", "-i", wav, "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", "-movflags", "+faststart", mp4], stdin=subprocess.PIPE)
    boxes, last, img = [], None, None
    n = int(round(DUR * FPS))
    for f in range(n):
        T = f / FPS
        Td = math.floor(T * DRAW_FPS) / DRAW_FPS
        if T >= DUR - LOOP_FRAMES / FPS:
            Td = T
        if Td != last:
            TEXTQ.clear()
            a, name = film_frame(Td, boxes)
            assert a.max() < len(RGB)
            img = draw_textq(RGB[a].repeat(4, 0).repeat(4, 1), TEXTQ)
            last = Td
        ff.stdin.write(img.tobytes())
        if f == 0:
            Image.fromarray(img).save(os.path.join(OUT, "frame0.png"))
    ff.stdin.close(); ff.wait()
    TEXTQ.clear()
    a = shot_frame("inA", 2.8, [])
    Image.fromarray(draw_textq(RGB[a].repeat(4, 0).repeat(4, 1), TEXTQ)).save(os.path.join(OUT, "cover.png"))
    json.dump({"fps": FPS, "dur": DUR, "boxes": boxes, "events": ev, "palette_ok": True,
               "shots": [(n_, s, d) for n_, s, d in SHOTS]}, open(os.path.join(OUT, NAME + ".json"), "w"))
    print("wrote", mp4)


def contact(path, times):
    from PIL import Image
    prerender()
    ims = []
    for T in times:
        TEXTQ.clear()
        a = film_frame(T, [])[0]
        ims.append(draw_textq(RGB[a].repeat(4, 0).repeat(4, 1), TEXTQ)[::2, ::2])
    rows = [np.hstack(ims[i:i + 6]) for i in range(0, len(ims), 6)]
    w = max(r.shape[1] for r in rows)
    rows = [np.pad(r, ((0, 0), (0, w - r.shape[1]), (0, 0))) for r in rows]
    Image.fromarray(np.vstack(rows)).save(path)


if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "sheet":
        contact(sys.argv[2], [1.0, 2.5, 3.3, 4.4, START["dive2"] + 0.9]
                + [START["inA"] + x for x in (0.5, 1.6, 2.7, 5.4, 6.8, 9.0, 10.8)]
                + [START[n] + 1.5 for n in TOUR] + [START["inB"] + x for x in (0.8, 1.7, 4.3, 5.6, 6.8)]
                + [START["card"] + x for x in (1.0, 3.5, 6.5)] + [START["why"] + x for x in (0.8, 2.4, 3.8, 5.0, 6.2)]
                + [START["pill"] + x for x in (1.0, 1.5, 3.2)] + [START["inC"] + x for x in (0.6, 2.6, 3.6, 4.8, 5.8)]
                + [START["inB2"] + x for x in (0.5, 2.0)] + [START["well"] + x for x in (0.3, 1.5, 2.5, 2.9)])
    else:
        render()
