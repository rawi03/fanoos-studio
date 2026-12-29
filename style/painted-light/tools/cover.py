"""cover.py <still.jpg> <out.jpg> <title> <subtitle> [Y]: the page's paper-strip cover (cream strip, red edge, Amiri).
Y is the strip's centre (default 1240); keep it between about 400 and 1560 so it stays inside the 3:4 grid crop.
Drop shadda and other marks from the title: PIL places them wrongly."""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, out, title, sub = sys.argv[1:5]; Y = int(sys.argv[5]) if len(sys.argv) > 5 else 1240
W, H = 1080, 1920
cv = Image.open(src).convert('RGB').resize((W, H))
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'engine', 'fonts', 'Amiri-Bold.ttf')
f, f2 = ImageFont.truetype(F, 128), ImageFont.truetype(F, 50)
d = ImageDraw.Draw(cv); bb = d.textbbox((0, 0), title, font=f); tw = bb[2] - bb[0]
y = Y; strip = (W // 2 - tw // 2 - 60, y - 115, W // 2 + tw // 2 + 60, y + 115)
sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).rectangle((strip[0], strip[1] + 14, strip[2], strip[3] + 14), fill=170); sh = sh.filter(ImageFilter.GaussianBlur(22))
cv = Image.composite(Image.new('RGB', (W, H), (0, 0, 0)), cv, sh); d = ImageDraw.Draw(cv)
d.rectangle(strip, fill=(246, 231, 198)); d.rectangle((strip[2] - 14, strip[1], strip[2], strip[3]), fill=(184, 74, 53))
d.text((W // 2, y - 4), title, font=f, fill=(44, 25, 10), anchor='mm')
d.text((W // 2, y + 170), sub, font=f2, fill=(255, 236, 200), anchor='mm', stroke_width=3, stroke_fill=(20, 10, 4))
cv.save(out, quality=92)
