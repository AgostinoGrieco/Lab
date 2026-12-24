"""Dai ritratti di crea.cjs fa un foglio solo, trasparente: una riga per avversario, una colonna per espressione. Uso: python3 monta.py <cartella coi ritratti>"""
import sys, os, json
import numpy as np
from PIL import Image
D = sys.argv[1]; R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); U = json.load(open(os.path.join(D, 'umori.json'))); L, A = 192, 216
foglio = np.zeros((8 * A, len(U) * L, 4), 'float32')
leggi = lambda n: np.asarray(Image.open(os.path.join(D, n)).convert('RGB')).astype('float32') / 255
for l in range(8):
    for u, nome in enumerate(U):
        n, b = leggi(f'{l + 1}-{nome}-n.png'), leggi(f'{l + 1}-{nome}-b.png'); a = np.clip(1 - (b - n).mean(-1, keepdims=True), 0, 1); x = np.concatenate([n, a], -1) # colore già moltiplicato per l'opacità
        x = np.stack([np.asarray(Image.fromarray(x[..., k]).resize((L, A), Image.LANCZOS)) for k in range(4)], -1); foglio[l * A:(l + 1) * A, u * L:(u + 1) * L] = np.clip(x, 0, 1)
        bordo = max(x[0, :, 3].max(), x[-1, :, 3].max(), x[:, 0, 3].max(), x[:, -1, 3].max())
        if bordo > 0.02: print('ATTENZIONE: tagliata', l + 1, nome, round(float(bordo), 2))
a = foglio[..., 3:]; c = np.where(a > 0.004, foglio[..., :3] / np.maximum(a, 0.004), 0); o = Image.fromarray((np.clip(np.concatenate([c, a], -1), 0, 1) * 255).round().astype('uint8'), 'RGBA')
f = os.path.join(R, 'src/volti.webp'); o.save(f, quality=82, alpha_quality=90, method=6); print(o.size, os.path.getsize(f) // 1024, 'KB')
