// Copia el avance entre aparatos, si Paolo lo activa en cada uno. Es lo único del hub que escribe en lo que guardó una app.
// `guardado` es el localStorage; `caja` guarda la última copia en común; `nube` es la tabla hub_copies (supabase/copias.sql).
import { esVieja, iguales, juntar, seEncogio } from './juntar.js';

export const COPIAS = [
  { clave: 'dailyTracker', app: 'tracker', pregunta: true }, // trae secciones de ejemplo: la primera vez no se puede juntar solo
  { clave: 'cibercurso', app: 'cibercurso' },
  { clave: 'prep-olimpiadas', app: 'olimpiadas' },
  ...['decisiones', 'perfil', 'comparar', 'checklist'].map((x) => ({ clave: `universidades.${x}.v1`, app: 'findu' })),
];

const RECUERDA = 12; // cuántas copias de antes: una app puede seguir abierta de fondo mientras llegan varias

/** Daily Tracker: su propio código pasa los datos a la versión de hoy y cierra el día anterior, para comparar el mismo día con el mismo día. */
async function ponerAlDia(clave, datos) {
  if (clave !== 'dailyTracker' || !datos) return datos;
  const [{ parseImportedData }, { startNewDayIfNeeded }] = await Promise.all([import('/daily-tracker/js/storage.js'), import('/daily-tracker/js/dayReset.js')]);
  const al = parseImportedData(JSON.stringify(datos));
  startNewDayIfNeeded(al);
  return al;
}

export function crearCopiador({ guardado, caja, nube, alDia = ponerAlDia }) {
  const leer = (clave) => { const crudo = guardado.getItem(clave); return { crudo, datos: crudo === null ? null : JSON.parse(crudo) }; };

  /** Deja `datos` aquí, salvo que la app haya guardado algo mientras tanto. */
  function escribir(clave, crudo, datos) {
    if (guardado.getItem(clave) !== crudo) return false;
    guardado.setItem(clave, JSON.stringify(datos));
    return true;
  }

  /** Una app. `enUso`: está a la vista, así que lo que venga de la nube espera. `elegido`: 'aqui' o 'nube'. */
  async function copiar({ clave, pregunta }, { version, enUso, elegido }) {
    for (let vez = 0; vez < 4; vez++) {
      const { crudo, datos: suelto } = leer(clave);
      const base = await caja.leer(clave);
      const cambio = suelto && base && !iguales(suelto, base.datos);
      if (!vez && !elegido && base && !cambio && suelto && version === base.version) return {};
      if (!suelto && version === undefined) return {};
      const fila = await nube.leer(clave);
      if (!fila) {
        const nueva = await nube.crear(clave, suelto);
        if (nueva === null) continue; // el otro aparato la creó justo antes
        await caja.guardar(clave, { datos: suelto, version: nueva });
        return {};
      }
      if (!suelto) {
        if (enUso) return {};
        if (!escribir(clave, crudo, fila.datos)) continue;
        await caja.guardar(clave, { datos: fila.datos, version: fila.version });
        return { llego: true };
      }
      const [aqui, alla, comun, ...previos] = await Promise.all([suelto, fila.datos, base?.datos, ...(cambio && base.previos || [])].map((x) => alDia(clave, x)));
      if (aqui.version !== alla.version) throw new Error('versiones distintas');
      let junto;
      if (elegido) junto = elegido === 'aqui' ? aqui : alla;
      else if (!base && pregunta && !iguales(aqui, alla)) return { elegir: { aqui, nube: alla } };
      else junto = juntar(clave, previos.find((p) => esVieja(p, comun, aqui)) ?? comun ?? undefined, aqui, alla); // van de la más vieja a la más nueva
      const antes = base?.previos ?? [];
      if (!elegido && seEncogio(alla, junto)) return { elegir: { aqui, nube: alla } };

      let deNube = fila.version;
      if (!iguales(junto, alla)) {
        deNube = await nube.cambiar(clave, junto, fila.version);
        if (deNube === null) continue; // el otro aparato guardó en medio: se vuelve a juntar
      }
      if (iguales(junto, aqui)) {
        await caja.guardar(clave, { datos: junto, version: deNube, previos: antes });
        return {};
      }
      // Primero se anota qué había: si la app sigue abierta con lo de antes y guarda, la próxima vez se sabrá.
      await caja.guardar(clave, { datos: junto, version: deNube, previos: [...antes, aqui].slice(-RECUERDA) });
      if (elegido) await caja.guardar(`antes.${clave}`, { datos: suelto });
      if (enUso && !elegido) return { espera: true };
      if (escribir(clave, crudo, junto)) return { llego: true };
    }
    throw new Error('hubo cambios sin parar');
  }

  /** Todas las apps. Devuelve { llego: [claves], elegir: { clave: { aqui, nube } }, fallas: { clave: error } }. */
  return async function copiarTodo({ enUso = () => false, elegido = {} } = {}) {
    const versiones = await nube.versiones();
    const sale = { llego: [], elegir: {}, fallas: {} };
    for (const c of COPIAS) {
      try {
        const r = await copiar(c, { version: versiones[c.clave], enUso: enUso(c.app), elegido: elegido[c.clave] });
        if (r.llego) sale.llego.push(c.clave);
        if (r.elegir) sale.elegir[c.clave] = r.elegir;
      } catch (e) {
        console.error(c.clave, e);
        sale.fallas[c.clave] = e;
      }
    }
    return sale;
  };
}

// ---- las piezas de verdad

export function nubeDe(db) {
  const tabla = () => db.from('hub_copies');
  const pedir = async (consulta) => { const { data, error } = await consulta; if (error) throw Object.assign(new Error(error.message), { code: error.code }); return data; };
  return {
    versiones: async () => Object.fromEntries((await pedir(tabla().select('key, version'))).map((f) => [f.key, f.version])),
    leer: async (key) => { const [f] = await pedir(tabla().select('data, version').eq('key', key)); return f && { datos: f.data, version: f.version }; },
    async crear(key, data) {
      try { return (await pedir(tabla().insert({ key, data }).select('version')))[0].version; } catch (e) { if (e.code === '23505') return null; throw e; }
    },
    cambiar: async (key, data, version) => (await pedir(tabla().update({ data }).eq('key', key).eq('version', version).select('version')))[0]?.version ?? null,
  };
}

/** IndexedDB y no localStorage: es otra copia entera del avance, y ahí no cabría. Va por cuenta, para no cruzar las de dos personas. */
export function cajaDe(usuario) {
  const abrir = new Promise((bien, mal) => {
    const r = indexedDB.open('hub-nube', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('copias');
    r.onsuccess = () => bien(r.result);
    r.onerror = () => mal(r.error);
  });
  const usar = async (modo, hacer) => { const db = await abrir; return new Promise((bien, mal) => { const t = db.transaction('copias', modo); const r = hacer(t.objectStore('copias')); t.oncomplete = () => bien(r.result); t.onerror = t.onabort = () => mal(t.error); }); };
  return { leer: (k) => usar('readonly', (s) => s.get(`${usuario}/${k}`)), guardar: (k, v) => usar('readwrite', (s) => s.put(v, `${usuario}/${k}`)) };
}

