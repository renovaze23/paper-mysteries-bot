"""shots.py - every picture in "How the Flu Takes Over Your Cells" (Pixel Inside, video 1).
Each shot function takes local time t and returns (canvas, pts): pts are where the pointer labels aim.

Facts on screen and where they come from (checked December 2026); kept at a general, textbook level:
  * flu spreads mainly by droplets made when people cough, sneeze or talk - CDC "How Flu Spreads".
  * you can infect others from about 1 day before symptoms start - CDC "Key Facts About Influenza".
  * mucus and the airway lining trap most particles (mucociliary clearance) - standard physiology.
  * the virus's surface spikes (HA, NA) are what the immune system's antibodies recognise; small changes in them
    ("antigenic drift") are why the flu vaccine is updated every season - CDC "How Flu Viruses Can Change".
  * antibiotics treat bacteria, not viruses; flu antivirals are different medicines - CDC "Preventing Seasonal Flu".
  * most flu symptoms come from the immune response; cytokines reach the hypothalamus and raise the temperature -
    UConn Today (immunologist), Popular Science, Harvard Health.
"""
import math, random
import numpy as np
from px import Canvas, C, BAYER, text_width
import art as A

W, H = 270, 480


def ease(u):
    u = min(1.0, max(0.0, u)); return u * u * (3 - 2 * u)


def lerp(a, b, u):
    return a + (b - a) * u


# ------------------------------------------------------------------ the characters
def virus(cv, x, y, r, t=0.0, body="bg2", lit="bg3", dark="bg0", spike="ln", spin=0.0, drift_shape=0.0, coat=0):
    """A flu virus: a round body studded with spikes (two kinds), a lit edge. coat: antibodies stuck on it."""
    n = max(8, int(r * 1.6))
    for k in range(n):
        a = spin + 2 * math.pi * k / n
        L = r * (0.45 if k % 3 else 0.6)
        x0, y0 = x + math.cos(a) * r, y + math.sin(a) * r
        x1, y1 = x + math.cos(a) * (r + L * 0.7), y + math.sin(a) * (r + L * 0.7)
        cv.line(x0, y0, x1, y1, dark)
        if k % 3:
            cv.disc(x1, y1, max(1, r * 0.13), spike)
        else:
            w = max(1, r * 0.12)
            cv.rect(x1 - w, y1 - w, x1 + w + 1, y1 + w + 1, "vo3" if drift_shape < 0.5 else "fr1")
    cv.disc(x, y, r + 1, dark)
    cv.disc(x, y, r, body)
    cv.disc(x - r * 0.25, y - r * 0.25, r * 0.6, lit)
    cv.disc(x - r * 0.4, y - r * 0.4, max(1, r * 0.2), "bg4")
    if r > 10:                                                   # the genes inside, coiled
        for k in range(5):
            a = k * 1.3 + spin
            cv.px(x + math.cos(a) * r * 0.35, y + math.sin(a) * r * 0.35 + 2, "bg0")
    for k in range(coat):
        a = spin + 2 * math.pi * k / max(1, coat) + 0.3
        antibody(cv, x + math.cos(a) * (r + r * 0.5), y + math.sin(a) * (r + r * 0.5), a + math.pi, max(3, r * 0.35))


def antibody(cv, x, y, ang, s=5, col="ln"):
    """A Y-shaped antibody: stem pointing along ang + pi, arms opening towards ang."""
    ux, uy = math.cos(ang), math.sin(ang)
    px_, py_ = -uy, ux
    base = (x - ux * s, y - uy * s)
    fork = (x, y)
    a1 = (x + ux * s * 0.8 + px_ * s * 0.7, y + uy * s * 0.8 + py_ * s * 0.7)
    a2 = (x + ux * s * 0.8 - px_ * s * 0.7, y + uy * s * 0.8 - py_ * s * 0.7)
    for (p, q) in ((base, fork), (fork, a1), (fork, a2)):
        cv.line(p[0] + 1, p[1] + 1, q[0] + 1, q[1] + 1, "sk0")
        cv.line(*p, *q, col)
        cv.line(p[0], p[1] + 1, q[0], q[1] + 1, col)


def bacterium(cv, x, y, L=30, r=8, ang=0.2, col="lf3", lit="lf4", dark="lf1"):
    ux, uy = math.cos(ang), math.sin(ang)
    for k in range(int(L)):
        cx, cy = x + ux * (k - L / 2), y + uy * (k - L / 2)
        cv.disc(cx, cy, r + 1, dark)
    for k in range(int(L)):
        cx, cy = x + ux * (k - L / 2), y + uy * (k - L / 2)
        cv.disc(cx, cy, r, col)
    for k in range(int(L)):
        cx, cy = x + ux * (k - L / 2), y + uy * (k - L / 2)
        cv.disc(cx - 2, cy - 3, r * 0.35, lit)


def immune_cell(cv, x, y, r, t, k=0, col="bs4"):
    """A white blood cell: a lumpy pale blob with a bean-shaped nucleus."""
    pts = []
    for j in range(14):
        a = 2 * math.pi * j / 14
        rr = r * (1 + 0.12 * math.sin(a * 3 + t * 4 + k))
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    A.outline_poly(cv, pts, col, "sk1")
    cv.disc(x - r * 0.2, y - r * 0.25, r * 0.45, "bs5")
    cv.disc(x + r * 0.15, y + r * 0.1, r * 0.38, "cl3"); cv.disc(x + r * 0.15, y + r * 0.1, r * 0.25, "sk4")


def lining(cv, y0, t, cw=26, ch=74, x_off=0.0, infected=None, mucus=True, cilia=True, seed=1):
    """The airway lining: a row of tall cells with beating cilia, a moving mucus blanket above.
    infected: function(i) -> 0..1, how far cell i is taken over (green specks, darker, swollen)."""
    n = W // cw + 3
    i0 = int(math.floor(x_off / cw))
    for j in range(n):
        i = i0 + j
        x = i * cw - x_off
        inf = infected(i) if infected else 0.0
        top = y0 - (4 * inf if inf > 0.6 else 0)
        cv.rect(x, top, x + cw, y0 + ch, "ti0")
        cv.rect(x + 1, top + 1, x + cw - 1, y0 + ch, "ti2" if inf < 0.5 else "ti1")
        cv.rect(x + 1, top + 1, x + 4, y0 + ch, "ti3"); cv.rect(x + 1, top + 1, x + 2, y0 + ch, "ti4")
        cv.disc(x + cw / 2, y0 + ch * 0.68, cw * 0.27, "ti0"); cv.disc(x + cw / 2, y0 + ch * 0.68, cw * 0.2, "ti1")
        cv.px(x + cw / 2 - 2, y0 + ch * 0.68 - 2, "ti3")
        if inf > 0:
            rnd = random.Random(i * 7 + seed)
            for _ in range(int(inf * 22)):
                cv.px(x + rnd.uniform(3, cw - 3), y0 + rnd.uniform(4, ch * 0.55), rnd.choice(("bg3", "bg2", "bg4")))
        if cilia:
            for c in range(2, cw - 1, 3):
                sway = 3 * math.sin(t * 9 + (i * cw + c) * 0.35)
                cv.line(x + c, top, x + c + sway, top - 7, "ti4" if inf < 0.5 else "ti3")
    cv.rect(0, y0 + ch, W, y0 + ch + 2, "ti0")
    if mucus:
        my0 = y0 - 22
        th = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
        band = cv.a[my0:y0 - 8]
        m = th[my0:y0 - 8] < 7
        band[m] = C["mu1"]
        for k in range(14):                                     # mucus blobs sliding along
            x = (k * 23 - t * 24 + x_off * 0.0) % (W + 30) - 15
            cv.disc(x, my0 + 5 + (k % 3) * 3, 3 + k % 2, "mu1"); cv.px(x - 1, my0 + 4 + (k % 3) * 3, "mu2")


def tissue_bg(cv, y0=0, y1=H, seed=2):
    A.bands(cv, y0, y1, ["ti1", "ti0", "ti0", "ti1"], seam=4)
    rnd = random.Random(seed)
    for _ in range(34):                                         # far cells, out of focus, lit from above-left
        x, y, r = rnd.uniform(0, W), rnd.uniform(y0, y1), rnd.uniform(7, 18)
        cv.disc(x + 1, y + 2, r, "sk0")
        cv.disc(x, y, r, "ti2")
        cv.disc(x + r * 0.15, y + r * 0.15, r * 0.8, "ti1")
        cv.disc(x - r * 0.3, y - r * 0.3, r * 0.45, "ti3")
        cv.disc(x - r * 0.4, y - r * 0.4, max(1, r * 0.18), "ti4")


# ------------------------------------------------------------------ inside his nose: one cell, turned into a factory
def cell(t):
    cv = Canvas(W, H)
    tissue_bg(cv)
    cx, cy = 135, 270
    swell = 1 + 0.06 * math.sin(t * 2 * math.pi / 1.2) + 0.08 * ease(t / 2.4)
    w, h = 74 * swell, 150 * (1 + (swell - 1) * 0.5)
    # neighbours
    for dx in (-130, 130):
        cv.rect(cx + dx - 52, cy - 140, cx + dx + 52, cy + 200, "ti0")
        cv.rect(cx + dx - 50, cy - 138, cx + dx + 50, cy + 200, "ti2")
        cv.disc(cx + dx, cy + 90, 26, "ti1")
    pts = []
    for j in range(40):
        a = 2 * math.pi * j / 40
        wob = 1 + 0.04 * math.sin(a * 5 + t * 6)
        pts.append((cx + math.cos(a) * w * wob, cy + math.sin(a) * h * wob))
    A.outline_poly(cv, pts, "ti1", "ti0")
    cv.disc(cx, cy + 70, 30, "ti0"); cv.disc(cx, cy + 70, 26, "vo0"); cv.disc(cx - 8, cy + 62, 8, "ti2")
    rnd = random.Random(3)
    for k in range(70):                                         # the cell, packed with new viruses
        a, rr = rnd.uniform(0, 2 * math.pi), rnd.uniform(0, 0.85) ** 0.6
        x, y = cx + math.cos(a) * w * rr * 0.9, cy + math.sin(a) * h * rr * 0.9 - 30
        if (x - cx) ** 2 / 30 ** 2 + (y - cy - 70) ** 2 / 30 ** 2 < 1:
            continue
        x += math.sin(t * 5 + k) * 1.5
        virus(cv, x, y, 4, t, spin=k)
    # viruses breaking out at the top
    for k in range(10):
        age = (t * 0.9 + k * 0.23) % 1.0
        x = cx + (k - 4.5) * 12 + math.sin(k) * 6
        y = cy - h + 6 - age * 140
        virus(cv, x, y, 5, t, spin=k)
    for x in range(int(cx - w * 0.6), int(cx + w * 0.6), 7):     # cilia on top, limp now
        cv.line(x, cy - h + 4, x + 3, cy - h - 3, "ti3")
    return cv, {"cell": (cx + 40, cy - 40)}


# ------------------------------------------------------------------ the sneeze
def head(cv, x, y, face=1, skin="sp3", shade="sp2", hair="sp0", t=0.0, sneeze=0.0):
    """A simple side-on head: face = +1 looks right."""
    f = face
    cv.disc(x, y, 34, shade); cv.disc(x - f * 2, y - 2, 32, skin)
    cv.poly([(x + f * 22, y - 10), (x + f * 40, y + 4), (x + f * 24, y + 10)], skin)        # nose
    cv.line(x + f * 24, y + 10, x + f * 40, y + 4, shade)
    cv.poly([(x - 36, y - 10), (x + 36, y - 10), (x + 30, y - 34), (x, y - 40), (x - 30, y - 34)], hair)
    cv.rect(x + f * 14 - 2, y - 6, x + f * 14 + 3, y - 1 + (3 if sneeze > 0.5 else 0), "sk0")    # eye (shut when sneezing)
    my = y + 18
    if sneeze > 0.5:
        cv.disc(x + f * 22, my, 5, "ti0")
    else:
        cv.line(x + f * 16, my, x + f * 26, my, "ti1")
    cv.rect(x - 14, y + 30, x + 14, y + 60, shade); cv.rect(x - 12, y + 30, x + 12, y + 60, skin)   # neck



# ------------------------------------------------------------------ hook: him, sick
HERO = dict(skin="sp4", shade="sp3", hair="ru1")
NOSE = (135, 226)                                                # his nose in the sick close-up (the zoom target)


def sick(t):
    """The hook: a close-up of him at home on day 2, plainly ill. Front-facing so the symptoms read."""
    cv = Canvas(W, H)
    A.bands(cv, 0, H, ["gl0", "gl1", "gl1", "gl0"], seam=4)
    for y in range(0, 300, 16):                                    # wallpaper dots
        for x in range(8 + (y // 16 % 2) * 12, W, 24):
            cv.px(x, y + 8, "gl2")
    cv.rect(178, 48, 258, 140, "sp1"); cv.rect(182, 52, 254, 136, "sk1")      # a night window
    cv.rect(217, 52, 219, 136, "sp1"); cv.rect(182, 93, 254, 95, "sp1")
    for k in range(8):
        cv.px(188 + k * 8, 58 + (k * 23) % 72, "sk5")
    cv.disc(240, 70, 6, "bs5"); cv.disc(243, 68, 5, "sk1")                    # the moon
    shake = (1 if int(t * 15) % 2 else -1) if t < 1.3 or t > 2.0 else 0         # shivering
    sn = 1.45 < t < 1.95                                                        # the sneeze
    pre = 1.1 < t <= 1.45                                                       # ah... ah...
    x, y = 135 + shake, 205 - (6 if pre else 0) + (4 if sn else 0)
    # the blanket, wrapped round him
    A.outline_poly(cv, [(x - 34, 262), (x + 34, 262), (x + 120, 330), (x + 130, H), (x - 130, H), (x - 120, 330)], "bp2", "bp0")
    for k in range(-4, 5):
        cv.line(x + k * 10, 270, x + k * 30, H, "bp1")
    A.outline_poly(cv, [(x - 34, 262), (x + 4, 300), (x - 10, 330), (x - 60, 300)], "bp3", "bp1")   # the folded edge
    # head
    cv.disc(x - 60, y + 8, 12, "sp3"); cv.disc(x + 60, y + 8, 12, "sp3")        # ears
    cv.disc(x, y, 62, "sp3"); cv.disc(x - 2, y - 2, 59, "sp4")
    cv.rect(x - 22, y + 50, x + 22, y + 66, "sp3")                              # neck in the blanket
    # messy hair
    cv.poly([(x - 62, y - 8), (x - 58, y - 40), (x - 34, y - 62), (x, y - 68), (x + 36, y - 60), (x + 60, y - 36),
             (x + 62, y - 8), (x + 48, y - 30), (x + 30, y - 22), (x + 10, y - 34), (x - 14, y - 24), (x - 40, y - 30)], "ru1")
    for k, (hx, hy) in enumerate(((-30, -66), (-6, -74), (18, -70), (40, -60))):
        cv.poly([(x + hx - 6, y + hy + 8), (x + hx + 2, y + hy - 4), (x + hx + 8, y + hy + 8)], "ru1")
    cv.line(x - 30, y - 56, x + 20, y - 62, "ru2")
    # sweat on the forehead
    for k, (sx, sy) in enumerate(((-28, -20), (26, -16), (44, -6))):
        d = (t * 18 + k * 7) % 10
        cv.disc(x + sx, y + sy + d, 3, "ai1"); cv.px(x + sx - 1, y + sy + d - 1, "bs5")
    # eyes: droopy, tired; shut while sneezing
    for ex in (-23, 23):
        cx, cy = x + ex, y + 2
        cv.line(cx - 12, cy - 16 + (4 if ex < 0 else 0), cx + 12, cy - 16 + (0 if ex < 0 else 4), "ru0")   # sad brows
        if sn or pre:
            cv.line(cx - 9, cy, cx + 9, cy + (2 if sn else 0), "sk0"); cv.line(cx - 9, cy + 1, cx + 9, cy + 1, "sk0")
        else:
            cv.rect(cx - 9, cy - 5, cx + 9, cy + 5, "bs5")
            cv.disc(cx, cy + 1, 4, "sk0"); cv.px(cx - 1, cy - 1, "bs5")
            cv.rect(cx - 10, cy - 7, cx + 10, cy - 1, "sp3")                    # heavy eyelids
        cv.line(cx - 9, cy + 8, cx + 9, cy + 8, "ti2")                          # dark rings
    # flushed cheeks, dithered
    for cx in (x - 36, x + 36):
        for py in range(y + 12, y + 32):
            for qx in range(cx - 12, cx + 12):
                if (qx - cx) ** 2 + (py - y - 22) ** 2 < 120 and BAYER[py % 4][qx % 4] < 0.55:
                    cv.px(qx, py, "ti3")
    # the red, runny nose
    nx, ny = x, y + 21
    cv.disc(nx, ny, 11, "fr0"); cv.disc(nx - 3, ny - 3, 4, "ti4")
    cv.px(nx - 4, ny + 6, "ti1"); cv.px(nx + 4, ny + 6, "ti1")
    drip = (t * 0.8) % 1.0
    if not sn:
        cv.line(nx + 4, ny + 8, nx + 4, ny + 8 + int(8 * drip), "mu1"); cv.disc(nx + 4, ny + 9 + int(8 * drip), 2, "mu2")
    # mouth + thermometer
    if sn:
        cv.disc(x, y + 44, 7, "ti0")
    else:
        cv.line(x - 10, y + 44, x + 10, y + 44, "ti1")
        for d in range(-1, 3):
            cv.line(x + 4, y + 43 + d, x + 66, y + 58 + d, "bs5" if d < 2 else "bs4")
        cv.line(x + 26, y + 49, x + 62, y + 58, "fr0"); cv.line(x + 26, y + 50, x + 62, y + 59, "fr0")                          # the reading
        cv.disc(x + 3, y + 43, 3, "fr0")
    # ah-choo: a spray of droplets toward us
    if sn:
        u = (t - 1.45) / 0.5
        rnd = random.Random(11)
        for k in range(120):
            a = rnd.uniform(0, 2 * math.pi); v = rnd.uniform(20, 140) * u
            px_, py_ = nx + math.cos(a) * v, ny + 10 + math.sin(a) * v * 0.8
            r = 1 if k % 3 else 2
            cv.disc(px_, py_, r, "ai2" if k % 4 else "bs5")
    # a table at the front, with a tissue box and a mug of tea
    cv.rect(0, 392, W, H, "sp1"); cv.rect(0, 392, W, 396, "sp2"); cv.line(0, 397, W, 397, "sp0")
    for k, (tx, ty) in enumerate(((100, 430), (120, 444), (150, 428))):
        cv.disc(tx, ty, 7, "bs5"); cv.disc(tx + 3, ty - 2, 3, "bs4")
    cv.rect(18, 400, 80, 446, "bs5"); cv.rect(18, 400, 80, 406, "bp3"); cv.rect(18, 440, 80, 446, "bs4")
    cv.poly([(38, 400), (48, 380), (58, 400)], "bs5")
    cv.rect(198, 410, 236, 452, "fr0"); cv.rect(200, 410, 234, 416, "ru0"); cv.disc(240, 430, 8, "fr0"); cv.disc(240, 430, 4, "gl1")
    for k in range(3):
        sy = 400 - ((t * 20 + k * 12) % 36)
        cv.px(210 + k * 8 + int(2 * math.sin(t * 6 + k)), sy, "bs5")
    return cv, {"face": (x - 40, y - 40), "thermo": (x + 60, y + 57), "nose": (nx, ny)}


def sneeze(t):
    cv = Canvas(W, H)
    A.bands(cv, 0, H, ["gl0", "gl1", "gl2", "gl1"], seam=4)
    for y in range(300, H, 18):
        cv.line(0, y, W, y, "gl0")
    cv.rect(0, 380, W, H, "sp1"); cv.rect(0, 380, W, 382, "sp2")
    head(cv, 60, 240, 1, t=t, sneeze=1.0 if 0.5 < t < 1.2 else 0.0)
    head(cv, 214, 246, -1, skin="sp4", shade="sp3", hair="ru1", t=t)
    cv.rect(26, 300, 96, 400, "bp1"); cv.rect(180, 306, 250, 400, "bg1")
    # the droplet cloud
    if t >= 0.6:
        u = t - 0.6
        rnd = random.Random(5)
        for k in range(160):
            a = rnd.uniform(-0.5, 0.5); v = rnd.uniform(40, 150); r = rnd.choice((1, 1, 2, 2, 3))
            d = v * (1 - math.exp(-u * 2.2))
            x, y = 100 + math.cos(a) * d, 258 + math.sin(a) * d + 6 * u * u * (r - 1)
            if x < 250:
                cv.disc(x, y, r, "ai2" if r < 3 else "ai1")
                if r == 3 and k % 4 == 0:
                    virus(cv, x, y, 2, t, spin=k)
    # a zoomed bubble: inside a droplet, the virus
    if t >= 1.5:
        u = ease((t - 1.5) / 0.3)
        bx, by, R = 150, 150, int(36 * u)
        if R > 3:
            cv.line(150, 186, 160, 252, "bs5")
            cv.disc(bx, by, R + 2, "bs5"); cv.disc(bx, by, R, "ai1")
            if u >= 1:
                virus(cv, bx, by, 14, t, spin=t)
    return cv, {"cloud": (160, 262), "bubble": (150, 150)}


# ------------------------------------------------------------------ the airway: mucus traps most of them
LIN_Y = 330


def airway(t):
    cv = Canvas(W, H)
    tissue_bg(cv, 0, LIN_Y - 22, seed=4)
    lining(cv, LIN_Y, t)
    cv.rect(0, LIN_Y + 76, W, H, "ti0")
    rnd = random.Random(8)
    for k in range(9):                                          # viruses drifting down onto the mucus
        x0 = rnd.uniform(20, 250); t0 = k * 0.25
        if t < t0:
            continue
        y = min(LIN_Y - 18, 120 + (t - t0) * 140)
        x = x0
        stuck = y >= LIN_Y - 18
        if stuck and k != 4:
            x = x0 - (t - t0 - (LIN_Y - 138) / 140) * 24        # carried off by the mucus
        if k == 4 and stuck:                                     # this one slips through to a cell
            y = min(LIN_Y - 6, y + (t - t0 - 1.4) * 30)
        virus(cv, x, y, 6, t, spin=k)
    return cv, {"lining": (60, LIN_Y + 30), "mucus": (200, LIN_Y - 16), "one": (rnd.uniform(0, 1) * 0 + 140, LIN_Y - 8)}


# ------------------------------------------------------------------ docking: a key in a lock
SURF = 330


def dock(t):
    cv = Canvas(W, H)
    A.bands(cv, 0, SURF, ["sk0", "ti0", "ti0", "ti1"], seam=4)
    # the cell surface, with receptor sockets
    pull = ease((t - 2.2) / 1.6)
    for x in range(W):
        dent = 70 * pull * math.exp(-((x - 135) / 34) ** 2)
        top = SURF + dent * 0.0
        cv.rect(x, top, x + 1, H, "ti2")
        cv.px(x, top, "ti0"); cv.rect(x, top + 1, x + 1, top + 4, "ti4"); cv.rect(x, top + 4, x + 1, top + 9, "ti3")
    for x in range(14, W, 30):
        if abs(x - 134) < 8:
            continue
        cv.rect(x - 3, SURF - 6, x + 4, SURF, "ti3"); cv.rect(x - 1, SURF - 4, x + 2, SURF, "ti0")
    cv.rect(131, SURF - 6, 138, SURF, "ti3"); cv.rect(133, SURF - 4, 136, SURF, "ti0")
    # the virus comes down; its spike finds the socket
    vy = lerp(120, SURF - 40, ease(t / 1.4))
    if t > 2.2:                                                  # the membrane wraps it and pulls it in
        vy = SURF - 40 + 110 * pull
    virus(cv, 135, vy, 30, t, spin=math.pi / 2 - 2 * math.pi / 48 * 0)
    if t > 1.4:
        cv.rect(132, vy + 30, 138, SURF, "vo3")                  # the spike, seated
    if 1.4 < t < 1.6:
        cv.disc(135, SURF - 3, 10, "ln"); cv.disc(135, SURF - 3, 5, "bs5")
    if t > 2.2:                                                  # membrane closing over the top
        for x in range(int(135 - 44 * pull), int(135 + 44 * pull)):
            y = SURF + 110 * pull - 44 * math.sqrt(max(0.0, 1 - ((x - 135) / 44) ** 2)) * pull - 4
            cv.rect(x, y - 2, x + 1, y + 1, "ti2")
            cv.px(x, y - 2, "ti3")
        th = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
        reg = np.zeros((H, W), bool); reg[SURF:, :] = True
        cv.a[reg & (cv.a == C["ti2"]) & (th < 3)] = C["ti3"]
    return cv, {"spike": (138, SURF - 4), "pocket": (180, SURF + 30)}


# ------------------------------------------------------------------ the factory
def factory(t):
    cv = Canvas(W, H)
    tissue_bg(cv, seed=6)
    cx, cy = 135, 280
    pts = [(cx + math.cos(a) * 120, cy + math.sin(a) * 170) for a in np.linspace(0, 2 * math.pi, 44)[:-1]]
    A.outline_poly(cv, pts, "ti2", "ti0")
    Y, X_ = np.mgrid[0:H, 0:W]
    inside = ((X_ - cx) / 117) ** 2 + ((Y - cy) / 167) ** 2 < 1
    cres = inside & (((X_ - cx - 14) / 117) ** 2 + ((Y - cy - 18) / 167) ** 2 > 1)        # light from the upper left
    cv.a[cres] = C["ti3"]
    cv.a[cres & (((X_ - cx - 5) / 117) ** 2 + ((Y - cy - 6) / 167) ** 2 > 1)] = C["ti4"]
    for k in range(18):                                          # cell machinery: little organelles
        a = k * 2.1; r = 60 + (k * 13) % 50
        x, y = cx + math.cos(a) * r * 0.8, cy + math.sin(a) * r * 1.1
        cv.rect(x - 4, y - 2, x + 5, y + 3, "ti1"); cv.rect(x - 4, y - 2, x + 5, y - 1, "ti3")
    nx, ny = cx, cy + 50
    cv.disc(nx, ny, 46, "ti0"); cv.disc(nx, ny, 43, "vo0"); cv.disc(nx - 14, ny - 14, 14, "ti1")
    # the virus's genes travel to the nucleus
    for k in range(6):
        u = ease((t - k * 0.08) / 1.0)
        x = lerp(cx - 70 + k * 10, nx - 10 + k * 4, u); y = lerp(150, ny - 6 + (k % 2) * 6, u)
        for j in range(5):
            cv.px(x + j, y + math.sin(j + t * 8 + k) * 2, "bg4" if j % 2 else "bg3")
    # once inside: the nucleus glows green and copies stream out to the edge
    if t > 1.0:
        g = ease((t - 1.0) / 0.4)
        th = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
        Y, X = np.mgrid[0:H, 0:W]
        m = ((X - nx) ** 2 + (Y - ny) ** 2 < 42 ** 2) & (th < 8 * g)
        cv.a[m] = C["bg1"]
        rnd = random.Random(12)
        for k in range(40):
            ph = (t * 0.5 + k / 40) % 1.0
            a = rnd.uniform(-math.pi * 0.95, -math.pi * 0.05)
            r0, r1 = 44, 150
            x = nx + math.cos(a) * lerp(r0, r1 * 0.8, ph); y = ny + math.sin(a) * lerp(r0, r1, ph)
            cv.rect(x, y, x + 2, y + 2, "bg3" if k % 2 else "vo3")
    # new viruses budding out of the top and leaving
    if t > 2.4:
        for k in range(7):
            ph = ((t - 2.4) * 0.6 + k / 7) % 1.0
            a = -math.pi / 2 + (k - 3) * 0.28
            ex, ey = cx + math.cos(a) * 120, cy + math.sin(a) * 170
            d = ph * 120
            virus(cv, ex + math.cos(a) * d, ey + math.sin(a) * d, 6, t, spin=k)
    return cv, {"genes": (nx - 30, ny - 30), "copies": (nx + 50, ny - 70), "out": (cx + 20, cy - 175)}


# ------------------------------------------------------------------ myth: antibiotics
def myth(t):
    cv = Canvas(W, H)
    A.bands(cv, 0, H, ["sk0", "sk1", "sk1", "sk0"], seam=4)
    for y in range(40, H, 8):
        cv.line(0, y, W, y, "cl0")
    if t >= 0.1:
        cv.rect(30, 104, 30 + text_width("MYTH:", 2) + 16, 125, "fr0")
        cv.text(38, 108, "MYTH:", "bs5", 2)
    s = "ANTIBIOTICS CURE FLU"
    n = len(s) if t >= 1.0 else max(0, int((t - 0.2) / 0.04) + 1) if t >= 0.2 else 0
    cv.text(16, 130, s[:n], "bs4", 2, outline="sk0")
    if t >= 1.2:
        cv.rect(12, 136, 18 + text_width(s, 2), 139, "fr0"); cv.rect(12, 136, 18 + text_width(s, 2), 137, "fr1")
    if t >= 1.8:
        cv.text(40, 168, "ANTIBIOTICS ONLY KILL:", "ln", 1, outline="sk0")
        sc = 4 if t < 1.8 + 1 / 15 else 3
        wbar = text_width("BACTERIA", sc) + 22
        cv.rect(30, 178, 30 + wbar, 178 + 7 * sc + 10, "ln")
        cv.rect(30, 178 + 7 * sc + 10, 30 + wbar, 178 + 7 * sc + 12, "vo3")
        cv.text(40, 183, "BACTERIA", "sk0", sc)
    s2 = "FLU IS A VIRUS"
    if t >= 2.2:
        n2 = min(len(s2), int((t - 2.2) / 0.05) + 1)
        cv.text(40, 224, s2[:n2], "bs5", 1, outline="sk0")
    # below: a pill hits a bacterium (it pops) and bounces off a virus
    A.bands(cv, 252, H, ["ti1", "ti0", "sk0"], seam=4)
    cv.rect(0, 252, W, 253, "ti3")
    popped = t > 1.6
    if not popped:
        bacterium(cv, 70, 330)
    else:
        rnd = random.Random(4)
        for k in range(20):
            age = t - 1.6
            a = rnd.uniform(0, 2 * math.pi); r = 6 + age * 60 * rnd.uniform(0.4, 1)
            if age < 0.8:
                cv.rect(70 + math.cos(a) * r, 330 + math.sin(a) * r, 72 + math.cos(a) * r, 332 + math.sin(a) * r, "lf3" if k % 2 else "lf4")
    virus(cv, 196, 330, 16, t, spin=t)

    def pill(x, y):
        cv.rect(x - 11, y - 5, x + 12, y + 6, "sk0"); cv.rect(x - 10, y - 4, x, y + 5, "fr0"); cv.rect(x, y - 4, x + 11, y + 5, "bs5")
        cv.rect(x - 8, y - 3, x - 2, y - 2, "fr1")
    if t < 1.6:
        pill(lerp(20, 58, ease(t / 1.6)), lerp(270, 318, ease(t / 1.6)))
    if 1.8 < t:
        u = t - 1.8
        x = lerp(140, 176, min(1, u / 0.5)) if u < 0.5 else 176 - (u - 0.5) * 70
        y = lerp(270, 316, min(1, u / 0.5)) if u < 0.5 else 316 - (u - 0.5) * 90 + 60 * (u - 0.5) ** 2
        pill(x, y)
    return cv, {}


# ------------------------------------------------------------------ spread: cell to cell
def spread(t):
    cv = Canvas(W, H)
    tissue_bg(cv, 0, 300, seed=9)
    front = 2 + t * 4.2
    def inf(i):
        d = front - abs(i - 5)
        return max(0.0, min(1.0, d / 2.0))
    lining(cv, 300, t, cw=20, ch=60, infected=inf)
    cv.rect(0, 362, W, H, "ti0")
    rnd = random.Random(2)
    for k in range(22):
        ph = (t * 0.7 + k / 22) % 1.0
        i = 5 + (k % 9) - 4
        if inf(i) > 0.7:
            x = i * 20 + 10 + math.sin(k) * 30 * ph; y = 290 - ph * 120
            virus(cv, x, y, 4, t, spin=k)
    return cv, {"sick": (110, 300), "front": (min(258, 110 + front * 20), 300)}


# ------------------------------------------------------------------ alarm: fever is your defence
def alarm(t):
    cv = Canvas(W, H)
    A.bands(cv, 0, 250, ["sk1", "sk2", "cl2"], seam=4)
    # his head, side-on, with the brain's thermostat
    cv.disc(135, 150, 70, "sp3"); cv.disc(137, 148, 66, "sp4")
    cv.poly([(72, 150), (48, 170), (70, 178)], "sp4"); cv.disc(56, 170, 6, "fr0")
    cv.poly([(80, 110), (200, 110), (200, 180), (186, 200), (170, 120), (90, 96)], "ru1")
    cv.disc(140, 128, 40, "ti3"); cv.disc(140, 128, 36, "ti4")
    for k in range(6):
        cv.line(114 + k * 9, 110 + (k % 2) * 5, 118 + k * 9, 140 - (k % 2) * 6, "ti3")
    hx, hy = 132, 150
    glow = ease((t - 1.2) / 0.6)
    cv.disc(hx, hy, 6 + 3 * glow, "vo2" if glow > 0.3 else "ti2"); cv.disc(hx, hy, 3, "ln" if glow > 0.3 else "ti3")
    # the thermometer
    level = lerp(0.25, 0.85, ease((t - 1.6) / 2.0))
    tx, ty0, ty1 = 232, 80, 200
    cv.rect(tx - 6, ty0 - 2, tx + 7, ty1 + 2, "sk0"); cv.rect(tx - 4, ty0, tx + 5, ty1, "bs5")
    cv.disc(tx, ty1 + 8, 10, "sk0"); cv.disc(tx, ty1 + 8, 8, "fr0")
    cv.rect(tx - 2, ty1 - (ty1 - ty0) * level, tx + 3, ty1 + 2, "fr0")
    for k in range(6):
        cv.line(tx + 6, ty0 + k * 20, tx + 9, ty0 + k * 20, "sk0")
    # below: the airway, immune cells arriving, alarm signals rising up the blood vessel
    A.bands(cv, 250, H, ["ti1", "ti0"], seam=4)
    cv.rect(0, 250, W, 252, "ti3")
    lining(cv, 400, t, cw=24, ch=60, infected=lambda i: 1.0 if i % 3 else 0.6, mucus=True)
    cv.rect(20, 0, 30, 400, "vo0"); cv.rect(22, 0, 28, 400, "fr0")                     # the blood vessel
    for k in range(3):
        x = lerp(-30, 70 + k * 60, ease((t - k * 0.2) / 1.0))
        immune_cell(cv, x, 330 + (k % 2) * 14, 14, t, k)
    if t > 0.6:                                                     # cytokines: sparks running up to the brain
        for k in range(16):
            ph = (t * 0.8 + k / 16) % 1.0
            if t - 0.6 < ph * 1.2:
                continue
            y = lerp(330, hy, ph)
            x = 25 if y > 200 else lerp(25, hx, (200 - y) / 50)
            cv.rect(x - 1, y - 1, x + 2, y + 2, "ln" if k % 2 else "vo3")
    for k in range(3):                                              # mucus pouring out (more of it)
        x = 60 + k * 70
        cv.disc(x, 378 + 4 * math.sin(t * 3 + k), 7, "mu1"); cv.px(x - 2, 374, "mu2")
    return cv, {"immune": (70, 330), "brain": (hx, hy), "thermo": (tx - 6, 140), "mucus": (130, 378)}


# ------------------------------------------------------------------ the fight: antibodies
def fight(t):
    cv = Canvas(W, H)
    tissue_bg(cv, 0, 380, seed=12)
    lining(cv, 400, t, cw=24, ch=60, infected=lambda i: 0.4 if i % 4 == 0 else 0.0, mucus=False)
    rnd = random.Random(14)
    for k in range(7):
        x0, y0 = rnd.uniform(30, 240), rnd.uniform(140, 330)
        x = x0 + 8 * math.sin(t * 1.3 + k); y = y0 + 6 * math.cos(t * 1.1 + k)
        coat = min(6, int(max(0.0, (t - 0.4 - k * 0.15)) * 6))
        if k == 2 and t > 2.6:                                      # a coated virus tries the cell, bounces off
            u = t - 2.6
            y = lerp(y0, 384, min(1, u / 0.5)) if u < 0.5 else 384 - (u - 0.5) * 120
        virus(cv, x, y, 9, t, spin=k, coat=coat)
    for k in range(10):                                             # antibodies drifting in
        ph = (t * 0.4 + k / 10) % 1.0
        x = (k * 31 + t * 30) % W; y = 120 + (k * 47) % 220
        antibody(cv, x, y, t + k, 5)
    immune_cell(cv, lerp(-40, 70, ease((t - 2.0) / 1.0)), 210, 22, t, 3)
    return cv, {"ab": (int((3 * 31 + t * 30) % W), 120 + (3 * 47) % 220), "bounce": (rnd.uniform(0, 0) + 120, 384)}


# ------------------------------------------------------------------ memory
def memory(t):
    cv = Canvas(W, H)
    tissue_bg(cv, seed=15)
    cx, cy = 100, 280
    glow = 0.5 + 0.5 * math.sin(t * 5)
    cv.disc(cx, cy, 52, "vo3" if glow > 0.5 else "vo2")
    immune_cell(cv, cx, cy, 44, t, 1, col="ln")
    # the "file" it keeps: the shape of the spike
    u = ease((t - 0.8) / 0.4)
    fx, fy = 160, int(lerp(480, 190, u))
    cv.rect(fx + 3, fy + 3, fx + 93, fy + 113, "sk0"); cv.rect(fx, fy, fx + 90, fy + 110, "sp4")
    cv.rect(fx, fy, fx + 90, fy + 16, "bp1"); cv.text(fx + 6, fy + 5, "FLU 2026", "bs5")
    virus(cv, fx + 45, fy + 62, 18, 0.0, spin=0.4)
    if t > 1.6:
        cv.text(fx + 8, fy + 96, "SAVED", "bg1")
    return cv, {"cell": (cx + 30, cy - 30), "file": (fx + 20, fy + 20)}


# ------------------------------------------------------------------ next year: the spikes change
def drift(t):
    cv = Canvas(W, H)
    tissue_bg(cv, seed=18)
    ds = ease((t - 0.6) / 0.6)
    virus(cv, 135, 250, 40, t * 0.3, drift_shape=ds)
    # the old antibody tries to fit and slides off
    if t < 1.4:
        x, y = 135, lerp(120, 196, ease(t / 1.2))
    else:
        u = t - 1.4
        x, y = 135 + u * 60, 196 - u * 50
    antibody(cv, x, y, math.pi / 2, 14)
    if t > 1.3:
        cv.text(184, 170, "?", "ln", 3)
    return cv, {"spike": (135, 196), "virus": (175, 250)}
