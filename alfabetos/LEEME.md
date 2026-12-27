# Añadir un alfabeto

Cada alfabeto es una carpeta con PNG de fondo transparente, recortados:

```
35_nombre_del_alfabeto/      minúsculas sin tilde, números y _ ; el número da el orden
  alfabeto.json              {"es": "Nombre", "en": "Name"}
  letras/                    A.png … Z.png, A_tilde, E_tilde, I_tilde, O_tilde, U_tilde, U_dieresis, N_tilde
  numeros/                   0.png … 9.png
  signos/                    exclamacion_abre, exclamacion_cierra, interrogacion_abre, interrogacion_cierra, ampersand, punto,
                             coma, dos_puntos, guion
  metricas.csv               las medidas; lo crea medir.py
```

**No tiene que estar completo.** Si falta una pieza, la aplicación la toma de otro de los alfabetos elegidos y, si ninguno la tiene, avisa.

También se admiten otros signos: `punto_y_coma`, `comillas`, `apostrofo`, `barra`, `parentesis_abre`, `parentesis_cierra`, `mas`, `arroba`, `almohadilla`, `euro` y `C_cedilla`.

## Pasos

```
pip install -r tools/requirements.txt
python3 tools/medir.py 35_nombre_del_alfabeto --hoja revision.png
python3 tools/construir.py 35_nombre_del_alfabeto
npm test
```

1. `medir.py` calcula la línea base, la altura y el hueco de cada pieza. **Mira la hoja**: la línea roja debe pasar por el pie de las letras y la azul por arriba, sin contar tildes, papel, salpicaduras ni goteo.
2. Si alguna sale mal, corrígela en `correcciones.json`, dentro de la carpeta, y repite con `--sobrescribir`:
   `{"letras/J": {"linea_base": 357}, "numeros/7": {"linea_base": 250, "altura": 246}}`
3. Si las letras quedan muy separadas o muy juntas, cambia `--hueco` (0.07 por defecto; 0.02 va bien con letras muy ornamentadas).
4. `construir.py` revisa las medidas y lo incorpora a la aplicación.

Las medidas de los alfabetos 00 a 34 ya están revisadas, algunas a mano: no las rehagas con `medir.py`.

## Medidas de metricas.csv

En píxeles del PNG. Con el cursor en X y la línea base en Y:
izquierda = X − `inicio_x`, arriba = Y − `linea_base`, X siguiente = X + `avance`.
`altura` es la de la letra sobre la base, sin tilde. La fila `espacio` da el avance entre palabras.
