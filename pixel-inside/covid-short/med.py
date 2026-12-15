"""med.py - inside his aching shoulder: how a pain-and-fever medicine (an ibuprofen-type pill) works.

Sore, inflamed cells use an enzyme (COX) to make prostaglandins, messengers that set off pain nerves (and fever).
The medicine travels in the blood, slots into the enzyme and blocks it: fewer messengers, the pain nerve calms.
It eases symptoms; it does not kill the virus - his immune system does that (CDC; Merck Manual).

section(T) -> (canvas, pts), T in seconds:
  0-2     ache: enzymes pump out messengers, the pain nerve fires
  2-3     medicine molecules leave the blood vessel
  3-3.6   they slot into the enzymes: blocked
  3.6-6   the messengers fade, the nerve goes quiet, the redness fades
"""
import math, random
import numpy as np
from px import Canvas, C, BAYER

W, H = 270, 480
TOP = 150
VES = (176, 206)                               # the capillary band
BONE = 440
TH = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
YY, XX = np.mgrid[0:H, 0:W]
CELLS = [(58, 292, 30), (150, 318, 32), (232, 282, 28)]
ENZ = [(84, 270, -0.6), (176, 292, -0.7), (212, 258, -2.2)]     # enzyme x, y, mouth direction
NERVE = [(-10, 410), (40, 380), (95, 362), (140, 372), (190, 350), (225, 318), (250, 262), (262, 222), (280, 196)]
T_DOCK = [3.1, 3.3, 3.5]


def ease(u):
    u = min(1.0, max(0.0, u)); return u * u * (3 - 2 * u)


def lerp(a, b, u):
    return a + (b - a) * u


def blocked(k, T):
    return T >= T_DOCK[k]


def calm(T):
    return ease((T - 3.6) / 1.8)


_STATIC = None


def _static():
    global _STATIC
    if _STATIC is not None:
        return _STATIC
    cv = Canvas(W, H)
    cv.a[:] = C["sr1"]
    for k in range(14):                                         # muscle fibres: long striped bundles
        y0 = VES[1] + 6 + k * 17
        band = (YY >= y0 + 3 * np.sin(XX * 0.03 + k)) & (YY < y0 + 15 + 3 * np.sin(XX * 0.03 + k))
        cv.a[band] = C["sr2"]
        cv.a[band & ((XX + k * 5) % 7 == 0)] = C["sr1"]
        cv.a[band & (np.abs(YY - (y0 + 2 + 3 * np.sin(XX * 0.03 + k))) < 1)] = C["sr3"]
    cv.a[YY < TOP] = C["sk0"]
    edge = TOP + 6 * np.sin(XX[0] * 0.05)
    cv.a[YY < edge[None, :]] = C["sk0"]
    g = (YY < edge[None, :]) & (YY > edge[None, :] - 50) & (TH < (YY - (edge[None, :] - 50)) / 50 * 5)
    cv.a[g] = C["ti0"]
    cv.a[(YY >= edge[None, :]) & (YY < VES[0])] = C["ti4"]
    cv.a[(YY >= edge[None, :]) & (YY < VES[0]) & (np.sin(XX * 0.09 + YY * 0.2) > 0.7)] = C["ti3"]
    rnd = random.Random(5)
    pts = np.array([(rnd.uniform(-10, W + 10), rnd.uniform(BONE - 6, H + 10)) for _ in range(30)])
    yy, xx = np.mgrid[BONE:H, 0:W]
    d = (xx[..., None] - pts[:, 0]) ** 2 + ((yy[..., None] - pts[:, 1]) * 1.3) ** 2
    idx = d.argmin(-1)
    band = np.array([C["og1"], C["og2"], C["ln"]], np.uint8)[idx % 3]
    seam = np.zeros_like(idx, bool)
    seam[:, :-2] |= idx[:, :-2] != idx[:, 2:]; seam[:-2] |= idx[:-2] != idx[2:]
    band[seam] = C["pk3"]
    cv.a[BONE:] = band
    cv.rect(0, BONE - 3, W, BONE, "ti1")
    _STATIC = cv.a.copy()
    return _STATIC


def along(path, u):
    L = [math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(path, path[1:])]
    s = u * sum(L)
    for (a, b), l in zip(zip(path, path[1:]), L):
        if s <= l:
            k = s / max(l, 1e-6)
            return a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k
        s -= l
    return path[-1]


def section(T):
    cv = Canvas(W, H)
    cv.a[:] = _static()
    pts = {}
    a = cv.a
    # inflamed: red flush in the muscle, fading as the medicine works
    hot = 1 - calm(T)
    m = (YY > VES[1]) & (YY < BONE - 3) & (TH < hot * 7) & ((a == C["sr2"]) | (a == C["sr1"]))
    a[m] = C["fr0"]
    # the capillary with flowing red blood cells
    cv.rect(0, VES[0] - 3, W, VES[1] + 3, "vo0"); cv.rect(0, VES[0], W, VES[1], "sr0")
    rnd = random.Random(2)
    for k in range(30):
        x = (rnd.uniform(0, W + 20) + rnd.uniform(46, 70) * T) % (W + 20) - 10
        y = (VES[0] + VES[1]) / 2 + rnd.uniform(-1, 1) * 9
        cv.disc(x, y, 4.4, "vo0"); cv.disc(x - 0.5, y - 0.5, 3.6, "sr1"); cv.disc(x - 1.5, y - 1.5, 1.2, "sr3")
    # the pain nerve: a yellow fibre running off towards the brain
    for (x0, y0), (x1, y1) in zip(NERVE, NERVE[1:]):
        for o in (4, 3):
            cv.line(x0, y0 + o, x1, y1 + o, "og0")
        for o in (-2, -1, 0, 1, 2):
            cv.line(x0, y0 + o, x1, y1 + o, "ln" if o < 1 else "og1")
        cv.line(x0, y0 - 2, x1, y1 - 2, "og2")
    for (ex, ey) in ((60, 330), (150, 352), (214, 300)):                # nerve endings reaching the sore cells
        nx, ny = min(NERVE, key=lambda p: math.hypot(p[0] - ex, p[1] - ey))
        cv.line(nx, ny, ex, ey, "ln"); cv.line(nx, ny + 1, ex, ey + 1, "og1")
        cv.disc(ex, ey, 3, "og2"); cv.disc(ex, ey, 1.5, "ln")
        if hot > 0.2 and int(T * 6 + ex) % 3 == 0:                  # ouch: a ring flashing at the ending
            for j in range(16):
                an = 2 * math.pi * j / 16
                cv.px(ex + math.cos(an) * 7, ey + math.sin(an) * 7, "white")
    # pain signals: sparks running along the nerve to the brain, thinning out as it calms
    n_sig = int(5 * hot + 0.5)
    for k in range(n_sig):
        u = (T * 0.55 + k / 5) % 1.0
        x, y = along(NERVE, u)
        cv.disc(x, y, 5, "white"); cv.disc(x, y, 3.4, "spark")
        if k == 1:
            pts["signal"] = (x, y)
    pts.setdefault("signal", along(NERVE, 0.8))
    pts["nerve"] = along(NERVE, 0.55)
    # sore cells
    for (x, y, r) in CELLS:
        cv.disc(x, y, r + 1, "ti1"); cv.disc(x, y, r, "ti3"); cv.disc(x - r * 0.25, y - r * 0.25, r * 0.6, "ti4")
        cv.disc(x + 4, y + 4, r * 0.32, "ti1"); cv.disc(x + 4, y + 4, r * 0.25, "vo0")
    # enzymes and their messengers
    for k, (ex, ey, mdir) in enumerate(ENZ):
        b = blocked(k, T)
        body, lit = ("bs2", "bs3") if b else ("vo2", "vo3")
        cv.disc(ex, ey, 13, "ti1"); cv.disc(ex, ey, 12, body); cv.disc(ex - 4, ey - 4, 4.5, lit)
        open_ = 0.55 if not b else 0.12 + 0.43 * max(0.0, 1 - (T - T_DOCK[k]) / 0.2)
        if not b or T - T_DOCK[k] < 0.2:
            cv.poly([(ex, ey), (ex + 16 * math.cos(mdir - open_), ey + 16 * math.sin(mdir - open_)),
                     (ex + 16 * math.cos(mdir + open_), ey + 16 * math.sin(mdir + open_))], "ti3")
        if b:                                                           # the medicine sitting in the mouth
            mx, my = ex + 6 * math.cos(mdir), ey + 6 * math.sin(mdir)
            pill(cv, mx, my, mdir)
        # messengers (prostaglandins): little red diamonds drifting from the mouth to the nerve
        rnd = random.Random(30 + k)
        for j in range(10):
            born = (j * 0.22 + rnd.uniform(0, 0.1))
            u = (T - born) % 2.2
            t_made = T - u
            if t_made < 0 or (blocked(k, t_made)):
                continue
            tx, ty = ((60, 330), (150, 352), (214, 300))[k]
            v = u / 2.2
            x = lerp(ex + 10 * math.cos(mdir), tx, v) + 4 * math.sin(T * 3 + j)
            y = lerp(ey + 10 * math.sin(mdir), ty, v)
            cv.poly([(x, y - 4), (x + 4, y), (x, y + 4), (x - 4, y)], "fr0"); cv.poly([(x, y - 2), (x + 2, y), (x, y + 1), (x - 2, y)], "fr1")
            if k == 0 and j == 3:
                pts["msg"] = (x, y)
        if k == 0:
            pts["enzyme"] = (ex, ey - 9)
    # the medicine: molecules leaving the blood vessel and homing in on the enzymes
    for j in range(15):
        k = j % 3
        t0 = 2.0 + j * 0.06
        if T < t0:
            continue
        rnd = random.Random(70 + j)
        sx = rnd.uniform(20, W - 20)
        ex, ey, mdir = ENZ[k]
        dock = (ex + 6 * math.cos(mdir), ey + 6 * math.sin(mdir))
        if j < 3:
            if T >= T_DOCK[k]:
                continue                                              # this one is now in the enzyme
            v = ease((T - t0) / (T_DOCK[k] - t0))
            x, y = lerp(sx, dock[0], v), lerp(VES[1], dock[1], v)
        else:
            v = ease((T - t0) / 1.4)
            x = lerp(sx, sx + rnd.uniform(-30, 30), v) + 3 * math.sin(T * 2 + j)
            y = lerp(VES[1], rnd.uniform(240, 420), v)
        pill(cv, x, y, T * 2 + j)
        if j == 0:
            pts["med"] = (x, y)
    pts["block"] = (ENZ[1][0], ENZ[1][1] - 9)
    return cv, pts


def pill(cv, x, y, ang):
    """A medicine molecule: a small white hexagon ring with a blue tail."""
    pts = [(x + 5.5 * math.cos(ang + k * math.pi / 3), y + 4.5 * math.sin(ang + k * math.pi / 3)) for k in range(6)]
    cv.poly(pts, "vg1")
    pts2 = [(x + 4.3 * math.cos(ang + k * math.pi / 3), y + 3.5 * math.sin(ang + k * math.pi / 3)) for k in range(6)]
    cv.poly(pts2, "bs5")
    cv.disc(x, y, 1.2, "vg3")
    cv.line(x + 4 * math.cos(ang), y + 4 * math.sin(ang), x + 8 * math.cos(ang), y + 8 * math.sin(ang), "vg3")
