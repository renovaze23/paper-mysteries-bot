"""art.py - drawing helpers for the v3 look (reference quality).

Rules this file follows, taken from the reference reel:
  * flat colour bands with a short dithered seam, not full-frame dither gradients (clean areas read calmer);
  * every object gets a dark outline and a lit edge, so shapes separate at phone size;
  * texture is structure (wave crests, tree tiers, rivets, rock facets), never random noise;
  * shadows lean cool/purple, lights lean warm - the hue shift is where the colour richness comes from.
"""
import math, random
import numpy as np
from px import BAYER, C


def bands(cv, y0, y1, cols, x0=0, x1=None, seam=3):
    """Horizontal flat bands from cols[0] (top) to cols[-1], each seam dithered over `seam` rows."""
    x1 = cv.w if x1 is None else x1
    n = len(cols)
    hgt = (y1 - y0) / n
    for i, c in enumerate(cols):
        cv.rect(x0, y0 + i * hgt, x1, y0 + (i + 1) * hgt + 1, c)
    for i in range(1, n):
        yb = int(y0 + i * hgt)
        for k in range(seam):
            y = yb - seam + k
            if 0 <= y < cv.h:
                lvl = (k + 1) * 16 // (seam + 1)
                row = cv.a[y, x0:x1]
                mask = BAYER[y % 4][np.arange(x0, x1) % 4] < lvl
                row[mask] = C[cols[i]]


def outline_poly(cv, pts, fill, line, pattern=None):
    cv.poly(pts, fill, pattern=pattern)
    for i in range(len(pts)):
        cv.line(*pts[i], *pts[(i + 1) % len(pts)], line)


def cloud(cv, x, y, w, h, seed, body="cl1", shade="cl0", rim="cl3", hi="cl2"):
    """A cloud bank: shadow underside, body, then a lit rim along the top (light from above-right)."""
    rnd = random.Random(seed)
    puffs = [(x + rnd.uniform(0, w), y + rnd.uniform(-h * 0.3, h * 0.3), rnd.uniform(h * 0.45, h * 0.8)) for _ in range(max(3, int(w / 9)))]
    for px_, py_, r in puffs:
        cv.disc(px_, py_ + 2, r, shade)
    for px_, py_, r in puffs:
        cv.disc(px_, py_, r * 0.92, body)
    for px_, py_, r in puffs:
        cv.disc(px_ + r * 0.25, py_ - r * 0.3, r * 0.55, hi)
    for px_, py_, r in puffs:                                         # rim light: a 1 px arc on the upper right
        for k in range(10):
            a = -math.pi * 0.85 + k * 0.09
            cv.px(px_ + r * 0.92 * math.cos(a), py_ + r * 0.92 * math.sin(a), rim)
    cv.rect(x - 4, y + h * 0.55, x + w + 4, y + h * 0.55 + 2, shade)   # flat cloud base


def wave_row(cv, y, x_off, scale, cols=("se4", "se5"), spacing=14, seed=0, shade="se1"):
    """One perspective row of wave crests: a dark trough line under a bright crest arc."""
    rnd = random.Random(seed)
    L = max(2, int(6 * scale)); sp = max(5, int(spacing * scale))
    x = -sp + (x_off % sp)
    while x < cv.w + sp:
        jx = x + rnd.randint(-2, 2)
        cv.line(jx, y + 1, jx + L, y + 1, shade)
        cv.line(jx + 1, y, jx + L - 1, y, cols[0])
        if L > 3:
            cv.px(jx + L // 2, y - 1, cols[1])
        x += sp


def pine(cv, x, y, h, dark="lf0", mid="lf1", lit="lf3", rim="gl1"):
    """A pine: stacked tiers, dark outline, lit right edge with a warm rim from the horizon glow."""
    tiers = max(3, int(h / 6))
    for i in range(tiers):
        ty = y - h + i * h / tiers
        wid = (i + 1) * h / tiers * 0.42
        pts = [(x, ty - 2), (x + wid, ty + h / tiers + 2), (x - wid, ty + h / tiers + 2)]
        cv.poly(pts, mid)
        cv.line(*pts[0], *pts[1], lit); cv.line(*pts[0], *pts[2], dark); cv.line(*pts[1], *pts[2], dark)
        if i < tiers - 1:
            cv.px(pts[1][0] - 1, pts[1][1] - 1, rim)
    cv.rect(x - 1, y, x + 1, y + 3, "rk1")


def rocks(cv, x0, x1, ybase, seed, hmax=14):
    rnd = random.Random(seed)
    x = x0
    while x < x1:
        w = rnd.uniform(10, 24); h = rnd.uniform(5, hmax)
        pts = [(x, ybase), (x + w * 0.2, ybase - h * 0.8), (x + w * 0.55, ybase - h), (x + w, ybase - h * 0.4), (x + w + 2, ybase)]
        outline_poly(cv, pts, "rk1", "rk0")
        cv.line(pts[1][0] + 1, pts[1][1] + 1, pts[2][0], pts[2][1] + 1, "rk3")           # lit facet edge
        cv.poly([pts[2], pts[3], (pts[3][0] - 3, ybase), (pts[2][0], ybase)], "rk2")
        x += w * 0.8


def rivets(cv, p0, p1, n, col="bs4", shade="bs1"):
    for i in range(n):
        u = (i + 0.5) / n
        x, y = p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u
        cv.px(x, y, col); cv.px(x + 1, y + 1, shade)


def rain_streaks(cv, t, seed, n=70, col="sk4", speed=420):
    """Rain as long thin diagonal streaks in one colour: a texture with direction, not noise."""
    rr = random.Random(seed)
    for _ in range(n):
        x0, y0, L = rr.uniform(-60, cv.w), rr.uniform(0, cv.h), rr.choice((7, 9, 12))
        y = (y0 + speed * t) % (cv.h + 20) - 10
        x = (x0 + speed * 0.45 * t) % (cv.w + 60) - 60
        cv.line(x, y, x + L * 0.45, y + L, col)


V3 = np.arange(256, dtype=np.uint8)   # identity: px.RGB now shows v3 colours for the v2 names
