"""olf.py - one detailed cross-section of the smell lining high in his nose, where the COVID-19 story starts.

Layers, top to bottom: the dark airway; a thin mucus layer; a row of SUPPORT cells (each with ACE2 receptors on
top, the door the virus's spikes fit) with SMELL NERVE cells standing between them; soft tissue with glands,
capillaries and a blood vessel; the smell nerve bundle; bone, with the hole the nerve passes through.

Facts behind the picture (see UPLOAD.md): the virus's spike protein binds ACE2; in the smell lining ACE2 is on the
support cells, not on the smell nerve cells (Harvard Medical School / Science Advances 2020). When the support cells
are infected and damaged, the nerve cells stop working for a while: loss of smell.

section(T) -> (canvas, pts), T on one story clock (seconds):
  0-2.4   droplets land; viruses stick in the mucus; one drifts down to a support cell
  2.4-3.4 its spikes lock onto ACE2; it is pulled into the cell
  3.4-5   the cell is taken over, swells, bursts: new viruses
  5-11    support cells fall one by one; the smell nerves next to them go quiet (no more signals)
  9-12    the alarm: the vessel widens, the tissue reddens, immune cells crawl out
"""
import math, random
import numpy as np
from px import Canvas, C, BAYER
import shots as X

W, H = 270, 480
EP_T, EP_B = 196, 278                       # the lining cells
BM = 278                                    # basement membrane
VES_Y = 346                                 # the blood vessel's centre line
NERVE_Y = 396                               # the smell nerve bundle
BONE = 422
HOLE = (128, 156)                           # where the nerve goes through the bone
CW = 20
X0 = -8
NC = (W - X0) // CW + 2
I0 = 6                                      # the support cell the first virus gets into
TH = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
YY, XX = np.mgrid[0:H, 0:W]
SWEEP = 9.0                                 # px/s: the mucus creeps to the right
VR = 4.6                                    # virus radius


def ease(u):
    u = min(1.0, max(0.0, u)); return u * u * (3 - 2 * u)


def lerp(a, b, u):
    return a + (b - a) * u


def cell_x(i):
    return X0 + i * CW


def cx_(i):
    return cell_x(i) + CW / 2


def is_nerve(i):
    return i % 3 == 1


NERVES = [i for i in range(NC) if is_nerve(i)]


# ------------------------------------------------------------------ the story clock
def t_inf(i):
    """When support cell i is taken over (None: never; smell nerve cells never are)."""
    if is_nerve(i):
        return None
    d = abs(i - I0)
    if d == 0:
        return 3.4
    if d > 6:
        return None
    rnd = random.Random(i * 31)
    return 5.0 + d * 0.65 + rnd.uniform(-0.15, 0.15)


def t_burst(i):
    ti = t_inf(i)
    return None if ti is None else ti + 1.5


def t_quiet(n):
    """A smell nerve cell stops sending signals once a support cell beside it has died."""
    ts = [t_burst(j) for j in (n - 1, n + 1) if t_burst(j) is not None]
    return min(ts) + 0.3 if ts else None


def dilation(T):
    return ease((T - 8.8) / 1.4)


def mucus_th(T):
    return 18 + 8 * ease((T - 10.0) / 1.5)


# ------------------------------------------------------------------ the still parts, drawn once
_STATIC = None
CAPS = (40, 228)


def _static():
    global _STATIC
    if _STATIC is not None:
        return _STATIC
    cv = Canvas(W, H)
    cv.a[:EP_T] = C["sk0"]
    ep = (YY >= EP_T) & (YY < BM)
    cv.a[ep] = C["vo0"]
    g = (YY < EP_T) & (YY > EP_T - 70) & (TH < (YY - (EP_T - 70)) / 70 * 5)
    cv.a[g] = C["ti0"]
    lp = (YY >= BM) & (YY < BONE)
    cv.a[lp] = C["ti4"]; cv.a[lp & (np.sin(XX * 0.05 + YY * 0.03) * np.sin(YY * 0.07 - XX * 0.02) > 0.45)] = C["ti3"]
    f = np.sin(XX * 0.07 + 2.6 * np.sin(YY * 0.045 + XX * 0.012) + YY * 0.02)
    cv.a[lp & (np.abs(f) < 0.07)] = C["ti2"]
    # glands (they make the mucus), with ducts up to the surface
    for gx, gy in ((64, 306), (206, 304)):
        cv.rect(gx - 2, EP_T, gx + 2, gy, "ti2")
        cv.disc(gx, gy, 18, "ti2")
        for k in range(9):
            a = 2 * math.pi * k / 9
            cv.disc(gx + math.cos(a) * 11, gy + math.sin(a) * 11, 6, "ti1")
            cv.disc(gx + math.cos(a) * 11 - 1, gy + math.sin(a) * 11 - 1, 5, "pk5")
        cv.disc(gx, gy, 5, "mu1"); cv.disc(gx - 2, gy - 2, 2, "mu2")
    for x in CAPS:
        for leg in (-4, 4):
            cv.rect(x + leg - 2, BM + 8, x + leg + 3, VES_Y - 10, "vo0")
            cv.rect(x + leg - 1, BM + 8, x + leg + 2, VES_Y - 10, "sr0")
        cv.disc(x + 0.5, BM + 8, 6, "vo0"); cv.disc(x + 0.5, BM + 8, 3.5, "sr0")
    # bone: yellow plates with pink seams; a hole for the nerve
    rnd = random.Random(5)
    pts = np.array([(rnd.uniform(-10, W + 10), rnd.uniform(BONE - 6, H + 10)) for _ in range(46)])
    yy, xx = np.mgrid[BONE:H, 0:W]
    d = (xx[..., None] - pts[:, 0]) ** 2 + ((yy[..., None] - pts[:, 1]) * 1.3) ** 2
    idx = d.argmin(-1)
    fill = np.array([C["og1"], C["og2"], C["ln"]], np.uint8)[idx % 3]
    seam = np.zeros_like(idx, bool)
    seam[:, :-2] |= idx[:, :-2] != idx[:, 2:]; seam[:-2] |= idx[:-2] != idx[2:]
    lit = np.zeros_like(idx, bool); lit[3:, 3:] = idx[3:, 3:] != idx[:-3, :-3]
    band = fill.copy()
    band[lit & ~seam] = C["og2"]
    band[seam] = C["pk3"]
    cv.a[BONE:] = band
    cv.rect(0, BONE - 2, W, BONE + 1, "ti1")
    cv.rect(HOLE[0] - 2, BONE - 2, HOLE[1] + 2, H, "ti1")
    cv.rect(HOLE[0], BONE - 2, HOLE[1], H, "ti0")
    _STATIC = cv.a.copy()
    return _STATIC


# ------------------------------------------------------------------ the moving parts
def vessel(cv, T):
    dil = dilation(T)
    hh = 15 + 6 * dil
    y0, y1 = VES_Y - hh, VES_Y + hh
    cv.rect(0, y0 - 4, W, y1 + 4, "vo0")
    cv.rect(0, y0 - 1, W, y1 + 1, "ti3")
    cv.rect(0, y0, W, y1, "sr0")
    rnd = random.Random(2)
    n = int(38 + 20 * dil)
    for k in range(n):
        sp = rnd.uniform(46, 70)
        x = (rnd.uniform(0, W + 20) + sp * T) % (W + 20) - 10
        y = VES_Y + rnd.uniform(-1, 1) * (hh - 5)
        cv.disc(x, y, 4.4, "vo0"); cv.disc(x - 0.5, y - 0.5, 3.6, "sr1")
        cv.disc(x - 1.5, y - 1.5, 1.2, "sr3"); cv.disc(x + 0.5, y + 0.5, 1.2, "sr0")
    for x in CAPS:
        for k in range(4):
            u = ((T * 0.9 + k / 4) % 1.0)
            cv.disc(x - 4, lerp(VES_Y - 12, BM + 10, u), 1.2, "sr2")
            cv.disc(x + 4, lerp(BM + 10, VES_Y - 12, u), 1.2, "sr2")
    return hh


def redden(cv, T):
    r = dilation(T)
    if r <= 0:
        return
    lp = (YY >= BM + 2) & (YY < BONE - 2)
    a = cv.a
    m = lp & (TH < r * 16) & ((a == C["ti4"]) | (a == C["ti3"]))
    a[m & (a == C["ti4"])] = C["ti3"]
    a[m & (a == C["ti3"]) & (TH < r * 4)] = C["sr2"]


def mucus(cv, T):
    th = mucus_th(T)
    s = SWEEP * T
    base = EP_T - 4
    top = base - th + 2.0 * np.sin((XX[0] - s) * 0.08) + 1.2 * np.sin((XX[0] - s) * 0.21 + 1)
    m = (YY < base) & (YY >= top[None, :])
    a = cv.a
    a[m] = C["mu0"]
    a[m & (np.sin((XX - s) * 0.16 + YY * 0.5) > 0.75)] = C["mu1"]
    a[m & (np.abs(YY - top[None, :]) < 1.5)] = C["mu2"]
    rnd = random.Random(8)
    for k in range(12):
        x = (rnd.uniform(0, W + 20) + s) % (W + 20) - 10
        y = base - rnd.uniform(3, th - 3)
        cv.disc(x, y, 2.5, "mu2"); cv.px(x - 1, y - 1, "bs5")
    return top, base


def ace2(cv, x, y, col="lf4"):
    """An ACE2 receptor: a short stalk with a cup on top, standing on a support cell."""
    cv.rect(x, y - 5, x + 2, y, "lf1")
    cv.rect(x - 2, y - 7, x + 4, y - 5, col)
    cv.rect(x - 2, y - 9, x - 1, y - 7, col); cv.rect(x + 3, y - 9, x + 4, y - 7, col)


def draw_support(cv, i, T, pts):
    x0 = cell_x(i)
    ti, tb = t_inf(i), t_burst(i)
    p = 0.0 if ti is None or T < ti else min(1.0, (T - ti) / 1.5)
    if tb is not None and T >= tb:
        # what is left: a shrivelled, dark stub
        sag = ease((T - tb) / 0.8)
        top = EP_B - lerp(EP_B - EP_T, 34, sag)
        cv.rect(x0 + 1, top, x0 + CW - 1, EP_B, "ti2")
        cv.rect(x0 + 2, top + 1, x0 + CW - 2, EP_B, "ti1")
        for k in range(3):
            cv.rect(x0 + 2 + k * 5, top - 2 - (k % 2) * 3, x0 + 5 + k * 5, top + 1, "ti1")
        rnd = random.Random(i)
        for k in range(7):
            cv.disc(x0 + rnd.uniform(4, CW - 4), top + rnd.uniform(4, max(5, EP_B - top - 4)), 1, "vo0")
        cv.disc(x0 + CW / 2 - 2, EP_B - 10, 2, "bg0")
        return
    top = EP_T - 3 * p
    cv.rect(x0, top, x0 + CW, EP_B, "ti1")
    cv.rect(x0 + 1, top + 1, x0 + CW - 1, EP_B, "ti3")
    cv.rect(x0 + 1, top + 1, x0 + 3, EP_B, "ti4")
    ny = top + 16                                              # support cells keep their nucleus up top
    cv.disc(x0 + CW / 2, ny, 6, "ti1")
    cv.disc(x0 + CW / 2, ny, 5, "bg1" if p > 0.35 else "vo0")
    cv.disc(x0 + CW / 2 - 1.5, ny - 1.5, 1.2, "bg3" if p > 0.35 else "ti2")
    if p > 0:                                                   # taken over: virus parts everywhere
        rnd = random.Random(i * 7)
        for k in range(int(p * 30)):
            cv.disc(x0 + rnd.uniform(3, CW - 3), top + rnd.uniform(4, EP_B - top - 4), 1, rnd.choice(("fr0", "bs4", "bs3")))
    for j, dx in enumerate((4, 10, 16)):                       # ACE2 receptors on top
        lit = i == I0 and j == 1 and 2.3 <= T < 3.5 and int(T * 10) % 2 == 0
        if not (i == I0 and j == 1 and T >= 3.4):
            ace2(cv, x0 + dx - 1, top, "white" if lit else "lf4")
    if i == I0:
        pts["ace2"] = (x0 + 10, top - 3)
        pts["cell"] = (x0 + CW / 2, top + 20)


def nerve_on(n, T):
    tq = t_quiet(n)
    return tq is None or T < tq


def draw_nerve(cv, n, T, pts):
    """A smell nerve cell: a dendrite up to a knob with hairs lying in the mucus, a round body, an axon down."""
    x = cx_(n)
    on = nerve_on(n, T)
    tq = t_quiet(n)
    fade = 0.0 if on else ease((T - tq) / 0.6)
    body, lit, dark = ("vg2", "vg4", "vg0") if fade < 0.5 else ("bs2", "bs3", "bs1")
    sy = EP_B - 24
    cv.rect(x - 2, EP_T - 2, x + 2, sy, dark)                  # the dendrite
    cv.rect(x - 1, EP_T - 2, x + 1, sy, body)
    cv.disc(x, EP_T - 4, 3.5, dark); cv.disc(x, EP_T - 4, 2.6, lit)
    for k in range(4):                                         # the hairs, waving in the mucus
        a = -math.pi / 2 + (k - 1.5) * 0.7 + 0.2 * math.sin(T * 3 + k + n)
        cv.line(x, EP_T - 6, x + 9 * math.cos(a), EP_T - 6 + 6 * math.sin(a), lit)
    cv.disc(x, sy, 7, dark); cv.disc(x, sy, 6, body); cv.disc(x - 2, sy - 2, 2.2, lit)
    if on:                                                     # signals running down the dendrite into the body
        for k in range(2):
            u = (T * 1.6 + k * 0.5 + n * 0.13) % 1.0
            cv.disc(x, lerp(EP_T, sy, u), 1.6, "spark")
    pts.setdefault("knobs", {})[n] = (x, EP_T - 4)


def axon_path(n):
    """From the nerve cell's body down to the bundle, along the bundle to the hole, down through the bone."""
    x = cx_(n)
    return [(x, EP_B - 18), (x, NERVE_Y - 6 if x < HOLE[0] else NERVE_Y + 6), ((HOLE[0] + HOLE[1]) / 2, NERVE_Y), ((HOLE[0] + HOLE[1]) / 2, H + 4)]


def along(path, u):
    L = [math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(path, path[1:])]
    s = u * sum(L)
    for (a, b), l in zip(zip(path, path[1:]), L):
        if s <= l:
            k = s / max(l, 1e-6)
            return a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k
        s -= l
    return path[-1]


def axons(cv, T, pts):
    # the bundle
    hx = (HOLE[0] + HOLE[1]) / 2
    cv.rect(0, NERVE_Y - 7, W, NERVE_Y + 8, "vg0")
    cv.rect(0, NERVE_Y - 6, W, NERVE_Y + 7, "vg1")
    cv.rect(0, NERVE_Y - 4, W, NERVE_Y - 2, "vg2")
    cv.rect(hx - 8, NERVE_Y, hx + 9, H, "vg0"); cv.rect(hx - 7, NERVE_Y, hx + 8, H, "vg1"); cv.rect(hx - 5, NERVE_Y, hx - 3, H, "vg2")
    for n in NERVES:
        x = cx_(n)
        if 0 <= x < W:
            cv.rect(x - 1, EP_B - 18, x + 1, NERVE_Y - 4, "vg0"); cv.rect(x, EP_B - 18, x + 1, NERVE_Y - 4, "vg2")
    # the signals: sparks running from each working nerve cell down to the brain
    for n in NERVES:
        path = axon_path(n)
        tq = t_quiet(n)
        for k in range(3):
            u0 = (T * 0.45 + k / 3 + n * 0.11)
            u = u0 % 1.0
            born = T - u / 0.45                                   # when this spark left the cell
            if tq is not None and born > tq:
                continue
            x, y = along(path, u)
            cv.disc(x, y, 2.2, "ln"); cv.px(x - 1, y - 1, "white")
            if n == 7 and k == 0:
                pts["signal"] = (x, y)
    pts["nerve"] = (hx + 30, NERVE_Y)


def section(T):
    cv = Canvas(W, H)
    cv.a[:] = _static()
    pts = {}
    redden(cv, T)
    axons(cv, T, pts)
    hh = vessel(cv, T)
    top, base = mucus(cv, T)
    for i in range(NC):
        if is_nerve(i):
            draw_nerve(cv, i, T, pts)
        else:
            draw_support(cv, i, T, pts)
    cv.rect(0, BM, W, BM + 2, "ti4"); cv.rect(0, BM + 2, W, BM + 3, "ti2")
    viruses(cv, T, pts, base)
    immune(cv, T, pts, hh)
    pts["mucus"] = (60, int(base - mucus_th(T) / 2))
    k7 = pts["knobs"][7]
    pts["nosmell"] = (k7[0], k7[1] + 30)
    dead = [i for i in range(NC) if t_burst(i) is not None and T >= t_burst(i)]
    if dead:
        far = max(dead, key=lambda i: abs(i - I0))
        pts["dead"] = (cx_(far), EP_B - 14)
    return cv, pts


# ------------------------------------------------------------------ the virus: SARS-CoV-2, a crown of club spikes
def corona(cv, x, y, r, t=0.0, spin=0.0, coat=0, flash=False):
    n = max(9, int(r * 2.2))
    for k in range(n):
        a = spin + 2 * math.pi * k / n
        x0, y0 = x + math.cos(a) * r, y + math.sin(a) * r
        x1, y1 = x + math.cos(a) * (r + r * 0.42 + 1), y + math.sin(a) * (r + r * 0.42 + 1)
        cv.line(x0, y0, x1, y1, "sr0")
        cv.disc(x1, y1, max(1.0, r * 0.2), "white" if flash and k == 0 else "fr0")
    cv.disc(x, y, r + 1, "bs1")
    cv.disc(x, y, r, "bs3")
    cv.disc(x - r * 0.25, y - r * 0.25, r * 0.62, "bs4")
    cv.disc(x - r * 0.4, y - r * 0.4, max(1, r * 0.22), "bs5")
    if r >= 4:
        for k in range(3):
            a = spin * 0.5 + k * 2.1
            cv.px(x + math.cos(a) * r * 0.55, y + math.sin(a) * r * 0.55, "vo3")
    for k in range(coat):
        a = spin + 2 * math.pi * k / max(1, coat) + 0.3
        X.antibody(cv, x + math.cos(a) * r * 1.6, y + math.sin(a) * r * 1.6, a + math.pi, max(3, r * 0.6))


DROPS = [(56, 0.0), (cx_(I0) + 6, 0.35), (200, 0.8), (104, 1.25), (240, 1.6)]
FALL = 300.0


def viruses(cv, T, pts, base):
    mid = base - mucus_th(T) / 2
    for k, (x, t0) in enumerate(DROPS):
        u = T - t0
        if u < 0:
            continue
        yimp = base - 13
        t_imp = (yimp + 20) / FALL
        if u < t_imp:
            y = -20 + FALL * u
            cv.disc(x, y, 17, "ai2"); cv.disc(x, y, 15, "ai1")
            cv.a[(np.hypot(XX - x, YY - y) < 15) & (TH < 6)] = C["sk1"]
            cv.disc(x - 7, y - 7, 3, "bs5")
            for j in range(3):
                corona(cv, x - 6 + j * 6, y + 4 - (j % 2) * 8, 3.6, T, spin=j + k)
            if k == 1:
                pts["virus"] = (x - 6, y + 4)
        else:
            w = u - t_imp
            if w < 0.3:
                cv.disc(x, yimp + 8, 16 * (1 - w / 0.3) + 2, "ai1")
            for j in range(3):
                if k == 1 and j == 0:
                    continue
                vx = x - 6 + j * 9 + SWEEP * w * 1.2
                vy = mid + (j - 1) * 5
                corona(cv, vx, vy, VR, T, spin=j + k + w * 0.6)
    # the one that gets through: drifts down to a support cell, its spikes lock onto ACE2, it is pulled in
    x, t0 = DROPS[1]
    t_imp = (base - 13 + 20) / FALL + t0
    ax, ay = cx_(I0) + 0.5, EP_T - 9
    if t_imp <= T < 3.9:
        r = 5.6
        dock = (ax, ay - r - r * 0.42 - 1)
        if T < 2.3:
            u = ease((T - t_imp) / (2.3 - t_imp))
            vx, vy = lerp(x - 6, dock[0], u), lerp(mid, dock[1], u)
            spin = 1.2 * (1 - u) + math.pi / 2
        elif T < 3.4:
            vx, vy = dock[0], dock[1] + (T - 2.3) * 2
            spin = math.pi / 2
        else:
            k = (T - 3.4) / 0.5
            vx, vy = dock[0], lerp(dock[1] + 2.2, EP_T + 10, k)
            r = lerp(5.6, 1.8, k)
            spin = math.pi / 2
        corona(cv, vx, vy, r, T, spin=spin, flash=2.3 <= T < 3.4 and int(T * 10) % 2 == 0)
        pts["virus"] = (vx, vy)
        pts["spike"] = (vx + r * 1.1, vy - r * 1.1) if T < 2.3 else (vx, vy + r * 1.42 + 1)
    # new viruses bursting out of every support cell that falls
    for i in range(NC):
        tb = t_burst(i)
        if tb is None or T < tb:
            continue
        rnd = random.Random(100 + i)
        for j in range(6):
            u = T - tb
            ang = rnd.uniform(-2.6, -0.5); sp = rnd.uniform(25, 55)
            ox, oy = cx_(i), EP_T + 10
            fly = 1 - math.exp(-u * 3)
            ym = mid + rnd.uniform(-mucus_th(T) / 2 + 3, mucus_th(T) / 2 - 3)
            vx = ox + math.cos(ang) * sp * fly + SWEEP * max(0.0, u - 0.5) * rnd.uniform(0.6, 1.2)
            vy = lerp(oy + math.sin(ang) * sp * fly * 0.4, ym, ease(u / 0.9))
            if vx > W + 6:
                continue
            corona(cv, vx, vy, VR * 0.85, T, spin=j + u)
            if i == I0 and j == 2:
                pts["copies"] = (vx, vy)


# ------------------------------------------------------------------ immune cells
IMM = [(40, 9.1, 3), (120, 9.4, 6), (190, 9.7, 9), (80, 10.0, 5), (160, 10.3, 8), (236, 10.6, 11)]


def immune(cv, T, pts, hh):
    for k, (x0, t0, ci) in enumerate(IMM):
        if T < t0:
            continue
        u = T - t0
        tx, ty = cx_(ci), EP_B + 18
        if u < 0.4:
            x, y = x0, VES_Y - hh + 2 - u * 15
            r = 5 + 5 * (u / 0.4)
        else:
            w = ease((u - 0.4) / 1.4)
            x = lerp(x0, tx, w) + 2 * math.sin(T * 3 + k)
            y = lerp(VES_Y - hh - 4, ty, w) + 1.5 * math.cos(T * 2.5 + k)
            r = 10
        X.immune_cell(cv, x, y, r, T, k)
        if k == 1:
            pts["wbc"] = (x, y - 6)
