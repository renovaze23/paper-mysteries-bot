"""branding.py - channel art for Pixel Inside, drawn with the same engine and palette as the Shorts.

    python3 branding.py     # profile.png (800x800) and banner.png (2560x1440)

Profile: 100x100 drawing x8. The logo is a pixel magnifying glass looking INSIDE: through the lens, a virus lands on
a layer of body cells - the zoom-lens look every video uses. Kept inside the centre circle so it survives
YouTube's round crop and still reads at 48 px.
Banner: 640x360 drawing x4. The same body cross-section the Shorts use (mucus, cells, a blood vessel, fat) runs
along the bottom; logo, title and tagline sit inside the 1546x423 area every device shows
(at 1/4 scale: x 127-513, y 127-233). Topic tiles either side show on desktop and TV.
"""
import math, os, random, sys

HERE = os.path.dirname(os.path.abspath(__file__))
PD = os.path.join(os.path.dirname(os.path.dirname(HERE)), "pixel-disasters")
sys.path.insert(0, PD)
import art as A  # noqa: E402
from px import Canvas, RGB, text_width  # noqa: E402
from PIL import Image  # noqa: E402


def virus(cv, x, y, r, spin=0.3):
    """The Pixel Inside virus: grey body, red club-tipped spikes (as in the Shorts)."""
    n = max(8, int(r * 1.6))
    for k in range(n):
        a = spin + 2 * math.pi * k / n
        cv.line(x + math.cos(a) * r, y + math.sin(a) * r, x + math.cos(a) * r * 1.35, y + math.sin(a) * r * 1.35, "sr2")
        cv.disc(x + math.cos(a) * r * 1.4, y + math.sin(a) * r * 1.4, max(1.0, r * 0.2), "fr0")
    cv.disc(x, y, r + 1, "bs1"); cv.disc(x, y, r, "bs3")
    cv.disc(x - r * 0.25, y - r * 0.25, r * 0.6, "bs4"); cv.disc(x - r * 0.4, y - r * 0.4, max(1, r * 0.22), "bs5")


def tissue(cv, x0, x1, y_top, y_bot, scale=1.0, seed=2):
    """The body cross-section from the Shorts: mucus, a row of cells, a blood vessel, fat cells."""
    s = scale
    y = y_top
    for x in range(int(x0), int(x1)):                                   # wavy green mucus on top
        h = 3 * s + 1.5 * s * math.sin(x * 0.15 / s) + s * math.sin(x * 0.05 / s + 1)
        cv.rect(x, y - h, x + 1, y + 1, "mu1"); cv.px(x, y - h, "mu2")
    y += 1
    ch = int(22 * s)
    cw = max(4, int(9 * s))
    for k, x in enumerate(range(int(x0), int(x1), cw)):                 # the cell row (columns with nuclei)
        cv.rect(x, y, x + cw, y + ch, "ti3")
        cv.rect(x, y, x + 1, y + ch, "ti1")
        cv.rect(x + 1, y, x + cw, y + 2, "ti4")
        cv.disc(x + cw / 2, y + ch * 0.55, max(1.2, 2.3 * s), "ti1")
    y += ch
    cv.rect(x0, y, x1, y + int(4 * s), "ti4")
    y += int(4 * s)
    vh = int(16 * s)                                                     # the blood vessel with red blood cells
    cv.rect(x0, y, x1, y + vh, "vo0"); cv.rect(x0, y + 1, x1, y + vh - 1, "sr0")
    rnd = random.Random(seed)
    for _ in range(int((x1 - x0) / (7 * s))):
        bx, by = rnd.uniform(x0, x1), y + vh / 2 + rnd.uniform(-1, 1) * vh * 0.25
        cv.disc(bx, by, 3 * s, "vo0"); cv.disc(bx, by, 2.4 * s, "sr1"); cv.disc(bx - 0.5, by - 0.5, 0.9 * s, "sr3")
    y += vh
    cv.rect(x0, y, x1, y + int(4 * s), "ti4")
    y += int(4 * s)
    pts = [(rnd.uniform(x0 - 10, x1 + 10), rnd.uniform(y - 4, y_bot + 10)) for _ in range(int((x1 - x0) * (y_bot - y) / (220 * s * s)) + 3)]
    for yy in range(int(y), int(y_bot)):                                 # fat cells: a yellow honeycomb
        for xx in range(int(x0), int(x1)):
            d = sorted(((xx - px) ** 2 + ((yy - py) * 1.2) ** 2, i) for i, (px, py) in enumerate(pts))[:2]
            seam = math.sqrt(d[1][0]) - math.sqrt(d[0][0]) < 1.6
            cv.a[yy, xx] = cv._c("pk3" if seam else ("og1", "og2", "ln")[d[0][1] % 3])


def lens_logo(cv, cx, cy, R, k=1.0):
    """The logo: a magnifying glass; inside the lens, a virus landing on a row of cells."""
    # the handle first (behind the rim), angled down-right
    hx0, hy0 = cx + R * 0.72, cy + R * 0.72
    hx1, hy1 = cx + R * 1.32, cy + R * 1.32
    w = max(3.0, R * 0.30)
    for o, c in ((w + 1.5, "sk0"), (w, "og0"), (w * 0.62, "og1")):
        for j in range(30):
            u = j / 29
            cv.disc(hx0 + (hx1 - hx0) * u, hy0 + (hy1 - hy0) * u, o, c)
    for j in range(20):
        u = j / 19
        cv.disc(hx0 + (hx1 - hx0) * u - w * 0.25, hy0 + (hy1 - hy0) * u - w * 0.25, max(1, w * 0.2), "ln")
    # the lens: dark top (the space above the tissue, like the Shorts), a row of cells below
    cv.disc(cx, cy, R + 2.5 * k, "sk0")
    sub = Canvas(int(2 * R) + 4, int(2 * R) + 4)
    sub.a[:] = sub._c("sk1")
    oy = int(R * 1.05)
    tissue(sub, 0, sub.w, oy, sub.h, scale=max(0.55, R / 34), seed=7)
    virus(sub, sub.w * 0.48, oy - R * 0.42, R * 0.24, 0.2)
    for i in range(3):                                                   # two more drifting down
        sx, sy = sub.w * (0.22, 0.78, 0.66)[i], R * (0.38, 0.52, 0.22)[i]
        virus(sub, sx, sy, max(1.2, R * 0.08), i)
    yy, xx = [v - (R + 2) for v in __import__("numpy").mgrid[0:sub.h, 0:sub.w]]
    m = xx ** 2 + yy ** 2 <= R * R
    X0, Y0 = int(round(cx - R - 2)), int(round(cy - R - 2))
    tgt = cv.a[Y0:Y0 + sub.h, X0:X0 + sub.w]
    tgt[m] = sub.a[m]
    # the rim, with a glint
    for t_ in range(int(2 * math.pi * R * 3)):
        a = t_ / (R * 3)
        for rr, c in ((R + 0.5, "bs4"), (R + 1.5 * k, "bs5"), (R + 2.5 * k, "bs3")):
            cv.px(cx + math.cos(a) * rr, cy + math.sin(a) * rr, c)
    for t_ in range(int(R * 1.2)):
        a = math.pi * 1.05 + t_ / (R * 1.2) * 0.9
        cv.px(cx + math.cos(a) * (R - 2.5 * k), cy + math.sin(a) * (R - 2.5 * k), "white")


def profile():
    N = 100
    cv = Canvas(N, N)
    cv.rect(0, 0, N, N, "sk0")
    for r, c in ((48, "sk1"), (40, "sk2"), (31, "ti1")):               # a stepped glow behind the lens
        cv.disc(49.5, 49.5, r, c)
    for y in range(0, N, 6):
        for x in range(N):
            if cv.a[y, x] == cv._c("sk1"):
                cv.a[y, x] = cv._c("sk0")
    lens_logo(cv, 45, 44, 26)
    rnd = random.Random(3)                                              # a few pixels floating out of the lens
    for x, y, s in ((79, 22, 3), (86, 33, 2), (73, 13, 2), (16, 74, 2)):
        cv.rect(x - 1, y - 1, x + s + 1, y + s + 1, "sk0"); cv.rect(x, y, x + s, y + s, rnd.choice(("ti4", "ti3", "mu1")))
    for t_ in range(800):                                               # the pink ring (Pixel Disasters' is yellow)
        a = t_ / 800 * 2 * math.pi
        for rr in (47.5, 48.5):
            cv.px(49.5 + math.cos(a) * rr, 49.5 + math.sin(a) * rr, "ti3")
    return cv


def tile(cv, x, y, kind):
    """A 34x34 topic tile: dark card, pink rim, a pixel icon of something inside the body."""
    cv.rect(x - 1, y - 1, x + 35, y + 35, "bs0")
    cv.rect(x, y, x + 34, y + 34, "sk1"); cv.rect(x, y, x + 34, y + 1, "ti3"); cv.rect(x, y + 33, x + 34, y + 34, "ti1")
    cx, cy = x + 17, y + 17
    if kind == "virus":
        virus(cv, cx, cy, 7)
    elif kind == "blood":                                               # red blood cells
        for dx, dy in ((-6, -4), (6, 5), (5, -7)):
            cv.disc(cx + dx, cy + dy, 6, "vo0"); cv.disc(cx + dx, cy + dy, 5, "sr1"); cv.disc(cx + dx, cy + dy, 2, "vo1")
    elif kind == "lungs":                                               # air sacs on a tube
        cv.rect(cx - 1, y + 4, cx + 2, cy, "ai0")
        for dx, dy in ((-7, 2), (7, 2), (0, 9), (-8, 11), (8, 11)):
            cv.disc(cx + dx, cy + dy, 5, "ti1"); cv.disc(cx + dx, cy + dy, 4, "sk1"); cv.disc(cx + dx, cy + dy - 1, 1, "ai2")
    elif kind == "pill":
        for k in range(-7, 8):
            cv.disc(cx + k * 0.7, cy + k * 0.7, 6, "sk0")
        for k in range(-7, 8):
            cv.disc(cx + k * 0.7, cy + k * 0.7, 5, "fr0" if k < 0 else "bs5")
    elif kind == "neuron":
        for a in range(6):
            an = a * 1.05
            cv.line(cx, cy, cx + math.cos(an) * 13, cy + math.sin(an) * 13, "ln")
        cv.disc(cx, cy, 5, "og0"); cv.disc(cx, cy, 4, "ln"); cv.disc(cx - 1, cy - 1, 1.5, "vo4")
    elif kind == "immune":
        cv.disc(cx, cy, 10, "ro1"); cv.disc(cx, cy, 9, "bs5")
        for q in range(3):
            cv.disc(cx - 4 + q * 4, cy + 2, 3, "vg2")
        virus(cv, cx + 9, cy - 9, 3)


def banner():
    cv = Canvas(640, 360)
    A.bands(cv, 0, 250, ["sk0", "sk1", "sk1", "sk2"], seam=4)
    for r, c in ((150, "sk2"), (112, "ti0"), (80, "sk3")):             # a stepped glow behind the title
        for y in range(40, 250):
            for x in range(150, 490):
                d = (((x - 320) / 1.9) ** 2 + (y - 180) ** 2) ** 0.5 / (r * 0.74)
                if d < 1 or (d < 1.06 and (x + y) % 2 == 0) or (d < 1.12 and x % 2 == 0 and y % 2 == 0):
                    cv.a[y, x] = cv._c(c)
    for y in range(0, 250, 6):
        row = cv.a[y]
        row[row == cv._c("sk1")] = cv._c("sk0")
    # the body cross-section from the Shorts, along the bottom
    tissue(cv, 0, 640, 262, 360, scale=1.4, seed=5)
    # viruses drifting down onto it, and floating pixels
    rnd = random.Random(12)
    for _ in range(60):
        x, y = rnd.uniform(0, 640), rnd.uniform(10, 245)
        if 140 < x < 500 and 115 < y < 245:
            continue
        s_ = rnd.choice((2, 2, 3))
        cv.rect(x - 1, y - 1, x + s_ + 1, y + s_ + 1, "bs0"); cv.rect(x, y, x + s_, y + s_, rnd.choice(("ti4", "ti3", "mu1", "ai1")))
    for x, y, r in ((60, 70, 6), (590, 95, 5), (120, 235, 4), (540, 232, 5), (300, 40, 3), (420, 60, 4)):
        virus(cv, x, y, r, x * 0.1)
    # topic tiles, either side (desktop and TV show them; phones show the centre only)
    for i, kind in enumerate(("virus", "blood", "lungs")):
        tile(cv, 8 + i * 40, 160 - (i % 2) * 10, kind)
    for i, kind in enumerate(("pill", "neuron", "immune")):
        tile(cv, 518 + i * 40, 150 + (i % 2) * 10, kind)
    # centre: logo + title + tagline, inside the area every device shows (x 127-513, y 127-233)
    title, tag, sub = "PIXEL INSIDE", "WHAT HAPPENS INSIDE, IN PIXELS", "YOUR BODY EXPLAINED IN 60 SECONDS"
    tw = text_width(title, 3)
    lw = 58
    x0 = (640 - (lw + 14 + max(tw, text_width(tag)))) // 2
    lens_logo(cv, x0 + 24, 166, 21, 0.8)
    tx = x0 + lw + 14
    cv.text(tx, 146, title, "ti4", 3, outline="ti1")
    cv.rect(tx, 175, tx + tw, 176, "ti3")
    cv.text(tx, 182, tag, "bs5", 1)
    cv.text(tx, 194, sub, "mu1", 1)
    return cv


def save(cv, path, scale):
    Image.fromarray(RGB[cv.a]).resize((cv.w * scale, cv.h * scale), Image.NEAREST).save(path)


if __name__ == "__main__":
    save(profile(), os.path.join(HERE, "profile.png"), 8)
    save(banner(), os.path.join(HERE, "banner.png"), 4)
    print("wrote profile.png (800x800) and banner.png (2560x1440)")
