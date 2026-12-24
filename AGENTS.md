# CraestUp — Reglas del agente

Calculadora/simulador de CRAEST para la PUCP (CS50x Final Project).
100 % frontend en el navegador con `localStorage` (sin backend, login ni BD).

## Stack y comandos
- React 19, Vite 7, Tailwind CSS v4 (`@tailwindcss/vite`), JS puro, `fraction.js`, Vitest.
- Tests: `npm test`
- Build: `npm run build`

## Estructura clave
- `src/App.jsx` — Estado raíz `scenario = { courses, history }`; deriva `summary` y `ranking`.
- `src/utils/calculations.js` — Motor matemático puro (`fraction.js`).
- `src/utils/storage.js` — Persistencia en `localStorage` (`"craestup.courses.v1"`, migra v1→v2).
- `src/utils/numbers.js` — `parseDecimal` (acepta `.` y `,`, vacío → `null`).
- `src/data/courses.js` — `createCourse()` y `createExampleCourses()`.
- `src/data/pucpCatalog.json` — Catálogo de cursos de EEGGCC (ciclos 1–4).
- `src/components/` — `Header`, `CraestSummary`, `HistoryCard`, `CourseList`, `CourseCard`, `CourseCatalogPicker`, `GoalSimulator`, `StudyRanking`.

## Reglas estrictas
- NO modificar `src/utils/calculations.js` salvo pedido explícito.
- NO romper ni eliminar tests de Vitest existentes.
- NO instalar librerías externas sin confirmación previa.
- NO usar `alert()` ni `confirm()` nativos del navegador.
- Conservar el título **«Promedio estandarizado»** en `CraestSummary.jsx`.
- Distinguir siempre `0` de dato vacío (`null`). Nunca precargar `0` por defecto.
- No inventar datos curriculares (créditos, ciclos o malla); reportar casos dudosos antes de asumir.

## Estilo y verificación
- El usuario está aprendiendo React: código modular y explicaciones breves de decisiones clave (estado, props, accesibilidad).
- Al terminar cada cambio, ejecutar `npm test` y `npm run build`.