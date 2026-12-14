"""Storyboard key frames for the Tacoma Narrows Short, in the v2 look: 270x480 canvas (x4 -> 1080x1920),
palette ramps with outlines, a time tag top-left and typed pointer labels. No captions, no voice.

    python3 storyboard.py        # out/sb_*.png (1080x1920 each) and out/storyboard.png (the sheet)
"""
import math, os, random, sys
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from px import Canvas, text_width  # noqa: E402

W, H = 270, 480
CAM = ((-70.0, 45.0, 60.0), (0.0, -8.0, 160.0), 260.0)
OUT = os.path.join(HERE, "out")


# ------------------------------------------------------------------ shared pieces
def outline(cv, pts, c):
    for i in range(len(pts)):
        cv.line(*pts[i], *pts[(i + 1) % len(pts)], c)


def time_tag(cv, s, rewind=False):
    x, y = 16, 62
    tri = (lambda x0, d: cv.poly([(x0, y), (x0 + 5 * d, y + 3.5), (x0, y + 7)] if d > 0 else
                                 [(x0, y), (x0 - 5, y + 3.5), (x0, y + 7)], "white"))
    if s.startswith(">>"):
        cv.rect(x - 2, y - 2, x + 15 + text_width(s[2:].strip()), y + 9, "sky0")
        tri(x, 1); tri(x + 5, 1)
        cv.text(x + 14, y, s[2:].strip(), "white")
    elif s.startswith("<<"):
        cv.rect(x - 2, y - 2, x + 15 + text_width(s[2:].strip()), y + 9, "sky0")
        tri(x + 5, -1); tri(x + 10, -1)
        cv.text(x + 14, y, s[2:].strip(), "spark")
    else:
        cv.rect(x - 2, y - 2, x + 2 + text_width(s), y + 9, "sky0")
        cv.text(x, y, s, "white")


def label(cv, x, y, s, tx, ty, typed=None):
    """Pointer label: text box at (x, y), 1 px leader to the target (tx, ty), a dot at the target."""
    s_vis = s if typed is None else s[:typed]
    w = text_width(s)
    cv.rect(x - 2, y - 2, x + w + 2, y + 9, "sky0")
    cv.text(x, y, s_vis, "white")
    if typed is not None and typed < len(s):
        cv.rect(x + text_width(s_vis) + 1, y, x + text_width(s_vis) + 5, y + 7, "white")  # cursor
    ax = min(max(tx, x), x + w)
    ay = y + 9 if ty > y else y - 2
    cv.line(ax + 1, ay + 1, tx + 1, ty + 1, "sky0")   # shadow
    cv.line(ax, ay, tx, ty, "white")
    cv.rect(tx - 1, ty - 1, tx + 2, ty + 2, "white")


def look_at(cam, target, f, cx, cy):
    def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
    def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    def norm(a):
        l = math.sqrt(dot(a, a)); return (a[0] / l, a[1] / l, a[2] / l)
    def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
    fw = norm(sub(target, cam)); rt = norm(cross(fw, (0, 1, 0))); up = cross(rt, fw)
    def P(X, Y, Z):
        v = sub((X, Y, Z), cam); z = max(0.5, dot(v, fw))
        return cx + f * dot(v, rt) / z, cy - f * dot(v, up) / z
    def depth(X, Y, Z): return dot(sub((X, Y, Z), cam), fw)
    return P, depth


def rain(cv, seed, n, col="sky4"):
    rnd = random.Random(seed)
    for _ in range(n):
        x, y, L = rnd.uniform(-60, W), rnd.uniform(0, H), rnd.choice((4, 5, 7))
        cv.line(x, y, x + L * 0.7, y + L, col)


# ------------------------------------------------------------------ the wide 3/4 bridge
def wide(mode="twist", storm=True, seed=4):
    """mode: twist | gallop | collapse | calm"""
    cv = Canvas(W, H)
    WATER, T1, T2 = -59.0, 0.0, 300.0
    b, d, TOP = 9.0, 3.0, 71.0
    P, depth = look_at(CAM[0], CAM[1], CAM[2], 140.0, 205.0)
    S = T2 - T1
    gap0, gap1 = T1 + 0.30 * S, T1 + 0.74 * S

    def twist(z):
        if mode in ("twist", "collapse") and T1 < z < T2:
            a = 40 if mode == "twist" else 16
            return math.radians(a) * math.sin(2 * math.pi * (z - T1) / S)
        return 0.0

    def lift(z):
        if mode == "gallop" and T1 < z < T2:
            return 3.2 * math.sin(4 * math.pi * (z - T1) / S + 0.6)
        return 0.0

    def fallen(z):  # collapse: (drop, roll) for pieces of the centre span
        if mode != "collapse" or not (gap0 < z < gap1):
            return None
        k = int((z - gap0) / ((gap1 - gap0) / 5))
        drops = [22, 40, 30, 52, 18]; rolls = [0.5, -0.8, 1.1, -0.4, 0.7]
        u = (z - gap0) / ((gap1 - gap0) / 5) - k
        return drops[k] + 6 * u, rolls[k] + 0.25 * u

    def cable_y(z):
        if z <= T1: return max(1.0, TOP + (TOP - 1) * z / 120)
        if z >= T2: return max(1.0, TOP - (TOP - 1) * (z - T2) / 120)
        u = (z - T1) / S
        return 3.0 + (TOP - 3.0) * (2 * u - 1) ** 2 + (6 if mode == "collapse" and gap0 < z < gap1 else 0)

    def edge(z, side):
        fl = fallen(z)
        th = twist(z) + (fl[1] if fl else 0)
        y0 = lift(z) - (fl[0] if fl else 0)
        return side * b * math.cos(th), y0 + side * b * math.sin(th), th

    yh = int(P(0, 45.0, 5000)[1])
    rnd = random.Random(seed)
    cv.vgrad(0, yh + 1, ["sky0", "sky1", "sky2", "sky3", "sky4"] if storm else ["sky2", "sky3", "sky4", "rd2"])
    for _ in range(14 if storm else 8):   # cloud banks
        cx, cy, r = rnd.uniform(0, W), rnd.uniform(10, yh - 30), rnd.uniform(10, 24)
        for k in range(5):
            cv.disc(cx + k * r * 0.6 - r, cy + rnd.uniform(-3, 3), r * rnd.uniform(0.5, 0.8), "sky1" if storm else "sky4")
    hill = [(0, yh)] + [(x, yh - 7 - 9 * math.sin(x * 0.03) - rnd.uniform(0, 4)) for x in range(0, W + 9, 9)] + [(W, yh + 1), (0, yh + 1)]
    cv.poly(hill, "ld1")
    outline(cv, hill[:-2], "ld2")
    for x in range(0, W, 3):   # tree texture
        cv.px(x, yh - 3 - rnd.uniform(0, 4), "ld0")
    cv.vgrad(yh + 1, H, ["sea4", "sea3", "sea2", "sea1", "sea0"])
    for _ in range(260):
        y = rnd.uniform(yh + 3, H); L = 1 + int((y - yh) / 40); x = rnd.uniform(0, W)
        cv.line(x, y, x + L + 1, y, "white" if rnd.random() < 0.35 else "sea4")

    items = []
    z = -120.0
    while z < 420:
        z2 = z + (2.5 if T1 < z < T2 else 6.0)
        items.append((depth(0, 0, (z + z2) / 2), "deck", z, z2)); z = z2
    for T in (T1, T2):
        items.append((depth(-b, 0, T) + 0.5, "tower", T))
    zh = T1 + 8
    while zh < T2:
        items.append((depth(0, 0, zh) - 0.1, "hanger", zh)); zh += 8
    z = -120.0
    while z < 420:
        items.append((depth(0, cable_y(z), z + 2) - 0.2, "cable", z, z + 4)); z += 4
    items.sort(key=lambda it: -it[0])

    for it in items:
        kind = it[1]
        if kind == "deck":
            za, zb = it[2], it[3]
            if mode == "collapse" and abs(((za + zb) / 2 - gap0)) < 2.5 or (mode == "collapse" and abs((za + zb) / 2 - gap1) < 2.5):
                continue  # the torn ends
            la, ra, lb, rb = edge(za, -1), edge(za, 1), edge(zb, -1), edge(zb, 1)
            th = (la[2] + lb[2]) / 2
            dn = (math.sin(th) * d, -math.cos(th) * d)
            g = [P(la[0], la[1], za), P(lb[0], lb[1], zb), P(lb[0] + dn[0], lb[1] + dn[1], zb), P(la[0] + dn[0], la[1] + dn[1], za)]
            cv.poly(g, "gr2")
            cv.line(*g[2], *g[3], "gr0")
            road = [P(la[0], la[1], za), P(ra[0], ra[1], za), P(rb[0], rb[1], zb), P(lb[0], lb[1], zb)]
            face = math.cos(th) * 0.6 + math.sin(th) * 0.9
            cv.poly(road, "rd2" if face > 0.82 else "rd1" if face > 0.5 else "rd0")
            if int(za / 5) % 2 == 0:
                cv.line(*P(0, (la[1] + ra[1]) / 2 + 0.05, za), *P(0, (lb[1] + rb[1]) / 2 + 0.05, zb), "yellow")
            nx_, ny_ = -math.sin(th), math.cos(th)            # deck normal
            hr = 1.6
            cv.line(*P(la[0] + nx_ * hr, la[1] + ny_ * hr, za), *P(lb[0] + nx_ * hr, lb[1] + ny_ * hr, zb), "gr3")
            cv.line(*P(ra[0] + nx_ * hr, ra[1] + ny_ * hr, za), *P(rb[0] + nx_ * hr, rb[1] + ny_ * hr, zb), "gr2")
            if int(zb / 7) != int(za / 7):
                for e_ in (la, ra):
                    cv.line(*P(e_[0], e_[1], za), *P(e_[0] + nx_ * hr, e_[1] + ny_ * hr, za), "gr3" if e_ is la else "gr1")
            if int(zb / 21) != int(za / 21):                   # lamp posts
                for e_ in (la, ra):
                    p0 = P(e_[0], e_[1], za); p1 = P(e_[0] + nx_ * 5, e_[1] + ny_ * 5, za)
                    cv.line(*p0, *p1, "st3"); cv.px(*p1, "spark")
        elif kind == "tower":
            T = it[2]
            for X in (b + 1.0, -b - 1.0):
                w = 1.8
                q = [P(X - w, TOP + 5, T), P(X + w, TOP + 5, T), P(X + w, WATER, T), P(X - w, WATER, T)]
                cv.poly(q, "st2"); outline(cv, q, "st0")
                cv.line(*P(X - w + 0.4, TOP + 5, T), *P(X - w + 0.4, WATER, T), "st4")
            for Yb in (TOP + 3, TOP - 20, -14, -38):
                q = [P(-b - 1, Yb + 1.5, T), P(b + 1, Yb + 1.5, T), P(b + 1, Yb - 1.5, T), P(-b - 1, Yb - 1.5, T)]
                cv.poly(q, "st1"); cv.line(*q[0], *q[1], "st3")
        elif kind == "hanger":
            z = it[2]
            for side in (1, -1):
                ex, ey, _ = edge(z, side)
                top = P(side * b, cable_y(z), z)
                if mode == "collapse" and gap0 < z < gap1:
                    L = 6 + 10 * random.Random(int(z * 7 + side)).random()
                    end = P(side * b + 0.8, cable_y(z) - L, z)
                    cv.line(*top, *end, "st3"); cv.px(*end, "spark")
                else:
                    cv.line(*top, *P(ex, ey, z), "st3")
        elif kind == "cable":
            za, zb = it[2], it[3]
            for side in (1, -1):
                p0, p1 = P(side * b, cable_y(za), za), P(side * b, cable_y(zb), zb)
                cv.line(*p0, *p1, "st0"); cv.line(p0[0], p0[1] - 1, p1[0], p1[1] - 1, "st2")

    if mode == "collapse":   # debris and the splash
        sx, sy = P(0, WATER, (gap0 + gap1) / 2 + 20)
        for _ in range(60):
            x = sx + rnd.uniform(-50, 40); y = rnd.uniform(sy - 120, sy - 10)
            s = rnd.choice((1, 1, 2)); cv.rect(x, y, x + s, y + s, rnd.choice(("st2", "gr2", "rd1", "st1")))
        for k in range(14):
            cv.disc(sx + rnd.uniform(-26, 26), sy - rnd.uniform(4, 30) * (1 - k / 20), rnd.uniform(5, 11), "white" if k % 3 else "sea4")
        for _ in range(240):
            a = rnd.uniform(-math.pi * 0.95, -math.pi * 0.05); r = rnd.uniform(8, 60)
            cv.px(sx + math.cos(a) * r, sy + math.sin(a) * r * 1.1, "white" if rnd.random() < 0.7 else "sea4")
        cv.rect(sx - 46, sy - 1, sx + 48, sy + 2, "white")
    if storm:
        rain(cv, seed + 1, 160)
    return cv, P, edge


# ------------------------------------------------------------------ cross-sections
def section_bg(cv):
    cv.vgrad(0, 160, ["sky0", "sky0", "sky1"])       # the dark label band
    cv.vgrad(160, 430, ["sky1", "sky2", "sky2", "sky1"])
    cv.vgrad(430, H, ["sea2", "sea1", "sea0"])       # the strait far below: the deck is 195 ft up
    rnd = random.Random(2)
    for _ in range(50):
        x, y = rnd.uniform(0, W), rnd.uniform(433, H); cv.line(x, y, x + 3, y, "sea3")


def rot_pts(pts, cx, cy, a):
    ca, sa = math.cos(a), math.sin(a)
    return [(cx + (x - cx) * ca - (y - cy) * sa, cy + (x - cx) * sa + (y - cy) * ca) for x, y in pts]


def solid_section(cv, cx, cy, ang, hw=92):
    gd = 38
    def R(p): return rot_pts(p, cx, cy, ang)
    # hangers rising out of the band
    for gx in (cx - hw - 3, cx + hw + 3):
        top = R([(gx, cy - gd * 0.35)])[0]
        cv.line(top[0], top[1], top[0] + (cy - top[1]) * math.tan(ang) * 0.2, 150, "st3")
    for gx in (cx - hw - 6, cx + hw):                         # solid plate girders, 8 ft
        q = R([(gx, cy - gd * 0.35), (gx + 6, cy - gd * 0.35), (gx + 6, cy + gd * 0.65), (gx, cy + gd * 0.65)])
        cv.poly(q, "gr2"); outline(cv, q, "gr0")
        hl = R([(gx + 1, cy - gd * 0.35 + 1), (gx + 1, cy + gd * 0.65 - 1)])
        cv.line(*hl[0], *hl[1], "gr3")
    road = R([(cx - hw, cy - 4), (cx + hw, cy - 4), (cx + hw, cy + 3), (cx - hw, cy + 3)])
    cv.poly(road, "rd1"); outline(cv, road, "st0")
    top = R([(cx - hw, cy - 4), (cx + hw, cy - 4)]); cv.line(*top[0], *top[1], "rd2")
    beam = R([(cx - hw, cy + 3), (cx + hw, cy + 3), (cx + hw, cy + 8), (cx - hw, cy + 8)])
    cv.poly(beam, "st2"); outline(cv, beam, "st0")
    for k in range(-hw + 12, hw, 24):                         # floor beam stiffeners
        s = R([(cx + k, cy + 3), (cx + k, cy + 8)]); cv.line(*s[0], *s[1], "st0")
    for k in (-50, 0, 50):                                     # centre-line dashes on the cut face
        s = R([(cx + k - 6, cy - 4), (cx + k + 6, cy - 4)]); cv.line(*s[0], *s[1], "yellow")
    return R([(cx - hw - 6, cy - gd * 0.35), (cx + hw + 6, cy - gd * 0.35), (cx + hw + 6, cy + gd * 0.65), (cx - hw - 6, cy + gd * 0.65)])


def truss_section(cv, cx, cy, hw=92, td=70):
    for gx in (cx - hw - 3, cx + hw + 3):
        cv.line(gx, 150, gx, cy - 6, "st3")
    road = [(cx - hw, cy - 4), (cx + hw, cy - 4), (cx + hw, cy + 3), (cx - hw, cy + 3)]
    cv.poly(road, "rd1"); outline(cv, road, "st0"); cv.line(cx - hw, cy - 4, cx + hw, cy - 4, "rd2")
    for gx in (cx - hw - 6, cx + hw):                          # open truss: chords and posts, not plates
        cv.rect(gx, cy - 8, gx + 6, cy - 4, "gr2"); cv.rect(gx, cy + td - 4, gx + 6, cy + td, "gr2")
        cv.rect(gx + 2, cy - 8, gx + 4, cy + td, "gr2")
    cv.rect(cx - hw, cy + td - 3, cx + hw, cy + td, "gr2"); cv.line(cx - hw, cy + td, cx + hw, cy + td, "gr0")
    cv.rect(cx - hw, cy + 3, cx + hw, cy + 6, "gr1")
    for k in range(-hw, hw, 23):
        cv.line(cx + k, cy + 6, cx + k + 23, cy + td - 3, "gr3")
        cv.line(cx + k + 23, cy + 6, cx + k, cy + td - 3, "gr2")
        cv.line(cx + k, cy + 6, cx + k, cy + td - 3, "gr1")


def air(cv, obstacle, vortices, seed=1, through=False, phase=0.0):
    """Wind as dashed streamlines that keep their order: they squeeze over and under a solid
    section and wobble in its wake; through an open truss they run straight."""
    xs = [p[0] for p in obstacle]; ys = [p[1] for p in obstacle]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    yc, hh = (y0 + y1) / 2, (y1 - y0) * 0.25 + 4
    for k, ys0 in enumerate(range(172, 426, 8)):
        off = ys0 - yc
        col_a, col_b = ("air1", "air2") if k % 2 else ("air0", "air1")
        ph = (phase * 40 + k * 5) % 12
        for x in range(-4, W + 4):
            if through:
                y = ys0
            else:
                g_in = 1 / (1 + math.exp(-(x - (x0 - 18)) / 6))
                g_out = 1 / (1 + math.exp((x - (x1 + 60)) / 14))
                g = g_in * g_out
                new_off = math.copysign(math.sqrt(off * off + hh * hh), off if off else 1)
                y = yc + off + (new_off - off) * g
                if x > x1:                                     # wake wobble, strongest near the deck
                    amp = 5 * math.exp(-abs(off) / 40) * min(1, (x - x1) / 20)
                    y += amp * math.sin((x - x1) * 0.16 + (1 if off > 0 else 0) * 3)
            if ((x + ph) % 12) < 7:
                cv.px(x, y, col_b if ((x + ph) % 12) < 2 else col_a)
    for (vx, vy, r, cw) in vortices:
        sgn = 1 if cw else -1
        steps = 260
        for i in range(steps):                                 # one spiral, 2.5 turns, hot at the core
            t = i / steps
            a = sgn * t * 2 * math.pi * 2.5 + phase * 3 * sgn
            rr = r * (1 - 0.85 * t)
            col = "vx0" if t < 0.35 else "vx1" if t < 0.7 else "vx2"
            px_, py_ = vx + rr * math.cos(a), vy + rr * math.sin(a) * 0.85
            cv.rect(px_, py_, px_ + 2, py_ + 2, col)
        cv.rect(vx - 1, vy - 1, vx + 2, vy + 2, "spark")
        a = phase * 3 * sgn                                    # arrowhead on the outer arm
        hx, hy = vx + r * math.cos(a), vy + r * math.sin(a) * 0.85
        for t_ in range(1, 5):
            cv.line(hx - t_, hy + sgn * t_ * 1.2, hx + t_, hy + sgn * t_ * 1.2, "vx1")


def angle_arc(cv, cx, cy, ang, R=118):
    """A tilt dial in the corner (cx, cy, R are ignored, kept for the call sites)."""
    dx, dy, r = W - 40, 66, 20                                     # top-right, in the dark HUD band (clear of the button rail)
    cv.rect(dx - r - 8, dy - r - 6, dx + r + 9, dy + 16, "sky0")
    for deg in range(-60, 61, 6):
        a = math.radians(deg) - math.pi / 2
        cv.px(dx + r * math.cos(a), dy + r * math.sin(a), "grey")
    for deg in (-60, 0, 60):
        a = math.radians(deg) - math.pi / 2
        cv.line(dx + (r - 4) * math.cos(a), dy + (r - 4) * math.sin(a), dx + r * math.cos(a), dy + r * math.sin(a), "white")
    a = ang * 2.2 - math.pi / 2                                   # needle (gain so small tilts read)
    cv.line(dx, dy, dx + (r - 3) * math.cos(a), dy + (r - 3) * math.sin(a), "spark")
    cv.line(dx + 1, dy, dx + 1 + (r - 3) * math.cos(a), dy + (r - 3) * math.sin(a), "spark")
    cv.rect(dx - 2, dy - 2, dx + 3, dy + 3, "white")
    cv.text(dx - text_width("TILT") // 2, dy + 6, "TILT", "white")


# ------------------------------------------------------------------ the six key frames
def f1_hook():
    cv, P, edge = wide("twist")
    time_tag(cv, "NOV 7 1940")
    tx, ty = P(*edge(215, -1)[:2], 215)
    label(cv, 150, 100, "4 MONTHS OLD", int(tx), int(ty))
    return cv


def f2_gallop():
    cv, P, edge = wide("gallop", storm=True, seed=9)
    rnd = random.Random(5)
    for _ in range(40):                                        # gusts across the sky
        x, y = rnd.uniform(-20, W), rnd.uniform(90, 200)
        cv.line(x, y, x + rnd.uniform(14, 30), y, "air1")
    time_tag(cv, "10 AM")
    label(cv, 150, 100, "WIND 42 MPH", 200, 150)
    return cv


def f3_cable_band():
    cv = Canvas(W, H)
    cv.vgrad(0, H, ["sky0", "sky1", "sky2", "sky3", "sky2"])
    # far below: the rest of the bridge as a silhouette, deck tilted, over the sea
    cv.vgrad(390, H, ["sea1", "sea0"])
    rnd = random.Random(8)
    for _ in range(40):
        x, y = rnd.uniform(0, W), rnd.uniform(395, H); cv.line(x, y, x + 4, y, "sea2")
    cv.poly([(-5, 372), (W + 5, 352), (W + 5, 358), (-5, 379)], "sky1")
    for x in range(0, W, 6):
        y = 372 - x * 20 / W
        cv.line(x, y - 28 + 0.0005 * (x - 135) ** 2 * 3, x, y, "sky1")
    cv.rect(210, 250, 222, 392, "sky1"); cv.rect(232, 250, 244, 392, "sky1")
    rain(cv, 12, 120, "sky3")
    # the main cable: a thick cylinder sloping down to the right, wire lay texture
    a = math.radians(16); ux, uy = math.cos(a), math.sin(a); nx, ny = -uy, ux
    c0 = (-30, 170)
    def on(s, n): return (c0[0] + ux * s + nx * n, c0[1] + uy * s + ny * n)
    R = 38
    bands = [(-R, -R + 3, "st0"), (-R + 3, -R + 10, "st3"), (-R + 10, -R + 17, "st4"), (-R + 17, -6, "st3"),
             (-6, 12, "st2"), (12, 28, "st1"), (28, R, "st0")]
    for n0, n1, col in bands:
        cv.poly([on(0, n0), on(400, n0), on(400, n1), on(0, n1)], col)
    for s_ in range(0, 400, 7):                                # wire lay: diagonal strands
        cv.line(*on(s_, -R + 4), *on(s_ + 16, R - 4), "st1")
        cv.line(*on(s_ + 1, -R + 10), *on(s_ + 5, -R + 17), "st4")
    bs = 165
    # the hanger from the band, dropping to the deck
    for dn in (-6, 6):
        top = on(bs + dn, R)
        cv.rect(top[0] - 2, top[1], top[0] + 2, 380, "st2"); cv.line(top[0] - 2, top[1], top[0] - 2, 380, "st4")
        cv.line(top[0] + 2, top[1], top[0] + 2, 380, "st0")
    # ghosts where the band was (it slid right, down the slope)
    for k in (2, 1):
        s0 = bs - 26 * k
        q = [on(s0 - 13, -R - 7), on(s0 + 13, -R - 7), on(s0 + 13, R + 7), on(s0 - 13, R + 7)]
        cv.poly(q, "st2" if k == 1 else "st1", pattern=("sky2", 8 if k == 1 else 11))
    # bright scrape marks where the band dragged
    for n_ in range(-R + 6, R - 4, 6):
        cv.line(*on(bs - 60, n_), *on(bs - 14, n_), "white" if n_ < 0 else "st4")
    # the band: a clamp with bolts
    q = [on(bs - 13, -R - 7), on(bs + 13, -R - 7), on(bs + 13, R + 7), on(bs - 13, R + 7)]
    cv.poly(q, "st3"); outline(cv, q, "st0")
    cv.poly([on(bs - 12, -R - 6), on(bs - 6, -R - 6), on(bs - 6, R + 6), on(bs - 12, R + 6)], "st4")
    for n_ in (-R - 10, R + 10):
        b = on(bs, n_)
        cv.rect(b[0] - 5, b[1] - 4, b[0] + 5, b[1] + 4, "st0"); cv.rect(b[0] - 3, b[1] - 2, b[0] + 3, b[1] + 2, "st3")
        cv.px(b[0] - 2, b[1] - 1, "white")
    # sparks off the leading edge
    e = on(bs + 14, -R)
    for _ in range(130):
        ang = rnd.uniform(-2.9, 0.2); r = rnd.uniform(3, 60)
        x, y = e[0] + math.cos(ang) * r, e[1] + math.sin(ang) * r
        cv.rect(x, y, x + 2, y + 2, rnd.choice(("spark", "spark", "white", "vx2", "vx1")))
    # slide arrow
    p0, p1 = on(bs - 30, -R - 26), on(bs + 30, -R - 26)
    cv.line(*p0, *p1, "spark"); cv.line(p0[0], p0[1] + 1, p1[0], p1[1] + 1, "spark")
    for t in range(1, 7):
        cv.line(p1[0] - t, p1[1] - t, p1[0] - t, p1[1] + t, "spark")
    time_tag(cv, "10 AM")
    lx, ly = on(bs, -R - 8)
    label(cv, 110, 100, "CABLE BAND SLIPS", int(lx), int(ly))
    return cv


def f4_section():
    cv = Canvas(W, H)
    section_bg(cv)
    cx, cy, ang = 130, 290, math.radians(-13)
    obstacle = solid_section(cv, cx, cy, ang)
    air(cv, obstacle, [(240, 250, 20, True), (212, 336, 17, False), (262, 312, 12, True)], seed=3)
    solid_section(cv, cx, cy, ang)                              # draw the deck over the air
    angle_arc(cv, cx, cy, ang)
    time_tag(cv, ">> MINUTES")
    label(cv, 16, 92, "SOLID 8 FT GIRDER", 40, 300)
    label(cv, 168, 120, "VORTEX", 236, 232, typed=4)
    return cv


def f5_collapse():
    cv, P, edge = wide("collapse", seed=6)
    time_tag(cv, ">> SLOW")
    tx, ty = P(0, -30, 150)
    label(cv, 120, 100, "CENTRE SPAN FALLS", int(tx), int(ty))
    return cv


def f6_truss():
    cv = Canvas(W, H)
    section_bg(cv)
    cx, cy = 130, 270
    obstacle = [(cx - 98, cy - 8), (cx + 98, cy - 8), (cx + 98, cy + 70), (cx - 98, cy + 70)]
    truss_section(cv, cx, cy)
    air(cv, obstacle, [], seed=5, through=True)
    angle_arc(cv, cx, cy, 0.0, R=120)
    time_tag(cv, ">> 10 YEARS LATER")
    label(cv, 16, 92, "OPEN TRUSS", 50, cy + 40)
    label(cv, 110, 120, "WIND PASSES THROUGH", 196, cy + 33)
    return cv


FRAMES = [
    ("sb1_hook", f1_hook, "0.0s  HOOK - the twist"),
    ("sb2_gallop", f2_gallop, "3.5s  rewind - Galloping Gertie"),
    ("sb3_cableband", f3_cable_band, "6.5s  cable band slips"),
    ("sb4_section", f4_section, "15.5s  inside the deck"),
    ("sb5_collapse", f5_collapse, "23.0s  the fall (slow)"),
    ("sb6_truss", f6_truss, "26.5s  the fix"),
]

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    tiles = []
    for name, fn, cap in FRAMES:
        cv = fn()
        from px import RGB
        img = Image.fromarray(RGB[cv.a]).resize((W * 4, H * 4), Image.NEAREST)
        img.save(os.path.join(OUT, name + ".png"))
        tiles.append((img.resize((432, 768), Image.NEAREST), cap))
    pad, capH = 14, 44
    sheet = Image.new("RGB", (3 * 432 + 4 * pad, 2 * (768 + capH) + 3 * pad), (14, 15, 26))
    dr = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.load_default(size=24)
    except TypeError:
        font = ImageFont.load_default()
    for i, (im, cap) in enumerate(tiles):
        x = pad + (i % 3) * (432 + pad); y = pad + (i // 3) * (768 + capH + pad)
        sheet.paste(im, (x, y))
        dr.text((x + 4, y + 768 + 10), cap, fill=(244, 244, 236), font=font)
    sheet.save(os.path.join(OUT, "storyboard.png"))
    print("wrote", OUT)
