"""Redraw a reference photo as clean pixel art (cel-shaded, not a photo filter).

The photo is only a guide for proportions. Each pixel is sorted into a
material (hair, skin, lips, cloth, plastic, blue). Light is then smoothed
hard and cut into a few flat shade bands per material, small specks are
cleaned away, and dark outlines are drawn where materials meet.

python3 toon.py src.png out.png [--scale 2]
"""
import sys, argparse
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, __file__.rsplit("/", 2)[0] + "/pixel-disasters")
import px
from photo2pixel import to_lab

# material -> ramp, dark to light (palette names)
RAMPS = {
    "hair":  ["ph00", "ph01", "ph02", "ph04"],
    "skin":  ["pk1", "pk2", "pk3", "pk4", "pk5"],
    "lips":  ["sr0", "sr1", "sr2"],
    "cloth": ["ph08", "ph11", "ph14", "ph17", "ph19"],
    "blue":  ["vg1", "vg2", "vg3"],
}
OUTLINE = {"hair": "ph00", "skin": "pk0", "lips": "pk0", "cloth": "ph06", "blue": "vg0"}


def blur(a, r):
    n = max(1, int(r * 3))
    k = np.exp(-0.5 * (np.arange(-n, n + 1) / max(r, 1e-3)) ** 2); k /= k.sum()
    a = np.pad(a.astype(float), n, mode="edge")
    a = sum(k[i] * a[:, i:i + a.shape[1] - 2 * n] for i in range(2 * n + 1))
    return sum(k[i] * a[i:i + a.shape[0] - 2 * n] for i in range(2 * n + 1))


def mode_filter(lab, k=3, it=2):
    """Majority vote per pixel: removes specks, keeps edges."""
    for _ in range(it):
        n = lab.max() + 1
        votes = np.stack([blur((lab == i).astype(float), k * 0.5) for i in range(n)])
        lab = votes.argmax(0)
    return lab


def run(src, out, scale=1):
    im = Image.open(src).convert("RGB")
    W, H = im.size
    w, h = W // scale, H // scale
    rgb = np.asarray(im.resize((w, h), Image.LANCZOS)).astype(float)
    lab = to_lab(rgb)
    L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
    Ls, As, Bs = (blur(c, 1.2 / scale) for c in (L, A, B))
    chroma = np.hypot(As, Bs)

    mats = list(RAMPS)
    m = np.full((h, w), mats.index("cloth"))
    m[(chroma > 14) & (Ls < 82)] = mats.index("skin")
    m[(As > 16) & (As > Bs * 0.9) & (Ls < 70)] = mats.index("lips")
    m[(Ls < 30) | ((Ls < 42) & (chroma < 14))] = mats.index("hair")
    m[(Bs < -6)] = mats.index("blue")
    m = mode_filter(m, k=3 if scale == 1 else 2, it=3)

    # light: smooth heavily inside each material so bands are clean shapes
    Lsm = blur(L, 2.2 / scale)
    out_idx = np.zeros((h, w), np.uint8)
    band_map = np.zeros((h, w), int)
    for i, name in enumerate(mats):
        sel = m == i
        if not sel.any():
            continue
        ramp = RAMPS[name]
        v = Lsm[sel]
        lo, hi = np.percentile(v, [4, 97])
        t = np.clip((Lsm - lo) / max(hi - lo, 1), 0, 0.999)
        band = (t * len(ramp)).astype(int)
        band_map[sel] = band[sel] + i * 10
    band_map = mode_filter(band_map, k=3 if scale == 1 else 2, it=2)
    for i, name in enumerate(mats):
        ramp = RAMPS[name]
        for b, cname in enumerate(ramp):
            out_idx[band_map == i * 10 + b] = px.C[cname]

    # outlines where materials meet (draw on the darker side)
    mat_of = band_map // 10
    edge = np.zeros((h, w), bool)
    for dy, dx in ((0, 1), (1, 0)):
        a = mat_of[: h - dy, : w - dx]
        b = mat_of[dy:, dx:]
        diff = a != b
        La = Lsm[: h - dy, : w - dx]
        Lb = Lsm[dy:, dx:]
        ea = diff & (La <= Lb)
        eb = diff & (Lb < La)
        edge[: h - dy, : w - dx] |= ea
        edge[dy:, dx:] |= eb
    for i, name in enumerate(mats):
        out_idx[edge & (mat_of == i)] = px.C[OUTLINE[name]]

    pal = np.array(px.RGB, np.uint8)
    img = Image.fromarray(pal[out_idx])
    img = img.resize((W * 4, H * 4), Image.NEAREST)
    img.save(out)
    np.save(out.rsplit(".", 1)[0] + "_idx.npy", out_idx)
    print("saved", out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("out")
    ap.add_argument("--scale", type=int, default=1)
    a = ap.parse_args()
    run(a.src, a.out, a.scale)
