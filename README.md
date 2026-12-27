# Type-it

**Think it. Type it. See it.**

*English below first · [Versión en español más abajo](#español)*

## English

A title setter for zines and posters, made with hand-cut alphabets. Type a title, pick an alphabet or mix several, mess it up and download a **transparent PNG at 300 dpi**.

It runs **entirely in the browser**, with no server: download the repository and open `index.html`. The interface is in English and Spanish.

- 36 alphabets with letters, Ñ, accents, Ü, numbers and ¡ ! ¿ ? & . , : -
- One alphabet, or several mixed by letter, word or line.
- Letter height, spacing between letters, words and lines, and alignment.
- Disorder: tilt, up and down, uneven size. **Shuffle** deals it all again.
- Tap a letter to change only that one: alphabet, tilt, size, height and sideways shift.
- It tells you when a character has no piece, or when an alphabet is being enlarged beyond its real size.

To add an alphabet, see [alfabetos/LEEME.md](alfabetos/LEEME.md) (in Spanish).

### License
© DFX 2026


## Español

Compositor de títulos para fanzines y carteles, hecho con alfabetos recortados a mano. Escribe un título, elige un alfabeto o mezcla varios, desordénalo y descarga un **PNG transparente a 300 ppp**.

Funciona **entero en el navegador**, sin servidor: descarga el repositorio y abre `index.html`. La interfaz está en inglés y español.

- 36 alfabetos con letras, Ñ, tildes, Ü, números y ¡ ! ¿ ? & . , : -
- Un solo alfabeto, o varios mezclados por letra, palabra o línea.
- Altura de letra, espacio entre letras, palabras y líneas, y alineación.
- Desorden: giro, sube y baja, tamaño desigual. **Barajar** lo reparte de nuevo.
- Toca una letra para cambiar solo esa: alfabeto, giro, tamaño, altura y desplazamiento a los lados.
- Avisa si un carácter no tiene pieza o si un alfabeto se amplía por encima de su tamaño real.

### Cómo está organizado

| Carpeta | Qué hay |
|---|---|
| `alfabetos/` | Los originales: PNG recortados y sus medidas. Aquí se añaden los nuevos |
| `datos/` | Lo que carga la aplicación. Se genera con `tools/construir.py`; no se edita a mano |
| `js/`, `css/`, `assets/` | La aplicación |
| `tools/` | `medir.py` mide un alfabeto nuevo y `construir.py` lo incorpora |
| `tests/` | Pruebas de la composición: `npm test` |

Para añadir un alfabeto, sigue [alfabetos/LEEME.md](alfabetos/LEEME.md). No hay que tocar el código.

### Licencia
© DFX 2026
