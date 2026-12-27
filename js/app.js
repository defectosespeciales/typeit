/* Type-it
 * © DFX 2026
 */
/*
 * Interfaz de Type-it (sin servidor).
 */
window.TI = window.TI || {};

(function () {
  const $ = (id) => document.getElementById(id);
  const t = (k, d) => TI.t(k, d);
  const CLAVE = 'typeit-titulo', PPP = 300;
  // Lo que admiten sin fallar los navegadores de escritorio y móviles recientes
  const MAX_LADO = 16000, MAX_AREA = 120e6;

  const porDefecto = () => ({
    texto: 'THINK IT.\nTYPE IT.\nSEE IT.',
    modo: 'varios', uno: '09_linograbado_rustico',
    varios: ['04_tramas_y_brocha', '08_sello_mixto', '09_linograbado_rustico'],
    mezcla: 'letra', alto: 200, letras: 0, palabras: 1, interlineado: 1.35, alinear: 'izquierda',
    giro: 3, baile: 0.03, tamano: 0.04, semilla: 7, retoques: {}
  });

  // Controles deslizantes: [clave, contenedor, mínimo, máximo, paso, factor, cómo se lee]
  const CONTROLES = [
    ['alto', 'ctlTamano', 50, 1200, 10, 1, (v) => `${num(v)} px · ${num((v / PPP) * 2.54, 1)} cm`],
    ['letras', 'ctlTamano', -30, 80, 1, 100, (v) => `${num(v)} %`],
    ['palabras', 'ctlTamano', 0, 300, 5, 100, (v) => `${num(v)} %`],
    ['interlineado', 'ctlTamano', 70, 250, 5, 100, (v) => `${num(v)} %`],
    ['giro', 'ctlDesorden', 0, 45, 1, 1, (v) => `${num(v)}°`],
    ['baile', 'ctlDesorden', 0, 60, 1, 100, (v) => `${num(v)} %`],
    ['tamano', 'ctlDesorden', 0, 60, 1, 100, (v) => `${num(v)} %`]
  ];
  const PIEZA = [
    ['giro', 'piezaGiro', 1, 0, (v) => `${num(v)}°`],
    ['tamano', 'piezaTamano', 100, 1, (v) => `${num(v)} %`],
    ['sube', 'piezaSube', 100, 0, (v) => `${num(v)} %`],
    ['desplaza', 'piezaDesplaza', 100, 0, (v) => `${num(v)} %`]
  ];
  const num = (v, d = 0) => v.toLocaleString(TI.i18n.idioma, { maximumFractionDigits: d });

  const existe = (id) => TI.ALFABETOS.some((a) => a.id === id);
  const nombre = (id) => TI.ALFABETOS.find((a) => a.id === id)[TI.i18n.idioma];

  let e = leerGuardado(), comp = null, sel = null, turno = 0;
  const historia = [];

  /** Recupera el último título. Lo que no encaje (p. ej. un alfabeto retirado) vuelve a su valor inicial. */
  function leerGuardado() {
    const d = porDefecto();
    let g = null;
    try { g = JSON.parse(localStorage.getItem(CLAVE)); } catch (x) { /* sin almacenamiento */ }
    if (g && typeof g === 'object') {
      for (const k of Object.keys(d)) {
        if (typeof g[k] === typeof d[k] && Array.isArray(g[k]) === Array.isArray(d[k]) && g[k] !== null) d[k] = g[k];
      }
    }
    d.varios = d.varios.filter(existe);
    if (!existe(d.uno)) d.uno = TI.ALFABETOS[0].id;
    if (!d.varios.length) d.varios = [d.uno];
    return d;
  }
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch (x) { /* sin almacenamiento */ } };

  /** Todo cambio pasa por aquí. «grupo» junta en un solo paso de Deshacer un arrastre o una frase. */
  let ultimoGrupo = null, ultimaVez = 0;
  function cambiar(hacer, grupo = null) {
    const ahora = Date.now();
    if (!grupo || grupo !== ultimoGrupo || ahora - ultimaVez > 900) {
      historia.push(JSON.stringify(e));
      if (historia.length > 100) historia.shift();
    }
    ultimoGrupo = grupo; ultimaVez = ahora;
    hacer(e);
    guardar();
    pintar();
  }

  // ---------------------------------------------------------------------------
  // Interfaz
  // ---------------------------------------------------------------------------
  function crearControles() {
    for (const [clave, caja, min, max, paso, factor] of CONTROLES) {
      const l = document.createElement('label');
      l.htmlFor = 'c-' + clave;
      l.innerHTML = `<span data-i18n="${caja === 'ctlTamano' ? 'adj' : 'mess'}.${clave}"></span><output for="c-${clave}"></output>` +
        `<input type="range" id="c-${clave}" min="${min}" max="${max}" step="${paso}">`;
      l.querySelector('input').addEventListener('input', (ev) =>
        cambiar((s) => { s[clave] = Number(ev.target.value) / factor; }, clave));
      $(caja).appendChild(l);
    }
    for (const a of TI.ALFABETOS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'alf';
      b.dataset.id = a.id;
      const im = document.createElement('img');
      im.src = `datos/${a.id}.webp?v=${a.v}`;
      im.alt = '';
      const texto = document.createElement('span');
      b.append(im, texto);
      b.addEventListener('click', () => elegir(a.id));
      $('alfabetos').appendChild(b);
    }
  }

  function elegir(id) {
    if (e.modo === 'uno') {
      if (e.uno !== id) cambiar((s) => { s.uno = id; });
    } else if (!e.varios.includes(id)) cambiar((s) => { s.varios = [...s.varios, id]; });
    else if (e.varios.length > 1) cambiar((s) => { s.varios = s.varios.filter((x) => x !== id); });
  }

  const elegidos = () => (e.modo === 'uno' ? [e.uno] : e.varios);
  const componer = () => TI.componer(e.texto, TI.ALFABETOS, { ...e, elegidos: elegidos() }, e.retoques);

  function pintarControles() {
    if ($('texto').value !== e.texto) $('texto').value = e.texto;
    for (const [clave, , , , , factor, leer] of CONTROLES) {
      const c = $('c-' + clave), v = Math.round(e[clave] * factor);
      c.value = v;
      c.previousElementSibling.textContent = leer(v);
    }
    for (const n of ['modo', 'alinear']) {
      document.querySelectorAll(`input[name="${n}"]`).forEach((r) => { r.checked = r.value === e[n]; });
    }
    $('mezcla').value = e.mezcla;
    $('filaMezcla').hidden = $('todos').hidden = e.modo === 'uno';
    const activos = elegidos();
    document.querySelectorAll('.alf').forEach((b) => {
      b.setAttribute('aria-pressed', activos.includes(b.dataset.id));
      b.lastElementChild.textContent = nombre(b.dataset.id);
    });
    $('deshacer').disabled = !historia.length;
  }

  function pintarPieza() {
    const p = comp.piezas.find((x) => x.pos === sel);
    if (!p) sel = null;
    $('pieza').hidden = $('marco').hidden = !p;
    if (!p) return;
    const r = e.retoques[sel] || {};
    $('piezaNombre').textContent = t('piece.label', { c: p.car });
    $('piezaAlf').replaceChildren(...TI.ALFABETOS.filter((a) => a.piezas[p.car]).map((a) => new Option(nombre(a.id), a.id)));
    $('piezaAlf').value = p.alf;
    for (const [clave, id, factor, base, leer] of PIEZA) {
      const v = Math.round((r[clave] ?? base) * factor);
      $(id).value = v;
      $(id).previousElementSibling.textContent = leer(v);
    }
    $('piezaQuitar').disabled = !e.retoques[sel];
    marcar(p);
  }

  function marcar(p) {
    const c = $('lienzo').getBoundingClientRect(), m = $('mesa').getBoundingClientRect(), f = c.width / comp.ancho;
    const xs = TI.esquinas(p).map((q) => q[0] * f), ys = TI.esquinas(p).map((q) => q[1] * f);
    const x = Math.min(...xs), y = Math.min(...ys), borde = $('mesa').clientLeft;
    Object.assign($('marco').style, {
      left: `${c.left - m.left - borde + x}px`, top: `${c.top - m.top - borde + y}px`,
      width: `${Math.max(...xs) - x}px`, height: `${Math.max(...ys) - y}px`
    });
  }

  /** Reducción necesaria para que el navegador pueda crear el PNG. */
  const reduccion = (c) => Math.min(1, MAX_LADO / Math.max(c.ancho, c.alto, 1), Math.sqrt(MAX_AREA / Math.max(1, c.ancho * c.alto)));

  function pintarAvisos() {
    const avisos = [], lista = (cs) => cs.map((c) => `«${c}»`).join(' ');
    if (comp.omitidos.length) avisos.push(t('warn.omitidos', { c: lista(comp.omitidos) }));
    if (comp.sinAcento.length) avisos.push(t('warn.sinAcento', { c: lista(comp.sinAcento) }));
    const r = reduccion(comp), w = Math.round(comp.ancho * r), h = Math.round(comp.alto * r);
    const grandes = [...new Set(comp.piezas.filter((p) => p.k * r > 1.25).map((p) => p.alf))];
    if (grandes.length) {
      avisos.push(t('warn.ampliado', { lista: grandes.map((id) => `${nombre(id)} (${num(TI.ALFABETOS.find((a) => a.id === id).cap)} px)`).join(', ') }));
    }
    if (r < 1) avisos.push(t('warn.limite', { w: num(w), h: num(h) }));
    $('avisos').replaceChildren(...avisos.map((a) => Object.assign(document.createElement('li'), { textContent: a })));
    const cm = (px) => num((px / PPP) * 2.54, 1);
    $('medidas').textContent = comp.piezas.length ? t('size', { w: num(w), h: num(h), cw: cm(w), ch: cm(h) }) : '';
    $('vacio').hidden = comp.piezas.length > 0;
    $('descargar').disabled = !comp.piezas.length;
  }

  function estado(texto, reintentar) {
    $('estado').textContent = texto;
    if (!reintentar) return;
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'link', textContent: t('retry') });
    b.addEventListener('click', pintar);
    $('estado').append(' ', b);
  }

  async function pintar() {
    const mio = ++turno, nueva = componer();
    pintarControles();
    $('mesa').classList.add('cargando');
    try {
      await TI.preparar(nueva.piezas);
    } catch (x) {
      if (mio === turno) { $('mesa').classList.remove('cargando'); estado(t('error.carga'), true); }
      return;
    }
    if (mio !== turno) return; // ya hay un cambio más reciente
    comp = nueva;
    const pantalla = $('mesa').clientWidth * Math.min(2, window.devicePixelRatio || 1);
    const escala = Math.min(1, pantalla / Math.max(1, comp.ancho), 2400 / Math.max(1, comp.alto));
    TI.dibujar($('lienzo'), comp, escala);
    $('mesa').classList.remove('cargando');
    estado('');
    pintarAvisos();
    pintarPieza();
  }

  // ---------------------------------------------------------------------------
  // Descarga
  // ---------------------------------------------------------------------------
  const nombreArchivo = () => (e.texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '') || 'type-it') + '.png';

  async function descargar() {
    const b = $('descargar'), archivo = nombreArchivo(), una = componer();
    b.disabled = true;
    b.textContent = t('downloading');
    try {
      await TI.preparar(una.piezas);
      await new Promise((r) => setTimeout(r, 30)); // deja ver el botón antes del trabajo largo
      const lienzo = document.createElement('canvas');
      TI.dibujar(lienzo, una, reduccion(una));
      const png = await TI.exportar.canvasToPng(lienzo, PPP);
      lienzo.width = lienzo.height = 0; // libera memoria en móviles
      await TI.exportar.download(png, archivo);
      estado(t('done', { f: archivo }));
    } catch (x) {
      estado(t('error.png'));
    }
    b.disabled = false;
    b.textContent = t('download');
  }

  // ---------------------------------------------------------------------------
  // Eventos
  // ---------------------------------------------------------------------------
  $('texto').addEventListener('input', (ev) => {
    if (ev.isComposing) return; // a mitad de una tilde
    const nuevo = ev.target.value.normalize('NFC');
    cambiar((s) => { s.retoques = TI.moverRetoques(s.retoques, s.texto, nuevo); s.texto = nuevo; sel = null; }, 'texto');
  });
  $('texto').addEventListener('compositionend', (ev) => ev.target.dispatchEvent(new Event('input')));
  document.querySelectorAll('input[name="modo"], input[name="alinear"]').forEach((r) =>
    r.addEventListener('change', () => cambiar((s) => { s[r.name] = r.value; })));
  $('mezcla').addEventListener('change', (ev) => cambiar((s) => { s.mezcla = ev.target.value; }));
  $('todos').addEventListener('click', () => cambiar((s) => { s.varios = TI.ALFABETOS.map((a) => a.id); }));
  $('barajar').addEventListener('click', () => cambiar((s) => { s.semilla = Math.floor(Math.random() * 1e9); }));
  $('reset').addEventListener('click', () => { sel = null; cambiar((s) => Object.assign(s, porDefecto())); });
  $('deshacer').addEventListener('click', () => {
    if (!historia.length) return;
    e = JSON.parse(historia.pop());
    ultimoGrupo = null;
    guardar();
    pintar();
  });
  $('descargar').addEventListener('click', descargar);

  $('lienzo').addEventListener('click', (ev) => {
    if (!comp) return;
    const c = $('lienzo').getBoundingClientRect(), f = comp.ancho / c.width;
    const p = TI.piezaEn(comp.piezas, (ev.clientX - c.left) * f, (ev.clientY - c.top) * f);
    sel = p && p.pos !== sel ? p.pos : null;
    pintarPieza();
  });
  $('lienzo').addEventListener('keydown', (ev) => {
    if (!comp || !comp.piezas.length) return;
    if (ev.key === 'Escape') sel = null;
    else if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
      const n = comp.piezas.length, i = comp.piezas.findIndex((p) => p.pos === sel);
      sel = comp.piezas[ev.key === 'ArrowRight' ? (i + 1) % n : (i <= 0 ? n : i) - 1].pos;
    } else return;
    ev.preventDefault();
    pintarPieza();
  });

  const retocar = (clave, valor, grupo) => cambiar((s) => {
    s.retoques = { ...s.retoques, [sel]: { ...s.retoques[sel], [clave]: valor } };
  }, grupo);
  $('piezaAlf').addEventListener('change', (ev) => retocar('alf', ev.target.value));
  for (const [clave, id, factor] of PIEZA) {
    $(id).addEventListener('input', (ev) => retocar(clave, Number(ev.target.value) / factor, id + sel));
  }
  $('piezaQuitar').addEventListener('click', () => cambiar((s) => { s.retoques = { ...s.retoques }; delete s.retoques[sel]; }));
  $('piezaCerrar').addEventListener('click', () => { sel = null; pintarPieza(); $('lienzo').focus(); });

  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => TI.i18n.cambiar(b.dataset.lang)));
  TI.i18n.alCambiar(pintar);
  let espera;
  window.addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(pintar, 150); });

  crearControles();
  TI.i18n.aplicar();
  pintar();
})();
