# Hub

Una página que junta lo de hoy de las apps de Paolo. Solo lee: cada app sigue guardando lo suyo. Si la abre Jarvis, también se le puede encargar algo a Claude.

- Probar aquí: `python tools/servir.py` y abrir http://127.0.0.1:8150/hub/ (empieza vacío: los datos reales están en el sitio publicado).
- Copia entre aparatos: correr una vez `supabase/copias.sql` en el SQL Editor del proyecto de Metodología, activar primero en la laptop y luego en el celular. Para volver atrás, `hub_copies_old` guarda cómo estaba cada día, 30 días.
- Pruebas: `node --test`
- Al agregar contenido a un curso: `node tools/cursos.mjs`
