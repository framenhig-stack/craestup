import { useId, useState } from "react";
import StepBadge from "./StepBadge.jsx";

const steps = [
  {
    title: "Define tu punto de partida",
    detail: "En «CRAEST actual» deja «Soy primer ciclo» si empiezas desde cero, o elige «Tengo CRAEST actual» e ingresa tu puntaje y créditos acumulados.",
  },
  {
    title: "Agrega tus cursos",
    detail: "Usa el catálogo, el ingreso manual o «Probar con ciclo de ejemplo» si solo quieres ver cómo funciona.",
  },
  {
    title: "Simula tu meta",
    detail: "En «¿Qué nota necesito?» escribe el CRAEST que quieres alcanzar y elige los cursos que deseas proyectar.",
  },
  {
    title: "Prioriza tu estudio",
    detail: "Revisa el ranking para ver en qué curso te conviene más subir un punto.",
  },
];

export default function HowItWorks({ hasCourses = false }) {
  // Se abre en la primera visita (sin cursos) y queda contraída si ya hay cursos guardados.
  const [isExpanded, setIsExpanded] = useState(() => !hasCourses);
  const baseId = useId();
  const titleId = `${baseId}-how-title`;
  const panelId = `${baseId}-how-panel`;

  return (
    <section aria-labelledby={titleId} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 id={titleId} className="text-lg font-semibold text-slate-900">
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={panelId}
          onClick={() => setIsExpanded(open => !open)}
          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-left transition-colors duration-150 motion-reduce:transition-none hover:text-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
        >
          <span>Cómo usar CraestUp</span>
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

      <div
        id={panelId}
        aria-hidden={!isExpanded}
        inert={!isExpanded}
        className={`grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none ${isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="pt-4">
            <p className="text-sm text-slate-600">Sigue estos pasos en orden.</p>
            <ol className="mt-4 space-y-3">
              {steps.map((step, index) => (
                <li key={step.title} className="flex items-start gap-3">
                  <StepBadge step={index + 1} className="mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{step.title}</p>
                    <p className="mt-0.5 text-sm text-slate-600">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
              Tu CRAEST aproximado aparece arriba y se actualiza automáticamente con cada cambio.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
