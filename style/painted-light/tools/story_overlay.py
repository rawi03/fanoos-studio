"""story_overlay.py <out.png> <title> <top_label> <bottom_label> : the strips for the poll story (same paper-strip style as the covers)"""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
out, title, la, lb = sys.argv[1:5]
W, H = 1080, 1920
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'engine', 'fonts', 'Amiri-Bold.ttf')
im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
def strip(cx, cy, text, size, pad=44):
    global im
    f = ImageFont.truetype(F, size); d = ImageDraw.Draw(im); bb = d.textbbox((0, 0), text, font=f); tw = bb[2] - bb[0]; hh = int(size * .9)
    box = (cx - tw // 2 - pad, cy - hh, cx + tw // 2 + pad, cy + hh)
    sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).rectangle((box[0], box[1] + 10, box[2], box[3] + 10), fill=170); sh = sh.filter(ImageFilter.GaussianBlur(16))
    im = Image.alpha_composite(im, Image.merge('RGBA', (Image.new('L', (W, H), 0),) * 3 + (sh,)))
    d = ImageDraw.Draw(im); d.rectangle(box, fill=(246, 231, 198, 255)); d.rectangle((box[2] - 12, box[1], box[2], box[3]), fill=(184, 74, 53, 255)); d.text((cx, cy - 3), text, font=f, fill=(44, 25, 10, 255), anchor='mm')
strip(540, 170, title, 92)
ImageDraw.Draw(im).rectangle((0, 1072, W, 1078), fill=(214, 170, 92, 255))
def right(cy, text, size=66):
    f = ImageFont.truetype(F, size); tw = ImageDraw.Draw(im).textbbox((0, 0), text, font=f)[2]; strip(1080 - 80 - tw // 2, cy, text, size, pad=40)
right(985, la); right(1795, lb)
im.save(out)
