#!/usr/bin/env python3
# Type-it — © DFX 2026
"""Mide las piezas de un alfabeto nuevo y escribe su metricas.csv.

    python3 tools/medir.py 36_mi_nuevo            # mide y crea metricas.csv
    python3 tools/medir.py 36_mi_nuevo --hoja x.png  # y dibuja una hoja para revisarlo

La medida es automática: mira siempre la hoja. En ella la línea roja es la base,
la azul la altura y las marcas rosas el hueco que ocupa cada pieza. Si alguna
falla, corrígela en alfabetos/<nombre>/correcciones.json y repite, por ejemplo:

    {"letras/J": {"linea_base": 357}, "numeros/7": {"linea_base": 250, "altura": 246}}
"""
import argparse, csv, json, sys, unicodedata
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

RAIZ = Path(__file__).resolve().parent.parent
ESPECIALES = {'A_tilde': 'Á', 'E_tilde': 'É', 'I_tilde': 'Í', 'O_tilde': 'Ó', 'U_tilde': 'Ú', 'U_dieresis': 'Ü',
              'N_tilde': 'Ñ', 'ampersand': '&', 'punto': '.', 'exclamacion_abre': '¡', 'exclamacion_cierra': '!',
              'interrogacion_abre': '¿', 'interrogacion_cierra': '?', 'coma': ',', 'dos_puntos': ':',
              'punto_y_coma': ';', 'guion': '-', 'comillas': '"', 'apostrofo': "'", 'barra': '/',
              'parentesis_abre': '(', 'parentesis_cierra': ')', 'mas': '+', 'arroba': '@', 'almohadilla': '#',
              'euro': '€', 'C_cedilla': 'Ç'}
ORDEN = 'AÁBCDEÉFGHIÍJKLMNÑOÓPQRSTUÚÜVWXYZ0123456789¡!¿?&.,:-'
REDONDAS = set('CGJOQSU035689&¿')
RECTAS = 'EFHILMNTXZ'
CAMPOS = 'archivo caracter ancho alto linea_base altura inicio_x avance'.split()


def limites(m):
    ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]
    return int(xs[0]), int(ys[0]), int(xs[-1]) + 1, int(ys[-1]) + 1


def sin_motas(m, minimo):
    lab, n = ndi.label(m)
    if not n:
        return m
    t = ndi.sum(m, lab, range(1, n + 1))
    return np.isin(lab, [i + 1 for i, s in enumerate(t) if s > minimo * t.max()])


def tinta(im):
    """Máscara de la letra sin el papel recortado, la mota ni el goteo; y su tipo."""
    a, luz, h, p = im[..., 3] > 100, im[..., :3].mean(2), im.shape[0], 8
    a, luz = np.pad(a, p), np.pad(luz, p)
    clara, oscura = a & (luz > 150), a & (luz <= 110)
    silueta = ndi.binary_fill_holes(ndi.binary_closing(a, iterations=2))
    if clara.sum() / max(1, a.sum()) < .10:
        tipo, m = 'tinta', a
    else:
        dentro = lambda n: ndi.binary_erosion(silueta, iterations=n)
        borde, nucleo = dentro(max(3, h // 55)) & ~dentro(max(6, h // 22)), dentro(max(4, h // 45))
        es_papel = (clara & borde).sum() / max(1, (borde & a).sum()) > .5
        tipo, m = ('papel', oscura & nucleo) if es_papel else ('cartela', clara & nucleo)
    m = ndi.binary_closing(m, iterations=max(1, h // 110))
    r = max(3, int(h * .028))
    o = ndi.binary_opening(m, np.ones((r, r)))
    if o.sum() < .45 * m.sum():
        r = max(2, h // 130)
        o = ndi.binary_opening(m, np.ones((r, r)))
    o = sin_motas(o if o.any() else a, .03)
    return o[p:-p, p:-p], a[p:-p, p:-p], tipo


def silueta_x(a):
    o = ndi.binary_opening(np.pad(ndi.binary_closing(np.pad(a, 6), iterations=2), 1), np.ones((3, 3)))
    if not o.any():
        return 0, a.shape[1]
    x0, _, x1, _ = limites(sin_motas(o, .02))
    return max(x0 - 7, 0), min(x1 - 7, a.shape[1])


def medir(im, c):
    h, w = im.shape[:2]
    o, a, tipo = tinta(im)
    x0, y0, x1, y1 = limites(o)
    s0, s1 = silueta_x(a)
    if tipo == 'tinta':
        e = round(.01 * h)
        s0, s1 = max(0, x0 - e), min(w, x1 + e)
    if c == 'Q':  # la cola cuelga por debajo de la base
        y1 = int(np.where(o[:, :x0 + int(.47 * (x1 - x0))].any(1))[0][-1]) + 1
    base = y1 - (round(.012 * (y1 - y0)) if c in REDONDAS else 0)
    return dict(w=w, h=h, base=base, alto=base - y0, x0=s0, x1=s1, tipo=tipo)


def acentuada(m, letra, im, im_letra):
    """La tilde no cuenta en la altura. Si es la misma letra con tilde, copia sus medidas."""
    a, b = im[..., 3].astype(np.float32), im_letra[..., 3].astype(np.float32)
    y = int(b.shape[0] * .35)
    lienzo = np.pad(a, 20)
    if lienzo.shape[0] >= b.shape[0] - y and lienzo.shape[1] >= b.shape[1]:
        _, v, _, (dx, dy) = cv2.minMaxLoc(cv2.matchTemplate(lienzo, b[y:], cv2.TM_CCOEFF_NORMED))
        if v > .99:
            dx, dy = dx - 20, dy - 20 - y
            m.update(base=letra['base'] + dy, x0=letra['x0'] + dx, x1=letra['x1'] + dx)
    m['alto'] = letra['alto']


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('alfabeto')
    p.add_argument('--hoja', help='PNG de revisión')
    p.add_argument('--hueco', type=float, default=.07,
                   help='aire entre letras respecto a su altura (0.07; menos si las letras llevan mucho adorno)')
    p.add_argument('--sobrescribir', action='store_true', help='rehace un metricas.csv que ya existe')
    p.add_argument('--salida', help='otro destino para el CSV (por defecto, dentro del alfabeto)')
    a = p.parse_args()
    carpeta = RAIZ / 'alfabetos' / a.alfabeto
    destino = Path(a.salida) if a.salida else carpeta / 'metricas.csv'
    if destino.exists() and not a.salida and not a.sobrescribir:
        sys.exit(f'{destino} ya existe. Usa --sobrescribir para medir de nuevo.')
    archivos = sorted(f for f in carpeta.glob('*/*.png'))
    if not archivos:
        sys.exit(f'No hay PNG en {carpeta}/letras, numeros o signos')
    ims, M, ruta = {}, {}, {}
    for f in archivos:
        c = unicodedata.normalize('NFC', ESPECIALES.get(f.stem, f.stem))
        if len(c) != 1 or c in M:
            sys.exit(f'No sé qué carácter es {f.relative_to(carpeta)} (o está repetido). Nombres: ' + ', '.join(ESPECIALES))
        ims[c] = np.array(Image.open(f).convert('RGBA'))
        if not (ims[c][..., 3] > 100).any():
            sys.exit(f'{f.relative_to(carpeta)} está vacío')
        if (ims[c][..., 3] == 255).all():
            sys.exit(f'{f.relative_to(carpeta)} no tiene fondo transparente')
        M[c], ruta[c] = medir(ims[c], c), f.relative_to(carpeta).as_posix()
    for c in M:
        letra = unicodedata.normalize('NFD', c)[0]
        if letra != c and letra in M:
            acentuada(M[c], M[letra], ims[c], ims[letra])
    # La coma cuelga de la base y el guion flota: no se apoyan en ella como las letras
    alto = float(np.median([M[c]['alto'] for c in RECTAS if c in M] or [m['alto'] for m in M.values()]))
    if ',' in M and '.' in M and M['.']['alto'] < M[',']['alto']:
        sube = M[',']['alto'] - M['.']['alto']
        M[',']['base'] -= sube
        M[',']['alto'] -= sube
    if '-' in M:
        baja = round(.37 * alto - M['-']['alto'] / 2)
        M['-']['base'] += baja
        M['-']['alto'] += baja
    correcciones = carpeta / 'correcciones.json'
    for clave, v in (json.loads(correcciones.read_text(encoding='utf-8')) if correcciones.exists() else {}).items():
        c = next((c for c, r in ruta.items() if r == clave + '.png'), None)
        if c is None or set(v) - {'linea_base', 'altura'}:
            sys.exit(f'correcciones.json: no entiendo «{clave}»')
        if 'linea_base' in v:
            M[c]['alto'] += v['linea_base'] - M[c]['base']
            M[c]['base'] = v['linea_base']
        M[c]['alto'] = v.get('altura', M[c]['alto'])
    cap = float(np.median([M[c]['alto'] for c in RECTAS if c in M] or [m['alto'] for m in M.values()]))
    filas = []
    for c, m in M.items():
        letra = unicodedata.normalize('NFD', c)[0]
        hueco = .025 if m['tipo'] != 'tinta' else 0 if letra in 'AVTY' else a.hueco / (2 if letra in 'WLFP7' else 1)
        g = round(hueco * cap / 2) * 2
        m.update(ini=m['x0'] - g // 2, avance=m['x1'] - m['x0'] + g)
        filas.append([ruta[c], c, m['w'], m['h'], m['base'], m['alto'], m['ini'], m['avance']])
    filas.sort(key=lambda r: (ORDEN.find(r[1]) if r[1] in ORDEN else 99, r[1]))
    filas.append(['', 'espacio', '', '', '', '', '', round(cap * .38)])
    with open(destino, 'w', newline='', encoding='utf-8-sig') as f:
        csv.writer(f).writerows([CAMPOS] + filas)
    print(f'{len(M)} piezas medidas. Altura de las mayúsculas: {cap:g} px')
    falta = [c for c in ORDEN if c not in M]
    if falta:
        print('Faltan:', ' '.join(falta))
    if a.hoja:
        hoja(a.hoja, [f[1] for f in filas[:-1]], M, ims, 112 / cap)


def hoja(destino, orden, M, ims, k):
    sitio, x, y = {}, 10, 160
    for c in orden:
        w = round(M[c]['w'] * k)
        if x + w > 1590 and x > 10:
            x, y = 10, y + 200
        sitio[c] = (x, y)
        x += w + 12
    H = Image.new('RGB', (1600, y + 60), (205, 220, 205))
    d = ImageDraw.Draw(H)
    for c, (x, y) in sitio.items():
        m = M[c]
        im = Image.fromarray(ims[c]).resize((max(1, round(m['w'] * k)), max(1, round(m['h'] * k))), Image.LANCZOS)
        H.paste(im, (x, round(y - m['base'] * k)), im)
        d.line((x, y, x + im.width, y), fill='red')
        d.line((x, y - m['alto'] * k, x + im.width, y - m['alto'] * k), fill='blue')
        for e in (m['ini'], m['ini'] + m['avance']):
            d.line((x + e * k, y - 7, x + e * k, y + 7), fill='magenta', width=2)
    H.save(destino)
    print('Hoja de revisión:', destino)


if __name__ == '__main__':
    main()
