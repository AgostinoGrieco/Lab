"""Dalla figura del dado (dado.png, sfondo trasparente) ricava tutte le icone. Uso: python3 monta.py <cartella con dado.png>"""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
QUI = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(QUI)); D = sys.argv[1]
C1, C2 = (216, 240, 228), (124, 196, 168)
fig = Image.open(os.path.join(D, 'dado.png')).convert('RGBA'); fig = fig.crop(fig.getbbox())
def fondo(n, c1=C1, c2=C2):
    y, x = np.mgrid[0:n, 0:n] / n; d = np.clip(np.hypot(x - .5, y - .42) / .75, 0, 1)[..., None]
    return Image.fromarray((np.array(c1) * (1 - d) + np.array(c2) * d).round().astype('uint8')).convert('RGBA')
def metti(tela, f, alto, dy=0):
    k = alto / f.height; t = f.resize((round(f.width * k), round(alto)), Image.LANCZOS); tela.alpha_composite(t, ((tela.width - t.width) // 2, round((tela.height - t.height) / 2 + dy))); return tela
def intera(n, quota=.86): return metti(fondo(n * 2), fig, n * 2 * quota).resize((n, n), Image.LANCZOS).convert('RGB')
# sagoma a una tinta per le icone a tema di Android: restano dado, tetti e pupille, si bucano muri, punti, occhi e bocca
a = np.asarray(fig).astype(float); r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
crema = (abs(r - b) < 75) & (r > 120) & (g > 110); crema = np.asarray(Image.fromarray((crema * 255).astype('uint8')).filter(ImageFilter.MinFilter(15)).filter(ImageFilter.MaxFilter(15))) > 0
# la bocca si buca, le pupille no: sono scure tutte e due, ma le pupille stanno in mezzo al bianco dell'occhio
buio = (r < 100) & (g < 75) & (b < 70) & (al > 200); fuori = Image.fromarray((crema * 255).astype('uint8')).convert('L'); bordo = Image.new('L', (fuori.width + 2, fuori.height + 2)); bordo.paste(fuori, (1, 1)); ImageDraw.floodfill(bordo, (0, 0), 128); dentro = np.asarray(bordo)[1:-1, 1:-1] == 0; pupille = np.asarray(Image.fromarray(((buio & dentro) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9))) > 0
buco = np.asarray(Image.fromarray(((crema & ~dentro | buio & ~pupille) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))) > 0; mono = np.zeros_like(a, dtype='uint8'); mono[..., :3] = 255; mono[..., 3] = np.where(buco & ~pupille, 0, al).astype('uint8'); mono = Image.fromarray(mono)
res = os.path.join(R, 'android/app/src/main/res')
for dpi, k in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
    n = int(108 * k); d = os.path.join(res, 'mipmap-' + dpi); os.makedirs(d, exist_ok=True)
    metti(Image.new('RGBA', (n, n)), fig, 61 * k).save(os.path.join(d, 'ic_launcher_foreground.png'), optimize=True)
    metti(Image.new('RGBA', (n, n)), mono, 58 * k).save(os.path.join(d, 'ic_launcher_monochrome.png'), optimize=True)
ios = os.path.join(R, 'ios/App/App/Assets.xcassets')
intera(1024).save(os.path.join(ios, 'AppIcon.appiconset/AppIcon-512@2x.png'), optimize=True)
sp = Image.new('RGBA', (2732, 2732), (185, 211, 198, 255)); metti(sp, fig, 620).convert('RGB').quantize(128, dither=Image.Dither.NONE).save(os.path.join(ios, 'Splash.imageset/splash.png'), optimize=True)
json.dump({"images": [{"idiom": "universal", "filename": "splash.png"}], "info": {"author": "xcode", "version": 1}}, open(os.path.join(ios, 'Splash.imageset/Contents.json'), 'w'), indent=2)
os.makedirs(os.path.join(R, 'store/immagini'), exist_ok=True); intera(512).convert('RGBA').save(os.path.join(R, 'store/immagini/icona-512.png'), optimize=True) # Google la vuole a 32 bit
f = fig.copy(); f.thumbnail((900, 900), Image.LANCZOS); f.save(os.path.join(R, 'store/immagini/dado.png'), optimize=True)
