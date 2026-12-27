/* Type-it
 * © DFX 2026
 */
/*
 * Composición: coloca cada pieza sobre su línea base. No toca la página,
 * así que se puede probar con Node (tests/).
 */
(function (raiz) {
  const TI = (raiz.TI = raiz.TI || {});
  const RAD = Math.PI / 180;

  /** Número al azar entre 0 y 1 que siempre es el mismo para la misma semilla, letra y canal. */
  function azar(semilla, i, canal) {
    let h = (semilla ^ Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(canal + 1, 0x85ebca6b)) | 0;
    h = Math.imul(h ^ (h >>> 16), 0x21f0aaad);
    h = Math.imul(h ^ (h >>> 15), 0x735a2d97);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  }

  const mayuscula = (c) => { const m = c.toUpperCase(); return m.length === 1 ? m : c; };
  const sinTilde = (c) => c.normalize('NFD')[0];

  /**
   * Busca con qué alfabeto y qué pieza se escribe un carácter:
   * el preferido, otro de los elegidos que la tenga, o la letra sin tilde.
   */
  function buscar(c, preferido, elegidos) {
    for (const car of [c, sinTilde(c)]) {
      if (preferido.piezas[car]) return { alf: preferido, car };
      const otro = elegidos.find((a) => a.piezas[car]);
      if (otro) return { alf: otro, car };
    }
    return null;
  }

  /**
   * texto     título, con saltos de línea
   * alfabetos todos los disponibles (datos/indice.js)
   * o         { elegidos, mezcla: letra|palabra|linea, alto, letras, palabras, interlineado,
   *             alinear, giro, baile, tamano, semilla }
   * retoques  { posición en el texto: { alf, giro, tamano, sube, desplaza } }
   *
   * Devuelve las piezas en píxeles de salida, con el origen en la esquina de la caja.
   */
  function componer(texto, alfabetos, o, retoques = {}) {
    const elegidos = o.elegidos.map((id) => alfabetos.find((a) => a.id === id)).filter(Boolean);
    const piezas = [], omitidos = new Set(), sinAcento = new Set();
    if (!elegidos.length) return { piezas, ancho: 0, alto: 0, omitidos: [], sinAcento: [] };

    let i = 0, palabra = 0, anterior = null;
    const lineas = texto.split('\n').map((t, n) => {
      const linea = [];
      let x = 0, finLinea = 0, ultimo = elegidos[0];
      palabra++;
      for (const original of t) {
        const pos = i;
        i += original.length;
        if (/\s/.test(original)) {
          x += (ultimo.espacio / ultimo.cap) * o.alto * o.palabras + o.letras * o.alto;
          palabra++;
          continue;
        }
        const c = mayuscula(original), r = retoques[pos] || {};
        // Alfabeto de esta letra
        const grupo = o.mezcla === 'linea' ? n : o.mezcla === 'palabra' ? palabra : pos;
        const candidatos = elegidos.filter((a) => a.piezas[c]);
        let opciones = candidatos.length ? candidatos : elegidos;
        if (o.mezcla === 'letra' && opciones.length > 1) opciones = opciones.filter((a) => a !== anterior);
        else if (o.mezcla !== 'letra') opciones = elegidos;
        const canal = { letra: 0, palabra: 1, linea: 2 }[o.mezcla] || 0;
        const sorteado = opciones[Math.floor(azar(o.semilla, grupo, canal) * opciones.length)];
        const forzado = r.alf && alfabetos.find((a) => a.id === r.alf);
        const hay = buscar(c, forzado || sorteado, elegidos);
        if (!hay) { omitidos.add(original); continue; }
        if (hay.car !== c) sinAcento.add(c);
        const { alf, car } = hay;
        anterior = ultimo = alf;

        const [w, h, base, altura, ini, avance] = alf.piezas[car];
        const desorden = (canal_, max) => (azar(o.semilla, pos, canal_) * 2 - 1) * max;
        const tam = (1 + desorden(5, o.tamano)) * (r.tamano || 1);
        const k = (o.alto / alf.cap) * tam;
        linea.push({
          pos, car, alf: alf.id, w, h, k,
          // punto sobre el que gira: el centro de la letra
          px: ini + avance / 2, py: base - altura / 2,
          x: x + (avance * k) / 2 + (r.desplaza || 0) * o.alto, // sin mover a las demás
          y: -(altura * k) / 2 + desorden(4, o.baile) * o.alto - (r.sube || 0) * o.alto,
          giro: desorden(3, o.giro) + (r.giro || 0)
        });
        finLinea = x + avance * k; // los espacios del final no cuentan al alinear
        x = finLinea + o.letras * o.alto;
      }
      i++; // salto de línea
      return { linea, ancho: finLinea };
    });

    const maximo = Math.max(...lineas.map((l) => l.ancho));
    const hueco = { izquierda: 0, centro: 0.5, derecha: 1 }[o.alinear] || 0;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    lineas.forEach(({ linea, ancho }, n) => {
      for (const p of linea) {
        p.x += (maximo - ancho) * hueco;
        p.y += n * o.alto * o.interlineado;
        for (const [cx, cy] of esquinas(p)) {
          x0 = Math.min(x0, cx); x1 = Math.max(x1, cx);
          y0 = Math.min(y0, cy); y1 = Math.max(y1, cy);
        }
        piezas.push(p);
      }
    });
    if (!piezas.length) { x0 = y0 = x1 = y1 = 0; }
    for (const p of piezas) { p.x -= x0; p.y -= y0; }
    return { piezas, ancho: Math.ceil(x1 - x0), alto: Math.ceil(y1 - y0), omitidos: [...omitidos], sinAcento: [...sinAcento] };
  }

  function esquinas(p) {
    const s = Math.sin(p.giro * RAD), c = Math.cos(p.giro * RAD);
    return [[0, 0], [p.w, 0], [p.w, p.h], [0, p.h]].map(([a, b]) => {
      const dx = (a - p.px) * p.k, dy = (b - p.py) * p.k;
      return [p.x + dx * c - dy * s, p.y + dx * s + dy * c];
    });
  }

  /** Pieza que hay en un punto de la composición (la de más arriba). */
  function piezaEn(piezas, x, y) {
    for (let n = piezas.length - 1; n >= 0; n--) {
      const p = piezas[n], s = Math.sin(-p.giro * RAD), c = Math.cos(-p.giro * RAD);
      const dx = x - p.x, dy = y - p.y;
      const a = (dx * c - dy * s) / p.k + p.px, b = (dx * s + dy * c) / p.k + p.py;
      if (a >= 0 && a <= p.w && b >= 0 && b <= p.h) return p;
    }
    return null;
  }

  /** Al escribir en medio del texto, los retoques siguen a su letra. */
  function moverRetoques(retoques, antes, ahora) {
    let ini = 0, fin = 0;
    const tope = Math.min(antes.length, ahora.length);
    while (ini < tope && antes[ini] === ahora[ini]) ini++;
    while (fin < tope - ini && antes[antes.length - 1 - fin] === ahora[ahora.length - 1 - fin]) fin++;
    const r = {};
    for (const [clave, v] of Object.entries(retoques)) {
      const p = Number(clave);
      if (p < ini) r[p] = v;
      else if (p >= antes.length - fin) r[p + ahora.length - antes.length] = v;
    }
    return r;
  }

  Object.assign(TI, { componer, esquinas, piezaEn, moverRetoques });
})(typeof window === 'undefined' ? globalThis : window);
