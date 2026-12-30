// Un lector por app. Solo leen: ninguno cambia lo que guardó la app.
// Cada uno devuelve { texto, pct, pendientes: [{ titulo, detalle, ruta, orden }] }, o { entrar: true } si falta la sesión,
// o { vacio } si la app no tiene nada guardado aquí. orden: 0 vence ya, 1 prioridad del día, 2 repaso, 3 pronto, 5 seguir un curso.
import { SUPABASE } from './config.js';
import { resumenCurso, repasosQueTocan } from './cursos.js';
import { cuando, diaDe, diasHasta } from './fechas.js';

const SIN_DATOS = { vacio: 'Sin avance guardado en este aparato.' };
const guardado = (clave) => JSON.parse(localStorage.getItem(clave) ?? 'null');

async function json(ruta) {
  const r = await fetch(ruta);
  if (!r.ok) throw new Error(`${ruta} contestó ${r.status}`);
  return r.json();
}
let catalogo;
const cursos = () => (catalogo ??= json('data/cursos.json').catch((e) => { catalogo = null; throw e; }));

// ---- Daily Tracker: los puntos los calcula su propio código, así siempre coinciden

export async function tracker(hoy) {
  const datos = guardado('dailyTracker');
  if (!datos) return SIN_DATOS;
  const [{ getDayEarned, getDayPossible, isPriorityToday }, { countSectionDone, getDailyGoal }] = await Promise.all([
    import('/daily-tracker/js/dayScore.js'), import('/daily-tracker/js/components.js')]);
  // Si hoy no se ha abierto la app, lo guardado como "hoy" es de otro día: el de hoy va en cero.
  const dia = datos.today?.date === hoy ? datos.today : { date: hoy, points: {}, values: {}, workouts: {} };
  const ganados = getDayEarned(datos.sections, dia);
  const posibles = getDayPossible(datos.sections, dia);
  const meta = getDailyGoal(datos.settings, posibles);
  const falta = meta - ganados;

  const prioridades = datos.sections.filter((s) => !s.isBasics && isPriorityToday(s, hoy) && countSectionDone(s, dia) === 0)
    .map((s) => ({ titulo: s.name, detalle: 'Prioridad del día', ruta: '', orden: 1 }));
  const tareas = datos.sections.flatMap((s) => s.tasks ?? []).filter((t) => !t.done && t.due).flatMap((t) => {
    const dias = diasHasta(t.due, hoy);
    if (dias > (t.priority === 'high' ? 3 : 0)) return []; // la misma regla que "Hoy" en la app
    return [{ titulo: t.name, detalle: [t.subject, cuando(dias)].filter(Boolean).join(' · '), ruta: '', orden: dias <= 0 ? 0 : 3, dias }];
  });
  return {
    texto: `${ganados} de ${posibles} puntos${falta > 0 ? `, faltan ${falta} para la meta` : posibles ? ', meta cumplida' : ''}`,
    pct: posibles ? Math.min(100, Math.round((100 * ganados) / posibles)) : 0,
    pendientes: [...tareas, ...prioridades],
  };
}

// ---- cursos que guardan en el navegador

export async function cibercurso() {
  const s = guardado('cibercurso')?.state;
  if (!s) return SIN_DATOS;
  const modulos = (await cursos()).cibercurso;
  const estado = (m) => s.mastery?.[m?.id]?.status;
  return resumenCurso(modulos, {
    leidas: new Set(s.lessonsRead),
    resueltos: new Set(Object.entries(s.practice ?? {}).filter(([, a]) => a.tests_passed === a.tests_total).map(([id]) => id)),
    dominado: (m) => estado(m) === 'mastered',
    abierto: (m) => (estado(m) ? estado(m) !== 'locked' : m.posicion === 0 || ['mastered', 'reopened'].includes(estado(modulos[modulos.indexOf(m) - 1]))),
    repasos: repasosQueTocan(s.mastery ?? {}),
  });
}

export async function olimpiadas() {
  const s = guardado('prep-olimpiadas')?.state;
  if (!s) return SIN_DATOS;
  const paso = (id) => Boolean(s.exams?.[id]?.passedAt);
  return resumenCurso((await cursos()).olimpiadas, {
    leidas: new Set(s.lessonsRead),
    resueltos: new Set(Object.entries(s.problems ?? {}).filter(([, p]) => p.solved).map(([id]) => id)),
    dominado: (m) => paso(m.id),
    abierto: (m) => m.requisitos.every(paso),
  }, 'problema');
}

// ---- FindU: su resumen lo calcula su propio código; aquí solo se piden las universidades que te gustan

export async function findu(hoy) {
  const decisiones = guardado('universidades.decisiones.v1');
  if (!decisiones || !Object.keys(decisiones).length) return SIN_DATOS;
  const ids = Object.keys(decisiones).filter((id) => decisiones[id].voto === 'gusta');
  if (!ids.length) return { texto: `${Object.keys(decisiones).length} votadas, ninguna elegida`, pct: null, pendientes: [] };
  const [{ resumenInicio }, { agruparPlazos }, cambio, ...unis] = await Promise.all([
    import('/FindU/js/home.items.js'), import('/FindU/js/calendar.items.js'),
    json('/FindU/data/tipos_cambio.json').catch(() => null),
    ...ids.map((id) => json(`/FindU/data/universidades/${encodeURIComponent(id)}.json`).catch(() => null)), // una borrada del catálogo no rompe el resto
  ]);
  const universidades = unis.filter(Boolean);
  const r = resumenInicio({ universidades, cambio, perfil: guardado('universidades.perfil.v1'), decisiones,
    checklist: guardado('universidades.checklist.v1') ?? {}, hoy });
  const plazos = agruparPlazos(universidades, hoy).proximos.filter((p) => p.tipo !== 'apertura' && diasHasta(p.fecha, hoy) <= 14)
    .map((p) => { const dias = diasHasta(p.fecha, hoy); return { titulo: p.nombre, detalle: `${p.uni.nombre} · ${cuando(dias)}`, ruta: '#calendario', orden: dias ? 3 : 0, dias }; });
  const { hechos, pasos } = r.checklist ?? { hechos: 0, pasos: 0 };
  return {
    texto: `${universidades.length} ${universidades.length === 1 ? 'elegida' : 'elegidas'}, ${r.plazo ? `próximo cierre en ${r.plazo.dias} días` : 'sin cierres confirmados'}`,
    pct: pasos ? Math.round((100 * hechos) / pasos) : 0, pendientes: plazos,
  };
}

// ---- apps con Supabase: se usa la sesión que ya abriste en cada una

const clientes = {};
function cliente(app) {
  const { url, clave } = SUPABASE[app];
  if (!localStorage.getItem(`sb-${new URL(url).hostname.split('.')[0]}-auth-token`)) return null;
  // Misma llave de sesión que la app: si venció, supabase-js la renueva para las dos. Es lo único que se escribe.
  return (clientes[app] ??= globalThis.supabase.createClient(url, clave, { auth: { detectSessionInUrl: false } }));
}
async function pedir(consulta) {
  const { data, error } = await consulta;
  if (error) throw new Error(error.message);
  return data;
}
export async function conSesion(app) {
  const db = cliente(app);
  return db && (await db.auth.getSession()).data.session ? db : null;
}

export async function metodologia(hoy) {
  const db = await conSesion('metodologia');
  if (!db) return { entrar: true };
  const [items, materias] = await Promise.all([
    pedir(db.from('items').select('id, subject_id, kind, title, due_at, plan_at').eq('teacher', false).neq('status', 'entregada').is('points_got', null)),
    pedir(db.from('subjects').select('id, name'))]);
  const nombre = new Map(materias.map((m) => [m.id, m.name]));
  const pendientes = items.flatMap((i) => {
    const dias = i.due_at ? diasHasta(diaDe(new Date(i.due_at)), hoy) : null;
    const planeada = i.plan_at && diasHasta(diaDe(new Date(i.plan_at)), hoy) <= 0;
    if (!planeada && (dias === null || dias > 7)) return [];
    const detalle = [i.kind === 'examen' ? 'Examen' : null, nombre.get(i.subject_id), i.kind === 'examen' && dias >= 0 ? ['hoy', 'mañana'][dias] ?? `en ${dias} días`
      : dias === null ? 'planeada para hoy' : cuando(dias)].filter(Boolean).join(' · ');
    return [{ titulo: i.title, detalle, ruta: `tareas/${i.id}`, orden: planeada || dias <= 0 ? 0 : 3, dias: dias ?? 0 }];
  });
  const semana = pendientes.length;
  return { texto: semana ? `${semana} ${semana === 1 ? 'pendiente' : 'pendientes'} esta semana` : 'Nada esta semana', pct: null, pendientes };
}

export async function pylab() {
  const db = await conSesion('pylab');
  if (!db) return { entrar: true };
  const [dominio, lecciones, intentos, todo] = await Promise.all([
    pedir(db.from('module_mastery').select('module_id, status, next_review_at')),
    pedir(db.from('lesson_progress').select('lesson_id')),
    pedir(db.from('practice_attempts').select('exercise_id, tests_passed, tests_total')), cursos()]);
  const filas = Object.fromEntries(dominio.map((f) => [f.module_id, f]));
  return resumenCurso(todo.pylab, {
    leidas: new Set(lecciones.map((l) => l.lesson_id)),
    resueltos: new Set(intentos.filter((i) => i.tests_passed === i.tests_total).map((i) => i.exercise_id)),
    dominado: (m) => filas[m.id]?.status === 'mastered',
    abierto: (m) => (filas[m.id]?.status ?? 'locked') !== 'locked',
    repasos: repasosQueTocan(filas),
  });
}

export const LECTORES = { tracker, metodologia, cibercurso, olimpiadas, pylab, findu };
