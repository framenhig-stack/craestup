# CraestUp

> Planifica tus notas. Mejora tu CRAEST.

#### Video Demo: <URL> https://youtu.be/HtUbG9NRuMk

**Live Demo (opcional):** https://craestup.vercel.app

**Autor/a:** Franco Shigueo Mendoza Higa   -  framenhig-stack (username de github)

**Curso / institución:** CS50X - HARVARD

## Descripción

CraestUp es una aplicación web para que estudiantes de la Pontificia Universidad Católica del Perú (PUCP) organicen sus cursos y exploren cómo sus notas podrían influir en su promedio estandarizado (CRAEST). El proyecto se desarrolló como trabajo final de CS50x. Su propósito es convertir cálculos que suelen hacerse a mano —y que son fáciles de repetir con errores al combinar notas, créditos y estadísticas— en una herramienta interactiva para planificar escenarios académicos. No reemplaza los registros oficiales de la Universidad ni garantiza un resultado académico: ofrece una simulación basada en los datos que ingresa cada persona.

La aplicación permite agregar cursos desde un catálogo de Estudios Generales Ciencias (EEGGCC) o crear cursos manualmente para materias que no estén allí. En cada curso se pueden editar nombre, créditos, nota, promedio del grupo (μ) y desviación estándar (σ). Los campos vacíos se conservan como datos ausentes, no como ceros; por eso una nota real de 0 se distingue de una nota todavía no ingresada. Las tarjetas de curso muestran un resumen compacto y se pueden desplegar para editar sus datos. Los cursos agregados se abren automáticamente para facilitar la entrada inmediata de notas.

El catálogo contiene cursos de los ciclos 1 a 4 y se puede filtrar por ciclo, buscar por nombre o código y elegir la malla nueva o antigua. En esta versión, las etiquetas corresponden al Plan 2027 (nueva malla) y al Plan 2026 (antigua malla), según la clasificación documentada del proyecto. La opción de ingreso manual permanece disponible, de modo que el catálogo no limita el uso a EEGGCC. El historial previo es opcional: se puede empezar sin él o ingresar un CRAEST acumulado y sus créditos históricos para proyectar sobre un punto de partida anterior. Si se usa historial, se deben añadir solo los cursos posteriores al corte para evitar contarlos dos veces.

CraestUp muestra el CRAEST calculable o estimado y comunica cuando faltan datos necesarios. También incluye dos herramientas de planificación. El simulador de meta busca la menor nota entera común que se tendría que obtener en los cursos seleccionados para alcanzar un CRAEST objetivo; si no se seleccionan cursos, permite comprobar la situación actual. El ranking ordena cursos proyectados según el impacto matemático estimado de subir un punto en cada uno, manteniendo fijas sus estadísticas y considerando el peso de créditos del escenario. Ese orden representa impacto numérico, no dificultad, horas requeridas ni una recomendación académica completa.

El estado de cursos e historial se guarda localmente en el navegador mediante `localStorage`, sin cuenta ni servidor. La información permanece en ese navegador y no se sincroniza automáticamente entre dispositivos. Si el navegador bloquea el almacenamiento, la aplicación puede seguir abierta, pero los cambios podrían perderse al recargar. Los datos se pueden editar o borrar desde la interfaz.

## Cómo funciona el cálculo

Para un curso con nota `n`, promedio `μ` y desviación estándar positiva `σ`, el motor obtiene una puntuación estandarizada con la transformación `50 + 10 × (n − μ) / σ`. Después calcula el promedio ponderado por créditos de los cursos incluidos y, si está activado, combina el subtotal con el CRAEST y los créditos del historial previo. Cuando faltan datos requeridos, informa que el escenario está incompleto en vez de presentar un resultado como definitivo. La fórmula y las reglas de inclusión están implementadas en el motor del proyecto; antes de tomar decisiones oficiales, se deben contrastar con las reglas vigentes de la PUCP.

## Estructura principal

- `src/main.jsx`: punto de entrada; monta la aplicación React.
- `src/App.jsx`: mantiene el escenario (cursos e historial), guarda cambios y deriva el resumen y el ranking.
- `src/components/Header.jsx`: encabezado e identidad de CraestUp.
- `src/components/CraestSummary.jsx`: resultado estandarizado, créditos considerados y estado del cálculo.
- `src/components/HistoryCard.jsx`: activa o desactiva el historial previo y permite editarlo.
- `src/components/CourseList.jsx`: lista, creación y eliminación de cursos, botón de agregar, selector y estado de expansión.
- `src/components/CourseCard.jsx`: resumen desplegable, formulario de edición y confirmación accesible de eliminación.
- `src/components/CourseCatalogPicker.jsx`: búsqueda, filtros de ciclo/malla, selección del catálogo e ingreso manual.
- `src/components/GoalSimulator.jsx`: entrada de la meta y simulación de nota mínima.
- `src/components/StudyRanking.jsx`: ranking de impacto por punto y explicación de cursos excluidos.
- `src/components/AnalyticsOptOut.jsx`: control por navegador para activar o desactivar las métricas anónimas desde la vista Privacidad.
- `src/data/courses.js`: crea cursos vacíos con datos ausentes explícitos y ejemplos ficticios.
- `src/data/pucpCatalog.json`: catálogo local de EEGGCC; conserva código, nombre, créditos y ciclo, y añade clasificación curricular.
- `src/utils/calculations.js`: motor matemático puro para estandarización, promedio ponderado, impacto, ranking y nota mínima.
- `src/utils/numbers.js`: interpreta entradas decimales con punto o coma y mantiene vacío como `null`.
- `src/utils/storage.js`: carga, normaliza y guarda cursos e historial en `localStorage`; admite la migración del formato anterior.
- `src/utils/catalog.js`: normaliza texto y filtra el catálogo por malla, ciclo y búsqueda.
- `src/utils/analytics.js`: capa opcional de analítica anónima (script de Umami Cloud, lista blanca de eventos, opt-out y Do Not Track).
- `*.test.js` junto a los módulos: pruebas automatizadas de cálculos, almacenamiento, números, creación de cursos, catálogo y analítica.
- `index.html`, `src/index.css` y `vite.config.js`: documento HTML, estilos globales y configuración de Vite/Tailwind.

## Decisiones de diseño

Se eligió React para organizar la interfaz en componentes y mantener el estado de cursos e historial en un único escenario. Vite ofrece un servidor local y compilación de producción rápidos; Tailwind CSS permite mantener estilos consistentes y adaptar la interfaz a pantallas pequeñas sin agregar una biblioteca de componentes. La aplicación es completamente frontend: para este prototipo, `localStorage` evita exigir backend, cuentas o una base de datos. Como contrapartida, los datos quedan limitados al navegador y dispositivo actuales.

El motor se separó de la interfaz para poder probar las reglas matemáticas con datos directos y reducir la posibilidad de que una actualización visual altere los cálculos. `fraction.js` ayuda a conservar comparaciones decimales precisas —por ejemplo, al determinar si se alcanza una meta— en vez de depender únicamente de aproximaciones de punto flotante. El ranking estima el aumento del CRAEST por un punto adicional a partir de créditos, desviación estándar y créditos totales; excluye los cursos que no cumplen los requisitos para esa comparación y explica las razones. El catálogo incluye mallas como clasificación explícita, no deduce equivalencias solo porque dos cursos tengan nombres parecidos. Vitest permite ejecutar las pruebas del motor, almacenamiento y utilidades sin iniciar la aplicación completa.

## Analítica anónima

El sitio publicado usa [Umami Cloud](https://umami.is) para contar el uso anónimo de la app. El ID del sitio se configura al compilar mediante la variable de entorno `VITE_ANALYTICS_WEBSITE_ID` (ver `.env.example`); es un identificador público, no un secreto. Si la variable falta, o fuera de builds de producción, la analítica queda completamente desactivada y la app funciona igual.

Solo se envían eventos anónimos de una lista blanca cerrada: cambio de vista, carga del ejemplo, apertura del catálogo, alta de curso (catálogo o manual), activación del historial previo, primer curso con todos los datos numéricos completos (créditos, nota, μ y σ > 0), escenario calculable, simulación de meta (alcanzable, no alcanzable o incompleta), visualización del ranking y apertura o envío de comentarios (solo categoría). Nunca se envían notas, promedios, desviaciones, créditos, nombres de cursos, mensajes, contacto, historial ni texto libre, y Umami no usa cookies. Umami Cloud registra además métricas técnicas agregadas (página y referrer, navegador, dispositivo y país aproximado); consulta la [política de privacidad de Umami](https://umami.is/privacy).

La vista Privacidad incluye un botón por navegador para desactivar las métricas (se guarda en `localStorage` con la clave `craestup.analytics.optout`), y el script se carga respetando Do Not Track. Si el navegador bloquea la analítica o el script falla, la aplicación sigue funcionando con normalidad.

## Ejecutar en local

Requisitos: Node.js y npm instalados.

```bash
cd craestup
npm install
npm run dev
```

Vite mostrará la dirección local para abrir en el navegador. Para comprobar el proyecto y generar la compilación de producción:

```bash
npm test
npm run build
npm run preview
```

## Limitaciones y mejoras futuras

Esta versión no se conecta a sistemas de la PUCP, no verifica automáticamente las notas o estadísticas y no sincroniza datos entre dispositivos. El catálogo se limita a EEGGCC y a los ciclos incluidos; sus créditos, ciclos y mallas deben mantenerse contrastados con fuentes curriculares vigentes. La fórmula, los estados y las reglas de ponderación de la v1.0 requieren verificación frente a la normativa oficial aplicable antes de usar el resultado como dato oficial. El impacto del ranking es matemático: todavía no modela dificultad, tiempo de estudio, probabilidad individual de mejorar ni variaciones futuras de μ y σ. Tampoco ofrece por ahora un preset de σ para estudiantes que no conocen la desviación estándar exacta; es preferible dejar el dato vacío a presentar una estimación no documentada como si fuera real.

Posibles siguientes pasos: ampliar y revisar el catálogo con fuentes oficiales, documentar las reglas de cálculo verificadas, evaluar opciones transparentes para estimar σ, añadir importación/exportación de escenarios y estudiar una sincronización opcional con controles claros de privacidad.

## Herramientas y atribuciones

CraestUp utiliza React y React DOM, Vite, Tailwind CSS, `fraction.js` y Vitest; las dependencias y sus versiones se registran en `package.json` y `package-lock.json`. El motor matemático incluye un comentario de atribución que indica que su migración desde `calculations.py` recibió asistencia de OpenAI Codex y que sus casos de referencia provienen del oráculo T2 de CraestUp. La asistencia de herramientas generativas se reconoce aquí; la responsabilidad de revisar el código, los datos curriculares y los resultados antes de publicar corresponde al equipo del proyecto.

**Enlace del repositorio:** https://github.com/framenhig-stack/craestup.git
