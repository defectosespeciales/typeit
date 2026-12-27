#!/usr/bin/env python3
# Type-it — © DFX 2026
"""Convierte las carpetas de alfabetos/ en los archivos que lee la aplicación (datos/).

    python3 tools/construir.py              # todos
    python3 tools/construir.py 36_mi_nuevo  # solo ese (el índice se rehace siempre)
    python3 tools/construir.py --comprobar  # revisa sin escribir nada

Un alfabeto incompleto se admite y se avisa de lo que falta. Un error en las
medidas (archivo que no existe, tamaño distinto...) detiene la construcción.
"""
import argparse, base64, csv, hashlib, io, json, re, statistics, sys
from multiprocessing import Pool
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
ALFABETOS, DATOS = RAIZ / 'alfabetos', RAIZ / 'datos'
COMPLETO = 'AÁBCDEÉFGHIÍJKLMNÑOÓPQRSTUÚÜVWXYZ0123456789¡!¿?&.,:-'
MUESTRA = 'TYPE'


def leer(carpeta):
    """Devuelve (ficha del alfabeto, {carácter: ruta}, errores)."""
    errores, piezas, rutas, espacio = [], {}, {}, None
    csv_ = carpeta / 'metricas.csv'
    if not csv_.exists():
        return None, None, [f'{carpeta.name}: falta metricas.csv (ejecuta tools/medir.py)']
    with open(csv_, encoding='utf-8-sig', newline='') as f:
        for n, r in enumerate(csv.DictReader(f), 2):
            c = r['caracter']
            try:
                if c == 'espacio':
                    espacio = float(r['avance'])
                    continue
                v = [float(r[k]) for k in ('ancho', 'alto', 'linea_base', 'altura', 'inicio_x', 'avance')]
            except (TypeError, ValueError):
                errores.append(f'{carpeta.name}: medida no válida en la línea {n}')
                continue
            if len(c) != 1 or c in piezas:
                errores.append(f'{carpeta.name}: carácter repetido o no válido «{c}» (línea {n})')
                continue
            ruta = (carpeta / r['archivo']).resolve()
            if not ruta.is_relative_to(carpeta.resolve()) or not ruta.is_file():
                errores.append(f"{carpeta.name}: no existe {r['archivo']}")
                continue
            with Image.open(ruta) as im:
                if im.size != (v[0], v[1]):
                    errores.append(f"{carpeta.name}: {r['archivo']} mide {im.size}, no {v[0]:g}×{v[1]:g}")
            piezas[c] = [int(x) if x == int(x) else x for x in v]
            rutas[c] = ruta
    if not piezas:
        errores.append(f'{carpeta.name}: no tiene piezas')
        return None, None, errores
    alturas = [piezas[c][3] for c in 'EFHILMNTXZ' if c in piezas] or [p[3] for p in piezas.values()]
    cap = statistics.median(alturas)
    nombre = {}
    if (carpeta / 'alfabeto.json').exists():
        nombre = json.loads((carpeta / 'alfabeto.json').read_text(encoding='utf-8'))
    es = nombre.get('es') or re.sub(r'^\d+_', '', carpeta.name).replace('_', ' ').capitalize()
    ficha = {'id': carpeta.name, 'es': es, 'en': nombre.get('en') or es, 'cap': cap,
             'espacio': espacio if espacio is not None else round(cap * .38), 'piezas': piezas}
    return ficha, rutas, errores


def webp(im):
    o = io.BytesIO()
    im.save(o, 'WEBP', lossless=True, method=6)
    return o.getvalue()


def muestra(ficha, rutas, alto=60):
    """Imagen pequeña para el selector: MUESTRA compuesta con el alfabeto."""
    letras = [c for c in MUESTRA if c in rutas] or sorted(rutas)[:4]
    k, x, margen = alto / ficha['cap'], 0, 14
    ancho = sum(ficha['piezas'][c][5] for c in letras) * k
    lienzo = Image.new('RGBA', (round(ancho) + 2 * margen, alto + 2 * margen))
    for c in letras:
        w, h, base, _, ini, av = ficha['piezas'][c]
        im = Image.open(rutas[c]).convert('RGBA').resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
        capa = Image.new('RGBA', lienzo.size)
        capa.paste(im, (round(margen + x - ini * k), round(margen + alto - base * k)))
        lienzo.alpha_composite(capa)
        x += av * k
    return webp(lienzo)


def escribir(arg):
    ficha, rutas = arg
    datos = {c: 'data:image/webp;base64,' + base64.b64encode(webp(Image.open(r).convert('RGBA'))).decode()
             for c, r in rutas.items()}
    js = f"TI.recibir({json.dumps(ficha['id'])}, {json.dumps(datos, ensure_ascii=False, indent=0)});\n"
    (DATOS / f"{ficha['id']}.js").write_text(js, encoding='utf-8')
    (DATOS / f"{ficha['id']}.webp").write_bytes(muestra(ficha, rutas))


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('alfabeto', nargs='*')
    p.add_argument('--comprobar', action='store_true')
    a = p.parse_args()
    carpetas = sorted(d for d in ALFABETOS.iterdir() if d.is_dir() and not d.name.startswith('.'))
    desconocidos = set(a.alfabeto) - {d.name for d in carpetas}
    if desconocidos:
        sys.exit(f"No existe en alfabetos/: {', '.join(sorted(desconocidos))}")
    leidos, errores = [], []
    for d in carpetas:
        if not re.fullmatch(r'[a-z0-9_-]+', d.name):
            errores.append(f'{d.name}: usa solo minúsculas sin tilde, números, guiones y _')
        ficha, rutas, e = leer(d)
        errores += e
        if ficha:
            leidos.append((ficha, rutas))
            falta = [c for c in COMPLETO if c not in rutas]
            print(f"{d.name}: {len(rutas)} piezas" + (f" · faltan {' '.join(falta)}" if falta else ' · completo'))
    if errores:
        sys.exit('\n'.join(['', 'ERRORES'] + errores))
    if a.comprobar:
        return
    DATOS.mkdir(exist_ok=True)
    with Pool() as pool:
        pool.map(escribir, [x for x in leidos if not a.alfabeto or x[0]['id'] in a.alfabeto
                            or not (DATOS / f"{x[0]['id']}.js").exists()], chunksize=1)
    ids = {f['id'] for f, _ in leidos}
    for viejo in DATOS.iterdir():
        if viejo.name != 'indice.js' and viejo.stem not in ids:
            viejo.unlink()
    for ficha, _ in leidos:  # la versión evita que el navegador use una copia antigua
        ficha['v'] = hashlib.sha256((DATOS / f"{ficha['id']}.js").read_bytes()).hexdigest()[:8]
    lineas = ',\n'.join(json.dumps(f, ensure_ascii=False, separators=(',', ':')) for f, _ in leidos)
    (DATOS / 'indice.js').write_text(
        '/* Generado por tools/construir.py: no lo edites a mano. */\n'
        '/* piezas: [ancho, alto, linea_base, altura, inicio_x, avance] */\n'
        f'window.TI = window.TI || {{}};\nTI.ALFABETOS = [\n{lineas}\n];\n', encoding='utf-8')
    print(f'\n{len(leidos)} alfabetos en datos/')


if __name__ == '__main__':
    main()
