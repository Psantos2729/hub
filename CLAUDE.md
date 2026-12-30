# Hub: reglas del proyecto

Fase 1 de cuatro: 1) hub que solo lee, 2) voz de Jarvis hacia Claude, 3) el hub como panel de Jarvis, 4) celular y SAT.

- Español en todo. HTML, CSS y JavaScript sin compilar. Ningún archivo propio pasa de 250 líneas.
- **Solo lee.** Ningún lector cambia lo que guardó una app. El hub solo guarda sus gustos (`hub.colores`, `hub.angosto`). Excepciones: supabase-js renueva la sesión compartida con Metodología y Estudio-Labs, y la copia entre aparatos (abajo).
- Funciona porque todo vive en psantos2729.github.io: el navegador comparte localStorage entre esas páginas. En otra dirección no ve nada.
- Los puntos de Daily Tracker y el resumen de FindU salen de **sus** módulos publicados (`/daily-tracker/js/dayScore.js`, `/FindU/js/home.items.js`). Si allá cambian de nombre esas funciones, ajustar `js/lectores.js`.
- Diseño elegido por Paolo (2026-12-29): «Todo adentro». Las apps se abren en marcos dentro del hub, con el menú al lado; no le gustó la primera versión (casi negra, celeste, un color por proyecto, lista de enlaces que salían del hub). Colores por defecto: Cobre; se cambian al pie de Hoy.
- `js/marcos.js` recarga una app si otra pestaña cambió su avance: guardan todo de una vez y una copia vieja lo pisaría.
- Google no permite entrar dentro de un marco: el inicio de sesión se abre en otra pestaña.
- `js/config.js`: lista de proyectos. `js/lectores.js`: un lector por app. `js/vistas.js`: lo que se dibuja. `js/cursos.js` y `js/hoy.js`: reglas puras, con pruebas.
- Jarvis (fase 3): `js/puente.js` habla con el Jarvis de la laptop en 127.0.0.1 (`paolo/puente.py`, ruta `/hub`) y `js/jarvis.js` dibuja su página. La clave llega en la dirección cuando Jarvis abre el hub y se guarda solo en la pestaña: **nunca en localStorage**, porque lo leen las demás páginas del mismo sitio. El hub pide, pero no puede decir «sí» ni publicar.
- Los textos de otras apps entran con `el()`, nunca con innerHTML.
- SAT Prep nunca se publica: ni preguntas ni figuras aquí. Su `hub.js` le deja a Jarvis dos fechas y cuatro números (`/sat`), Jarvis se los pasa al hub y `resumenSat` los explica. Solo se ven con Jarvis encendido.
- Se instala en el celular como app (`manifest.webmanifest`, `iconos/`). El avance que cada app guarda en el navegador es de cada aparato.
- Copia entre aparatos: apagada hasta que Paolo la activa en cada uno (al pie de Hoy). `js/juntar.js` junta tres versiones (la última en común, la de aquí y la de la nube) con reglas puras; `js/nube.js` decide cuándo leer, subir y escribir; `js/copias.js` es la pantalla. La tabla es `supabase/copias.sql`, en el proyecto de Metodología.
  - Nunca pisar: no se cambia la app a la vista; si una app seguía abierta con datos viejos y guarda, se compara con lo que ella tenía (`previos`); si se perdería la mitad de golpe, pregunta.
  - Si una app cambia la forma de sus datos, revisar `REGLAS` en `juntar.js` (piezas que no se mezclan por dentro). Daily Tracker se pone al día con su propio `storage.js` y `dayReset.js`.
  - SAT Prep no entra.
