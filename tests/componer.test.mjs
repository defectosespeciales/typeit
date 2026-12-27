// Type-it — © DFX 2026 · node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = globalThis;
await import('../datos/indice.js');
await import('../js/componer.js');
const { TI } = globalThis;
const base = { mezcla: 'letra', alto: 200, letras: 0, palabras: 1, interlineado: 1.4, alinear: 'izquierda', giro: 0, baile: 0, tamano: 0, semilla: 1 };
const todos = TI.ALFABETOS.map((a) => a.id);
const poner = (texto, o = {}, r) => TI.componer(texto, TI.ALFABETOS, { ...base, elegidos: [todos[0]], ...o }, r);
const letras = (c) => c.piezas.map((p) => p.car).join('');

test('todos los alfabetos escriben los títulos en español', () => {
  for (const id of todos) {
    const a = TI.ALFABETOS.find((x) => x.id === id);
    for (const texto of ['¡PINGÜINO Y\nCIGÜEÑA!', '¿QUÉ AÑO?', 'ÁÉÍÓÚ & 0123456789.', 'SÍ, NO: E-I']) {
      if ([...texto].some((c) => /\S/.test(c) && !a.piezas[c])) continue; // alfabeto incompleto
      const c = poner(texto, { elegidos: [id] });
      assert.equal(letras(c), texto.replace(/\s/g, ''), id);
      assert.deepEqual(c.omitidos, []);
    }
  }
});
test('sin desorden, las rectas de una línea comparten base', () => {
  for (const id of todos) {
    const a = TI.ALFABETOS.find((x) => x.id === id);
    const bases = poner('HEFTI', { elegidos: [id] }).piezas.map((p) => p.y + (a.piezas[p.car][2] - p.py) * p.k);
    assert.ok(Math.max(...bases) - Math.min(...bases) < 1e-6, id);
  }
});
test('la coma cuelga de la base y el guion flota sobre ella', () => {
  for (const a of TI.ALFABETOS) {
    const [, h, base] = a.piezas[','], [, hg, bg] = a.piezas['-'];
    assert.ok(h > base, `${a.id}: coma`);
    assert.ok(bg - hg / 2 > a.cap * 0.2 && bg - hg / 2 < a.cap * 0.6, `${a.id}: guion`);
  }
});
test('minúsculas, alineación y caja', () => {
  assert.equal(letras(poner('año')), 'AÑO');
  const c = poner('MMMM\nI', { alinear: 'derecha', giro: 20, baile: 0.2 });
  for (const p of c.piezas) for (const [x, y] of TI.esquinas(p)) {
    assert.ok(x >= -1e-6 && y >= -1e-6 && x <= c.ancho && y <= c.alto);
  }
  assert.equal(poner('').piezas.length, 0);
  assert.equal(poner('HOLA').ancho, poner('HOLA   ').ancho);
});
test('escribir al final no cambia lo anterior', () => {
  const o = { elegidos: todos, giro: 9 };
  const foto = (c) => c.piezas.slice(0, 4).map((p) => [p.alf, p.giro]);
  assert.deepEqual(foto(poner('HOLA', o)), foto(poner('HOLA MUNDO', o)));
});
test('mezcla por letra, palabra y línea', () => {
  const alf = (o) => poner('UNO DOS\nTRES', { elegidos: todos, ...o }).piezas.map((p) => p.alf);
  const l = alf({});
  for (let i = 1; i < l.length; i++) assert.notEqual(l[i], l[i - 1]);
  const p = alf({ mezcla: 'palabra' });
  assert.equal(new Set(p.slice(0, 3)).size, 1);
  assert.equal(new Set(p.slice(3, 6)).size, 1);
  assert.equal(new Set(alf({ mezcla: 'linea' }).slice(0, 6)).size, 1);
});
test('alfabetos incompletos', () => {
  const corto = { id: 'x', cap: 100, espacio: 38, piezas: { A: [100, 100, 100, 100, 0, 100], N: [100, 100, 100, 100, 0, 100] } };
  const lista = [corto, TI.ALFABETOS[0]];
  const solo = TI.componer('ÁÑO', lista, { ...base, elegidos: ['x'] });
  assert.equal(letras(solo), 'AN');
  assert.deepEqual([solo.sinAcento, solo.omitidos], [['Á', 'Ñ'], ['O']]);
  const dos = TI.componer('ÁÑO', lista, { ...base, elegidos: ['x', todos[0]] });
  assert.equal(letras(dos), 'ÁÑO');
});
test('retoques', () => {
  const c = poner('AB', {}, { 1: { alf: todos[5], giro: 10, tamano: 2 } });
  assert.deepEqual([c.piezas[1].alf, c.piezas[1].giro], [todos[5], 10]);
  assert.deepEqual(TI.moverRetoques({ 0: 'a', 3: 'd' }, 'ABCD', 'AXXBCD'), { 0: 'a', 5: 'd' });
  assert.deepEqual(TI.moverRetoques({ 1: 'b' }, 'ABC', 'AC'), {});
  const p = c.piezas[0];
  assert.equal(TI.piezaEn(c.piezas, p.x, p.y).pos, 0);
});
test('desplazar una letra no mueve a las demás', () => {
  const xs = (c) => c.piezas.map((p) => p.x);
  const a = xs(poner('ABC')), b = xs(poner('ABC', {}, { 1: { desplaza: -0.2 } }));
  assert.deepEqual([b[0], b[2]], [a[0], a[2]]);
  assert.ok(Math.abs(b[1] - a[1] + 0.2 * base.alto) < 1e-6);
});
