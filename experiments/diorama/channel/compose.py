# Channel art for Tiny Mysteries from renders of the diorama: banner 2560x1440 (text inside the 1546x423 safe area) and an 800x800 profile image.
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
S, OUT = sys.argv[1], sys.argv[2]
TITLE, SMALL = f'{S}/fonts/PlayfairDisplay.ttf', f'{S}/fonts/SpecialElite.ttf'
CREAM, GOLD, INK = (251, 245, 234), (255, 207, 90), (10, 7, 5)

def text_shadowed(img, xy, s, font, fill, spacing=0, shadow=14, alpha=210):
    """text with a soft dark shadow, so it reads over snow and trees"""
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
    d.text((xy[0] + 4, xy[1] + 6), s, font=font, fill=(0, 0, 0, alpha), spacing=spacing)
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(shadow)))
    ImageDraw.Draw(img).text(xy, s, font=font, fill=fill, spacing=spacing)

def tracked(draw_img, x, y, s, font, fill, track):
    """letter-spaced text (PIL has no tracking); returns the end x"""
    for ch in s:
        text_shadowed(draw_img, (x, y), ch, font, fill, shadow=8); x += font.getlength(ch) + track
    return x

# ---- banner ----
b = Image.open(f'{S}/art/b3-44.jpg').convert('RGBA').resize((2560, 1440), Image.LANCZOS)
g = Image.new('L', (2560, 1440), 0); gd = ImageDraw.Draw(g)
for x in range(2560):        # darken the left, where the name sits, fading out before the farm
    gd.line([(x, 0), (x, 1440)], fill=int(170 * max(0, min(1, (1450 - x) / 900)) ** 1.3))
b.alpha_composite(Image.composite(Image.new('RGBA', b.size, (8, 9, 14, 255)), Image.new('RGBA', b.size, (0, 0, 0, 0)), g))
x0 = 560
small = ImageFont.truetype(SMALL, 84); big = ImageFont.truetype(TITLE, 146); tag = ImageFont.truetype(SMALL, 44)
tracked(b, x0 + 4, 516, 'TINY', small, GOLD, 34)
text_shadowed(b, (x0, 596), 'MYSTERIES', big, CREAM)
ImageDraw.Draw(b).line([(x0 + 8, 812), (x0 + 210, 812)], fill=GOLD, width=4)
text_shadowed(b, (x0 + 6, 838), 'Unsolved true crime, rebuilt in miniature.', tag, CREAM, shadow=8)
b.convert('RGB').save(f'{OUT}/banner-2560x1440.png', optimize=True)
# a preview with the safe areas drawn on, to check nothing important falls outside what phones show
pv = b.convert('RGB').copy(); pd = ImageDraw.Draw(pv)
pd.rectangle([507, 508, 2053, 931], outline=(255, 0, 0), width=4); pd.rectangle([0, 509, 2559, 930], outline=(0, 200, 255), width=3)
pv.resize((1280, 720)).save(f'{S}/art/banner-safe-preview.jpg', quality=88)

# ---- profile: the lit attic window with someone standing in it ----
p = Image.open(f'{S}/art/p2-37.2.jpg').convert('RGB')
cx, cy, r = 448, 445, 250
p = p.crop((cx - r, cy - r, cx + r, cy + r)).resize((800, 800), Image.LANCZOS)
v = Image.new('L', (800, 800), 0); vd = ImageDraw.Draw(v)
for k in range(60):          # a gentle vignette towards the edge of the circle YouTube cuts out
    vd.ellipse([k * 2, k * 2, 800 - k * 2, 800 - k * 2], fill=int(255 * (1 - (1 - k / 60) ** 2) * .55))
p = Image.composite(p, Image.blend(p, Image.new('RGB', p.size, (6, 7, 12)), .6), v.filter(ImageFilter.GaussianBlur(20)))
p.save(f'{OUT}/profile-800x800.png', optimize=True)
c = p.resize((98, 98), Image.LANCZOS); m = Image.new('L', (98, 98), 0); ImageDraw.Draw(m).ellipse([0, 0, 97, 97], fill=255)
pr = Image.new('RGB', (98, 98), (255, 255, 255)); pr.paste(c, (0, 0), m); pr.save(f'{S}/art/profile-98-preview.png')
print('ok')
