"""Paper Mysteries picture gate, run on the delivered mp4 (what the viewer sees).
usage: .venv/bin/python films/qa/qa_video.py films/<film> <film>.mp4 [outdir]
Checks:
  1. format: 1080x1920, 24 fps, H.264 + AAC 48 kHz, duration within 0.15 s of the film
  2. no black frames before the last 0.5 s
  6. no stretch too dark to see on a phone
  3. no single-frame flash or pop (a frame unlike both neighbours while they match each other)
  4. pacing: a new shot or big change at least every 3.5 s; no shot under 0.6 s
  5. no light pop inside a shot: a one-frame jump in brightness (a light or a shadow snapping) that is not a cut
Waivers: films/<film>/qa_waive.json, [{"t": 11.29, "check": 4, "why": "map card slides in over the shot: not a cut"}].
  Only for a flag you looked at frame by frame and found to be no defect; a waived flag within 0.15 s prints as WAIVED with its reason.
And writes, for looking at (the gate is not passed until they have been looked at):
  first.png / last.png, sheet_1s.jpg (one frame a second), captions.jpg (the caption band at every word's pop and full line,
  with the 5% edge guides), cuts.jpg (the frame before and after every cut).
"""
import sys, os, json, subprocess, numpy as np
from PIL import Image, ImageDraw
F, MP4 = sys.argv[1], sys.argv[2]; OUT = sys.argv[3] if len(sys.argv) > 3 else os.path.join(F, 'out', 'qa'); os.makedirs(OUT, exist_ok=True)
pr = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', MP4]))
vs = [s for s in pr['streams'] if s['codec_type'] == 'video'][0]; au = [s for s in pr['streams'] if s['codec_type'] == 'audio']
dur = float(pr['format']['duration']); ev = json.load(open(os.path.join(F, 'events.json'))); DUR = ev['dur']
fps = eval(vs['r_frame_rate']); ok = True
WV = os.path.join(F, 'qa_waive.json'); WAIVE = json.load(open(WV)) if os.path.exists(WV) else []
# overlay moves from the engine (a card or map sliding in or out, lightning): not cuts, not light pops, for checks 4 and 5.
# The window is the move's own length (.5 s for a slide) and no more, so a real defect next to it is still caught.
MOVES = [m for s in ev.get('shots', []) for m in s.get('moves', [])]
def moving(t, length=0): return any(m - .1 <= t + length and t <= m + .55 for m in MOVES)
def keep(check, ts):   # drop flags a reviewed waiver covers; ts are times or (time, length) pairs
    out = []
    for x in ts:
        t = x[0] if isinstance(x, tuple) else x; w = [w for w in WAIVE if w['check'] == check and abs(w['t'] - t) < .15]
        if not w and check in (4, 5) and moving(t, x[1] if isinstance(x, tuple) else 0): w = [{'why': 'an overlay slides in or out (engine moves)'}]
        if w: print('   WAIVED %s at %.2f: %s' % (check, t, w[0]['why']))
        else: out.append(x)
    return out
fmt = bool(vs['width'] == 1080 and vs['height'] == 1920 and abs(fps - 24) < .01 and vs['codec_name'] == 'h264' and au and au[0]['codec_name'] == 'aac' and au[0]['sample_rate'] == '48000' and abs(dur - DUR) < .15)
print('1 format %sx%s %.2f fps %s/%s %.2f s (film %.2f):' % (vs['width'], vs['height'], fps, vs['codec_name'], au[0]['codec_name'] if au else '-', dur, DUR), 'PASS' if fmt else 'FAIL'); ok &= fmt
# decode small grey frames
w, h = 72, 128
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', MP4, '-vf', 'scale=%d:%d,format=gray' % (w, h), '-f', 'rawvideo', '-'], capture_output=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.float32); n = len(fr); T = np.arange(n) / fps
mean = fr.mean((1, 2)); dark = (mean < 6) & (T < dur - .5); blk, i = [], 0
while i < n:   # report dark runs of 0.25 s or more (a deliberate one-frame dip is caught by check 3 instead)
    j = i
    while j < n and dark[j]: j += 1
    if j - i >= .25 * fps: blk.append((round(T[i], 2), round((j - i) / fps, 2)))
    i = j + 1
print('2 black frames:', 'PASS' if not blk else 'FAIL at %s' % blk[:10]); ok &= not blk
d = np.array([0] + [np.abs(fr[i] - fr[i - 1]).mean() for i in range(1, n)])
fl = keep(3, [round(T[i], 2) for i in range(1, n - 1) if d[i] > 12 and d[i + 1] > 12 and np.abs(fr[i + 1] - fr[i - 1]).mean() < .35 * min(d[i], d[i + 1])])
print('3 single-frame flashes/pops:', 'PASS' if not fl else 'FAIL at %s' % fl); ok &= not fl
cuts = [i for i in range(1, n) if d[i] > 18 and d[i] > 3 * np.median(d[max(1, i - 12):i + 12])]
# movement inside a shot also counts as change: accumulate difference since the last cut
segs, last, acc = [], 0, 0
for i in range(1, n):
    acc += d[i]
    if i in cuts or acc > 900: segs.append((T[last], T[i] - T[last], i in cuts)); last, acc = i, 0
segs.append((T[last], T[-1] - T[last], False))
long_ = keep(4, [(round(a, 2), round(l, 2)) for a, l, c in segs if l > 3.5]); short = keep(4, [(round(a, 2), round(l, 2)) for a, l, c in segs if l < .6 and c])
cl = [T[i] for i in cuts]; gaps = np.diff([0] + cl + [dur])
print('4 pacing: %d cuts, mean shot %.2f s, longest %.2f s;' % (len(cuts), gaps.mean(), gaps.max()), 'static stretches >3.5 s %s;' % long_, 'flash shots <0.6 s %s' % short, 'PASS' if not long_ and not short else 'FAIL'); ok &= not long_ and not short
# 5. light pops: the whole frame brightens or darkens at once (coherent: |signed mean change| close to the mean absolute change),
#    more than 6 levels in one frame, inside a shot. Moving things and cuts are incoherent (coherence .1-.4); a light or a shadow
#    snapping is coherent (.9+). Calibrated on Devil's Footprints 44.71 s: a .6 s sun swing after a cut swept a shadow off the snow.
sg = np.array([0] + [(fr[i] - fr[i - 1]).mean() for i in range(1, n)]); cs = set(c + k for c in cuts for k in (-1, 0, 1))
pops = keep(5, [round(T[i], 2) for i in range(1, n) if i not in cs and T[i] < dur - .5 and abs(sg[i]) > 6 and abs(sg[i]) > .75 * d[i]])
print('5 light pops inside a shot:', 'PASS' if not pops else 'FAIL at %s (look at the frames either side)' % pops); ok &= not pops
# 6. too dark: on a phone a night shot whose picture (above the captions) averages under 24 of 255 reads as a black screen.
#    Fails a run of 0.75 s or more (the engine's auto exposure keeps every shot above about 40).
top = fr[:, :int(h * .68)].mean((1, 2)); dk, i = [], 0
while i < n:
    j = i
    while j < n and top[j] < 24 and T[j] < dur - .5: j += 1
    if j - i >= .75 * fps: dk.append((round(T[i], 2), round((j - i) / fps, 2)))
    i = j + 1
print('6 too dark (picture above the captions under 24/255): %s' % ('PASS' if not dk else 'FAIL at %s' % dk[:10]), '(darkest second %.0f)' % min(top[k:k + int(fps)].mean() for k in range(0, max(1, n - int(fps)), int(fps)))); ok &= not dk
# sheets to look at
def grab(t, W=270):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', '%.3f' % min(max(0, t), dur - .05), '-i', MP4, '-frames:v', '1', '-vf', 'scale=%d:-2' % W, '-f', 'image2pipe', '-c:v', 'png', '-'], capture_output=True).stdout
    import io; return Image.open(io.BytesIO(r)).convert('RGB')
grab(0, 1080).save(os.path.join(OUT, 'first.png')); grab(dur - .05, 1080).save(os.path.join(OUT, 'last.png'))
def sheet(ims, labels, cols, path):
    W_, H_ = ims[0].size; S = Image.new('RGB', (cols * W_, ((len(ims) + cols - 1) // cols) * (H_ + 16)), (16, 16, 20)); dr = ImageDraw.Draw(S)
    for k, (im, lb) in enumerate(zip(ims, labels)): x, y = (k % cols) * W_, (k // cols) * (H_ + 16); S.paste(im, (x, y + 16)); dr.text((x + 4, y + 2), lb, fill=(220, 220, 220))
    S.save(path, quality=88)
ts = list(np.arange(.5, dur, 1.0)); sheet([grab(t, 200) for t in ts], ['%.1f' % t for t in ts], 10, os.path.join(OUT, 'sheet_1s.jpg'))
ims, lbs = [], []
for c in cl: ims += [grab(c - 1 / fps, 160), grab(c + .01, 160)]; lbs += ['%.2f-' % c, '%.2f+' % c]
if ims: sheet(ims, lbs, 12, os.path.join(OUT, 'cuts.jpg'))
V = {e['id']: e['t'] for e in ev['ev'] if e['type'] == 'voice'}; W_ = {l['id']: l for l in json.load(open(os.path.join(F, 'voice', 'words.json')))}
band = []
for l in sorted(V, key=V.get):
    for wd in W_[l]['words']:
        for t in (V[l] + wd['t0'] + .05, V[l] + wd['t1'] - .03):
            im = grab(t, 540); dr = ImageDraw.Draw(im); [dr.line((x, 0, x, im.size[1]), fill=(255, 0, 0)) for x in (27, 513)]
            band.append((im.crop((0, int(.66 * im.size[1]), 540, int(.81 * im.size[1]))), '%.2f %s' % (t, wd['w'])))
for k in range(0, len(band), 60): sheet([b[0] for b in band[k:k + 60]], [b[1] for b in band[k:k + 60]], 3, os.path.join(OUT, 'captions_%d.jpg' % (k // 60)))
print('sheets in', OUT, '(look at every one: first.png, last.png, sheet_1s.jpg, cuts.jpg, captions_*.jpg)')
print('PICTURE GATE', 'PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)
