// Une todo: lee las apps, decide qué se ve según la dirección (#hoy, #tracker, #cibercurso/leccion...) y dibuja.
import { PROYECTOS } from './config.js';
import { LECTORES } from './lectores.js';
import { empezar, vistaCopias } from './copias.js';
import { diaDe } from './fechas.js';
import { abrirEnLaptop, corto, paraHoy, vigilar, vistaJarvis } from './jarvis.js';
import { resumenSat } from './hoy.js';
import { esconder, mostrar } from './marcos.js';
import { deJarvis, guardarClave, idDe } from './puente.js';
import { aviso, hoy, menu } from './vistas.js';

const $ = (s) => document.querySelector(s);
let resultados = {}; // { [id]: lo que devolvió su lector }
let vuelta = 0;
let ultima = ''; // la última app que se abrió

/** Guarda un gusto del hub; sin almacenamiento, vale hasta cerrar. */
const recordar = (clave, valor) => { try { localStorage.setItem(clave, valor); } catch { /* igual funciona */ } };

function lugar() {
  const [id, ruta] = location.hash.slice(1).split('/');
  return { p: PROYECTOS.find((x) => x.id === id) ?? null, ruta: ruta ? decodeURIComponent(ruta) : null };
}

/** Jarvis abre el hub con su clave en la dirección: se guarda en la pestaña y se borra de ahí. */
function llegar() {
  const j = deJarvis(location.hash);
  if (!j) return;
  guardarClave(j.clave);
  history.replaceState(null, '', `#${j.id}`);
}

function dibujar() {
  const { p, ruta } = lugar();
  const enJarvis = location.hash === '#jarvis';
  const conFoco = document.activeElement?.closest('#menu a')?.getAttribute('href'); // redibujar no debe quitar el foco del teclado
  $('#menu').replaceChildren(...menu(enJarvis ? 'jarvis' : p?.id ?? 'hoy', resultados, ocultar, corto()));
  if (conFoco) $(`#menu a[href="${conFoco}"]`)?.focus();
  $('#menu [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); // en el celular el menú se desliza
  document.title = p ? `${p.nombre} · Hub` : enJarvis ? 'Jarvis · Hub' : 'Hub';
  const adentro = p?.url && !resultados[p.id]?.entrar;
  $('#vista').hidden = Boolean(adentro);
  if (!adentro) {
    esconder();
    const que = p ? aviso(p, resultados[p.id], abrirEnLaptop) : enJarvis ? vistaJarvis(ultima) : hoy(resultados, colores, vistaCopias());
    if ($('#vista').firstChild !== que) $('#vista').replaceChildren(que); // volver a poner lo mismo quitaría el foco de lo que escribes
    return;
  }
  ultima = p.id;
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
addEventListener('hashchange', () => { llegar(); dibujar(); if (!lugar().p) leer(); }); // al volver a Hoy, con lo recién hecho
addEventListener('storage', (e) => { if (PROYECTOS.some((p) => p.clave === e.key) || e.key?.startsWith('universidades.')) pronto(); }); // una app guardó algo
document.addEventListener('visibilitychange', () => { if (!document.hidden) leer(); });
llegar();
dibujar();
leer();
empezar({ llego: leer, cambio: () => { if (!lugar().p && location.hash !== '#jarvis') dibujar(); }, abierta: () => lugar().p?.id ?? null });
vigilar((datos) => { resultados = { ...resultados, jarvis: paraHoy(datos), sat: resumenSat(datos?.sat, diaDe(new Date())) }; dibujar(); }, (app) => { location.hash = idDe(app); });
