const impactFormat = new Intl.NumberFormat("es-PE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "always",
});

const isSameImpact = (a, b) => Math.abs(a - b) < 1e-9;

export default function StudyRanking({ entries, excluded = [], incomplete = false, historyInvalid = false, isExample = false }) {
  // Copiamos el arreglo para ordenar sin modificar las props.
  const ranked = [...entries].sort((a, b) => b.impact - a.impact);
  const highestImpact = ranked[0]?.impact;
  const tied = ranked.filter(course => isSameImpact(course.impact, highestImpact)).length > 1;

  return (
    <section aria-labelledby="ranking-title" className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 lg:col-start-2 lg:row-start-3 lg:p-6">
      <h2 id="ranking-title" className="text-lg font-semibold text-slate-900">¿Dónde conviene estudiar más?</h2>
      <p className="mt-1 text-sm text-slate-600">Impacto en tu CRAEST al subir un punto en cada curso.</p>
      {isExample && <p className="mt-3 text-xs font-medium text-slate-600">Ciclo de ejemplo · datos ficticios</p>}

      {incomplete ? (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          {historyInvalid
            ? "Completa o corrige tu historial previo (CRAEst previo y créditos históricos positivos) para calcular el impacto exacto."
            : "Completa los datos de todos tus cursos para calcular el impacto exacto de cada uno."}
        </p>
      ) : ranked.length === 0 ? (
        <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
          Aún no hay cursos con impacto disponible.
        </p>
      ) : (
        <ol className="mt-4 space-y-2">
          {ranked.map(course => {
            const isPriority = isSameImpact(course.impact, highestImpact);
            return (
              <li key={course.id} className={`flex items-center justify-between gap-3 rounded-lg border p-3 transition-colors duration-150 ${isPriority ? "border-emerald-200 bg-emerald-50" : "border-slate-200"}`}>
                <div className="min-w-0">
                  {isPriority && (
                    <p className="text-xs font-semibold text-emerald-800">
                      <span aria-hidden="true">★ </span>Prioridad #1{tied ? " · empate" : ""}
                    </p>
                  )}
                  <p className="wrap-anywhere text-sm font-medium text-slate-900">{course.name}</p>
                </div>
                <span className={`shrink-0 text-xl font-semibold tabular-nums ${isPriority ? "text-emerald-800" : "text-slate-900"}`}>
                  {impactFormat.format(course.impact)}
                </span>
              </li>
            );
          })}
        </ol>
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
