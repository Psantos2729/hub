// La página de Jarvis en el hub: cómo está, encargarle algo a Claude, y tus avisos y pendientes.
// El hub solo pide. Los «sí» se dicen hablando o en la barra de Jarvis, nunca desde aquí.
import { PROYECTOS } from './config.js';
import { conectado, guardarClave, jarvis } from './puente.js';
import { el } from './vistas.js';

const TITULOS = { sin: 'Jarvis no está conectado', apagado: 'No encuentro a Jarvis', espera: 'Aquí estoy', escuchando: 'Te escucho', pensando: 'Voy', hablando: 'Listo', pregunta: '¿Lo hago?' };
const CORTOS = { sin: '', apagado: 'Apagado', espera: 'Listo', escuchando: 'Te oye', pensando: 'Trabaja', hablando: 'Habla', pregunta: 'Pregunta' };
const AYUDA = {
  sin: 'Abre Jarvis en tu laptop y dile «abre el hub». Se conecta solo en esa pestaña. Desde el celular, háblale con «conecta el celular».',
  apagado: 'Ábrelo y dile «abre el hub». Si Chrome pregunta si esta página puede ver tu red local, toca Permitir: es para hablar con Jarvis, en tu misma laptop.',
};
const ESTADOS = { trabajando: 'Trabajando', listo: 'Terminó. Dile «publícalo» o «descártalo»', 'sin cambios': 'Terminó sin cambiar nada', 'falló': 'No se pudo', interrumpido: 'Se cortó' };

let datos = null;
export const comoEsta = () => (!conectado() ? 'sin' : !datos ? 'apagado' : datos.pide ? 'pregunta' : datos.estado in TITULOS ? datos.estado : 'espera');
export const corto = () => CORTOS[comoEsta()];

const hora = (d) => d.toLocaleTimeString('es-GT', { hour: 'numeric', minute: '2-digit' });
const mayuscula = (t) => t.replace(/^./, (c) => c.toUpperCase());

/** Lo de Jarvis que va en Hoy: los avisos que faltan de hoy y los pendientes. */
export function paraHoy(d, ahora = new Date()) {
  if (!d) return { pendientes: [] };
  const avisos = d.avisos.map((a) => ({ ...a, cuando: new Date(a.cuando) })).filter((a) => a.cuando > ahora && a.cuando.toDateString() === ahora.toDateString());
  return { pendientes: [...avisos.map((a) => ({ titulo: mayuscula(a.texto || 'Aviso'), detalle: `Aviso a las ${hora(a.cuando)}`, ruta: '', orden: 1 })),
    ...d.pendientes.map((p) => ({ titulo: mayuscula(p), detalle: 'Pendiente', ruta: '', orden: 3 }))] };
}

// ---- lo que se dibuja: se arma una vez y luego solo se cambia lo que cambió, para no borrar lo que estás escribiendo

const titulo = el('h1', { 'aria-live': 'polite' });
const frase = el('p', { class: 'suave' });
const boton = el('button', { class: 'boton', onclick: () => pedir({ que: comoEsta() === 'espera' || comoEsta() === 'pregunta' ? 'hablar' : 'parar' }) });
const cual = el('select', { id: 'encargo-app' });
const que = el('textarea', { id: 'encargo', rows: 3, maxlength: 800, required: '', placeholder: 'Por ejemplo: pon más grande el título de inicio' });
const nota = el('p', { class: 'nota-encargo suave', role: 'status' });
const encargo = el('form', { class: 'encargo', onsubmit: encargar }, el('h2', {}, 'Encárgale algo a Claude'),
  el('label', { for: 'encargo-app' }, 'Proyecto'), cual, el('label', { for: 'encargo' }, '¿Qué le pides?'), que, el('button', { class: 'boton' }, 'Pedir'), nota);
const trabajos = el('div');
const agenda = el('div');
const cuerpo = el('div', {}, encargo, trabajos, agenda);
const pagina = el('div', { class: 'jarvis' }, el('p', { class: 'suave' }, 'Jarvis'), titulo, frase, boton, cuerpo);

export function vistaJarvis(app) {
  const p = PROYECTOS.find((x) => x.id === app);
  if (p && !que.value && [...cual.options].some((o) => o.value === p.nombre)) cual.value = p.nombre; // el que venías usando
  pintar();
  return pagina;
}

async function pedir(dato) {
  try { return (await jarvis(dato)).bien; } catch { return false; }
}

/** Abre en la laptop una app que no está publicada. */
export const abrirEnLaptop = (proyecto) => pedir({ que: 'abrir', proyecto });

async function encargar(e) {
  e.preventDefault();
  const bien = await pedir({ que: 'trabajo', proyecto: cual.value, pedido: que.value });
  nota.textContent = bien ? 'Jarvis te va a preguntar si empieza. Contéstale «sí» hablando o en su barra.' : 'No le llegó a Jarvis. Revisa que esté encendido y vuelve a tocar Pedir.';
  if (bien) que.value = '';
}

const antes = new Map();
/** Solo toca ese pedazo si su contenido cambió. */
function poner(donde, dato, dibuja) {
  const texto = JSON.stringify(dato);
  if (antes.get(donde) === texto) return;
  antes.set(donde, texto);
  donde.replaceChildren(...dibuja().filter(Boolean));
}

function pintar() {
  const c = comoEsta();
  titulo.textContent = TITULOS[c];
  frase.textContent = AYUDA[c] ?? datos.frase ?? '';
  boton.hidden = cuerpo.hidden = c in AYUDA;
  if (cuerpo.hidden) return;
  boton.textContent = c === 'pregunta' ? 'Contestar hablando' : c === 'espera' ? 'Hablar' : 'Parar';
  poner(cual, datos.puede, () => datos.puede.map((n) => el('option', { value: n }, n)));
  poner(trabajos, datos.trabajos, () => (datos.trabajos.length ? [el('h2', {}, 'Lo que hace Claude'), el('ul', { class: 'lista' }, datos.trabajos.map((t) => el('li', { class: 'trabajo' },
    el('div', {}, el('strong', {}, t.proyecto), el('p', {}, ESTADOS[t.estado] ?? t.estado), el('p', { class: 'chico suave' }, t.estado === 'trabajando' ? t.paso || 'Prepara la copia…' : t.dijo || t.pedido)),
    el('button', { class: 'boton claro', onclick: () => pedir({ que: 'ver', proyecto: t.proyecto }) }, t.estado === 'trabajando' ? 'Ver en vivo' : 'Ver qué hizo'))))] : []));
  const cosas = [...datos.avisos.filter((a) => new Date(a.cuando) > new Date()).map((a) => [a.texto || 'Aviso', new Date(a.cuando).toLocaleString('es-GT', { weekday: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })]), ...datos.pendientes.map((p) => [p, 'Pendiente'])];
  poner(agenda, cosas, () => [el('h2', {}, 'Avisos y pendientes'), cosas.length ? el('ul', { class: 'lista' }, cosas.map(([t, d]) => el('li', { class: 'cosa' }, el('strong', {}, mayuscula(t)), el('span', { class: 'chico suave' }, d))))
    : el('p', { class: 'suave' }, 'Nada. Dile «recuérdame a las 5 llamar a mamá» o «agrega leche a mis pendientes».')]);
}

/** Pregunta cada segundo, solo con el hub a la vista. `alCambiar(datos)` si cambió lo que se ve fuera de esta página; `alIr(app)` si Jarvis pide abrir una. */
export function vigilar(alCambiar, alIr) {
  let visto = '', ido = null;
  async function vuelta() {
    let pausa = 1000;
    if (conectado() && !document.hidden) {
      try {
        datos = await jarvis();
        if (ido !== null && datos.ir.n > ido) alIr(datos.ir.a);
        ido = datos.ir.n;
      } catch (e) {
        datos = null;
        if (e.vieja) guardarClave(null); // Jarvis se encendió otra vez: hay que abrir el hub desde él
        pausa = 4000;
      }
      pintar();
    }
    const ahora = JSON.stringify([comoEsta(), datos?.avisos, datos?.pendientes, datos?.sat, new Date().getDate()]);
    if (ahora !== visto) { visto = ahora; alCambiar(datos); }
    setTimeout(vuelta, pausa);
  }
  vuelta();
}
