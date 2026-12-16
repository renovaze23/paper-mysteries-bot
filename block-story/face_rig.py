"""Parametric face for the block kid: one PNG per frame, mapped on the head front.

Every control is a float so expressions can blend smoothly between keyframes:
  open_l/open_r   eyelid opening (0 closed, 1 normal, 1.3 wide)
  look_x/look_y   pupil direction (-1..1)
  pupil           pupil size (0.6 tiny/scared .. 1.2 big)
  brow_l/brow_r   brow height (-1 low/angry .. 1 raised)
  worry_l/worry_r inner-end lift (+ worried/sad, - angry)
  smile_l/smile_r mouth corner height (-1 frown .. 1 big smile)
  mouth_open      jaw (0 closed .. 1 wide)
  mouth_round     0 wide mouth .. 1 round "O"
  mouth_w         width multiplier
  mouth_x         sideways shift of the mouth (smirk)
"""
import math
from PIL import Image, ImageDraw, ImageFilter
import random

N = 1024
SKIN_DARK = (150, 80, 60)

NEUTRAL = dict(open_l=0.9, open_r=0.9, look_x=0.0, look_y=0.0, pupil=1.0, brow_l=0.0, brow_r=0.0,
               worry_l=0.0, worry_r=0.0, smile_l=0.15, smile_r=0.15, mouth_open=0.0, mouth_round=0.0,
               mouth_w=1.0, mouth_x=0.0)

EXPR = {
    "neutral": {},
    "relaxed": dict(open_l=0.82, open_r=0.82, smile_l=0.3, smile_r=0.3),
    "curious": dict(open_l=1.05, open_r=1.0, brow_l=0.75, brow_r=0.35, worry_l=0.25, worry_r=0.1,
                    smile_l=-0.05, smile_r=0.0, mouth_open=0.12, mouth_round=0.6, mouth_w=0.8),
    "reading": dict(open_l=0.6, open_r=0.62, brow_l=-0.35, brow_r=-0.3, worry_l=-0.1, worry_r=-0.1,
                    smile_l=0.0, smile_r=0.0, look_y=-0.15),
    "confused": dict(open_l=1.0, open_r=0.8, brow_l=0.9, brow_r=-0.35, worry_l=0.3, worry_r=-0.2,
                     smile_l=-0.25, smile_r=0.05, mouth_x=-0.03, mouth_w=0.85),
    "smirk": dict(open_l=0.72, open_r=0.62, brow_l=-0.25, brow_r=0.55, worry_l=-0.25, worry_r=0.0,
                  smile_l=0.05, smile_r=0.85, mouth_x=0.03, mouth_w=0.95),
    "sneaky": dict(open_l=0.62, open_r=0.6, brow_l=-0.35, brow_r=-0.2, worry_l=-0.3, worry_r=-0.3,
                   smile_l=0.25, smile_r=0.55, mouth_w=0.9),
    "determined": dict(open_l=0.75, open_r=0.75, brow_l=-0.45, brow_r=-0.45, worry_l=-0.4, worry_r=-0.4,
                       smile_l=0.35, smile_r=0.45, mouth_w=1.05),
    "gleeful": dict(open_l=0.95, open_r=0.95, brow_l=0.7, brow_r=0.7, worry_l=0.0, worry_r=0.0,
                    smile_l=1.0, smile_r=1.0, mouth_open=0.65, mouth_round=0.0, mouth_w=1.2, pupil=1.1),
    "puzzled": dict(open_l=1.0, open_r=1.0, brow_l=0.4, brow_r=0.8, worry_l=0.35, worry_r=0.35,
                    smile_l=-0.1, smile_r=-0.1, mouth_open=0.08, mouth_w=0.75, look_y=-0.7),
    "shocked": dict(open_l=1.3, open_r=1.3, brow_l=1.0, brow_r=1.0, worry_l=0.6, worry_r=0.6,
                    smile_l=-0.35, smile_r=-0.35, mouth_open=0.9, mouth_round=0.85, mouth_w=0.8, pupil=0.62),
    "scared": dict(open_l=1.25, open_r=1.25, brow_l=0.95, brow_r=0.95, worry_l=0.85, worry_r=0.85,
                   smile_l=-0.6, smile_r=-0.6, mouth_open=0.7, mouth_round=0.3, mouth_w=1.1, pupil=0.7),
}

def expr(name, **over):
    d = dict(NEUTRAL); d.update(EXPR[name]); d.update(over); return d

def blend(a, b, t):
    return {k: (a[k] + (b[k] - a[k]) * t if isinstance(a[k], (int, float)) else a[k]) for k in a}

def P(x, z):
    return ((x + 0.5) * N, (0.5 - z) * N)

def _eye(im, sx, p):
    open_ = max(0.0, p["open_l" if sx < 0 else "open_r"])
    cx, cy = P(0.205 * sx, 0.04)
    k = 1.45
    w, h = 74 * k, 34 * k
    top = cy - h * min(open_, 1.35)                          # upper lid moves
    bot = cy + h * 0.62 * min(1.0, 0.35 + open_ * 0.65) + (h * 0.25 * max(0, open_ - 1))
    if open_ > 0.06 and bot - top > 4:
        mask = Image.new("L", (N, N), 0); md = ImageDraw.Draw(mask)
        md.chord([cx - w, top, cx + w, cy + (cy - top)], 180, 360, fill=255)
        md.chord([cx - w, cy - (bot - cy), cx + w, bot], 0, 180, fill=255)
        layer = Image.new("RGBA", (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
        d.ellipse([cx - w, top - 4, cx + w, bot + 4], fill=(246, 240, 234, 255))
        px = cx + p["look_x"] * w * 0.45 * sx ** 0 ; py = cy - p["look_y"] * h * 0.5
        ir = 30 * k
        iris = p.get("iris", (70, 110, 70)); irr = tuple(int(c * 0.72) for c in iris)
        d.ellipse([px - ir, py - ir * 1.05, px + ir, py + ir * 0.95], fill=iris + (255,))
        d.ellipse([px - ir * 0.73, py - ir * 0.8, px + ir * 0.73, py + ir * 0.66], outline=irr + (255,), width=6)
        pr = 15 * k * p["pupil"]
        d.ellipse([px - pr, py - pr * 1.1, px + pr, py + pr * 0.9], fill=(18, 18, 20, 255))
        d.ellipse([px + 4 * k, py - 20 * k, px + 16 * k, py - 8 * k], fill=(255, 255, 255, 235))
        # shadow of the upper lid on the eyeball
        sh = Image.new("RGBA", (N, N), (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
        sd.ellipse([cx - w, top - 30, cx + w, top + 22], fill=(60, 40, 35, 90))
        layer.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)))
        im.paste(layer, (0, 0), Image.composite(layer, Image.new("RGBA", (N, N)), mask).split()[3])
    d = ImageDraw.Draw(im)
    if open_ <= 0.06 or bot - top <= 4:                      # closed: lash line
        d.arc([cx - w, cy - h * 0.5, cx + w, cy + h * 0.5], 10, 170, fill=(45, 28, 22, 255), width=14)
    else:
        d.arc([cx - w - 6, top - 8, cx + w + 6, cy + (cy - top) + 6], 195, 345, fill=(45, 28, 22, 255), width=17)
        d.arc([cx - w, cy - (bot - cy), cx + w, bot], 30, 150, fill=(170, 110, 90, 170), width=7)
        if open_ < 0.8:                                       # heavy lid crease
            d.arc([cx - w, top - 26, cx + w, cy + (cy - top) - 10], 205, 335, fill=(170, 100, 80, 120), width=6)

def _brow(d, sx, p):
    lift = p["brow_l" if sx < 0 else "brow_r"]; worry = p["worry_l" if sx < 0 else "worry_r"]
    bx, by = P(0.205 * sx, 0.215 + 0.06 * lift)
    inner = bx - 112 * sx; outer = bx + 100 * sx
    di = -worry * 55                     # inner end up when worried
    do = worry * 10
    d.polygon([(inner, by + 8 + di), (outer, by - 20 + do), (outer - 4 * sx, by + 12 + do), (inner + 2 * sx, by + 34 + di)],
              fill=p.get("brow_c", (150, 66, 30)) + (255,))

def _mouth(im, p):
    d = ImageDraw.Draw(im)
    mo = p["mouth_open"]; rd = p["mouth_round"]; wmul = p["mouth_w"] * (1 - 0.35 * rd)
    cx, cy = P(p["mouth_x"], -0.25)
    half = 0.165 * N * wmul
    yl = cy - p["smile_l"] * 62; yr = cy - p["smile_r"] * 62
    mid_drop = (p["smile_l"] + p["smile_r"]) * 20
    lx, rx = cx - half, cx + half
    if mo < 0.05:
        pts = []
        for i in range(21):
            t = i / 20; x = lx + (rx - lx) * t
            base = yl + (yr - yl) * t
            y = base + mid_drop * math.sin(math.pi * t)
            pts.append((x, y))
        d.line(pts, fill=(120, 55, 50, 255), width=16, joint="curve")
        lx2, ly2 = P(p["mouth_x"], -0.31)
        d.arc([lx2 - 70, ly2 - 20 + mid_drop * 0.3, lx2 + 70, ly2 + 14 + mid_drop * 0.3], 20, 160, fill=(190, 120, 100, 110), width=8)
        return
    # open mouth: outline polygon (upper lip line + jaw curve)
    jaw = mo * 120 * (1 + 0.3 * rd)
    up, lo = [], []
    for i in range(25):
        t = i / 24; x = lx + (rx - lx) * t
        base = yl + (yr - yl) * t
        e = math.sin(math.pi * t)
        up.append((x, base + mid_drop * e * 0.6 - jaw * 0.12 * e))
        lo.append((x, base + mid_drop * e + jaw * e ** (0.8 - 0.4 * rd)))
    poly = up + lo[::-1]
    d.polygon(poly, fill=(70, 22, 26, 255))
    # teeth (upper) + tongue
    if mo > 0.15:
        tm = Image.new("L", (N, N), 0); ImageDraw.Draw(tm).polygon(poly, fill=255)
        tl = Image.new("RGBA", (N, N), (0, 0, 0, 0)); td = ImageDraw.Draw(tl)
        top = min(y for _, y in up)
        td.rectangle([lx + 20, top - 10, rx - 20, top + 22 + 10 * (1 - rd)], fill=(245, 242, 236, 255))
        bottom = max(y for _, y in lo)
        td.ellipse([cx - half * 0.55, bottom - jaw * 0.45, cx + half * 0.55, bottom + 30], fill=(200, 90, 95, 255))
        im.paste(tl, (0, 0), Image.composite(tl, Image.new("RGBA", (N, N)), tm).split()[3])
    d.line(up, fill=(120, 55, 50, 255), width=12, joint="curve")
    d.line(lo, fill=(150, 75, 68, 255), width=10, joint="curve")

def draw(p, path=None):
    im = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    soft = Image.new("RGBA", (N, N), (0, 0, 0, 0)); sd = ImageDraw.Draw(soft)
    x, y = P(0.035, -0.06); sd.ellipse([x - 28, y - 70, x + 18, y + 22], fill=SKIN_DARK + (30,))
    im.alpha_composite(soft.filter(ImageFilter.GaussianBlur(14)))
    for sx in (-1, 1):
        _eye(im, sx, p)
    d = ImageDraw.Draw(im)
    for sx in (-1, 1):
        _brow(d, sx, p)
    nx, ny = P(0.0, -0.10)
    d.arc([nx - 40, ny - 30, nx + 40, ny + 22], 20, 160, fill=(170, 100, 80, 160), width=8)
    rnd = random.Random(3)
    for _ in range(18 if p.get("freckles", True) else 0):
        fx = rnd.uniform(-0.16, 0.16); fz = rnd.uniform(-0.08, 0.0)
        x, y = P(fx, fz); r = rnd.uniform(4, 7)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(185, 110, 75, 110))
    _mouth(im, p)
    if path: im.save(path)
    return im

if __name__ == "__main__":
    names = list(EXPR)
    cols = 4; rows = (len(names) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * 300, rows * 330), (230, 205, 180))
    d = ImageDraw.Draw(sheet)
    for i, n in enumerate(names):
        f = draw(expr(n)).resize((280, 280))
        x, y = (i % cols) * 300 + 10, (i // cols) * 330 + 10
        sheet.paste((248, 214, 186), [x, y, x + 280, y + 280])
        sheet.paste(f, (x, y), f)
        d.text((x + 10, y + 290), n, fill=(0, 0, 0))
    sheet.save("/tmp/claude-0/s/443469016594/scratchpad/expr.png")
