import { useId, useState } from "react";
import { craest, isValidHistory, minimumGrade } from "../utils/calculations.js";
import { parseDecimal } from "../utils/numbers.js";
import { track } from "../utils/analytics.js";
import StepBadge from "./StepBadge.jsx";

const goalResultMap = {
  cumplida: "feasible",
  alcanzable: "feasible",
  inalcanzable: "not_feasible",
  incompleto: "incomplete",
};

const EXIGENTE_DESDE = 15;
const EMPTY_NOTICE = "Agrega al menos un curso o activa tu historial para simular.";
const DEFAULT_SUMMARY = "Elige tu CRAEST objetivo y calcula la nota que necesitas";
const isGradeValue = value => Number.isFinite(value) && value >= 0 && value <= 20;
const targetFormat = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 });

function resultStyle(result) {
  if (!result) return null;
  if (result.status === "cumplida") {
    return { label: "Meta cumplida", icon: "✓", color: "bg-emerald-50 text-emerald-900" };
  }
  if (result.status === "alcanzable") {
    return result.grade >= EXIGENTE_DESDE
      ? { label: "Exigente", icon: "↗", color: "bg-amber-50 text-amber-900" }
      : { label: "Alcanzable", icon: "↗", color: "bg-indigo-50 text-indigo-900" };
  }
  if (result.status === "inalcanzable") {
    return { label: "Fuera de rango", icon: "×", color: "bg-rose-50 text-rose-900" };
  }
  return { label: "Faltan datos", icon: "!", color: "bg-amber-50 text-amber-900" };
}

function resultHeadline(result, targetLabel) {
  if (result.status === "cumplida") return `Meta ${targetLabel}: ya la cumples`;
  if (result.status === "alcanzable") {
    return result.grade === 0
      ? `Meta ${targetLabel}: incluso con 0 alcanzas tu meta`
      : `Meta ${targetLabel}: necesitas al menos ${result.grade}`;
  }
  if (result.status === "inalcanzable") return `Meta ${targetLabel}: fuera de rango`;
  return `Meta ${targetLabel}: faltan datos`;
}

function collapsedSummaryFor({ result, validTarget, numericTarget }) {
  if (!validTarget) return DEFAULT_SUMMARY;
  const meta = `Meta ${targetFormat.format(numericTarget)}`;
  if (!result) return `Meta actual: ${targetFormat.format(numericTarget)}`;
  if (result.status === "cumplida") return `${meta} · ya la cumples`;
  if (result.status === "alcanzable") {
    return result.grade === 0
      ? `${meta} · incluso con 0 alcanzas tu meta`
      : `${meta} · necesitas al menos ${result.grade}`;
  }
  if (result.status === "inalcanzable") return `${meta} · fuera de rango`;
  return `${meta} · faltan datos`;
}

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

export default function GoalSimulator({ courses, history = null, summary = null }) {
  const [target, setTarget] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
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

  // El resultado se deriva de forma reactiva: apenas hay una meta válida y
  // datos suficientes se muestra, sin obligar a pulsar ningún botón.
  let result = null;
  if (canCalculate) {
    const simulatedCourses = courses.map(course =>
      selectedSet.has(course.id) ? { ...course, status: "free" } : course
    );
    result = minimumGrade(numericTarget, simulatedCourses, history);
  }

  // CRAEST actual para proponer metas rápidas. Usa `summary` de App si viene;
  // si no, lo calcula como respaldo (sin modificar el motor).
  const currentSummary = summary ?? craest(courses, history);
  const currentValue = Number.isFinite(currentSummary.value)
    ? Math.round(currentSummary.value * 100) / 100
    : null;
  const quickTargets = [];
  if (currentValue !== null) {
    const round5 = Math.floor(currentValue / 5) * 5 + 5;
    const candidates = [
      { value: Math.round((currentValue + 0.5) * 100) / 100, label: "+0.5" },
      { value: Math.round((currentValue + 1) * 100) / 100, label: "+1.0" },
      { value: round5, label: `Meta ${round5}` },
    ];
    candidates.forEach(candidate => {
      const usable = Number.isFinite(candidate.value) && candidate.value > 0 && candidate.value <= 100;
      if (usable && !quickTargets.some(item => item.value === candidate.value)) {
        quickTargets.push(candidate);
      }
    });
  }

  const incompleteNames = result?.status === "incompleto"
    ? findIncompleteCourses(courses, selectedSet)
    : [];
  const style = resultStyle(result);
  const headline = result ? resultHeadline(result, targetFormat.format(numericTarget)) : "";
  const targetInvalid = target !== "" && !validTarget;
  const showEmptyNotice = validTarget && !canCalculate;
  const announcement = result ? headline : showEmptyNotice ? EMPTY_NOTICE : "";
  const collapsedSummary = collapsedSummaryFor({ result, validTarget, numericTarget });

  function toggleCourse(id) {
    setSelectedIds(previous => previous.includes(id)
      ? previous.filter(item => item !== id)
      : [...previous, id]);
  }

  return (
    <section aria-labelledby="goal-title" className="min-w-0 rounded-2xl border border-slate-200 bg-card p-4 shadow-sm lg:col-start-2 lg:row-start-2 lg:p-6">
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
            <span>¿Qué CRAEST quiero?</span>
          </span>
          <span
            aria-hidden="true"
            className={`inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150 motion-reduce:transition-none ${
              isExpanded
                ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                : "border-slate-300 bg-card text-slate-700"
            }`}
          >
            <span className={`text-base leading-none transition-transform duration-200 motion-reduce:transition-none ${isExpanded ? "rotate-180" : ""}`}>
              ▾
            </span>
          </span>
        </button>
      </h2>

      {!isExpanded && (
        <p className="mt-1 truncate text-sm text-slate-600 tabular-nums" title={collapsedSummary}>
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
            <p className="text-sm text-slate-600">
              Escribe el CRAEST que quieres alcanzar y elige los cursos que quieres simular.
            </p>

            <form className="mt-4 space-y-5" onSubmit={event => {
              event.preventDefault();
              if (!canCalculate) return;
              const mappedResult = goalResultMap[result?.status];
              if (mappedResult) track("goal_simulated", { result: mappedResult });
            }}>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <StepBadge step={1} />
                  <h3 className="text-sm font-semibold text-slate-900">Tu meta</h3>
                </div>
                <label htmlFor="goal-target" className="block text-sm font-medium text-slate-700">
                  CRAEST que quiero alcanzar
                  <input id="goal-target" type="text" inputMode="decimal" placeholder="Ej. 61"
                    value={target} onChange={event => setTarget(event.target.value)}
                    aria-invalid={targetInvalid}
                    aria-describedby={targetInvalid ? "goal-target-error" : undefined}
                    className="mt-1 min-h-11 w-full rounded-lg border border-slate-200 px-3 py-2 text-base tabular-nums text-slate-900 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600" />
                </label>
                {targetInvalid && <p id="goal-target-error" className="text-xs text-rose-800">Ingresa un número válido.</p>}
                {currentValue !== null && quickTargets.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-600 tabular-nums">
                      Meta rápida desde tu CRAEST actual ({targetFormat.format(currentValue)}):
                    </span>
                    {quickTargets.map(option => {
                      const isActive = validTarget && Math.abs(numericTarget - option.value) < 1e-9;
                      return (
                        <button
                          key={option.label}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => setTarget(String(option.value))}
                          aria-label={`${option.label}: fijar meta en ${targetFormat.format(option.value)}`}
                          className={`inline-flex min-h-11 items-center rounded-full border px-3 text-sm font-semibold tabular-nums transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 ${
                            isActive
                              ? "border-indigo-600 bg-indigo-600 text-white"
                              : "border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100"
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <fieldset className="min-w-0 space-y-2">
                <legend className="sr-only">Cursos a simular</legend>
                <div className="flex items-center gap-2">
                  <StepBadge step={2} />
                  <span className="text-sm font-semibold text-slate-900">Cursos a simular (opcional)</span>
                </div>
                <button
                  type="button"
                  aria-expanded={courseSelectorOpen}
                  aria-controls={selectorId}
                  onClick={() => setCourseSelectorOpen(open => !open)}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-slate-300 bg-card px-3 py-2 text-left text-sm font-medium text-slate-800 transition-colors duration-150 motion-reduce:transition-none hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
                >
                  <span>
                    Elige qué cursos quieres simular (opcional)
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
              <p className="text-xs text-slate-600">
                El resultado se calcula automáticamente al ingresar una meta válida.
              </p>
            </form>

            <div className="mt-5">
              <div className="mb-2 flex items-center gap-2">
                <StepBadge step={3} />
                <h3 className="text-sm font-semibold text-slate-900">Resultado</h3>
              </div>
              <p aria-live="polite" aria-atomic="true" className="sr-only">{announcement}</p>

              {style ? (
                <div className={`rounded-lg p-4 ${style.color}`}>
                  <p className="font-semibold"><span aria-hidden="true">{style.icon}</span> {style.label}</p>
                  <p className="mt-2 text-lg font-semibold tabular-nums sm:text-xl">{headline}</p>
                  {result.status === "alcanzable" && (
                    <>
                      <p className="mt-1 text-sm">
                        {result.grade === 0 ? "Incluso con " : "Necesitas obtener "}
                        <strong className="text-2xl tabular-nums">{result.grade}</strong>
                        {result.grade === 0 ? " alcanzas tu meta." : " como nota mínima."}
                      </p>
                      <p className="mt-1 text-xs">La nota indicada se aplica a cada curso seleccionado.</p>
                      <p className="mt-1 text-xs">
                        Se marca como «Exigente» si necesitas {EXIGENTE_DESDE} o más (implica un esfuerzo alto).
                      </p>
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
              ) : showEmptyNotice ? (
                <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{EMPTY_NOTICE}</p>
              ) : (
                <p className="text-sm text-slate-600">Ingresa tu meta para ver el resultado.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
