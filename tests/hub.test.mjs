// node --test
import assert from 'node:assert/strict';
import test from 'node:test';
import { repasosQueTocan, resumenCurso } from '../js/cursos.js';
import { cuando, diaDe, diasHasta } from '../js/fechas.js';
import { ordenar, resumenSat } from '../js/hoy.js';
import { deJarvis, idDe } from '../js/puente.js';

const M = [0, 1].map((n) => ({ id: `M0${n}`, titulo: `Mod ${n}`, posicion: n, requisitos: n ? ['M00'] : [],
  lecciones: [{ id: `M0${n}-L01`, titulo: 'Lec' }], ejercicios: [{ id: `M0${n}-E01`, titulo: 'Ej' }] }));
const con = (leidas, resueltos, dominados = [], repasos = []) => resumenCurso(M, { leidas: new Set(leidas), resueltos: new Set(resueltos), repasos,
  dominado: (m) => dominados.includes(m.id), abierto: (m) => m.requisitos.every((r) => dominados.includes(r)) });

test('primero la lección, luego el ejercicio, luego el examen', () => {
  assert.equal(con([], []).pendientes[0].ruta, 'leccion/M00-L01');
  assert.equal(con(['M00-L01'], []).pendientes[0].ruta, 'ejercicio/M00-E01');
  assert.equal(con(['M00-L01'], []).pct, 50);
  assert.equal(con(['M00-L01'], ['M00-E01']).pendientes[0].ruta, 'examen/M00');
});
test('dominar un módulo abre el siguiente y dominar todos termina', () => {
  assert.match(con([], [], ['M00']).texto, /Módulo 1/);
  assert.equal(con([], [], ['M00', 'M01']).pct, 100);
});
test('sin ningún módulo abierto no dice 100 %', () => {
  assert.equal(resumenCurso(M, { leidas: new Set(), resueltos: new Set(), dominado: () => false, abierto: () => false }).pct, 0);
});
test('un módulo sin contenido lo dice y no inventa pendientes', () => {
  const r = resumenCurso([{ ...M[0], lecciones: [], ejercicios: [] }], { leidas: new Set(), resueltos: new Set(), dominado: () => false, abierto: () => true });
  assert.match(r.texto, /sin lecciones/);
  assert.equal(r.pendientes.length, 0);
});
test('solo tocan los repasos vencidos de módulos dominados', () => {
  const f = (status, next_review_at) => ({ status, next_review_at });
  assert.deepEqual(repasosQueTocan({ a: f('mastered', '2027-01-02T00:00:00Z'), b: f('mastered', '2027-01-01T00:00:00Z'), c: f('mastered', '2028-01-01T00:00:00Z'),
    d: f('reopened', '2027-01-01T00:00:00Z'), e: f('mastered', null) }, Date.parse('2027-01-03')), ['b', 'a']);
});
test('fechas locales y frases', () => {
  assert.equal(diaDe(new Date(2027, 0, 4, 23, 59)), '2027-01-04');
  assert.equal(diasHasta('2027-01-01', '2026-12-29'), 3);
  assert.deepEqual([-2, -1, 0, 1, 5].map(cuando), ['venció hace 2 días', 'venció ayer', 'vence hoy', 'vence mañana', 'vence en 5 días']);
});
test('lo vencido va antes que la prioridad y los cursos al final', () => {
  assert.deepEqual(ordenar([{ orden: 5 }, { orden: 1 }, { orden: 0, dias: 0 }, { orden: 0, dias: -3 }]).map((x) => x.dias ?? x.orden), [-3, 0, 1, 5]);
});
test('la dirección con la que Jarvis abre el hub', () => {
  const clave = 'aB3_-'.repeat(6);
  assert.deepEqual(deJarvis(`#j=8123.${clave}&ir=/FindU/`), { clave: `8123.${clave}`, id: 'findu' });
  assert.equal(deJarvis(`#j=8123.${clave}&ir=`).id, 'hoy');
  for (const mala of ['', '#hoy', '#j=8123.corta&ir=', `#j=malo.com.${clave}&ir=`, `#j=8123.${clave}&ir=https://malo.com`]) assert.equal(deJarvis(mala), null);
  assert.equal(idDe('/no-esta/'), 'hoy');
});
test('SAT Prep: solo números, y los de otro día no cuentan como de hoy', () => {
  const sat = { fecha: '2026-12-29', examen: '2027-01-23', tarjetas: 1, errores: 0, hechas: 5, meta: 20 };
  const r = resumenSat(sat, '2026-12-29');
  assert.equal(r.texto, 'Faltan 25 días para el examen. Hoy llevas 5 de 20 preguntas');
  assert.equal(r.pct, 25);
  assert.deepEqual(r.pendientes.map((p) => p.titulo), ['Repasar 1 tarjeta', 'Contestar 15 preguntas más']);
  assert.equal(resumenSat({ ...sat, tarjetas: 0, hechas: 30 }, '2026-12-29').pendientes.length, 0);
  assert.equal(resumenSat(sat, '2026-12-30').texto, 'Faltan 24 días para el examen. Hoy no la has abierto');
  assert.equal(resumenSat({ ...sat, examen: null }, '2026-12-29').texto, 'Hoy llevas 5 de 20 preguntas');
  assert.equal(resumenSat(null, '2026-12-29'), null);
});
