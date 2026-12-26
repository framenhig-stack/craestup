import { useId, useState } from "react";
import { isValidHistory, minimumGrade } from "../utils/calculations.js";
import { parseDecimal } from "../utils/numbers.js";
import { track } from "../utils/analytics.js";
import StepBadge from "./StepBadge.jsx";

const goalResultMap = {
  cumplida: "feasible",
  alcanzable: "feasible",
  inalcanzable: "not_feasible",
  incompleto: "incomplete",
};

const resultStyles = {
  cumplida: { label: "Meta cumplida", icon: "✓", color: "bg-sky-100 text-sky-800" },
  alcanzable: { label: "Meta alcanzable", icon: "↗", color: "bg-indigo-50 text-indigo-700" },
  inalcanzable: { label: "Meta inalcanzable", icon: "×", color: "bg-rose-50 text-rose-800" },
  incompleto: { label: "Datos incompletos", icon: "!", color: "bg-amber-50 text-amber-800" },
};

const isGradeValue = value => Number.isFinite(value) && value >= 0 && value <= 20;
const targetFormat = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 });

function findIncompleteCourses(courses, selectedSet) {
  return courses
    .map((course, index) => {
      const label = course.name?.trim() || `Curso ${index + 1}`;
      if (course.status === "withdrawn" || course.status === "recognized") return null;

      const isFree = selectedSet.has(course.id);
      const validStats = isGradeValue(course.mean) && Number.isFinite(course.sd) && course.sd > 0;
      const hasDoc = Number.isFinite(course.standardized)
        && typeof course.source === "string"
        && course.source.trim().length > 0;

      if (isFree) {
        return !Number.isFinite(course.credits) || course.credits <= 0 || !validStats ? label : null;
      }
      if (course.status === "qualitative" && !hasDoc && (!isGradeValue(course.grade) || !validStats)) {
        return null;
      }
      if (!Number.isFinite(course.credits) || course.credits < 0) return label;
      if (course.credits === 0) return null;
      return !hasDoc && (!isGradeValue(course.grade) || !validStats) ? label : null;
    })
    .filter(Boolean);
}

export default function GoalSimulator({ courses, history = null }) {
  const [target, setTarget] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [courseSelectorOpen, setCourseSelectorOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(() => courses.length === 0);
  const selectorId = useId();
  const panelId = `${selectorId}-goal-panel`;

  const eligibleCourses = courses.filter(course => course.status === "projected");
  const selected = eligibleCourses.filter(course => selectedIds.includes(course.id));
  const { validText, number: numericTarget } = parseDecimal(target);
  const validTarget = validText && numericTarget !== null;
  const hasSelection = selected.length > 0;
  const historyActive = Boolean(history?.enabled);
  const historyInvalid = historyActive && !isValidHistory(history);
  const canCalculate = validTarget && (courses.length > 0 || historyActive);
  const selectedSet = new Set(selected.map(course => course.id));

  // Los cursos seleccionados se simulan como libres. Con cero seleccionados,
  // el motor compara la meta con el historial y las notas ingresadas.
  let result = null;
  if (hasSubmitted && canCalculate) {
    const simulatedCourses = courses.map(course =>
      selectedSet.has(course.id) ? { ...course, status: "free" } : course
    );
    result = minimumGrade(numericTarget, simulatedCourses, history);
  }

  const incompleteNames = result?.status === "incompleto"
    ? findIncompleteCourses(courses, selectedSet)
    : [];
  const style = result ? resultStyles[result.status] : null;
  const targetInvalid = target !== "" && !validTarget;
  const collapsedSummary = validTarget
    ? `Meta actual: ${targetFormat.format(numericTarget)}`
    : "Simula la nota mínima para alcanzar tu meta";

  function toggleCourse(id) {
    setSelectedIds(previous => previous.includes(id)
      ? previous.filter(item => item !== id)
      : [...previous, id]);
  }

  return (
    <section aria-labelledby="goal-title" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-start-2 lg:row-start-2 lg:p-6">
      <h2 id="goal-title" className="text-lg font-semibold text-slate-900">
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={panelId}
          onClick={() => setIsExpanded(open => !open)}
          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-left transition-colors duration-150 motion-reduce:transition-none hover:text-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
        >
          <span className="flex min-w-0 items-center gap-2">
            <StepBadge step={3} />
            <span>¿Qué nota necesito?</span>
          </span>
          <span
            aria-hidden="true"
            className={`inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150 motion-reduce:transition-none ${
              isExpanded
                ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                : "border-slate-300 bg-white text-slate-700"
            }`}
          >
            <span className={`text-base leading-none transition-transform duration-200 motion-reduce:transition-none ${isExpanded ? "rotate-180" : ""}`}>
              ▾
            </span>
          </span>
        </button>
      </h2>

      {!isExpanded && (
        <p className="mt-1 truncate text-sm text-slate-600" title={collapsedSummary}>
          {collapsedSummary}
        </p>
      )}

      <div
        id={panelId}
        aria-hidden={!isExpanded}
        inert={!isExpanded}
        className={`grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none ${isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="pt-4">
            <p className="text-sm text-slate-600">Ingresa una meta de CRAEST y elige los cursos que quieres simular.</p>

            <form className="mt-4 space-y-4" onSubmit={event => {
              event.preventDefault();
              if (!canCalculate) return;
              const simulatedCourses = courses.map(course =>
                selectedSet.has(course.id) ? { ...course, status: "free" } : course
              );
              const outcome = minimumGrade(numericTarget, simulatedCourses, history);
              const mappedResult = goalResultMap[outcome?.status];
              setHasSubmitted(true);
              if (mappedResult) track("goal_simulated", { result: mappedResult });
            }}>
              <label htmlFor="goal-target" className="block text-sm font-medium text-slate-700">
                Mi CRAEST objetivo
                <input id="goal-target" type="text" inputMode="decimal" placeholder="Ej. 61"
                  value={target} onChange={event => setTarget(event.target.value)}
                  aria-invalid={targetInvalid}
                  aria-describedby={targetInvalid ? "goal-target-error" : undefined}
                  className="mt-1 min-h-11 w-full rounded-lg border border-slate-200 px-3 py-2 text-base tabular-nums text-slate-900 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600" />
              </label>
              {targetInvalid && <p id="goal-target-error" className="text-xs text-rose-800">Ingresa un número válido.</p>}

              <fieldset className="min-w-0">
                <legend className="sr-only">Cursos a simular</legend>
                <button
                  type="button"
                  aria-expanded={courseSelectorOpen}
                  aria-controls={selectorId}
                  onClick={() => setCourseSelectorOpen(open => !open)}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-sm font-medium text-slate-800 transition-colors duration-150 motion-reduce:transition-none hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
                >
                  <span>
                    Especificar cursos a simular
                    {selected.length > 0 && (
                      <span className="ml-1 text-slate-600">
                        ({selected.length} seleccionado{selected.length === 1 ? "" : "s"})
                      </span>
                    )}
                  </span>
                  <span aria-hidden="true" className={`shrink-0 transition-transform duration-300 motion-reduce:transition-none ${courseSelectorOpen ? "rotate-180" : ""}`}>
                    ▾
                  </span>
                </button>
                <div
                  id={selectorId}
                  aria-hidden={!courseSelectorOpen}
                  inert={!courseSelectorOpen}
                  className={`grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none ${courseSelectorOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                >
                  <div className="min-h-0 overflow-hidden">
                    {eligibleCourses.length === 0 && (
                      <p className="mt-2 text-sm text-slate-600">Añade cursos para seleccionarlos aquí.</p>
                    )}
                    <div className="mt-1 space-y-1">
                      {eligibleCourses.map((course, index) => (
                        <label key={course.id} className="flex min-h-11 items-center gap-3 rounded-lg px-2 hover:bg-slate-50">
                          <input type="checkbox" checked={selectedIds.includes(course.id)} onChange={() => toggleCourse(course.id)}
                            className="size-5 shrink-0 accent-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-600" />
                          <span className="min-w-0 wrap-anywhere text-sm text-slate-700">{course.name || `Curso ${index + 1}`}</span>
                        </label>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-slate-600">
                      {hasSelection
                        ? "Si eliges varios cursos, se buscará una misma nota mínima para todos."
                        : "Con cero cursos seleccionados, puedes comparar la meta con tus notas actuales."}
                    </p>
                  </div>
                </div>
              </fieldset>

              <button type="submit" disabled={!canCalculate}
                className="min-h-11 w-full rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-md focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:transform-none disabled:translate-y-0 disabled:bg-slate-200 disabled:text-slate-600">
                {hasSelection ? "Calcular nota mínima" : "Comprobar meta actual"}
              </button>
            </form>


          </div>
        </div>
      </div>

      {style && (
        <div className={`mt-4 rounded-lg p-4 ${style.color}`} aria-live="polite">
          <p className="font-semibold"><span aria-hidden="true">{style.icon}</span> {style.label}</p>
          {result.status === "alcanzable" && (
            <>
              <p className="mt-1 text-sm">
                {result.grade === 0 ? "Incluso con " : "Necesitas obtener "}
                <strong className="text-2xl tabular-nums">{result.grade}</strong>
                {result.grade === 0 ? " alcanzas tu meta." : " como nota mínima."}
              </p>
              <p className="mt-1 text-xs">La nota indicada se aplica a cada curso seleccionado.</p>
            </>
          )}
          {result.status === "cumplida" && <p className="mt-1 text-sm">Con las notas ingresadas alcanzas tu objetivo.</p>}
          {result.status === "inalcanzable" && (
            <p className="mt-1 text-sm">
              {hasSelection
                ? "Incluso con 20 en cada curso seleccionado, quedarías por debajo de la meta."
                : "Con las notas ingresadas quedas por debajo de la meta. Selecciona cursos para simular cuánto tendrías que subir."}
            </p>
          )}
          {result.status === "incompleto" && (
            <p className="mt-1 text-sm">
              {historyInvalid
                ? "Completa o corrige tu CRAEST actual (puntaje y créditos acumulados positivos)."
                : incompleteNames.length > 0
                  ? `Revisa los datos (créditos, promedio, desviación y nota si no está seleccionado) de: ${incompleteNames.join(", ")}.`
                  : "Revisa los créditos, promedios y desviaciones de tus cursos, y las notas de los cursos que dejas sin seleccionar."}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
