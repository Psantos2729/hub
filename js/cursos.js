// En qué va un curso y qué sigue. Funciones puras: las mismas reglas que usan las portadas de los cursos.

/** Módulo actual: el primero abierto que no está dominado; si todos lo están, null. */
export function moduloActual(modulos, dominado, abierto) {
  return modulos.find((m) => !dominado(m) && abierto(m)) ?? null;
}

/**
 * @param {object[]} modulos  los de data/cursos.json
 * @param {{ leidas: Set, resueltos: Set, dominado: Function, abierto: Function, repasos?: string[] }} avance
 * @param {string} rutaEjercicio  'ejercicio' o 'problema'
 */
export function resumenCurso(modulos, avance, rutaEjercicio = 'ejercicio') {
  const { leidas, resueltos, dominado, abierto, repasos = [] } = avance;
  const dominados = modulos.filter(dominado).length;
  const pendientes = repasos.flatMap((id) => {
    const m = modulos.find((x) => x.id === id);
    return m ? [{ titulo: `Repasar ${m.titulo}`, detalle: 'Repaso pendiente', ruta: `repaso/${id}`, orden: 2 }] : [];
  });
  const m = moduloActual(modulos, dominado, abierto);
  if (!m) return { texto: `${dominados} de ${modulos.length} módulos dominados`, pct: dominados === modulos.length ? 100 : 0, pendientes };

  const hechos = m.lecciones.filter((l) => leidas.has(l.id)).length + m.ejercicios.filter((e) => resueltos.has(e.id)).length;
  const pasos = m.lecciones.length + m.ejercicios.length;
  const texto = `Módulo ${m.posicion}: ${m.titulo}`;
  if (!pasos) return { texto: `${texto} (sin lecciones todavía)`, pct: 0, pendientes };

  const leccion = m.lecciones.find((l) => !leidas.has(l.id));
  const ejercicio = m.ejercicios.find((e) => !resueltos.has(e.id));
  const sigue = leccion ? { titulo: leccion.titulo, detalle: 'Siguiente lección', ruta: `leccion/${leccion.id}` }
    : ejercicio ? { titulo: ejercicio.titulo, detalle: 'Siguiente ejercicio', ruta: `${rutaEjercicio}/${ejercicio.id}` }
      : { titulo: `Examen de ${m.titulo}`, detalle: 'Ya terminaste el módulo', ruta: `examen/${m.id}` };
  return { texto, pct: Math.round((100 * hechos) / pasos), pendientes: [...pendientes, { ...sigue, orden: 5 }] };
}

/** Módulos con repaso vencido, el más atrasado primero. `filas`: { [id]: { status, next_review_at } } */
export const repasosQueTocan = (filas, ahora = Date.now()) => Object.entries(filas)
  .filter(([, f]) => f.status === 'mastered' && f.next_review_at && Date.parse(f.next_review_at) <= ahora)
  .sort((a, b) => a[1].next_review_at.localeCompare(b[1].next_review_at)).map(([id]) => id);
