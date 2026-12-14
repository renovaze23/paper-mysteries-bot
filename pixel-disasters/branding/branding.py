"""branding.py - channel art for Pixel Disasters, drawn with the same engine and palette as the Shorts.

    python3 branding.py     # profile.png (800x800) and banner.png (2560x1440)

Profile: 100x100 drawing x8. The logo is a pixel warning sign crumbling into falling pixels - not tied to any one
video - kept inside the centre circle so it survives YouTube's round crop and still reads at 48 px.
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


# ------------------------------------------------------------------ profile picture: the logo
def _in_tri(x, y, ax, ay, bx, by, cx, cy):
    d1 = (x - bx) * (ay - by) - (ax - bx) * (y - by)
    d2 = (x - cx) * (by - cy) - (bx - cx) * (y - cy)
    d3 = (x - ax) * (cy - ay) - (cx - ax) * (y - ay)
    return not ((d1 < 0 or d2 < 0 or d3 < 0) and (d1 > 0 or d2 > 0 or d3 > 0))


def profile():
    """A pixel warning sign crumbling into falling pixels: a 'pixel disaster', for any topic.
    Drawn at 100x100 and scaled 8x, so the pixels stay big enough to read at 48 px."""
    N = 100
    cv = Canvas(N, N)
    cv.rect(0, 0, N, N, "sk0")
    for r, c in ((48, "sk1"), (40, "sk2"), (30, "cl2")):            # a soft glow behind the sign, in steps
        cv.disc(49.5, 49.5, r, c)
    for y in range(0, N, 6):                                        # faint scanlines
        for x in range(N):
            if cv.a[y, x] == cv._c("sk1"):
                cv.a[y, x] = cv._c("sk0")
    A_, B_, C_ = (48, 15), (81, 73), (15, 73)                       # the triangle
    # broken-off region: the lower-right corner, cut along a jagged crack
    crack = [(66, 46), (64, 52), (69, 56), (67, 62), (73, 66), (71, 73)]

    def gone(x, y):
        if y < 46 or x < 62:
            return False
        for (x0, y0), (x1, y1) in zip(crack, crack[1:]):
            if y0 <= y <= y1:
                xc = x0 + (x1 - x0) * (y - y0) / max(1, y1 - y0)
                return x > xc
        return False

    for y in range(N):
        for x in range(N):
            inside = _in_tri(x + 0.5, y + 0.5, *A_, *B_, *C_)
            if not inside or gone(x, y):
                continue
            # outline 3 px: dark rim; then a lit left face and a shaded right face (light from the upper left)
            edge = not all(_in_tri(x + 0.5 + dx, y + 0.5 + dy, *A_, *B_, *C_) for dx, dy in ((3, 0), (-3, 0), (0, 3), (0, -3)))
            if edge:
                cv.a[y, x] = cv._c("bs0")
            else:
                cv.a[y, x] = cv._c("vo4" if x < 40 else "vo3" if x < 58 else "vo2")
    # a bright inner rim on the upper-left edge
    for t in range(60):
        u = t / 60
        if 0.12 < u < 0.92:
            cv.px(A_[0] + (C_[0] - A_[0]) * u + 4, A_[1] + (C_[1] - A_[1]) * u, "bs5")
    # the crack line itself, dark, with a lit lip
    for (x0, y0), (x1, y1) in zip(crack, crack[1:]):
        cv.line(x0, y0, x1, y1, "bs0"); cv.line(x0 - 1, y0, x1 - 1, y1, "vo1")
    cv.line(57, 39, 66, 46, "bs0"); cv.line(56, 37, 57, 39, "bs0")     # the crack runs up toward the mark
    # the exclamation mark, chunky
    cv.rect(44, 31, 53, 56, "sk0"); cv.rect(45, 32, 47, 55, "sk1")
    cv.rect(44, 60, 53, 68, "sk0"); cv.rect(45, 61, 47, 67, "sk1")
    # the broken piece: falling apart into square pixels of the sign's colours, tumbling down-right
    rnd = random.Random(7)
    chunks = [(72, 74, 5), (79, 63, 4), (77, 79, 4), (85, 70, 3), (69, 83, 3), (85, 56, 2), (83, 79, 2)]
    for x, y, s_ in chunks:
        col = rnd.choice(("vo3", "vo2", "vo4"))
        cv.rect(x - 1, y - 1, x + s_ + 1, y + s_ + 1, "bs0")
        cv.rect(x, y, x + s_, y + s_, col)
        cv.px(x, y, "bs5" if s_ > 2 else col)
    for x, y in ((78, 72), (84, 61), (88, 68)):                     # motion ticks
        cv.line(x - 3, y - 3, x - 1, y - 1, "cl2")
    # round crop guide: keep a dark ring so the logo sits cleanly in YouTube's circle
    for y in range(N):
        for x in range(N):
            d = math.hypot(x - 49.5, y - 49.5)
            if d > 49.5:
                cv.a[y, x] = cv._c("sk0")
            elif d > 47.5:
                cv.a[y, x] = cv._c("vo3")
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
    save(profile(), os.path.join(HERE, "profile.png"), 8)
    save(banner(), os.path.join(HERE, "banner.png"), 4)
    print("wrote profile.png (800x800) and banner.png (2560x1440)")
