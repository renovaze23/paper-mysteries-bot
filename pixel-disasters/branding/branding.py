"""branding.py - channel art for Pixel Disasters, drawn with the same engine and palette as the Shorts.

    python3 branding.py     # profile.png (800x800) and banner.png (2560x1440)

Profile: 200x200 drawing x4. The icon is a broken suspension bridge with a spark burst, kept inside the centre
circle so it survives YouTube's round crop and still reads at 48 px.
Banner: 640x360 drawing x4. Title and tagline sit inside the 1546x423 area that every device shows
(at 1/4 scale: x 127-513, y 127-233); the scene runs out to the TV-size edges.
"""
import math, os, random, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import art as A  # noqa: E402
from px import Canvas, RGB, text_width  # noqa: E402
from PIL import Image  # noqa: E402


def sky_sea(cv, yh, seed=3, clouds=5, cw=(60, 120)):
    A.bands(cv, 0, yh - 26, ["sk1", "sk2", "sk3", "sk4"], seam=3)
    A.bands(cv, yh - 26, yh + 1, ["gl0", "gl1", "gl2", "gl3"], seam=3)
    rnd = random.Random(seed)
    for k in range(clouds):
        A.cloud(cv, rnd.uniform(-40, cv.w), rnd.uniform(cv.h * 0.06, yh - 50), rnd.uniform(*cw), rnd.uniform(10, 16), seed + k,
                body="sk3", shade="cl1", rim="sk5", hi="sk4")
    ridge = [(x, yh - 6 - 5 * math.sin(x * 0.03) - 3 * math.sin(x * 0.11)) for x in range(-9, cv.w + 18, 9)]
    cv.poly(ridge + [(cv.w + 9, yh + 1), (-9, yh + 1)], "lf1")
    for i in range(len(ridge) - 1):
        cv.line(*ridge[i], *ridge[i + 1], "lf2")
    A.bands(cv, yh + 1, cv.h, ["se3", "se2", "se1"], seam=4)
    wr = random.Random(seed + 9)
    for _ in range(int(cv.w * 0.5)):
        u = wr.random() ** 1.5
        y = yh + 3 + (1 - u) * (cv.h - yh - 3)
        sc = 0.4 + (y - yh) / (cv.h - yh) * 1.5
        x = wr.uniform(-10, cv.w)
        L = max(2, int(6 * sc))
        cv.line(x, y + 1, x + L, y + 1, "se1"); cv.line(x + 1, y, x + L - 1, y, "se5" if y < yh + 30 else "se4")


def bridge_elev(cv, x0, x1, ydeck, ytop, broken=True, twist=0.0, seed=1):
    """Side elevation: two towers, the main cable, hangers, a deck that has torn open in the middle."""
    span = x1 - x0
    for tx in (x0, x1):                                            # towers with cross-bracing
        A.outline_poly(cv, [(tx - 3, ytop), (tx + 3, ytop), (tx + 4, ydeck + 40), (tx - 4, ydeck + 40)], "bs2", "bs0")
        cv.line(tx - 2, ytop + 1, tx - 2, ydeck + 39, "bs4")
        for yb in (ytop + 10, ydeck - 14, ydeck + 18):
            cv.rect(tx - 6, yb, tx + 7, yb + 3, "bs1")
    gap = (x0 + span * 0.38, x0 + span * 0.64) if broken else (0, 0)

    def cable(x):
        if x < x0:                                                 # back-stays down to the anchorages
            return ytop + 2 + (x0 - x) / 60 * (ydeck - ytop - 2)
        if x > x1:
            return ytop + 2 + (x - x1) / 60 * (ydeck - ytop - 2)
        u = (x - x0) / span
        sag = 4 * u * (1 - u)
        y = ytop + 2 + sag * (ydeck - ytop - 8)
        if broken and gap[0] - 10 < x < gap[1] + 10:               # the cable springs up where the deck let go
            y -= 6 * math.sin(math.pi * (x - gap[0] + 10) / (gap[1] - gap[0] + 20))
        return y

    def deck_y(x):
        return ydeck + twist * math.sin((x - x0) / span * math.pi * 2)

    for x in range(int(x0) + 4, int(x1) - 3, 5):                    # hangers
        if broken and gap[0] < x < gap[1]:
            cv.line(x, cable(x), x + random.Random(x).uniform(-3, 3), cable(x) + 6 + (x % 3) * 2, "bs3")
            continue
        cv.line(x, cable(x), x, deck_y(x), "bs3")
    for x in range(int(x0) - 60, int(x1) + 60):                    # deck: road edge, girder side
        if broken and gap[0] <= x <= gap[1]:
            continue
        y = deck_y(x)
        cv.line(x, y - 2, x, y, "ro2"); cv.px(x, y - 3, "bs0")
        cv.line(x, y + 1, x, y + 5, "bg2"); cv.px(x, y + 1, "bg3"); cv.px(x, y + 6, "bg0")
        if x % 12 == 0:
            cv.line(x, y + 1, x, y + 5, "bg1")
    for gx, d in ((gap[0], 1), (gap[1], -1)) if broken else ():   # torn, jagged ends
        y = deck_y(gx)
        for k in range(6):
            cv.line(gx, y - 2 + k, gx + d * ((k * 3) % 5), y - 2 + k, "bg0")
    xs = list(range(int(x0) - 60, int(x1) + 60))
    for i in range(len(xs) - 1):
        cv.line(xs[i], cable(xs[i]), xs[i + 1], cable(xs[i + 1]), "bs1")
        cv.line(xs[i], cable(xs[i]) - 1, xs[i + 1], cable(xs[i + 1]) - 1, "bs4")
    return gap, deck_y


def spark_burst(cv, x, y, r, seed=4):
    rnd = random.Random(seed)
    for k in range(14):
        a = k / 14 * 2 * math.pi + rnd.uniform(-0.1, 0.1)
        L = r * rnd.uniform(0.6, 1.0)
        cv.line(x + math.cos(a) * r * 0.25, y + math.sin(a) * r * 0.25, x + math.cos(a) * L, y + math.sin(a) * L, "vo3" if k % 2 else "vo4")
    cv.disc(x, y, r * 0.28, "vo4"); cv.disc(x, y, r * 0.16, "bs5")


def falling_slab(cv, x, y, w, ang):
    ca, sa = math.cos(ang), math.sin(ang)
    pts = [(-w / 2, -3), (w / 2, -3), (w / 2, 4), (-w / 2, 4)]
    r = [(x + px * ca - py * sa, y + px * sa + py * ca) for px, py in pts]
    A.outline_poly(cv, r, "bg2", "bg0")
    cv.line(*r[0], *r[1], "ro2")


def splash(cv, x, y, w):
    for k in range(9):
        dx = (k - 4) * w / 9
        h = w * 0.9 * (1 - abs(k - 4) / 5)
        cv.line(x + dx, y, x + dx * 1.3, y - h, "se5" if k % 2 else "bs5")
    cv.disc(x, y - w * 0.25, w * 0.32, "bs5"); cv.disc(x - 2, y - w * 0.3, w * 0.18, "se5")
    cv.rect(x - w * 0.9, y - 1, x + w * 0.9, y + 2, "se5")


# ------------------------------------------------------------------ profile picture
def profile():
    cv = Canvas(200, 200)
    sky_sea(cv, 128, seed=5, clouds=3, cw=(50, 80))
    gap, deck_y = bridge_elev(cv, 34, 166, 104, 46, broken=True, twist=3.0)
    gx = (gap[0] + gap[1]) / 2
    falling_slab(cv, gx - 4, 128, 30, 0.5)
    splash(cv, gx + 4, 136, 18)
    spark_burst(cv, gap[0] + 1, deck_y(gap[0]) + 1, 14, seed=2)
    spark_burst(cv, gap[1] - 1, deck_y(gap[1]) + 1, 11, seed=7)
    # circular frame: everything outside the circle goes to the dark brand colour, with a lit ring
    cx = cy = 100
    for y in range(200):
        for x in range(200):
            d = math.hypot(x - cx + 0.5, y - cy + 0.5)
            if d > 99:
                cv.a[y, x] = cv._c("sk0")
            elif d > 95:
                cv.a[y, x] = cv._c("ln" if (x + y) % 2 == 0 and d > 97 else "vo3")
    return cv


# ------------------------------------------------------------------ banner
def banner():
    cv = Canvas(640, 360)
    sky_sea(cv, 236, seed=11, clouds=9)
    A.rain_streaks(cv, 0.3, 4, 90, col="sk3")
    # right: the twisting bridge, torn open; left: a liner going down by the bow (no particular ship)
    gap, deck_y = bridge_elev(cv, 528, 700, 200, 118, broken=True, twist=5.0)
    falling_slab(cv, (gap[0] + gap[1]) / 2, 226, 26, 0.6)
    splash(cv, (gap[0] + gap[1]) / 2 + 6, 240, 16)
    spark_burst(cv, gap[0] + 1, deck_y(gap[0]) + 1, 12, seed=3)
    ship = [(30, 226), (120, 214), (126, 232), (40, 244)]
    A.outline_poly(cv, ship, "ro1", "bs0")
    cv.line(30, 226, 120, 214, "bs4")
    for k, fx in enumerate((62, 80, 98)):
        fy = 226 - (fx - 30) * 12 / 90
        A.outline_poly(cv, [(fx, fy - 14), (fx + 7, fy - 15), (fx + 7, fy), (fx, fy)], "vo1", "bs0")
        cv.rect(fx, fy - 14, fx + 7, fy - 11, "sk0")
        for s in range(4):                                         # smoke
            cv.disc(fx + 6 + s * 6, fy - 20 - s * 4, 3 + s, "cl2" if s % 2 else "cl1")
    for wx in range(44, 116, 6):
        cv.px(wx, 228 - (wx - 30) * 12 / 90, "ln")
    cv.rect(0, 236, 640, 240, "se3"); cv.line(20, 238, 140, 238, "se5")
    # foreground headland with pines on both sides, framing the title
    for side in (0, 1):
        base = [(0, 360), (0, 300), (60, 296), (120, 316), (170, 360)] if side == 0 else \
               [(640, 360), (640, 298), (590, 300), (530, 318), (470, 360)]
        cv.poly(base, "lf1")
        rnd = random.Random(20 + side)
        for _ in range(16):
            x = rnd.uniform(0, 150) if side == 0 else rnd.uniform(490, 640)
            A.pine(cv, x, 340 + rnd.uniform(0, 20), rnd.uniform(30, 58))
    # the title block, inside the always-visible area (x 127-513, y 127-233)
    title = "PIXEL DISASTERS"
    sc = 4
    tw = text_width(title, sc)
    tx, ty = (640 - tw) // 2, 140
    cv.rect(tx - 12, ty - 10, tx + tw + 12, ty + 7 * sc + 46, "sk0")
    for k in (0, 2):
        cv.rect(tx - 12 + k, ty - 10 + k, tx + tw + 12 - k, ty - 9 + k, "vo3")
        cv.rect(tx - 12 + k, ty + 7 * sc + 45 - k, tx + tw + 12 - k, ty + 7 * sc + 46 - k, "vo3")
    cv.text(tx, ty, title, "ln", sc, outline="vo1")
    tag = "WHY IT BROKE, IN PIXELS"
    cv.text((640 - text_width(tag, 2)) // 2, ty + 7 * sc + 12, tag, "bs5", 2)
    sub = "ENGINEERING DISASTERS IN 60 SECONDS"
    cv.text((640 - text_width(sub)) // 2, ty + 7 * sc + 32, sub, "ai1", 1)
    # a pointer label in the Shorts' own style
    lx, ly = 528, 140
    s = "4 MONTHS OLD"
    cv.rect(lx - 2, ly - 2, lx + text_width(s) + 2, ly + 9, "sky0"); cv.text(lx, ly, s, "white")
    tgt = (int(gap[0] - 14), int(deck_y(gap[0] - 14)) - 3)
    cv.line(min(max(tgt[0], lx), lx + text_width(s)), ly + 9, *tgt, "white"); cv.rect(tgt[0] - 1, tgt[1] - 1, tgt[0] + 2, tgt[1] + 2, "white")
    return cv


def save(cv, path, scale):
    Image.fromarray(RGB[cv.a]).resize((cv.w * scale, cv.h * scale), Image.NEAREST).save(path)


if __name__ == "__main__":
    save(profile(), os.path.join(HERE, "profile.png"), 4)
    save(banner(), os.path.join(HERE, "banner.png"), 4)
    print("wrote profile.png (800x800) and banner.png (2560x1440)")
