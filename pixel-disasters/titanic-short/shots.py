"""shots.py - every picture in the Titanic Short. Each shot function takes local time t and returns
(canvas, pts): pts are the points the pointer labels aim at.

Facts on screen and where they come from (checked December 2026):
  * 16 watertight compartments; the bulkheads of most stopped at E deck; she would float with the four
    forward compartments flooded, not five plus a boiler room - US Senate and British Wreck Commissioner's
    inquiries (titanicinquiry.org).
  * the night was moonless and the sea flat calm, so no waves broke at the berg's base - inquiry testimony,
    Encyclopedia Titanica, National Geographic.
  * struck 11:40 pm Apr 14 1912 on the starboard side, below the waterline; sank 2:20 am Apr 15, 2 h 40 min
    later; broke in two; more than 1,500 died - Wikipedia "Sinking of the Titanic", History.com, Britannica.
  * rivets: wrought iron with about three times the slag allowed today; heads snapped, plates parted - NIST,
    Foecke 1998 (NISTIR 6118), Hooper McCarty & Foecke "What Really Sank the Titanic". Shown as a leading theory.
  * not a giant gash: 1996 sonar found six thin openings, about 12 sq ft in all (Wilding estimated the same in
    1912) - NIST, Deseret News 1997, Encyclopedia Titanica.
  * 20 lifeboats, 1,178 seats, about 2,200 on board; the Board of Trade rule for ships over 10,000 tons asked
    for 16 boats - British inquiry, Library of Congress Law blog, Wikipedia "Lifeboats of the Titanic".
  * wreck 12,500 ft down, found 1 Sept 1985 (Ballard, Michel), two main pieces about 2,000 ft apart - Wikipedia
    "Wreck of the Titanic", WHOI, NOAA.
  * SOLAS 1914: lifeboats for everyone, a round-the-clock radio watch, the International Ice Patrol - Wikipedia
    "Changes in safety practices after the sinking of the Titanic", UK National Archives, HM Coastguard.
  * rusticles are rust and bacteria; Halomonas titanicae, a new species named in 2010 - Smithsonian Ocean,
    National Geographic.
"""
import math, random
import numpy as np
from px import Canvas, C, BAYER, text_width
import art as A
import ship as SH

W, H = 270, 480
SEA = 250


def ease(u):
    u = min(1.0, max(0.0, u)); return u * u * (3 - 2 * u)


def lerp(a, b, u):
    return a + (b - a) * u


# ------------------------------------------------------------------ hook: the bow going down
def hook_pose(t):
    return SH.Pose(142, SEA + 2 + 1.2 * t, 1.0, math.radians(-(10.5 + 1.0 * t)), pu=150, pv=SH.WL)


def lifeboats_on_sea(cv, t, xs=(28, 58, 236)):
    for k, x in enumerate(xs):
        x = x + math.sin(t * 1.3 + k) * 1.2
        cv.poly([(x - 7, SEA - 2), (x + 7, SEA - 2), (x + 5, SEA + 1), (x - 5, SEA + 1)], "bs3")
        cv.rect(x - 6, SEA - 3, x + 7, SEA - 2, "bs5")
        for j in range(-4, 5, 2):
            cv.px(x + j, SEA - 4, "bs1")


def hook(t):
    cv = Canvas(W, H)
    SH.night(cv, SEA, t)
    lifeboats_on_sea(cv, t)
    p = hook_pose(t)
    flick = 1.0 if int(t * 15) % 11 != 7 else 0.0
    SH.draw_ship(cv, p, SH.Look(lights=flick), sea_y=SEA)
    rip = random.Random(int(t * 15))
    for _ in range(14):                                          # foam churning where the bow went under
        x, _y = p.screen(rip.uniform(160, 205), SH.WL)
        cv.px(x, SEA - rip.choice((0, 1)), "bs5")
    return cv, {"funnel": p.screen(SH.FUNNELS[0] - 3, 49), "ship": p.screen(110, 24)}


# ------------------------------------------------------------------ 1911: the blueprint
BP_POSE = SH.Pose(135, 262, 1.07, 0.0)


def blueprint(t):
    cv = Canvas(W, H, "sp2")
    for y in range(0, H, 24):                                   # the desk: wide oak boards
        cv.rect(0, y, W, y + 24, "sp3" if (y // 24) % 2 else "sp2")
        cv.rect(0, y + 23, W, y + 24, "sp0")
        for k in range(5):
            gx = (y * 7 + k * 61) % W
            cv.line(gx, y + 6 + k * 3 % 12, gx + 30, y + 7 + k * 3 % 12, "sp1")
    x0, y0, x1, y1 = 6, 150, 264, 392
    cv.rect(x0 + 3, y0 + 3, x1 + 3, y1 + 3, "sk0")
    cv.rect(x0, y0, x1, y1, "bp1")
    for gx in range(x0 + 6, x1, 12):
        cv.line(gx, y0, gx, y1, "bp0")
    for gy in range(y0 + 6, y1, 12):
        cv.line(x0, gy, x1, gy, "bp0")
    cv.rect(x0, y0, x1, y0 + 1, "bp3"); cv.rect(x0, y1 - 1, x1, y1, "bp3")
    cv.rect(x0, y0, x0 + 1, y1, "bp3"); cv.rect(x1 - 1, y0, x1, y1, "bp3")
    # the title block
    cv.rect(160, 352, 258, 386, "bp3"); cv.rect(161, 353, 257, 385, "bp1")
    cv.text(166, 357, "RMS TITANIC", "bp3"); cv.text(166, 369, "BELFAST 1911", "ln")
    p = BP_POSE
    SH.draw_ship(cv, p, SH.Look(blueprint=True), masts=False, outline=None)
    # funnels and masts as line art
    for fc in SH.FUNNELS:
        for v0, v1 in ((28, 49),):
            cv.line(*p.screen(fc - 4, v0), *p.screen(fc - 4 - 0.17 * 21, v1), "bp3")
            cv.line(*p.screen(fc + 4, v0), *p.screen(fc + 4 - 0.17 * 21, v1), "bp3")
            cv.line(*p.screen(fc - 4 - 0.17 * 21, v1), *p.screen(fc + 4 - 0.17 * 21, v1), "bp3")
    cv.line(*p.screen(214, 22), *p.screen(209.5, 66), "bp2"); cv.line(*p.screen(31, 21.5), *p.screen(27, 62), "bp2")
    # the waterline, dashed
    for u in range(4, 236, 6):
        cv.line(*p.screen(u, SH.WL), *p.screen(u + 3, SH.WL), "ai0")
    # bulkheads ruled in one by one, bow to stern
    n = 0 if t < 0.4 else min(15, int((t - 0.4) / 0.1) + 1)
    for k, b in enumerate(SH.BH[:n]):
        cv.line(*p.screen(b, 1), *p.screen(b, SH.EDECK), "bp3")
        cv.line(*p.screen(b + 1, 1), *p.screen(b + 1, SH.EDECK), "bp2")
    if n:                                                       # the compartments counted
        cnt = str(min(16, n + 1))
        cv.rect(20, 176, 20 + text_width(cnt, 3) + 8, 202, "ln")
        cv.text(24, 180, cnt, "bp0", 3)
    # four forward compartments flooded: still floating
    edges = [240.0] + SH.BH
    if t >= 2.1:
        fl = ease((t - 2.1) / 0.6)
        for i in range(4):
            ua, ub = edges[i + 1] + 1.5, edges[i] - 1.5
            if i == 0:
                ub = 228
            top = lerp(1, SH.EDECK - 1.5, fl)
            for v in np.arange(1.5, top, 0.5):
                xa, y = p.screen(ua, v); xb, _ = p.screen(ub, v)
                for x in range(int(xa), int(xb)):
                    if (x + int(y)) % 2 == 0:
                        cv.px(x, y, "ai0")
    # the walls stop short: highlight the open space above the bulkhead tops
    if t >= 3.3:
        blink = int((t - 3.3) * 5) % 2 == 0 or t > 4.3
        for b in SH.BH:
            x, y = p.screen(b, SH.EDECK)
            cv.rect(x - 1, y - 1, x + 2, y + 1, "fr0")
            if blink:
                cv.line(x, y - 2, x, y - 5, "fr1"); cv.line(x - 1, y - 4, x, y - 5, "fr1"); cv.line(x + 1, y - 4, x, y - 5, "fr1")
        xa, ya = p.screen(8, SH.EDECK); xb, yb = p.screen(232, SH.EDECK)
        for x in range(int(xa), int(xb), 4):
            cv.px(x, ya, "fr1")
    pts = {"comp": p.screen(120, 4), "front": p.screen(208, 7), "top": p.screen(SH.BH[5], SH.EDECK - 1)}
    return cv, pts


# ------------------------------------------------------------------ the night: flat calm, the berg ahead
NIGHT_POSE = SH.Pose(112, SEA, 0.92, 0.0)


def wake(cv, p, t, seed=1):
    rnd = random.Random(seed)
    xb, _ = p.screen(236, SH.WL)
    for k in range(6):                                           # the bow wave
        cv.px(xb + 1 + k, SEA - (1 if k < 3 else 0), "bs5" if (k + int(t * 15)) % 3 else "bs4")
    xs, _ = p.screen(2, SH.WL)
    for k in range(40):                                          # a long, faint wake
        x = xs - k * 2.5 - rnd.uniform(0, 2)
        if (k + int(t * 15)) % 4:
            cv.px(x, SEA, "bs4" if k < 12 else "se4")


def night_scene(t):
    cv = Canvas(W, H)
    SH.night(cv, SEA, t)
    p = NIGHT_POSE
    bx = lerp(330, 236, ease(t / 4.8))
    SH.iceberg(cv, bx, SEA, 0.62, seed=5)
    SH.draw_ship(cv, p, SH.Look(), sea_y=SEA)
    wake(cv, p, t)
    return cv, {"sea": (150, SEA), "base": (bx - 14, SEA + 1), "berg": (bx, SEA - 10)}


# ------------------------------------------------------------------ the strike: a side-swipe below the waterline
ST_S = 2.6
SLITS = [(229, 3.5, 6), (219, 5.0, 9), (210, 4.0, 7), (199, 5.5, 8), (187, 4.5, 6), (174, 6.0, 5)]   # u, v, length


def strike_pose(t):
    shake = 0.0
    if 0.35 < t < 2.9:
        shake = math.sin(t * 90) * 1.0
    return SH.Pose(135 + shake, 236, ST_S, 0.0, pu=196)


def contact_u(t):
    return lerp(236, 168, ease((t - 0.3) / 2.5))


def strike(t):
    cv = Canvas(W, H)
    SH.night(cv, 236, t, seed=7)
    p = strike_pose(t)
    SH.draw_ship(cv, p, SH.Look(), sea_y=236)
    cu = contact_u(t)
    bx, by = p.screen(cu, 4.5)
    # the berg's underwater mass, dithered so the hull shows through; its spur touches the hull
    spur = [(bx - 3, by), (bx + 14, 236), (bx + 96, 236), (bx + 130, 300), (bx + 96, 410), (bx + 30, 380), (bx + 8, by + 26)]
    tmp = Canvas(W, H, 0); tmp.poly(spur, 1)
    th = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
    m = tmp.a == 1
    cv.a[m & (th < 8)] = C["ai1"]
    cv.a[m & (th >= 12)] = C["ai0"]
    for i in range(len(spur)):
        cv.line(*spur[i], *spur[(i + 1) % len(spur)], "se0")
    cv.line(bx + 8, by + 26, bx + 60, 300, "ai2"); cv.line(bx + 60, 300, bx + 96, 410, "ai1")
    # the slits the ice has opened, below the waterline
    for u, v, Ln in SLITS:
        if cu < u + 2:
            x0, y0 = p.screen(u - Ln / 2, v); x1, _ = p.screen(u + Ln / 2, v)
            cv.rect(x0 - 1, y0 - 2, x1 + 1, y0 + 2, "sk0")
            cv.rect(x0, y0 - 1, x1, y0 + 1, "se5")
            rnd = random.Random(int(u * 10) + int(t * 15))
            for _ in range(10):                                   # water forced in: a spray of bubbles at the slit
                bx_ = rnd.uniform(x0, x1); by_ = y0 + rnd.uniform(3, 14)
                cv.px(bx_, by_, "bs5" if rnd.random() < 0.5 else "se5")
    # the berg above the surface, sliding aft past the bow
    top = [(bx + 4, 236), (bx + 18, 196), (bx + 30, 170), (bx + 46, 182), (bx + 62, 156), (bx + 76, 200), (bx + 92, 236)]
    A.outline_poly(cv, top, "bs4", "sk1")
    cv.poly([(bx + 30, 170), (bx + 46, 182), (bx + 42, 236), (bx + 26, 236)], "bs3")
    cv.poly([(bx + 62, 156), (bx + 76, 200), (bx + 92, 236), (bx + 70, 236)], "bs3")
    cv.line(bx + 18, 196, bx + 22, 230, "bs5"); cv.line(bx + 46, 182, bx + 52, 228, "bs5")
    # sparks and ice chips where it grinds
    if 0.3 < t < 2.9:
        rnd = random.Random(int(t * 15))
        for _ in range(30):
            a_ = rnd.uniform(-math.pi, math.pi); r = rnd.uniform(2, 14)
            cv.px(bx + math.cos(a_) * r, by + math.sin(a_) * r * 0.7, rnd.choice(("bs5", "ai1", "ln", "se5")))
        cv.rect(bx - 2, by - 2, bx + 3, by + 3, "bs5")
    sl = next((q for q in SLITS if cu < q[0] + 2), SLITS[0])
    return cv, {"hit": (bx, by), "slit": p.screen(sl[0], sl[1] - 1)}


# ------------------------------------------------------------------ the rivets: heads snap, the seam opens
RIV_X = (118, 136)
RIV_Y = list(range(146, 360, 22))
POP_T = [0.55 + 0.12 * k for k in range(len(RIV_Y))]


def rivet(cv, x, y, r=6, head=True):
    if head:
        cv.disc(x + 1, y + 1, r + 1, "sk0"); cv.disc(x, y, r, "bs3"); cv.disc(x - 1, y - 1, r - 2, "bs4"); cv.disc(x - 2, y - 2, 1.5, "bs5")
    else:                                                        # the snapped shank left in the hole
        cv.disc(x, y, r - 1, "sk0"); cv.disc(x, y, r - 3, "ru2"); cv.px(x - 1, y - 1, "ru3")


def rivet_section(cv, cx, cy):
    """A rivet sawn in half: a domed head, the shank, dark slag streaks running through the iron."""
    for yy in range(cy - 26, cy - 12):                         # the dome
        hw = int(20 * math.sqrt(max(0.0, 1 - ((cy - 12 - yy) / 14) ** 2)))
        cv.rect(cx - hw, yy, cx + hw + 1, yy + 1, "rk3" if yy < cy - 22 else "rk2")
    cv.rect(cx - 8, cy - 12, cx + 9, cy + 28, "rk2")
    cv.rect(cx - 8, cy - 12, cx - 6, cy + 28, "rk3")
    cv.rect(cx - 30, cy - 12, cx - 9, cy + 6, "bs1"); cv.rect(cx + 9, cy - 12, cx + 31, cy + 6, "bs1")     # plate 1
    cv.rect(cx - 30, cy + 7, cx - 9, cy + 26, "bs2"); cv.rect(cx + 9, cy + 7, cx + 31, cy + 26, "bs2")     # plate 2
    rnd = random.Random(9)
    for k in range(11):                                        # slag: dark glassy stringers along the grain
        yy = cy - 20 + k * 4 + rnd.randint(0, 1)
        half = 16 if yy < cy - 12 else 6
        xa = cx - half + rnd.randint(0, 5)
        cv.line(xa, yy, min(cx + half, xa + rnd.randint(4, 12)), yy, "bs0")
    cv.line(cx - 14, cy - 12, cx + 2, cy - 10, "fr0"); cv.line(cx + 2, cy - 10, cx + 15, cy - 12, "fr0")   # the crack under the head


def rivets(t):
    cv = Canvas(W, H)
    A.bands(cv, 0, H, ["se2", "se1", "se1", "se0"], seam=4)
    for k in range(9):                                           # light from the surface
        x = 20 + k * 32
        cv.poly([(x, 0), (x + 10, 0), (x + 40, H), (x + 30, H)], "se2" if k % 2 else "se1")
    gap = 0.0 if t < POP_T[2] else min(10.0, (t - POP_T[2]) * 9)
    shake = math.sin(t * 70) * 1.5 if 0.2 < t < 2.0 else 0.0
    sx = int(shake)
    # the plate behind (right) and the plate on top (left), with a strake seam across both
    cv.rect(112 + sx + gap, 96, W, 404, "bs1")
    cv.rect(112 + sx + gap, 96, W, 98, "bs3")
    for y in (250,):
        cv.rect(112 + sx + gap, y, W, y + 2, "bs0"); cv.rect(112 + sx + gap, y + 2, W, y + 3, "bs2")
    for y in range(110, 400, 20):
        rivet(cv, 200 + sx + gap, y, 4)
    if gap > 0:                                                 # the seam, opening onto the dark inside
        cv.rect(130 + sx, 96, 130 + sx + gap, 404, "sk0")
        rnd = random.Random(int(t * 15))
        for _ in range(60):                                      # sea water pouring in through the seam
            y = rnd.uniform(100, 400); x = 130 + sx + rnd.uniform(0, gap)
            L = rnd.uniform(6, 18)
            cv.line(x - L, y - L * 0.2, x, y, "se5" if rnd.random() < 0.6 else "bs5")
    cv.rect(0, 96, 130 + sx, 404, "bs2")
    cv.rect(0, 96, 130 + sx, 98, "bs4"); cv.rect(0, 250, 130 + sx, 252, "bs1"); cv.rect(0, 252, 130 + sx, 253, "bs3")
    cv.rect(128 + sx, 96, 130 + sx, 404, "bs4")                # the lit edge of the top plate
    cv.rect(0, 402, W, 404, "sk0")
    for i, y in enumerate(RIV_Y):
        for j, x in enumerate(RIV_X):
            popped = t >= POP_T[i] and j == 1
            rivet(cv, x + sx, y, head=not popped)
            if popped and t - POP_T[i] < 0.5:                    # the head flies off
                age = t - POP_T[i]
                hx, hy = x + 90 * age, y - 40 * age + 90 * age * age
                cv.disc(hx, hy, 5, "bs3"); cv.px(hx - 1, hy - 1, "bs5")
                if age < 0.1:
                    cv.disc(x + sx, y, 9, "ln"); cv.disc(x + sx, y, 5, "bs5")
    # the ice, grinding in from the left
    ix = lerp(-90, -14, ease(t / 0.5))
    ice = [(ix, 120), (ix + 70, 170), (ix + 96, 250), (ix + 84, 330), (ix + 40, 420), (ix - 40, 420)]
    A.outline_poly(cv, ice, "ai1", "se1")
    cv.poly([(ix + 70, 170), (ix + 96, 250), (ix + 60, 260)], "ai0")
    cv.poly([(ix + 96, 250), (ix + 84, 330), (ix + 56, 300)], "bs4")
    cv.line(ix + 10, 140, ix + 40, 300, "ai2")
    # the inset: a rivet sawn in half
    if t >= 1.6:
        u = ease((t - 1.6) / 0.25)
        cx, cy, r = 200, 290, int(44 * u)
        if r > 2:
            cv.disc(cx, cy, r + 2, "ln"); cv.disc(cx, cy, r, "sk1")
            if u >= 1:
                rivet_section(cv, cx, cy)
                cv.line(*RIV_POINT, cx - 30, cy - 30, "ln")
    return cv, {"seam": (131 + sx + gap / 2, 200), "inset": (162, 300), "riv": (RIV_X[1], RIV_Y[0])}


RIV_POINT = (RIV_X[1] + 6, RIV_Y[6])


# ------------------------------------------------------------------ myth: not a giant gash
def myth(t):
    cv = Canvas(W, H)
    A.bands(cv, 0, H, ["sk0", "sk1", "sk1", "sk0"], seam=4)
    for y in range(40, H, 8):
        cv.line(0, y, W, y, "cl0")
    if t >= 0.1:
        cv.rect(30, 104, 30 + text_width("MYTH:", 2) + 16, 125, "fr0")
        cv.text(38, 108, "MYTH:", "bs5", 2)
    s = "A GIANT GASH"
    n = len(s) if t >= 1.0 else max(0, int((t - 0.2) / 0.06) + 1) if t >= 0.2 else 0
    cv.text(40, 130, s[:n], "bs4", 2, outline="sk0")
    if t >= 1.2:
        x1 = 40 + text_width(s, 2)
        cv.rect(34, 136, x1 + 6, 139, "fr0"); cv.rect(34, 136, x1 + 6, 137, "fr1")
    if t >= 1.8:
        cv.text(40, 168, "1996 SONAR FOUND:", "ln", 1, outline="sk0")
        sc = 3 if t < 1.8 + 1 / 15 else 2
        wbar = text_width("6 THIN SLITS", sc) + 22
        cv.rect(30, 178, 30 + wbar, 178 + 7 * sc + 10, "ln")
        cv.rect(30, 178 + 7 * sc + 10, 30 + wbar, 178 + 7 * sc + 12, "vo3")
        cv.text(40, 183, "6 THIN SLITS", "sk0", sc)
    s2 = "ABOUT 12 SQ FT IN ALL"
    if t >= 2.2:
        n2 = min(len(s2), int((t - 2.2) / 0.05) + 1)
        cv.text(40, 216, s2[:n2], "bs5", 1, outline="sk0")
    # the hull strip, sitting in a lit sea: a long gash first (the myth), then six thin slits
    A.bands(cv, 252, H, ["se5", "se4", "se3", "se2", "se1"], seam=4)
    cv.rect(0, 252, W, 253, "bs5")
    y0 = 270
    cv.rect(14, y0, 256, y0 + 26, "bs0"); cv.rect(14, y0 + 26, 256, y0 + 40, "vo0")
    cv.rect(14, y0, 256, y0 + 1, "bs2"); cv.rect(14, y0 + 26, 256, y0 + 27, "vo1")
    for x in range(20, 252, 7):
        cv.px(x, y0 + 8, "bs2"); cv.px(x, y0 + 16, "bs2")
    cv.rect(14, y0 + 40, 256, y0 + 41, "sk0")
    if t < 1.8:
        if t >= 0.4:
            w_ = min(1.0, (t - 0.4) / 0.4)
            gx1 = 30 + 200 * w_
            cv.poly([(30, y0 + 30), (gx1, y0 + 18), (gx1, y0 + 26), (30, y0 + 34)], "sk0")
            if t >= 1.2:
                cv.line(26, y0 + 10, 238, y0 + 38, "fr0"); cv.line(26, y0 + 38, 238, y0 + 10, "fr0")
    else:
        for k in range(6):
            if t >= 1.8 + 0.1 * k:
                x = 40 + k * 34
                cv.rect(x, y0 + 21, x + 14 - (k % 3) * 2, y0 + 23, "sk0")
                cv.rect(x + 1, y0 + 21, x + 12 - (k % 3) * 2, y0 + 22, "se5")
                if int(t * 6 + k) % 2:
                    cv.rect(x - 1, y0 + 19, x + 15 - (k % 3) * 2, y0 + 25, "ln") if False else None
                    cv.px(x + 6, y0 + 19, "ln")
    cv.text(14, y0 + 48, "SCALE: THE WHOLE FRONT THIRD OF THE HULL", "se0", 1)
    return cv, {}


# ------------------------------------------------------------------ the flood: an ice cube tray
FL_DUR = 8.4
FL_OPEN = 6                                                    # compartments 0..5 opened by the ice


def flood_pose(t):
    u = ease(t / FL_DUR)
    return SH.Pose(112, SEA + 12 * u, 1.55, math.radians(-(1.0 + 11.0 * u)), pu=150, pv=SH.WL)


_FILL = None


def _flood_sim():
    """Fill fractions of the compartments behind the breach: each starts filling once the top of the bulkhead in
    front of it dips under the sea, and takes a while to fill."""
    global _FILL
    if _FILL is not None:
        return _FILL
    fps = 30
    n = int(FL_DUR * fps) + 2
    f = np.zeros((n, 16))
    edges = [240.0] + SH.BH
    for k in range(1, n):
        t = k / fps
        p = flood_pose(t)
        f[k] = f[k - 1]
        for i in range(FL_OPEN, 16):
            front_top = p.screen(edges[i], SH.EDECK)[1]
            src = f[k - 1][i - 1] > 0.85 if i > FL_OPEN else True
            if front_top > SEA + p.s * 0.5 and src:
                f[k][i] = min(1.0, f[k - 1][i] + 1 / (1.1 * fps))
    _FILL = f
    return f


def flood_levels(t):
    p = flood_pose(t)
    f = _flood_sim()[min(len(_flood_sim()) - 1, int(t * 30))]
    edges = [240.0] + SH.BH + [0.0]
    lv = []
    for i in range(16):
        if i < FL_OPEN:
            # open to the sea: the water inside stands at sea level (boiler room 6 a little slower)
            lag = 0 if i < 4 else 0.6 if i == 4 else 1.4
            u = ease((t - lag) / 1.2)
            bot = max(p.screen(edges[i], 0)[1], p.screen(edges[i + 1], 0)[1])
            lv.append(lerp(bot + 1, SEA, u))
        elif f[i] > 0:
            mid = (edges[i] + edges[i + 1]) / 2
            bot = max(p.screen(edges[i], 0)[1], p.screen(edges[i + 1], 0)[1])
            lv.append(lerp(bot + 1, SEA, f[i]))
        else:
            lv.append(None)
    return p, lv, f


def flood(t):
    cv = Canvas(W, H)
    SH.night(cv, SEA, t, seed=4)
    p, lv, f = flood_levels(t)
    SH.draw_ship(cv, p, SH.Look(cutaway=True, water=lv, spill_hl=t >= 3.4), sea_y=SEA)
    edges = [240.0] + SH.BH
    # the spill: a waterfall over each bulkhead that is overtopped and still filling the next
    spill_pt = None
    for i in range(FL_OPEN, 16):
        if 0 < f[i] < 1:
            x, y = p.screen(edges[i], SH.EDECK)
            spill_pt = (x, y)
            yb = lv[i] if lv[i] is not None else y + 20
            for k in range(int(y), int(yb)):
                cv.px(x - 1 - (k - y) * 0.15, k, "se5" if (k + int(t * 30)) % 3 else "bs5")
                cv.px(x - 2 - (k - y) * 0.15, k, "se4")
            for j in range(3):
                cv.px(x - 3 - j * 2, yb - 1 - (j % 2), "bs5")
    if spill_pt is None:
        spill_pt = p.screen(SH.BH[5], SH.EDECK)
    for x in range(0, W, 6):                                     # the sea level, dashed across the cut-away
        cv.line(x, SEA, x + 2, SEA, "bs5")
    return cv, {"comp": p.screen(214, 4), "four": p.screen(200, 3), "spill": spill_pt, "tray": p.screen(SH.BH[7], SH.EDECK)}


# ------------------------------------------------------------------ the lifeboats: not enough seats
LB_POSE = SH.Pose(135, 262, 2.4, 0.0, pu=170)
DOTS_X0, DOTS_Y0, COLS, ROWS = 64, 286, 11, 10
SEATS = 59                                                      # 1,178 / 20


def person(cv, x, y, c):
    cv.rect(x + 1, y, x + 3, y + 2, c)
    cv.rect(x, y + 2, x + 4, y + 6, c)


def lifeboats(t):
    cv = Canvas(W, H)
    SH.night(cv, 262, t, seed=11)
    p = LB_POSE
    SH.draw_ship(cv, p, SH.Look(), sea_y=262)
    # one boat being lowered down the side on its falls
    by = lerp(0, 30, ease((t - 0.3) / 3.0))
    x0, y0 = p.screen(160, 29.5); x1, _ = p.screen(166, 29.5)
    cv.line(x0, y0 - 10, x0, y0 + by * 1.6, "bs3"); cv.line(x1, y0 - 10, x1, y0 + by * 1.6, "bs3")
    cv.rect(x0 - 2, y0 + by * 1.6, x1 + 3, y0 + by * 1.6 + 5, "bs5"); cv.rect(x0 - 1, y0 + by * 1.6 + 5, x1 + 2, y0 + by * 1.6 + 7, "bs3")
    # the people: each figure is 20 people
    n = 0 if t < 0.6 else min(COLS * ROWS, int((t - 0.6) / 0.6 * COLS * ROWS))
    seats = t >= 1.8
    cv.rect(DOTS_X0 - 8, DOTS_Y0 - 8, DOTS_X0 + COLS * 13 + 4, DOTS_Y0 + ROWS * 9 + 4, "sk0")
    for k in range(n):
        r, c = divmod(k, COLS)
        x, y = DOTS_X0 + c * 13, DOTS_Y0 + r * 9
        col = "bs5"
        if seats:
            if k < SEATS and t >= 1.8 + 0.6 * k / SEATS:
                col = "bg3"
            elif k >= SEATS and t >= 2.4:
                col = "fr0"
        person(cv, x, y, col)
    if t >= 0.6:
        cv.text(DOTS_X0 - 4, DOTS_Y0 + ROWS * 9 + 8, "EACH FIGURE = 20 PEOPLE", "sk4")
    return cv, {"boats": p.screen(188, 30), "people": (DOTS_X0 + 30, DOTS_Y0 - 8), "red": (DOTS_X0 + 6 * 13, DOTS_Y0 + 7 * 9)}


# ------------------------------------------------------------------ the break and the end
BR_T = 2.0


def break_scene(t):
    cv = Canvas(W, H)
    SH.night(cv, SEA, t, seed=13)
    lifeboats_on_sea(cv, t, xs=(22, 50, 244))
    lights = 1.0 if t < 1.5 or (t < 1.8 and int(t * 15) % 2) else 0.0
    look = SH.Look(lights=lights)
    pts = {}
    if t < BR_T:
        u = t / BR_T
        p = SH.Pose(142, SEA + 10 + 6 * u, 1.0, math.radians(-(16 + 8 * u)), pu=118, pv=SH.WL)
        SH.draw_ship(cv, p, look, sea_y=SEA)
        pts["break"] = p.screen(SH.BREAK_U, 18)
    elif t < 5.6:
        tt = t - BR_T
        # the bow piece tears free and dives
        pb = SH.Pose(150 + 10 * tt, SEA + 16 + 60 * tt * tt, 1.0, math.radians(-(24 + 30 * ease(tt / 1.2))), pu=SH.BREAK_U, pv=14)
        # the stern settles back, then swings up to vertical and goes straight down
        if tt < 0.6:
            a = lerp(24, 10, ease(tt / 0.6)); cy = SEA + 12
        elif tt < 1.8:
            a = lerp(10, 86, ease((tt - 0.6) / 1.2)); cy = SEA + 12 + 6 * (tt - 0.6)
        else:
            a = 86; cy = SEA + 19 + 34 * (tt - 1.8) ** 1.6
        ps = SH.Pose(138, cy, 1.0, math.radians(-a), pu=SH.BREAK_U, pv=14)
        SH.draw_ship(cv, None, look, sea_y=SEA, pieces=(pb, ps, 0))
        pts["break"] = ps.screen(SH.BREAK_U, 18)
        if tt < 0.5:                                              # the crack: a burst of sparks and steam
            rnd = random.Random(int(t * 15))
            x, y = ps.screen(SH.BREAK_U, 18)
            for _ in range(40):
                a_ = rnd.uniform(0, 2 * math.pi); r = rnd.uniform(2, 24) * (0.5 + tt * 2)
                cv.px(x + math.cos(a_) * r, y + math.sin(a_) * r - tt * 20, rnd.choice(("ln", "vo3", "bs5", "vo2")))
    else:
        pts["break"] = (140, SEA)
    if t >= 4.0:                                                  # the surface after: rings and debris
        tt = t - 4.0
        for k in range(3):
            r = 6 + 18 * tt + 10 * k
            if r < 90:
                cv.line(140 - r, SEA, 140 - r + 6, SEA, "bs4"); cv.line(140 + r - 6, SEA, 140 + r, SEA, "bs4")
        rnd = random.Random(3)
        for _ in range(16):
            x = 140 + rnd.uniform(-70, 70)
            cv.rect(x, SEA - 1, x + rnd.choice((2, 3, 4)), SEA, rnd.choice(("sp2", "sp3", "bs3")))
    pts["sea"] = (140, SEA)
    return cv, pts


# ------------------------------------------------------------------ the wreck, 12,500 ft down
SEABED = 360


def deep(t):
    cv = Canvas(W, H)
    d = ease(t / 1.0)                                              # the dive: the water darkens on the way down
    if t < 1.0:
        A.bands(cv, 0, H, ["se2", "se1", "se0"] if d < 0.5 else ["se1", "se0", "sk0"], seam=4)
        rnd = random.Random(int(t * 15))
        for _ in range(60):
            x, y = rnd.uniform(0, W), rnd.uniform(0, H)
            cv.line(x, y, x, y + 6, "se3")
        return cv, {"bow": (150, 300), "stern": (40, 330)}
    A.bands(cv, 0, SEABED, ["sk0", "se0", "se0", "se1"], seam=4)
    A.bands(cv, SEABED, H, ["rk1", "rk0", "sk0"], seam=3)
    rnd = random.Random(21)
    for _ in range(120):                                            # silt on the seabed
        x, y = rnd.uniform(0, W), rnd.uniform(SEABED + 2, H)
        cv.px(x, y, rnd.choice(("rk2", "rk1", "sp1")))
    # the stern, far off and small
    ps = SH.Pose(46, SEABED - 2, 0.7, math.radians(5), pu=50, pv=4)
    SH.draw_ship(cv, None, SH.Look(night=False, rust=0.8, lights=0), pieces=(SH.Pose(-500, 0, 0.1), ps, 0), masts=False)
    # the bow, nose dug into the mud
    pb = SH.Pose(150, SEABED + 6, 1.35, math.radians(-3), pu=180, pv=2)
    SH.draw_ship(cv, None, SH.Look(night=False, rust=0.6, lights=0), pieces=(pb, SH.Pose(-900, 0, 0.1), 0), masts=False)
    cv.rect(0, SEABED + 4, W, SEABED + 7, "rk1")                    # mud over the keel
    # the submersible's light sweeping across
    sweep = lerp(-0.5, 0.3, ease((t - 1.0) / 3.0))
    th = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
    Y, X = np.mgrid[0:H, 0:W]
    ang = np.arctan2(Y - 60.0, X - 250.0)
    wide = np.abs(ang - (math.pi * 0.72 + sweep))
    cone = ((wide < 0.16) & (th < 12)) | ((wide < 0.26) & (th < 5))
    lut = np.arange(256, dtype=np.uint8)
    for a_, b_ in (("se0", "se4"), ("se1", "se5"), ("sk0", "se3"), ("ru0", "ru2"), ("ru1", "ru3"), ("rk2", "sp4"), ("rk1", "sp3"),
                   ("rk0", "sp2"), ("sp1", "sp3")):
        lut[C[a_]] = C[b_]
    cv.a[cone] = lut[cv.a[cone]]
    cv.disc(250, 60, 6, "se5"); cv.disc(250, 60, 4, "bs5"); cv.disc(250, 60, 2, "ln")
    for k in range(30):                                             # marine snow
        x, y = (k * 37) % W, (k * 61 + t * 12) % SEABED
        cv.px(x, y, "se3")
    return cv, {"bow": pb.screen(200, 22), "stern": ps.screen(40, 20)}


# ------------------------------------------------------------------ 1914: the new rules
RULES = ["LIFEBOATS FOR EVERYONE", "RADIO WATCH, DAY AND NIGHT", "AN ICE PATROL"]
RULE_T = [0.9, 1.8, 2.7]


def fix(t):
    cv = Canvas(W, H)
    A.bands(cv, 0, 330, ["sk1", "sk2", "sk3", "gl0", "gl1", "gl2"], seam=4)
    cv.disc(200, 330, 22, "gl3"); cv.disc(200, 330, 18, "vo4")
    A.bands(cv, 330, H, ["se3", "se2", "se1", "se0"], seam=4)
    for k in range(12):
        cv.line(170 + k % 3 * 6, 334 + k * 5, 230 - k % 3 * 6, 334 + k * 5, "gl2" if k < 6 else "se4")
    p = SH.Pose(lerp(60, 110, t / 5.4), 330, 0.55, 0.0)
    SH.draw_ship(cv, p, SH.Look(night=False), sea_y=330, outline="sk1")
    # the paper
    u = ease((t - 0.1) / 0.3)
    x0, y0, x1, y1 = 22, int(lerp(480, 100, u)), 248, int(lerp(480, 100, u)) + 146
    cv.rect(x0 + 3, y0 + 3, x1 + 3, y1 + 3, "sk0")
    cv.rect(x0, y0, x1, y1, "sp4"); cv.rect(x0, y0, x1, y0 + 22, "bp1")
    cv.text(x0 + 8, y0 + 8, "SAFETY OF LIFE AT SEA", "bs5")
    for k, (s, t0) in enumerate(zip(RULES, RULE_T)):
        y = y0 + 34 + k * 33
        cv.rect(x0 + 8, y, x0 + 20, y + 12, "sp1"); cv.rect(x0 + 9, y + 1, x0 + 19, y + 11, "bs5")
        if t >= t0:
            n = min(len(s), int((t - t0) / 0.04) + 1)
            cv.text(x0 + 28, y + 3, s[:n], "sp0")
            if t >= t0 + 0.5:
                cv.line(x0 + 10, y + 6, x0 + 13, y + 10, "bg2"); cv.line(x0 + 13, y + 10, x0 + 19, y - 2, "bg2")
                cv.line(x0 + 11, y + 6, x0 + 14, y + 10, "bg2"); cv.line(x0 + 14, y + 10, x0 + 20, y - 2, "bg2")
    if t >= 3.6:
        cv.text(x0 + 8, y1 - 14, "SIGNED LONDON, JAN 1914", "sp2")
    return cv, {"paper": (x0 + 60, y0 + 11), "ship": p.screen(150, 28)}


# ------------------------------------------------------------------ today: rusticles
def rusticle(cv, x, y, L, t, k):
    sway = math.sin(t * 1.5 + k) * 0.8
    for j in range(L):
        w = max(1, int((L - j) / L * 3))
        cx = x + sway * j / L
        cv.rect(cx - w // 2, y + j, cx - w // 2 + w, y + j + 1, "ru2" if j % 4 else "ru3")
    cv.px(x + sway, y + L, "ru1")


def today(t):
    cv = Canvas(W, H)
    A.bands(cv, 0, H, ["sk0", "se0", "se0", "se1"], seam=4)
    # the bow, close: the hull side and the forecastle deck edge with its rail
    edge = lambda x: 214 - 0.12 * x                              # the deck edge, rising to the bow (right)
    hull = [(-10, edge(-10)), (236, edge(236)), (250, 480), (-10, 480)]
    cv.poly(hull, "ru0")
    for y0 in range(260, 480, 46):                               # strakes: plate seams with rivet rows
        cv.line(-10, y0 - 0.12 * -10 + 0, 248, y0 - 0.12 * 248 + 0, "ru1")
        for x in range(0, 244, 6):
            cv.px(x, y0 - 0.12 * x + 3, "rk1")
    for x in range(40, 240, 62):
        cv.line(x, edge(x) + 4, x + 4, 480, "ru1")
    for k in range(6):                                           # portholes, each bleeding rust
        x = 24 + k * 38; y = edge(x) + 54
        cv.disc(x, y, 6, "rk2"); cv.disc(x, y, 4, "sk0"); cv.px(x - 2, y - 2, "se2")
        for j in range(3):
            cv.line(x - 3 + j * 3, y + 6, x - 3 + j * 3, y + 16 + (k * 5 + j * 7) % 14, "ru1")
    cv.line(-10, edge(-10), 236, edge(236), "ru2"); cv.line(-10, edge(-10) + 1, 236, edge(236) + 1, "ru1")
    cv.line(236, edge(236), 250, 480, "ru1")
    # the rail: posts and two rails above the deck edge
    for x in range(4, 236, 16):
        cv.line(x, edge(x), x, edge(x) - 20, "rk2")
    for dy in (20, 11):
        cv.line(-10, edge(-10) - dy, 236, edge(236) - dy, "rk3")
    # rusticles: hanging off the rail and the deck edge, swaying in the current
    for k in range(30):
        x = 2 + k * 8 + (k * 5) % 3
        rusticle(cv, x, edge(x) + 2, 10 + (k * 7) % 22, t, k)
    for k in range(15):
        x = 6 + k * 16
        rusticle(cv, x, edge(x) - 10, 4 + (k * 3) % 8, t, k + 40)
    # bacteria: glowing specks drifting over the rust
    rnd = random.Random(31)
    for k in range(90):
        x0, y0 = rnd.uniform(0, W), rnd.uniform(120, 440)
        x = (x0 + 4 * math.sin(t * 2 + k)) % W; y = y0 - (t * 6 + k) % 20
        cv.px(x, y, "se5" if k % 3 else "vo3")
    # the submersible's light from the top right
    th = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
    Y, X = np.mgrid[0:H, 0:W]
    ang = np.arctan2(Y - 30.0, X - 250.0)
    wide = np.abs(ang - math.pi * 0.66)
    cone = ((wide < 0.2) & (th < 12)) | ((wide < 0.32) & (th < 5))
    lut = np.arange(256, dtype=np.uint8)
    for a_, b_ in (("se0", "se4"), ("se1", "se5"), ("sk0", "se3"), ("ru0", "ru2"), ("ru1", "ru3"), ("ru2", "vo3"), ("ru3", "vo4"), ("rk2", "bs4"), ("rk3", "bs5")):
        lut[C[a_]] = C[b_]
    cv.a[cone] = lut[cv.a[cone]]
    cv.disc(250, 30, 4, "bs5"); cv.disc(250, 30, 2, "ln")
    return cv, {"rust": (122, edge(122) + 18), "bact": (60, 330), "hull": (100, edge(100) + 70)}
