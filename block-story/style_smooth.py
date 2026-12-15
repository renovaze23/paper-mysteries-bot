"""Smooth blocky-3D look (no pixel art): soft shadows, AO, plastic highlights, AA upscale."""
import numpy as np
from PIL import Image, ImageDraw
import style_test as B

W, H = 540, 960
B.W, B.H = W, H

def soft_shadow(p, L, n=40):
    t = np.full(p.shape[0], 0.03); res = np.ones(p.shape[0])
    for _ in range(n):
        d, _ = B.scene(p + L * t[:, None])
        res = np.minimum(res, np.clip(10 * d / t, 0, 1))
        t = t + np.clip(d, 0.03, 0.5)
    return np.clip(res, 0, 1)

def ao(p, n):
    o = np.zeros(p.shape[0])
    for i, h in enumerate([0.06, 0.15, 0.3, 0.5]):
        d, _ = B.scene(p + n * h)
        o += (h - d) / (2 ** i)
    return np.clip(1 - 1.6 * o, 0.25, 1)

def render():
    ro = np.array([1.0, 1.5, 4.3]); ta = np.array([0.0, 2.15, 0])
    f = ta - ro; f /= np.linalg.norm(f); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    ys, xs = np.mgrid[0:H, 0:W]
    sx = (xs + 0.5 - W/2) / (H/2); sy = -(ys + 0.5 - H/2) / (H/2)
    rd = f + 1.05*(sx[..., None]*r + sy[..., None]*u); rd /= np.linalg.norm(rd, axis=-1, keepdims=True)
    rd = rd.reshape(-1, 3); t, hit = B.march(ro, rd, 110)
    p = ro + rd * t[:, None]; _, m = B.scene(p); n = B.normal(p)
    L = np.array([-0.5, 0.8, 0.45]); L /= np.linalg.norm(L)
    dif = np.clip((n*L).sum(-1), 0, 1)
    idx = np.where(hit & (dif > 0))[0]; sh = np.ones(len(p)); sh[idx] = soft_shadow(p[idx] + n[idx]*0.02, L)
    a = np.ones(len(p)); hi = np.where(hit)[0]; a[hi] = ao(p[hi], n[hi])
    sky_amb = 0.5 + 0.5*n[:, 1]
    hvec = L - rd; hvec /= np.linalg.norm(hvec, axis=-1, keepdims=True)
    spec = np.clip((n*hvec).sum(-1), 0, 1) ** 40 * (m != 1) * sh
    base = (np.array([B.MAT.get(k, (0, 0, 0)) for k in range(13)], float)[m] / 255) ** 2.2
    lin = base * (np.array([1.0, 0.95, 0.85]) * 2.4 * (dif*sh)[:, None]
                  + np.array([0.45, 0.55, 0.75]) * 0.55 * (sky_amb*a)[:, None]
                  + np.array([0.35, 0.45, 0.25]) * 0.12 * a[:, None]) + 0.25*spec[:, None]
    col = lin ** (1/2.2) * 255
    sky = np.array([130, 195, 250]) * (1 - 0.4*np.clip(rd[:, 1], 0, 1))[:, None] + np.array([10, 10, 5])
    fog = np.clip((t - 8) / 30, 0, 0.75)[:, None]
    col = np.where(hit[:, None], col*(1-fog) + sky*fog, sky)
    img = Image.fromarray(np.clip(col, 0, 255).reshape(H, W, 3).astype(np.uint8))
    img = img.resize((1080, 1920), Image.LANCZOS)
    face(img, ro, f, r, u)
    return img

def face(img, ro, f, r, u):
    k = 1080 / W
    def P(q):
        d = np.array(q) - ro; z = d @ f
        return (W/2 + (d @ r)/z/1.05*H/2) * k, (H/2 - (d @ u)/z/1.05*H/2) * k
    c, s = np.cos(0.25), np.sin(0.25)
    F = lambda x, y: P([c*x + s*0.6, y, -s*x + c*0.6])
    dr = ImageDraw.Draw(img)
    for ex in (-0.24, 0.24):
        x, y = F(ex, 2.42)
        dr.ellipse([x-11, y-19, x+11, y+19], fill=(30, 30, 40))
        dr.ellipse([x-3, y-13, x+5, y-4], fill=(255, 255, 255))
        x2, y2 = F(ex, 2.6); dr.line([x2-16, y2+2, x2+16, y2-2], fill=(150, 70, 30), width=7)
    pts = [F(k*0.04, 2.14 - 0.0022*(25 - k*k)) for k in range(-5, 6)]
    dr.line(pts, fill=(110, 40, 40), width=8, joint="curve")
    for fx, fy in [(-0.36, 2.25), (-0.3, 2.2), (-0.42, 2.19), (0.3, 2.25), (0.36, 2.2), (0.42, 2.24)]:
        x, y = F(fx, fy); dr.ellipse([x-4, y-4, x+4, y+4], fill=(215, 130, 90))

if __name__ == "__main__":
    render().save("style_smooth.png"); print("saved")
