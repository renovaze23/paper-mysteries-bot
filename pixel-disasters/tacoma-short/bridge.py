"""bridge.py - the wide 3/4 bridge as an animatable scene. Same geometry and palette as the storyboard's
wide(), but every moving part is a parameter of a State, so a shot is just a function t -> State.

Units: 1 unit ~ 9.3 ft (the 2,800 ft main span is 300 units). The deck is 59 units (~190 ft) above the
water. The deck is drawn wider than life (18 units) so the twist reads on a phone.
"""
import math, random
import art as A
from dataclasses import dataclass, field
from typing import Callable, Optional

from storyboard import look_at, outline, W, H, CAM
from px import Canvas

WATER, T1, T2 = -59.0, 0.0, 300.0
B, D, TOP = 9.0, 3.0, 71.0
S = T2 - T1


@dataclass
class State:
    t: float = 0.0
    cam: tuple = CAM
    twist_deg: float = 0.0                 # amplitude of the torsional mode (node at mid-span)
    twist_phase: float = 0.0               # radians; the deck angle is amp * sin(mode) * cos(phase)
    piece: Optional[Callable] = None       # z -> (drop, roll, gone) for a falling section, or None
    gap: tuple = (None, None)              # z range of the section that tears out
    hanger: Optional[Callable] = None      # (z, side) -> None (intact) or (age since snap) if snapped
    cable_rise: float = 0.0
    storm: bool = True
    splashes: list = field(default_factory=list)   # (z, age, size)
    debris: list = field(default_factory=list)     # (x, y, z, colour) in world units
    tear: float = 0.0                      # 0..1 cracks opening at the gap ends
    lift_amp: float = 0.0                  # galloping: a vertical wave travelling along the span
    lift_phase: float = 0.0
    car_z: Optional[float] = None          # one car crossing (shot 3)
    truss: bool = False                    # the 1950 bridge: a deep open truss instead of the plate girder
    foreground: bool = True                # the near shore with pines


def twist_at(st, z):
    if not (T1 < z < T2):
        return 0.0
    return math.radians(st.twist_deg) * math.sin(2 * math.pi * (z - T1) / S) * math.cos(st.twist_phase)


def cable_y(st, z):
    if z <= T1:
        return max(1.0, TOP + (TOP - 1) * z / 120)
    if z >= T2:
        return max(1.0, TOP - (TOP - 1) * (z - T2) / 120)
    u = (z - T1) / S
    g0, g1 = st.gap
    rise = 0.0
    if g0 is not None and st.cable_rise:
        mid = (g0 + g1) / 2
        rise = st.cable_rise * math.exp(-((z - mid) / 60) ** 2)
    return 3.0 + (TOP - 3.0) * (2 * u - 1) ** 2 + rise


def lift_at(st, z):
    if not st.lift_amp or not (T1 < z < T2):
        return 0.0
    u = (z - T1) / S
    return st.lift_amp * math.sin(math.pi * u) ** 0.5 * math.sin(2 * math.pi * 2.0 * u - st.lift_phase)


def edge(st, z, side):
    th = twist_at(st, z)
    y0 = lift_at(st, z)
    if st.piece:
        p = st.piece(z)
        if p:
            y0 -= p[0]; th += p[1]
    return side * B * math.cos(th), y0 + side * B * math.sin(th), th


def draw(st, seed=4):
    cv = Canvas(W, H)
    P, depth = look_at(st.cam[0], st.cam[1], st.cam[2], 140.0, 205.0)
    t = st.t
    rnd = random.Random(seed)

    # ---- sky: flat hue-shifted bands with a warm break at the horizon, layered clouds with rim light
    yh = int(P(0, 45.0, 5000)[1])
    if st.storm:
        A.bands(cv, 0, yh - 32, ["sk1", "sk2", "sk3", "sk4"])
        A.bands(cv, yh - 32, yh + 1, ["gl0", "gl1", "gl2", "gl3"], seam=3)
        ccol = dict(body="sk3", shade="cl1", rim="sk5", hi="sk4")
    else:
        A.bands(cv, 0, yh - 14, ["sk2", "sk3", "sk4", "sk5"])
        A.bands(cv, yh - 14, yh + 1, ["gl2", "gl3"], seam=2)
        ccol = dict(body="sk4", shade="sk3", rim="sk5", hi="sk5")
    for k in range(6):
        cw = rnd.uniform(50, 110)
        cx = (rnd.uniform(-40, W) + t * (3 + k % 3)) % (W + 140) - 120
        cy = rnd.uniform(14, max(yh - 40, 30))
        A.cloud(cv, cx, cy, cw, rnd.uniform(10, 18), seed + k, **ccol)
    # far shore: two forested ridges, the near one with tree tips along its top
    for layer, (dy, amp, col, edge_) in enumerate(((10, 6, "lf1", "lf2"), (4, 4, "lf0", "lf1"))):
        ridge = [(x, yh - dy - amp * math.sin(x * 0.025 + layer * 2) - rnd.uniform(0, 2)) for x in range(-9, W + 18, 9)]
        cv.poly(ridge + [(W + 9, yh + 1), (-9, yh + 1)], col)
        for i in range(len(ridge) - 1):
            cv.line(*ridge[i], *ridge[i + 1], edge_)
        for x in range(0, W, 4):
            ytop = yh - dy - amp * math.sin(x * 0.025 + layer * 2)
            cv.line(x, ytop - 2, x + 1, ytop, col)
    # sea: three calm bands, a warm glow reflection, then scattered crests - few and small far away,
    # bigger and sparser near the camera (structure, not noise)
    A.bands(cv, yh + 1, H, ["se3", "se2", "se1"], seam=4)
    gx = W * 0.62
    for k in range(14):
        y = yh + 3 + k * k * 0.8
        w_ = 14 - k * 0.7 + rnd.uniform(-3, 3)
        if w_ < 2:
            break
        cv.line(gx - w_ + rnd.uniform(-4, 4), y, gx + w_, y, "gl1" if k < 5 else "gl0")
    wr = random.Random(seed * 7 + 1)
    crest = ("se4", "se5") if st.storm else ("se4", "se4")
    for _ in range(170 if st.storm else 90):
        u = wr.random() ** 1.6                       # more crests toward the horizon, where they are tiny
        y = yh + 3 + (1 - u) * (H - yh - 3)
        sc = 0.35 + (y - yh) / (H - yh) * 1.5
        x = (wr.uniform(0, W + 40) + t * (8 + 22 * sc)) % (W + 40) - 20
        L = max(2, int(5 * sc))
        cv.line(x, y + 1, x + L, y + 1, "se1" if y > yh + 80 else "se2")
        cv.line(x + 1, y, x + L - 1, y, crest[1] if y < yh + 80 else crest[0])
        if L > 4:
            cv.px(x + L // 2, y - 1, crest[1])

    # ---- splash foam rings on the water surface (under the deck pieces)
    for z, age, size in st.splashes:
        r = (8 + 30 * min(1, age / 1.6)) * size
        for k in range(48):
            a = k / 48 * 2 * math.pi
            px, py = P(r * math.cos(a), WATER, z + r * 0.6 * math.sin(a))
            if age < 2.6 and (k + int(age * 15)) % 3:
                cv.rect(px, py, px + 2, py + 1, "white" if age < 1.2 else "sea4")

    # ---- painter's sort of the structure
    items = []
    z = -120.0
    while z < 420:
        z2 = z + (2.5 if T1 < z < T2 else 6.0)
        items.append((depth(0, 0, (z + z2) / 2), "deck", z, z2)); z = z2
    for T in (T1, T2):
        items.append((depth(-B, 0, T) + 0.5, "tower", T))
    zh = T1 + 8
    while zh < T2:
        items.append((depth(0, 0, zh) - 0.1, "hanger", zh)); zh += 8
    z = -120.0
    while z < 420:
        items.append((depth(0, cable_y(st, z), z + 2) - 0.2, "cable", z, z + 4)); z += 4
    for x, y, z, c in st.debris:
        items.append((depth(x, y, z), "debris", x, y, z, c))
    items.sort(key=lambda it: -it[0])

    g0, g1 = st.gap
    bursts = []
    for it in items:
        kind = it[1]
        if kind == "deck":
            za, zb = it[2], it[3]
            if st.piece:
                pa, pb = st.piece(za), st.piece(zb)
                if (pa and pa[2]) or (pb and pb[2]):
                    continue                                   # under the water now
                if (pa is None) != (pb is None) or (pa and pb and pa[3] != pb[3]):
                    continue                                   # a torn seam: slabs part here
            la, ra, lb, rb = edge(st, za, -1), edge(st, za, 1), edge(st, zb, -1), edge(st, zb, 1)
            if min(la[1], ra[1], lb[1], rb[1]) - D < WATER + 0.5:
                continue                                       # below the surface: hidden by the water
            th = (la[2] + lb[2]) / 2
            dd = 7.0 if st.truss else D
            dn = (math.sin(th) * dd, -math.cos(th) * dd)
            g = [P(la[0], la[1], za), P(lb[0], lb[1], zb), P(lb[0] + dn[0], lb[1] + dn[1], zb), P(la[0] + dn[0], la[1] + dn[1], za)]
            if st.truss:                                       # open Warren truss: chords + diagonals, sky shows through
                cv.line(*g[0], *g[1], "gr2"); cv.line(*g[2], *g[3], "gr1")
                k = int(za / 2.5)
                if k % 2 == 0:
                    cv.line(*g[0], *g[2], "gr2")
                else:
                    cv.line(*g[1], *g[3], "gr2")
            else:
                cv.poly(g, "gr2"); cv.line(*g[2], *g[3], "gr0")
                k = int(round(za / 2.5))
                if k % 4 == 0:                                 # web stiffeners: the plate girder reads as riveted steel
                    cv.line(*g[0], *g[3], "bg1")
                    cv.px((g[0][0] + g[3][0]) / 2 + 1, (g[0][1] + g[3][1]) / 2, "bg4")
                cv.line(g[0][0], g[0][1] + 1, g[1][0], g[1][1] + 1, "bg3")                  # lit top flange
            g2 = [P(ra[0], ra[1], za), P(rb[0], rb[1], zb), P(rb[0] + dn[0], rb[1] + dn[1], zb), P(ra[0] + dn[0], ra[1] + dn[1], za)]
            if math.cos(th) < 0.35:                            # rolled far enough to see the far girder
                cv.poly(g2, "gr1")
            road = [P(la[0], la[1], za), P(ra[0], ra[1], za), P(rb[0], rb[1], zb), P(lb[0], lb[1], zb)]
            face = math.cos(th) * 0.6 + math.sin(th) * 0.9
            cv.poly(road, "ro3" if face > 0.9 else "rd2" if face > 0.75 else "rd1" if face > 0.45 else "rd0" if face > -0.2 else "st0")
            cv.line(*road[0], *road[3], "bs0"); cv.line(*road[1], *road[2], "bs1")       # crisp deck edges
            if int(za / 5) % 2 == 0:
                cv.line(*P(0, (la[1] + ra[1]) / 2 + 0.05, za), *P(0, (lb[1] + rb[1]) / 2 + 0.05, zb), "yellow")
            nx_, ny_ = -math.sin(th), math.cos(th)
            hr = 1.6
            cv.line(*P(la[0] + nx_ * hr, la[1] + ny_ * hr, za), *P(lb[0] + nx_ * hr, lb[1] + ny_ * hr, zb), "gr3")
            cv.line(*P(ra[0] + nx_ * hr, ra[1] + ny_ * hr, za), *P(rb[0] + nx_ * hr, rb[1] + ny_ * hr, zb), "gr2")
            if int(zb / 7) != int(za / 7):
                for e_ in (la, ra):
                    cv.line(*P(e_[0], e_[1], za), *P(e_[0] + nx_ * hr, e_[1] + ny_ * hr, za), "gr3" if e_ is la else "gr1")
            if int(zb / 21) != int(za / 21):
                for e_ in (la, ra):
                    p0 = P(e_[0], e_[1], za); p1 = P(e_[0] + nx_ * 5, e_[1] + ny_ * 5, za)
                    cv.line(*p0, *p1, "st3"); cv.px(*p1, "spark")
            if st.car_z is not None and za <= st.car_z < zb:
                lx = -3.5                                        # the car's lane, across the deck
                cy0 = (la[1] + ra[1]) / 2 + math.sin(th) * lx
                body = [P(lx - 1.6 * math.cos(th), cy0 - 1.6 * math.sin(th), st.car_z - 2.2),
                        P(lx + 1.6 * math.cos(th), cy0 + 1.6 * math.sin(th), st.car_z - 2.2),
                        P(lx + 1.6 * math.cos(th) + nx_ * 1.4, cy0 + 1.6 * math.sin(th) + ny_ * 1.4, st.car_z + 2.2),
                        P(lx - 1.6 * math.cos(th) + nx_ * 1.4, cy0 - 1.6 * math.sin(th) + ny_ * 1.4, st.car_z + 2.2)]
                cv.poly(body, "vx0"); outline(cv, body, "st0")
                roof = P(lx + nx_ * 1.9, cy0 + ny_ * 1.9, st.car_z)
                cv.rect(roof[0] - 2, roof[1] - 1, roof[0] + 2, roof[1] + 1, "sky4")
            # jagged torn ends: concrete teeth and bent stringers where the section tore out
            if g0 is not None and st.tear > 0:
                for zt in (g0, g1):
                    if za <= zt < zb:
                        for k in range(7):
                            u = -1 + 2 * k / 6
                            ex, ey, _ = edge(st, za if not (st.piece and st.piece(za)) else zb, 1)
                            x0 = u * B
                            p = P(x0, ey * u, zt)
                            L = 2 + 4 * st.tear * ((k * 37) % 5) / 4
                            cv.line(p[0], p[1], p[0] + (1 if k % 2 else -1), p[1] + L, "st1" if k % 2 else "rd0")
        elif kind == "tower":
            T = it[2]
            for X in (B + 1.0, -B - 1.0):
                w = 1.8
                q = [P(X - w, TOP + 5, T), P(X + w, TOP + 5, T), P(X + w, WATER, T), P(X - w, WATER, T)]
                cv.poly(q, "st2"); outline(cv, q, "st0")
                cv.line(*P(X - w + 0.4, TOP + 5, T), *P(X - w + 0.4, WATER, T), "st4")
            for Yb in (TOP + 3, TOP - 20, -14, -38):
                q = [P(-B - 1, Yb + 1.5, T), P(B + 1, Yb + 1.5, T), P(B + 1, Yb - 1.5, T), P(-B - 1, Yb - 1.5, T)]
                cv.poly(q, "st1"); cv.line(*q[0], *q[1], "st3")
        elif kind == "hanger":
            z = it[2]
            for side in (1, -1):
                ex, ey, _ = edge(st, z, side)
                top = P(side * B, cable_y(st, z), z)
                snap = st.hanger(z, side) if st.hanger else None
                if snap is None:
                    cv.line(*top, *P(ex, ey, z), "st3")
                    continue
                age = snap
                # the upper part whips up toward the cable and swings; the lower stub stays on the deck
                full = cable_y(st, z) - ey
                L = full * (0.55 * math.exp(-age * 2.2) + 0.12) + 1.5
                sway = 2.5 * math.sin(age * 9 + z) * math.exp(-age * 1.5)
                end = P(side * B + sway, cable_y(st, z) - L, z)
                cv.line(*top, *end, "st3")
                stub = P(ex, ey + 2.5, z)
                cv.line(*P(ex, ey, z), *stub, "st2")
                if age < 0.4:                                        # spark burst: drawn last, on top
                    bursts.append((P(side * B, ey + full * 0.45, z), age, z))
                cv.line(*top, *end, "spark" if age < 0.15 else "st3")
        elif kind == "cable":
            za, zb = it[2], it[3]
            for side in (1, -1):
                p0, p1 = P(side * B, cable_y(st, za), za), P(side * B, cable_y(st, zb), zb)
                cv.line(p0[0], p0[1] + 1, p1[0], p1[1] + 1, "bs0"); cv.line(*p0, *p1, "bs2"); cv.line(p0[0], p0[1] - 1, p1[0], p1[1] - 1, "bs4")
        elif kind == "debris":
            x, y, z, c = it[2:]
            p = P(x, y, z)
            cv.rect(p[0], p[1], p[0] + 2, p[1] + 2, c)

    # ---- hanger spark bursts, over the structure
    for mid, age, z in bursts:
        if age < 0.08:
            cv.rect(mid[0] - 4, mid[1] - 4, mid[0] + 5, mid[1] + 5, "white")
            cv.rect(mid[0] - 7, mid[1], mid[0] + 8, mid[1] + 1, "white"); cv.rect(mid[0], mid[1] - 7, mid[0] + 1, mid[1] + 8, "white")
        r = 3 + 30 * age
        for k in range(16):
            a = k / 16 * 2 * math.pi + z
            rr = r * (0.6 + 0.4 * ((k * 7) % 5) / 4)
            x, y = mid[0] + rr * math.cos(a), mid[1] + rr * math.sin(a) + 40 * age * age
            cv.rect(x, y, x + 2, y + 2, "spark" if k % 3 else "white")
            if age < 0.2:
                cv.line(mid[0] + rr * 0.5 * math.cos(a), mid[1] + rr * 0.5 * math.sin(a), x, y, "vx2")

    # ---- splashes, drawn over everything: a crown of spray spikes, a central column, droplets
    for z, age, size in st.splashes:
        sx, sy = P(0, WATER, z)
        srnd = random.Random(int(z * 13))
        rise = math.sin(min(math.pi, age / 2.0 * math.pi))                # 0 -> 1 -> 0 over 2 s
        H_ = 70 * size * rise
        rim = (10 + 26 * min(1, age / 1.2)) * size
        for k in range(26):                                                # crown spikes around the rim
            a = k / 26 * 2 * math.pi
            ox = rim * math.cos(a); oy = rim * 0.28 * math.sin(a)
            h = H_ * (0.35 + 0.4 * srnd.random()) * (0.6 if oy < 0 else 1.0)
            if h > 2:
                x = sx + ox; y = sy + oy
                cv.rect(x - 1, y - h, x + 1, y, "air1" if oy < 0 else "white")
                cv.rect(x - 1, y - h - 2, x + 1, y - h, "air2")
        if H_ > 3:                                                         # the central column
            steps = int(H_ / 3)
            for j in range(steps):
                u = j / max(steps - 1, 1)
                r = (9 * size) * (1 - 0.65 * u) + srnd.uniform(-1.5, 1.5)
                cy_ = sy - u * H_
                cv.disc(sx + srnd.uniform(-2, 2), cy_, r, "sea4" if u < 0.15 else "white" if u < 0.8 else "air2")
                cv.disc(sx - r * 0.35, cy_ - 1, max(1, r * 0.35), "air1")    # a little shading
        for k in range(90):                                                # droplets on ballistic arcs
            a = srnd.uniform(-math.pi * 0.9, -math.pi * 0.1)
            v = srnd.uniform(25, 80) * size
            T_ = age * 1.1
            x = sx + math.cos(a) * v * T_
            y = sy + math.sin(a) * v * T_ * 1.3 + 0.5 * 60 * T_ * T_
            if y < sy and age < 2.4:
                cv.rect(x, y, x + 2, y + 2, "white" if k % 4 else "air1")
        if age < 3.0:
            w_ = (24 + 30 * min(1, age)) * size
            cv.line(sx - w_, sy + 1, sx + w_, sy + 1, "white" if age < 1.5 else "sea4")

    # ---- the near shore: a forested headland across the lower third - the vantage point the film was shot from
    if st.foreground:
        fy = H - 150
        ridge = [(-5, fy)] + [(x, fy + 4 + (x / 260) ** 1.7 * 120 + 3 * math.sin(x * 0.09)) for x in range(10, 271, 12)] + [(280, H - 6)]
        cv.poly(ridge + [(280, H), (-5, H)], "lf1")
        for i in range(len(ridge) - 1):                                   # surf line where land meets water
            cv.line(ridge[i][0], ridge[i][1] + 1, ridge[i + 1][0], ridge[i + 1][1] + 1, "se5" if i % 2 else "se4")
        A.bands(cv, H - 46, H, ["lf1", "lf0"], x1=W, seam=4)
        A.rocks(cv, 150, 290, H - 2, seed + 9, 18)
        fr = random.Random(seed + 11)
        trees = []
        for _ in range(26):
            x = fr.uniform(-10, 200)
            gy = fy + 4 + (max(x, 0) / 260) ** 1.7 * 120 + 18 + fr.uniform(0, 40)
            trees.append((gy, x, fr.uniform(28, 62) * (0.7 + (gy - fy) / 200)))
        for gy, x, h in sorted(trees):                                    # back to front
            A.pine(cv, x, gy, h)
    # ---- rain: long thin streaks, one colour
    if st.storm:
        A.rain_streaks(cv, t, seed + 1, 45, col="sk3")
    return cv, P
