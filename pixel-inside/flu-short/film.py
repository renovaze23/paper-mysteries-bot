"""film.py - Pixel Inside #1, "What the Flu Does Inside You": 60.6 s, 1080x1920, 30 fps (drawn on twos).

Shots (seconds), on a 100 BPM grid (one beat = 0.6 s):

  0.0   hook     DAY 2: the sick boy, a thermometer, a runny nose. "HOW DID IT GET IN?"
  3.0   dive     the camera dives into his nose (a real 3D zoom), the nostril swallows the screen
  4.2   airway   << 2 DAYS EARLIER: viruses land on the lining, mucus traps most, one slips through
  8.4   dock     its spike fits a lock on a cell; the cell pulls it in
  12.0  factory  its genes hijack the cell, the cell builds copies, new viruses leave
  16.2  spread   cell after cell; symptoms start 1-4 days in
  19.8  back     the camera pulls back out of his nose to the boy: most symptoms are his immune fight
  21.6  body tour: zoom in to each part, explain, zoom back out, zoom in to the next:
        fever (forehead), eyes, nose, throat, muscles
  43.2  sneeze   he sneezes: a cloud of droplets; contagious from 1 day before symptoms
  45.6  myth     MYTH: ANTIBIOTICS CURE FLU -> they only kill bacteria
  49.8  fight    >> 1-2 WEEKS: antibodies coat the spikes, a coated virus can't get in
  54.0  memory   memory cells keep a file on it
  57.0  drift    next year the spikes change: the vaccine is updated every year; loops back to frame 0

Facts are textbook level and from CDC / WHO / Mayo Clinic pages (see shots.py and UPLOAD.md).

    python3 film.py            # out/flu_short.mp4, .json, cover.png
    python3 film.py sheet x.png
"""
import json, math, os, random, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(os.path.dirname(os.path.dirname(HERE)), "pixel-disasters")
sys.path.insert(0, ROOT); sys.path.insert(0, HERE)
from px import Canvas, RGB, BAYER, C, text_width  # noqa: E402
import sound as S  # noqa: E402
import shots as X  # noqa: E402
import face as Fc  # noqa: E402

W, H = 270, 480
OUT = os.path.join(HERE, "out")
FPS, DRAW_FPS = 30, 15
BEAT = 0.6
ZIN = 0.6                                      # a zoom in or out takes one beat
_ORDER = [("hook", 3.0), ("dive", 1.2), ("airway", 4.2), ("dock", 3.6), ("factory", 4.2), ("spread", 3.6), ("back", 1.8),
          ("fever", 4.2), ("eyes", 4.2), ("nose", 4.2), ("throat", 4.2), ("muscle", 4.8),
          ("sneeze", 2.4), ("myth", 4.2), ("fight", 4.2), ("memory", 3.0), ("drift", 3.6)]
SHOTS, _t = [], 0.0
for _n, _d in _ORDER:
    SHOTS.append((_n, round(_t, 4), _d)); _t += _d
DUR = round(_t, 4)
START = {n: s for n, s, d in SHOTS}
SHOT_DUR = {n: d for n, s, d in SHOTS}
LETTER = BEAT / 12
LOOP_FRAMES = 10
TH = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]

# the body tour: where the camera goes. q = a point on his head, p = a point on his body
PARTS = {"fever": (dict(q=[0, -0.52, 0.62]), 2.3), "eyes": (dict(q=[0, -0.10, 0.62]), 2.4),
         "nose": (dict(q=[0, 0.24, 0.88]), 3.2), "throat": (dict(p=[0.0, 0.92, 0.1]), 2.3),
         "muscle": (dict(p=[-0.45, 1.25, 0.0]), 1.8)}
NOSTRIL = dict(q=[-0.05, 0.31, 0.80])
DIVE_Z, DIVE_N, TOUR_N = 6.0, 15, 9


def ease(u):
    u = min(1.0, max(0.0, u)); return u * u * (3 - 2 * u)


def lerp(a, b, u):
    return a + (b - a) * u


def dissolve(a, b, u):
    if u <= 0:
        return a
    if u >= 1:
        return b
    return np.where(TH < u * 16, b, a)


# ------------------------------------------------------------------ labels and the time tag (the channel's look)
def time_tag(cv, s):
    x, y = 16, 62
    if not s:
        return
    def tri(x0, d):
        cv.poly([(x0, y), (x0 + 5 * d, y + 3.5), (x0, y + 7)], "white")
    if s.startswith(">>"):
        cv.rect(x - 2, y - 2, x + 15 + text_width(s[2:].strip()), y + 9, "sky0")
        tri(x, 1); tri(x + 5, 1)
        cv.text(x + 14, y, s[2:].strip(), "white")
    elif s.startswith("<<"):
        cv.rect(x - 2, y - 2, x + 15 + text_width(s[2:].strip()), y + 9, "sky0")
        tri(x + 5, -1); tri(x + 10, -1)
        cv.text(x + 14, y, s[2:].strip(), "spark")
    else:
        cv.rect(x - 2, y - 2, x + 2 + text_width(s), y + 9, "sky0")
        cv.text(x, y, s, "white")


def label(cv, x, y, s, tx, ty, typed=None):
    s_vis = s if typed is None else s[:typed]
    w = text_width(s)
    cv.rect(x - 2, y - 2, x + w + 2, y + 9, "sky0")
    cv.text(x, y, s_vis, "white")
    if typed is not None and typed < len(s):
        cv.rect(x + text_width(s_vis) + 1, y, x + text_width(s_vis) + 5, y + 7, "white")
    ax = min(max(tx, x), x + w)
    ay = y + 9 if ty > y else y - 2
    cv.line(ax + 1, ay + 1, tx + 1, ty + 1, "sky0")
    cv.line(ax, ay, tx, ty, "white")
    cv.rect(tx - 1, ty - 1, tx + 2, ty + 2, "white")


def right(s):
    return W - 16 - text_width(s)


HOLD_END = {n: SHOT_DUR[n] - ZIN for n in PARTS}
LABELS = [  # shot, start, end, text, align, y, target key
    ("hook", 0.25, 9, "39°C FEVER", "R", 170, "thermo"),
    ("hook", 0.95, 9, "RUNNY NOSE", "L", 324, "drip"),
    ("hook", 1.85, 9, "HOW DID IT GET IN?", "L", 92, "nostril"),
    ("airway", 0.35, 9, "THE LINING OF HIS NOSE", "L", 92, "lining"),
    ("airway", 1.35, 9, "STICKY MUCUS TRAPS MOST", "R", 112, "mucus"),
    ("airway", 2.55, 9, "ONE SLIPS THROUGH", "L", 132, "one"),
    ("dock", 1.35, 9, "ITS SPIKE FITS A LOCK ON THE CELL", "L", 92, "spike"),
    ("dock", 2.35, 9, "THE CELL PULLS IT INSIDE", "R", 140, "pocket"),
    ("factory", 0.35, 9, "ITS GENES HIJACK THE CELL", "L", 92 - 30, "genes"),
    ("factory", 1.45, 9, "THE CELL BUILDS COPIES", "L", 344, "copies"),
    ("factory", 2.6, 9, "NEW VIRUSES LEAVE TO INFECT MORE", "L", 82, "out"),
    ("spread", 0.35, 9, "CELL AFTER CELL FALLS", "R", 92, "front"),
    ("spread", 1.6, 9, "SYMPTOMS START 1-4 DAYS IN", "L", 140, "sick"),
    ("back", 0.95, 9, "MOST SYMPTOMS = HIS IMMUNE FIGHT", "L", 92, "face"),
    ("fever", 0.75, HOLD_END["fever"], "FEVER: 38-40°C", "L", 92, "gauge"),
    ("fever", 1.75, HOLD_END["fever"], "IMMUNE ALARMS REACH THE BRAIN", "L", 112, "brain"),
    ("eyes", 0.75, HOLD_END["eyes"], "SORE, WATERY EYES", "L", 92, "eye"),
    ("eyes", 1.75, HOLD_END["eyes"], "INFLAMMATION MAKES THEM ACHE", "R", 112, "eye2"),
    ("nose", 0.75, HOLD_END["nose"], "RUNNY, STUFFY NOSE", "L", 92, "drip"),
    ("nose", 1.75, HOLD_END["nose"], "MUCUS TRAPS VIRUSES", "R", 112, "inset"),
    ("throat", 0.75, HOLD_END["throat"], "SORE THROAT, DRY COUGH", "L", 92, "throat"),
    ("throat", 1.75, HOLD_END["throat"], "INFECTED LINING CELLS DIE", "R", 112, "inset"),
    ("muscle", 0.75, HOLD_END["muscle"], "ACHING MUSCLES", "L", 92, "shoulder"),
    ("muscle", 1.65, HOLD_END["muscle"], "IMMUNE CHEMICALS CAUSE THE ACHE", "R", 112, "inset"),
    ("muscle", 2.55, HOLD_END["muscle"], "+ TIRED: ENERGY GOES TO THE FIGHT", "L", 132, "inset"),
    ("sneeze", 1.35, 9, "1 SNEEZE: A CLOUD OF DROPLETS", "L", 92, "spray"),
    ("sneeze", 1.85, 9, "CONTAGIOUS 1 DAY BEFORE SYMPTOMS", "L", 112, "face"),
    ("fight", 0.35, 9, "ANTIBODIES LOCK ONTO THE SPIKES", "L", 92, "ab"),
    ("fight", 2.55, 9, "A COATED VIRUS CAN'T GET IN", "R", 112, "bounce"),
    ("memory", 0.35, 9, "MEMORY CELLS KEEP A FILE ON IT", "L", 92, "cell"),
    ("memory", 1.55, 9, "SAME FLU AGAIN? BEATEN FAST", "R", 112, "file"),
    ("drift", 0.35, 9, "BUT FLU KEEPS CHANGING ITS SPIKES", "L", 92, "spike"),
    ("drift", 1.75, 9, "SO THE VACCINE IS UPDATED YEARLY", "L", 112, "virus"),
]
TAGS = {"hook": [(0, "DAY 2")], "dive": [(0, "DAY 2")], "airway": [(0, "<< 2 DAYS EARLIER")], "spread": [(0, ">> NEXT 2 DAYS")],
        "back": [(0.2, "DAY 2")], "fever": [(0, "DAY 2")], "eyes": [(0, "DAY 2")], "nose": [(0, "DAY 2")],
        "throat": [(0, "DAY 2")], "muscle": [(0, "DAY 2")], "sneeze": [(0, "DAY 2")], "fight": [(0, ">> 1-2 WEEKS")],
        "drift": [(0, ">> NEXT YEAR")]}


def tag_for(shot, t):
    s = ""
    for t0, v in TAGS.get(shot, []):
        if t >= t0:
            s = v
    return s


def draw_labels(cv, shot, t, boxes, pts):
    for sh, t0, t1, s, al, y, key in LABELS:
        if sh != shot or t < t0 or t >= t1:
            continue
        x = 16 if al == "L" else right(s)
        tx, ty = pts[key]
        n = min(len(s), int((t - t0 - 0.06) / LETTER) + 1) if t - t0 >= 0.06 else 0
        label(cv, x, y, s, int(tx), int(ty), typed=n if n < len(s) else None)
        boxes.append((x - 2, y - 2, x + text_width(s) + 2, y + 9))


def letters(t0, s):
    return [(t0 + 0.06 + i * LETTER, i) for i, ch in enumerate(s) if ch != " "]


# ------------------------------------------------------------------ the camera on the boy
def zlevel(u, Z, n):
    """Zoom for progress u (0..1): geometric steps, eased, snapped to n levels so frames are reused."""
    i = int(round(ease(u) * (n - 1)))
    return Z ** (i / (n - 1))


def focus(spec):
    return tuple(float(v) for v in Fc.screen_point("sick", **spec))


def zoom_job(state, z, F, Z):
    if z <= 1.0001:
        return (state, 1.0, (135.0, 222.0), 1.0)
    return (state, round(z, 4), F, Z)


def boy(state, t, z, F, Z, drip=True):
    job = zoom_job(state, z, F, Z)
    return Fc.render_zoom(job[0], t, job[1], job[2], job[3], drip=drip)


def shiver(cv, gr, t):
    if int(t * 15) % 2:
        fig = gr != Fc.BACK
        sh = np.roll(np.where(fig, cv.a, 255), 1, axis=1)
        cv.a[sh != 255] = sh[sh != 255]


def lens(cv, cx, cy, R, src, sx, sy, link=None):
    """A round magnifier inset: copies a circle of src (an index array) centred at (sx, sy)."""
    yy, xx = np.mgrid[0:H, 0:W]
    m = (xx - cx) ** 2 + (yy - cy) ** 2 < R * R
    ys = np.clip(yy - cy + sy, 0, H - 1).astype(int); xs = np.clip(xx - cx + sx, 0, W - 1).astype(int)
    if link:
        cv.line(link[0] + 1, link[1] + 1, cx + 1, cy + 1, "sky0"); cv.line(link[0], link[1], cx, cy, "white")
        cv.disc(link[0], link[1], 3, "white")
    cv.disc(cx + 2, cy + 3, R + 3, "sky0")
    cv.disc(cx, cy, R + 3, "white")
    cv.a[m] = src[ys[m], xs[m]]
    ring = ((xx - cx) ** 2 + (yy - cy) ** 2 < (R + 1) ** 2) & ~m
    cv.a[ring] = C["sky0"]


def f_hook(t, boxes):
    cv, prj, prjw, head, gr = boy("sick", t, 1.0, None, 1.0)
    shiver(cv, gr, t)
    pts = {"thermo": prj([0.56, 0.735, 1.02]), "drip": prj([-0.06, 0.40, 0.84]), "nostril": prj(NOSTRIL["q"])}
    return cv, pts


def f_dive(t):
    F = focus(NOSTRIL)
    u = min(1.0, t / 1.0)
    z = zlevel(u ** 1.6 if u < 1 else 1.0, DIVE_Z, DIVE_N)
    cv, prj, *_ = boy("sick", t, z, F, DIVE_Z)
    if t > 0.75:                                                     # the nostril swallows the screen
        nx, ny = prj(NOSTRIL["q"])
        r = (ease((t - 0.75) / 0.45)) ** 2 * 420
        cv.disc(nx, ny, r, "sk0")
    return cv, {}


def f_back(t):
    F = focus(NOSTRIL)
    u = min(1.0, t / 0.9)
    z = zlevel(1 - u, DIVE_Z, DIVE_N)
    cv, prj, prjw, head, gr = boy("sick", t, z, F, DIVE_Z)
    if t < 0.35:
        nx, ny = prj(NOSTRIL["q"])
        yy, xx = np.mgrid[0:H, 0:W]
        cv.a[np.hypot(xx - nx, yy - ny) > (t / 0.35) ** 2 * 420] = C["sk0"]
    return cv, {"face": prj([-0.15, -0.35, 0.62])}


def tour_zoom(name, t):
    d = SHOT_DUR[name]
    spec, Z = PARTS[name]
    if t < ZIN:
        u = t / ZIN
    elif t > d - ZIN:
        u = (d - t) / ZIN
    else:
        u = 1.0
    return zlevel(u, Z, TOUR_N), focus(spec), Z, (ZIN <= t <= d - ZIN)


def appear(name, t, delay=0.05):
    """0..1: how far the overlays are in (they pop in after the zoom lands and out before it leaves)."""
    d = SHOT_DUR[name]
    return ease((t - ZIN - delay) / 0.25) * ease((d - ZIN - t) / 0.15)


def f_tour(name, t):
    z, F, Z, hold = tour_zoom(name, t)
    cv, prj, prjw, head, gr = boy("sick", t, z, F, Z)
    a = appear(name, t)
    pts = {}
    if name == "fever":
        fp = prj([0, -0.52, 0.66])
        if a > 0:
            for k in range(6):                                       # heat rising off him
                ph = (t * 0.9 + k / 6) % 1.0
                x0 = fp[0] + (k - 2.5) * 26
                y0 = fp[1] - 50 - ph * 120
                if ph < 0.85:
                    for j in range(14):
                        cv.rect(x0 + 3 * math.sin(j * 0.7 + t * 6 + k), y0 + j, x0 + 2 + 3 * math.sin(j * 0.7 + t * 6 + k), y0 + j + 1, "bs5" if (j + k) % 3 else "fr0")
            rnd = random.Random(7)
            for k in range(5):                                       # sweat beads running down
                bx = fp[0] + rnd.uniform(-60, 50); by = fp[1] + rnd.uniform(-20, 40) + ((t * 14 + k * 9) % 30)
                cv.disc(bx, by, 3, "ai1"); cv.px(bx - 1, by - 1, "bs5"); cv.px(bx + 1, by + 2, "pk2")
            gx, gy0, gy1 = 236, 170, 300                             # the thermometer gauge
            lvl = lerp(0.3, 0.88, ease((t - ZIN - 0.2) / 1.6)) * a
            cv.rect(gx - 7, gy0 - 2, gx + 8, gy1 + 2, "sk0"); cv.rect(gx - 5, gy0, gx + 6, gy1, "bs5")
            cv.disc(gx, gy1 + 10, 12, "sk0"); cv.disc(gx, gy1 + 10, 10, "fr0")
            cv.rect(gx - 2, gy1 - (gy1 - gy0) * lvl, gx + 3, gy1 + 2, "fr0")
            for k in range(7):
                cv.line(gx + 7, gy0 + k * 20, gx + 10, gy0 + k * 20, "sk0")
            temp = 37 + 2.4 * ease((t - ZIN - 0.2) / 1.6)
            s_ = f"{temp:.1f}°C"
            cv.rect(gx - 34, gy1 + 26, gx + 12, gy1 + 38, "sky0"); cv.text(gx - 31, gy1 + 28, s_, "white")
            pts = {"gauge": (gx - 5, gy1 - (gy1 - gy0) * lvl), "brain": (fp[0] - 20, fp[1] - 10)}
    elif name == "eyes":
        c0, c1 = Fc.EYES[0], Fc.EYES[1]
        if a > 0:
            pool = ease((t - ZIN) / 1.2)
            for c in (c0, c1):                                       # tears welling along the lower lid
                for k in range(-8, 9):
                    qx = c[0] + k * 0.012
                    yy_ = c[1] + 0.088 - 1.15 * (k * 0.012) ** 2
                    x, y = prj([qx, yy_ + 0.004, 0.66])
                    if abs(k) <= 8 * pool:
                        cv.rect(x, y - 1, x + 3, y + 2, "ai1"); cv.px(x + 1, y - 1, "bs5")
            for k in range(2):                                       # a tear running down his cheek
                ph = ((t - ZIN - 0.8 - k * 1.1) % 2.2) / 2.2 if t - ZIN > 0.8 + k * 1.1 else -1
                if 0 <= ph < 1:
                    c = c0
                    x, y = prj([c[0] - 0.13 + 0.02 * ph, c[1] + 0.06 + 0.5 * ph, 0.56 - 0.05 * ph])
                    cv.disc(x, y, 3, "ai1"); cv.disc(x, y - 2, 2, "ai1"); cv.px(x - 1, y - 1, "bs5")
        pts = {"eye": prj([c0[0], c0[1] - 0.02, 0.69]), "eye2": prj([c1[0] - 0.05, c1[1] - 0.06, 0.66])}
    elif name == "nose":
        if a > 0:
            src = X.airway(2.0 + t * 0.5)[0].a
            lens(cv, 196, 214, int(46 * a) + 1, src, 150, 300, link=prj([-0.1, 0.30, 0.80]) if a > 0.9 else None)
        pts = {"drip": prj([-0.06, 0.42, 0.84]), "inset": (170, 176)}
    elif name == "throat":
        tp = prjw([0.0, 0.92, 0.12])
        if a > 0:
            yy, xx = np.mgrid[0:H, 0:W]
            pulse = 0.55 + 0.45 * math.sin(t * 2 * math.pi / BEAT)
            d = ((xx - tp[0]) / 70) ** 2 + ((yy - tp[1]) / 50) ** 2
            m = (gr == Fc.SKIN) & (d < 1) & (TH < (1 - d) * 11 * pulse * a)
            cv.a[m] = C["sr2"]
            cv.a[m & (TH < 2)] = C["sr1"]
            for k, tc in enumerate(COUGH_T):                         # coughs: a puff from his mouth
                u = t - tc
                if 0 <= u < 0.5:
                    mx, my = prj([0.18, 0.54, 0.74])
                    rnd = random.Random(30 + k)
                    for j in range(24):
                        ang = rnd.uniform(-0.6, 0.5); v = rnd.uniform(20, 90) * (1 - math.exp(-u * 6))
                        cv.disc(mx + math.cos(ang) * v, my + math.sin(ang) * v, 1 + j % 2, "ai2" if j % 3 else "bs5")
            tc_ = Canvas(W, H)
            X.tissue_bg(tc_, 0, 260, seed=21)
            X.lining(tc_, 260, t, cw=22, ch=70, infected=lambda i: 1.0 if i % 2 else 0.35, mucus=False)
            lens(cv, 200, 200, int(44 * a) + 1, tc_.a, 140, 262, link=(tp[0] + 20, tp[1] - 10) if a > 0.9 else None)
        pts = {"throat": tp, "inset": (172, 166)}
    elif name == "muscle":
        sp = prjw([-0.62, 1.34, 0.05])
        if a > 0:
            for k in range(3):                                       # ache rings, one per beat
                ph = ((t + k * BEAT / 3) % BEAT) / BEAT
                r = 8 + ph * 40
                for j in range(40):
                    an = 2 * math.pi * j / 40
                    if (j + int(t * 15)) % 3:
                        px_, py_ = sp[0] + math.cos(an) * r, sp[1] + math.sin(an) * r * 0.6
                        cv.rect(px_, py_, px_ + 2, py_ + 2, "fr0" if ph < 0.5 else "sr2")
            lens(cv, 190, 214, int(46 * a) + 1, muscle_inside(t), 135, 240, link=sp if a > 0.9 else None)
        pts = {"shoulder": sp, "inset": (166, 176)}
    return cv, pts


COUGH_T = (1.5, 2.5)


def muscle_inside(t):
    """Muscle fibres under the lens: striped bundles, cytokine sparks drifting in, the fibres throbbing."""
    cv = Canvas(W, H)
    cv.rect(0, 0, W, H, "sr0")
    throb = 0.5 + 0.5 * math.sin(t * 2 * math.pi / BEAT)
    for k in range(9):
        y0 = 180 + k * 12
        for x in range(60, 210):
            y = y0 + 3 * math.sin(x * 0.05 + k)
            cv.rect(x, y, x + 1, y + 9, "sr1")
            if (x + k * 3) % 6 == 0:
                cv.rect(x, y + 1, x + 1, y + 8, "sr2" if throb > 0.5 else "sr1")
            cv.px(x, y, "sr3" if throb > 0.6 else "sr2")
    rnd = random.Random(9)
    for k in range(18):
        ph = (t * 0.5 + k / 18) % 1.0
        x = 80 + rnd.uniform(0, 110) + 10 * math.sin(t * 3 + k); y = 190 + ph * 100
        cv.rect(x - 1, y - 1, x + 2, y + 2, "ln" if k % 2 else "vo3")
    return cv.a


def f_sneeze(t):
    state = "pre" if t < 0.9 else "sneeze"
    cv, prj, prjw, head, gr = boy(state, t, 1.0, None, 1.0)
    pts = {"face": prj([-0.2, -0.45, 0.6]), "spray": (190, 300)}
    if state == "sneeze":
        u = t - 0.9
        if u < 0.12:                                                 # the jolt
            cv.a[:] = np.roll(cv.a, -2, axis=0)
        rnd = random.Random(11)
        ox, oy = prj([0, 0.47, 0.88])
        for k in range(220):
            an = rnd.uniform(-1.0, 1.2); vv = rnd.uniform(15, 190) * (1 - math.exp(-u * 3.5))
            x, y = ox + math.cos(an) * vv, oy + math.sin(an) * vv * 0.8 + 20 * u * u * (k % 3)
            cv.disc(x, y, 1 if k % 3 else 1.6, "ai1" if k % 4 else "bs5")
        pts["spray"] = (ox + 90 * (1 - math.exp(-u * 3.5)), oy + 30)
    return cv, pts


# ------------------------------------------------------------------ assembling the film
DRAW = {"airway": X.airway, "dock": X.dock, "factory": X.factory, "spread": X.spread, "myth": X.myth,
        "fight": X.fight, "memory": X.memory, "drift": X.drift}


def shot_frame(name, t, boxes):
    if name == "hook":
        cv, pts = f_hook(t, boxes)
    elif name == "dive":
        cv, pts = f_dive(t)
    elif name == "back":
        cv, pts = f_back(t)
    elif name in PARTS:
        cv, pts = f_tour(name, t)
    elif name == "sneeze":
        cv, pts = f_sneeze(t)
    else:
        cv, pts = DRAW[name](t)
    time_tag(cv, tag_for(name, t))
    draw_labels(cv, name, t, boxes, pts)
    if name == "myth":
        boxes.append((12, 102, 18 + text_width("ANTIBIOTICS CURE FLU", 2), 232))
    return cv.a


TRANS = {"airway": 0.3, "dock": 0.2, "factory": 0.2, "spread": 0.2, "myth": 0.15, "fight": 0.3, "memory": 0.3, "drift": 0.3}


def film_frame(T, boxes):
    for i, (name, s, d) in enumerate(SHOTS):
        if s <= T < s + d or i == len(SHOTS) - 1:
            t = min(T - s, d - 1e-6)
            a = shot_frame(name, t, boxes)
            td = TRANS.get(name, 0)
            if td and t < td and i > 0:
                pn, ps, pd = SHOTS[i - 1]
                a = dissolve(shot_frame(pn, pd - 1 / DRAW_FPS, []), a, ease(t / td))
            if i == len(SHOTS) - 1:
                end = d - LOOP_FRAMES / FPS
                if t >= end:
                    a = dissolve(a, shot_frame("hook", 0.0, []), (t - end) / (LOOP_FRAMES / FPS))
            return a, name


def zoom_jobs():
    """Every ray-marched picture of him the film needs (rendered up front, in parallel, cached on disk)."""
    jobs = {zoom_job("sick", 1.0, None, 1.0), zoom_job("pre", 1.0, None, 1.0), zoom_job("sneeze", 1.0, None, 1.0)}
    F = focus(NOSTRIL)
    for i in range(DIVE_N):
        jobs.add(zoom_job("sick", DIVE_Z ** (i / (DIVE_N - 1)), F, DIVE_Z))
    for name, (spec, Z) in PARTS.items():
        for i in range(TOUR_N):
            jobs.add(zoom_job("sick", Z ** (i / (TOUR_N - 1)), focus(spec), Z))
    return sorted(jobs, key=str)


def prerender():
    from multiprocessing import Pool
    jobs = [j for j in zoom_jobs() if not os.path.exists(os.path.join(Fc.CACHE_DIR, Fc.zoom_key(*j) + ".npz"))]
    print(f"ray-marching {len(jobs)} pictures of him")
    if jobs:
        with Pool(4) as pl:
            pl.map(Fc.zoom_base, jobs)


# ------------------------------------------------------------------ sound
def nz(dur, seed, lo, hi):
    return S.bp(S.noise(S.secs(dur), seed), lo, hi)


def stereo(x, g=0.5):
    y = x[:, None] * np.ones((1, 2))
    return y / (np.abs(y).max() + 1e-9) * g


def inhale(dur=0.65, seed=700):
    """'Ahh-': a breathy rise - noise through a bandpass that climbs, swelling."""
    n = S.secs(dur); u = np.linspace(0, 1, n)
    x = S.svf_sweep(S.noise(n, seed), 500 * (2400 / 500) ** u, 0.6, "bp")
    tt = np.arange(n) / S.SR
    tone = 0.25 * np.sin(2 * np.pi * (180 + 160 * u) * tt) * u
    return stereo((x * 0.8 + tone) * u ** 1.5, 0.45)


def choo(seed=710):
    """'-CHOO': a hard noisy burst with a low thump, the spray hiss after it."""
    n = S.secs(0.55); tt = np.arange(n) / S.SR
    burst = S.hp(S.noise(n, seed), 900) * np.exp(-tt * 9)
    body = S.lp(S.noise(n, seed + 1), 700) * np.exp(-tt * 14)
    thump = np.sin(2 * np.pi * (140 * np.exp(-tt * 8) + 50) * tt) * np.exp(-tt * 18)
    return stereo(S.sat(burst * 0.8 + body + thump * 0.8, 1.6) * np.minimum(1, tt / 0.004), 0.8)


def cough(seed=720):
    n = S.secs(0.22); tt = np.arange(n) / S.SR
    x = S.bp(S.noise(n, seed), 250, 1800) * np.exp(-tt * 16) + 0.6 * np.sin(2 * np.pi * 120 * tt) * np.exp(-tt * 25)
    return stereo(S.sat(x * np.minimum(1, tt / 0.003), 1.4), 0.7)


def sniff(seed=730):
    n = S.secs(0.3); u = np.linspace(0, 1, n)
    x = S.bp(S.noise(n, seed), 1500, 5000) * np.sin(np.pi * u) ** 0.8
    return stereo(x, 0.35)


def heartbeat():
    n = S.secs(0.45); tt = np.arange(n) / S.SR
    def lub(t0, f, g):
        x = np.zeros(n); i = S.secs(t0); m = n - i
        tl = tt[:m]
        x[i:] = g * np.sin(2 * np.pi * f * tl) * np.exp(-tl * 22) * np.minimum(1, tl / 0.004)
        return x
    return stereo(lub(0, 55, 1.0) + lub(0.17, 48, 0.7), 0.7)


def beep(m=96, dur=0.09):
    n = S.secs(dur); tt = np.arange(n) / S.SR
    x = np.sign(np.sin(2 * np.pi * S.midi_hz(m) * tt)) * 0.5 * np.minimum(1, (dur - tt) / 0.01)
    return stereo(S.lp(x, 5000), 0.4)


def buzzer(dur=0.36):
    n = S.secs(dur)
    x = S.saw(98, n) + S.saw(103.5, n)
    x = S.sat(S.lp(x, 1800), 2.0) * S.env_adsr(n, 0.005, 0.05, 0.85, 0.06)
    return stereo(x, 0.7)


def hiss(dur, seed=740):
    n = S.secs(dur); u = np.linspace(0, 1, n)
    return stereo(S.bp(S.noise(n, seed), 3000, 8000) * np.sin(np.pi * u), 0.3)


def note_seq(mix, t0, seq, fn, **kw):
    t = t0
    for m, l in seq:
        if m:
            mix.add("music", t, fn(m, l * BEAT / 2 * 0.92), **kw)
        t += l * BEAT / 2


def bar_groove(mix, T0, chords, kick_every=2, hats=False, arp_oct=24, gain=0, bright=3200, ex=1, snare=False):
    q8, q16 = BEAT / 2, BEAT / 4
    for b, ch in enumerate(chords):
        tb = T0 + b * BEAT
        mix.add("music", tb, S.bass(ch[0] - 12, BEAT * 0.9, 0.85), gain_db=-8 + gain)
        if kick_every and b % kick_every == 0:
            mix.add("music", tb, S.kick(), gain_db=-10 + gain)
        for s_ in range(4 if ex else 2):
            st = q16 if ex else q8
            mix.add("music", tb + s_ * st, S.arp(ch[s_ % 3] + arp_oct + 12 * (s_ == 3), st * 0.85, 0.25, bright),
                    gain_db=-12 + gain, pan=0.3 - 0.6 * (s_ % 2), verb=0.3)
        if hats:
            mix.add("music", tb + q8, S.hat(seed=b), gain_db=-14 + gain, pan=0.2)
        if snare and b % 2 == 1:
            mix.add("music", tb, S.snare(), gain_db=-15 + gain)


Am, F_, Cm_, G, Em, Dm, E, D = [45, 48, 52], [41, 45, 48], [48, 52, 55], [43, 47, 50], [40, 43, 47], [38, 41, 45], [40, 44, 47], [38, 42, 45]


def bars(name):
    return int(round(SHOT_DUR[name] / BEAT))


def score(mix):
    q8 = BEAT / 2
    # hook: sick and slow. A minor pad, a lonely music-box line, a low pulse.
    mix.add("music", 0, S.pad([57, 60, 64], 3.0, bright=900), gain_db=-12, verb=0.5)
    for b in range(bars("hook")):
        mix.add("music", b * BEAT, S.bass(33, BEAT * 0.8, 0.7), gain_db=-9)
    note_seq(mix, 0.3, [(76, 2), (72, 1), (71, 1), (69, 3), (0, 1), (72, 1), (71, 1)], S.arp, gain_db=-12, verb=0.5)
    mix.add("music", START["dive"] - 0.1, S.riser(1.2, seed=701), gain_db=-9)
    # inside: a curious, bubbling groove (A minor -> F -> C -> G), the heartbeat under it
    T0 = START["airway"]
    bar_groove(mix, T0, [Am, Am, F_, F_, Cm_, G, Am], kick_every=2, gain=-3, bright=2600)
    mix.add("music", T0, S.pad([57, 60, 64], 4.2, bright=800), gain_db=-16, verb=0.4)
    T0 = START["dock"]
    bar_groove(mix, T0, [Dm, Dm, Am, Am, E, E], kick_every=1, gain=-2, bright=2800)
    T0 = START["factory"]
    bar_groove(mix, T0, [Am, Am, F_, F_, Dm, E, E], kick_every=1, hats=True, gain=-1, bright=3400, snare=True)
    note_seq(mix, T0 + 1.2, [(81, 2), (79, 1), (76, 1), (77, 2), (76, 2), (74, 2), (76, 4)], S.lead, gain_db=-13, verb=0.35)
    T0 = START["spread"]
    bar_groove(mix, T0, [Am, Am, F_, F_, G, E], kick_every=1, hats=True, gain=0, bright=3800, snare=True)
    mix.add("music", START["back"] - 0.6, S.riser(0.6, seed=702), gain_db=-12)
    # the body tour: one bed under all of it, a gentle march - each part gets its own two-note answer
    T0 = START["back"]
    tour = sum(bars(n) for n in ("back", "fever", "eyes", "nose", "throat", "muscle"))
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
    for k, n_ in enumerate(("fever", "eyes", "nose", "throat", "muscle")):
        note_seq(mix, START[n_] + ZIN + 0.6, [(76 - 2 * (k % 2), 2), (72, 2), (74, 4)], S.lead, gain_db=-15, verb=0.4)
    # sneeze: everything holds its breath on the "ahh-", then the whole band lands on "CHOO"
    T0 = START["sneeze"]
    mix.add("music", T0, S.pad([57, 60, 64, 69], 0.9, bright=700), gain_db=-15, verb=0.3)
    mix.add("music", T0 + 0.9, S.kick(), gain_db=-6)
    bar_groove(mix, T0 + 1.2, [Am, F_], kick_every=1, gain=0, bright=3600)
    # myth: tick, stop, then the build
    T0 = START["myth"]
    for b in (0, 1):
        tb = T0 + b * BEAT
        for e in range(2):
            mix.add("music", tb + e * q8, S.bass(40, q8 * 0.7, 0.7), gain_db=-9)
        for s_ in range(4):
            mix.add("music", tb + s_ * BEAT / 4, S.hat(seed=60 + b * 4 + s_), gain_db=-15 - 3 * (s_ % 2))
    bar_groove(mix, T0 + 3 * BEAT, [Dm, Dm, E, E], kick_every=1, gain=0, bright=3000)
    # fight + memory: the turn to A major - bright, winning
    A_, D_, E_ = [45, 49, 52], [50, 54, 57], [40, 44, 47]
    T0 = START["fight"]
    bar_groove(mix, T0, [A_, A_, D_, D_, E_, E_, A_], kick_every=1, hats=True, gain=0, bright=5000, snare=True)
    mix.add("music", T0, S.pad([69, 73, 76], 4.2), gain_db=-12, verb=0.4)
    note_seq(mix, T0 + 0.6, [(76, 1), (81, 1), (85, 2), (83, 1), (81, 1), (83, 3), (81, 1), (80, 2), (81, 4)], S.lead, gain_db=-9, verb=0.35)
    T0 = START["memory"]
    bar_groove(mix, T0, [D_, D_, A_, A_, E_], kick_every=2, hats=True, gain=-1, bright=4500)
    mix.add("music", T0, S.pad([66, 69, 74], 3.0), gain_db=-13, verb=0.4)
    # drift: back to minor - it isn't over; the riser into the loop
    T0 = START["drift"]
    mix.add("music", T0, S.pad([57, 60, 64], 3.6, bright=900), gain_db=-12, verb=0.5)
    for b in range(bars("drift")):
        mix.add("music", T0 + b * BEAT, S.bass(33, BEAT * 0.8, 0.7), gain_db=-10)
    note_seq(mix, T0 + 0.6, [(76, 2), (72, 1), (71, 1), (69, 4)], S.arp, gain_db=-12, verb=0.5)
    mix.add("music", DUR - 0.75, S.riser(0.75, seed=37), gain_db=-7)


def sfx(mix, ev):
    def hit(name, t, x, **kw):
        ev.append((name, t)); mix.add("sfx", t, x, **kw)
    # hook: the thermometer beeps, a sniff, shivers
    hit("beep", 0.25, beep(96), gain_db=-12)
    mix.add("sfx", 0.40, beep(96), gain_db=-12)
    mix.add("sfx", 0.55, beep(100, 0.2), gain_db=-12)
    mix.add("sfx", 1.0, sniff(731), gain_db=-10)
    mix.add("sfx", 2.3, sniff(732), gain_db=-12)
    # dive: the zoom, then a wet gulp as the nostril closes over
    mix.add("sfx", START["dive"], S.zoom_whoosh(1.0, True, 703), gain_db=-8)
    hit("gulp", START["dive"] + 0.95, S.thump(0.35, 90, 38), gain_db=-6, duck=0.6)
    mix.add("sfx", START["dive"] + 1.0, S.bubbles(0.8, seed=704), gain_db=-14)
    # airway: viruses landing in mucus (soft plops), one slipping through
    T0 = START["airway"]
    for k in range(9):
        tl = k * 0.25 + (X.LIN_Y - 138) / 140
        mix.add("sfx", T0 + tl, S.pop(60 - k % 3, 48, 0.08), gain_db=-17, pan=0.3 - 0.07 * k)
    mix.add("sfx", T0 + 2.5, S.whoosh(0.4, 1500, 500, seed=705), gain_db=-16)
    # dock: the click of the lock, the cell pulling it in
    T0 = START["dock"]
    hit("click", T0 + 1.4, S.snap(0, seed=706), gain_db=-8, duck=0.4)
    mix.add("sfx", T0 + 1.4, S.pop(79, 91, 0.06), gain_db=-12)
    mix.add("sfx", T0 + 2.2, S.whoosh(1.4, 700, 200, seed=707), gain_db=-13)
    mix.add("sfx", T0 + 2.4, S.bubbles(1.0, seed=708), gain_db=-17)
    # factory: the copier running - quick machine ticks, then each new virus popping off
    T0 = START["factory"]
    for k in range(int(3.0 / 0.15)):
        mix.add("sfx", T0 + 1.0 + k * 0.15, S.blip(60 + (k % 4) * 3, 0.03), gain_db=-19, pan=0.3 - 0.6 * (k % 2))
    for k in range(5):
        mix.add("sfx", T0 + 2.5 + k * 0.33, S.pop(67 + k, 86 + k, 0.07), gain_db=-15)
    # spread: cells falling, pop pop pop
    T0 = START["spread"]
    for k in range(8):
        mix.add("sfx", T0 + 0.25 + k * 0.42, S.pop(55 + k, 70 + k, 0.08), gain_db=-15, pan=-0.4 + 0.1 * k)
    # back: out of the nose
    mix.add("sfx", START["back"], S.zoom_whoosh(0.9, False, 709), gain_db=-9)
    # the tour: a whoosh on every zoom in and out
    for n_ in PARTS:
        mix.add("sfx", START[n_], S.zoom_whoosh(ZIN, True, 711 + len(n_)), gain_db=-11)
        mix.add("sfx", START[n_] + SHOT_DUR[n_] - ZIN, S.zoom_whoosh(ZIN, False, 721 + len(n_)), gain_db=-13)
    T0 = START["fever"]
    mix.add("sfx", T0 + ZIN + 0.1, hiss(2.6), gain_db=-16)
    for k in range(4):
        mix.add("sfx", T0 + ZIN + 0.3 + k * 0.4, beep(88 + 2 * k, 0.05), gain_db=-17)
    T0 = START["eyes"]
    for k in range(2):
        mix.add("sfx", T0 + ZIN + 0.8 + k * 1.1 + 0.05, S.bubbles(0.3, seed=730 + k), gain_db=-15)
    T0 = START["nose"]
    mix.add("sfx", T0 + ZIN + 0.2, sniff(741), gain_db=-8)
    mix.add("sfx", T0 + ZIN + 1.6, sniff(742), gain_db=-10)
    T0 = START["throat"]
    for k, tc in enumerate(COUGH_T):
        hit("cough", T0 + tc, cough(750 + k), gain_db=-5, duck=0.5)
    T0 = START["muscle"]
    for b in range(int((SHOT_DUR["muscle"] - 2 * ZIN) / BEAT)):
        mix.add("sfx", T0 + ZIN + b * BEAT, heartbeat(), gain_db=-12)
    # sneeze
    T0 = START["sneeze"]
    mix.add("sfx", T0 + 0.25, inhale(0.65), gain_db=-6)
    hit("choo", T0 + 0.9, choo(), gain_db=-2, duck=1.0)
    mix.add("sfx", T0 + 1.0, hiss(0.9, 760), gain_db=-12)
    # myth: header, claim, buzzer, the answer, the pill bouncing off
    T0 = START["myth"]
    hit("pop", T0 + 0.1, S.pop(64, 83), gain_db=-10, verb=0.2)
    for i, ch in enumerate("ANTIBIOTICS CURE FLU"):
        if ch != " ":
            mix.add("sfx", T0 + 0.2 + i * 0.04, S.blip([64, 67, 71][i % 3] + 24), gain_db=-16, verb=0.1)
    hit("buzzer", T0 + 1.2, buzzer(), gain_db=-8, duck=1.0)
    mix.add("sfx", T0 + 1.6, S.spark_ticks(0.3, seed=770), gain_db=-12)
    hit("answer", T0 + 1.8, S.thump(0.35, 120, 45), gain_db=-6, duck=0.8)
    mix.add("sfx", T0 + 2.3, S.pop(84, 72, 0.08), gain_db=-12)
    # fight: antibodies clicking on; the bounce
    T0 = START["fight"]
    for k in range(10):
        mix.add("sfx", T0 + 0.5 + k * 0.2, S.blip(84 + (k % 5) * 2, 0.025), gain_db=-17, pan=0.4 - 0.08 * k)
    hit("bounce", T0 + 3.1, S.pop(76, 64, 0.1), gain_db=-10)
    # memory: the file saves
    T0 = START["memory"]
    mix.add("sfx", T0 + 0.8, S.whoosh(0.4, 600, 2400, seed=780), gain_db=-14)
    for k, m in enumerate((84, 88, 91)):
        mix.add("sfx", T0 + 1.6 + k * 0.08, S.blip(m, 0.06, 0.5), gain_db=-12, verb=0.3)
    # drift: the spikes morph, the old antibody slides off
    T0 = START["drift"]
    mix.add("sfx", T0 + 0.6, S.whoosh(0.6, 400, 1800, seed=790), gain_db=-14)
    mix.add("sfx", T0 + 1.4, S.pop(76, 60, 0.12), gain_db=-11)
    mix.add("sfx", DUR - 0.5, S.zoom_whoosh(0.5, True, 238), gain_db=-8)
    # cuts and tags
    for name in ("dock", "factory", "spread", "fight", "memory", "drift"):
        mix.add("sfx", START[name] - 0.05, S.zoom_whoosh(0.3, True, 800 + len(name)), gain_db=-16)
    prev = ""
    for name, s, d in SHOTS:
        for t0, v in TAGS.get(name, []):
            if v != prev:
                mix.add("sfx", s + t0, S.tick_tag(), gain_db=-15)
            prev = v
    # pointer labels: a pop, then letter blips in the key of the moment
    for sh, t0, t1, s, al, y, k_ in LABELS:
        ch = [69, 72, 76] if sh not in ("fight", "memory") else [69, 73, 76]
        T = START[sh] + t0
        hit("label", T, S.pop(ch[0] + 12, ch[0] + 31), gain_db=-10, verb=0.2)
        for tt, i in letters(T, s):
            mix.add("sfx", tt, S.blip(ch[i % 3] + 24), gain_db=-14 - (i % 2) * 2, verb=0.1)


def bed_curve():
    """The room (rain on the window) while we see him; a wet, low inside-the-body wash otherwise."""
    room = [("hook", 0.5), ("dive", 0.4), ("airway", 0.15), ("dock", 0.15), ("factory", 0.15), ("spread", 0.15),
            ("back", 0.4), ("fever", 0.35), ("eyes", 0.35), ("nose", 0.35), ("throat", 0.35), ("muscle", 0.35),
            ("sneeze", 0.4), ("myth", 0.05), ("fight", 0.15), ("memory", 0.15), ("drift", 0.15)]
    keys = []
    for n_, v in room:
        keys += [(START[n_] + 0.01, v), (START[n_] + SHOT_DUR[n_] - 0.01, v)]
    t = np.arange(S.secs(DUR)) / S.SR
    return np.interp(t, [k[0] for k in keys], [k[1] for k in keys])


def soundtrack(path):
    ev = []
    mix = S.Mix(DUR)
    mix.add("amb", 0, S.wind_bed(DUR, bed_curve(), seed=29), gain_db=-9)
    for b in range(int((START["back"] - START["airway"]) / (2 * BEAT))):    # the heartbeat inside him
        mix.add("amb", START["airway"] + b * 2 * BEAT, heartbeat(), gain_db=-13)
    score(mix)
    sfx(mix, ev)
    n = S.secs(DUR)
    x = mix.render(duck_db=4.0)[:n]
    x = S.shelf(x, 3500, 2.0, high=True)
    x = S.peak_eq(x, 1600, 2.0, 0.7)
    x = S.peak_eq(x, 200, 3.0, 0.8)
    F = S.secs(0.03)
    x[:F] *= np.linspace(0, 1, F)[:, None]
    I, tp, lra = S.master(x, path, ceiling=-2.2)
    return ev, (I, tp, lra)


# ------------------------------------------------------------------ render
def render():
    from PIL import Image
    os.makedirs(OUT, exist_ok=True)
    prerender()
    wav = os.path.join(OUT, "flu_short.wav")
    ev, (I, tp, lra) = soundtrack(wav)
    print(f"soundtrack: {I:.1f} LUFS, TP {tp:.1f} dBTP, LRA {lra:.1f}")
    mp4 = os.path.join(OUT, "flu_short.mp4")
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
            a, name = film_frame(Td, boxes)
            assert a.max() < len(RGB)
            img = RGB[a].repeat(4, 0).repeat(4, 1)
            last = Td
        ff.stdin.write(img.tobytes())
        if f == 0:
            Image.fromarray(img).save(os.path.join(OUT, "frame0.png"))
    ff.stdin.close(); ff.wait()
    Image.fromarray(RGB[shot_frame("hook", 2.9, [])].repeat(4, 0).repeat(4, 1)).save(os.path.join(OUT, "cover.png"))
    json.dump({"fps": FPS, "dur": DUR, "boxes": boxes, "events": ev, "palette_ok": True,
               "shots": [(n_, s, d) for n_, s, d in SHOTS]}, open(os.path.join(OUT, "flu_short.json"), "w"))
    print("wrote", mp4)


def contact(path, times):
    from PIL import Image
    prerender()
    ims = [RGB[film_frame(T, [])[0]] for T in times]
    rows = [np.hstack(ims[i:i + 6]) for i in range(0, len(ims), 6)]
    w = max(r.shape[1] for r in rows)
    rows = [np.pad(r, ((0, 0), (0, w - r.shape[1]), (0, 0))) for r in rows]
    Image.fromarray(np.vstack(rows)).save(path)


if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "sheet":
        contact(sys.argv[2], [s + min(d - 0.35, 3.0) for n, s, d in SHOTS] + [START["dive"] + 0.6, START["dive"] + 1.0, START["back"] + 0.4,
                                                                            START["fever"] + 0.3, START["muscle"] + 4.5, START["sneeze"] + 0.5])
    else:
        render()
