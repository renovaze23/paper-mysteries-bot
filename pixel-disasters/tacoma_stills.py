"""Look-test stills for the Tacoma Narrows pilot (8-bit pixel style).

    python3 tacoma_stills.py            # writes out/still1_twist.png, still2_blueprint.png, still3_collapse.png, sheet.png

Every scene is a function of time t, so the same code animates the film later.
"""
import math, os, random
from PIL import Image
from px import Canvas, C, W, H, rot, arrow, spiral, text_width

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")


def hud(cv, wind=True, structure=0.3):
    if wind:
        cv.text(16, 42, "WIND 40 MPH", "yellow", 1, outline="ink")
    cv.text(16, 54, "STRUCTURE", "foam", 1, outline="ink")
    x0, y0, w = 72, 54, 60
    cv.rect(x0 - 1, y0 - 1, x0 + w + 1, y0 + 8, "ink")
    cv.rect(x0, y0, x0 + w, y0 + 7, "steel_dark")
    fill = int(w * structure)
    if fill:
        cv.rect(x0, y0, x0 + fill, y0 + 7, "red" if structure < 0.5 else "green_light")
    for k in range(x0 + 6, x0 + w, 6):  # segmented like an old health bar
        cv.rect(k, y0, k + 1, y0 + 7, "ink")


def storm_sky(cv, horizon):
    cv.vgrad(0, horizon, ["ink", "sky_dark", "sky", "sky_light"])


def rain(cv, seed, t, n=70, top=0, bottom=H):
    rnd = random.Random(seed)
    for _ in range(n):
        x = rnd.uniform(-40, W)
        y = (rnd.uniform(top, bottom) + t * 220) % (bottom - top) + top
        L = rnd.choice((3, 4, 5))
        cv.line(x, y, x + L * 0.8, y + L, "sky_light")


# ------------------------------------------------------------------ still 1: the twisting deck
def look_at(cam, target, f, cx, cy):
    def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
    def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    def norm(a):
        l = math.sqrt(dot(a, a)); return (a[0] / l, a[1] / l, a[2] / l)
    def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
    fw = norm(sub(target, cam)); rt = norm(cross(fw, (0, 1, 0))); up = cross(rt, fw)

    def P(X, Y, Z):
        v = sub((X, Y, Z), cam)
        z = max(0.5, dot(v, fw))
        return cx + f * dot(v, rt) / z, cy - f * dot(v, up) / z
    def depth(X, Y, Z):
        return dot(sub((X, Y, Z), cam), fw)
    return P, depth


def scene_twist(t=0.0):
    cv = Canvas()
    WATER = -59.0                       # the deck sat ~59 m (195 ft) above the water
    T1, T2 = 0.0, 300.0                 # the towers (main span compressed from 853 m for the frame)
    b, d, TOP = 6.5, 2.4, 71.0          # deck half-width, girder depth (8 ft), tower top above the deck
    cam, target = (-55.0, 45.0, -10.0), (0.0, -8.0, 150.0)
    P, depth = look_at(cam, target, 150.0, 92.0, 150.0)

    def twist(z):  # first torsional mode: a node at mid-span, the two halves twist opposite ways
        if z <= T1 or z >= T2:
            return 0.0
        return math.radians(28) * math.sin(2 * math.pi * (z - T1) / (T2 - T1)) * math.cos(2 * math.pi * t / 5.0)

    def cable_y(z):
        if z <= T1:
            return max(1.0, TOP + (TOP - 1) * z / 120)
        if z >= T2:
            return max(1.0, TOP - (TOP - 1) * (z - T2) / 120)
        u = (z - T1) / (T2 - T1)
        return 3.0 + (TOP - 3.0) * (2 * u - 1) ** 2

    def edge(z, side):
        th = twist(z)
        return side * b * math.cos(th), side * b * math.sin(th), th

    # sky, far shore, water (horizon from the camera's pitch)
    yh = int(P(0, cam[1], 5000)[1])
    storm_sky(cv, yh + 1)
    rnd = random.Random(4)
    hill = [(0, yh)]
    for x in range(0, W + 8, 8):
        hill.append((x, yh - 5 - 6 * math.sin(x * 0.045) - rnd.uniform(0, 3)))
    hill += [(W, yh + 1), (0, yh + 1)]
    cv.poly(hill, "land")
    cv.vgrad(yh + 1, H, ["sea_light", "sea", "sea_dark", "navy"])
    for _ in range(160):
        y = rnd.uniform(yh + 3, H); L = 1 + int((y - yh) / 45); x = rnd.uniform(0, W)
        cv.line(x, y, x + L + 1, y, "foam" if rnd.random() < 0.5 else "sea_light")

    items = []
    z = -120.0
    while z < 420:
        z2 = z + (3.0 if T1 < z < T2 else 6.0)
        items.append((depth(0, 0, (z + z2) / 2), "deck", z, z2)); z = z2
    for T in (T1, T2):
        items.append((depth(-b, 0, T) + 0.5, "tower", T))
    zh = T1 + 10
    while zh < T2:
        items.append((depth(0, 0, zh) - 0.1, "hanger", zh)); zh += 10
    z = -120.0
    while z < 420:
        items.append((depth(0, cable_y(z), z + 2) - 0.2, "cable", z, z + 4)); z += 4
    items.sort(key=lambda it: -it[0])

    for it in items:
        kind = it[1]
        if kind == "deck":
            za, zb = it[2], it[3]
            la, ra, lb, rb = edge(za, -1), edge(za, 1), edge(zb, -1), edge(zb, 1)
            th = (la[2] + lb[2]) / 2
            dn = (math.sin(th) * d, -math.cos(th) * d)
            # the girder on the camera side (left), seen face-on; it shows more as that edge drops
            q = [P(la[0], la[1], za), P(lb[0], lb[1], zb), P(lb[0] + dn[0], lb[1] + dn[1], zb), P(la[0] + dn[0], la[1] + dn[1], za)]
            cv.poly(q, "green")
            road = [P(la[0], la[1], za), P(ra[0], ra[1], za), P(rb[0], rb[1], zb), P(lb[0], lb[1], zb)]
            # shade by how much the road faces the camera (tilting toward it = bright)
            face = math.cos(th) * 0.6 + math.sin(th) * 0.9     # camera sits up and to the left (-X)
            col = "sky_light" if face > 0.82 else "steel" if face > 0.5 else "steel_dark"
            cv.poly(road, col)
            if int(za / 6) % 2 == 0:
                cv.line(*P(0, 0.05, za), *P(0, 0.05, zb), "yellow")
            cv.line(*P(la[0], la[1] + 0.3, za), *P(lb[0], lb[1] + 0.3, zb), "green_light")
        elif kind == "tower":
            T = it[2]
            for X in (b + 1.0, -b - 1.0):
                w = 1.8
                cv.poly([P(X - w, TOP + 5, T), P(X + w, TOP + 5, T), P(X + w, WATER, T), P(X - w, WATER, T)], "steel_dark")
                cv.line(*P(X - w, TOP + 5, T), *P(X - w, WATER, T), "steel")
            for Yb in (TOP + 3, TOP - 20, -14, -38):
                cv.poly([P(-b - 1, Yb + 1.5, T), P(b + 1, Yb + 1.5, T), P(b + 1, Yb - 1.5, T), P(-b - 1, Yb - 1.5, T)], "steel_dark")
        elif kind == "hanger":
            z = it[2]
            for side in (1, -1):
                ex, ey, _ = edge(z, side)
                cv.line(*P(side * b, cable_y(z), z), *P(ex, ey, z), "sky")
        elif kind == "cable":
            za, zb = it[2], it[3]
            for side in (1, -1):
                cv.line(*P(side * b, cable_y(za), za), *P(side * b, cable_y(zb), zb), "ink")

    # the reporter's abandoned car, a box riding the tilted deck
    zc = 62.0
    th = twist(zc)
    def on_deck(x, y, z):
        return P(x * math.cos(th) - y * math.sin(th), x * math.sin(th) + y * math.cos(th), z)
    side_face = [on_deck(-3.8, 0, zc), on_deck(-3.8, 0, zc + 4.5), on_deck(-3.8, 1.5, zc + 4.5), on_deck(-3.8, 1.5, zc)]
    roof = [on_deck(-3.8, 1.5, zc), on_deck(-1.8, 1.5, zc), on_deck(-1.8, 1.5, zc + 4.5), on_deck(-3.8, 1.5, zc + 4.5)]
    cv.poly(roof, "steel_dark"); cv.poly(side_face, "ink")
    cv.px(*on_deck(-3.8, 0.6, zc + 0.3), "red")

    rain(cv, 7, t, n=90)
    hud(cv, structure=0.3)
    cv.caption(["THEN", "IT", "TWISTED"], hot=2)
    return cv


# ------------------------------------------------------------------ still 2: the blueprint
def section_solid(cv, cx, cy, hw=30):
    # Tacoma: the road between two solid 8 ft plate girders (cross-section)
    cv.rect(cx - hw, cy - 2, cx + hw, cy + 2, "foam")            # road deck
    cv.rect(cx - hw, cy + 2, cx + hw, cy + 3, "sky_light")       # floor beam
    for gx in (cx - hw - 3, cx + hw):                             # solid plate girders
        cv.rect(gx, cy - 8, gx + 3, cy + 14, "foam")


def section_truss(cv, cx, cy, hw=30):
    cv.rect(cx - hw, cy - 2, cx + hw, cy + 2, "foam")
    for gx in (cx - hw - 3, cx + hw):                             # open truss sides: a frame, not a plate
        cv.rect(gx, cy - 8, gx + 3, cy - 6, "foam"); cv.rect(gx, cy + 20, gx + 3, cy + 22, "foam")
        cv.rect(gx + 1, cy - 8, gx + 2, cy + 22, "foam")
    cv.rect(cx - hw, cy + 20, cx + hw, cy + 21, "foam")          # bottom chord
    for k in range(-hw, hw, 10):                                  # diagonal lattice
        cv.line(cx + k, cy + 3, cx + k + 10, cy + 19, "sky_light")
        cv.line(cx + k + 10, cy + 3, cx + k, cy + 19, "sky_light")


def scene_blueprint(t=0.0):
    cv = Canvas(fill="navy")
    for x in range(0, W, 10):
        cv.rect(x, 0, x + 1, H, "sea_dark")
    for y in range(0, H, 10):
        cv.rect(0, y, W, y + 1, "sea_dark")

    # panel 1: Tacoma's solid girders - the wind cannot pass, it curls into vortices behind
    cv.text(16, 44, "TACOMA 1940", "foam")
    cv.text(16, 54, "8 FT SOLID PLATES", "sky_light")
    cv.stamp(128, 39, "FAIL", "red")
    cy1, sx = 96, 82
    section_solid(cv, sx, cy1)
    for k, yy in enumerate((cy1 - 6, cy1, cy1 + 6, cy1 + 12)):
        x0 = 10 + (k * 3 + int(t * 12)) % 6
        arrow(cv, x0, yy, sx - 37, yy, "yellow")
    spiral(cv, 133, cy1 - 10, 7, 1.6, "red")
    spiral(cv, 155, cy1 + 2, 7, 1.6, "red", cw=False)
    spiral(cv, 135, cy1 + 16, 6, 1.5, "red")
    cv.text(127, cy1 + 28, "TWIST", "red")

    # panel 2: open truss - the wind passes straight through
    cv.rect(10, 140, W - 10, 141, "sky")
    cv.text(16, 150, "LATER BRIDGES", "foam")
    cv.text(16, 160, "OPEN TRUSS", "sky_light")
    cv.stamp(128, 145, "PASS", "green_light")
    cy2 = 186
    section_truss(cv, sx, cy2)
    for yy in (cy2 - 4, cy2 + 6, cy2 + 15):
        arrow(cv, 10, yy, 168, yy, "yellow")

    cv.caption(["WIND", "BLOCKED"], hot=1)
    return cv


# ------------------------------------------------------------------ still 3: the collapse
def scene_collapse(t=0.0):
    cv = Canvas()
    horizon, water = 176, 206
    storm_sky(cv, horizon)
    rnd = random.Random(11)
    hill = [(0, horizon)]
    for x in range(0, W + 6, 6):
        hill.append((x, horizon - 9 - 6 * math.sin(x * 0.05 + 1) - rnd.uniform(0, 3)))
    hill.append((W, horizon + 1)); hill.append((0, horizon + 1))
    cv.poly(hill, "land")
    cv.vgrad(horizon, water, ["sea_light", "sea"])
    cv.vgrad(water, H, ["sea", "sea_dark", "navy"])
    for _ in range(110):
        y = rnd.uniform(horizon + 2, H); x = rnd.uniform(0, W); L = 1 + int((y - horizon) / 30)
        cv.line(x, y, x + L, y, "foam" if rnd.random() < 0.4 else "sea_light")

    deck_y = 96

    def cable(x):  # main cable from the tower top (above the frame), sagging to the right
        u = x / 230
        return -30 + 135 * (1 - (1 - u) ** 2)

    # tower, end-on: one leg with braces, rising out of the frame
    cv.rect(18, 0, 34, water + 3, "steel_dark")
    cv.rect(18, 0, 20, water + 3, "steel")
    for yb in range(14, water - 4, 30):
        cv.rect(16, yb, 36, yb + 2, "ink")
    for x in range(26, W):
        cv.line(x, cable(x), x + 1, cable(x + 1), "ink")
        cv.px(x, cable(x) - 1, "steel")

    # the deck still standing, ending in a jagged break
    br = 96
    cv.rect(0, deck_y, br, deck_y + 2, "steel")
    cv.rect(0, deck_y + 2, br, deck_y + 7, "green")
    cv.rect(0, deck_y + 7, br, deck_y + 8, "land")
    for k, (dx, dy) in enumerate(((0, 0), (2, 3), (-1, 5), (3, 7))):
        cv.rect(br + dx, deck_y + dy, br + dx + 3, deck_y + dy + 2, "green" if k else "steel")
    cv.line(br + 2, deck_y + 8, br + 7, deck_y + 14, "steel_dark")
    for x in range(30, W, 8):           # hangers: intact over the deck, snapped and swinging beyond it
        top = cable(x)
        if x < br:
            cv.line(x, top, x, deck_y, "sky")
        else:
            L = rnd.uniform(14, 34)
            sw = math.sin(x * 1.7 + t * 6) * 5
            cv.line(x, top, x + sw, top + L, "sky")
            cv.px(x + sw, top + L + 1, "yellow")

    # the falling slab with the abandoned car still on it
    ang, cxs, cys = math.radians(24), 132, 132
    cv.poly(rot([(106, 129), (158, 129), (158, 131), (106, 131)], cxs, cys, ang), "steel")
    cv.poly(rot([(106, 131), (158, 131), (158, 136), (106, 136)], cxs, cys, ang), "green")
    cv.poly(rot([(124, 123), (137, 123), (137, 129), (124, 129)], cxs, cys, ang), "ink")
    cv.poly(rot([(127, 120), (135, 120), (135, 123), (127, 123)], cxs, cys, ang), "ink")
    cv.px(*rot([(136, 125)], cxs, cys, ang)[0], "red")
    for _ in range(30):                 # debris
        x = rnd.uniform(100, 176); y = rnd.uniform(104, 196)
        s = rnd.choice((1, 1, 2))
        cv.rect(x, y, x + s, y + s, rnd.choice(("steel", "green", "steel_dark")))

    # a first piece already in the water, and its splash
    sx = 150
    cv.poly(rot([(128, water - 6), (170, water - 6), (170, water), (128, water)], sx, water - 3, math.radians(-30)), "green")
    for k in range(9):
        cv.disc(sx + rnd.uniform(-14, 14), water - rnd.uniform(4, 22) * (1 - k / 14), rnd.uniform(4, 8), "foam" if k % 3 else "sea_light")
    for i in range(160):
        a = rnd.uniform(-math.pi * 0.92, -math.pi * 0.08)
        r = rnd.uniform(6, 40)
        cv.px(sx + math.cos(a) * r, water - 2 + math.sin(a) * r * 1.1, "foam" if rnd.random() < 0.7 else "sea_light")
    cv.rect(sx - 28, water - 1, sx + 30, water + 2, "foam")
    cv.rect(sx - 36, water + 2, sx + 38, water + 3, "sea_light")

    rain(cv, 3, t, n=70)
    hud(cv, structure=0.0)
    cv.caption(["THEN", "IT", "FELL"], hot=2)
    return cv


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    imgs = []
    for name, fn in (("still1_twist", scene_twist), ("still2_blueprint", scene_blueprint), ("still3_collapse", scene_collapse)):
        imgs.append(fn(0.0).save(os.path.join(OUT, name + ".png")))
    sheet = Image.new("RGB", (3 * 540 + 40, 960 + 20), (21, 18, 30))
    for i, im in enumerate(imgs):
        sheet.paste(im.resize((540, 960), Image.NEAREST), (10 + i * 550, 10))
    sheet.save(os.path.join(OUT, "sheet.png"))
    print("wrote", OUT)
