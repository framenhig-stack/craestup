import { isValidHistory } from "../utils/calculations.js";

const statusStyles = {
  calculable: {
    label: "Calculado",
    color: "bg-emerald-50 text-emerald-800",
  },
  estimado: {
    label: "Estimado",
    color: "bg-slate-100 text-slate-700",
  },
  incompleto: {
    label: "Incompleto",
    color: "bg-amber-50 text-amber-800",
  },
  sin_notas: {
    label: "Sin notas",
    color: "bg-slate-100 text-slate-700",
  },
};

const scoreFormat = new Intl.NumberFormat("es-PE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const creditsFormat = new Intl.NumberFormat("es-PE", {
  maximumFractionDigits: 2,
});

const deltaFormat = new Intl.NumberFormat("es-PE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "always",
});

export default function CraestSummary({ result, history = null, isExample = false }) {
  const { value, knownCredits, status } = result;
  const badge = statusStyles[status];
  const hasScore = value !== null;
  const hasValidHistory = Boolean(history?.enabled && isValidHistory(history));
  const rawDelta = hasScore && hasValidHistory ? value - history.craest : null;
  const delta = rawDelta !== null && Math.abs(rawDelta) < 1e-9 ? 0 : rawDelta;

  return (
    <section
      aria-labelledby="craest-summary-title"
      className="sticky top-0 z-10 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:static lg:col-start-2 lg:row-start-1 lg:p-6 lg:shadow-none"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id="craest-summary-title" className="text-sm font-medium text-slate-600">
          Promedio estandarizado
        </h2>
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${badge.color}`}>
          {badge.label}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="min-w-0 break-all text-4xl font-semibold tracking-tight tabular-nums text-slate-900 sm:text-5xl">
          {hasScore ? scoreFormat.format(value) : <span aria-label="Sin resultado">—</span>}
        </p>
        <p className="text-sm text-slate-600 tabular-nums">
          {creditsFormat.format(knownCredits)} {status === "incompleto" ? "créditos conocidos" : "créditos"}
        </p>
      </div>

      {hasValidHistory && hasScore && (
        <p className="mt-2 text-xs font-medium text-slate-700 tabular-nums">
          CRAEst previo: {scoreFormat.format(history.craest)} · Variación: {deltaFormat.format(delta)}
        </p>
      )}
      {status === "incompleto" && (
        <p className="mt-2 text-xs text-amber-800">
          {history?.enabled && !hasValidHistory
            ? "Completa o corrige tu CRAEst previo y créditos históricos positivos."
            : "Completa o corrige las notas, créditos y estadísticas de tus cursos."}
        </p>
      )}
      {status === "sin_notas" && (
        <p className="mt-2 text-xs text-slate-600">Añade cursos con notas para calcular el promedio.</p>
      )}
      {status === "estimado" && (
        <p className="mt-2 text-xs text-slate-600">
          {isExample
            ? "Datos ficticios para ilustrar el resultado."
            : hasValidHistory
              ? "Calculado con CRAEst previo (puede venir redondeado) y tus proyecciones actuales."
              : "Calculado con notas proyectadas o estadísticas de referencia."}
        </p>
      )}
    </section>
  );
}
