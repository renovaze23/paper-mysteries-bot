"""px.py - a tiny 8-bit renderer: a 180x320 indexed canvas, a fixed 16-colour palette, hard-edged
primitives, ordered dithering and a 5x7 pixel font. Frames are upscaled x6 with nearest-neighbour to
1080x1920, so every pixel stays square and sharp.
"""
import math
import numpy as np
from PIL import Image

W, H, SCALE = 180, 320, 6

# The channel palette. Index -> name -> RGB.
_PAL = [
    ("ink", 0x15121E), ("navy", 0x1D2B4F), ("sea_dark", 0x1F4466), ("sea", 0x2E6C8C),
    ("sea_light", 0x63A6BE), ("foam", 0xE2F1F0), ("sky_dark", 0x4A5266), ("sky", 0x7D879B),
    ("sky_light", 0xB4BCCB), ("steel_dark", 0x383C48), ("steel", 0x6B707E), ("green", 0x3F7A4E),
    ("green_light", 0x79B06F), ("land", 0x263D2C), ("red", 0xD83B3B), ("yellow", 0xF2C14E),
    # v2 ramps (dark -> light) for the 270x480 look
    ("sky0", 0x0E0F1A), ("sky1", 0x262B3D), ("sky2", 0x3D4458), ("sky3", 0x5C6478), ("sky4", 0x8C94A6),
    ("sea0", 0x0F2238), ("sea1", 0x18385A), ("sea2", 0x245A7E), ("sea3", 0x3B84A3), ("sea4", 0x7CBDD0),
    ("st0", 0x1C1E26), ("st1", 0x33363F), ("st2", 0x545864), ("st3", 0x7E8391), ("st4", 0xB9BDC8),
    ("gr0", 0x1C3324), ("gr1", 0x2F5A3A), ("gr2", 0x4A8552), ("gr3", 0x7FB874),
    ("rd0", 0x3A3A42), ("rd1", 0x5F5F69), ("rd2", 0x8D8E98),
    ("ld0", 0x141F18), ("ld1", 0x22362A), ("ld2", 0x33503B),
    ("air0", 0x5E95A8), ("air1", 0xA8DBE4), ("air2", 0xEEFBFF),
    ("vx0", 0xA8331F), ("vx1", 0xE0632C), ("vx2", 0xF7A644),
    ("grey", 0x9AA0AD), ("white", 0xF4F4EC), ("spark", 0xF9E27A),
    # v3: hue-shifted ramps (shadows lean cool/purple, lights lean warm) for the reference-quality pass
    ("sk0", 0x121126), ("sk1", 0x201F45), ("sk2", 0x34356A), ("sk3", 0x50538C), ("sk4", 0x7E81B4), ("sk5", 0xB0B0D6),
    ("gl0", 0x8C4A6A), ("gl1", 0xD07560), ("gl2", 0xF4AE6C), ("gl3", 0xFFE0A0),
    ("cl0", 0x17162F), ("cl1", 0x272649), ("cl2", 0x403F6E), ("cl3", 0x6C6B9E),
    ("se0", 0x061C2A), ("se1", 0x0A3449), ("se2", 0x0F5670), ("se3", 0x18808F), ("se4", 0x3FB4B4), ("se5", 0x9BE6D6),
    ("lf0", 0x0B1F17), ("lf1", 0x143A26), ("lf2", 0x1F5E35), ("lf3", 0x358845), ("lf4", 0x72B957),
    ("rk0", 0x221D2C), ("rk1", 0x3F3749), ("rk2", 0x635A70), ("rk3", 0x948AA0),
    ("bs0", 0x111119), ("bs1", 0x2A2C3C), ("bs2", 0x4A4F66), ("bs3", 0x777F98), ("bs4", 0xB4BCD3), ("bs5", 0xE6ECF7),
    ("bg0", 0x0E2A1C), ("bg1", 0x1B5332), ("bg2", 0x2B7D44), ("bg3", 0x55AE5E), ("bg4", 0x9EDB85),
    ("ro0", 0x25252F), ("ro1", 0x43434F), ("ro2", 0x686879), ("ro3", 0x9596A8), ("ln", 0xF6C945),
    ("cc0", 0x47444F), ("cc1", 0x706D79), ("cc2", 0x9D99A3), ("cc3", 0xCBC6CC),
    ("ai0", 0x5EA9DE), ("ai1", 0x9FD6FA), ("ai2", 0xEAF8FF),
    ("vo0", 0x7A1A2C), ("vo1", 0xC8392F), ("vo2", 0xF0782C), ("vo3", 0xFFC24A), ("vo4", 0xFFF0A8),
    ("fr0", 0xE8453C), ("fr1", 0xFF8A70),
    # blueprint and sepia film (extended cut)
    ("bp0", 0x14305E), ("bp1", 0x1E4583), ("bp2", 0x3565A8), ("bp3", 0xD8E6F7),
    ("sp0", 0x2B1D14), ("sp1", 0x5A3E28), ("sp2", 0x8D6A45), ("sp3", 0xC49E6E), ("sp4", 0xEAD3A8),
    # rust and funnel buff (Titanic)
    ("ru0", 0x3B1A12), ("ru1", 0x6E2F1A), ("ru2", 0xA4522A), ("ru3", 0xD98A4A),
    ("bf0", 0x7A5426), ("bf1", 0xC98F3E), ("bf2", 0xF0BE62),
    # body tissue and mucus (Pixel Inside)
    ("ti0", 0x3A0F2A), ("ti1", 0x6E1F3F), ("ti2", 0xA8345A), ("ti3", 0xE06A7F), ("ti4", 0xFFB3B8),
    ("mu0", 0x7E8A3A), ("mu1", 0xC2CC6C), ("mu2", 0xE8EDA6),
    # warm skin and a hoodie (Pixel Inside's people)
    ("sn0", 0x3A1C1A), ("sn1", 0x77392C), ("sn2", 0xB0654A), ("sn3", 0xDE9670), ("sn4", 0xF6BE96), ("sn5", 0xFFE0C4),
    ("hd0", 0x1B3236), ("hd1", 0x2C5452), ("hd2", 0x437E72), ("hd3", 0x6FB096),
    # post-impressionist brush colours: cobalt/prussian blues, ochres, viridian greens
    ("vg0", 0x0F1E3D), ("vg1", 0x1F3F86), ("vg2", 0x3466B0), ("vg3", 0x6E9AD0), ("vg4", 0xA9C8E8),
    ("og0", 0x9C6A1E), ("og1", 0xD4A23A), ("og2", 0xF0D070),
    ("gn0", 0x3E6B4E), ("gn1", 0x79A37A), ("gn2", 0xB8D09A),
    # realistic people and rooms (Pixel Inside): muted skin, beige walls, a red for sore noses
    ("pk0", 0x3E2622), ("pk1", 0x7A4B3E), ("pk2", 0xB07A62), ("pk3", 0xD8A385), ("pk4", 0xF0CBAE), ("pk5", 0xFFE6D2), ("cs0", 0x3A2838), ("cs1", 0x6A4A5A), ("cs2", 0x96707A),
    # Pixel Inside, flu hook: 20 colours sampled from the reference photo (k-means)
    ("ph00", 0x0F0C08), ("ph01", 0x312012), ("ph02", 0x573A21), ("ph03", 0x764422), ("ph04", 0x745D43),
    ("ph05", 0x865A3C), ("ph06", 0x85745D), ("ph07", 0x98765D), ("ph08", 0x6E888C), ("ph09", 0x91826E),
    ("ph10", 0x9A8E7D), ("ph11", 0xA49888), ("ph12", 0xB49783), ("ph13", 0xABA093), ("ph14", 0xB4AA9E),
    ("ph15", 0xCDAF9C), ("ph16", 0xBEB5AB), ("ph17", 0xC9C0BA), ("ph18", 0xD2CBC7), ("ph19", 0xD9D3CF),
    ("wl0", 0x8F8572), ("wl1", 0xB5AA94), ("wl2", 0xD2C8B2), ("wl3", 0xE6DECB), ("hd4", 0xA9D2BF),
    ("sr0", 0x7A2E2E), ("sr1", 0xB5493F), ("sr2", 0xD9725F), ("sr3", 0xEFA08A),
]
C = {n: i for i, (n, _) in enumerate(_PAL)}
RGB = np.array([[(v >> 16) & 255, (v >> 8) & 255, v & 255] for _, v in _PAL], np.uint8)
# v3 art pass: the older ramp names now show the hue-shifted v3 colours, so every shot picks them up
_V3 = {"sky0": "sk0", "sky1": "sk1", "sky2": "sk2", "sky3": "sk3", "sky4": "sk4",
       "sea0": "se0", "sea1": "se1", "sea2": "se2", "sea3": "se3", "sea4": "se4",
       "st0": "bs0", "st1": "bs1", "st2": "bs2", "st3": "bs3", "st4": "bs4",
       "gr0": "bg0", "gr1": "bg1", "gr2": "bg2", "gr3": "bg3",
       "rd0": "ro0", "rd1": "ro1", "rd2": "ro2", "ld0": "lf0", "ld1": "lf1", "ld2": "lf2",
       "air0": "ai0", "air1": "ai1", "air2": "ai2", "vx0": "vo1", "vx1": "vo2", "vx2": "vo3", "yellow": "ln"}
for _a, _b in _V3.items():
    RGB[C[_a]] = RGB[C[_b]]

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]])

# ------------------------------------------------------------------ font
_G = {
 'A': "01110 10001 10001 11111 10001 10001 10001", 'B': "11110 10001 10001 11110 10001 10001 11110",
 'C': "01110 10001 10000 10000 10000 10001 01110", 'D': "11110 10001 10001 10001 10001 10001 11110",
 'E': "11111 10000 10000 11110 10000 10000 11111", 'F': "11111 10000 10000 11110 10000 10000 10000",
 'G': "01110 10001 10000 10111 10001 10001 01111", 'H': "10001 10001 10001 11111 10001 10001 10001",
 'I': "01110 00100 00100 00100 00100 00100 01110", 'J': "00111 00010 00010 00010 00010 10010 01100",
 'K': "10001 10010 10100 11000 10100 10010 10001", 'L': "10000 10000 10000 10000 10000 10000 11111",
 'M': "10001 11011 10101 10101 10001 10001 10001", 'N': "10001 10001 11001 10101 10011 10001 10001",
 'O': "01110 10001 10001 10001 10001 10001 01110", 'P': "11110 10001 10001 11110 10000 10000 10000",
 'Q': "01110 10001 10001 10001 10101 10010 01101", 'R': "11110 10001 10001 11110 10100 10010 10001",
 'S': "01111 10000 10000 01110 00001 00001 11110", 'T': "11111 00100 00100 00100 00100 00100 00100",
 'U': "10001 10001 10001 10001 10001 10001 01110", 'V': "10001 10001 10001 10001 10001 01010 00100",
 'W': "10001 10001 10001 10101 10101 10101 01010", 'X': "10001 10001 01010 00100 01010 10001 10001",
 'Y': "10001 10001 01010 00100 00100 00100 00100", 'Z': "11111 00001 00010 00100 01000 10000 11111",
 '0': "01110 10001 10011 10101 11001 10001 01110", '1': "00100 01100 00100 00100 00100 00100 01110",
 '2': "01110 10001 00001 00010 00100 01000 11111", '3': "11111 00010 00100 00010 00001 10001 01110",
 '4': "00010 00110 01010 10010 11111 00010 00010", '5': "11111 10000 11110 00001 00001 10001 01110",
 '6': "00110 01000 10000 11110 10001 10001 01110", '7': "11111 00001 00010 00100 01000 01000 01000",
 '8': "01110 10001 10001 01110 10001 10001 01110", '9': "01110 10001 10001 01111 00001 00010 01100",
 ' ': "00000 00000 00000 00000 00000 00000 00000", '.': "00000 00000 00000 00000 00000 01100 01100",
 ',': "00000 00000 00000 00000 01100 00100 01000", '!': "00100 00100 00100 00100 00100 00000 00100",
 '?': "01110 10001 00001 00010 00100 00000 00100", "'": "00100 00100 01000 00000 00000 00000 00000",
 '-': "00000 00000 00000 11111 00000 00000 00000", '°': "01100 10010 10010 01100 00000 00000 00000",
 '+': "00000 00100 00100 11111 00100 00100 00000", ':': "00000 01100 01100 00000 01100 01100 00000",
 '/': "00001 00010 00010 00100 01000 01000 10000", '%': "11000 11001 00010 00100 01000 10011 00011",
 '=': "00000 00000 11111 00000 11111 00000 00000", '$': "00100 01111 10100 01110 00101 11110 00100", '>': "01000 00100 00010 00001 00010 00100 01000",
}
FONT = {k: [[c == '1' for c in row] for row in v.split()] for k, v in _G.items()}


def text_width(s, scale=1):
    return max(0, len(s) * 6 * scale - scale)


class Canvas:
    def __init__(self, w=W, h=H, fill="ink"):
        self.w, self.h = w, h
        self.a = np.full((h, w), C[fill] if isinstance(fill, str) else fill, np.uint8)

    @staticmethod
    def _c(c):
        return C[c] if isinstance(c, str) else c

    def px(self, x, y, c):
        x, y = int(math.floor(x)), int(math.floor(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            self.a[y, x] = self._c(c)

    def rect(self, x0, y0, x1, y1, c):
        x0, x1 = max(0, int(x0)), min(self.w, int(x1))
        y0, y1 = max(0, int(y0)), min(self.h, int(y1))
        if x1 > x0 and y1 > y0:
            self.a[y0:y1, x0:x1] = self._c(c)

    def line(self, x0, y0, x1, y1, c):
        x0, y0, x1, y1 = (int(round(v)) for v in (x0, y0, x1, y1))
        dx, dy = abs(x1 - x0), -abs(y1 - y0)
        sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
        err = dx + dy
        for _ in range(4000):
            self.px(x0, y0, c)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 >= dy:
                err += dy; x0 += sx
            if e2 <= dx:
                err += dx; y0 += sy

    def poly(self, pts, c, pattern=None):
        """Scanline fill, sampling pixel centres: hard edges, no anti-aliasing.
        pattern=(c2, level 0..16) mixes a second colour with the Bayer matrix."""
        if len(pts) < 3:
            return
        ys = [p[1] for p in pts]
        y0, y1 = max(0, int(math.floor(min(ys)))), min(self.h - 1, int(math.ceil(max(ys))))
        n = len(pts)
        cc = self._c(c)
        for y in range(y0, y1 + 1):
            yc = y + 0.5
            xs = []
            for i in range(n):
                (ax, ay), (bx, by) = pts[i], pts[(i + 1) % n]
                if (ay <= yc < by) or (by <= yc < ay):
                    xs.append(ax + (yc - ay) * (bx - ax) / (by - ay))
            xs.sort()
            for k in range(0, len(xs) - 1, 2):
                xa, xb = max(0, int(math.ceil(xs[k] - 0.5))), min(self.w - 1, int(math.floor(xs[k + 1] - 0.5)))
                if xb >= xa:
                    if pattern is None:
                        self.a[y, xa:xb + 1] = cc
                    else:
                        c2, lvl = pattern
                        row = BAYER[y % 4][np.arange(xa, xb + 1) % 4] < lvl
                        self.a[y, xa:xb + 1] = np.where(row, self._c(c2), cc)

    def disc(self, cx, cy, r, c):
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                if (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r:
                    self.px(x, y, c)

    def vgrad(self, y0, y1, colors, x0=0, x1=None):
        """Vertical gradient through a list of palette colours, ordered-dithered."""
        x1 = self.w if x1 is None else x1
        segs = len(colors) - 1
        for y in range(max(0, int(y0)), min(self.h, int(y1))):
            t = (y - y0) / max(1, (y1 - y0 - 1)) * segs
            i = min(segs - 1, int(t)); f = t - i
            ca, cb = self._c(colors[i]), self._c(colors[i + 1])
            xs = np.arange(x0, x1)
            self.a[y, x0:x1] = np.where(BAYER[y % 4][xs % 4] < f * 16, cb, ca)

    def text(self, x, y, s, c, scale=1, outline=None):
        def draw(ox, oy, col):
            cx = x
            for ch in s.upper():
                g = FONT.get(ch, FONT['?'])
                for r, row in enumerate(g):
                    for q, on in enumerate(row):
                        if on:
                            self.rect(cx + q * scale + ox, y + r * scale + oy,
                                      cx + (q + 1) * scale + ox, y + (r + 1) * scale + oy, col)
                cx += 6 * scale
        if outline is not None:
            for ox, oy in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, -1), (-1, 1), (1, 1)):
                draw(ox, oy, outline)
            draw(0, 1 + scale // 2, outline)  # a drop shadow below, the 8-bit way
        draw(0, 0, c)

    def caption(self, words, hot=None, cy=0.74):
        """Captions centred on 74% of the height (the channel rule), 1-3 words, the spoken word in yellow."""
        scale, maxw = 2, self.w - 30
        lines = [list(range(len(words)))]
        if text_width(" ".join(words), scale) > maxw and len(words) > 1:   # wrap into two balanced lines
            best = min(range(1, len(words)), key=lambda k: max(text_width(" ".join(words[:k]), scale),
                                                               text_width(" ".join(words[k:]), scale)))
            lines = [list(range(best)), list(range(best, len(words)))]
        lh = 7 * scale + 4
        y = int(self.h * cy) - (len(lines) * lh - 4) // 2
        for ln in lines:
            s = " ".join(words[i] for i in ln)
            x = (self.w - text_width(s, scale)) // 2
            for i in ln:
                self.text(x, y, words[i], "yellow" if i == hot else "foam", scale, outline="ink")
                x += text_width(words[i] + " ", scale) + scale
            y += lh

    def stamp(self, x, y, s, c):
        w, h = text_width(s) + 10, 15
        self.rect(x, y, x + w, y + h, "ink")
        self.rect(x, y, x + w, y + 2, c); self.rect(x, y + h - 2, x + w, y + h, c)
        self.rect(x, y, x + 2, y + h, c); self.rect(x + w - 2, y, x + w, y + h, c)
        self.text(x + 5, y + 4, s, c)

    def save(self, path):
        img = Image.fromarray(RGB[self.a]).resize((self.w * SCALE, self.h * SCALE), Image.NEAREST)
        img.save(path)
        return img


def rot(pts, cx, cy, ang):
    ca, sa = math.cos(ang), math.sin(ang)
    return [(cx + (x - cx) * ca - (y - cy) * sa, cy + (x - cx) * sa + (y - cy) * ca) for x, y in pts]


def arrow(cv, x0, y0, x1, y1, c, head=3):
    cv.line(x0, y0, x1, y1, c)
    a = math.atan2(y1 - y0, x1 - x0)
    for s in (2.5, -2.5):
        cv.line(x1, y1, x1 - head * math.cos(a + s * 0.3), y1 - head * math.sin(a + s * 0.3), c)


def spiral(cv, cx, cy, r, turns, c, cw=True):
    steps = int(40 * turns)
    for i in range(steps):
        t = i / steps
        ang = t * turns * 2 * math.pi * (1 if cw else -1)
        rr = r * (1 - t * 0.85)
        cv.px(cx + rr * math.cos(ang), cy + rr * math.sin(ang), c)
