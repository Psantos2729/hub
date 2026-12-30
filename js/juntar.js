// Junta el avance de dos aparatos comparando cada uno con la última copia que tuvieron en común. Reglas puras, con pruebas.
// Lo que cambió en un solo lado entra; lo que cambió en los dos se decide pieza por pieza, y las piezas de REGLAS nunca se mezclan por dentro.

const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
/** El mismo texto para los mismos datos, sin importar el orden de las claves. */
export const texto = (x) => JSON.stringify(x, (_, v) => (esObjeto(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
export const iguales = (a, b) => texto(a) === texto(b);

/** Piezas enteras: si las dos cambiaron, gana la que tenga más según la lista. La ruta usa * para cualquier clave. */
const REGLAS = {
  dailyTracker: { 'history.*': (x) => [x.earned], 'journal.*': (x) => [x.updatedAt] },
  cibercurso: {
    'state.practice.*': (x) => [x.tests_passed / (x.tests_total || 1)],
    'state.mastery.*': (x) => [x.status === 'mastered', x.reviews, x.best_score],
    'state.running.*': (x) => [x.attempt_id],
    'state.attempts.*': (x) => [x.submitted_at],
  },
  'prep-olimpiadas': { 'state.problems.*': (x) => [x.solved, x.score, x.at], 'state.exams.*': (x) => [Boolean(x.passedAt), x.best] },
  'universidades.decisiones.v1': { '*': (x) => [x.fecha] },
  'universidades.comparar.v1': { '': () => [] },
};

function gana(medir, aqui, nube) {
  const [a, b] = [medir(aqui), medir(nube)];
  for (let i = 0; i < a.length; i++) {
    const [x, y] = [a[i] ?? '', b[i] ?? ''];
    if (x !== y) return x > y ? aqui : nube;
  }
  return aqui;
}

/** Una lista como mapa: por id, o por contenido (contando repetidos) si sus cosas no tienen id. */
function porClave(lista) {
  const veces = new Map();
  return new Map(lista.map((x) => {
    const c = esObjeto(x) && x.id != null ? `id:${x.id}` : texto(x);
    veces.set(c, (veces.get(c) ?? 0) + 1);
    return [`${c}#${veces.get(c)}`, x];
  }));
}

const NADA = undefined;

function mezclar(base, aqui, nube, ruta, reglas, sinBase) {
  if (iguales(aqui, nube)) return aqui;
  if (!sinBase && iguales(aqui, base)) return nube;
  if (!sinBase && iguales(nube, base)) return aqui;
  // Uno lo borró y el otro lo cambió (o, sin base, solo uno lo tiene): se queda el que existe.
  if (aqui === NADA || nube === NADA) return aqui ?? nube;
  const regla = Object.entries(reglas).find(([patron]) => patron.split('.').length === ruta.length && patron.split('.').every((p, i) => p === '*' || p === ruta[i]))
    ?? (ruta.length === 0 && reglas[''] ? ['', reglas['']] : null);
  if (regla && esObjeto(aqui) && esObjeto(nube)) return gana(regla[1], aqui, nube);
  if (!regla && esObjeto(aqui) && esObjeto(nube)) {
    const b = esObjeto(base) ? base : {};
    const sale = {};
    for (const k of new Set([...Object.keys(aqui), ...Object.keys(nube)])) {
      const v = mezclar(b[k], aqui[k], nube[k], [...ruta, k], reglas, sinBase);
      if (v !== NADA) sale[k] = v;
    }
    return sale;
  }
  if (!regla && Array.isArray(aqui) && Array.isArray(nube)) {
    const [b, a, n] = [porClave(Array.isArray(base) ? base : []), porClave(aqui), porClave(nube)];
    const sale = [];
    for (const k of new Set([...a.keys(), ...n.keys()])) {
      const v = mezclar(b.get(k), a.get(k), n.get(k), [...ruta, k], reglas, sinBase);
      if (v !== NADA) sale.push(v);
    }
    if (sale.every((x) => x?.submitted_at)) return sale.sort((x, y) => (x.submitted_at < y.submitted_at ? 1 : -1)); // intentos: el último primero
    if (sale.every((x) => esObjeto(x) && x.id == null && typeof x.date === 'string')) return sale.sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0));
    return sale;
  }
  return sinBase ? nube : aqui;
}

/** `base` undefined: nunca se habían juntado; entonces nada cuenta como borrado. */
export const juntar = (clave, base, aqui, nube) => mezclar(base, aqui, nube, [], REGLAS[clave] ?? {}, base === undefined);

/**
 * ¿Lo de aquí lo escribió una copia de la app que seguía abierta con lo de antes? Pasa si, en todo lo que trajo la nube
 * (la diferencia entre `antes` y `junto`), lo de aquí sigue exactamente como antes.
 */
export function esVieja(antes, junto, aqui) {
  if (iguales(antes, junto)) return false;
  const igual = (a, j, x) => {
    if (iguales(a, j)) return true;
    if (esObjeto(a) && esObjeto(j) && esObjeto(x)) return [...new Set([...Object.keys(a), ...Object.keys(j)])].every((k) => igual(a[k], j[k], x[k]));
    if (Array.isArray(a) && Array.isArray(j) && Array.isArray(x)) {
      const [ma, mj, mx] = [a, j, x].map(porClave);
      return [...new Set([...ma.keys(), ...mj.keys()])].every((k) => igual(ma.get(k), mj.get(k), mx.get(k)));
    }
    return iguales(a, x);
  };
  return igual(antes, junto, aqui);
}

/** Demasiado perdido de golpe: casi siempre es una app que empezó de cero, no algo que Paolo quiso borrar. */
export const seEncogio = (nube, junto) => texto(nube).length > 1500 && texto(junto).length < texto(nube).length / 2;
