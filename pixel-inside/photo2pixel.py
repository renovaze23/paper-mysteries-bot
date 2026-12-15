"""photo2pixel.py - turn a real (free-licensed) reference photo into Pixel Inside pixel art.

    python3 photo2pixel.py in.jpg out.png [--focus x,y] [--zoom z] [--colors sp,pk,ru,...]

Steps: crop to 9:16 around a focus point -> downscale to 270x480 with area averaging -> a light
edge-preserving smoothing (so skin, hair and cloth become clean clusters, like hand-placed pixels) ->
map every pixel to the nearest colour of a sub-palette of the channel palette (in a perceptual space),
with the same 4x4 ordered dither the rest of the films use -> a dark outline where the image has a strong edge.
The result is an indexed Canvas, so it can be animated and labelled like any other shot.
"""
import sys, os, argparse
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "pixel-disasters"))
from px import Canvas, C, RGB, BAYER, _PAL  # noqa: E402

W, H = 270, 480
DEFAULT_FAMILIES = ["pk", "sn", "sr", "ru", "og", "wl", "sk", "gl", "hd", "bs", "vg", "cs", "ti"]


def to_lab(rgb):
    """sRGB (0..255) -> CIE Lab, vectorised."""
    c = rgb.astype(float) / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    L = 116 * f[..., 1] - 16
    a = 500 * (f[..., 0] - f[..., 1])
    b = 200 * (f[..., 1] - f[..., 2])
    return np.stack([L, a, b], -1)


def crop_916(im, focus=(0.5, 0.45), zoom=1.0):
    w, h = im.size
    th = h / zoom
    tw = th * 9 / 16
    if tw > w / zoom:
        tw = w / zoom; th = tw * 16 / 9
    cx, cy = focus[0] * w, focus[1] * h
    x0 = min(max(0, cx - tw / 2), w - tw); y0 = min(max(0, cy - th / 2), h - th)
    return im.crop((int(x0), int(y0), int(x0 + tw), int(y0 + th)))


def convert(path, focus=(0.5, 0.45), zoom=1.0, families=None, dither=0.55, outline=0.20, contrast=1.08):
    im = Image.open(path).convert("RGB")
    im = crop_916(im, focus, zoom)
    # downscale in two steps (area average), then an edge-preserving clean-up
    im = im.resize((W * 2, H * 2), Image.LANCZOS).resize((W, H), Image.BOX)
    im = im.filter(ImageFilter.ModeFilter(3)) if False else im.filter(ImageFilter.MedianFilter(3))
    a = np.asarray(im).astype(float)
    a = np.clip((a - 128) * contrast + 128, 0, 255)
    # the sub-palette
    fam = families or DEFAULT_FAMILIES
    names = [n for n, _ in _PAL if n[:2] in fam]
    idx = np.array([C[n] for n in names], np.uint8)
    pal = RGB[idx].astype(float)
    pal_lab = to_lab(pal)
    lab = to_lab(a)
    # ordered dither: nudge lightness by the Bayer threshold before choosing the nearest colour
    th = (BAYER[np.arange(H)[:, None] % 4, np.arange(W)[None, :] % 4] + 0.5) / 16.0 - 0.5
    lab_d = lab.copy(); lab_d[..., 0] += th * dither * 18
    d = ((lab_d[:, :, None, :] - pal_lab[None, None, :, :]) ** 2 * np.array([1.0, 1.3, 1.3])).sum(-1)
    pick = idx[np.argmin(d, axis=2)]
    cv = Canvas(W, H)
    cv.a[:] = pick
    # outlines on strong edges (dark side of the edge only)
    Lm = lab[..., 0]
    gx = np.zeros_like(Lm); gy = np.zeros_like(Lm)
    gx[:, 1:-1] = Lm[:, 2:] - Lm[:, :-2]; gy[1:-1] = Lm[2:] - Lm[:-2]
    g = np.hypot(gx, gy) / 100
    darker = Lm < (np.roll(Lm, 1, 0) + np.roll(Lm, -1, 0) + np.roll(Lm, 1, 1) + np.roll(Lm, -1, 1)) / 4
    edge = (g > outline) & darker
    dark_ix = idx[np.argmin(pal_lab[:, 0])]
    cv.a[edge & (Lm < 45)] = dark_ix
    return cv


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("out")
    ap.add_argument("--focus", default="0.5,0.45"); ap.add_argument("--zoom", type=float, default=1.0)
    ap.add_argument("--dither", type=float, default=0.55); ap.add_argument("--outline", type=float, default=0.20)
    ap.add_argument("--colors", default=",".join(DEFAULT_FAMILIES))
    a = ap.parse_args()
    fx, fy = (float(v) for v in a.focus.split(","))
    cv = convert(a.src, (fx, fy), a.zoom, a.colors.split(","), a.dither, a.outline)
    Image.fromarray(RGB[cv.a]).resize((W * 4, H * 4), Image.NEAREST).save(a.out)
    print("saved", a.out)
