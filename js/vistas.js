// Lo que se dibuja: el menú, Hoy y los avisos de una app. Todo entra como texto, nunca como HTML: viene de otras apps.
import { PROYECTOS } from './config.js';
import { ordenar } from './hoy.js';

const COLORES = [['cobre', 'Cobre', '#f4efe9', '#b3421f'], ['tinta', 'Tinta', '#fff', '#2340d9'], ['vino', 'Vino', '#24111c', '#ff9f80'], ['jarvis', 'Jarvis', '#06213a', '#ffb62e']];

export function el(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(atributos)) {
    if (k.startsWith('on')) nodo.addEventListener(k.slice(2), v);
    else if (v != null) nodo.setAttribute(k, v);
  }
  nodo.append(...hijos.flat().filter((h) => h != null));
  return nodo;
}

export const enlace = (id, ruta) => `#${id}${ruta ? `/${encodeURIComponent(ruta)}` : ''}`;

/** Lo que cabe al lado del nombre en el menú. */
function cifra(r) {
  if (!r) return '…';
  if (r.error) return '!';
  if (r.entrar) return 'Entrar';
  if (r.vacio) return '';
  return typeof r.pct === 'number' ? `${r.pct} %` : `${r.pendientes.length || ''}`;
}

export function menu(actual, resultados, alOcultar, jarvis) {
  const angosto = document.body.classList.contains('angosto');
  const fila = (id, nombre, corto, dato) => el('a', { href: `#${id}`, title: nombre, 'aria-label': `${nombre} ${dato}`, 'aria-current': id === actual ? 'page' : null },
    el('span', { class: 'largo' }, nombre), el('span', { class: 'corto' }, corto), el('small', {}, dato));
  const corto = (n) => (n.includes(' ') || n.includes('-') ? n.split(/[ -]/).map((x) => x[0]).join('') : n.slice(0, 2));
  return [fila('hoy', 'Hoy', 'Hoy', ''), fila('jarvis', 'Jarvis', 'Ja', jarvis),
    ...PROYECTOS.map((p) => fila(p.id, p.nombre, corto(p.nombre), p.local && !resultados[p.id] ? '' : cifra(resultados[p.id]))),
    el('button', { id: 'ocultar', 'aria-label': angosto ? 'Mostrar el menú completo' : 'Hacer angosto el menú', onclick: alOcultar },
      el('span', { class: 'largo' }, 'Menú angosto'), el('span', { class: 'corto', 'aria-hidden': 'true' }, '→'))];
}

export function hoy(resultados, elegirColores, copias) {
  const apps = PROYECTOS.filter((p) => p.url);
  const [primero, ...resto] = ordenar([...PROYECTOS, { id: 'jarvis', nombre: 'Jarvis' }].flatMap((p) => (resultados[p.id]?.pendientes ?? []).map((x) => ({ ...x, p }))));
  const leyendo = apps.some((p) => !resultados[p.id]);
  const total = resto.length + (primero ? 1 : 0);
  const fallas = apps.filter((p) => resultados[p.id]?.error).map((p) => p.nombre);
  const fuera = apps.filter((p) => resultados[p.id]?.entrar).map((p) => p.nombre);
  const tracker = resultados.tracker?.texto;
  return el('div', {},
    el('p', { class: 'suave' }, new Date().toLocaleDateString('es-GT', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase()), tracker ? ` · ${tracker}` : null),
    el('h1', {}, total ? `${total === 1 ? 'Queda 1 cosa' : `Quedan ${total} cosas`}` : leyendo ? 'Leyendo tus apps…' : 'Nada pendiente'),
    primero ? el('div', { class: 'primero' }, el('div', {}, el('p', { class: 'suave' }, 'Empieza por'), el('h2', {}, primero.titulo), el('p', { class: 'suave' }, `${primero.p.nombre} · ${primero.detalle}`)),
      el('a', { class: 'boton', href: enlace(primero.p.id, primero.ruta) }, primero.p.local ? 'Ver' : 'Abrir aquí')) : null,
    el('ul', { class: 'lista' }, resto.map((x) => el('li', {}, el('a', { href: enlace(x.p.id, x.ruta) },
      el('span', {}, el('strong', {}, x.titulo), el('span', { class: 'chico suave' }, x.detalle)), el('span', { class: 'chico suave' }, x.p.nombre))))),
    fuera.length ? el('p', { class: 'nota suave' }, `Falta entrar con tu cuenta en ${fuera.join(' y ')}.`) : null,
    fallas.length ? el('p', { class: 'nota mal' }, `No pude leer ${fallas.join(' ni ')}. Las demás están bien.`) : null,
    copias,
    el('div', { class: 'colores', role: 'group', 'aria-label': 'Colores' }, 'Colores', COLORES.map(([id, nombre, x, y]) => el('button', { style: `--x:${x};--y:${y}`,
      'aria-pressed': `${document.documentElement.dataset.colores === id}`, onclick: () => elegirColores(id) }, nombre))));
}

/** En lugar de la app, cuando no se puede abrir adentro: vive en la laptop o falta entrar. */
export function aviso(p, dato, abrir) {
  if (p.local) return el('div', {}, el('p', { class: 'suave' }, 'Solo en tu laptop'), el('h1', {}, p.nombre), el('p', {}, dato ? `${dato.texto}.` : p.local),
    dato ? el('button', { class: 'boton abrir', onclick: () => abrir(p.nombre) }, `Abrir ${p.nombre}`) : null);
  return el('div', {}, el('p', { class: 'suave' }, 'Falta entrar'), el('h1', {}, p.nombre),
    el('p', {}, 'Google no deja entrar desde aquí adentro. Entra una vez en otra pestaña y vuelve: la app se abrirá aquí.'), el('br'),
    el('a', { class: 'boton', href: p.url, target: '_blank', rel: 'noopener' }, `Entrar en ${p.nombre}`));
}
