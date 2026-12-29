// Saca de los tres cursos la lista de módulos, lecciones y ejercicios (solo ids y títulos) y la guarda en data/cursos.json.
// Córrelo cuando agregues contenido a un curso: node tools/cursos.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CURSOS = { cibercurso: ['cibercurso', 'exercises'], olimpiadas: ['prep-olimpiadas', 'problems'], pylab: ['Estudio-Labs', 'exercises'] };
const leer = (ruta) => JSON.parse(readFileSync(ruta, 'utf8'));
const lista = (carpeta) => (existsSync(carpeta) ? readdirSync(carpeta).sort() : []);

function modulo(carpeta, ejercicios) {
  const m = leer(join(carpeta, 'module.json'));
  const lecciones = lista(join(carpeta, 'lessons')).filter((f) => f.endsWith('.md')).map((f) => ({
    id: `${m.id}-L${f.slice(0, 2)}`,
    titulo: readFileSync(join(carpeta, 'lessons', f), 'utf8').split('\n')[0].replace(/^#\s*/, '').trim(),
  }));
  const practica = lista(join(carpeta, ejercicios)).filter((f) => f.endsWith('.json')).map((f) => leer(join(carpeta, ejercicios, f)))
    .filter((e) => !e.challenge && !/-X\d+$/.test(e.id)) // sin retos ni problemas que solo salen en el examen
    .map((e) => ({ id: e.id, titulo: e.title }));
  return { id: m.id, titulo: m.title, posicion: m.position, requisitos: m.prerequisites ?? [], lecciones, ejercicios: practica };
}

const tmp = mkdtempSync(join(tmpdir(), 'hub-cursos-'));
try {
  const salida = {};
  for (const [clave, [repo, ejercicios]] of Object.entries(CURSOS)) {
    const destino = join(tmp, repo);
    execFileSync('git', ['clone', '-q', '--depth', '1', `https://github.com/Psantos2729/${repo}.git`, destino], { stdio: 'inherit' });
    const contenido = join(destino, 'content');
    salida[clave] = readdirSync(contenido).filter((d) => existsSync(join(contenido, d, 'module.json')))
      .map((d) => modulo(join(contenido, d), ejercicios)).sort((a, b) => a.posicion - b.posicion);
    console.log(`${repo}: ${salida[clave].length} módulos, ${salida[clave].flatMap((m) => m.lecciones).length} lecciones, ${salida[clave].flatMap((m) => m.ejercicios).length} ejercicios`);
  }
  writeFileSync(new URL('../data/cursos.json', import.meta.url), `${JSON.stringify(salida)}\n`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
