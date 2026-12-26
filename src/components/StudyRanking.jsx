import { useEffect, useId, useState } from "react";
import { trackOnce } from "../utils/analytics.js";
import StepBadge from "./StepBadge.jsx";

const impactFormat = new Intl.NumberFormat("es-PE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "always",
});

const isSameImpact = (a, b) => Math.abs(a - b) < 1e-9;

export default function StudyRanking({ entries, excluded = [], incomplete = false, historyInvalid = false, isExample = false }) {
  const [showOtherCourses, setShowOtherCourses] = useState(false);
  const otherCoursesId = useId();
  // Copiamos el arreglo para ordenar sin modificar las props.
  const ranked = [...entries].sort((a, b) => b.impact - a.impact);
  const highestImpact = ranked[0]?.impact;
  const priorityCount = ranked.filter(course => isSameImpact(course.impact, highestImpact)).length;
  const tied = priorityCount > 1;
  const priorityCourses = ranked.slice(0, priorityCount);
  const otherCourses = ranked.slice(priorityCount);

  useEffect(() => {
    if (ranked.length > 0) trackOnce("ranking_viewed");
  }, [ranked.length]);

  return (
    <section aria-labelledby="ranking-title" className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-start-2 lg:row-start-3 lg:p-6">
      <h2 id="ranking-title" className="flex flex-wrap items-center gap-2 text-lg font-semibold text-slate-900">
        <StepBadge step={4} />
        <span>¿Dónde conviene estudiar más?</span>
      </h2>
      <p className="mt-1 text-sm text-slate-600">Impacto en tu CRAEST al subir un punto en cada curso.</p>
      {isExample && <p className="mt-3 text-xs font-medium text-slate-600">Ciclo de ejemplo · datos ficticios</p>}

      {incomplete ? (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          {historyInvalid
            ? "Completa o corrige tu CRAEST actual (puntaje y créditos acumulados positivos) para calcular el impacto exacto."
            : "Completa los datos de todos tus cursos para calcular el impacto exacto de cada uno."}
        </p>
      ) : ranked.length === 0 ? (
        <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
          Aún no hay cursos con impacto disponible.
        </p>
      ) : (
        <>
          <ol className="mt-4 space-y-2">
            {priorityCourses.map(course => (
              <li key={course.id} className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-amber-800">
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="mr-1 inline h-3.5 w-3.5 text-amber-500">
                      <path d="m12 2.5 2.9 5.88 6.49.94-4.7 4.58 1.11 6.47L12 17.31l-5.8 3.06 1.1-6.47-4.7-4.58 6.5-.94L12 2.5Z" />
                    </svg>
                    Prioridad #1{tied ? " · empate" : ""}
                  </p>
                  <p className="wrap-anywhere text-sm font-medium text-slate-900">{course.name}</p>
                </div>
                <span className="shrink-0 text-xl font-semibold tabular-nums text-amber-800">
                  {impactFormat.format(course.impact)}
                </span>
              </li>
            ))}
          </ol>

          {otherCourses.length > 0 && (
            <div className="mt-2">
              <button
                type="button"
                aria-expanded={showOtherCourses}
                aria-controls={otherCoursesId}
                onClick={() => setShowOtherCourses(open => !open)}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-indigo-700 transition-colors duration-150 motion-reduce:transition-none hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
              >
                {showOtherCourses ? "Ocultar demás cursos" : `Ver los demás cursos (${otherCourses.length})`}
                <span aria-hidden="true" className={`transition-transform duration-300 motion-reduce:transition-none ${showOtherCourses ? "rotate-180" : ""}`}>
                  ▾
                </span>
              </button>
              <div
                id={otherCoursesId}
                aria-hidden={!showOtherCourses}
                inert={!showOtherCourses}
                className={`grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none ${showOtherCourses ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
              >
                <div className="min-h-0 overflow-hidden">
                  <ol start={priorityCount + 1} className="space-y-2 pt-2">
                    {otherCourses.map(course => (
                      <li key={course.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 transition-colors duration-150 motion-reduce:transition-none">
                        <p className="min-w-0 wrap-anywhere text-sm font-medium text-slate-900">{course.name}</p>
                        <span className="shrink-0 text-xl font-semibold tabular-nums text-slate-900">
                          {impactFormat.format(course.impact)}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {excluded.length > 0 && (
        <div className="mt-4 border-t border-slate-200 pt-3">
          <h3 className="text-sm font-medium text-slate-700">Cursos excluidos</h3>
          <ul className="mt-2 space-y-2 text-sm text-slate-600">
            {excluded.map(course => (
              <li key={course.id} className="wrap-anywhere">
                <span className="font-medium">{course.name}</span> · {course.reason}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-4 text-xs text-slate-600">El ranking mide el impacto matemático por +1 punto. La dificultad y el tiempo de estudio pueden variar entre cursos.</p>
    </section>
  );
}
