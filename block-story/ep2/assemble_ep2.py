"""Assemble Episode 2: narration-timed edit of the rendered shots.

- Narration lines (vo/Lxx.mp3) are trimmed, sped up a little and laid end to end with story gaps.
- Every line is covered by 1-3 shots; stills get a slow camera move, 12 fps clips are held on twos.
- Thai word-by-word captions are timed from the speech-to-text character timings.
- Sound: music bed + ambience + effects + narration, mastered to -14 LUFS.

python3 ep2/assemble_ep2.py [--preview]   (English)   (preview uses out/ep2/preview stills, 540x960, no audio master)
"""
import os, sys, json, math, subprocess, difflib, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__)); BS = os.path.dirname(HERE)
sys.path.insert(0, HERE)
EN = True                          # all episodes are English (the Thai take was removed)
from script_en import LINES
OUT = os.path.join(BS, "out", "ep2"); VO = os.path.join(HERE, "vo_en" if EN else "vo"); SFX = os.path.join(HERE, "sfx")
SUF = "_t" if EN else ""           # English uses the pause-tightened takes (tighten.py)
THAI = os.path.join(BS, "fonts", "kanit-latin-800-normal.woff")   # captions are English
LATIN = os.path.join(BS, "fonts", "kanit-latin-800-normal.woff")
PREVIEW = "--preview" in sys.argv
SRC = os.path.join(OUT, "preview" if PREVIEW else "shots")
DST = os.path.join(OUT, ("final_prev" if PREVIEW else "final") + ("_en" if EN else "")); os.makedirs(DST, exist_ok=True)
FPS = 24; W, H = (540, 960) if PREVIEW else (1080, 1920)
TEMPO = 1.04 if EN else 1.08

# extra silence after a line (s)
GAP = {"L02": 0.55, "L05": 0.25, "L09": 0.3, "L11": 0.25, "L12": 0.35, "L13": 0.95, "L15": 0.3, "L16": 0.35,
       "L17": 0.2, "L18": 0.35, "L20": 0.15, "L21": 0.25, "L22": 0.9}
DEFAULT_GAP = 0.16

# shots per line: (shot, share of the line, move)   move = (zoom0, zoom1, panx0, pany0, panx1, pany1, shake)
P = (1.0, 1.08, 0, 0, 0, 0, 0)
SHOTLIST = {
    "L01": [("S01", 0.55, (1.0, 1.10, 0, 0.02, 0, -0.02, 0)), ("S02", 0.45, (1.04, 1.16, 0, 0, 0, 0, 0.002))],
    "L02": [("S03", 0.42, (1.0, 1.12, 0, 0, 0, 0, 0)), ("S04", 0.58, (1.15, 1.0, 0, 0, 0, 0, 0))],
    "L03": [("S05", 1.0, (1.0, 1.1, 0, 0.03, 0, -0.02, 0.0025))],
    "L04": [("S06", 1.0, (1.0, 1.1, 0, 0, 0, 0, 0))],
    "L05": [("S08", 0.55, (1.0, 1.1, 0, 0.03, 0, -0.03, 0)), ("S09", 0.45, (1.12, 1.0, 0, 0, 0, 0, 0))],
    "L06": [("S10", 0.55, (1.0, 1.08, 0, 0, 0, -0.02, 0)), ("S11", 0.45, (1.0, 1.12, 0, 0, 0, 0, 0))],
    "L07": [("S12", 0.6, (1.0, 1.15, 0, 0, 0, 0, 0)), ("S13", 0.4, (1.05, 1.0, 0, 0, 0, 0, 0))],
    "L08": [("S14", 1.0, (1.0, 1.1, 0, 0, 0, 0, 0))],
    "L09": [("S15", 0.5, (1.0, 1.08, 0, 0.02, 0, -0.02, 0)), ("S16", 0.5, (1.0, 1.12, 0, 0, 0, 0, 0))],
    "L10": [("S09", 0.4, (1.0, 1.1, 0, 0, 0, 0, 0)), ("S17", 0.33, (1.0, 1.08, 0, 0, 0, 0, 0)),
            ("S18", 0.27, (1.12, 1.0, 0, 0, 0, 0, 0))],
    "L11": [("S19", 0.6, (1.0, 1.06, 0, 0, 0, 0, 0)), ("S20", 0.4, (1.0, 1.1, 0, 0, 0, 0, 0))],
    "L12": [("S21", 0.45, (1.05, 1.12, 0, 0, 0, 0, 0.004)), ("S22", 0.55, (1.0, 1.04, 0, 0, 0, 0, 0))],
    "L13": [("S23", 1.0, (1.0, 1.25, 0, 0, 0, 0, 0))],
    "L14": [("S25", 1.0, (1.0, 1.14, 0, 0.02, 0, -0.02, 0))],
    "L15": [("S26", 1.0, (1.0, 1.06, 0, 0, 0, 0, 0))],
    "L16": [("S27", 0.6, (1.0, 1.12, 0, 0, 0, 0, 0)), ("S28", 0.4, (1.02, 1.1, 0, 0, 0, 0, 0.002))],
    "L17": [("S29", 0.55, (1.0, 1.15, 0, 0, 0, 0, 0)), ("S30", 0.45, (1.0, 1.08, 0, 0.03, 0, -0.03, 0.002))],
    "L18": [("S31", 1.0, (1.0, 1.03, 0, 0, 0, 0, 0.003))],
    "L19": [("S32", 1.0, (1.0, 1.15, 0, 0, 0, 0, 0))],
    "L20": [("S33", 1.0, (1.0, 1.05, 0, 0, 0, 0, 0))],
    "L21": [("S34", 0.62, (1.0, 1.12, 0, 0, 0, 0, 0)), ("S35", 0.38, (1.0, 1.1, 0, 0, 0, 0, 0.003))],
    "L22": [("S36", 1.0, (1.0, 1.3, 0, 0, 0, 0, 0.002))],
    "L23": [("END", 1.0, (1.0, 1.0, 0, 0, 0, 0, 0))],
}
GRADE = {"S10": "past", "S11": "past", "S12": "past", "S24": "freeze", "S25": "freeze", "S26": "freeze",
         **{f"S{k}": "reveal" for k in range(27, 37)}}

FLIP = {"S29", "S34", "S36"}   # puddle reflections: shown the way the kid sees them

# caption chunks (| separates what is shown at once)
CAPS = {
    "L01": "ในเมืองนี้|ถ้าใคร|มองท้องฟ้า|ตอนเที่ยงตรง|คนคนนั้น|จะหายไป|ตลอดกาล",
    "L02": "และตอนนี้|เหลืออีก|สิบวินาที|จะเที่ยง|ต้น|ยังยืนอยู่|กลางถนน|คนเดียว",
    "L03": "ทุกวัน|พอใกล้เที่ยง|ไซเรน|จะดัง|ทั่วเมือง",
    "L04": "ทุกคน|ต้องวิ่ง|เข้าบ้าน|ปิดม่าน|แล้วก้มหน้า|นิ่งๆ|หนึ่งนาที",
    "L05": "ไม่มีใครรู้|ว่าบนฟ้า|มีอะไร|เพราะคน|ที่เคยเห็น|ไม่เคย|กลับมาเล่า",
    "L06": "ปีที่แล้ว|พี่ภูมิ|พี่ชาย|ของต้น|แอบออกไป|มอง",
    "L07": "เขาหายไป|เหลือไว้แค่|หมวก|ใบเดียว|กลางถนน",
    "L08": "ทุกคนบอกว่า|พี่ภูมิ|ทำผิดกฎเอง|แต่ต้น|ไม่เชื่อ",
    "L09": "เพราะ|ทุกคืน|เขาได้ยิน|เสียงพี่|เรียกชื่อเขา|ลงมา|จากฟ้า",
    "L10": "กฎบอกว่า|ห้ามมอง|ท้องฟ้า|แต่ไม่ได้|บอกว่า|ห้ามมอง|แอ่งน้ำ",
    "L11": "ต้นเทน้ำ|ลงบนถนน|จนเป็นแอ่ง|แล้ว|ยืนรอ",
    "L12": "ไซเรน|ดังขึ้น|ทุกบ้าน|ปิดม่าน|พร้อมกัน",
    "L13": "แล้ว|เที่ยงตรง|ก็มาถึง",
    "L14": "ทุกอย่าง|หยุดนิ่ง|นก|ค้างอยู่|กลางอากาศ|แม้แต่ลม|ก็หยุดพัด",
    "L15": "ต้น|ค่อยๆ|ก้มลงมอง|แอ่งน้ำ",
    "L16": "ท้องฟ้า|ไม่ใช่|ท้องฟ้า|มันคือ|กระจก",
    "L17": "และอีกฝั่ง|ของกระจก|มีดวงตา|ขนาดยักษ์|กำลังจ้อง|ลงมา|ที่เมือง",
    "L18": "มือยักษ์|ยื่นลงมา|หยิบบ้าน|ทั้งหลัง|ขึ้นไป|เหมือน|ของเล่น",
    "L19": "และใน|มืออีกข้าง|คือ|พี่ภูมิ|ตัวเล็ก|นิดเดียว",
    "L20": "พี่ภูมิ|ส่ายหน้า|แล้วชี้|บอกให้|น้องหนี",
    "L21": "แต่|สายไปแล้ว|ดวงตานั้น|ค่อยๆ|หันมา|มองที่|แอ่งน้ำ",
    "L22": "มัน|เห็นต้น|แล้ว",
    "L23": "",
}
ACCENT = {"ห้ามมอง", "ท้องฟ้า", "ตอนเที่ยงตรง", "หายไป", "กระจก", "ขนาดยักษ์", "พี่ภูมิ", "แอ่งน้ำ", "หยุดนิ่ง",
          "เห็นต้น", "สิบวินาที", "หมวก", "ของเล่น", "น้องหนี"}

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

ACCENT_EN = {"NOON", "DISAPPEAR", "FOREVER", "GLASS", "GIANT", "EYE", "LEO", "PUDDLE", "FREEZES", "RUN", "SEES", "TOY",
             "SKY", "VANISHED", "ALONE", "SIREN", "TINY", "LATE"}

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
    if EN: return caption_times_en(L)
    chunks = [c for c in CAPS[L["id"]].split("|") if c]
    if not chunks: return []
    stt = "".join(c["w"] for c in L["chars"])
    script = "".join(chunks)
    sm = difflib.SequenceMatcher(None, script, stt, autojunk=False)
    m = {}
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        for k in range(i1, i2):
            m[k] = min(j2 - 1, j1 + (k - i1)) if j2 > j1 else max(0, j1 - 1)
    out = []; pos = 0
    for c in chunks:
        j = m.get(pos, 0); s = L["chars"][min(j, len(L["chars"]) - 1)]["s"]
        out.append((c, L["t0"] + max(0.0, s - L["a"]) / TEMPO)); pos += len(c)
    end = L["t0"] + L["dur"]
    for k in range(1, len(out)):                       # coarse timings: keep every chunk on screen >= 0.2 s
        if out[k][1] < out[k - 1][1] + 0.2:
            out[k] = (out[k][0], min(out[k - 1][1] + 0.2, end - 0.12))
    res = []
    for k, (c, s) in enumerate(out):
        e = out[k + 1][1] if k + 1 < len(out) else L["t0"] + L["dur"] + 0.1
        res.append((c, s, e))
    return res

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
    y = H * (0.86 if sid == "S09" else 0.70)
    tdraw(d, ((W - tw) / 2, y), text, font=f, fill=col, stroke_width=max(4, int(s / 9)), stroke_fill=(0, 0, 0))

def top_title(im, t):
    if t > 3.6: return
    a = min(1.0, t / 0.2)
    d = ImageDraw.Draw(im); sc = W / 1080
    f1 = font(66 * sc); f2 = font(104 * sc)
    l1, l2 = ("THIS TOWN HAS ONE RULE:", "NEVER LOOK UP AT NOON!") if EN else ("เมืองนี้มีกฎข้อเดียว", "ห้ามมองฟ้าตอนเที่ยง!")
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
            if last_img is None: last_img = frame_for("S36", 1.0, 5.0, 1, (1.3, 1.3, 0, 0, 0, 0, 0))
            im = end_card(last_img, t - seg["t0"])
        else:
            u = (t - seg["t0"]) / max(1e-6, seg["t1"] - seg["t0"])
            im = frame_for(seg["sid"], u, t - seg["t0"], seg["t1"] - seg["t0"], seg["move"])
            im = grade(im, GRADE.get(seg["sid"]), t)
            im = vignette(im, 0.55 if GRADE.get(seg["sid"]) == "past" else 0.35)
            # transitions: white flash in/out of the past and at noon
            for ft, ln in ((seg_start(segs, "S10"), 0.25), (seg_start(segs, "S13"), 0.2), (seg_start(segs, "S25"), 0.35),
                           (seg_start(segs, "S36"), 0.12)):
                if ft is not None and ft <= t < ft + ln:
                    im = Image.blend(im, Image.new("RGB", im.size, (255, 255, 255)), 1 - (t - ft) / ln)
            # rewind wobble into the backstory
            rs = seg_start(segs, "S05")
            if rs is not None and rs - 0.35 <= t < rs:
                k = 1 - (rs - t) / 0.35
                im = im.filter(ImageFilter.GaussianBlur(6 * k * W / 1080))
            last_img = im if seg["sid"] == "S36" else last_img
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
    cues = [  # file, start, volume, trim(dur) or None, fade-out
        ("music.mp3", 0.0, 0.30, le["L22"] + 0.05, 0.05),
        ("day.mp3", 0.0, 0.35, None, 0.5), ("day.mp3", 9.5, 0.35, None, 0.5), ("day.mp3", 19.0, 0.35, None, 0.5),
        ("tick.mp3", 0.0, 0.55, lt["L03"] - 0.4, 0.3), ("heart.mp3", 0.3, 0.45, None, 1.0),
        ("rewind.mp3", st("S05") - 0.45, 0.8, None, 0),
        ("siren.mp3", st("S05"), 0.42, 4.0, 1.2),
        ("run.mp3", st("S06"), 0.7, None, 0.3), ("curtain.mp3", st("S06") + 2.2, 0.8, None, 0),
        ("flash.mp3", st("S10") - 0.3, 0.7, None, 0), ("flash.mp3", st("S13") - 0.3, 0.5, None, 0),
        ("night.mp3", st("S15"), 0.55, st("S17") - st("S15"), 0.4), ("call.mp3", st("S15") + 1.4, 0.55, None, 0.6),
        ("day.mp3", st("S17"), 0.35, None, 0.5),
        ("pour.mp3", st("S19"), 0.7, None, 0.4),
        ("siren.mp3", st("S21"), 0.6, noon - st("S21") - 0.2, 0.15), ("curtain.mp3", st("S22") + 0.1, 0.8, None, 0),
        ("tick.mp3", st("S23") - 0.2, 0.9, noon - st("S23"), 0.05),
        ("windstop.mp3", noon - 1.6, 0.5, 1.7, 0.05), ("freeze.mp3", noon - 0.15, 1.0, None, 0.5),
        ("glass.mp3", st("S27") + 1.2, 0.8, None, 0.8), ("sting.mp3", st("S29"), 0.85, None, 0.5),
        ("lift.mp3", st("S31"), 0.95, None, 0.5), ("eye.mp3", st("S34"), 0.8, None, 0.6),
        ("heart.mp3", st("S34") + 1.0, 0.55, None, 0.6), ("hit.mp3", st("S36"), 1.0, None, 0),
        ("ending.mp3", lt["L23"] - 0.3, 0.8, None, 1.0),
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
    wav = os.path.join(OUT, "ep2_mix_en.wav" if EN else "ep2_mix.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(filt), "-map", "[a]", wav], check=True)
    return wav

if __name__ == "__main__":
    lines, total = load_lines()
    segs = build_timeline(lines, total)
    print(f"total {total:.2f}s")
    for s in segs: print(f"{s['sid']:4s} {s['t0']:6.2f}-{s['t1']:6.2f} {s['line']}")
    n = render_frames(lines, total, segs)
    wav = audio(lines, total, segs)
    name = ("ep2_preview" if PREVIEW else "ep2_never_look_up") + ("_en" if EN else "") + ".mp4"
    out = os.path.join(OUT if PREVIEW else BS, name)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", os.path.join(DST, "o%04d.png"), "-i", wav,
                    "-c:v", "libx264", "-preset", "medium", "-crf", "18" if not PREVIEW else "26", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], check=True)
    print("wrote", out)
