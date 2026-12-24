# CraestUp · Auditoría previa al despliegue

**Veredicto final.** CraestUp está listo para la revisión manual local. Las tres correcciones previas a la publicación pasaron la regresión. Quedan por comprobar la experiencia en un móvil físico y el uso con lector de pantalla. El foco en la confirmación de borrado sigue pendiente.

## Regresión final

- **56/56 pruebas** de Vitest y compilación de Vite sin errores. El JavaScript generado pesó 249.86 kB (78.33 kB gzip).
- **Almacenamiento.** En Chrome, los cambios se conservaron al recargar y reabrir. Con acceso bloqueado, apareció el aviso y se pudo editar el ejemplo hasta alcanzar 61.00.
- **Simulador.** Con Estadística seleccionada, meta 61 pide 15 y meta `61,001` pide 16. La pantalla muestra la nota entera sin el umbral decimal. Con cero selecciones, meta 59 figura como cumplida y meta 61 queda por encima de las notas ingresadas.
- **Vista móvil.** Con el mismo nombre largo, el documento mantuvo 375 px, el texto ocupó cuatro líneas y el resumen se mantuvo fijo. El empate y la exclusión del ranking se mostraron correctamente.
- **Teclado.** Se reprodujeron los dos detalles del borrado. Escape desde el botón inicial deja abierta la confirmación y, tras confirmar, el foco pasa al cuerpo de la página.

## Evidencia de la auditoría inicial

- Vitest aprobó **55/55** pruebas en tres archivos. Vite 7.3.8 generó el build sin advertencias. El CSS de esta ejecución pesó **16.31 kB** y el JavaScript **249.25 kB** (78.12 kB gzip).
- Probé la app servida por Vite en Chrome headless con un perfil temporal, a **1280 × 800** y con emulación de **375 × 667**. Comprobé el DOM, medidas de layout, cambios de formulario, foco y persistencia real del navegador. Quedan pendientes el teclado móvil físico y la experiencia con lector de pantalla.
- La fórmula pondera por créditos la nota estandarizada de cada intento. El ejemplo da 59 con 10 créditos. En Estadística, subir un punto aporta `10 × 3 / (1.5 × 10) = 2` al total. La media y la desviación corresponden al curso y semestre, considerando los distintos horarios. Conviene identificar el resultado como **estimación de los cursos ingresados** cuando el estudiante carga solo parte de su historial. [Definición del CRAEst, EE.GG.LL.](https://estudios-generales-letras.pucp.edu.pe/matricula-2024-2-cual-es-la-diferencia-entre-craest-y-pe3/) · [Población de referencia, PUCP](https://facultad-artes-escenicas.pucp.edu.pe/noticias/preguntas-frecuentes-sobre-los-nuevos-criterios-para-asignar-turnos-de-matricula/)
- La comparación exacta del solver y las regresiones C01–C20 están en las pruebas del proyecto. La especificación investigada y el oráculo original no aparecieron en este checkout. El contraste local usó las pruebas y la auditoría anterior. Tratamiento oficial de repitencias y redondeo interno institucional siguen **PENDIENTE_VERIFICAR**.

## Tres hallazgos iniciales

| Prioridad | Evidencia reproducida | Cambio propuesto y criterio de aceptación |
| --- | --- | --- |
| Alta · acceso a la app | Si el getter de `window.localStorage` lanza `SecurityError`, el montaje deja la pantalla vacía. Los parámetros por defecto de `loadCourses` y `saveCourses` leen la propiedad antes de entrar en el `try`. Las pruebas existentes simulan errores de los métodos del objeto. | Resolver el acceso dentro del `try`, preservar la inyección de storage para pruebas y avisar si la sesión solo puede guardar en memoria. Con acceso denegado se debe poder añadir, editar y simular. |
| Media · resultado del simulador | En el ejemplo, seleccionando Estadística con meta `61,001`, se pide correctamente **16**, pero se lee «Umbral exacto: 15.00». El umbral es **15.0005**. Además, con meta 59 y sin cursos libres, el motor reconoce «cumplida», pero el botón queda deshabilitado y el resultado no aparece. | Mantener la comparación exacta. Mostrar solo la nota entera o explicar que el umbral supera 15 aunque redondee a 15.00. Habilitar la comparación del escenario actual cuando haya notas computables y cero cursos seleccionados, con mensajes propios tanto al alcanzar la meta como al quedar por debajo. |
| Media · ancho móvil | A 375 px, los nombres del ejemplo caben. Al introducir `Curso` seguido de 90 letras sin espacios, el `fieldset` del simulador mide 896 px y el documento llega a **929 px** de ancho. | Permitir que el `fieldset` se encoja con `min-w-0` y que el nombre se parta dentro de su fila. Con el mismo texto, el ancho del documento debe seguir en 375 px y las acciones deben quedar visibles. |

### Observaciones de interacción

- **Teclado.** Al abrir «Eliminar», el foco sigue en el botón inicial y Escape inmediato deja abierta la confirmación. «Cancelar» sí devuelve el foco. Al confirmar la eliminación, el foco termina en el cuerpo del documento. Dar foco inicial a «Cancelar» y, al confirmar, dirigirlo al curso vecino o al botón de añadir. [CourseCard](src/components/CourseCard.jsx)
- **Datos incompletos.** Si falta la nota de un curso que quedó fijo, el simulador pide créditos, promedio y desviación, incluso cuando esos tres datos ya están completos. Incluir la nota y, si es posible, identificar el curso que falta completar. Asociar también el error de la meta a su input mediante `aria-describedby`. [GoalSimulator](src/components/GoalSimulator.jsx)
- **Persistencia.** En una sesión normal sobreviven los cursos y sus números. La meta y la selección son transitorias. La normalización acepta IDs repetidos de un archivo guardado dañado. Dos filas con el mismo ID compartirían los callbacks de edición y eliminación. Es un riesgo detectado por lectura del código, fuera del flujo normal de creación con UUID. [Almacenamiento](src/utils/storage.js) · [Estado de la app](src/App.jsx)

## Matriz manual para la regresión

Desde `craestup/`, ejecutar `npm run dev` y abrir la URL que imprima Vite en un perfil de prueba. Iniciar cada fila que menciona «ejemplo» con el ciclo original y sus tres notas en 14. Repetir en escritorio y a 375 px en DevTools. La última columna conserva las observaciones de la auditoría inicial y la sección «Regresión final» registra el estado posterior.

| Caso | Acción | Resultado esperado | Observado |
| --- | --- | --- | --- |
| Inicio y cálculo | Abrir con almacenamiento vacío, cargar ejemplo y subir Estadística de 14 a 15. | Dos acciones iniciales. Después, 10 créditos, CRAEST 59.00 → 61.00 y Estadística primera con +2.00. | Pasó. |
| Cero y ausencia | En el ejemplo, vaciar la nota de Cálculo y luego escribir 0. Agregar una fila vacía y asignarle 0 créditos. | Nota vacía → Incompleto con 10 créditos conocidos. Nota 0 → 45.00. La nueva fila vacía vuelve incompleto el escenario y con 0 créditos deja de pesar. | Pasó para nota y crédito. |
| Una nota común | Ejemplo, meta 61. Seleccionar Estadística, calcular y luego marcar también Física. | Primero 15 en Estadística. Luego 15 en ambos, con umbral aproximado de 14.57. El CRAEST del editor sigue en 59. | El simulador actualizó ambos resultados. |
| Fronteras y estados | Ejemplo, solo Estadística. Tras calcular, cambiar meta a `61,001`, luego 73 y luego −1. Después usar meta 59 y desmarcar Estadística. | 16, inalcanzable y 0 respectivamente. Sin selección, el escenario actual alcanza 59. | Enteros correctos. Fallaron la presentación del umbral y el acceso a «Meta cumplida». |
| Datos fijos faltantes | Ejemplo, meta 61 y solo Estadística seleccionada. Borrar la nota de Cálculo. | Resumen y simulador incompletos. El mensaje debe indicar que falta la nota de Cálculo. | Estado correcto, orientación insuficiente. |
| Ranking y exclusiones | Ejemplo, cambiar σ de Física a `1,5` y nota de Cálculo a `19,5`. Después poner σ de Estadística en 0. | Estadística y Física comparten #1 (+2.00). Cálculo figura excluido por falta de margen. Con σ cero, error en el campo y ranking incompleto. | Pasó. |
| Móvil y teclado | A 375 px, usar el nombre largo descrito arriba, desplazarse al ranking y abrir «Eliminar». Pulsar Escape desde el botón inicial. Luego confirmar un borrado. | Sin desbordamiento, resumen fijo, Escape cancela y el foco queda en un control útil tras borrar. | Resumen fijo correcto. Fallaron ancho, Escape inmediato y foco posterior. |
| Persistencia normal | Cambiar una nota a `19,5`, recargar y reabrir la URL en otra pestaña del mismo perfil y origen. | Siguen el curso editado, el valor 19.5 y el mismo CRAEST al recargar. | Pasó. |
| Persistencia bloqueada | En un perfil aislado, denegar acceso al almacenamiento del sitio y recargar. Comprobar específicamente el caso en que leer la propiedad lanza una excepción. | App usable en memoria y aviso de que los cambios se perderán al cerrar. | Pantalla vacía al simular un getter que lanza `SecurityError` antes del montaje. |

## Pasos siguientes del roadmap

**Paso 13 · Vercel**

- [ ] Revisar el commit de despliegue. En esta auditoría, `src/components/`, `src/data/` y `src/utils/` figuraban sin seguimiento y había cambios pendientes en el manifiesto y el lockfile. Verificar en un checkout limpio con `npm ci`, `npm test` y `npm run build`.
- [ ] Usar `craestup/` como directorio raíz, preset Vite, build `npm run build` y salida `dist`. Probar primero la URL de preview. [Vite en Vercel](https://vercel.com/docs/frameworks/frontend/vite)
- [ ] En un móvil físico, abrir la URL HTTPS, cargar el ejemplo, editar con teclado decimal, llegar al último campo con el teclado abierto y verificar que el resumen deje visible el foco. Repetir el empate, el nombre largo y la recarga. Cerrar y reabrir en el mismo navegador y en el mismo dominio. Probar la lectura de etiquetas, errores, resultado y prioridad con VoiceOver o TalkBack.

**Paso 14 · CS50x**

- [ ] Crear `README.md` en la carpeta de entrega, con título, URL de la demo y descripción en varios párrafos. Explicar los archivos escritos y las decisiones de diseño. CS50x orienta hacia unas 750 palabras. Para CraestUp, explicar la separación React/motor, la frontera 61 frente a 61.001, el almacenamiento local y cómo correr el proyecto. [Instrucciones oficiales del Final Project](https://cs50.harvard.edu/x/2026/project/)
- [ ] Grabar un video de **hasta 3 minutos**. La apertura debe mostrar título, nombre, usuarios de GitHub y edX, ciudad, país y fecha de grabación. Después demostrar la app. Un recorrido de 2:40 puede mostrar 59 → 61, el ranking, la nota mínima y la recarga. Subirlo con visibilidad pública o no listada y enviar el formulario oficial. [Requisitos del video](https://cs50.harvard.edu/x/2026/project/)
- [ ] Citar la asistencia de IA en comentarios del código correspondiente. En los fuentes revisados aparecen menciones a Codex en el motor y sus pruebas. Revisar los pasos 08–11 y atribuir la asistencia real de Antigravity donde corresponda. Un resumen en el README también permite explicar tu contribución y cómo verificaste el resultado. [Regla de IA para el proyecto final](https://cs50.harvard.edu/x/2026/project/)
- [ ] Ejecutar `submit50 cs50/problems/2026/x/project` desde la carpeta que contenga el README y el código. Abrir el Gradebook para verificar la recepción. [Entrega oficial de CS50x](https://cs50.harvard.edu/x/2026/project/)

**Alcance posterior.** Las cuentas, la sincronización entre dispositivos, la lectura de PDF, PE3 y las estadísticas históricas pueden esperar. El lanzamiento ya tiene un recorrido demostrable con datos sintéticos y resultados reproducibles.
