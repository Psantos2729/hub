// Fechas en hora local. toISOString no sirve: en Guatemala, de noche, ya dice el día siguiente.
const dos = (n) => String(n).padStart(2, '0');
export const diaDe = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;

/** Días enteros desde `hoy` hasta `dia` (los dos AAAA-MM-DD); negativo si ya pasó. */
export const diasHasta = (dia, hoy) => Math.round((Date.parse(dia) - Date.parse(hoy)) / 86400000);

export function cuando(dias) {
  if (dias < 0) return dias === -1 ? 'venció ayer' : `venció hace ${-dias} días`;
  return ['vence hoy', 'vence mañana'][dias] ?? `vence en ${dias} días`;
}
