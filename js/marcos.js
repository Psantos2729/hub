// Las apps abiertas dentro del hub: un marco por app, que se crea al entrar y se queda vivo para no perder el lugar.
import { PROYECTOS } from './config.js';

const caja = document.querySelector('#marcos');
const marcos = new Map();

function crear(p, direccion) {
  const marco = document.createElement('iframe');
  marco.title = p.nombre;
  marco.allow = 'clipboard-write; fullscreen';
  marco.src = direccion;
  marco.addEventListener('load', () => {
    // La app guarda todo su avance de una vez. Si otra pestaña lo cambió, esta copia ya es vieja y lo pisaría: se recarga.
    // Este aviso le llega a la app solo por cambios ajenos, nunca por los suyos.
    try {
      marco.contentWindow.addEventListener('storage', (e) => { if (p.clave && (e.key === p.clave || e.key === null)) marco.contentWindow.location.reload(); });
    } catch { /* la app salió a otro sitio: no hay nada que vigilar */ }
  });
  caja.append(marco);
  marcos.set(p.id, marco);
  return marco;
}

/** Muestra una app. Con `ruta`, además la lleva a ese lugar; sin ella, sigue donde estaba. */
export function mostrar(id, ruta = null) {
  const p = PROYECTOS.find((x) => x.id === id);
  const ya = marcos.get(id);
  const marco = ya ?? crear(p, p.url + (ruta ?? ''));
  if (ya && ruta) marco.contentWindow.location.replace(new URL(p.url + ruta, location.origin));
  for (const m of marcos.values()) m.hidden = m !== marco;
}

export function esconder() {
  for (const m of marcos.values()) m.hidden = true;
}
