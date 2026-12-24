#!/usr/bin/env python3
"""Scrive icone e schermate di avvio di Android, iOS e Google Play da tre disegni 1024x1024 in store/art/:

  icon.png        opaco: l'icona intera (App Store e scheda di Google Play)
  icon-front.png  trasparente: solo il soggetto, dentro la zona sicura (cerchio al 61% del lato)
  icon-mono.png   sagoma bianca su trasparente, per le icone a tema di Android

Uso: python3 tools/art.py [--preview anteprima.png]     (serve Pillow: pip install pillow)
"""
import re
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'store/art'
RES = ROOT / 'android/app/src/main/res'
IOS = ROOT / 'ios/App/App/Assets.xcassets'

SIZE = 1024
SAFE = 66 / 108
DENSITIES = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
LAYER_DP = 108
# Lato del disegno nelle schermate di avvio, uguale sui due sistemi (è la misura di Android 12).
SPLASH = 288


def load(name: str, mode: str) -> Image.Image:
    image = Image.open(ART / name)
    if image.size != (SIZE, SIZE):
        sys.exit(f'{name}: deve essere {SIZE}x{SIZE}, è {image.width}x{image.height}')
    return image.convert(mode)


def check_safe_zone(name: str, image: Image.Image) -> None:
    """Le icone adattive tagliano ciò che esce dal cerchio centrale: meglio saperlo subito."""
    circle = Image.new('L', image.size, 0)
    margin = SIZE * (1 - SAFE) / 2
    ImageDraw.Draw(circle).ellipse([margin, margin, SIZE - margin, SIZE - margin], fill=255)
    outside = ImageChops.subtract(image.getchannel('A'), circle).point(lambda a: 255 if a > 16 else 0)
    if outside.getbbox():
        print(f'ATTENZIONE {name}: il soggetto esce dalla zona sicura, i bordi possono essere tagliati')


def write(image: Image.Image, path: Path, size: int, **options) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.resize((size, size), Image.Resampling.LANCZOS).save(path, **options)
    print(f'{path.relative_to(ROOT)}  {size}px  {path.stat().st_size / 1024:.0f} KB')


def background() -> Image.Image:
    """Lo stesso sfondo di drawable/ic_launcher_background.xml, per l'anteprima."""
    colors = dict(re.findall(r'name="(\w+)">(#\w{6})<', (RES / 'values/colors.xml').read_text()))
    xml = (RES / 'drawable/ic_launcher_background.xml').read_text()
    x, y, radius = (float(re.search(rf'android:{key}="([\d.]+)"', xml)[1]) for key in ('centerX', 'centerY', 'gradientRadius'))
    unit = SIZE / LAYER_DP
    fade = Image.radial_gradient('L').resize((round(radius * unit * 2),) * 2)
    mask = Image.new('L', (SIZE, SIZE), 255)
    mask.paste(fade, (round((x - radius) * unit), round((y - radius) * unit)))
    return Image.composite(Image.new('RGBA', mask.size, colors['plum']), Image.new('RGBA', mask.size, colors['plum_light']), mask)


def preview(icon: Image.Image, front: Image.Image, mono: Image.Image, path: Path) -> None:
    """Icona iOS, adattiva tonda e quadrata, a tema, avvio: come si vedranno sul telefono."""
    cell, pad = 512, 48
    # Il telefono mostra solo i 72dp centrali dei 108 di ogni livello.
    edge = round(SIZE * (1 - 72 / 108) / 2)
    crop = (edge, edge, SIZE - edge, SIZE - edge)
    themed = Image.new('RGBA', (SIZE, SIZE), '#3b2f4a')
    themed.paste(Image.new('RGBA', (SIZE, SIZE), '#e6d3f5'), (0, 0), mono)
    splash = Image.new('RGBA', (SIZE, SIZE), dict(re.findall(r'name="(\w+)">(#\w{6})<', (RES / 'values/colors.xml').read_text()))['plum'])
    splash.alpha_composite(front)
    adaptive = Image.alpha_composite(background(), front)
    cells = [(icon, 0.23), (adaptive.crop(crop), 0.5), (adaptive.crop(crop), 0.23), (themed.crop(crop), 0.5), (splash, 0.0)]
    sheet = Image.new('RGB', (len(cells) * (cell + pad) + pad, cell + 2 * pad), '#8d93a3')
    for i, (image, round_by) in enumerate(cells):
        mask = Image.new('L', (cell * 2, cell * 2), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, cell * 2 - 1, cell * 2 - 1], radius=cell * 2 * round_by, fill=255)
        sheet.paste(image.convert('RGB').resize((cell, cell)), (pad + i * (cell + pad), pad), mask.resize((cell, cell)))
    sheet.save(path)


def main() -> None:
    icon, front, mono = load('icon.png', 'RGB'), load('icon-front.png', 'RGBA'), load('icon-mono.png', 'RGBA')
    check_safe_zone('icon-front.png', front)
    check_safe_zone('icon-mono.png', mono)

    for name, scale in DENSITIES.items():
        folder = RES / f'mipmap-{name}'
        write(front, folder / 'ic_launcher_foreground.webp', round(LAYER_DP * scale), quality=92, method=6)
        write(mono, folder / 'ic_launcher_monochrome.webp', round(LAYER_DP * scale), lossless=True)
    write(front, RES / 'drawable-xxhdpi/splash.webp', SPLASH * 3, quality=92, method=6)

    write(icon, IOS / 'AppIcon.appiconset/AppIcon.png', SIZE, optimize=True)
    for scale in (2, 3):
        write(front, IOS / f'LaunchMark.imageset/LaunchMark@{scale}x.png', SPLASH * scale, optimize=True)

    write(icon.convert('RGBA'), ROOT / 'store/play-icon-512.png', 512, optimize=True)

    if '--preview' in sys.argv:
        preview(icon, front, mono, Path(sys.argv[sys.argv.index('--preview') + 1]))


main()
