"""Style test: an original chunky blocky-3D look (Roblox-like *genre*, not Roblox assets).
Ray-marched rounded boxes, toon bands, 270x480 upscaled 4x. Our own character: big-head
ginger block kid with freckles, a hoodie and sneakers."""
import numpy as np
from PIL import Image

W, H, S = 270, 480, 4

def rbox(p, c, b, r=0.06):
    q = np.abs(p - c) - (np.array(b) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r

def rot_y(p, c, a):
    d = p - c; ca, sa = np.cos(a), np.sin(a)
    return np.stack([ca*d[...,0]+sa*d[...,2], d[...,1], -sa*d[...,0]+ca*d[...,2]], -1) + c

def rot_x(p, c, a):
    d = p - c; ca, sa = np.cos(a), np.sin(a)
    return np.stack([d[...,0], ca*d[...,1]-sa*d[...,2], sa*d[...,1]+ca*d[...,2]], -1) + c

# material colours (base, toon-lit) ------------------------------------------------------
MAT = {1: (110, 190, 90),   # grass
       2: (247, 205, 160),  # skin
       3: (226, 110, 40),   # ginger hair
       4: (70, 130, 220),   # hoodie
       5: (50, 55, 75),     # jeans
       6: (240, 240, 240),  # sneakers
       7: (200, 120, 70),   # house wall
       8: (190, 60, 60),    # roof
       9: (90, 150, 60),    # tree leaves
       10: (120, 80, 50),   # trunk
       11: (235, 215, 120), # sign
       12: (150, 150, 160)} # path

ARM = 0.0

def scene(p):
    ds, ms = [], []
    def add(d, m): ds.append(d); ms.append(m)
    add(p[...,1] + 0.0, 1)                                     # ground
    add(rbox(p, np.array([0, -0.45, 1.5]), [0.9, 0.5, 6], 0.02), 12)  # path slab
    # kid (centre x=0, feet at y=0)
    hp = rot_y(p, np.array([0, 2.3, 0]), 0.25)
    add(rbox(hp, np.array([0, 2.35, 0]), [0.62, 0.58, 0.58], 0.12), 2)        # head
    add(rbox(hp, np.array([0, 2.92, -0.05]), [0.68, 0.16, 0.66], 0.08), 3)    # hair top
    add(rbox(hp, np.array([0, 2.62, -0.45]), [0.68, 0.38, 0.2], 0.08), 3)     # hair back
    add(rbox(hp, np.array([0.2, 2.82, 0.5]), [0.5, 0.1, 0.12], 0.05), 3)      # fringe
    add(rbox(p, np.array([0, 1.32, 0]), [0.52, 0.46, 0.32], 0.1), 4)          # hoodie torso
    la = rot_x(p, np.array([-0.7, 1.7, 0]), -0.35)
    ra = rot_x(p, np.array([0.7, 1.7, 0]), 0.35 + ARM)
    add(rbox(la, np.array([-0.72, 1.3, 0]), [0.2, 0.42, 0.22], 0.08), 4)
    add(rbox(ra, np.array([0.72, 1.3, 0]), [0.2, 0.42, 0.22], 0.08), 4)
    add(rbox(la, np.array([-0.72, 0.8, 0]), [0.17, 0.1, 0.17], 0.06), 2)      # hands
    add(rbox(ra, np.array([0.72, 0.8, 0]), [0.17, 0.1, 0.17], 0.06), 2)
    ll = rot_x(p, np.array([-0.24, 0.86, 0]), 0.3)
    rl = rot_x(p, np.array([0.24, 0.86, 0]), -0.3)
    add(rbox(ll, np.array([-0.25, 0.5, 0]), [0.22, 0.38, 0.24], 0.07), 5)
    add(rbox(rl, np.array([0.25, 0.5, 0]), [0.22, 0.38, 0.24], 0.07), 5)
    add(rbox(ll, np.array([-0.25, 0.1, 0.06]), [0.24, 0.1, 0.32], 0.06), 6)
    add(rbox(rl, np.array([0.25, 0.1, 0.06]), [0.24, 0.1, 0.32], 0.06), 6)
    # house
    add(rbox(p, np.array([-3.2, 1.4, -4]), [1.6, 1.4, 1.4], 0.05), 7)
    add(rbox(rot_x(p, np.array([-3.2, 3.0, -4]), 0.0), np.array([-3.2, 3.1, -4]), [1.8, 0.35, 1.6], 0.05), 8)
    add(rbox(p, np.array([-3.2, 3.7, -4]), [1.2, 0.3, 1.2], 0.05), 8)
    # trees
    for tx, tz in [(3.0, -3.5), (4.6, -7)]:
        add(rbox(p, np.array([tx, 0.8, tz]), [0.22, 0.8, 0.22], 0.04), 10)
        add(rbox(p, np.array([tx, 2.1, tz]), [0.9, 0.7, 0.9], 0.1), 9)
        add(rbox(p, np.array([tx, 3.0, tz]), [0.55, 0.4, 0.55], 0.1), 9)
    # sign post
    add(rbox(p, np.array([1.9, 0.7, -1.2]), [0.08, 0.7, 0.08], 0.02), 10)
    add(rbox(p, np.array([1.9, 1.6, -1.2]), [0.75, 0.42, 0.06], 0.03), 11)
    D = np.stack(ds, -1); i = D.argmin(-1)
    return np.take_along_axis(D, i[..., None], -1)[..., 0], np.array([m for m in ms])[i]

def march(ro, rd, n=96):
    t = np.full(rd.shape[:-1], 0.01); hit = np.zeros(t.shape, bool)
    for _ in range(n):
        d, _ = scene(ro + rd * t[..., None])
        hit |= d < 0.002
        t = np.where(hit, t, t + d * 0.95)
        if (hit | (t > 40)).all(): break
    return t, hit

def normal(p, e=0.003):
    n = np.stack([scene(p + np.array(v)*e)[0] - scene(p - np.array(v)*e)[0]
                  for v in ([1,0,0],[0,1,0],[0,0,1])], -1)
    return n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9)

def render():
    ro = np.array([1.0, 1.5, 4.3]); ta = np.array([0.0, 2.15, 0])
    f = ta - ro; f /= np.linalg.norm(f); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    ys, xs = np.mgrid[0:H, 0:W]
    sx = (xs + 0.5 - W/2) / (H/2); sy = -(ys + 0.5 - H/2) / (H/2)
    rd = f + 1.05*(sx[..., None]*r + sy[..., None]*u); rd /= np.linalg.norm(rd, axis=-1, keepdims=True)
    rd = rd.reshape(-1, 3); t, hit = march(ro, rd)
    p = ro + rd * t[:, None]; _, m = scene(p); n = normal(p)
    L = np.array([-0.5, 0.8, 0.45]); L /= np.linalg.norm(L)
    dif = np.clip((n*L).sum(-1), 0, 1)
    ts, sh = march(p + n*0.02, np.broadcast_to(L, p.shape).copy(), 48)
    dif = np.where(sh, 0, dif)
    band = np.where(dif > 0.55, 1.0, np.where(dif > 0.12, 0.82, 0.62))        # toon bands
    rim = np.clip(1 + (n*rd).sum(-1), 0, 1) ** 3
    col = np.array([MAT.get(k, (0, 0, 0)) for k in range(13)], float)[m] * band[:, None]
    col += (rim > 0.5)[:, None] * 18
    sky = np.array([120, 190, 245]) * (1 - 0.35*np.clip(rd[:, 1], 0, 1))[:, None] + np.array([0, 0, 10])
    fog = np.clip((t - 9) / 25, 0, 0.7)[:, None]
    col = np.where(hit[:, None], col*(1-fog) + sky*fog, sky)
    img = np.clip(col, 0, 255).reshape(H, W, 3).astype(np.uint8)
    # outline: depth / material edges
    tt = np.where(hit, t, 99).reshape(H, W); mm = m.reshape(H, W)
    e = np.zeros((H, W), bool)
    for ax in (0, 1):
        e |= np.abs(np.diff(tt, axis=ax, prepend=tt[:1] if ax == 0 else tt[:, :1])) > 0.25
    img[e] = (img[e] * 0.35).astype(np.uint8)
    face(img, ro, f, r, u)
    return img

def face(img, ro, f, r, u):
    """Paint simple eyes/smile/freckles on the head's front face (projected decal)."""
    def P(q):
        d = np.array(q) - ro; z = d @ f
        return int(W/2 + (d @ r) / z / 1.05 * H/2), int(H/2 - (d @ u) / z / 1.05 * H/2)
    c, s = np.cos(0.25), np.sin(0.25)
    def F(x, y):   # point on head front (z=0.58) after the head's yaw
        return P([c*x + s*0.6, y, -s*x + c*0.6])
    for ex in (-0.24, 0.24):
        x, y = F(ex, 2.42)
        img[y-4:y+4, x-2:x+3] = (30, 30, 40); img[y-3:y-1, x:x+2] = (255, 255, 255)
    for k in range(-5, 6):
        x, y = F(k*0.03, 2.13 - 0.0016*(25 - k*k))
        img[y:y+2, x:x+1] = (120, 40, 40)
    for fx, fy in [(-0.36, 2.25), (-0.3, 2.2), (-0.42, 2.19), (0.3, 2.25), (0.36, 2.2), (0.42, 2.24)]:
        x, y = F(fx, fy); img[y, x] = (200, 110, 70)

if __name__ == "__main__":
    im = render()
    Image.fromarray(im).resize((W*S, H*S), Image.NEAREST).save("style_test.png")
    print("saved")
