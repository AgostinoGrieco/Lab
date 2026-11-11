"""Join images side by side: sheet.py out.png a.png b.png ... [--cols N] [--labels]"""
import sys
from PIL import Image, ImageDraw

args = sys.argv[1:]
cols = None
if "--cols" in args:
    i = args.index("--cols"); cols = int(args[i + 1]); del args[i:i + 2]
out, paths = args[0], args[1:]
ims = [Image.open(p).convert("RGB") for p in paths]
h = min(im.height for im in ims)
ims = [im.resize((int(im.width * h / im.height), h)) for im in ims]
cols = cols or len(ims)
rows = (len(ims) + cols - 1) // cols
w = max(im.width for im in ims)
sheet = Image.new("RGB", (w * cols, h * rows), (40, 40, 40))
for k, im in enumerate(ims):
    sheet.paste(im, ((k % cols) * w, (k // cols) * h))
sheet.save(out)
print("sheet", out, sheet.size)
