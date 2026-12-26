import { useState } from "react";
import { isValidHistory } from "../utils/calculations.js";
import { parseDecimal } from "../utils/numbers.js";
import StepBadge from "./StepBadge.jsx";

const inputStyle = "min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base text-slate-900 placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:outline-none";
const historyNumberFormat = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 });

const historyFields = [
  {
    key: "craest",
    label: "CRAEST actual",
    placeholder: "Ej. 55",
    help: "Tu CRAEST acumulado hasta el corte anterior.",
    positive: false,
  },
  {
    key: "credits",
    label: "Créditos acumulados",
    placeholder: "Ej. 90",
    help: "Cantidad de créditos que has llevado hasta ese corte.",
    positive: true,
  },
];

export default function HistoryCard({ history, hasCourses = false, onToggle, onChange }) {
  const [drafts, setDrafts] = useState({});
  const readyHistory = history?.enabled
    ? isValidHistory(history)
    : hasCourses;
  const [isExpanded, setIsExpanded] = useState(() => !readyHistory);
  const hasValidHistory = Boolean(history?.enabled && isValidHistory(history));
  const collapsedSummary = !history?.enabled
    ? "Soy primer ciclo (partiendo desde cero)"
    : hasValidHistory
      ? `CRAEst: ${historyNumberFormat.format(history.craest)} · ${historyNumberFormat.format(history.credits)} créditos`
      : "Completa tu CRAEST actual y créditos acumulados";

  return (
    <section aria-labelledby="history-title" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 id="history-title" className="text-lg font-semibold text-slate-900">
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls="history-panel"
          onClick={() => setIsExpanded(open => !open)}
          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-left transition-colors duration-150 motion-reduce:transition-none hover:text-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
        >
          <span className="flex min-w-0 items-center gap-2">
            <StepBadge step={1} />
            <span>CRAEST actual</span>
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
        id="history-panel"
        aria-hidden={!isExpanded}
        inert={!isExpanded}
        className={`grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none ${isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="pt-4">
            <p className="text-sm text-slate-600">
              Elige si partes desde cero o si quieres proyectar sobre tu CRAEST actual.
            </p>

            <div role="radiogroup" aria-label="Modo de CRAEST actual" className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                role="radio"
                aria-checked={!history.enabled}
                onClick={() => onToggle(false)}
                className={`min-h-11 rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors duration-150 motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:outline-none ${
                  !history.enabled
                    ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                Soy primer ciclo
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={history.enabled}
                onClick={() => onToggle(true)}
                className={`min-h-11 rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors duration-150 motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:outline-none ${
                  history.enabled
                    ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                Tengo CRAEST actual
              </button>
            </div>

            {!history.enabled ? (
              <p className="mt-3 text-xs text-slate-600">
                Primer ciclo o simulación aislada: solo se promediarán los cursos que agregues abajo.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {historyFields.map(({ key, label, placeholder, help, positive }) => {
                    const value = history[key];
                    const draft = drafts[key];
                    const invalidText = draft !== undefined && !parseDecimal(draft).validText;
                    const nonPositive = positive && value !== null && value <= 0;
                    const invalid = invalidText || nonPositive;
                    const id = `history-${key}`;
                    const helpText = invalid
                      ? invalidText ? "Ingresa un número válido." : "Debe ser mayor que cero."
                      : help;

                    return (
                      <label key={key} htmlFor={id} className="min-w-0 text-sm font-medium text-slate-700">
                        {label}
                        <input
                          id={id}
                          type="text"
                          inputMode="decimal"
                          placeholder={placeholder}
                          value={draft ?? value ?? ""}
                          aria-invalid={invalid}
                          aria-describedby={`${id}-help`}
                          onChange={(event) => {
                            const raw = event.target.value;
                            setDrafts(previous => ({ ...previous, [key]: raw }));
                            const { validText, number } = parseDecimal(raw);
                            onChange(key, validText ? number : null);
                          }}
                          className={`mt-1 tabular-nums ${inputStyle} ${invalid ? "border-rose-700" : ""}`}
                        />
                        <span id={`${id}-help`} className={`mt-1 block text-xs ${invalid ? "text-rose-800" : "text-slate-600"}`}>
                          {helpText}
                        </span>
                      </label>
                    );
                  })}
                </div>
                <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                  Puedes ver tu CRAEST actual y los créditos acumulados en Campus Virtual → Página personal → Historia académica → Rendimiento académico. Agrega abajo únicamente cursos adicionales a ese corte para evitar duplicarlos y comprueba que los créditos coincidan con el denominador.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
