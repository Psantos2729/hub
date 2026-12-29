// Une todo: lee las apps, decide qué se ve según la dirección (#hoy, #tracker, #cibercurso/leccion...) y dibuja.
import { PROYECTOS } from './config.js';
import { LECTORES } from './lectores.js';
import { diaDe } from './fechas.js';
import { esconder, mostrar } from './marcos.js';
import { aviso, hoy, menu } from './vistas.js';

const $ = (s) => document.querySelector(s);
let resultados = {}; // { [id]: lo que devolvió su lector }
let vuelta = 0;

/** Guarda un gusto del hub; sin almacenamiento, vale hasta cerrar. */
const recordar = (clave, valor) => { try { localStorage.setItem(clave, valor); } catch { /* igual funciona */ } };

function lugar() {
  const [id, ruta] = location.hash.slice(1).split('/');
  return { p: PROYECTOS.find((x) => x.id === id) ?? null, ruta: ruta ? decodeURIComponent(ruta) : null };
}

function dibujar() {
  const { p, ruta } = lugar();
  const conFoco = document.activeElement?.closest('#menu a')?.getAttribute('href'); // redibujar no debe quitar el foco del teclado
  $('#menu').replaceChildren(...menu(p?.id ?? 'hoy', resultados, ocultar));
  if (conFoco) $(`#menu a[href="${conFoco}"]`)?.focus();
  $('#menu [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); // en el celular el menú se desliza
  document.title = p ? `${p.nombre} · Hub` : 'Hub';
  const adentro = p?.url && !resultados[p.id]?.entrar;
  $('#vista').hidden = Boolean(adentro);
  if (!adentro) {
    esconder();
    $('#vista').replaceChildren(p ? aviso(p) : hoy(resultados, colores));
    return;
  }
  mostrar(p.id, ruta);
  // La ruta se usa una vez: si se quedara en la dirección, cada dibujo devolvería la app a ese lugar.
  if (ruta) history.replaceState(null, '', `#${p.id}`);
}

function colores(id) {
  document.documentElement.dataset.colores = id;
  recordar('hub.colores', id);
  dibujar();
  $('.colores [aria-pressed=true]')?.focus();
}

function ocultar() {
  recordar('hub.angosto', document.body.classList.toggle('angosto') ? '1' : '');
  dibujar();
  $('#ocultar').focus();
}

async function leer() {
  const esta = ++vuelta; // si empieza otra lectura, lo que llegue tarde de esta no se dibuja
  const dia = diaDe(new Date());
  await Promise.all(Object.entries(LECTORES).map(async ([id, lector]) => {
    let r;
    try { r = await lector(dia); } catch (e) { console.error(id, e); r = { error: String(e?.message ?? e) }; }
    if (esta !== vuelta) return;
    resultados = { ...resultados, [id]: r };
    dibujar();
  }));
}

let espera;
const pronto = () => { clearTimeout(espera); espera = setTimeout(leer, 400); };

try { document.body.classList.toggle('angosto', localStorage.getItem('hub.angosto') === '1'); } catch { /* menú completo */ }
addEventListener('hashchange', () => { dibujar(); if (!lugar().p) leer(); }); // al volver a Hoy, con lo recién hecho
addEventListener('storage', (e) => { if (PROYECTOS.some((p) => p.clave === e.key) || e.key?.startsWith('universidades.')) pronto(); }); // una app guardó algo
document.addEventListener('visibilitychange', () => { if (!document.hidden) leer(); });
dibujar();
leer();
