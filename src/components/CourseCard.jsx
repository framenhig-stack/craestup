import { useEffect, useRef, useState } from "react";
import { parseDecimal } from "../utils/numbers.js";

const numericFields = [
  { key: "credits", label: "Créditos", min: 0 },
  { key: "grade", label: "Nota", min: 0, max: 20 },
  { key: "mean", label: "Promedio (μ)", min: 0, max: 20 },
  { key: "sd", label: "Desviación estándar (σ)", min: 0, positive: true },
];

const decimalFormat = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 });
const impactFormat = new Intl.NumberFormat("es-PE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "always",
});

const inputStyle = "min-h-11 w-full rounded-lg border border-slate-200 bg-card px-3 py-2 text-base text-slate-900 placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:outline-none";
const buttonStyle = "min-h-11 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2";

const statusBadges = {
  error: { label: "Revisar datos", style: "border-rose-200 bg-rose-50 text-rose-800" },
  incomplete: { label: "Incompleto", style: "border-amber-200 bg-amber-50 text-amber-900" },
  complete: { label: "Completo", style: "border-sky-200 bg-sky-100 text-sky-800" },
};

function isInvalidValue(value, { min, max, positive }) {
  if (value === null || value === undefined) return false;
  return !Number.isFinite(value) || value < min || value > (max ?? Infinity) || (positive && value === 0);
}

export default function CourseCard({
  course,
  index,
  isExpanded,
  onToggle,
  onChange,
  onRemove,
  impact = null,
  isTopImpact = false,
  excludedReason = null,
}) {
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [drafts, setDrafts] = useState({});
  const hasAllAdvancedValues = ["credits", "mean", "sd"].every(
    key => course[key] !== null && course[key] !== undefined && Number.isFinite(course[key])
  );
  const [showAdvanced, setShowAdvanced] = useState(() => !hasAllAdvancedValues);
  const removeButton = useRef(null);
  const cancelButton = useRef(null);

  const toggleId = `${course.id}-toggle`;
  const panelId = `${course.id}-panel`;
  const nameId = `${course.id}-name`;
  const summaryNameId = `${course.id}-summary-name`;

  useEffect(() => {
    if (confirmRemove) {
      cancelButton.current?.focus();
    }
  }, [confirmRemove]);

  const displayName = typeof course.name === "string" && course.name.trim()
    ? course.name.trim()
    : "Curso sin nombre";
  const hasInvalidText = key => drafts[key] !== undefined && !parseDecimal(drafts[key]).validText;
  const hasValidationError = numericFields.some(field =>
    isInvalidValue(course[field.key], field) || hasInvalidText(field.key)
  );
  const isIncomplete = numericFields.some(({ key }) => course[key] === null || course[key] === undefined);
  const status = statusBadges[hasValidationError ? "error" : isIncomplete ? "incomplete" : "complete"];
  const hasCredits = Number.isFinite(course.credits);
  const hasGrade = Number.isFinite(course.grade);
  const hasAdvancedError = ["credits", "mean", "sd"].some(key => {
    const field = numericFields.find(item => item.key === key);
    return isInvalidValue(course[key], field) || hasInvalidText(key);
  });
  const isAdvancedOpen = showAdvanced || !hasAllAdvancedValues || hasAdvancedError;
  const gradeField = numericFields.find(field => field.key === "grade");
  const advancedFields = numericFields.filter(field => field.key !== "grade");

  function renderNumericField(field) {
    const { key, label, min, max, positive } = field;
    const value = course[key];
    const draft = drafts[key];
    const invalidText = hasInvalidText(key);
    const invalid = invalidText || isInvalidValue(value, field);
    const id = `${course.id}-${key}`;
    const helpText = invalid
      ? invalidText ? "Ingresa un número válido." : positive ? "Debe ser mayor que cero." : max === undefined ? "Debe ser mayor o igual a cero." : "Debe estar entre 0 y 20."
      : key === "mean" ? "Nota promedio del grupo. Consulta las estadísticas del curso." : key === "sd" ? "Cuánto varían las notas del grupo. Consulta las estadísticas del curso." : "";
    return (
      <label key={key} htmlFor={id} className="min-w-0 text-sm font-medium text-slate-700">
        {label}
        <input
          id={id}
          className={`mt-1 tabular-nums ${inputStyle} ${invalid ? "border-rose-700" : ""}`}
          type="text"
          inputMode="decimal"
          placeholder="Sin dato"
          value={draft ?? value ?? ""}
          aria-invalid={invalid}
          aria-describedby={helpText ? `${id}-help` : undefined}
          onChange={(event) => {
            const raw = event.target.value;
            setDrafts(previous => ({ ...previous, [key]: raw }));
            const { validText, number } = parseDecimal(raw);
            onChange(course.id, key, validText ? number : null);
          }}
        />
        {helpText && (
          <span id={`${id}-help`} className={`mt-1 block text-xs ${invalid ? "text-rose-800" : "text-slate-600"}`}>
            {helpText}
          </span>
        )}
      </label>
    );
  }

  function cancelRemoval() {
    setConfirmRemove(false);
    removeButton.current?.focus();
  }

  function handleToggle() {
    if (isExpanded) setConfirmRemove(false);
    onToggle(course.id);
  }

  return (
    <article
      aria-labelledby={summaryNameId}
      className={`min-w-0 rounded-xl border bg-card shadow-sm ${
        isExpanded
          ? `border-indigo-200 ${isTopImpact ? "ring-1 ring-amber-300" : ""}`
          : isTopImpact
            ? "border-amber-300 ring-1 ring-amber-200"
            : "border-slate-200"
      }`}
    >
      <h3 className="min-w-0">
        <button
          id={toggleId}
          type="button"
          aria-expanded={isExpanded}
          aria-controls={isExpanded ? panelId : undefined}
          onClick={handleToggle}
          className="flex min-h-14 w-full items-start gap-3 rounded-xl p-4 text-left transition-colors duration-150 motion-reduce:transition-none hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 sm:p-5"
        >
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="text-xs font-medium text-slate-600">Curso {index + 1}</span>
              <span id={summaryNameId} className="wrap-anywhere text-base font-semibold leading-snug text-slate-900">
                {displayName}
              </span>
            </span>
            <span className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-slate-600">
              <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-xs font-semibold ${status.style}`}>
                {status.label}
              </span>
              <span className="tabular-nums">
                <span className="sr-only">Créditos: </span>
                {hasCredits ? (
                  <>
                    <strong className="font-semibold text-slate-900">{decimalFormat.format(course.credits)}</strong>{" "}
                    <span className="text-xs">cr.</span>
                  </>
                ) : (
                  <span className="font-medium text-slate-700">Sin créditos</span>
                )}
              </span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="tabular-nums">
                {hasGrade ? (
                  <>
                    Nota: <strong className="font-semibold text-slate-900">{decimalFormat.format(course.grade)}</strong>
                  </>
                ) : (
                  <span className="font-medium text-slate-700">Sin nota</span>
                )}
              </span>
            </span>
            {isTopImpact && (
              <span className="mt-2 inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0 text-amber-500">
                  <path d="m12 2.5 2.9 5.88 6.49.94-4.7 4.58 1.11 6.47L12 17.31l-5.8 3.06 1.1-6.47-4.7-4.58 6.5-.94L12 2.5Z" />
                </svg>
                <span>Mayor impacto</span>
                {Number.isFinite(impact) && (
                  <>
                    <span aria-hidden="true" className="text-amber-700">·</span>
                    <span className="tabular-nums">{impactFormat.format(impact)} pts CRAEST</span>
                  </>
                )}
              </span>
            )}
          </span>
          <span
            className={`inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150 motion-reduce:transition-none ${
              isExpanded
                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                : "border-slate-300 bg-card text-slate-700"
            }`}
          >
            <span className="sr-only">{isExpanded ? "Contraer detalles" : "Expandir detalles"}</span>
            <span aria-hidden="true" className="text-base leading-none">{isExpanded ? "▴" : "▾"}</span>
          </span>
        </button>
      </h3>

      {isExpanded && (
        <div id={panelId} className="border-t border-slate-200 p-4 sm:p-6">
          {!isTopImpact && Number.isFinite(impact) && (
            <p className="mb-4 rounded-lg border border-indigo-100 bg-indigo-50/60 px-3 py-2 text-xs text-indigo-900">
              Impacto por +1 punto en la nota:{" "}
              <span className="font-semibold tabular-nums">{impactFormat.format(impact)} pts CRAEST</span>.
            </p>
          )}
          {excludedReason && (
            <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Este curso no participa en el ranking de impacto: {excludedReason}.
            </p>
          )}
          <div className="flex items-end gap-3">
            <label htmlFor={nameId} className="min-w-0 flex-1 text-sm font-medium text-slate-700">
              Nombre del curso
              <input
                className={`mt-1 ${inputStyle}`}
                id={nameId}
                type="text"
                placeholder="Ej. Cálculo 1"
                value={course.name}
                onChange={(event) => onChange(course.id, "name", event.target.value)}
              />
            </label>
            <button
              ref={removeButton}
              type="button"
              className={`${buttonStyle} text-slate-600 hover:bg-rose-50 hover:text-rose-800`}
              aria-label={`Eliminar curso ${index + 1}`}
              onClick={() => setConfirmRemove(true)}
              aria-expanded={confirmRemove}
              aria-controls={`${course.id}-remove`}
            >
              Eliminar
            </button>
          </div>
          {confirmRemove && (
            <div id={`${course.id}-remove`} className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3" onKeyDown={event => {
              if (event.key === "Escape") cancelRemoval();
            }}>
              <p className="text-sm text-rose-800">¿Eliminar este curso?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={`${buttonStyle} bg-danger text-white`} onClick={() => onRemove(course.id, index)}>Sí, eliminar</button>
                <button ref={cancelButton} type="button" className={`${buttonStyle} bg-card text-slate-700`} onClick={cancelRemoval}>Cancelar</button>
              </div>
            </div>
          )}
          <div className="mt-4">
            {renderNumericField(gradeField)}
          </div>
          <div className="mt-4 border-t border-slate-200 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-600 tabular-nums">
                {hasAllAdvancedValues ? (
                  <>
                    {decimalFormat.format(course.credits)} cr. · μ {decimalFormat.format(course.mean)} · σ {decimalFormat.format(course.sd)}
                    {course.statsTerm ? ` (ref. ${course.statsTerm})` : ""}
                  </>
                ) : (
                  "Completa créditos, promedio (μ) y desviación estándar (σ)."
                )}
              </p>
              {hasAllAdvancedValues && !hasAdvancedError && (
                <button
                  type="button"
                  aria-expanded={isAdvancedOpen}
                  aria-controls={`${course.id}-advanced`}
                  onClick={() => setShowAdvanced(previous => !previous)}
                  className="inline-flex min-h-9 items-center rounded-lg border border-slate-200 bg-card px-2.5 py-1 text-xs font-medium text-indigo-700 transition-colors duration-150 motion-reduce:transition-none hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
                >
                  {isAdvancedOpen ? "Ocultar datos" : "Editar datos"}
                </button>
              )}
            </div>
            {isAdvancedOpen && (
              <div id={`${course.id}-advanced`} className="mt-3 space-y-3">
                {course.statsTerm && (
                  <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">
                    Promedio (μ) y desviación estándar (σ) precargados como referencia del ciclo {course.statsTerm}.
                    Son editables y no reemplazan a las estadísticas oficiales.
                  </p>
                )}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {advancedFields.map(renderNumericField)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
