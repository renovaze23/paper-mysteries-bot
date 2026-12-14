"""section3.py - the v3 cross-section look: a real extruded chunk of deck, a full storm backdrop,
filled vortices and red force arrows. Shared by the section shot (shot7) and the truss shot (film)."""
import math, random
import art as A
from px import C

W, H = 270, 480
DEPTH = (-22.0, -15.0)            # oblique extrusion: up-left, so the road top and the windward wall face the viewer
GD = 40                           # plate girder depth in px (8 ft); deck 2*hw wide (39 ft)


def rot(pts, cx, cy, a):
    ca, sa = math.cos(a), math.sin(a)
    return [(cx + x * ca - y * sa, cy + x * sa + y * ca) for x, y in pts]


def section_bg(cv, t=0.0, seed=2):
    """Storm sky with clouds over the far shore, the strait far below (the deck is ~190 ft up)."""
    A.bands(cv, 0, 150, ["sk0", "sk1", "sk2"], seam=3)
    A.bands(cv, 150, 372, ["sk2", "sk3", "gl0", "gl1", "gl2"], seam=4)
    rnd = random.Random(seed)
    for k in range(7):
        cx = (rnd.uniform(-60, W) + t * (6 + 3 * k)) % (W + 140) - 110
        A.cloud(cv, cx, rnd.uniform(150, 215), rnd.uniform(60, 110), rnd.uniform(9, 14), seed + k,
                body="sk3", shade="cl1", rim="sk5", hi="sk4")
    ridge = [(x, 368 - 8 * math.sin(x * 0.03 + 1) - 4 * math.sin(x * 0.11)) for x in range(-9, W + 18, 9)]
    cv.poly(ridge + [(W + 9, 392), (-9, 392)], "lf1")
    for i in range(len(ridge) - 1):
        cv.line(*ridge[i], *ridge[i + 1], "lf2")
    for x in range(0, W, 4):
        y = 368 - 8 * math.sin(x * 0.03 + 1) - 4 * math.sin(x * 0.11)
        cv.line(x, y - 3, x + 1, y, "lf1")
    A.bands(cv, 384, H, ["se3", "se2", "se1"], seam=4)
    wr = random.Random(seed + 5)
    for _ in range(80):
        u = wr.random() ** 1.5
        y = 387 + (1 - u) * (H - 390)
        sc = 0.4 + (y - 384) / 96 * 1.3
        x = (wr.uniform(0, W + 40) + t * (10 + 20 * sc)) % (W + 40) - 20
        L = max(2, int(6 * sc))
        cv.line(x, y + 1, x + L, y + 1, "se1"); cv.line(x + 1, y, x + L - 1, y, "se4")
        if L > 5:
            cv.px(x + L // 2, y - 1, "se5")


def _extrude(cv, polys, cx, cy, ang, side_col, edge_col):
    """Painter's extrusion: slices from far to near in the side colour, with lit edge lines on the long faces."""
    n = 18
    for i in range(n, 0, -1):
        dx, dy = DEPTH[0] * i / n, DEPTH[1] * i / n
        for pts, _, _ in polys:
            cv.poly([(x + dx, y + dy) for x, y in rot(pts, cx, cy, ang)], side_col)
    for pts, _, _ in polys:                                   # far-face outline + long edges
        r = rot(pts, cx, cy, ang)
        for (x, y) in r:
            cv.line(x, y, x + DEPTH[0], y + DEPTH[1], edge_col)


def _face(cv, polys, cx, cy, ang):
    for pts, fill, line in polys:
        r = rot(pts, cx, cy, ang)
        A.outline_poly(cv, r, fill, line)


def solid_shape(hw, gd=GD):
    top, bot = -gd * 0.35, gd * 0.65
    shp = []
    for s in (-1, 1):                                          # plate girders: web + flanges (an I in section)
        xo = s * hw
        x0, x1 = (xo - 8, xo) if s < 0 else (xo, xo + 8)
        shp += [([(x0, top), (x1, top), (x1, top + 3), (x0, top + 3)], "bg3", "bg0"),
                ([(x0 + 2, top + 3), (x1 - 2, top + 3), (x1 - 2, bot - 3), (x0 + 2, bot - 3)], "bg2", "bg0"),
                ([(x0, bot - 3), (x1, bot - 3), (x1, bot), (x0, bot)], "bg2", "bg0")]
    shp += [([(-hw, -5), (hw, -5), (hw, 3), (-hw, 3)], "cc2", "cc0"),          # concrete road slab
            ([(-hw, 3), (hw, 3), (hw, 11), (-hw, 11)], "bs2", "bs0")]           # steel floor beam
    for s in (-1, 1):
        shp.append(([(s * (hw - 4), -5), (s * (hw - 2), -5), (s * (hw - 2), -11), (s * (hw - 4), -11)], "bs4", "bs1"))  # railing post
    return shp


def solid_section(cv, cx, cy, ang, hw=96, gd=GD):
    gtop = -gd * 0.35
    for s in (-1, 1):                                          # hangers up to the cable (off frame)
        p = rot([(s * (hw + 4), gtop)], cx, cy, ang)[0]
        for k in (0, 1):
            cv.line(p[0] + DEPTH[0] * k * 0.6, p[1] + DEPTH[1] * k * 0.6, p[0] + DEPTH[0] * k * 0.6 + (p[1] - 150) * 0.02, 150, "bs3" if k else "bs4")
    shp = solid_shape(hw, gd)
    _extrude(cv, shp, cx, cy, ang, "bg1", "bg0")
    # the road surface receding: a lit strip with the centre line, drawn over the slab's extrusion
    r0 = rot([(-hw, -5), (hw, -5)], cx, cy, ang)
    road = [r0[0], r0[1], (r0[1][0] + DEPTH[0], r0[1][1] + DEPTH[1]), (r0[0][0] + DEPTH[0], r0[0][1] + DEPTH[1])]
    cv.poly(road, "ro2")
    for k in range(4):                                        # lane dashes receding
        u0, u1 = k / 4 + 0.03, k / 4 + 0.15
        m = rot([(0, -5)], cx, cy, ang)[0]
        cv.line(m[0] + DEPTH[0] * u0, m[1] + DEPTH[1] * u0, m[0] + DEPTH[0] * u1, m[1] + DEPTH[1] * u1, "ln")
    # the windward girder's outer face: the solid wall the wind hits (lit, riveted)
    s = -1
    a0, a1 = rot([(-hw - 8, gtop), (-hw - 8, gd * 0.65)], cx, cy, ang)
    wall = [a0, a1, (a1[0] + DEPTH[0], a1[1] + DEPTH[1]), (a0[0] + DEPTH[0], a0[1] + DEPTH[1])]
    A.outline_poly(cv, wall, "bg2", "bg0")
    for k in range(1, 6):
        u = k / 6
        p0 = (a0[0] + DEPTH[0] * u, a0[1] + DEPTH[1] * u); p1 = (a1[0] + DEPTH[0] * u, a1[1] + DEPTH[1] * u)
        cv.line(*p0, *p1, "bg1")                               # stiffeners
        A.rivets(cv, p0, p1, 6, col="bg4", shade="bg0")
    cv.line(*a0, a0[0] + DEPTH[0], a0[1] + DEPTH[1], "bg4")   # lit top edge
    _face(cv, shp, cx, cy, ang)
    # cut-face detail: concrete aggregate, rivets on the webs, floor-beam stiffeners
    rr = random.Random(5)
    for _ in range(40):
        x, y = rr.uniform(-hw + 2, hw - 2), rr.uniform(-4, 2)
        p = rot([(x, y)], cx, cy, ang)[0]; cv.px(*p, rr.choice(("cc1", "cc3", "cc1")))
    for sgn in (-1, 1):
        xo = sgn * hw + (4 if sgn > 0 else -4)
        for k in range(5):
            p = rot([(xo, gtop + 6 + k * (gd - 12) / 4)], cx, cy, ang)[0]; cv.px(*p, "bg4")
    for k in range(-hw + 14, hw - 6, 20):
        s0, s1 = rot([(k, 3), (k, 11)], cx, cy, ang); cv.line(*s0, *s1, "bs0")
        p = rot([(k + 3, 7)], cx, cy, ang)[0]; cv.px(*p, "bs4")
    top = rot([(-hw, -5), (hw, -5)], cx, cy, ang); cv.line(*top[0], *top[1], "cc3")
    return rot([(-hw - 8, gtop), (hw + 8, gtop), (hw + 8, gd * 0.65), (-hw - 8, gd * 0.65)], cx, cy, ang)


def truss_section(cv, cx, cy, hw=96, td=64, ang=0.0):
    """The 1950 deck: a 33 ft open Warren truss under the road - mostly air, so wind passes through."""
    def R(pts): return rot(pts, cx, cy, ang)
    def member(p0, p1, col, lit):
        a, b = R([p0, p1])
        cv.line(a[0], a[1] + 1, b[0], b[1] + 1, "bg0"); cv.line(*a, *b, col); cv.line(a[0], a[1] - 1, b[0], b[1] - 1, lit)
    for s in (-1, 1):                                          # hangers
        p = R([(s * (hw + 4), -8)])[0]; cv.line(p[0], p[1], p[0], 150, "bs4")
    # far truss (receding copy, darker), then long chords joining near and far
    for i, (dx, dy) in enumerate(((DEPTH[0], DEPTH[1]),)):
        for x in range(-hw, hw, 24):
            a, b = R([(x, 6), (x + 24, td)]); cv.line(a[0] + dx, a[1] + dy, b[0] + dx, b[1] + dy, "bg1")
            a, b = R([(x + 24, 6), (x, td)]); cv.line(a[0] + dx, a[1] + dy, b[0] + dx, b[1] + dy, "bg1")
        a, b = R([(-hw, td), (hw, td)]); cv.line(a[0] + dx, a[1] + dy, b[0] + dx, b[1] + dy, "bg1")
    for y in (6, td):
        for x in (-hw - 4, hw + 4):
            a = R([(x, y)])[0]; cv.line(*a, a[0] + DEPTH[0], a[1] + DEPTH[1], "bg2")
    # road slab extruded (solid, but thin: 8 px of a 70 px deep deck)
    slab = [([(-hw - 4, -6), (hw + 4, -6), (hw + 4, 4), (-hw - 4, 4)], "cc2", "cc0")]
    _extrude(cv, slab, cx, cy, ang, "cc1", "cc0")
    r0 = R([(-hw - 4, -6), (hw + 4, -6)])
    cv.poly([r0[0], r0[1], (r0[1][0] + DEPTH[0], r0[1][1] + DEPTH[1]), (r0[0][0] + DEPTH[0], r0[0][1] + DEPTH[1])], "ro2")
    m = R([(0, -6)])[0]
    for k in range(4):
        u0, u1 = k / 4 + 0.03, k / 4 + 0.15
        cv.line(m[0] + DEPTH[0] * u0, m[1] + DEPTH[1] * u0, m[0] + DEPTH[0] * u1, m[1] + DEPTH[1] * u1, "ln")
    _face(cv, slab, cx, cy, ang)
    # near truss: chords, diagonals, posts, gusset dots
    member((-hw - 4, 6), (hw + 4, 6), "bg2", "bg4")
    member((-hw - 4, td), (hw + 4, td), "bg2", "bg4")
    for x in range(-hw, hw, 24):
        member((x, 6), (x + 24, td), "bg2", "bg3")
        member((x + 24, 6), (x, td), "bg2", "bg3")
    for x in (-hw - 4, hw + 4):
        member((x, 6), (x, td), "bg2", "bg4")
    for x in range(-hw, hw + 1, 24):
        for y in (6, td):
            p = R([(x, y)])[0]; cv.rect(p[0] - 1, p[1] - 1, p[0] + 2, p[1] + 2, "bg4")


def vortex(cv, vx, vy, r, rot_, cw, fade):
    """A filled swirl: warm layered body, a bright spiral arm and a dark outline - readable at phone size."""
    if fade > 0.92:
        return
    ramp = ("vo0", "vo1", "vo2", "vo3") if fade < 0.55 else ("vo0", "vo0", "vo1", "vo2")
    r = r * (1 - 0.25 * max(0, fade - 0.6) / 0.4)
    cv.disc(vx, vy, r + 1.5, "bs0")
    for i, c in enumerate(ramp):
        cv.disc(vx + i * 0.6, vy - i * 0.6, r * (1 - i * 0.22), c)
    sgn = 1 if cw else -1
    for i in range(90):                                        # spiral arm
        u = i / 90
        a = sgn * u * 2 * math.pi * 1.8 + rot_
        rr = r * (0.95 - 0.8 * u)
        cv.rect(vx + rr * math.cos(a), vy + rr * math.sin(a), vx + rr * math.cos(a) + 2, vy + rr * math.sin(a) + 2,
                "vo4" if u > 0.25 else "vo3")
    cv.rect(vx - 1, vy - 1, vx + 2, vy + 2, "vo4")


def force_arrow(cv, x, y, up, size=1.0):
    """A chunky red arrow: the pull a vortex puts on the deck edge."""
    L, w = 26 * size, 4
    sgn = -1 if up else 1
    y_tip = y + sgn * L
    cv.rect(x - w - 1, min(y, y_tip + sgn * -9) - 1, x + w + 2, max(y, y_tip - sgn * 9) + 1, "bs0")
    cv.rect(x - w, min(y, y_tip - sgn * 9), x + w + 1, max(y, y_tip - sgn * 9), "fr0")
    cv.rect(x - w, min(y, y_tip - sgn * 9), x - w + 2, max(y, y_tip - sgn * 9), "fr1")
    for k in range(10):
        yy = y_tip - sgn * k
        cv.line(x - k - 1, yy, x + k + 1, yy, "bs0" if k == 9 else "fr0")
        cv.px(x - k, yy, "fr1")
