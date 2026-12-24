import { useState } from "react";
import { parseDecimal } from "../utils/numbers.js";

const inputStyle = "min-h-11 w-full rounded-lg border border-slate-500 bg-white px-3 py-2 text-base text-slate-900 placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:outline-none";

const historyFields = [
  {
    key: "craest",
    label: "CRAEst previo",
    placeholder: "Ej. 55",
    help: "Tu CRAEst acumulado hasta el corte anterior.",
    positive: false,
  },
  {
    key: "credits",
    label: "Créditos históricos",
    placeholder: "Ej. 90",
    help: "Créditos del denominador de ese CRAEst (pueden diferir de los aprobados o reconocidos).",
    positive: true,
  },
];

export default function HistoryCard({ history, onToggle, onChange }) {
  const [drafts, setDrafts] = useState({});

  return (
    <section aria-labelledby="history-title" className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <h2 id="history-title" className="text-lg font-semibold text-slate-900">Historial previo</h2>
      <p className="mt-1 text-sm text-slate-600">
        Elige si partes desde cero o si quieres proyectar sobre tu CRAEst acumulado.
      </p>

      <div role="radiogroup" aria-label="Modo de historial previo" className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          role="radio"
          aria-checked={!history.enabled}
          onClick={() => onToggle(false)}
          className={`min-h-11 rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:outline-none ${
            !history.enabled
              ? "border-emerald-700 bg-emerald-50 text-emerald-900"
              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Sin historial previo
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={history.enabled}
          onClick={() => onToggle(true)}
          className={`min-h-11 rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:outline-none ${
            history.enabled
              ? "border-emerald-700 bg-emerald-50 text-emerald-900"
              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Tengo CRAEst previo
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
            Agrega abajo únicamente cursos adicionales a ese corte para evitar duplicarlos. Comprueba que los créditos coincidan con el denominador de tu CRAEst en Campus Virtual.
          </p>
        </div>
      )}
    </section>
  );
}
