"""lung.py - one detailed cross-section of a few air sacs (alveoli) deep in his lungs.

Air comes down a tiny airway into round air sacs. Each sac is wrapped in capillaries: red blood cells pass by,
oxygen crosses the thin wall into them and they turn bright red.

Facts behind the picture (see UPLOAD.md): the virus can infect the cells lining the airways and air sacs (NHLBI);
the immune response inflames them; in severe cases fluid and cells build up in the air sacs, so less oxygen gets
into the blood (NIH / NHLBI). Most people recover (WHO).

section(T) -> (canvas, pts), T on one story clock (seconds):
  0-2.4    healthy: breaths of oxygen, blood picking it up
  2.4-4    viruses arrive and stick to the sac walls; infected wall cells break down
  4-6.6    immune cells pour in; the walls swell; fluid fills the sacs; fewer oxygen dots make it across
  7.8-10   antibodies; the fluid drains; the blood turns bright again
"""
import math, random
import numpy as np
from px import Canvas, C, BAYER
import shots as X
from olf import corona

W, H = 270, 480
TOP = 150                                   # above: the dark of the chest (labels live there)
BONE = 446                                  # a rib at the bottom
DUCT = (121, 149, 334)                      # x0, x1, bottom of the little airway
SACS = [(68, 262, 54), (202, 256, 54), (135, 378, 52), (2, 392, 40), (268, 394, 40)]
LEVEL = [0.62, 0.38, 0.72, 0.55, 0.55]      # how high the fluid rises in each sac at worst
TH = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
YY, XX = np.mgrid[0:H, 0:W]
BREATH = 2.4


def ease(u):
    u = min(1.0, max(0.0, u)); return u * u * (3 - 2 * u)


def lerp(a, b, u):
    return a + (b - a) * u


def breath(T):
    return math.sin(2 * math.pi * T / BREATH)


def radius(i, T):
    return SACS[i][2] * (1 + 0.035 * breath(T))


def fluid(i, T):
    return LEVEL[i] * ease((T - 4.6) / 1.8) * (1 - ease((T - 8.3) / 1.5))


def swell(T):
    return ease((T - 3.4) / 1.2) * (1 - ease((T - 8.4) / 1.4))


def oxy(i, T):
    return 1 - 0.85 * fluid(i, T) / max(LEVEL)


def surface(i, T):
    cx, cy, _ = SACS[i]
    r = radius(i, T)
    return cy + r - 2 * r * fluid(i, T)


# ------------------------------------------------------------------ the still parts
_STATIC = None


def _static():
    global _STATIC
    if _STATIC is not None:
        return _STATIC
    cv = Canvas(W, H)
    cv.a[:] = C["ti4"]
    cv.a[np.sin(XX * 0.05 + YY * 0.03) * np.sin(YY * 0.07 - XX * 0.02) > 0.45] = C["ti3"]
    f = np.sin(XX * 0.07 + 2.6 * np.sin(YY * 0.045 + XX * 0.012) + YY * 0.02)
    cv.a[np.abs(f) < 0.06] = C["ti2"]
    # the dark above the lung tissue, with a soft lumpy edge
    edge = TOP + 8 * np.sin(XX[0] * 0.045) + 5 * np.sin(XX[0] * 0.13 + 1)
    cv.a[YY < edge[None, :]] = C["sk0"]
    g = (YY < edge[None, :]) & (YY > edge[None, :] - 60) & (TH < (YY - (edge[None, :] - 60)) / 60 * 5)
    cv.a[g] = C["ti0"]
    cv.a[(YY >= edge[None, :]) & (YY < edge[None, :] + 2)] = C["ti2"]
    # a rib: yellow plates with pink seams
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


def sdf(T):
    """Signed distance to the air (negative inside a sac or the airway), and which sac is nearest."""
    ds = []
    for i, (cx, cy, r) in enumerate(SACS):
        ds.append(np.hypot(XX - cx, (YY - cy)) - radius(i, T))
    x0, x1, yb = DUCT
    dx = np.maximum(x0 - XX, XX - x1)
    dy = YY - yb
    duct = np.where((dx < 0) & (dy < 0), np.maximum(dx, dy), np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)))
    ds.append(duct.astype(float))
    D = np.stack(ds)
    return D.min(0), D.argmin(0), D


# ------------------------------------------------------------------ the scene
def section(T):
    cv = Canvas(W, H)
    cv.a[:] = _static()
    pts = {}
    sd, near, D = sdf(T)
    sw = swell(T)
    a = cv.a
    below = YY >= TOP - 20
    # (walls) the walls: thicker and redder when inflamed
    wall = (sd >= 0) & (sd < 7 + 3 * sw) & below
    a[wall] = C["ti3"]
    a[wall & (sd < 2)] = C["ti1"]
    if sw > 0:
        a[wall & (sd >= 2) & (TH < sw * 9)] = C["sr2"]
    # capillaries hugging each sac
    cap = (sd >= 8 + 3 * sw) & (sd < 17 + 3 * sw) & (near < 5) & below
    a[cap] = C["vo0"]
    a[cap & (sd >= 9 + 3 * sw) & (sd < 16 + 3 * sw)] = C["sr0"]
    # the air: deep blue, lighter at the edges
    air = sd < 0
    a[air] = C["vg0"]
    a[air & (sd > -5) & (TH < 6)] = C["vg1"]
    a[air & (YY < 100)] = C["sk0"]
    # fluid filling the sacs from the bottom
    for i in range(len(SACS)):
        if fluid(i, T) <= 0.01:
            continue
        cx, cy, _ = SACS[i]
        sy = surface(i, T) + 1.5 * np.sin(XX * 0.2 + T * 4 + i)
        m = air & (near == i) & (YY > sy)
        a[m] = C["ai0"]
        a[m & (TH < 3)] = C["ai1"]
        a[m & (np.abs(YY - sy) < 1.5)] = C["ai2"]
        rnd = random.Random(i)
        for k in range(5):                                      # bubbles in it
            bx = cx + rnd.uniform(-30, 30); by = cy + SACS[i][2] - ((T * 9 + k * 13) % 40)
            if by > surface(i, T) + 3:
                cv.disc(bx, by, 1.5, "ai2")
    blood(cv, T, pts, sw)
    lining(cv, T, pts, sw)
    oxygen(cv, T, pts)
    viruses(cv, T, pts)
    immune(cv, T, pts)
    antibodies(cv, T, pts)
    pts["sac"] = (SACS[0][0] + 10, SACS[0][1] - 18)
    pts["fluid"] = (SACS[2][0] - 18, surface(2, T) + 8)
    return cv, pts


def ring_pt(i, ang, T, off):
    cx, cy, _ = SACS[i]
    r = radius(i, T) + off
    return cx + math.cos(ang) * r, cy + math.sin(ang) * r


def blood(cv, T, pts, sw):
    """Red blood cells flowing round each sac: dark on the way in, bright red once they have picked up oxygen."""
    for i in range(len(SACS)):
        n = 14 if i < 3 else 10
        ox = oxy(i, T)
        for k in range(n):
            ph = (k / n + T * 0.09) % 1.0                         # 0 = arriving, 1 = leaving
            ang = math.pi * 0.5 + ph * 2 * math.pi * 0.95
            x, y = ring_pt(i, ang, T, 12.5 + 3 * sw)
            if y < TOP - 4 or (DUCT[0] - 4 < x < DUCT[1] + 4 and y < DUCT[2] + 2):
                continue
            b = ox * ph
            dark, body, hi = (("ti0", "vo0", "sr0") if b < 0.3 else ("vo0", "sr0", "sr1") if b < 0.6 else ("vo0", "sr2", "sr3"))
            cv.disc(x, y, 4.2, dark); cv.disc(x - 0.4, y - 0.4, 3.4, body); cv.disc(x - 1, y - 1, 1.2, hi)
    pts["rbc"] = ring_pt(0, math.pi * 0.5 + 0.8 * 2 * math.pi * 0.95, T, 12.5 + 3 * sw)   # a fixed spot on the capillary


INF = [(0, 3.6, 2.9), (0, 4.4, 0.6), (1, 3.9, 2.4), (1, 4.8, 0.2), (2, 4.1, 3.9), (2, 3.8, 5.3), (3, 4.6, 5.8), (4, 4.6, 3.5)]


def lining(cv, T, pts, sw):
    """The wall cells: little round bumps on the inside of each sac. Infected ones go grey and break up."""
    for i in range(len(SACS)):
        for k in range(6):
            ang = k * 2 * math.pi / 6 + i * 0.5
            hit = [t0 for (j, t0, a0) in INF if j == i and abs((ang - a0 + math.pi) % (2 * math.pi) - math.pi) < 0.5]
            x, y = ring_pt(i, ang, T, -3)
            if y < TOP - 4:
                continue
            if hit:
                t0 = hit[0]
                p = ease((T - t0) / 1.0)
                back = ease((T - 8.6) / 1.0)
                if p > 0.9 and back < 0.5:                           # broken: a ragged gap
                    cv.disc(x, y, 3, "ti1"); cv.px(x, y, "bg0")
                    continue
                col = "bs3" if p > 0.4 and back < 0.5 else "pk5"
                cv.disc(x, y, 4.5, "ti1"); cv.disc(x, y, 3.6, col); cv.disc(x - 0.5, y - 0.5, 1.6, "ti2" if col == "pk5" else "fr0")
            else:
                cv.disc(x, y, 4.0, "ti1"); cv.disc(x, y, 3.0, "ti4"); cv.disc(x - 0.5, y - 0.5, 1.4, "ti2")


def oxygen(cv, T, pts):
    """Oxygen: pairs of white dots riding each breath down the airway into the sacs, then across the wall."""
    P, N = 2.4, 30
    cx_d = (DUCT[0] + DUCT[1]) / 2
    for k in range(N):
        t0 = k * P / N
        cyc = math.floor((T - t0) / P)
        u = T - t0 - cyc * P                                        # seconds into this dot's trip
        rnd = random.Random(k * 977 + cyc * 13)
        i = (0, 1, 2, 0, 1, 2, 3, 4)[k % 8]
        cx, cy, _ = SACS[i]
        ang = rnd.uniform(0, 2 * math.pi)
        if i < 3 and SACS[i][1] - 40 < TOP:
            pass
        tx, ty = ring_pt(i, ang, T, -1)
        if ty < TOP + 6:
            ang = math.pi - ang if ang > math.pi else ang
            tx, ty = ring_pt(i, ang, T, -1)
        jx = rnd.uniform(-8, 8)
        if u < 1.0:
            x, y = cx_d + jx, lerp(-6, 250 if i < 2 else 320, u)
        elif u < 1.8:
            v = ease((u - 1.0) / 0.8)
            sx, sy = cx_d + jx, 250 if i < 2 else 320
            x, y = lerp(sx, tx, v), lerp(sy, ty, v)
            if fluid(i, T) > 0.05 and y > surface(i, T) - 2 and sy < surface(i, T):
                ys = surface(i, T) - 3
                k_ = (ys - sy) / max(ty - sy, 1e-6)
                if v > k_:                                          # stuck on the fluid
                    x, y = lerp(sx, tx, k_), ys
                    if (u - 1.0) > 0.6:
                        continue
        elif u < 2.0:
            x, y = tx, ty                                           # across: a tiny flash in the wall
            if not (fluid(i, T) > 0.05 and ty > surface(i, T)):
                cv.disc(x, y, 2.5 * (1 - (u - 1.8) / 0.2), "white")
            continue
        else:
            continue
        cv.disc(x - 1.6, y, 2.1, "ai1"); cv.disc(x + 1.6, y, 2.1, "ai2")
        cv.px(x - 2, y - 1, "white")
        if k == 3 and 1.05 < u < 1.75:
            pts["oxygen"] = (x, y)
        if "oxygen" not in pts and 0.2 < u < 1.0 and i == 0:
            pts["oxygen"] = (x, y)


VIR = [(2.4 + k * 0.17, i, a0) for k, (i, t_, a0) in enumerate(INF)]


def viruses(cv, T, pts):
    cx_d = (DUCT[0] + DUCT[1]) / 2
    gone = 8.4
    for k, (t0, i, a0) in enumerate(VIR):
        u = T - t0
        if u < 0 or T > gone + k * 0.06:
            continue
        tx, ty = ring_pt(i, a0, T, -9)
        if u < 0.8:
            x, y = cx_d + (k % 3 - 1) * 6, lerp(-10, 240, u / 0.8)
        else:
            v = ease((u - 0.8) / 0.6)
            x, y = lerp(cx_d, tx, v), lerp(240, ty, v)
        coat = max(0, min(5, int((T - 7.9 - k * 0.05) * 8)))
        corona(cv, x, y, 4.6, T, spin=k + T * 0.4, coat=coat)
        if k == 0:
            pts["virus"] = (x, y)
        # copies, after the wall cell it stuck to has broken down
        tb = INF[k][1] + 0.9
        if T > tb:
            rnd = random.Random(k)
            for j in range(3):
                w = T - tb
                cx, cy, _ = SACS[i]
                ex = lerp(tx, cx + rnd.uniform(-25, 25), 1 - math.exp(-w * 1.5)) + 3 * math.sin(T * 2 + j)
                ey = lerp(ty, cy + rnd.uniform(-25, 25), 1 - math.exp(-w * 1.5))
                corona(cv, ex, ey, 3.8, T, spin=j + T * 0.5, coat=coat)


MAC = [(0, 3.9, 1.2), (1, 4.2, 4.0), (2, 4.4, 2.0), (0, 4.9, 4.4), (2, 5.2, 0.4), (1, 5.4, 1.5)]


def immune(cv, T, pts):
    for k, (i, t0, a0) in enumerate(MAC):
        if T < t0:
            continue
        u = T - t0
        out = ease((T - 9.0 - k * 0.1) / 0.8)
        if out >= 1:
            continue
        sx, sy = ring_pt(i, a0, T, 10)
        cx, cy, r = SACS[i]
        wx = cx + math.cos(a0 + 0.4 * math.sin(T * 0.7 + k)) * r * 0.45
        wy = cy + math.sin(a0 + 0.4 * math.sin(T * 0.7 + k)) * r * 0.45
        v = ease(u / 0.8) * (1 - out)
        x, y = lerp(sx, wx, v), lerp(sy, wy, v)
        X.immune_cell(cv, x, y, 5 + 5 * ease(u / 0.5) * (1 - out), T, k)
        if k == 0:
            pts["imm"] = (x, y - 4)


def antibodies(cv, T, pts):
    if T < 7.7 or T > 9.6:
        return
    rnd = random.Random(40)
    fade = ease((T - 9.0) / 0.5)
    for k in range(22):
        t0 = 7.7 + k * 0.04
        if T < t0 or rnd.random() < fade:
            continue
        u = T - t0
        i = k % 3
        ang = rnd.uniform(0, 2 * math.pi)
        sx, sy = ring_pt(i, ang, T, 10)
        cx, cy, r = SACS[i]
        ex, ey = cx + math.cos(ang) * r * 0.4, cy + math.sin(ang) * r * 0.4
        v = ease(u / 0.9)
        x, y = lerp(sx, ex, v) + 3 * math.sin(T * 2 + k), lerp(sy, ey, v)
        X.antibody(cv, x, y, ang + math.pi + 0.5 * math.sin(T * 3 + k), 5, "ln")
        if k == 4:
            pts["ab"] = (x, y)
