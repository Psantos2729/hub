import { diasHasta } from './fechas.js';

// El orden de "Hoy": lo que vence, la prioridad del día, repasos, lo que viene pronto y, al final, seguir los cursos.
export const ordenar = (pendientes) => [...pendientes].sort((a, b) => a.orden - b.orden || (a.dias ?? 0) - (b.dias ?? 0));

/** SAT Prep no se publica: Jarvis solo pasa los números que ella le dejó. Si son de otro día, lo de hoy no se sabe. */
export function resumenSat(sat, hoy) {
  if (!sat) return null;
  const dias = sat.examen ? diasHasta(sat.examen, hoy) : -1;
  const falta = dias < 0 ? '' : dias === 0 ? 'El examen es hoy' : `${dias === 1 ? 'Falta 1 día' : `Faltan ${dias} días`} para el examen`;
  const con = (...partes) => partes.filter(Boolean).join('. ');
  const uno = (titulo, detalle, orden) => ({ titulo, detalle, ruta: '', orden });
  if (sat.fecha !== hoy) return { texto: con(falta, 'Hoy no la has abierto'), pct: 0, pendientes: [uno('Practicar para el SAT', falta || 'Hoy no la has abierto', 2)] };
  const pendientes = [];
  if (sat.tarjetas) pendientes.push(uno(`Repasar ${sat.tarjetas} ${sat.tarjetas === 1 ? 'tarjeta' : 'tarjetas'}`, 'Repaso de hoy', 2));
  if (sat.errores) pendientes.push(uno(sat.errores === 1 ? 'Volver a 1 pregunta que fallaste' : `Volver a ${sat.errores} preguntas que fallaste`, 'Repaso de hoy', 2));
  if (sat.hechas < sat.meta) pendientes.push(uno(`Contestar ${sat.meta - sat.hechas} preguntas más`, falta || 'Meta de hoy', 2));
  return { texto: con(falta, `Hoy llevas ${sat.hechas} de ${sat.meta} preguntas`), pct: sat.meta ? Math.min(100, Math.round((100 * sat.hechas) / sat.meta)) : 100, pendientes };
}
