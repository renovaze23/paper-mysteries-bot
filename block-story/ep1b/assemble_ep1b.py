"""Assemble Episode 1 (remake): narration-timed edit of the rendered town shots.

- Narration lines (vo/Lxx_t.wav, pause-tightened) are laid end to end with story gaps, sped up a touch.
- Each line is covered by 1-3 shots; stills get a slow camera move, 12 fps clips are held on twos.
- English word-by-word captions from the speech-to-text word timings.
- Sound: music bed + town ambience + effects + narration, mastered to -14 LUFS.

python3 ep1b/assemble_ep1b.py [--preview]
"""
import os, sys, json, math, subprocess, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__)); BS = os.path.dirname(HERE)
sys.path.insert(0, HERE)
EN = True
from script import LINES as _L
LINES = [(lid, text) for lid, _v, text in _L]
OUT = os.path.join(BS, "out", "ep1b"); VO = os.path.join(HERE, "vo"); SFX = os.path.join(HERE, "sfx")
SUF = "_t"
THAI = LATIN = os.path.join(BS, "fonts", "kanit-latin-800-normal.woff")
PREVIEW = "--preview" in sys.argv
SRC = os.path.join(OUT, "preview" if PREVIEW else "shots")
DST = os.path.join(OUT, "final_prev" if PREVIEW else "final"); os.makedirs(DST, exist_ok=True)
FPS = 24; W, H = (540, 960) if PREVIEW else (1080, 1920)
TEMPO = 1.04

GAP = {"L01": 0.2, "L03": 0.3, "L05": 0.45, "L06": 0.15, "L07": 0.25, "L08": 0.3, "L09": 0.55, "L10": 0.7,
       "L11": 0.35, "L12": 0.3, "L13": 0.15, "L14": 0.6}
DEFAULT_GAP = 0.16

SHOTLIST = {
    "L01": [("S01", 0.62, (1.0, 1.12, 0, 0.02, 0, -0.02, 0.0015)), ("S02", 0.38, (1.0, 1.1, 0, 0, 0, 0, 0))],
    "L02": [("S04", 0.55, (1.0, 1.06, 0, 0, 0, 0, 0)), ("S05", 0.45, (1.0, 1.08, 0.02, 0, -0.02, 0, 0))],
    "L03": [("S06", 0.3, (1.0, 1.12, 0, 0, 0, 0, 0)), ("S07", 0.27, (1.12, 1.0, 0, 0, 0, 0, 0)),
            ("S08", 0.43, (1.0, 1.06, 0, 0, 0, 0, 0))],
    "L04": [("S11", 1.0, (1.0, 1.08, 0, 0, 0, 0, 0))],
    "L05": [("S13", 1.0, (1.0, 1.2, 0, 0, 0, 0, 0))],
    "L06": [("S15", 0.45, (1.0, 1.08, 0, 0, 0, 0, 0)), ("S17", 0.55, (1.0, 1.1, 0, 0.02, 0, 0, 0))],
    "L07": [("S19", 0.45, (1.0, 1.1, 0, 0, 0, 0, 0)), ("S20", 0.55, (1.0, 1.04, 0, 0, 0, 0, 0.002))],
    "L08": [("S21", 1.0, (1.0, 1.14, 0, 0, 0, 0, 0))],
    "L09": [("S22", 0.55, (1.0, 1.1, 0, 0, 0, 0, 0)), ("S23", 0.45, (1.0, 1.12, 0, 0, 0, 0, 0))],
    "L10": [("S25", 1.0, (1.0, 1.06, 0, 0, 0, 0, 0.003))],
    "L11": [("S27", 1.0, (1.0, 1.08, 0, 0, 0, 0, 0))],
    "L12": [("S28", 0.42, (1.0, 1.1, 0, 0, 0, 0, 0)), ("S29", 0.58, (1.0, 1.05, 0, 0, 0, 0, 0))],
    "L13": [("S30", 1.0, (1.0, 1.12, 0, 0.02, 0, -0.02, 0))],
    "L14": [("S31", 1.0, (1.0, 1.25, 0, 0, 0, 0, 0))],
    "L15": [("S26", 0.5, (1.0, 1.15, 0, 0, 0, 0, 0)), ("END", 0.5, (1.0, 1.0, 0, 0, 0, 0, 0))],
}
GRADE = {**{f"S{k}": "freeze" for k in range(22, 32)}}
FLIP = set()

# ------------------------------------------------------------------ timing
def load_lines():
    lines = []; t = 0.15
    for lid, text in LINES:
        d = json.load(open(os.path.join(VO, lid + SUF + ".json")))
        ch = d["words"]
        a = max(0.0, ch[0]["s"] - 0.05); b = min(d["dur"], ch[-1]["e"] + 0.12)
        dur = (b - a) / TEMPO
        lines.append(dict(id=lid, text=text, chars=ch, a=a, b=b, t0=t, dur=dur))
        t += dur + GAP.get(lid, DEFAULT_GAP)
    return lines, t + 0.0

ACCENT_EN = {"JUMPS", "JUMPED", "CHAINED", "LISTENING", "NEVER", "SHOE", "HUNGRY", "MAX?", "WEIRD", "SINGING",
             "GRINNING", "PART", "BEFORE"}

def caption_times_en(L):
    import re
    ws = [dict(w=re.sub(r"[^A-Za-z0-9'?!]", "", x["w"]).upper(), s=x["s"]) for x in L["chars"]]
    ws = [x for x in ws if x["w"]]
    chunks = []
    for x in ws:
        if chunks and len(chunks[-1][0]) <= 2 and not chunks[-1][2]:
            chunks[-1] = (chunks[-1][0] + " " + x["w"], chunks[-1][1], True)
        else:
            chunks.append((x["w"], x["s"], False))
    out = [(c, L["t0"] + max(0.0, s - L["a"]) / TEMPO) for c, s, _ in chunks]
    end = L["t0"] + L["dur"]; res = []
    for k, (c, s) in enumerate(out):
        e = out[k + 1][1] if k + 1 < len(out) else end + 0.1
        res.append((c, s, e))
    return res

def caption_times(L):
    return caption_times_en(L)

# ------------------------------------------------------------------ picture
_cache = {}
def shot_frames(sid):
    if sid in _cache: return _cache[sid]
    one = os.path.join(SRC, f"{sid}.png")
    if os.path.exists(one): fr = [one]
    else:
        fr = sorted(f for f in (os.path.join(SRC, x) for x in os.listdir(SRC)) if os.path.basename(f).startswith(sid + "_"))
        if PREVIEW and not fr: fr = [os.path.join(SRC, f"{sid}_000.png")]
    _cache[sid] = fr
    return fr

_img = {}
def load(path):
    if path not in _img:
        if len(_img) > 40: _img.clear()
        _img[path] = Image.open(path).convert("RGB") if os.path.exists(path) else Image.new("RGB", (540, 960), (40, 40, 40))
    return _img[path]

def grade(im, g, t):
    if g == "past":
        gray = ImageOps.grayscale(im).convert("RGB")
        im = Image.blend(im, gray, 0.75)
        im = Image.merge("RGB", [ch.point(lambda v, k=k: min(255, int(v * k))) for ch, k in zip(im.split(), (1.08, 0.98, 0.82))])
        im = ImageEnhance.Contrast(im).enhance(0.9)
    elif g == "freeze":
        im = ImageEnhance.Color(im).enhance(0.6)
        im = Image.merge("RGB", [ch.point(lambda v, k=k: min(255, int(v * k))) for ch, k in zip(im.split(), (0.94, 1.0, 1.08))])
    elif g == "reveal":
        im = ImageEnhance.Color(im).enhance(0.8)
        im = Image.merge("RGB", [ch.point(lambda v, k=k: min(255, int(v * k))) for ch, k in zip(im.split(), (0.92, 0.98, 1.08))])
        im = ImageEnhance.Contrast(im).enhance(1.08)
    return im

VIG = {}
def vignette(im, strength=0.45):
    key = im.size
    if key not in VIG:
        w, h = key; m = Image.new("L", (w, h), 0); d = ImageDraw.Draw(m)
        d.ellipse([-w * 0.25, -h * 0.12, w * 1.25, h * 1.12], fill=255)
        VIG[key] = m.filter(ImageFilter.GaussianBlur(w * 0.18))
    dark = Image.new("RGB", im.size, (0, 0, 0))
    return Image.composite(im, Image.blend(im, dark, strength), VIG[key])

def frame_for(sid, u, t_in, dur, move):
    """u: 0..1 progress in the shot; t_in: seconds into the shot."""
    fr = shot_frames(sid)
    k = min(len(fr) - 1, int(t_in * 12)) if len(fr) > 1 else 0
    src = load(fr[k])
    if sid in FLIP: src = src.rotate(180)
    z0, z1, px0, py0, px1, py1, sh = move
    e = u * u * (3 - 2 * u) * 0.5 + u * 0.5
    z = z0 + (z1 - z0) * e
    sw, sh_ = src.size
    cw, ch = sw / z, sh_ / z
    cx = sw / 2 + (px0 + (px1 - px0) * e) * sw + sh * sw * math.sin(t_in * 37.0) * 1.0
    cy = sh_ / 2 + (py0 + (py1 - py0) * e) * sh_ + sh * sh_ * math.sin(t_in * 29.0 + 1.3) * 0.6
    cx = min(max(cx, cw / 2), sw - cw / 2); cy = min(max(cy, ch / 2), sh_ - ch / 2)
    box = (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)
    return src.resize((W, H), Image.BICUBIC, box=box)

class MixFont:
    """Kanit Thai subset + Kanit Latin subset (digits, punctuation)."""
    def __init__(self, size):
        self.th = ImageFont.truetype(THAI, int(size)); self.la = ImageFont.truetype(LATIN, int(size))
    def runs(self, text):
        out = []
        for ch in text:
            f = self.th if ("\u0e00" <= ch <= "\u0e7f" or ch == " ") else self.la
            if out and out[-1][1] is f: out[-1][0] += ch
            else: out.append([ch, f])
        return out

def font(size):
    return MixFont(size)

def tlen(d, text, f):
    return sum(d.textlength(t, font=ff) for t, ff in f.runs(text))

def tdraw(d, xy, text, font, **kw):
    x, y = xy
    for t, ff in font.runs(text):
        d.text((x, y), t, font=ff, **kw); x += d.textlength(t, font=ff)

def caption(im, text, age, sid=None):
    d = ImageDraw.Draw(im)
    pop = min(1.0, age / 0.09)
    s = (118 if len(text) < 9 else 104 if len(text) < 12 else 92) * (W / 1080) * (0.82 + 0.18 * pop)
    f = font(s)
    hot = (set(text.split()) & ACCENT_EN) if EN else (text in ACCENT)
    col = (255, 255, 255) if hot else (255, 226, 0)
    tw = tlen(d, text, f)
    if tw > W * 0.9:
        f = font(s * W * 0.9 / tw); tw = tlen(d, text, f)
    y = H * 0.70
    tdraw(d, ((W - tw) / 2, y), text, font=f, fill=col, stroke_width=max(4, int(s / 9)), stroke_fill=(0, 0, 0))

def top_title(im, t):
    if t > 3.6: return
    a = min(1.0, t / 0.2)
    d = ImageDraw.Draw(im); sc = W / 1080
    f1 = font(66 * sc); f2 = font(104 * sc)
    l1, l2 = ("THIS TOWN HAS ONE RULE:", "NEVER JUMP!") if EN else ("เมืองนี้มีกฎข้อเดียว", "ห้ามมองฟ้าตอนเที่ยง!")
    y = 180 * sc
    for txt, f, col, dy in ((l1, f1, (255, 255, 255), 0), (l2, f2, (255, 70, 60), 92 * sc)):
        tw = tlen(d, txt, f)
        if tw > W * 0.92:
            f = font(f.th.size * W * 0.92 / tw); tw = tlen(d, txt, f)
        tdraw(d, ((W - tw) / 2, y + dy), txt, font=f, fill=col, stroke_width=int(9 * sc), stroke_fill=(0, 0, 0))

def end_card(im, t):
    sc = W / 1080
    im = im.filter(ImageFilter.GaussianBlur(10 * sc)); im = ImageEnhance.Brightness(im).enhance(0.45)
    d = ImageDraw.Draw(im)
    a = min(1.0, t / 0.25)
    bw, bh = 640 * sc * (0.9 + 0.1 * a), 250 * sc * (0.9 + 0.1 * a)
    cx, cy = W / 2, H * 0.42
    glow = Image.new("RGBA", im.size, (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
    gd.rounded_rectangle([cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2], radius=int(30 * sc), outline=(255, 226, 0, 255), width=int(16 * sc))
    im = im.convert("RGBA"); im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(14 * sc))); im.alpha_composite(glow)
    d = ImageDraw.Draw(im)
    for txt, size, dy, col in ((("PART 2", 130, -40, (255, 226, 0)), ("COMING SOON", 54, 70, (255, 255, 255))) if EN else
                               (("ตอนที่ 2", 130, -40, (255, 226, 0)), ("เร็วๆ นี้", 54, 70, (255, 255, 255)))):
        f = font(size * sc); tw = tlen(d, txt, f)
        tdraw(d, (cx - tw / 2, cy + dy * sc - size * sc * 0.6), txt, font=f, fill=col)
    if t > 1.2:
        f = font(80 * sc); txt = "FOLLOW!" if EN else "กดติดตามไว้!"
        b = 1 + 0.05 * math.sin((t - 1.2) * 8)
        f = font(80 * sc * b); tw = tlen(d, txt, f)
        tdraw(d, ((W - tw) / 2, H * 0.62), txt, font=f, fill=(255, 255, 255), stroke_width=int(8 * sc), stroke_fill=(220, 20, 30))
    return im.convert("RGB")

def build_timeline(lines, total):
    segs = []
    for k, L in enumerate(lines):
        start = L["t0"]; end = lines[k + 1]["t0"] if k + 1 < len(lines) else total + 0.6
        span = end - start; t = start
        for sid, share, move in SHOTLIST[L["id"]]:
            segs.append(dict(sid=sid, t0=t, t1=t + span * share, move=move, line=L["id"])); t += span * share
    segs[0]["t0"] = 0.0
    return segs

def render_frames(lines, total, segs):
    caps = [c for L in lines for c in caption_times(L)]
    n = int(math.ceil((total + 0.6) * FPS))
    end_seg = [s for s in segs if s["sid"] == "END"][0]
    last_img = None
    for fno in range(n):
        t = fno / FPS
        seg = next((s for s in segs if s["t0"] <= t < s["t1"]), segs[-1])
        if seg["sid"] == "END":
            if last_img is None: last_img = frame_for("S26", 1.0, 5.0, 1, (1.15, 1.15, 0, 0, 0, 0, 0))
            im = end_card(last_img, t - seg["t0"])
        else:
            u = (t - seg["t0"]) / max(1e-6, seg["t1"] - seg["t0"])
            im = frame_for(seg["sid"], u, t - seg["t0"], seg["t1"] - seg["t0"], seg["move"])
            im = grade(im, GRADE.get(seg["sid"]), t)
            im = vignette(im, 0.55 if GRADE.get(seg["sid"]) == "past" else 0.35)
            # transitions: white flash in/out of the past and at noon
            for ft, ln in ((seg_start(segs, "S20"), 0.12), (seg_start(segs, "S27"), 0.1)):
                if ft is not None and ft <= t < ft + ln:
                    im = Image.blend(im, Image.new("RGB", im.size, (255, 255, 255)), 1 - (t - ft) / ln)
            # the shadow passing: the whole frame dips dark for a moment
            vs = seg_start(segs, "S25")
            if vs is not None and vs + 0.25 <= t < vs + 1.25:
                k = math.sin((t - vs - 0.25) / 1.0 * math.pi)
                im = Image.blend(im, Image.new("RGB", im.size, (0, 0, 0)), 0.55 * k)
            for c, s, e in caps:
                if s <= t < e:
                    caption(im, c, t - s, seg["sid"]); break
            top_title(im, t)
        im.save(os.path.join(DST, f"o{fno:04d}.png"))
    return n

_ss = {}
def seg_start(segs, sid):
    if sid not in _ss:
        _ss[sid] = next((s["t0"] for s in segs if s["sid"] == sid), None)
    return _ss[sid]

# ------------------------------------------------------------------ sound
def audio(lines, total, segs):
    st = lambda sid: seg_start(segs, sid)
    lt = {L["id"]: L["t0"] for L in lines}
    le = {L["id"]: L["t0"] + L["dur"] for L in lines}
    noon = le["L13"] + 0.25
    end = total + 0.6
    cues = [  # file, start, volume, trim(dur) or None, fade-out
        ("music.mp3", 0.0, 0.26, min(60.0, end), 1.0),
        ("town.mp3", 0.0, 0.32, st("S22"), 0.4), ("birds.mp3", 0.0, 0.35, st("S22") + 0.5, 0.5),
        ("dog.mp3", st("S02") + 0.1, 0.5, None, 0.3),
        ("steps.mp3", st("S04"), 0.45, st("S06") - st("S04"), 0.3),
        ("chain.mp3", st("S06") + 0.2, 0.7, None, 0.3), ("chain.mp3", st("S07") + 0.1, 0.6, None, 0.3),
        ("kids.mp3", st("S08"), 0.4, st("S11") - st("S08"), 0.4),
        ("whoosh.mp3", st("S13") - 0.15, 0.5, None, 0),
        ("whoosh.mp3", st("S17") - 0.2, 0.5, None, 0),
        ("heart.mp3", st("S17"), 0.45, st("S20") - st("S17"), 0.3),
        ("jump.mp3", st("S20"), 0.9, None, 0),
        ("silence.mp3", st("S22"), 0.6, None, 0.6), ("drone.mp3", st("S22"), 0.55, None, 1.0),
        ("swoop.mp3", st("S25"), 0.9, None, 0), ("snatch.mp3", st("S25") + 0.55, 0.9, None, 0),
        ("drop.mp3", st("S27") - 0.5, 0.6, None, 0), ("shoe.mp3", st("S27") + 0.45, 1.0, None, 0),
        ("doors.mp3", st("S29") + 0.3, 0.7, None, 0.4),
        ("heart.mp3", st("S30"), 0.5, None, 0.8), ("sting.mp3", st("S31") + 0.3, 0.85, None, 0.5),
    ]
    inputs = []; filt = []; k = 0
    for f, s, v, trim, fo in cues:
        inputs += ["-i", os.path.join(SFX, f)]
        ch = f"[{k}:a]aformat=sample_rates=44100:channel_layouts=stereo"
        if trim: ch += f",atrim=0:{trim:.3f}"
        if fo and trim: ch += f",afade=t=out:st={max(0, trim - fo):.3f}:d={fo:.3f}"
        ch += f",volume={v},adelay={int(max(0, s) * 1000)}|{int(max(0, s) * 1000)}[c{k}]"
        filt.append(ch); k += 1
    for L in lines:
        inputs += ["-i", os.path.join(VO, L["id"] + (SUF + ".wav" if EN else ".mp3"))]
        filt.append(f"[{k}:a]aformat=sample_rates=44100:channel_layouts=stereo,atrim={L['a']:.3f}:{L['b']:.3f},asetpts=PTS-STARTPTS,"
                    f"atempo={TEMPO},volume=1.6,adelay={int(L['t0'] * 1000)}|{int(L['t0'] * 1000)}[c{k}]")
        k += 1
    filt.append("".join(f"[c{i}]" for i in range(k)) + f"amix=inputs={k}:normalize=0,atrim=0:{total + 0.6:.3f},"
                "loudnorm=I=-14:TP=-1.5:LRA=11[a]")
    wav = os.path.join(OUT, "ep1b_mix.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(filt), "-map", "[a]", wav], check=True)
    return wav

if __name__ == "__main__":
    lines, total = load_lines()
    segs = build_timeline(lines, total)
    print(f"total {total:.2f}s")
    for s in segs: print(f"{s['sid']:4s} {s['t0']:6.2f}-{s['t1']:6.2f} {s['line']}")
    n = render_frames(lines, total, segs)
    wav = audio(lines, total, segs)
    name = "ep1b_preview.mp4" if PREVIEW else "ep1_never_jump_v2.mp4"
    out = os.path.join(OUT if PREVIEW else BS, name)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", os.path.join(DST, "o%04d.png"), "-i", wav,
                    "-c:v", "libx264", "-preset", "medium", "-crf", "18" if not PREVIEW else "26", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], check=True)
    print("wrote", out)
