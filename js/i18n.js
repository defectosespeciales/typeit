/* Type-it
 * © DFX 2026
 */
/*
 * Textos de la interfaz en inglés y español.
 * Idioma inicial: el de la dirección (?lang=es), el guardado por el usuario; si no hay, español si el navegador
 * está en español y si no, inglés.
 */
window.TI = window.TI || {};

(function () {
  const TEXTOS = {
    en: {
      'meta.title': 'Type-it · Think it. Type it. See it.',
      'lang.label': 'Language',
      'title.label': 'Your title',
      'title.hint': 'Press Enter to start a new line.',
      'alf.label': 'Alphabets',
      'alf.one': 'One',
      'alf.mix': 'Mix several',
      'alf.all': 'Select all',
      'mix.label': 'Change alphabet',
      'mix.letra': 'every letter',
      'mix.palabra': 'every word',
      'mix.linea': 'every line',
      'adj.label': 'Size and spacing',
      'adj.alto': 'Letter height',
      'adj.letras': 'Between letters',
      'adj.palabras': 'Between words',
      'adj.interlineado': 'Between lines',
      'adj.alinear': 'Align',
      'adj.izquierda': 'Left',
      'adj.centro': 'Centre',
      'adj.derecha': 'Right',
      'mess.label': 'Disorder',
      'mess.giro': 'Tilt',
      'mess.baile': 'Up and down',
      'mess.tamano': 'Uneven size',
      'shuffle': 'Shuffle',
      'undo': 'Undo',
      'reset': 'Reset all',
      'download': 'DOWNLOAD PNG',
      'downloading': 'MAKING…',
      'preview.aria': 'Your title. Tap a letter to adjust it, or use the left and right arrows.',
      'preview.empty': 'Type something to see it here.',
      'preview.hint': 'Tap a letter to adjust only that one.',
      'size': '{w} × {h} px · {cw} × {ch} cm at 300 dpi',
      'piece.label': 'Letter {c}',
      'piece.alf': 'Alphabet',
      'piece.giro': 'Tilt',
      'piece.tamano': 'Size',
      'piece.sube': 'Raise',
      'piece.desplaza': 'Shift',
      'piece.reset': 'Undo changes to this letter',
      'piece.close': 'Done',
      'warn.omitidos': 'No piece for {c}, so it has been left out.',
      'warn.sinAcento': 'No piece for {c} in these alphabets, so the plain letter is used.',
      'warn.ampliado': 'Enlarged beyond its real size, so it may look soft: {lista}.',
      'warn.limite': 'At this height the title is too big for the browser. The PNG will be {w} × {h} px.',
      'error.carga': 'An alphabet could not be loaded. Check your connection and try again.',
      'error.png': 'The PNG could not be made. Try a smaller letter height.',
      'retry': 'Try again',
      'done': 'PNG ready: {f}'
    },
    es: {
      'meta.title': 'Type-it · Think it. Type it. See it.',
      'lang.label': 'Idioma',
      'title.label': 'Tu título',
      'title.hint': 'Pulsa Intro para empezar otra línea.',
      'alf.label': 'Alfabetos',
      'alf.one': 'Uno',
      'alf.mix': 'Mezclar varios',
      'alf.all': 'Elegir todos',
      'mix.label': 'Cambiar de alfabeto',
      'mix.letra': 'en cada letra',
      'mix.palabra': 'en cada palabra',
      'mix.linea': 'en cada línea',
      'adj.label': 'Tamaño y espaciado',
      'adj.alto': 'Altura de letra',
      'adj.letras': 'Entre letras',
      'adj.palabras': 'Entre palabras',
      'adj.interlineado': 'Entre líneas',
      'adj.alinear': 'Alinear',
      'adj.izquierda': 'Izquierda',
      'adj.centro': 'Centro',
      'adj.derecha': 'Derecha',
      'mess.label': 'Desorden',
      'mess.giro': 'Giro',
      'mess.baile': 'Sube y baja',
      'mess.tamano': 'Tamaño desigual',
      'shuffle': 'Barajar',
      'undo': 'Deshacer',
      'reset': 'Restablecer todo',
      'download': 'DESCARGAR PNG',
      'downloading': 'CREANDO…',
      'preview.aria': 'Tu título. Toca una letra para ajustarla, o usa las flechas izquierda y derecha.',
      'preview.empty': 'Escribe algo para verlo aquí.',
      'preview.hint': 'Toca una letra para ajustar solo esa.',
      'size': '{w} × {h} px · {cw} × {ch} cm a 300 ppp',
      'piece.label': 'Letra {c}',
      'piece.alf': 'Alfabeto',
      'piece.giro': 'Giro',
      'piece.tamano': 'Tamaño',
      'piece.sube': 'Subir',
      'piece.desplaza': 'Desplazar',
      'piece.reset': 'Quitar los cambios de esta letra',
      'piece.close': 'Listo',
      'warn.omitidos': 'No hay pieza para {c}, así que no aparece.',
      'warn.sinAcento': 'No hay pieza para {c} en estos alfabetos, así que va sin acento.',
      'warn.ampliado': 'Ampliado por encima de su tamaño real, puede perder nitidez: {lista}.',
      'warn.limite': 'Con esta altura el título es demasiado grande para el navegador. El PNG será de {w} × {h} px.',
      'error.carga': 'No se ha podido cargar un alfabeto. Revisa la conexión y vuelve a probar.',
      'error.png': 'No se ha podido crear el PNG. Prueba con una altura de letra menor.',
      'retry': 'Volver a probar',
      'done': 'PNG listo: {f}'
    }
  };
  const CLAVE = 'typeit-idioma', avisar = [];
  let idioma = null;
  try { idioma = localStorage.getItem(CLAVE); } catch (e) { /* sin almacenamiento */ }
  const enlace = new URLSearchParams(location.search).get('lang');
  if (TEXTOS[enlace]) idioma = enlace;
  if (!TEXTOS[idioma]) idioma = /^es/i.test(navigator.language || '') ? 'es' : 'en';

  const t = (clave, datos = {}) =>
    (TEXTOS[idioma][clave] || clave).replace(/\{(\w+)\}/g, (_, k) => datos[k]);

  function aplicar() {
    document.documentElement.lang = idioma;
    document.title = t('meta.title');
    document.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = t(e.dataset.i18n); });
    document.querySelectorAll('[data-i18n-aria]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.i18nAria)));
    document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === idioma));
  }

  TI.t = t;
  TI.i18n = {
    get idioma() { return idioma; },
    aplicar,
    alCambiar: (f) => avisar.push(f),
    cambiar(nuevo) {
      if (!TEXTOS[nuevo] || nuevo === idioma) return;
      idioma = nuevo;
      try { localStorage.setItem(CLAVE, nuevo); } catch (e) { /* sin almacenamiento */ }
      aplicar();
      avisar.forEach((f) => f());
    }
  };
})();
