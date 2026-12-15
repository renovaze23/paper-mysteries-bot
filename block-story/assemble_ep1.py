"""Assemble Episode 1: hook (last 2 s of chaos) + story, text overlays, sound mix -> ep1_never_jump.mp4

Output order: src frames 517..564 (hook), then 1..564. Total 612 frames = 25.5 s at 24 fps.
"""
import os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "out", "ep1", "frames")
DST = os.path.join(HERE, "out", "ep1", "final"); os.makedirs(DST, exist_ok=True)
SFX = os.path.join(HERE, "sfx")
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf"
FPS = 24
HOOK0, N = 517, 564
ORDER = list(range(HOOK0, N + 1)) + list(range(1, N + 1))

def out_t(src):            # time (s) of a story src frame in the output
    return (src - 1 + (N - HOOK0 + 1)) / FPS

def title(img, lines, y, size, prog=1.0, color=(255, 255, 255), accent=None):
    d = ImageDraw.Draw(img)
    s = int(size * (0.75 + 0.25 * min(1, prog)))
    f = ImageFont.truetype(FONT, s)
    for i, ln in enumerate(lines):
        w = d.textlength(ln, font=f)
        c = accent if (accent and i == len(lines) - 1) else color
        d.text(((1080 - w) / 2, y + i * s * 1.08), ln, font=f, fill=c, stroke_width=max(6, s // 11), stroke_fill=(0, 0, 0))

def overlay(o, src, img):
    if o < N - HOOK0 + 1:                                    # hook text
        title(img, ["HE BROKE", "THE ONLY RULE"], 250, 118, prog=(o + 1) / 4, accent=(255, 214, 64))
    s = src if o >= N - HOOK0 + 1 else None
    if s is not None:
        if 1 <= s <= 40:
            title(img, ["10 SECONDS EARLIER..."], 260, 72, prog=s / 4)
        if 214 <= s <= 252:
            title(img, ["NEVER JUMP?"], 250, 86, prog=(s - 213) / 4)
            if s >= 232:
                title(img, ["...WHY NOT."], 350, 86, prog=(s - 231) / 4, color=(255, 214, 64))
        if 536 <= s <= N:
            title(img, ["THAT'S WHY."], 260, 120, prog=(s - 535) / 4, color=(255, 214, 64))
    return img

def frames():
    for o, src in enumerate(ORDER):
        im = Image.open(os.path.join(SRC, f"f{src:04d}.png")).convert("RGB").resize((1080, 1920), Image.LANCZOS)
        overlay(o, src, im).save(os.path.join(DST, f"o{o:04d}.png"))

# (file, start_seconds, volume, trim_seconds or None, fade_out_seconds)
def cues():
    H = N - HOOK0 + 1
    return [
        ("hit.mp3", 0.0, 1.0, None, 0),
        ("scream.mp3", 0.0, 0.7, 2.0, 0.4),
        ("debris.mp3", 0.0, 0.8, 2.0, 0.3),
        ("rewind.mp3", H / FPS - 0.45, 0.9, None, 0),
        ("amb.mp3", H / FPS, 0.45, None, 0.5),
        ("amb.mp3", H / FPS + 6.0, 0.45, None, 0.5),
        ("amb.mp3", H / FPS + 12.0, 0.45, None, 0.5),
        ("amb.mp3", H / FPS + 18.0, 0.45, 5.5, 0.5),
        ("steps2.mp3", out_t(2), 0.85, out_t(97) - out_t(2), 0.4),
        ("huh.mp3", out_t(204), 1.0, None, 0),
        ("sneaky.mp3", out_t(216), 0.55, out_t(366) - out_t(216), 0.6),
        ("heh.mp3", out_t(232), 1.0, None, 0),
        ("hup.mp3", out_t(345), 1.0, None, 0),
        ("whoosh.mp3", out_t(346), 0.7, None, 0),
        ("woo.mp3", out_t(351), 0.9, None, 0),
        ("land.mp3", out_t(366), 1.0, None, 0),
        ("boing.mp3", out_t(366), 0.9, None, 0),
        ("wobble.mp3", out_t(370), 0.8, None, 0.5),
        ("uhoh.mp3", out_t(418), 1.0, None, 0),
        ("rumble.mp3", out_t(420), 1.0, None, 0.2),
        ("launch.mp3", out_t(445), 1.1, None, 0.5),
        ("scream.mp3", out_t(450), 0.85, None, 0.6),
        ("debris.mp3", out_t(468), 0.8, None, 0.6),
    ]

def mix_and_encode(path):
    total = len(ORDER) / FPS
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", os.path.join(DST, "o%04d.png")]
    fl = []
    for i, (fn, t0, vol, trim, fade) in enumerate(cues()):
        cmd += ["-i", os.path.join(SFX, fn)]
        chain = f"[{i + 1}:a]"
        parts = []
        if trim: parts.append(f"atrim=0:{trim:.3f}")
        if fade and trim: parts.append(f"afade=t=out:st={max(0, trim - fade):.3f}:d={fade}")
        parts.append(f"volume={vol}")
        ms = int(t0 * 1000)
        parts.append(f"adelay={ms}|{ms}")
        fl.append(chain + ",".join(parts) + f"[a{i}]")
    n = len(cues())
    fl.append("".join(f"[a{i}]" for i in range(n)) + f"amix=inputs={n}:normalize=0,atrim=0:{total:.3f},"
              "afade=t=out:st=%.3f:d=0.3,loudnorm=I=-14:TP=-1.5[a]" % (total - 0.3))
    cmd += ["-filter_complex", ";".join(fl), "-map", "0:v", "-map", "[a]",
            "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "192k", "-t", f"{total:.3f}", path]
    subprocess.run(cmd, check=True)

if __name__ == "__main__":
    if "--audio-only" not in sys.argv:
        frames()
    out = os.path.join(HERE, "ep1_never_jump.mp4")
    mix_and_encode(out)
    print("built", out)
