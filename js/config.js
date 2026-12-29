// Los proyectos del hub y de dónde se leen. Para agregar uno, copia un bloque y, si guarda datos, escribe su lector en lectores.js.
export const PROYECTOS = [
  { id: 'tracker', nombre: 'Daily Tracker', color: '#4d9fff', url: '/daily-tracker/' },
  { id: 'metodologia', nombre: 'Metodología', color: '#6fd3b1', url: '/metodolog-a-clases/' },
  { id: 'cibercurso', nombre: 'Cibercurso', color: '#ff8a3d', url: '/cibercurso/' },
  { id: 'olimpiadas', nombre: 'Prep Olimpiadas', color: '#ffe9a0', url: '/prep-olimpiadas/' },
  { id: 'pylab', nombre: 'Estudio-Labs', color: '#c9a6ff', url: '/Estudio-Labs/' },
  { id: 'findu', nombre: 'FindU', color: '#ff7f9f', url: '/FindU/' },
  // Viven solo en la laptop: una página de internet no puede abrirlos. SAT Prep nunca se publica.
  { id: 'sat', nombre: 'SAT Prep', color: '#ffe45e', local: 'Dile a Jarvis «abre SAT Prep».' },
  { id: 'espacios', nombre: 'Espacios 3D', color: '#f08fb0', local: 'Se abre con ABRIR APP.bat, en su carpeta.' },
];

// Son claves públicas: ya van en el código que cada app publica. Lo que protege los datos es la RLS de Supabase.
export const SUPABASE = {
  metodologia: { url: 'https://gwdyrpwkdgqcgksxvdjv.supabase.co', clave: 'sb_publishable_Zh_YRB8CD3g6LY4fXymlQg_lfD1YbV-' },
  pylab: { url: 'https://udkrnjkamwjsrdcyezlk.supabase.co', clave: 'sb_publishable_ecRkSpYn7oRX5_Jat_c0sQ_Wz1XlJTH' },
};
