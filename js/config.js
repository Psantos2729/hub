// Los proyectos del hub y de dónde se leen. Para agregar uno, copia un bloque y, si guarda datos, escribe su lector en lectores.js.
// clave: dónde guarda todo su avance de una vez en el navegador; marcos.js la vigila para que dos copias abiertas no se pisen.
export const PROYECTOS = [
  { id: 'tracker', nombre: 'Daily Tracker', url: '/daily-tracker/', clave: 'dailyTracker' },
  { id: 'metodologia', nombre: 'Metodología', url: '/metodolog-a-clases/' },
  { id: 'cibercurso', nombre: 'Cibercurso', url: '/cibercurso/', clave: 'cibercurso' },
  { id: 'olimpiadas', nombre: 'Prep Olimpiadas', url: '/prep-olimpiadas/', clave: 'prep-olimpiadas' },
  { id: 'pylab', nombre: 'Estudio-Labs', url: '/Estudio-Labs/' },
  { id: 'findu', nombre: 'FindU', url: '/FindU/' },
  // Viven solo en la laptop: una página de internet no puede abrirlos. SAT Prep nunca se publica.
  { id: 'sat', nombre: 'SAT Prep', local: 'Dile a Jarvis «abre SAT Prep».' },
  { id: 'espacios', nombre: 'Espacios 3D', local: 'Se abre con ABRIR APP.bat, en su carpeta.' },
];

// Son claves públicas: ya van en el código que cada app publica. Lo que protege los datos es la RLS de Supabase.
export const SUPABASE = {
  metodologia: { url: 'https://gwdyrpwkdgqcgksxvdjv.supabase.co', clave: 'sb_publishable_Zh_YRB8CD3g6LY4fXymlQg_lfD1YbV-' },
  pylab: { url: 'https://udkrnjkamwjsrdcyezlk.supabase.co', clave: 'sb_publishable_ecRkSpYn7oRX5_Jat_c0sQ_Wz1XlJTH' },
};
