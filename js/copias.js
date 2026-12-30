// La copia entre aparatos vista desde el hub: activarla, saber cómo va y elegir cuando no se puede juntar solo.
import { PROYECTOS } from './config.js';
import { conSesion } from './lectores.js';
import { COPIAS, cajaDe, crearCopiador, nubeDe } from './nube.js';
import { el } from './vistas.js';

const ACTIVA = 'hub.copias';
const DORMIDO_MS = 5 * 60_000; // tras este rato sin verse, ya se puede cambiar también la app abierta
const activa = () => { try { return localStorage.getItem(ACTIVA) === '1'; } catch { return false; } };
const nombre = (clave) => PROYECTOS.find((p) => p.id === COPIAS.find((c) => c.clave === clave).app).nombre;

let estado = { texto: '', mal: false, elegir: {} };
let copiador = null; // { usuario, copiar }
let enCurso = null;
let otra = null; // lo que se pidió mientras copiaba
let avisos = { llego: () => {}, cambio: () => {}, abierta: () => null };

const poner = (nuevo) => { const antes = JSON.stringify(estado); estado = { ...estado, ...nuevo }; if (JSON.stringify(estado) !== antes) avisos.cambio(); };

function explicar(error) {
  if (['42P01', 'PGRST205'].includes(error.code)) return 'Falta crear la tabla en Supabase.';
  if (error.message === 'versiones distintas') return 'Hay una versión vieja de la app en uno de tus aparatos. Ábrela con internet en los dos.';
  return navigator.onLine ? 'No se pudo copiar. Se intenta otra vez en un minuto.' : 'Sin internet. Se copia cuando vuelva.';
}

async function una({ despierta = false, elegido = {} }) {
  const db = await conSesion('metodologia');
  if (!db) { poner({ texto: 'Entra en Metodología con tu cuenta para copiar tu avance.', mal: true }); return; }
  const usuario = (await db.auth.getSession()).data.session.user.id;
  if (copiador?.usuario !== usuario) copiador = { usuario, copiar: crearCopiador({ guardado: localStorage, caja: cajaDe(usuario), nube: nubeDe(db) }) };
  const { llego, elegir, fallas } = await copiador.copiar({ enUso: (app) => !despierta && avisos.abierta() === app, elegido });
  const [falla] = Object.entries(fallas);
  poner({ elegir, mal: Boolean(falla), texto: falla ? `${nombre(falla[0])}: ${explicar(falla[1])}` : Object.keys(elegir).length ? 'Lo demás ya está copiado.' : `Última copia: ${new Date().toLocaleTimeString('es-GT', { hour: 'numeric', minute: '2-digit' })}` });
  if (llego.length) avisos.llego();
}

/** De una en una. Lo que se pida mientras tanto se hace al terminar. */
export function copiar(pedido = {}) {
  if (!activa()) return Promise.resolve();
  if (enCurso) { otra = { ...otra, ...pedido }; return enCurso; }
  enCurso = una(pedido).catch((e) => { console.error('copias', e); poner({ texto: explicar(e), mal: true }); }).finally(() => {
    enCurso = null;
    if (otra) { const p = otra; otra = null; copiar(p); }
  });
  return enCurso;
}

export function empezar(quien) {
  avisos = quien;
  let desde = 0, espera;
  copiar({ despierta: true }); // recién abierto, nadie está escribiendo todavía
  setInterval(() => { if (!document.hidden) copiar(); }, 60_000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { desde = Date.now(); copiar(); } else copiar({ despierta: Date.now() - desde > DORMIDO_MS }); });
  addEventListener('hashchange', () => copiar());
  addEventListener('storage', (e) => { if (COPIAS.some((c) => c.clave === e.key)) { clearTimeout(espera); espera = setTimeout(copiar, 2000); } });
}

function activar(si) {
  try { localStorage.setItem(ACTIVA, si ? '1' : ''); } catch { return; }
  poner({ texto: si ? 'Copiando…' : '', mal: false, elegir: {} });
  avisos.cambio();
  copiar({ despierta: true });
}

/** "23 días guardados", para reconocer cuál es cuál. */
function resumen(clave, datos) {
  if (clave !== 'dailyTracker') return 'avance distinto';
  const dias = Object.keys(datos.history ?? {}).length;
  return `${dias} ${dias === 1 ? 'día guardado' : 'días guardados'} y ${datos.sections?.length ?? 0} secciones`;
}

const elegir = (clave, cual) => { const { [clave]: _, ...resto } = estado.elegir; poner({ elegir: resto, texto: 'Copiando…' }); copiar({ despierta: true, elegido: { [clave]: cual } }); };

export function vistaCopias() {
  if (!activa()) return el('section', { class: 'copias' }, el('h2', {}, 'Tu avance en todos tus aparatos'),
    el('p', { class: 'suave' }, 'Copia Daily Tracker, Cibercurso, Prep Olimpiadas y FindU entre tu celular y tu laptop, con tu cuenta de Metodología. Actívalo en cada aparato.'),
    el('button', { class: 'boton claro', onclick: () => activar(true) }, 'Activar en este aparato'));
  return el('section', { class: 'copias' }, el('h2', {}, 'Tu avance en todos tus aparatos'),
    Object.entries(estado.elegir).map(([clave, d]) => el('div', { class: 'elegir' }, el('p', {}, el('strong', {}, `${nombre(clave)} no es igual aquí que en la nube. ¿Con cuál te quedas?`)),
      el('button', { class: 'boton claro', onclick: () => elegir(clave, 'nube') }, `El de la nube: ${resumen(clave, d.nube)}`),
      el('button', { class: 'boton claro', onclick: () => elegir(clave, 'aqui') }, `El de este aparato: ${resumen(clave, d.aqui)}`))),
    el('p', { class: estado.mal ? 'mal' : 'suave', role: 'status' }, estado.texto),
    el('button', { class: 'enlace suave', onclick: () => activar(false) }, 'Dejar de copiar en este aparato'));
}
