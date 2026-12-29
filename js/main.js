// Lee todas las apps a la vez y dibuja la vista. Si una falla, las demás siguen.
import { PROYECTOS } from './config.js';
import { LECTORES } from './lectores.js';
import { diaDe } from './fechas.js';
import { ordenar } from './hoy.js';

const vista = document.querySelector('#vista');
let resultados = {}; // { [id]: lo que devolvió su lector }
let vuelta = 0;

/** Crea un elemento. Los textos entran como texto, nunca como HTML: vienen de otras apps. */
function el(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(atributos)) if (v != null) nodo.setAttribute(k, v);
  nodo.append(...hijos.flat().filter((h) => h != null));
  return nodo;
}

const direccion = (p, ruta = '') => p.url + ruta;
const barra = (pct, nombre) => el('div', { class: 'barra', role: 'progressbar', 'aria-label': nombre, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct },
  el('i', { style: `width:${pct}%` }));

function texto(p) {
  const r = resultados[p.id];
  if (p.local) return p.local;
  if (!r) return 'Leyendo…';
  if (r.error) return 'No se pudo leer.';
  if (r.entrar) return 'Entra con tu cuenta en la app para verla aquí.';
  return r.vacio ?? r.texto;
}
const detalle = (p) => el('p', { class: `chico ${resultados[p.id]?.error ? 'mal' : 'suave'}`, title: resultados[p.id]?.error }, texto(p));
const avance = (p) => (typeof resultados[p.id]?.pct === 'number' ? barra(resultados[p.id].pct, `Avance de ${p.nombre}`) : null);

function hoy() {
  const conUrl = PROYECTOS.filter((p) => p.url);
  const pendientes = ordenar(conUrl.flatMap((p) => (resultados[p.id]?.pendientes ?? []).map((x) => ({ ...x, p }))));
  const leyendo = conUrl.some((p) => !resultados[p.id]);
  const [primero, ...resto] = pendientes;
  const sigue = leyendo && !primero ? el('p', { class: 'suave' }, 'Leyendo tus apps…')
    : !primero ? el('p', { class: 'suave' }, 'No hay nada pendiente en lo que pude leer. Revisa al lado si falta entrar en alguna app.')
      : el('a', { class: 'sigue', href: direccion(primero.p, primero.ruta) }, 'Sigue ahora', el('strong', {}, primero.titulo),
        `${primero.p.nombre} · ${primero.detalle}`, el('br'), el('b', {}, 'Abrir'));
  return el('div', { class: 'hoy' },
    el('section', { 'aria-label': 'Pendientes' }, sigue, el('ul', { class: 'lista' }, resto.map((x) => el('li', { style: `--c:${x.p.color}` },
      el('a', { href: direccion(x.p, x.ruta) }, el('i'), el('span', {}, el('span', { class: 't' }, x.titulo), el('span', { class: 'chico suave' }, x.detalle)), el('em', {}, x.p.nombre)))))),
    el('section', { 'aria-label': 'Cómo va cada proyecto' }, el('ul', { class: 'estado' }, conUrl.map((p) => el('li', { style: `--c:${p.color}` },
      el('a', { href: p.url }, el('div', { class: 'fila' }, el('strong', {}, p.nombre), detalle(p)), avance(p)))))));
}

const proyectos = () => el('ul', { class: 'tarjetas' }, PROYECTOS.map((p) => el('li', { style: `--c:${p.color}` },
  el('h2', {}, p.nombre), detalle(p), avance(p), p.url ? el('a', { href: p.url, 'aria-label': `Abrir ${p.nombre}` }, resultados[p.id]?.entrar ? 'Entrar' : 'Abrir') : null)));

function dibujar() {
  const cual = location.hash === '#proyectos' ? 'proyectos' : 'hoy';
  document.querySelectorAll('nav a').forEach((a) => (a.hash === `#${cual}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  document.querySelector('#fecha').textContent = new Date().toLocaleDateString('es-GT', { weekday: 'long', day: 'numeric', month: 'long' });
  vista.replaceChildren(cual === 'hoy' ? hoy() : proyectos());
}

async function leer() {
  const esta = ++vuelta; // si empieza otra lectura, lo que llegue tarde de esta no se dibuja
  const dia = diaDe(new Date());
  const nuevos = {};
  await Promise.all(Object.entries(LECTORES).map(async ([id, lector]) => {
    try { nuevos[id] = await lector(dia); } catch (e) { console.error(id, e); nuevos[id] = { error: String(e?.message ?? e) }; }
    if (esta === vuelta) { resultados = { ...resultados, [id]: nuevos[id] }; dibujar(); }
  }));
}

addEventListener('hashchange', dibujar);
document.addEventListener('visibilitychange', () => { if (!document.hidden) leer(); }); // al volver de otra app, con lo recién hecho
dibujar();
leer();
