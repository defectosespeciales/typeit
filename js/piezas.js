/* Type-it
 * © DFX 2026
 */
/*
 * Carga de los alfabetos. Cada uno es un archivo datos/<id>.js con sus piezas
 * dentro, que solo se pide cuando se usa. Así la descarga del PNG funciona
 * también al abrir index.html desde el disco, sin servidor.
 */
window.TI = window.TI || {};

(function () {
  const datos = {}, pedidos = {}, imagenes = {};

  TI.recibir = (id, piezas) => { datos[id] = piezas; };

  function cargar(alf) {
    if (!pedidos[alf.id]) {
      pedidos[alf.id] = new Promise((bien, mal) => {
        const s = document.createElement('script');
        const fallo = () => { delete pedidos[alf.id]; s.remove(); mal(new Error(alf.id)); };
        s.src = `datos/${alf.id}.js?v=${alf.v}`;
        s.onload = () => (datos[alf.id] ? bien() : fallo());
        s.onerror = fallo;
        document.head.appendChild(s);
      });
    }
    return pedidos[alf.id];
  }

  /** Deja listas las imágenes que necesita una composición. */
  async function preparar(piezas) {
    const ids = [...new Set(piezas.map((p) => p.alf))];
    await Promise.all(ids.map((id) => cargar(TI.ALFABETOS.find((a) => a.id === id))));
    await Promise.all(piezas.map((p) => {
      const clave = p.alf + '/' + p.car;
      if (!imagenes[clave]) {
        imagenes[clave] = new Promise((bien, mal) => {
          const im = new Image();
          im.onload = () => { imagenes[clave].lista = im; bien(im); };
          im.onerror = () => { delete imagenes[clave]; mal(new Error(clave)); };
          im.src = datos[p.alf][p.car];
        });
      }
      return imagenes[clave];
    }));
  }

  /** Dibuja la composición en un lienzo, a la escala que se pida. */
  function dibujar(canvas, comp, escala) {
    canvas.width = Math.max(1, Math.round(comp.ancho * escala));
    canvas.height = Math.max(1, Math.round(comp.alto * escala));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    ctx.imageSmoothingQuality = 'high';
    for (const p of comp.piezas) {
      const im = imagenes[p.alf + '/' + p.car].lista, k = p.k * escala;
      ctx.setTransform(1, 0, 0, 1, p.x * escala, p.y * escala);
      ctx.rotate((p.giro * Math.PI) / 180);
      ctx.drawImage(im, -p.px * k, -p.py * k, p.w * k, p.h * k);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  Object.assign(TI, { preparar, dibujar });
})();
