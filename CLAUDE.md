# Hub: reglas del proyecto

Fase 1 de cuatro: 1) hub que solo lee, 2) voz de Jarvis hacia Claude, 3) el hub como panel de Jarvis, 4) celular y SAT.

- Español en todo. HTML, CSS y JavaScript sin compilar. Ningún archivo propio pasa de 250 líneas.
- **Solo lee.** Ningún lector cambia lo que guardó una app. Única excepción: supabase-js renueva la sesión compartida con Metodología y Estudio-Labs.
- Funciona porque todo vive en psantos2729.github.io: el navegador comparte localStorage entre esas páginas. En otra dirección no ve nada.
- Los puntos de Daily Tracker y el resumen de FindU salen de **sus** módulos publicados (`/daily-tracker/js/dayScore.js`, `/FindU/js/home.items.js`). Si allá cambian de nombre esas funciones, ajustar `js/lectores.js`.
- `js/config.js`: lista de proyectos. `js/lectores.js`: un lector por app. `js/cursos.js` y `js/hoy.js`: reglas puras, con pruebas.
- Los textos de otras apps entran con `el()`, nunca con innerHTML.
- SAT Prep nunca se publica: ni preguntas ni figuras aquí.
