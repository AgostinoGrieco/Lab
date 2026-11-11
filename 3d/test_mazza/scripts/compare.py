# Affianca i render della mazza ai ritagli delle tre viste di Agostino, alla stessa scala.
# Uso: python3 compare.py <cartella render> <cartella riferimenti> <uscita.png> [vista ...]
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

BG = (0xE3, 0xE4, 0xE5)
# ritaglio nell'immagine originale e sfera nel ritaglio ingrandito 2x: centro (x, y) e diametro, in pixel
REFS = {
    "fronte": ("reference.png", (0, 800, 360, 1290), (275, 632), 470),
    "profilo": ("vista_profilo.png", (20, 780, 400, 1200), (282, 545), 432),
    "spalle": ("vista_spalle.png", (830, 860, 1183, 1300), (375, 482), 446),
}


def ref_crop(refdir, view):
    f, box, _, _ = REFS[view]
    im = Image.open(os.path.join(refdir, f)).convert("RGB").crop(box)
    return im.resize((im.width * 2, im.height * 2), Image.LANCZOS)


def mine(rdir, view, size, meta):
    _, _, (rx, ry), rdia = REFS[view]
    im = Image.open(os.path.join(rdir, "render_%s.png" % view)).convert("RGBA")
    m = meta[view]
    k = rdia / m["diam"]
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    out = Image.new("RGBA", size, BG + (255,))
    out.alpha_composite(im, (round(rx - m["cx"] * k), round(ry - m["cy"] * k))) if True else None
    return out.convert("RGB")


def label(im, text):
    d = ImageDraw.Draw(im)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
    except OSError:
        font = ImageFont.load_default()
    d.rectangle((0, 0, im.width, 34), fill=(40, 40, 44))
    d.text((10, 5), text, fill=(255, 255, 255), font=font)
    return im


def main():
    rdir, refdir, outp = sys.argv[1:4]
    views = sys.argv[4:] or list(REFS)
    meta = json.load(open(os.path.join(rdir, "views.json"), encoding="utf-8"))
    rows = []
    for v in views:
        a = ref_crop(refdir, v)
        b = mine(rdir, v, a.size, meta)
        row = Image.new("RGB", (a.width * 2 + 12, a.height), (255, 255, 255))
        row.paste(label(a, "%s: la tua immagine" % v), (0, 0))
        row.paste(label(b, "%s: mazza da zero" % v), (a.width + 12, 0))
        rows.append(row)
    w = max(r.width for r in rows)
    sheet = Image.new("RGB", (w, sum(r.height for r in rows) + 12 * (len(rows) - 1)), (255, 255, 255))
    y = 0
    for r in rows:
        sheet.paste(r, (0, y))
        y += r.height + 12
    sheet.save(outp)
    print(outp, sheet.size)


if __name__ == "__main__":
    main()
