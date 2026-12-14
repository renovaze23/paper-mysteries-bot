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
def logo(cv, ox, oy, k=1.0):
    """The profile logo's warning sign, redrawn at banner scale (k=1: 66 px wide)."""
    def P(x, y):
        return ox + (x - 15) * k, oy + (y - 15) * k
    A_, B_, C_ = P(48, 15), P(81, 73), P(15, 73)
    crack = [P(*q) for q in ((66, 46), (64, 52), (69, 56), (67, 62), (73, 66), (71, 73))]
    x0, x1 = int(min(C_[0], A_[0])), int(B_[0]) + 1
    y0, y1 = int(A_[1]), int(B_[1]) + 1

    def gone(x, y):
        if y < crack[0][1]:
            return False
        for (xa, ya), (xb, yb) in zip(crack, crack[1:]):
            if ya <= y <= yb:
                return x > xa + (xb - xa) * (y - ya) / max(1, yb - ya)
        return False
    for y in range(y0, y1):
        for x in range(x0, x1):
            if not _in_tri(x + 0.5, y + 0.5, *A_, *B_, *C_) or gone(x, y):
                continue
            edge = not all(_in_tri(x + 0.5 + dx, y + 0.5 + dy, *A_, *B_, *C_) for dx, dy in ((3, 0), (-3, 0), (0, 3), (0, -3)))
            cv.a[y, x] = cv._c("bs0" if edge else "vo4" if x < P(40, 0)[0] else "vo3" if x < P(58, 0)[0] else "vo2")
    for (xa, ya), (xb, yb) in zip(crack, crack[1:]):
        cv.line(xa, ya, xb, yb, "bs0"); cv.line(xa - 1, ya, xb - 1, yb, "vo1")
    bx, by = P(44, 31); bw = 9 * k
    cv.rect(bx, by, bx + bw, P(0, 56)[1], "sk0"); cv.rect(bx, P(0, 60)[1], bx + bw, P(0, 68)[1], "sk0")
    cv.rect(bx + 1, by + 1, bx + 3, P(0, 55)[1], "sk1")
    rnd = random.Random(7)
    for x, y, s_ in ((72, 74, 5), (79, 63, 4), (77, 79, 4), (85, 70, 3), (69, 83, 3), (85, 56, 2), (83, 79, 2)):
        px_, py_ = P(x, y); s_ *= k
        cv.rect(px_ - 1, py_ - 1, px_ + s_ + 1, py_ + s_ + 1, "bs0"); cv.rect(px_, py_, px_ + s_, py_ + s_, rnd.choice(("vo3", "vo2", "vo4")))


def tile(cv, x, y, kind, seed):
    """A 34x34 topic tile: dark card, warm rim, a pixel icon with something going wrong."""
    cv.rect(x - 1, y - 1, x + 35, y + 35, "bs0")
    cv.rect(x, y, x + 34, y + 34, "sk1"); cv.rect(x, y, x + 34, y + 1, "vo2"); cv.rect(x, y + 33, x + 34, y + 34, "cl0")
    cx, cy = x + 17, y + 17
    if kind == "bridge":
        cv.rect(x + 3, cy + 6, x + 34 - 3, cy + 16, "se2")
        for tx in (x + 9, x + 25):
            cv.rect(tx - 1, cy - 11, tx + 1, cy + 8, "bs3")
        for xx in range(x + 3, x + 31):
            u = (xx - (x + 9)) / 16
            yy = cy - 10 + 9 * (1 - (2 * u - 1) ** 2) if 0 <= u <= 1 else cy - 10 + abs(u if u < 0 else u - 1) * 16 * 0.6
            cv.px(xx, yy, "bs4")
            if not (x + 15 <= xx <= x + 19):
                cv.px(xx, cy + 3, "bg3"); cv.px(xx, cy + 4, "bg1")
        cv.line(x + 15, cy + 4, x + 17, cy + 10, "bg2"); cv.px(x + 17, cy + 13, "se5"); cv.px(x + 15, cy + 12, "se5")
    elif kind == "ship":
        cv.rect(x + 2, cy + 6, x + 32, cy + 16, "se2")
        hull = [(x + 4, cy - 2), (x + 28, cy + 6), (x + 26, cy + 11), (x + 6, cy + 4)]
        A.outline_poly(cv, hull, "ro1", "bs0")
        for k, fx in enumerate((x + 11, x + 17)):
            fy = cy - 2 + (fx - x - 4) * 0.33
            cv.rect(fx, fy - 7, fx + 3, fy, "vo1"); cv.rect(fx, fy - 7, fx + 3, fy - 5, "sk0")
        cv.line(x + 2, cy + 6, x + 32, cy + 6, "se5")
    elif kind == "rocket":
        cv.rect(cx - 3, cy - 12, cx + 3, cy + 5, "bs4"); cv.rect(cx - 3, cy - 12, cx - 1, cy + 5, "bs5")
        cv.poly([(cx - 3, cy - 12), (cx + 3, cy - 12), (cx, cy - 16)], "fr0")
        cv.poly([(cx - 3, cy + 1), (cx - 7, cy + 7), (cx - 3, cy + 5)], "fr0"); cv.poly([(cx + 3, cy + 1), (cx + 7, cy + 7), (cx + 3, cy + 5)], "fr0")
        for r, c in ((5, "vo1"), (4, "vo2"), (2.5, "vo4")):
            cv.disc(cx, cy + 10, r, c)
        cv.line(cx + 1, cy - 8, cx - 1, cy - 3, "bs0"); cv.line(cx - 1, cy - 3, cx + 2, cy + 1, "bs0")
    elif kind == "dam":
        cv.rect(x + 2, cy - 8, x + 12, cy + 14, "se3")
        A.outline_poly(cv, [(x + 12, cy - 10), (x + 18, cy - 10), (x + 26, cy + 14), (x + 12, cy + 14)], "cc2", "cc0")
        cv.line(x + 17, cy - 9, x + 15, cy - 1, "bs0"); cv.line(x + 15, cy - 1, x + 19, cy + 6, "bs0")
        for k in range(5):
            cv.line(x + 20 + k, cy + 2 + k * 2, x + 24 + k * 2, cy + 6 + k * 2, "se5" if k % 2 else "se4")
    elif kind == "building":
        pts = [(cx - 7, cy + 14), (cx + 7, cy + 14), (cx + 10, cy - 12), (cx - 4, cy - 12)]
        A.outline_poly(cv, pts, "rk2", "bs0")
        for row in range(5):
            for col in range(3):
                wx = cx - 5 + col * 5 + (4 - row) * 0.7; wy = cy - 9 + row * 5
                cv.rect(wx, wy, wx + 2, wy + 2, "ln" if (row + col) % 3 else "sk0")
        cv.line(cx + 2, cy - 12, cx - 1, cy, "bs0"); cv.line(cx - 1, cy, cx + 3, cy + 8, "bs0")
        cv.rect(cx - 12, cy + 14, cx + 13, cy + 15, "rk1")
    elif kind == "train":
        cv.line(x + 2, cy + 10, x + 32, cy + 10, "rk3"); cv.line(x + 2, cy + 12, x + 32, cy + 12, "rk2")
        body = [(x + 6, cy - 4), (x + 22, cy - 8), (x + 26, cy + 4), (x + 10, cy + 8)]
        A.outline_poly(cv, body, "fr0", "bs0")
        cv.rect(x + 18, cy - 6, x + 22, cy - 2, "ai1")
        for wx in (x + 11, x + 19):
            cv.disc(wx, cy + 7 - (wx - x - 11) * 0.25, 2, "bs1")
        cv.px(x + 27, cy + 9, "vo4"); cv.px(x + 29, cy + 8, "vo3")
    rr = random.Random(seed)                                        # a few pixels falling out of the tile
    for _ in range(3):
        px_, py_ = x + rr.uniform(20, 32), y + 34 + rr.uniform(2, 14)
        cv.rect(px_, py_, px_ + 2, py_ + 2, rr.choice(("vo3", "vo2", "ln")))


def banner():
    cv = Canvas(640, 360)
    A.bands(cv, 0, 260, ["sk0", "sk1", "sk1", "sk2"], seam=4)
    for r, c in ((150, "sk2"), (115, "cl2"), (80, "sk3")):          # a stepped glow, dithered edges
        for y in range(40, 260):
            for x in range(150, 490):
                d = (((x - 320) / 1.9) ** 2 + (y - 180) ** 2) ** 0.5 / (r * 0.74)
                if d < 1 or (d < 1.06 and (x + y) % 2 == 0) or (d < 1.12 and x % 2 == 0 and y % 2 == 0):
                    cv.a[y, x] = cv._c(c)
    for y in range(0, 260, 6):                                      # scanlines
        row = cv.a[y]
        row[row == cv._c("sk1")] = cv._c("sk0")
    # a retro grid floor running to a warm horizon
    A.bands(cv, 252, 262, ["gl0", "gl1", "gl2"], seam=2)
    A.bands(cv, 262, 360, ["sk1", "sk0"], seam=4)
    for k in range(1, 12):
        y = 262 + k * k * 0.85
        if y < 360:
            cv.line(0, y, 640, y, "cl2" if k < 4 else "vo1" if k < 8 else "fr0")
    for k in range(-20, 21):
        cv.line(320 + k * 6, 262, 320 + k * 60, 360, "cl2" if abs(k) > 3 else "vo1")
    # falling pixels drifting across the whole banner
    rnd = random.Random(12)
    for _ in range(70):
        x, y = rnd.uniform(0, 640), rnd.uniform(10, 250)
        if 150 < x < 490 and 120 < y < 240:
            continue
        s_ = rnd.choice((2, 2, 3, 4))
        cv.rect(x - 1, y - 1, x + s_ + 1, y + s_ + 1, "bs0"); cv.rect(x, y, x + s_, y + s_, rnd.choice(("vo2", "vo3", "vo4", "ln", "fr0")))
    # the topic tiles, either side (desktop and TV show them; phones show the centre only)
    for i, kind in enumerate(("bridge", "ship", "rocket")):
        tile(cv, 8 + i * 40, 160 - (i % 2) * 10, kind, 30 + i)
    for i, kind in enumerate(("dam", "building", "train")):
        tile(cv, 518 + i * 40, 150 + (i % 2) * 10, kind, 40 + i)
    # centre: logo + title + tagline, all inside the area every device shows (x 127-513, y 127-233)
    title, tag, sub = "PIXEL DISASTERS", "WHY IT BROKE, IN PIXELS", "ENGINEERING DISASTERS IN 60 SECONDS"
    tw = text_width(title, 3)
    lw = 54
    x0 = (640 - (lw + 12 + tw)) // 2
    logo(cv, x0, 142, 0.8)
    tx = x0 + lw + 12
    cv.text(tx, 146, title, "ln", 3, outline="vo1")
    cv.rect(tx, 175, tx + tw, 176, "vo3")
    cv.text(tx, 182, tag, "bs5", 1)
    cv.text(tx, 194, sub, "ai1", 1)
    return cv


def save(cv, path, scale):
    Image.fromarray(RGB[cv.a]).resize((cv.w * scale, cv.h * scale), Image.NEAREST).save(path)


if __name__ == "__main__":
    save(profile(), os.path.join(HERE, "profile.png"), 8)
    save(banner(), os.path.join(HERE, "banner.png"), 4)
    print("wrote profile.png (800x800) and banner.png (2560x1440)")
