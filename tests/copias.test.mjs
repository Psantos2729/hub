// Dos aparatos y una nube de mentira: nada de lo hecho en uno se pierde por lo hecho en el otro.
import assert from 'node:assert/strict';
import test from 'node:test';
import { esVieja, juntar, seEncogio } from '../js/juntar.js';
import { crearCopiador } from '../js/nube.js';

const copia = (x) => (x === undefined ? undefined : structuredClone(x));
function nubeFalsa() {
  const filas = {};
  const n = { filas, viva: true, enMedio: null, async versiones() { if (!n.viva) throw new Error('sin internet'); return Object.fromEntries(Object.entries(filas).map(([k, f]) => [k, f.version])); },
    async leer(k) { return copia(filas[k]); },
    async crear(k, datos) { if (filas[k]) return null; filas[k] = { datos: copia(datos), version: 1 }; return 1; },
    async cambiar(k, datos, version) { const f = n.enMedio; n.enMedio = null; f?.(); if (filas[k].version !== version) return null; filas[k] = { datos: copia(datos), version: version + 1 }; return version + 1; } };
  return n;
}
function aparato(nube) {
  const g = new Map(), c = new Map();
  const copiar = crearCopiador({ nube, alDia: async (_, x) => copia(x), guardado: { getItem: (k) => g.get(k) ?? null, setItem: (k, v) => g.set(k, v) },
    caja: { leer: async (k) => copia(c.get(k)), guardar: async (k, v) => { c.set(k, copia(v)); } } });
  return { copiar, ver: (k = 'cibercurso') => JSON.parse(g.get(k) ?? 'null'), pon: (x, k = 'cibercurso') => g.set(k, JSON.stringify(x)), borra: (k) => g.delete(k) };
}
const curso = (lecciones = [], practice = {}, mas = {}) => ({ state: { version: 1, lessonsRead: lecciones, practice, mastery: {}, attempts: [], running: {}, ...mas }, version: 1 });
const intento = (code, tests_passed) => ({ code, tests_passed, tests_total: 3 });

test('lo hecho en cada aparato queda en los dos', async () => {
  const nube = nubeFalsa(), [lap, cel] = [aparato(nube), aparato(nube)];
  lap.pon(curso(['L1']));
  await lap.copiar();
  assert.deepEqual((await cel.copiar()).llego, ['cibercurso']); // el celular estaba vacío
  lap.pon(curso(['L1', 'L2'], { e1: intento('lap', 3) }));
  cel.pon(curso(['L1', 'L3'], { e1: intento('cel', 1), e2: intento('x', 2) }));
  await lap.copiar(); await cel.copiar(); await lap.copiar();
  assert.deepEqual(lap.ver(), cel.ver());
  assert.deepEqual([...lap.ver().state.lessonsRead].sort(), ['L1', 'L2', 'L3']);
  assert.deepEqual(lap.ver().state.practice, { e1: intento('lap', 3), e2: intento('x', 2) }); // pieza entera: el código que sí pasó
  const v = nube.filas.cibercurso.version;
  await lap.copiar(); await cel.copiar();
  assert.equal(nube.filas.cibercurso.version, v); // sin cambios no se escribe
});

test('una app que seguía abierta con lo de antes no borra lo que llegó', async () => {
  const nube = nubeFalsa(), [lap, cel] = [aparato(nube), aparato(nube)];
  lap.pon(curso(['L1'])); await lap.copiar(); await cel.copiar();
  lap.pon(curso(['L1', 'L2'])); await lap.copiar();
  await cel.copiar();
  assert.deepEqual(cel.ver().state.lessonsRead, ['L1', 'L2']);
  cel.pon(curso(['L1', 'L9'])); // guardó con lo que tenía en memoria, sin L2
  await cel.copiar();
  cel.pon(curso(['L1', 'L9', 'L8'])); // y otra vez
  await cel.copiar(); await lap.copiar();
  assert.deepEqual([...cel.ver().state.lessonsRead].sort(), ['L1', 'L2', 'L8', 'L9']);
  assert.deepEqual(lap.ver(), cel.ver());
});

test('ni aunque hayan llegado varias copias mientras seguía abierta', async () => {
  const nube = nubeFalsa(), [lap, cel] = [aparato(nube), aparato(nube)];
  lap.pon(curso(['L1'])); await lap.copiar(); await cel.copiar();
  for (const l of ['L2', 'L3', 'L4']) { lap.pon(curso([...lap.ver().state.lessonsRead, l])); await lap.copiar(); await cel.copiar(); }
  cel.pon(curso(['L1', 'L9']));
  await cel.copiar();
  assert.deepEqual([...cel.ver().state.lessonsRead].sort(), ['L1', 'L2', 'L3', 'L4', 'L9']);
});

test('no cambia la app que está a la vista, pero sí sube lo suyo', async () => {
  const nube = nubeFalsa(), [lap, cel] = [aparato(nube), aparato(nube)];
  lap.pon(curso(['L1'])); await lap.copiar(); await cel.copiar();
  lap.pon(curso(['L1', 'L2'])); await lap.copiar();
  cel.pon(curso(['L1', 'L3']));
  assert.deepEqual((await cel.copiar({ enUso: () => true })).llego, []);
  assert.deepEqual(cel.ver().state.lessonsRead, ['L1', 'L3']);
  assert.deepEqual([...nube.filas.cibercurso.datos.state.lessonsRead].sort(), ['L1', 'L2', 'L3']);
  cel.pon(curso(['L1', 'L3', 'L4']));
  assert.deepEqual((await cel.copiar()).llego, ['cibercurso']);
  assert.deepEqual([...cel.ver().state.lessonsRead].sort(), ['L1', 'L2', 'L3', 'L4']);
});

test('borrar en uno se borra en el otro, pero un cambio le gana a un borrado', () => {
  const s = (...t) => ({ sections: [{ id: 's', name: 'Tareas', tasks: t }] });
  const [a, b, c] = ['a', 'b', 'c'].map((id) => ({ id, name: id, done: false }));
  assert.deepEqual(juntar('dailyTracker', s(a, b), s(a), s(a, b, c)), s(a, c));
  assert.deepEqual(juntar('dailyTracker', s(a, b), s(a), s(a, { ...b, done: true })), s(a, { ...b, done: true }));
  assert.deepEqual(juntar('dailyTracker', s(a), s({ ...a, name: 'nuevo' }), s({ ...a, done: true })), s({ id: 'a', name: 'nuevo', done: true }));
});

test('listas sin id: dos partidas iguales cuentan dos veces y quedan por fecha', () => {
  const p = (date, score) => ({ date, score }), en = (...sessions) => ({ cognitiveGames: { kims: { sessions } } });
  assert.deepEqual(juntar('dailyTracker', en(p('1', 9)), en(p('1', 9), p('3', 5)), en(p('1', 9), p('1', 9), p('2', 7))), en(p('1', 9), p('1', 9), p('2', 7), p('3', 5)));
});

test('la primera vez: los cursos se juntan y Daily Tracker pregunta', async () => {
  const nube = nubeFalsa(), [lap, cel] = [aparato(nube), aparato(nube)];
  lap.pon(curso(['L1'])); cel.pon(curso(['L2']));
  lap.pon({ version: 15, a: 'laptop' }, 'dailyTracker'); cel.pon({ version: 15, a: 'ejemplo' }, 'dailyTracker');
  await lap.copiar();
  const r = await cel.copiar();
  assert.deepEqual([...cel.ver().state.lessonsRead].sort(), ['L1', 'L2']);
  assert.equal(r.elegir.dailyTracker.nube.a, 'laptop');
  assert.equal(cel.ver('dailyTracker').a, 'ejemplo'); // hasta que conteste, no se toca
  await cel.copiar({ elegido: { dailyTracker: 'nube' } });
  assert.equal(cel.ver('dailyTracker').a, 'laptop');
  assert.deepEqual((await cel.copiar()).elegir, {});
});

test('una app que empezó de cero no vacía la nube: pregunta', async () => {
  const nube = nubeFalsa(), lap = aparato(nube);
  const mucho = curso(Array.from({ length: 300 }, (_, i) => `leccion-${i}`));
  lap.pon(mucho); await lap.copiar();
  lap.pon(curso());
  assert.ok((await lap.copiar()).elegir.cibercurso);
  assert.deepEqual(nube.filas.cibercurso.datos, mucho);
  lap.borra('cibercurso'); // y si el navegador lo borró, vuelve de la nube
  await lap.copiar();
  assert.deepEqual(lap.ver(), mucho);
  assert.equal(seEncogio(mucho, curso()), true);
});

test('otro aparato guarda en medio, no hay internet, versiones distintas', async () => {
  const nube = nubeFalsa(), [lap, cel] = [aparato(nube), aparato(nube)];
  lap.pon(curso(['L1'])); await lap.copiar(); await cel.copiar();
  cel.pon(curso(['L1', 'L3']));
  nube.enMedio = () => { nube.filas.cibercurso = { datos: curso(['L1', 'L2']), version: 2 }; };
  await cel.copiar();
  assert.deepEqual([...cel.ver().state.lessonsRead].sort(), ['L1', 'L2', 'L3']);
  nube.viva = false;
  await assert.rejects(cel.copiar(), /sin internet/);
  nube.viva = true;
  nube.filas.cibercurso = { datos: { ...curso(['L7']), version: 2 }, version: 9 };
  const antes = cel.ver();
  assert.ok((await cel.copiar()).fallas.cibercurso);
  assert.deepEqual(cel.ver(), antes);
});

test('esVieja no confunde un cambio normal', () => {
  assert.equal(esVieja({ a: 1 }, { a: 2 }, { a: 1, b: 5 }), true);
  assert.equal(esVieja({ a: 1, c: 1 }, { a: 2, c: 3 }, { a: 2, c: 1 }), false);
  assert.equal(esVieja({ a: 1 }, { a: 1 }, { a: 1 }), false);
});
