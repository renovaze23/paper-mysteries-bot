"""bridge.py - the wide 3/4 bridge as an animatable scene. Same geometry and palette as the storyboard's
wide(), but every moving part is a parameter of a State, so a shot is just a function t -> State.

Units: 1 unit ~ 9.3 ft (the 2,800 ft main span is 300 units). The deck is 59 units (~190 ft) above the
water. The deck is drawn wider than life (18 units) so the twist reads on a phone.
"""
import math, random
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

    # ---- sky, clouds (drifting), hills, sea with moving whitecaps
    yh = int(P(0, 45.0, 5000)[1])
    cv.vgrad(0, max(yh + 1, 1), ["sky0", "sky1", "sky2", "sky3", "sky4"] if st.storm else ["sky2", "sky3", "sky4", "rd2"])
    for k in range(14):
        cx = (rnd.uniform(0, W) + t * (4 + k % 3)) % (W + 80) - 40
        cy, r = rnd.uniform(10, max(yh - 30, 20)), rnd.uniform(10, 24)
        for j in range(5):
            cv.disc(cx + j * r * 0.6 - r, cy + rnd.uniform(-3, 3), r * rnd.uniform(0.5, 0.8), "sky1" if st.storm else "sky4")
    hill = [(0, yh)] + [(x, yh - 7 - 9 * math.sin(x * 0.03) - rnd.uniform(0, 4)) for x in range(0, W + 9, 9)] + [(W, yh + 1), (0, yh + 1)]
    cv.poly(hill, "ld1"); outline(cv, hill[:-2], "ld2")
    for x in range(0, W, 3):
        cv.px(x, yh - 3 - rnd.uniform(0, 4), "ld0")
    cv.vgrad(yh + 1, H, ["sea4", "sea3", "sea2", "sea1", "sea0"])
    for i in range(260 if st.storm else 120):
        y = rnd.uniform(yh + 3, H); L = 1 + int((y - yh) / 40)
        x = (rnd.uniform(0, W) + t * (6 + (y - yh) / 20)) % (W + 10) - 5
        on = (int(t * 7.5) + i) % 4 != 0                         # caps shimmer on and off
        if on:
            cv.line(x, y, x + L + 1, y, "white" if rnd.random() < 0.35 else "sea4")
        else:
            rnd.random()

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
            g2 = [P(ra[0], ra[1], za), P(rb[0], rb[1], zb), P(rb[0] + dn[0], rb[1] + dn[1], zb), P(ra[0] + dn[0], ra[1] + dn[1], za)]
            if math.cos(th) < 0.35:                            # rolled far enough to see the far girder
                cv.poly(g2, "gr1")
            road = [P(la[0], la[1], za), P(ra[0], ra[1], za), P(rb[0], rb[1], zb), P(lb[0], lb[1], zb)]
            face = math.cos(th) * 0.6 + math.sin(th) * 0.9
            cv.poly(road, "rd2" if face > 0.82 else "rd1" if face > 0.5 else "rd0" if face > -0.2 else "st0")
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
                cv.line(*p0, *p1, "st0"); cv.line(p0[0], p0[1] - 1, p1[0], p1[1] - 1, "st2")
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

    # ---- rain, falling with time
    if st.storm:
        rr = random.Random(seed + 1)
        for _ in range(170):
            x0, y0, L = rr.uniform(-60, W), rr.uniform(0, H), rr.choice((4, 5, 7))
            v = 380 + L * 30
            y = (y0 + v * t) % (H + 20) - 10
            x = (x0 + v * 0.7 * t) % (W + 60) - 60
            cv.line(x, y, x + L * 0.7, y + L, "sky4")
    return cv, P
