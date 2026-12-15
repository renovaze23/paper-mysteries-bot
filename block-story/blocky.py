"""Block Story renderer v3: smooth blocky 3D (game-style), native 1080x1920.

- Faces, sign text and hoodie details are textures mapped onto the box faces in the
  shader, so they sit exactly on the geometry and follow its rotation and lighting.
- Bounding boxes + active-ray compaction keep the ray-marcher fast enough.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

F32 = np.float32
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf"

# ---------------------------------------------------------------- SDF helpers
def rbox(p, c, b, r=0.06):
    q = np.abs(p - np.asarray(c, F32)) - (np.asarray(b, F32) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r

def rot(p, c, yaw=0.0, pitch=0.0, roll=0.0):
    """Rotate points p about centre c (inverse transform of the object)."""
    d = p - np.asarray(c, F32)
    if yaw:
        ca, sa = np.cos(yaw), np.sin(yaw)
        d = np.stack([ca*d[..., 0] + sa*d[..., 2], d[..., 1], -sa*d[..., 0] + ca*d[..., 2]], -1)
    if pitch:
        ca, sa = np.cos(pitch), np.sin(pitch)
        d = np.stack([d[..., 0], ca*d[..., 1] - sa*d[..., 2], sa*d[..., 1] + ca*d[..., 2]], -1)
    if roll:
        ca, sa = np.cos(roll), np.sin(roll)
        d = np.stack([ca*d[..., 0] - sa*d[..., 1], sa*d[..., 0] + ca*d[..., 1], d[..., 2]], -1)
    return d + np.asarray(c, F32)

# ---------------------------------------------------------------- materials
MAT = {1: (92, 168, 70),   # grass
       2: (250, 212, 172),  # skin
       3: (222, 104, 36),   # ginger hair
       4: (64, 128, 222),   # hoodie
       5: (52, 62, 92),     # jeans
       6: (246, 246, 246),  # sneaker
       7: (236, 222, 196),  # house wall (cream)
       8: (196, 64, 58),    # roof
       9: (86, 168, 70),    # leaves
       10: (126, 84, 52),   # wood
       11: (250, 220, 110), # sign board
       12: (170, 172, 182), # path
       13: (150, 205, 240), # glass
       14: (150, 90, 60),   # door
       15: (255, 255, 255), # cloud
       16: (90, 92, 104),   # sole
       17: (44, 96, 182),   # hoodie trim
       18: (250, 250, 250), # white trim / fence
       19: (70, 52, 40)}    # chimney / dark
PAL = np.zeros((32, 3), F32)
for k, v in MAT.items():
    PAL[k] = (np.array(v, F32) / 255) ** 2.2

# ---------------------------------------------------------------- character
HEAD_C = np.array([0, 2.36, 0], F32)
HEAD_B = [0.62, 0.58, 0.58]
TORSO_C = np.array([0, 1.32, 0], F32)
TORSO_B = [0.52, 0.46, 0.32]
POSE = dict(yaw=0.25, arm_l=-0.30, arm_r=0.30, leg_l=0.22, leg_r=-0.22)

def kid(p):
    out = []
    a = out.append
    hp = rot(p, HEAD_C, yaw=POSE["yaw"])
    a((rbox(hp, HEAD_C, HEAD_B, 0.14), 2))
    # hair: cap, back, sides, chunky fringe
    a((rbox(hp, HEAD_C + [0, 0.60, -0.04], [0.67, 0.15, 0.64], 0.10), 3))
    a((rbox(hp, HEAD_C + [0, 0.22, -0.48], [0.67, 0.40, 0.16], 0.08), 3))
    for sx in (-1, 1):
        a((rbox(hp, HEAD_C + [0.60*sx, 0.30, -0.16], [0.09, 0.28, 0.44], 0.06), 3))
    for fx, fh, rl in ((-0.36, 0.16, 0.10), (0.02, 0.20, -0.06), (0.36, 0.13, -0.12)):
        fp = rot(hp, HEAD_C + [fx, 0.48, 0.52], roll=rl)
        a((rbox(fp, HEAD_C + [fx, 0.46, 0.52], [0.22, fh, 0.10], 0.05), 3))
    a((rbox(p, [0, 1.84, 0], [0.17, 0.08, 0.17], 0.05), 2))                       # neck
    a((rbox(p, TORSO_C, TORSO_B, 0.12), 4))                                       # hoodie
    a((rbox(p, [0, 1.80, -0.20], [0.44, 0.11, 0.16], 0.09), 17))                   # hood
    a((rbox(p, [0, 0.90, 0], [0.54, 0.07, 0.34], 0.05), 17))                       # hem
    for sx, key in ((-1, "arm_l"), (1, "arm_r")):
        ap = rot(p, [0.72*sx, 1.70, 0], pitch=POSE[key])
        a((rbox(ap, [0.72*sx, 1.32, 0], [0.20, 0.40, 0.22], 0.09), 4))
        a((rbox(ap, [0.72*sx, 0.95, 0], [0.21, 0.06, 0.23], 0.04), 17))           # cuff
        a((rbox(ap, [0.72*sx, 0.79, 0], [0.16, 0.10, 0.17], 0.07), 2))            # hand
    for sx, key in ((-1, "leg_l"), (1, "leg_r")):
        lp = rot(p, [0.25*sx, 0.86, 0], pitch=POSE[key])
        a((rbox(lp, [0.25*sx, 0.50, 0], [0.22, 0.38, 0.24], 0.07), 5))
        a((rbox(lp, [0.25*sx, 0.15, 0.06], [0.24, 0.09, 0.32], 0.07), 6))
        a((rbox(lp, [0.25*sx, 0.04, 0.06], [0.25, 0.04, 0.33], 0.03), 16))
    return out

# ---------------------------------------------------------------- world
HOUSE_C = np.array([-3.4, 0, -4.2], F32)
SIGN_C = np.array([1.95, 1.62, -1.2], F32)
SIGN_B = [0.80, 0.44, 0.06]

def house(p):
    c = HOUSE_C; out = []
    a = out.append
    a((rbox(p, c + [0, 1.4, 0], [1.6, 1.4, 1.4], 0.04), 7))
    for s in (-1, 1):                                       # gable roof slabs
        rp = rot(p, c + [0.85*s, 3.25, 0], roll=0.62*s)
        a((rbox(rp, c + [0.85*s, 3.25, 0], [1.05, 0.09, 1.6], 0.04), 8))
    gp = p - (c + [0, 2.8, 0])                               # gable wall (triangle prism)
    tri = np.maximum(np.abs(gp[..., 2]) - 1.38, np.maximum(-gp[..., 1], gp[..., 1]*1.35 + np.abs(gp[..., 0]) * 1.0 - 1.45))
    a((tri, 7))
    a((rbox(p, c + [0.9, 3.6, -0.4], [0.2, 0.45, 0.2], 0.03), 19))                 # chimney
    a((rbox(p, c + [0.55, 0.75, 1.42], [0.36, 0.75, 0.05], 0.03), 14))              # door
    a((rbox(p, c + [-0.75, 1.65, 1.42], [0.42, 0.38, 0.04], 0.02), 18))             # window frame
    a((rbox(p, c + [-0.75, 1.65, 1.45], [0.34, 0.30, 0.02], 0.01), 13))             # glass
    return out

def tree(c):
    c = np.asarray(c, F32)
    def f(p):
        return [(rbox(p, c + [0, 0.85, 0], [0.22, 0.85, 0.22], 0.05), 10),
                (rbox(p, c + [0, 2.15, 0], [0.95, 0.70, 0.95], 0.14), 9),
                (rbox(p, c + [0.1, 3.05, -0.05], [0.60, 0.42, 0.60], 0.12), 9)]
    return f

def sign(p):
    return [(rbox(p, SIGN_C + [0, -0.9, -0.1], [0.08, 0.9, 0.08], 0.02), 10),
            (rbox(p, SIGN_C, SIGN_B, 0.04), 11)]

def fence(p):
    out = []
    for i in range(7):
        out.append((rbox(p, [3.2 + 0.9*i - 2.7, 0.45, -6.0], [0.07, 0.45, 0.07], 0.02), 18))
    out.append((rbox(p, [3.2, 0.65, -6.0], [2.85, 0.05, 0.04], 0.02), 18))
    out.append((rbox(p, [3.2, 0.32, -6.0], [2.85, 0.05, 0.04], 0.02), 18))
    return out

def clouds(p):
    out = []
    for cx, cy, cz in ((-7, 12, -30), (8, 14, -34), (1, 16, -40)):
        out.append((rbox(p, [cx, cy, cz], [3.0, 0.8, 1.5], 0.5), 15))
        out.append((rbox(p, [cx + 0.8, cy + 0.9, cz], [1.6, 0.7, 1.2], 0.5), 15))
    return out

# (bbox centre, half size, fn)
GROUPS = [((0, 1.65, 0), (1.15, 1.75, 0.9), kid),
          (tuple(HOUSE_C + [0, 2.2, 0]), (1.9, 2.3, 1.8), house),
          ((3.0, 1.9, -3.5), (1.1, 2.0, 1.1), tree([3.0, 0, -3.5])),
          ((4.8, 1.9, -7.5), (1.1, 2.0, 1.1), tree([4.8, 0, -7.5])),
          ((-6.5, 1.9, -9), (1.1, 2.0, 1.1), tree([-6.5, 0, -9])),
          ((-1.2, 1.9, -12), (1.1, 2.0, 1.1), tree([-1.2, 0, -12])),
          ((8.0, 1.9, -13), (1.1, 2.0, 1.1), tree([8.0, 0, -13])),
          ((-9.5, 1.9, -5), (1.1, 2.0, 1.1), tree([-9.5, 0, -5])),
          (tuple(SIGN_C + [0, -0.6, 0]), (0.95, 1.2, 0.3), sign),
          ((3.2, 0.5, -6.0), (3.0, 0.6, 0.2), fence),
          ((0, 14, -35), (11, 3.5, 3), clouds)]

def scene(p):
    d = p[..., 1].copy(); m = np.ones(d.shape, np.int32)                       # ground
    dp = rbox(p, [0, -0.47, 1.5], [0.95, 0.5, 7], 0.02)                       # path slab
    sel = dp < d; d[sel] = dp[sel]; m[sel] = 12
    for c, b, fn in GROUPS:
        db = rbox(p, c, b, 0.0)
        near = db < 0.35
        far = ~near
        upd = far & (db < d)
        d[upd] = db[upd]; m[upd] = 0          # never a hit: bbox only bounds the step
        if near.any():
            idx = np.nonzero(near)[0]
            for dd, mm in fn(p[idx]):
                s = dd < d[idx]
                d[idx[s]] = dd[s]; m[idx[s]] = mm
    return d, m

# ---------------------------------------------------------------- textures
def _font(size):
    return ImageFont.truetype(FONT, size)

def face_tex(n=512):
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    # blush
    bl = Image.new("RGBA", (n, n), (0, 0, 0, 0)); bd = ImageDraw.Draw(bl)
    for cx in (108, 404):
        bd.ellipse([cx-58, 300, cx+58, 352], fill=(255, 120, 120, 90))
    im.alpha_composite(bl.filter(ImageFilter.GaussianBlur(10)))
    for cx in (176, 336):                       # eyes
        d.ellipse([cx-26, 170, cx+26, 262], fill=(28, 28, 38, 255))
        d.ellipse([cx-12, 182, cx+6, 208], fill=(255, 255, 255, 255))
        d.ellipse([cx+6, 228, cx+14, 240], fill=(255, 255, 255, 200))
    for cx, s in ((176, 1), (336, -1)):         # brows
        d.line([cx-34, 132+6*s, cx+34, 132-6*s], fill=(150, 64, 24, 255), width=16)
    d.arc([186, 270, 326, 360], 20, 160, fill=(120, 40, 40, 255), width=14)   # smile
    for fx, fy in ((86, 296), (112, 310), (134, 292), (98, 322), (380, 296), (402, 312), (424, 292), (412, 322)):
        d.ellipse([fx-6, fy-6, fx+6, fy+6], fill=(214, 128, 82, 255))
    return np.asarray(im, F32) / 255

def sign_tex(w=640, h=352):
    im = Image.new("RGBA", (w, h), MAT[11] + (255,)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([14, 14, w-14, h-14], 26, outline=(200, 60, 50), width=14)
    f = _font(96)
    for txt, y in (("NEVER", 96), ("JUMP!", 230)):
        tw = d.textlength(txt, font=f)
        d.text(((w - tw)/2, y - 50), txt, font=f, fill=(200, 50, 45))
    return np.asarray(im, F32) / 255

def torso_tex(n=256):
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.polygon([(54, 150), (202, 150), (226, 232), (30, 232)], fill=(44, 96, 182, 255))   # pouch
    d.line([(54, 150), (202, 150)], fill=(36, 80, 160, 255), width=4)
    for x in (104, 152):                                                                   # strings
        d.line([(x, 6), (x - 2, 92)], fill=(245, 245, 245, 255), width=7)
        d.ellipse([x - 9, 88, x + 7, 104], fill=(230, 230, 230, 255))
    return np.asarray(im, F32) / 255

TEX = {}

def sample(tex, u, v):
    h, w = tex.shape[:2]
    x = np.clip((u * w).astype(int), 0, w - 1); y = np.clip((v * h).astype(int), 0, h - 1)
    return tex[y, x]

def decals(p, m, n, base):
    """Blend face / torso / sign textures into the base colour (linear)."""
    if not TEX:
        TEX.update(face=face_tex(), sign=sign_tex(), torso=torso_tex())
    def blend(sel, rgba):
        c = (rgba[:, :3]) ** 2.2; a = rgba[:, 3:4]
        base[sel] = base[sel] * (1 - a) + c * a
    # face: head-local front face
    s = np.nonzero(m == 2)[0]
    if len(s):
        hp = rot(p[s], HEAD_C, yaw=POSE["yaw"]) - HEAD_C
        hn = rot(n[s], np.zeros(3, F32), yaw=POSE["yaw"])
        ok = (hp[:, 2] > 0.40) & (hn[:, 2] > 0.5) & (np.abs(hp[:, 1]) < 0.62)
        if ok.any():
            u = (hp[ok, 0] + 0.58) / 1.16; v = (0.58 - hp[ok, 1]) / 1.16
            blend(s[ok], sample(TEX["face"], u, v))
    s = np.nonzero(m == 4)[0]
    if len(s):
        q = p[s] - TORSO_C
        ok = (q[:, 2] > 0.25) & (np.abs(q[:, 0]) < 0.5) & (n[s, 2] > 0.6)
        if ok.any():
            u = (q[ok, 0] + 0.5) / 1.0; v = (0.44 - q[ok, 1]) / 0.88
            blend(s[ok], sample(TEX["torso"], u, v))
    s = np.nonzero(m == 11)[0]
    if len(s):
        q = p[s] - SIGN_C
        ok = q[:, 2] > 0.0
        if ok.any():
            u = (q[ok, 0] + 0.8) / 1.6; v = (0.44 - q[ok, 1]) / 0.88
            blend(s[ok], sample(TEX["sign"], u, v))
    return base

# ---------------------------------------------------------------- marching
def march(ro, rd, n=140, tmax=60.0):
    N = rd.shape[0]
    t = np.full(N, 0.02, F32); hit = np.zeros(N, bool)
    act = np.arange(N)
    ro_b = np.broadcast_to(ro, rd.shape) if ro.ndim == 1 else ro
    for _ in range(n):
        if not len(act): break
        d, m = scene(ro_b[act] + rd[act] * t[act, None])
        h = (d < 0.0015 * np.maximum(t[act], 1)) & (m > 0)
        hit[act[h]] = True
        t[act] += np.where(h, 0, np.maximum(d, 0.002) * 0.95)
        act = act[~h & (t[act] < tmax)]
    return t, hit

def normal(p, e=0.002):
    ks = np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], F32)
    nn = sum(k * scene(p + k * e)[0][:, None] for k in ks)
    return nn / (np.linalg.norm(nn, axis=-1, keepdims=True) + 1e-9)

def soft_shadow(p, L, n=48):
    t = np.full(p.shape[0], 0.03, F32); res = np.ones(p.shape[0], F32)
    act = np.arange(p.shape[0])
    for _ in range(n):
        if not len(act): break
        d, _ = scene(p[act] + L * t[act, None])
        res[act] = np.minimum(res[act], np.clip(12 * d / t[act], 0, 1))
        t[act] += np.clip(d, 0.02, 0.6)
        act = act[(res[act] > 0.01) & (t[act] < 20)]
    r = np.clip(res, 0, 1)
    return r * r * (3 - 2 * r)

def ao(p, n):
    o = np.zeros(p.shape[0], F32)
    for i, h in enumerate([0.05, 0.12, 0.24, 0.45]):
        d, _ = scene(p + n * h)
        o += (h - np.minimum(d, h)) / (1.6 ** i)
    return np.clip(1 - 1.5 * o, 0.2, 1)

# ---------------------------------------------------------------- render
SUN = np.array([-0.45, 0.8, 0.42], F32); SUN /= np.linalg.norm(SUN)

def shade(ro, rd):
    t, hit = march(ro, rd)
    col = np.zeros((rd.shape[0], 3), F32)
    # sky gradient (linear)
    up = np.clip(rd[:, 1], 0, 1)[:, None]
    sky = (np.array([0.50, 0.75, 0.98], F32) ** 2.2) * (1 - up) + (np.array([0.26, 0.52, 0.92], F32) ** 2.2) * up
    col[:] = sky
    hi = np.nonzero(hit)[0]
    if not len(hi):
        return col, t, np.zeros(len(rd), np.int32)
    p = ro + rd[hi] * t[hi, None]
    _, m = scene(p); n = normal(p)
    base = PAL[m]
    # ground variation: tiled grass and path slabs
    g = m == 1
    if g.any():
        tx = np.floor(p[g, 0] * 0.5) + np.floor(p[g, 2] * 0.5) * 7
        var = (np.sin(tx * 12.9898) * 43758.5453) % 1
        base[g] *= (0.90 + 0.12 * var)[:, None]
    pa = m == 12
    if pa.any():
        gz = np.abs(((p[pa, 2] + 0.5) % 1.0) - 0.5) < 0.025
        base[pa] *= np.where(gz, 0.75, 1.0)[:, None]
    base = decals(p, m, n, base)
    dif = np.clip(n @ SUN, 0, 1)
    sh = np.ones(len(p), F32); lit = np.nonzero(dif > 0)[0]
    sh[lit] = soft_shadow(p[lit] + n[lit] * 0.01, SUN)
    occ = ao(p, n)
    sky_amb = 0.55 + 0.45 * n[:, 1]
    bounce = np.clip(-n[:, 1], 0, 1) * 0.5 + 0.15
    v = -rd[hi]
    hv = SUN + v; hv /= np.linalg.norm(hv, axis=-1, keepdims=True)
    gloss = np.where(np.isin(m, [1, 7, 12, 15, 10]), 0.0, 1.0)
    spec = (np.clip((n * hv).sum(-1), 0, 1) ** 48) * sh * gloss
    fres = (1 - np.clip((n * v).sum(-1), 0, 1)) ** 4 * gloss
    lin = base * (np.array([1.0, 0.93, 0.82], F32) * 2.2 * (dif * sh)[:, None]
                  + np.array([0.42, 0.56, 0.80], F32) * 0.75 * (sky_amb * occ)[:, None]
                  + np.array([0.35, 0.50, 0.25], F32) * 0.20 * (bounce * occ)[:, None])
    lin += (0.35 * spec + 0.10 * fres * occ)[:, None]
    fog = np.clip((t[hi] - 10) / 45, 0, 0.6)[:, None] * (m != 15)[:, None]
    col[hi] = lin * (1 - fog) + sky[hi] * fog
    mm = np.zeros(len(rd), np.int32); mm[hi] = m
    return col, t, mm

def camera(ro, ta, W, H, fov=1.05, jitter=(0.5, 0.5)):
    ro = np.asarray(ro, F32); ta = np.asarray(ta, F32)
    f = ta - ro; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]).astype(F32); r /= np.linalg.norm(r); u = np.cross(r, f)
    ys, xs = np.mgrid[0:H, 0:W].astype(F32)
    sx = (xs + jitter[0] - W / 2) / (H / 2); sy = -(ys + jitter[1] - H / 2) / (H / 2)
    rd = f + fov * (sx[..., None] * r + sy[..., None] * u)
    rd /= np.linalg.norm(rd, axis=-1, keepdims=True)
    return ro, rd.reshape(-1, 3).astype(F32)

def tonemap(lin):
    x = lin * 0.82
    x = x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14)       # ACES-ish
    return np.clip(np.clip(x, 0, 1) ** (1 / 2.2) * 255, 0, 255)

def render(ro, ta, W=1080, H=1920, chunk=200_000, fov=1.05):
    ro, rd = camera(ro, ta, W, H, fov)
    out = np.zeros((W * H, 3), F32); depth = np.zeros(W * H, F32); mat = np.zeros(W * H, np.int32)
    for s in range(0, len(rd), chunk):
        c, t, m = shade(ro, rd[s:s + chunk])
        out[s:s + chunk] = c; depth[s:s + chunk] = t; mat[s:s + chunk] = m
        print(f"  {min(s + chunk, len(rd)) * 100 // len(rd)}%", flush=True)
    img = tonemap(out).reshape(H, W, 3)
    img = edge_aa(img, depth.reshape(H, W), mat.reshape(H, W))
    return Image.fromarray(img.astype(np.uint8))

def edge_aa(img, depth, mat):
    """Soften silhouette and material edges (cheap post AA)."""
    e = np.zeros(depth.shape, bool)
    for ax in (0, 1):
        dz = np.abs(np.diff(depth, axis=ax)) > 0.05 * np.minimum(depth[:-1] if ax == 0 else depth[:, :-1], 50)
        dm = np.diff(mat, axis=ax) != 0
        ed = dz | dm
        if ax == 0:
            e[:-1] |= ed; e[1:] |= ed
        else:
            e[:, :-1] |= ed; e[:, 1:] |= ed
    blur = np.asarray(Image.fromarray(img.astype(np.uint8)).filter(ImageFilter.BoxBlur(1)), F32)
    img = img.copy(); img[e] = img[e] * 0.4 + blur[e] * 0.6
    return img

if __name__ == "__main__":
    import sys, time
    W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1080, 1920)
    t0 = time.time()
    im = render([1.0, 1.6, 4.4], [0.0, 2.1, 0], W, H)
    im.save(f"style_v3_{W}.png"); print("saved", round(time.time() - t0), "s")
