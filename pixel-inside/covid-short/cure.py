"""cure.py - inside an infected cell: how the antiviral pill (Paxlovid) stops COVID-19 copying itself.

How the virus copies (standard virology; FDA Paxlovid review): the cell reads the virus's genes and builds one
LONG protein chain. The virus's own "scissors" enzyme (the main protease, Mpro) cuts the chain into pieces;
the pieces assemble into a copy machine that makes new viruses.
The cure: nirmatrelvir (the pink tablets) slots into the scissors and jams them. The chain stays uncut, no copy
machine is built, no new viruses come out - the immune system then clears what is left.
(Ritonavir, the white tablet, only keeps nirmatrelvir in the blood longer; it does not touch the virus.)

section(T, drug=False) -> (canvas, pts)
  drug=False ("why it works", T 0-6): genes -> long chain -> scissors cut -> copy machine -> new viruses pour out
  drug=True  (after the pill, T 0-6): the factory is already running; the medicine arrives, jams both
             scissors at T_DOCK; the chain stays long and uncut; the copy machine stalls; no new viruses
card(T) -> (canvas, pts): the pills themselves - two pink nirmatrelvir tablets and one white ritonavir tablet
"""
import math, random
import numpy as np
from px import Canvas, C, BAYER

W, H = 270, 480
TOP = 150
MEM = 160                                       # the cell membrane
TH = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
YY, XX = np.mgrid[0:H, 0:W]
RIBO = (58, 218)
CHAIN = [RIBO, (120, 234), (178, 222), (226, 246), (234, 292), (190, 314), (130, 306), (76, 322),
         (40, 356), (42, 402), (86, 428), (142, 432), (192, 452), (244, 470)]
RNA = [(36, MEM + 4), (18, 182), (40, 198), (26, 212), RIBO]
COPIER = (206, 384)
V, RATE, SEG = 55.0, 6.0, 3                     # bead speed (px/s), beads per second, beads per piece
BEAD = 5.5
SEG_COL = ["vx1", "vo1", "gn0", "gl0"]
SCIS = [dict(at=(178, 222), body=(178, 198), mouth=math.pi / 2),       # cutting the chain
        dict(at=None, body=(112, 268), mouth=-0.3)]                     # a second one, waiting
OFFSET = 5.0                                    # the drug scene starts with the factory already running
T_DOCK = [2.3, 2.7]
FLY = 1.2                                       # a cut piece takes this long to reach the copy machine


def ease(u):
    u = min(1.0, max(0.0, u)); return u * u * (3 - 2 * u)


def lerp(a, b, u):
    return a + (b - a) * u


_LEN = [math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(CHAIN, CHAIN[1:])]
TOTAL = sum(_LEN)


def on_chain(s):
    s = min(max(s, 0.0), TOTAL)
    for (a, b), l in zip(zip(CHAIN, CHAIN[1:]), _LEN):
        if s <= l:
            k = s / max(l, 1e-6)
            return a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k
        s -= l
    return CHAIN[-1]


S_CUT = _LEN[0] + _LEN[1]                       # path distance of the cutting scissors


def cut_time(j):
    """When piece j is snipped off (its last bead has passed the scissors)."""
    return ((j + 1) * SEG - 1) / RATE + S_CUT / V + 0.05


_STATIC = None


def _static():
    global _STATIC
    if _STATIC is not None:
        return _STATIC
    cv = Canvas(W, H)
    a = cv.a
    a[:] = C["ai1"]
    a[(TH < 3) & (np.sin(XX * 0.07 + np.sin(YY * 0.05) * 2) > 0.6)] = C["ai2"]       # soft cytoplasm texture
    for k in range(4):                                                                 # folded ER membranes
        y0 = 200 + k * 70
        band = np.abs(YY - (y0 + 6 * np.sin(XX * 0.08 + k))) < 1.5
        a[band & (XX > 150 - k * 30) & (XX < 268)] = C["ai0"]
    for x, y, ang in ((246, 196, 0.4), (150, 362, 0.2), (26, 452, 1.2), (250, 420, 2.0)):   # mitochondria
        ca, sa = math.cos(ang), math.sin(ang)
        u = (XX - x) * ca + (YY - y) * sa; v = -(XX - x) * sa + (YY - y) * ca
        m = (u / 16) ** 2 + (v / 8) ** 2 < 1
        a[m] = C["vo3"]; a[m & ((u / 14) ** 2 + (v / 6) ** 2 < 1)] = C["vx2"]
        a[m & (np.abs(np.sin(u * 0.6)) < 0.25) & ((u / 13) ** 2 + (v / 5) ** 2 < 1)] = C["vo2"]
    edge = MEM + 3 * np.sin(XX[0] * 0.06)
    a[YY < edge[None, :]] = C["ti2"]
    a[YY < edge[None, :] - 4] = C["ti3"]
    a[(YY < edge[None, :] - 4) & (XX % 6 < 3) & (YY > edge[None, :] - 8)] = C["ti4"]
    a[YY < edge[None, :] - 9] = C["sk0"]
    g = (YY < edge[None, :] - 9) & (YY > edge[None, :] - 60) & (TH < (YY - (edge[None, :] - 60)) / 50 * 5)
    a[g] = C["ti0"]
    a[YY < TOP - 40] = C["sk0"]
    _STATIC = a.copy()
    return _STATIC


def pacman(cv, x, y, r, mdir, open_, body, lit, line="ro0"):
    """The scissors enzyme: a round enzyme with a jaw."""
    pts = [(x, y)] + [(x + r * math.cos(mdir + open_ + k * (2 * math.pi - 2 * open_) / 20),
                       y + r * math.sin(mdir + open_ + k * (2 * math.pi - 2 * open_) / 20)) for k in range(21)]
    big = [(x, y)] + [(x + (r + 1.5) * math.cos(mdir + open_ + k * (2 * math.pi - 2 * open_) / 20),
                       y + (r + 1.5) * math.sin(mdir + open_ + k * (2 * math.pi - 2 * open_) / 20)) for k in range(21)]
    cv.poly(big, line); cv.poly(pts, body)
    cv.disc(x - r * 0.35, y - r * 0.35, r * 0.35, lit)
    ex, ey = x + r * 0.45 * math.cos(mdir - 1.6), y + r * 0.45 * math.sin(mdir - 1.6)
    cv.disc(ex, ey, 1.6, line)
    for s_ in (-1, 1):                                                  # two blade edges at the jaw
        a = mdir + s_ * open_
        cv.line(x + r * 0.4 * math.cos(a), y + r * 0.4 * math.sin(a), x + r * math.cos(a), y + r * math.sin(a), "white")


def drug(cv, x, y, ang, r=6.0):
    """A nirmatrelvir molecule: a pink hexagon ring (pink like its tablet)."""
    hexo = [(x + (r + 1.5) * math.cos(ang + k * math.pi / 3), y + (r + 1.5) * math.sin(ang + k * math.pi / 3)) for k in range(6)]
    hexa = [(x + r * math.cos(ang + k * math.pi / 3), y + r * math.sin(ang + k * math.pi / 3)) for k in range(6)]
    cv.poly(hexo, "ti1"); cv.poly(hexa, "ti3")
    cv.disc(x, y, r * 0.45, "ti4")
    cv.line(x + r * math.cos(ang), y + r * math.sin(ang), x + (r + 5) * math.cos(ang), y + (r + 5) * math.sin(ang), "ti1")


def bead(cv, x, y, col, r=BEAD):
    cv.disc(x, y, r + 1, "ro0"); cv.disc(x, y, r, col); cv.disc(x - 1, y - 1, r * 0.35, "white")


def virus(cv, x, y, r, spin):
    n = max(8, int(r * 2.2))
    for k in range(n):
        a = spin + 2 * math.pi * k / n
        cv.line(x + math.cos(a) * r, y + math.sin(a) * r, x + math.cos(a) * r * 1.5, y + math.sin(a) * r * 1.5, "sr0")
        cv.disc(x + math.cos(a) * r * 1.5, y + math.sin(a) * r * 1.5, max(1.0, r * 0.22), "fr0")
    cv.disc(x, y, r + 1, "bs1"); cv.disc(x, y, r, "bs3"); cv.disc(x - r * 0.25, y - r * 0.25, r * 0.6, "bs4")


def section(T, drug_on=False):
    cv = Canvas(W, H)
    cv.a[:] = _static()
    pts = {}
    t = T + (OFFSET if drug_on else 1.2)                            # factory clock (the chain is already started)
    tj = (OFFSET + T_DOCK[0]) if drug_on else 1e9                     # the cutting scissors jam here
    dock = [OFFSET + d for d in T_DOCK] if drug_on else [1e9, 1e9]
    # the virus's genes: a yellow strand from where the virus came in, wiggling into the ribosome
    pv = []
    for (a, b) in zip(RNA, RNA[1:]):
        for k in range(10):
            u = k / 10
            x, y = lerp(a[0], b[0], u), lerp(a[1], b[1], u)
            pv.append((x + 2.5 * math.sin(u * 6 + t * 5 + y * 0.1), y))
    pv.append(RIBO)
    for (x0, y0), (x1, y1) in zip(pv, pv[1:]):
        cv.line(x0 + 1, y0 + 1, x1 + 1, y1 + 1, "vo1"); cv.line(x0, y0, x1, y1, "vx2"); cv.line(x0 - 1, y0, x1 - 1, y1, "vx2")
    pts["rna"] = pv[14]
    if t < 2.0:                                                         # the empty virus shell that just got in
        virus(cv, 36, MEM - 2, 8, t)
    # the long chain: beads made by the ribosome, gliding along; pieces snipped off fly to the copy machine
    n_made = int(t * RATE)
    absorbed = 0
    for i in range(n_made):
        b = i / RATE
        j = i // SEG
        col = SEG_COL[j % 4]
        tc = cut_time(j)
        s = V * (t - b)
        if tc <= t and tc < tj:                                         # this piece was cut off
            u = (t - tc) / FLY
            if u >= 1:
                if i % SEG == 0:
                    absorbed += 1
                continue
            x0, y0 = on_chain(V * (tc - b))
            k = i % SEG
            ang = j * 2 * math.pi / 6
            x1, y1 = COPIER[0] + 22 * math.cos(ang) + 4 * (k - 1), COPIER[1] + 22 * math.sin(ang)
            e = ease(u)
            x = lerp(x0, x1, e) + 8 * math.sin(math.pi * e) * math.cos(j)
            y = lerp(y0, y1, e) - 14 * math.sin(math.pi * e)
            bead(cv, x, y, col, BEAD - 1.0 * e)
            if j == 0 and k == 1:
                pts["piece"] = (x, y)
            continue
        if s > TOTAL:                                                   # the uncut chain piles up at the end
            over = s - TOTAL
            x, y = CHAIN[-1]
            x += 10 * math.sin(over * 0.21) - over * 0.12; y += 8 * math.cos(over * 0.17) - over * 0.05
        else:
            x, y = on_chain(s)
        bead(cv, x, y, col)
        if i == n_made - 9:
            pts["chain"] = (x, y)
        if drug_on and tc >= tj and "uncut" not in pts:                # the front of the uncut chain
            pts["uncut"] = (x, y)
    # links between neighbouring beads still on the chain (draw a thin tether so it reads as ONE chain)
    # (the beads overlap enough at this speed; no extra lines needed)
    # the ribosome (reads the genes, builds the chain)
    rx, ry = RIBO
    cv.disc(rx - 2, ry - 10, 15, "ro0"); cv.disc(rx - 2, ry - 10, 14, "gl0"); cv.disc(rx - 6, ry - 14, 5, "gl1")
    cv.disc(rx + 2, ry + 9, 11, "ro0"); cv.disc(rx + 2, ry + 9, 10, "gl0"); cv.disc(rx - 1, ry + 6, 4, "gl1")
    pts["ribo"] = (rx, ry - 10)
    # the copy machine: assembled from the pieces; spins while it works, stalls grey without new pieces
    n_parts = min(6, absorbed)
    stall = ease((t - (tj + FLY + 0.6)) / 1.2)
    if n_parts > 0:
        cx, cy = COPIER
        spin = t * 2.2 * (1 - stall)
        for k in range(n_parts):
            a = spin + 2 * math.pi * k / 6
            col = SEG_COL[k % 4] if stall < 0.5 else ("bs2" if k % 2 else "bs3")
            cv.disc(cx + 22 * math.cos(a), cy + 22 * math.sin(a), 12, "ro0")
            cv.disc(cx + 22 * math.cos(a), cy + 22 * math.sin(a), 11, col)
            cv.disc(cx + 22 * math.cos(a) - 3, cy + 22 * math.sin(a) - 3, 3.5, "white" if stall < 0.5 else "bs4")
        cv.disc(cx, cy, 10, "ro0"); cv.disc(cx, cy, 9, "vx2" if stall < 0.5 else "bs2")
        if n_parts >= 4 and stall < 0.5 and int(t * 8) % 2:
            for k in range(12):
                a = 2 * math.pi * k / 12 + t
                cv.rect(cx + 42 * math.cos(a), cy + 42 * math.sin(a), cx + 42 * math.cos(a) + 2, cy + 42 * math.sin(a) + 2, "white")
        pts["copier"] = (cx, cy - 36)
    # new viruses: printed by the working machine, carried up and out through the membrane
    t_on = cut_time(3) + FLY                                            # machine working
    for k in range(40):
        tb = t_on + 0.15 + k * 0.42
        if tb > t or tb > tj + FLY + 0.6:
            continue
        u = (t - tb) / 1.9
        if u >= 1:
            continue
        rnd = random.Random(90 + k)
        ex = rnd.uniform(150, 255)
        e = ease(u)
        x = lerp(COPIER[0], ex, e) + 10 * math.sin(e * 5 + k)
        y = lerp(COPIER[1], MEM - 30, e)
        virus(cv, x, y, 3 + 5 * min(1, u * 2), t * 2 + k)
        if 0.25 < u < 0.7 and "newvirus" not in pts:
            pts["newvirus"] = (x, y)
    # the scissors (main protease)
    for k, sc in enumerate(SCIS):
        bx, by = sc["body"]
        bx += 2 * math.sin(t * 2 + k); by += 1.5 * math.cos(t * 1.7 + k) if sc["at"] is None else 0
        jam = t >= dock[k]
        if jam:
            open_ = 0.12 + 0.43 * max(0.0, 1 - (t - dock[k]) / 0.2)
            body, lit = "bs3", "bs4"
        else:
            open_ = 0.55
            if sc["at"] is not None:                                    # chomp as each piece is cut
                for j in range(20):
                    d = t - cut_time(j)
                    if 0 <= d < 0.14:
                        open_ = 0.08
            body, lit = "mu1", "mu2"
        if jam:
            mx, my = bx + 7 * math.cos(sc["mouth"]), by + 7 * math.sin(sc["mouth"])
            drug(cv, mx, my, sc["mouth"], 7.0)
        pacman(cv, bx, by, 19, sc["mouth"], open_, body, lit)
        if jam:
            mx, my = bx + 14 * math.cos(sc["mouth"]), by + 14 * math.sin(sc["mouth"])
            drug(cv, mx, my, sc["mouth"], 7.0)
            if t - dock[k] < 0.35:
                for q in range(10):
                    a = 2 * math.pi * q / 10
                    rr = 22 + 40 * (t - dock[k])
                    cv.px(bx + rr * math.cos(a), by + rr * math.sin(a), "white")
        if k == 0:
            pts["scissors"] = (bx, by - 16)
            pts["block"] = (bx, by - 16)
    # the medicine: pink molecules drifting in from the blood, two homing on the scissors
    if drug_on:
        for j in range(12):
            t0 = OFFSET + 0.25 + j * 0.12
            if t < t0:
                continue
            rnd = random.Random(140 + j)
            sx, sy = (-12, rnd.uniform(200, 460)) if j % 2 else (rnd.uniform(0, W), H + 12)
            if j < 2:
                if t >= dock[j]:
                    continue
                sc = SCIS[j]
                tx, ty = sc["body"][0] + 14 * math.cos(sc["mouth"]), sc["body"][1] + 14 * math.sin(sc["mouth"])
                e = ease((t - t0) / (dock[j] - t0))
                x, y = lerp(sx, tx, e), lerp(sy, ty, e)
            else:
                e = ease((t - t0) / 2.2)
                x = lerp(sx, rnd.uniform(30, 240), e) + 4 * math.sin(t * 2 + j)
                y = lerp(sy, rnd.uniform(200, 440), e) + 3 * math.cos(t * 1.6 + j)
            drug(cv, x, y, t * 1.5 + j, 8.0)
            if j == 0:
                pts["drug"] = (x, y)
        for k, (sx, sy, tx, ty) in enumerate(((-30, 470, 150, 400), (300, 480, 236, 410))):   # immune cells move in
            e = ease((T - 4.9 - 0.2 * k) / 1.2)
            if e > 0:
                x, y = lerp(sx, tx, e), lerp(sy, ty, e)
                wob = 1.5 * math.sin(T * 6 + k)
                cv.disc(x, y, 21 + wob, "ro1"); cv.disc(x, y, 20 + wob, "bs5"); cv.disc(x - 6, y - 6, 7, "white")
                for q in range(3):
                    cv.disc(x - 4 + q * 6, y + 3 + 2 * math.sin(q * 2), 5, "vg2")
                if k == 0:
                    pts["imm"] = (x, y - 20)
        pts.setdefault("uncut", on_chain(TOTAL * 0.75))
        pts["nocopy"] = (COPIER[0], COPIER[1] - 36)
    return cv, pts


def card(T):
    """The pills: a blister strip with two pink nirmatrelvir tablets and one white ritonavir tablet."""
    cv = Canvas(W, H)
    a = cv.a
    a[:] = C["sk0"]
    d = np.hypot(XX - 135, (YY - 300) * 0.8)
    a[(d < 170) & (TH < (1 - d / 170) * 9)] = C["sky1"]
    a[(d < 110) & (TH < (1 - d / 110) * 9)] = C["sky2"]
    ang = np.arctan2(YY - 300, XX - 135) + T * 0.15
    a[(np.sin(ang * 10) > 0.8) & (d > 120) & (d < 220) & (TH < 4)] = C["sky1"]
    bob = 3 * math.sin(T * 2.2)
    x0, y0, x1, y1 = 22, 196 + bob, 248, 352 + bob                  # the foil strip
    cv.rect(x0 - 2, y0 - 2, x1 + 2, y1 + 2, "steel_dark")
    cv.rect(x0, y0, x1, y1, "grey")
    cv.a[int(y0):int(y1), x0:x1][(TH[int(y0):int(y1), x0:x1] < 3)] = C["bs4"]
    for yy in range(int(y0) + 8, int(y1), 16):
        cv.line(x0 + 4, yy, x1 - 4, yy, "cc2")
    pk = [(82, 240 + bob), (82, 312 + bob)]
    wt = (190, 276 + bob)

    def tablet(x, y, col, hi, sh, rx=38, ry=22):
        cv.disc(x + 2, y + 3, 1, "sk0")
        for o, cc in ((3, "steel_dark"), (1.5, sh), (0, col)):
            m = ((XX - x) / (rx + o)) ** 2 + ((YY - y) / (ry + o)) ** 2 < 1
            cv.a[m] = C[cc]
        m = ((XX - x + 6) / (rx * 0.55)) ** 2 + ((YY - y + 5) / (ry * 0.4)) ** 2 < 1
        cv.a[m & (TH < 9)] = C[hi]
        cv.line(x - rx * 0.5, y + 1, x + rx * 0.5, y + 1, sh)           # score line
    for x, y in pk:
        tablet(x, y, "ti3", "ti4", "ti2")
    tablet(*wt, "bs5", "white", "bs4", 34, 20)
    for k in range(5):                                                  # twinkles
        ph = (T * 1.3 + k * 0.29) % 1.0
        if ph < 0.4:
            sx, sy = (70, 250, 205, 120, 160)[k], (215, 395, 280, 330, 230)[k]
            r = 1 + int(5 * math.sin(ph / 0.4 * math.pi))
            cv.rect(sx - r, sy, sx + r + 1, sy + 1, "white"); cv.rect(sx, sy - r, sx + 1, sy + r + 1, "white")
    return cv, {"pink": (pk[0][0], pk[0][1] - 22), "white": (wt[0], wt[1] + 20), "pack": (226, y0)}


if __name__ == "__main__":
    from PIL import Image
    from px import RGB
    ims = [RGB[section(t)[0].a] for t in (0.5, 1.8, 3.0, 4.2, 5.5)] + [RGB[section(t, True)[0].a] for t in (0.5, 2.0, 2.8, 4.0, 5.8)]
    ims.append(RGB[card(1.0)[0].a])
    Image.fromarray(np.hstack(ims)).save("/tmp/claude-0/s/443469016594/scratchpad/cure.png")
