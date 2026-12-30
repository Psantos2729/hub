// Habla con Jarvis en esta computadora (127.0.0.1). Jarvis abre el hub con una clave en la dirección, que cambia cada vez que se enciende.
// La clave se queda en esta pestaña: en localStorage la verían las otras páginas de psantos2729.github.io.
import { PROYECTOS } from './config.js';

const LLAVE = 'hub.jarvis';

/** "#j=8123.clave&ir=/FindU/" -> { clave: "8123.clave", id: "findu" }; null si la dirección no viene de Jarvis. */
export function deJarvis(hash) {
  const hay = /^#j=(\d{2,5}\.[\w-]{20,80})&ir=([\w/-]*)$/.exec(hash);
  return hay && { clave: hay[1], id: idDe(hay[2]) };
}

export const idDe = (direccion) => PROYECTOS.find((p) => p.url === direccion)?.id ?? 'hoy';

const leer = () => { try { return sessionStorage.getItem(LLAVE); } catch { return null; } };
let clave = leer();

export function guardarClave(nueva) {
  clave = nueva;
  try { if (nueva) sessionStorage.setItem(LLAVE, nueva); else sessionStorage.removeItem(LLAVE); } catch { /* vale hasta recargar */ }
}

export const conectado = () => Boolean(clave);

/** Sin `dato` pregunta cómo está; con él, pide algo. Falla con error.vieja si la clave ya no sirve. */
export async function jarvis(dato) {
  const [puerto, secreto] = clave.split('.');
  const r = await fetch(`http://127.0.0.1:${puerto}/hub`, { method: dato ? 'POST' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(dato ? 6000 : 20000),
    headers: { 'X-Clave': secreto, ...(dato && { 'Content-Type': 'application/json' }) }, body: dato && JSON.stringify(dato) });
  if (!r.ok) throw Object.assign(new Error(`Jarvis contestó ${r.status}`), { vieja: r.status === 403 });
  return r.json();
}
