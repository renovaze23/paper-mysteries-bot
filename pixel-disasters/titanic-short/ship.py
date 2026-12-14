"""ship.py - the liner, drawn side-on by a per-pixel 'shader' so it can pitch, sink, show its compartments
and break in two without redrawing any art by hand.

Ship space: u runs from the stern tip (0) to the bow tip (240), v up from the keel (0). One unit is one
canvas pixel at scale 1 (the full ship is 240 px long: about 1.1 m per unit). The bow points right, so the
side facing the camera is the starboard side - the side the iceberg scraped.

Proportions follow the Olympic-class profile: black hull to the shelter deck, a red-brown bottom below the
waterline, white superstructure, four buff funnels with black tops raked aft, two masts. The watertight
bulkheads (15 walls, 16 compartments) stop at E deck (v = 14), a few units above the waterline (v = 9).
"""
import math, random
import numpy as np
from px import Canvas, C, BAYER, RGB, text_width

L = 240.0
WL = 9.0                                    # the waterline (draft)
EDECK = 14.0                                # where most bulkheads stop
BH = [226, 214, 202, 190, 176, 160, 144, 128, 112, 96, 80, 66, 52, 38, 24]      # bulkheads, bow -> stern
FUNNELS = [176, 147, 118, 89]               # funnel centres at the boat deck, bow -> stern
BOATS = [182, 188, 194, 162, 168, 75, 69, 63, 57]
BREAK_U = 100.0                             # where the hull parts (between funnels 3 and 4)


class Pose:
    """Where the ship sits on screen: pivot (pu, pv) in ship space lands at (cx, cy); s px per unit; ang in
    radians, positive = bow up."""
    def __init__(self, cx, cy, s=1.0, ang=0.0, pu=120.0, pv=WL):
        self.cx, self.cy, self.s, self.ang, self.pu, self.pv = cx, cy, s, ang, pu, pv

    def screen(self, u, v):
        c, s_ = math.cos(self.ang), math.sin(self.ang)
        du, dv = u - self.pu, v - self.pv
        return self.cx + self.s * (c * du - s_ * dv), self.cy - self.s * (s_ * du + c * dv)

    def local(self, X, Y):
        c, s_ = math.cos(self.ang), math.sin(self.ang)
        dx, dy = (X - self.cx) / self.s, -(Y - self.cy) / self.s
        return c * dx + s_ * dy + self.pu, -s_ * dx + c * dy + self.pv


def hull_top(u):
    return 20.0 + 0.00011 * (u - 120) ** 2 + np.where(u > 206, 1.0, 0.0) + np.where(u < 40, 0.5, 0.0)


def hull_mask(u, v):
    bottom = np.where(u < 16, 3 + (16 - u) * 0.55, 0.0)
    stern = np.where(v >= 10, (22 - v) * 0.25, 3 + (10 - v) * 1.2)
    bow = 231 + 0.35 * v
    return (v >= bottom) & (v <= hull_top(u)) & (u >= stern) & (u <= bow)


def funnel_mask(u, v):
    m = np.zeros(u.shape, bool); top = np.zeros(u.shape, bool); lit = np.zeros(u.shape, bool); dark = np.zeros(u.shape, bool)
    for fc in FUNNELS:
        cu = fc - (v - 28) * 0.17
        inside = (np.abs(u - cu) <= 4.0) & (v >= 28) & (v <= 49)
        m |= inside
        top |= inside & (v >= 45)
        lit |= inside & (u - cu < -2.4)
        dark |= inside & (u - cu > 2.6)
    return m, top, lit, dark


class Look:
    """What the shader paints: night (lit windows), cut-away compartments, blueprint lines, rust."""
    def __init__(self, night=True, cutaway=False, water=None, blueprint=False, rust=0.0, lights=1.0, spill_hl=False,
                 bh_upto=15, bh_flash=None):
        self.night, self.cutaway, self.water, self.blueprint, self.rust = night, cutaway, water, blueprint, rust
        self.lights, self.spill_hl, self.bh_upto, self.bh_flash = lights, spill_hl, bh_upto, bh_flash
        self.inner = None


def _paint(cv, u, v, X, Y, region, look):
    """Fill the canvas where `region` (bool array) holds, from ship-space coordinates u, v."""
    a = cv.a
    hull = hull_mask(u, v) & region
    sup = (u >= 52) & (u <= 196) & (v > hull_top(u) - 0.01) & (v <= 28) & region
    house = (((u >= 178) & (u <= 197) & (v > 28) & (v <= 31)) | ((u >= 120) & (u <= 135) & (v > 28) & (v <= 30.5))) & region
    fm, ftop, flit, fdark = funnel_mask(u, v)
    fm &= region; ftop &= region
    boats = np.zeros(u.shape, bool)
    for b in BOATS:
        boats |= (u >= b - 2.4) & (u <= b + 2.4) & (v > 28) & (v <= 30.2)
    boats &= region & ~fm
    ship = hull | sup | house | fm | boats
    if look.blueprint:
        # line art: only the edges, plus bulkheads and the E-deck line
        er = ship.copy()
        er[1:-1, 1:-1] = ship[1:-1, 1:-1] & ship[:-2, 1:-1] & ship[2:, 1:-1] & ship[1:-1, :-2] & ship[1:-1, 2:]
        edge = ship & ~er
        a[edge] = C["bp3"]
        portrow = hull & ((np.abs(v - 16) < 0.5)) & ((np.floor(u / 4) % 2) == 0) & (u > 20) & (u < 228)
        a[portrow] = C["bp2"]
        a[hull & (np.abs(v - WL) < 0.5) & ((np.floor(u / 2) % 2) == 0)] = C["bp2"]
        return ship, edge
    lightsY = look.lights > 0.5
    # hull: black, red-brown below the waterline, a lit top edge
    body = np.where(v < WL, C["vo0"], C["bs0"])
    a[hull] = body[hull]
    a[hull & (v >= hull_top(u) - 1.1)] = C["bs2"]
    a[hull & (v < WL) & (v >= WL - 1.0)] = C["vo1"]
    ports = hull & (v > WL + 1) & ((np.abs(v - 12.5) < 0.5) | (np.abs(v - 16.2) < 0.5)) & ((np.floor(u / 3.5) % 2) == 0) & (u > 16) & (u < 226)
    a[ports] = C["ln"] if (look.night and lightsY) else C["bs3"]
    # superstructure: white, two window rows, the boat deck rail
    a[sup] = C["bs4"] if look.night else C["bs5"]
    a[sup & (v > 27.2)] = C["bs3"]
    win = sup & ((np.abs(v - 22.6) < 0.5) | (np.abs(v - 25.4) < 0.5)) & ((np.floor(u / 3) % 2) == 0)
    a[win] = C["ln"] if (look.night and lightsY) else C["bs2"]
    a[house] = C["bs4"]
    a[house & (v > 29.5)] = C["bs3"]
    a[boats] = C["bs5"]
    a[boats & (v < 28.9)] = C["bs3"]
    # funnels: buff with a lit edge and a shaded edge, black tops
    a[fm] = C["bf1"]
    a[fm & flit] = C["bf2"]
    a[fm & fdark] = C["bf0"]
    a[ftop] = C["bs0"]
    if look.cutaway:
        inner = hull & (v > 1.2) & (v < hull_top(u) - 1.2) & (u > 4) & (u < 229 + 0.35 * v)
        look.inner = inner if getattr(look, "inner", None) is None else (look.inner | inner)
        a[inner] = C["sk1"]
        for dv in (5.0, EDECK, 18.0):                                  # decks
            a[inner & (np.abs(v - dv) < 0.45)] = C["bs2"] if dv == EDECK else C["sk2"]
        # water in each compartment: a level in screen y (horizontal, whatever the pitch)
        edges = [240.0] + BH + [0.0]
        if look.water is not None:
            for i, lvl in enumerate(look.water):
                if lvl is None:
                    continue
                comp = inner & (u < edges[i]) & (u >= edges[i + 1])
                wet = comp & (Y >= lvl)
                a[wet] = C["se3"]
                a[wet & (Y >= lvl + 1.0) & (Y < lvl + 3.0)] = C["se4"]
                a[wet & (Y < lvl + 1.0)] = C["se5"]
        for k, b in enumerate(BH[:look.bh_upto]):
            wall = hull & (np.abs(u - b) < 0.55 + 0.25 * (u.shape[0] > 0)) & (v <= EDECK) & (v > 0.3)
            col = C["bs4"]
            if look.bh_flash is not None and k == look.bh_flash:
                col = C["ln"]
            a[wall] = col
            if look.spill_hl:
                a[hull & (np.abs(u - b) < 1.6) & (np.abs(v - EDECK) < 0.9)] = C["vo2"]
    if look.rust > 0:
        # rust: everything goes brown, with streaks running down from the deck edge every few units
        a[ship & np.isin(a, [C["bs0"], C["bs1"], C["bs2"], C["sk1"], C["vo0"], C["vo1"]])] = C["ru0"]
        a[ship & np.isin(a, [C["bs3"], C["bs4"], C["bs5"]])] = C["rk2"]
        a[ship & np.isin(a, [C["bf0"], C["bf1"], C["bf2"]])] = C["ru1"]
        a[ship & np.isin(a, [C["ln"]])] = C["sk0"]
        col = (np.floor(u / 2.2) % 5 == 0) & ((hull_top(u) - v) < 3 + 9 * look.rust * (0.5 + 0.5 * np.sin(u * 1.7)))
        a[hull & col] = C["ru1"]
        a[hull & col & (np.floor(u / 2.2) % 10 == 0)] = C["ru2"]
        a[hull & (v >= hull_top(u) - 1.1)] = C["ru2"]
    return ship, None


def outline_mask(cv, ship, col="sk0"):
    er = ship.copy()
    er[1:-1, 1:-1] = ship[1:-1, 1:-1] & ship[:-2, 1:-1] & ship[2:, 1:-1] & ship[1:-1, :-2] & ship[1:-1, 2:]
    cv.a[ship & ~er] = C[col]


def rig(cv, pose, col="sk3", masts=True, region=None):
    """Masts and the wireless aerial (lines drawn in ship space, then projected)."""
    if not masts:
        return
    def ln(u0, v0, u1, v1):
        if region is not None and not (region(u0) and region(u1)):
            return
        cv.line(*pose.screen(u0, v0), *pose.screen(u1, v1), col)
    ln(214, 22, 209.5, 66)
    ln(31, 21.5, 27, 62)
    ln(209.5, 64, 27, 60)                                  # the aerial between the masts
    ln(209.5, 60, 236, 22.5)                               # forestay
    ln(27, 58, 4, 21)


_GRID = None


def _grid(w, h):
    global _GRID
    if _GRID is None or _GRID[0].shape != (h, w):
        Y, X = np.mgrid[0:h, 0:w].astype(float)
        _GRID = (X + 0.5, Y + 0.5)
    return _GRID


def draw_ship(cv, pose, look, sea_y=None, pieces=None, lights_off_under=True, masts=True, outline="sk0"):
    """Draw the ship. pieces: None for one hull, or (bow_pose, stern_pose, gap) for the broken ship.
    Returns the ship mask."""
    X, Y = _grid(cv.w, cv.h)
    total = np.zeros((cv.h, cv.w), bool)
    parts = [(pose, None)] if pieces is None else [(pieces[0], "bow"), (pieces[1], "stern")]
    for p, which in parts:
        u, v = p.local(X, Y)
        jag = BREAK_U + 2.5 * np.sin(v * 1.3) + 1.5 * np.sin(v * 3.1 + 1)
        if which is None:
            region = np.ones(u.shape, bool)
        elif which == "bow":
            region = u >= jag + (pieces[2] if len(pieces) > 2 else 0)
        else:
            region = u < jag
        # only bother with the ship's bounding box
        region &= (u > -8) & (u < 248) & (v > -4) & (v < 70)
        m, _ = _paint(cv, u, v, X, Y, region, look)
        if which is not None:
            raw = np.abs(u - jag) < 1.6
            cv.a[m & raw] = C["vo2"]
            cv.a[m & raw & (np.abs(u - jag) < 0.7)] = C["ln"]
        total |= m
        if masts:
            if which is None:
                rig(cv, p, "sk3" if look.night else "bs2")
            elif which == "bow":
                rig_part(cv, p, "sk3", lambda uu: uu > BREAK_U + 4)
            else:
                rig_part(cv, p, "sk3", lambda uu: uu < BREAK_U - 4)
    if outline:
        outline_mask(cv, total, outline)
    if sea_y is not None:
        keep = getattr(look, "inner", None)
        under(cv, total & ~keep if keep is not None else total, sea_y)
    look.inner = None
    return total


def rig_part(cv, pose, col, keep):
    def ln(u0, v0, u1, v1):
        if keep(u0) and keep(u1):
            cv.line(*pose.screen(u0, v0), *pose.screen(u1, v1), col)
    ln(214, 22, 209.5, 66); ln(209.5, 60, 236, 22.5)
    ln(31, 21.5, 27, 62); ln(27, 58, 4, 21)


_UNDER = None


def under_lut():
    """Under water every colour folds onto the sea ramp by brightness (lights go out, red goes teal)."""
    global _UNDER
    if _UNDER is None:
        lum = RGB.astype(float) @ np.array([0.299, 0.587, 0.114])
        ramp = [C[k] for k in ("se0", "se0", "se1", "se1", "se2")]
        lut = np.arange(256, dtype=np.uint8)
        for i in range(len(RGB)):
            lut[i] = ramp[min(4, int(lum[i] / 256 * 5 * 1.15))]
        _UNDER = lut
    return _UNDER


def under(cv, mask, sea_y):
    """Pixels of `mask` below the surface take the under-water colours; a foam line where the hull cuts it."""
    lut = under_lut()
    rows = np.arange(cv.h)[:, None] >= sea_y
    m = mask & rows
    cv.a[m] = lut[cv.a[m]]
    y = int(sea_y)
    if 0 <= y < cv.h:
        row = mask[y]
        xs = np.nonzero(row)[0]
        for x in xs:
            if (x + y) % 3:
                cv.a[y, x] = C["bs5"]


# ------------------------------------------------------------------ the scenery
def stars(cv, y1, seed=3, t=0.0, n=140):
    rnd = random.Random(seed)
    for k in range(n):
        x, y = rnd.uniform(0, cv.w), rnd.uniform(0, y1) ** 1.0
        y = y * y / y1                                          # more stars high up
        tw = (k * 7 + int(t * 6)) % 11 == 0
        c = rnd.choice(("sk4", "sk5", "bs5", "sk4", "gl3")) if not tw else "sk2"
        cv.px(x, y, c)
        if k % 17 == 0 and not tw:
            cv.px(x - 1, y, "sk3"); cv.px(x + 1, y, "sk3"); cv.px(x, y - 1, "sk3"); cv.px(x, y + 1, "sk3")


def night(cv, sea_y, t=0.0, seed=3, deep=480):
    """A moonless night over a flat calm sea, and the sea cut open below the surface."""
    from art import bands
    bands(cv, 0, sea_y, ["sk0", "sk0", "sk1", "sk1", "sk2", "cl2"], seam=4)
    # the Milky Way: a faint dithered band
    for y in range(0, int(sea_y) - 8):
        x0 = int(40 + y * 0.55)
        for x in range(x0 - 26, x0 + 26):
            if 0 <= x < cv.w and BAYER[y % 4][x % 4] < 4 - abs(x - x0) // 8:
                if cv.a[y, x] in (C["sk0"], C["sk1"]):
                    cv.a[y, x] = C["cl1"] if abs(x - x0) > 10 else C["cl2"]
    stars(cv, sea_y - 6, seed, t)
    # under the surface
    bands(cv, sea_y, deep, ["se4", "se3", "se2", "se1", "se0"], seam=4)
    bands(cv, sea_y, sea_y + 44, ["se5", "se4"], seam=4)
    cv.rect(0, sea_y, cv.w, sea_y + 1, "bs5")
    rnd = random.Random(seed + 9)
    for _ in range(40):                                          # drifting specks in the water
        x, y = rnd.uniform(0, cv.w), rnd.uniform(sea_y + 6, deep)
        x = (x - t * 6) % cv.w
        cv.px(x, y, "se1" if y > sea_y + 90 else "se5")


def iceberg(cv, x, sea_y, s=1.0, seed=5, side="front"):
    """An iceberg: a jagged white peak above the surface and a much bigger blue mass below it."""
    rnd = random.Random(seed)
    top = []
    n = 9
    for k in range(n + 1):
        u = k / n
        h = (math.sin(u * math.pi) ** 0.8) * (22 + rnd.uniform(-5, 6)) * s
        top.append((x - 24 * s + 48 * s * u, sea_y - h))
    top[0] = (x - 26 * s, sea_y); top[-1] = (x + 26 * s, sea_y)
    bot = []
    for k in range(n + 1):
        u = 1 - k / n
        d = (math.sin(u * math.pi) ** 0.6) * (70 + rnd.uniform(-10, 10)) * s
        bot.append((x - 44 * s + 88 * s * u, sea_y + d))
    from art import outline_poly
    outline_poly(cv, [(x - 44 * s, sea_y)] + bot[::-1][1:-1] + [(x + 44 * s, sea_y)], "ai0", "se0")
    for k in range(1, n):                                     # under-water facets, lit from above
        p = bot[k]
        cv.line(p[0], p[1] - 8 * s, x + (p[0] - x) * 0.4, sea_y + 6 * s, "ai1")
    outline_poly(cv, top, "bs4", "sk1")
    for k in range(1, n):
        p = top[k]
        q = (p[0] + 4 * s, sea_y)
        cv.poly([p, q, (p[0] + 9 * s, sea_y), (p[0] + 5 * s, p[1] + 6 * s)], "bs3")
        cv.line(p[0], p[1], p[0] - 2 * s, p[1] + 8 * s, "bs5")
    cv.rect(x - 44 * s, sea_y, x + 44 * s + 1, sea_y + 1, "se4")
    return top, bot
