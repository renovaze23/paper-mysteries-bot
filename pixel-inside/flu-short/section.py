"""section.py - one detailed cross-section of the lining of his nose, where the whole flu story plays out
(the reference reel's approach: one living scene, things change in it, one-word labels).

Layers, top to bottom: the dark airway; the mucus blanket, swept along by beating cilia; a row of lining cells
(with mucus-making goblet cells); the basement membrane; soft tissue with capillary loops, glands and a big
blood vessel full of flowing red blood cells; bone.

section(T) -> (canvas, pts), T on one story clock (seconds):
  0-3     droplets land; viruses stick in the mucus and are swept away; one gets through to a cell
  3-6     that cell is taken over, swells, bursts: new viruses
  6-9     neighbours fall one by one; dead cells
  9-12    the alarm: the vessel widens, the tissue reddens, white blood cells crawl out; more mucus
  12-15   antibodies pour out and coat the viruses; the white cells clear the dead
  15-18   new cells grow back; cilia return; everything calms down
"""
import math, random
import numpy as np
from px import Canvas, C, BAYER
import shots as X

W, H = 270, 480
EP_T, EP_B = 196, 278                       # the lining cells
BM = 278                                    # basement membrane
VES_Y = 368                                 # the blood vessel's centre line
BONE = 420
CW = 20
X0 = -8
NC = (W - X0) // CW + 2
I0 = 6                                      # the cell the first virus gets into
TH = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
YY, XX = np.mgrid[0:H, 0:W]
SWEEP = 16.0                                # px/s: cilia sweep the mucus to the right


def ease(u):
    u = min(1.0, max(0.0, u)); return u * u * (3 - 2 * u)


def lerp(a, b, u):
    return a + (b - a) * u


def cell_x(i):
    return X0 + i * CW


def cx_(i):
    return cell_x(i) + CW / 2


# ------------------------------------------------------------------ the story clock
def t_inf(i):
    """When cell i is taken over (None: never)."""
    d = abs(i - I0)
    if d == 0:
        return 3.4
    if d > 5:
        return None
    rnd = random.Random(i * 31)
    return 5.6 + d * 0.6 + rnd.uniform(-0.15, 0.15)


def t_burst(i):
    ti = t_inf(i)
    return None if ti is None else ti + 1.5


def regrow(i, T):
    return ease((T - 15.0 - abs(i - I0) * 0.04) / 1.6)


def dilation(T):
    return ease((T - 8.8) / 1.4) * (1 - ease((T - 15.2) / 2.0))


def mucus_th(T):
    return 20 + 10 * ease((T - 10.0) / 1.5) * (1 - ease((T - 15.5) / 2.0))


# ------------------------------------------------------------------ the still parts, drawn once
_STATIC = None


def _static():
    global _STATIC
    if _STATIC is not None:
        return _STATIC
    cv = Canvas(W, H)
    # the airway: near-black, a faint glow at the bottom
    cv.a[:EP_T] = C["sk0"]
    ep = (YY >= EP_T) & (YY < BM)
    cv.a[ep] = C["vo0"]
    g = (YY < EP_T) & (YY > EP_T - 70) & (TH < (YY - (EP_T - 70)) / 70 * 5)
    cv.a[g] = C["ti0"]
    # soft tissue: pink, with wavy fibres
    lp = (YY >= BM) & (YY < BONE)
    cv.a[lp] = C["ti4"]; cv.a[lp & (np.sin(XX * 0.05 + YY * 0.03) * np.sin(YY * 0.07 - XX * 0.02) > 0.45)] = C["ti3"]
    f = np.sin(XX * 0.07 + 2.6 * np.sin(YY * 0.045 + XX * 0.012) + YY * 0.02)
    cv.a[lp & (np.abs(f) < 0.07)] = C["ti2"]
    f2 = np.sin(XX * 0.11 - 2.0 * np.sin(YY * 0.06 + 1.3) + 2)
    cv.a[lp & (np.abs(f2) < 0.04)] = C["ti3"]
    # glands: little rings of cells round a mucus-filled middle
    for gx, gy in ((58, 314), (206, 310)):
        cv.disc(gx, gy, 22, "ti2")
        for k in range(10):
            a = 2 * math.pi * k / 10
            cv.disc(gx + math.cos(a) * 14, gy + math.sin(a) * 14, 7, "ti1")
            cv.disc(gx + math.cos(a) * 14 - 1, gy + math.sin(a) * 14 - 1, 6, "pk5")
            cv.disc(gx + math.cos(a) * 16, gy + math.sin(a) * 16, 1.5, "vo0")
        cv.disc(gx, gy, 7, "mu1"); cv.disc(gx - 2, gy - 2, 2, "mu2")
    # capillary loops rising from the vessel to just under the lining
    for x in CAPS:
        for leg in (-4, 4):
            cv.rect(x + leg - 2, BM + 10, x + leg + 3, VES_Y - 10, "vo0")
            cv.rect(x + leg - 1, BM + 10, x + leg + 2, VES_Y - 10, "sr0")
        cv.disc(x + 0.5, BM + 10, 6, "vo0"); cv.disc(x + 0.5, BM + 10, 3.5, "sr0")
    # bone: yellow plates with pink seams, lit from the top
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
    _STATIC = cv.a.copy()
    return _STATIC


CAPS = (22, 128, 248)


# ------------------------------------------------------------------ the moving parts
def vessel(cv, T):
    dil = dilation(T)
    hh = 20 + 7 * dil
    y0, y1 = VES_Y - hh, VES_Y + hh
    cv.rect(0, y0 - 4, W, y1 + 4, "vo0")
    cv.rect(0, y0 - 1, W, y1 + 1, "ti3")
    cv.rect(0, y0, W, y1, "sr0")
    rnd = random.Random(2)
    n = int(46 + 26 * dil)
    for k in range(n):                                          # red blood cells, flowing
        sp = rnd.uniform(46, 70)
        x = (rnd.uniform(0, W + 20) + sp * T) % (W + 20) - 10
        yo = rnd.uniform(-1, 1)
        y = VES_Y + yo * (hh - 6)
        cv.disc(x, y, 4.6, "vo0"); cv.disc(x - 0.5, y - 0.5, 3.8, "sr1")
        cv.disc(x - 1.5, y - 1.5, 1.2, "sr3"); cv.disc(x + 0.5, y + 0.5, 1.2, "sr0")
    for x in CAPS:                                              # trickling up and down the loops
        for k in range(4):
            u = ((T * 0.9 + k / 4) % 1.0)
            cv.disc(x - 4, lerp(VES_Y - 12, BM + 12, u), 1.2, "sr2")
            cv.disc(x + 4, lerp(BM + 12, VES_Y - 12, u), 1.2, "sr2")
    return hh


def redden(cv, T):
    """Inflammation: the tissue flushes red where the vessel has opened up."""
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
    base = EP_T - 9
    top = base - th + 2.0 * np.sin((XX[0] - s) * 0.08) + 1.2 * np.sin((XX[0] - s) * 0.21 + 1)
    m = (YY < base) & (YY >= top[None, :])
    a = cv.a
    a[m] = C["mu0"]
    streak = np.sin((XX - s) * 0.16 + YY * 0.5) > 0.75
    a[m & streak] = C["mu1"]
    a[m & (np.abs(YY - top[None, :]) < 1.5)] = C["mu2"]
    rnd = random.Random(8)
    for k in range(16):                                         # bubbles riding along
        x = (rnd.uniform(0, W + 20) + s) % (W + 20) - 10
        y = base - rnd.uniform(3, th - 3)
        cv.disc(x, y, 3, "mu2"); cv.px(x - 1, y - 1, "bs5")
    return top, base


def cilia(cv, T, i, x0, top, alive):
    if alive < 0.8:
        return
    for j in range(5):
        x = x0 + 3 + j * 3.5
        a = 0.7 * math.sin(T * 11 - x * 0.28)
        L = 9 * alive
        cv.line(x, top, x + L * math.sin(a), top - L * math.cos(a), "pk5")


def draw_cell(cv, i, T, pts):
    x0 = cell_x(i)
    ti, tb = t_inf(i), t_burst(i)
    goblet = i % 4 == 2
    p = 0.0 if ti is None or T < ti else min(1.0, (T - ti) / 1.5)
    dead = tb is not None and T >= tb
    g = regrow(i, T) if dead else 1.0
    if dead and g > 0.02:
        p = 0.0
    if dead and g <= 0.02:
        # what is left: a shrivelled, dark stub
        sag = ease((T - tb) / 0.8)
        top = EP_B - lerp(EP_B - EP_T, 42, sag)
        cleared = ease((T - 12.6 - abs(i - I0) * 0.12) / 0.8)   # white cells clean it away
        if cleared >= 1:
            return
        cv.rect(x0 + 1, top, x0 + CW - 1, EP_B, "ti2")
        cv.rect(x0 + 2, top + 1, x0 + CW - 2, EP_B, "ti1")
        for k in range(3):                                      # crumpled, torn top edge
            cv.rect(x0 + 2 + k * 5, top - 2 - (k % 2) * 3, x0 + 5 + k * 5, top + 1, "ti1")
        rnd = random.Random(i)
        for k in range(8):
            cv.disc(x0 + rnd.uniform(4, CW - 4), top + rnd.uniform(4, max(5, EP_B - top - 4)), 1, "vo0")
        cv.disc(x0 + CW / 2 - 2, EP_B - 12, 2, "bg0"); cv.disc(x0 + CW / 2 + 3, EP_B - 8, 1.5, "bg0")
        return
    full = EP_B - EP_T
    hgt = full * (g if dead else 1.0)
    top = EP_B - hgt - (3 * p if not dead else 0)
    cv.rect(x0, top, x0 + CW, EP_B, "ti1")
    body = "ti3"
    cv.rect(x0 + 1, top + 1, x0 + CW - 1, EP_B, body)
    cv.rect(x0 + 1, top + 1, x0 + 3, EP_B, "ti4")
    if goblet and not dead:
        cv.disc(x0 + CW / 2, top + hgt * 0.3, CW / 2 - 2, "pk5")
        for k in range(7):
            cv.disc(x0 + 5 + (k * 5) % 11, top + 6 + (k * 7) % 22, 1.3, "mu1")
    ny = EP_B - (16 if goblet else 26) * (hgt / full)
    nuc = "bg1" if p > 0.35 else "vo0"
    cv.disc(x0 + CW / 2, ny, 6 * max(0.3, hgt / full), "ti1")
    cv.disc(x0 + CW / 2, ny, 5 * max(0.3, hgt / full), nuc)
    cv.disc(x0 + CW / 2 - 1.5, ny - 1.5, 1.2, "bg3" if p > 0.35 else "ti2")
    if p > 0:                                                   # taken over: virus parts everywhere
        rnd = random.Random(i * 7)
        for k in range(int(p * 30)):
            cv.disc(x0 + rnd.uniform(3, CW - 3), top + rnd.uniform(4, hgt - 4), 1, rnd.choice(("bg3", "bg2", "bg4")))
    cilia(cv, T, i, x0, top, 0.0 if p > 0.6 else (g if dead else 1.0))
    if i == I0:
        pts["cell"] = (x0 + CW / 2, top + 20)
    if dead and g > 0 and "new" not in pts and abs(i - I0) <= 1:
        pts["new"] = (x0 + CW / 2, top + 10)


def section(T):
    cv = Canvas(W, H)
    cv.a[:] = _static()
    pts = {}
    redden(cv, T)
    hh = vessel(cv, T)
    top, base = mucus(cv, T)
    for i in range(NC):
        draw_cell(cv, i, T, pts)
    cv.rect(0, BM, W, BM + 2, "ti4"); cv.rect(0, BM + 2, W, BM + 3, "ti2")
    viruses(cv, T, pts, base)
    immune(cv, T, pts, hh)
    antibodies(cv, T, pts, hh)
    pts["mucus"] = (60, int(base - mucus_th(T) / 2))
    pts["cilia"] = (cx_(4) + 2, EP_T - 4)
    dead = [i for i in range(NC) if t_burst(i) is not None and T >= t_burst(i)]
    if dead:
        far = max(dead, key=lambda i: abs(i - I0))
        pts["dead"] = (cx_(far), EP_B - 14)
    return cv, pts


# ------------------------------------------------------------------ the viruses
DROPS = [(56, 0.0), (cx_(I0) + 4, 0.35), (200, 0.8), (104, 1.25), (240, 1.6)]
FALL = 300.0


def _clear_t(k):
    return 13.2 + (k % 17) * 0.09


def viruses(cv, T, pts, base):
    mid = base - mucus_th(T) / 2
    # 1. droplets falling in, splatting on the mucus; their viruses stick and are swept away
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
                X.virus(cv, x - 6 + j * 6, y + 4 - (j % 2) * 8, 3.4, T, spin=j + k)
            if k == 1:
                pts["virus"] = (x - 6, y + 4)
        else:
            w = u - t_imp
            if w < 0.3:                                         # the splat
                cv.disc(x, yimp + 8, 16 * (1 - w / 0.3) + 2, "ai1")
            for j in range(3):
                if k == 1 and j == 0:
                    continue
                if T > _clear_t(k * 3 + j) + 0.6:
                    continue
                vx = x - 6 + j * 9 + SWEEP * w * 1.4
                vy = mid + (j - 1) * 5
                coat = antibody_coat(T, k * 3 + j)
                X.virus(cv, vx, vy, 3.6, T, spin=j + k + w, coat=coat)
    # 2. the one that gets through, into cell I0
    x, t0 = DROPS[1]
    t_imp = (base - 13 + 20) / FALL + t0
    if t_imp <= T < 3.9:
        y = lerp(mid, EP_T + 4, ease((T - t_imp) / (3.3 - t_imp)))
        r = 3.6 if T < 3.4 else lerp(3.6, 1.5, (T - 3.4) / 0.5)
        X.virus(cv, x - 6, y, r, T, spin=T)
        pts["virus"] = (x - 6, y)
    # 3. new viruses bursting out of every cell that falls
    for i in range(NC):
        tb = t_burst(i)
        if tb is None or T < tb:
            continue
        rnd = random.Random(100 + i)
        for j in range(6):
            u = T - tb
            k_id = 50 + i * 6 + j
            if T > _clear_t(k_id) + 0.6:
                continue
            ang = rnd.uniform(-2.6, -0.5); sp = rnd.uniform(25, 55)
            ox, oy = cx_(i), EP_T + 10
            fly = 1 - math.exp(-u * 3)
            ym = mid + rnd.uniform(-mucus_th(T) / 2 + 3, mucus_th(T) / 2 - 3)
            vx = ox + math.cos(ang) * sp * fly + SWEEP * max(0.0, u - 0.5) * rnd.uniform(0.6, 1.2)
            vy = lerp(oy + math.sin(ang) * sp * fly * 0.4, ym, ease(u / 0.9))
            if vx > W + 6:
                continue
            X.virus(cv, vx, vy, 3.4, T, spin=j + u, coat=antibody_coat(T, k_id))
            if i == I0 and j == 2:
                pts["copies"] = (vx, vy)


def antibody_coat(T, k):
    return max(0, min(5, int((T - 12.4 - (k % 17) * 0.05) * 8)))


# ------------------------------------------------------------------ white blood cells, antibodies
IMM = [(40, 9.1, 3), (120, 9.4, 6), (190, 9.7, 9), (80, 10.0, 4), (160, 10.3, 8), (236, 10.6, 10)]


def immune(cv, T, pts, hh):
    for k, (x0, t0, ci) in enumerate(IMM):
        if T < t0:
            continue
        u = T - t0
        tx, ty = cx_(ci), EP_B + 18
        leave = ease((T - 16.2 - k * 0.1) / 1.2)
        if u < 0.4:                                             # squeezing out through the vessel wall
            x, y = x0, VES_Y - hh + 2 - u * 15
            r = 5 + 5 * (u / 0.4)
        else:
            w = ease((u - 0.4) / 1.4)
            x = lerp(x0, tx, w) + 2 * math.sin(T * 3 + k)
            y = lerp(VES_Y - hh - 4, ty, w) + 1.5 * math.cos(T * 2.5 + k)
            if T > 12.4:                                        # up into the gap left by the dead cells
                y = lerp(ty, EP_B - 14, ease((T - 12.4 - k * 0.1) / 0.8))
            r = 10
        if leave > 0:
            y = lerp(y, VES_Y - hh - 4, leave)
            if leave >= 1:
                continue
        X.immune_cell(cv, x, y, r, T, k)
        if k == 1:
            pts["wbc"] = (x, y - 6)


def antibodies(cv, T, pts, hh):
    if T < 12.0 or T > 16.5:
        return
    rnd = random.Random(40)
    fade = ease((T - 15.6) / 0.8)
    for k in range(26):
        t0 = 12.0 + k * 0.06
        if T < t0 or rnd.random() < fade:
            continue
        u = T - t0
        x0 = rnd.uniform(10, W - 10)
        x = x0 + 6 * math.sin(T * 2 + k)
        y = lerp(VES_Y - hh, EP_T - 14 - rnd.uniform(0, 12), ease(u / 1.6))
        X.antibody(cv, x, y, -math.pi / 2 + 0.6 * math.sin(T * 3 + k), 6, "ln")
        if k == 12:
            pts["ab"] = (x, y)
