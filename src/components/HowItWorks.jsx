import { useId, useState } from "react";
import { HowItWorksContent } from "./howItWorksContent.jsx";

export default function HowItWorks({ hasCourses = false, openSignal = 0 }) {
  // Se abre en la primera visita (sin cursos) y queda contraída si ya hay cursos guardados.
  const [isExpanded, setIsExpanded] = useState(() => !hasCourses);
  // Sincroniza en render (sin useEffect) cuando el header pide abrir la guía.
  const [lastOpenSignal, setLastOpenSignal] = useState(openSignal);
  if (openSignal !== lastOpenSignal) {
    setLastOpenSignal(openSignal);
    setIsExpanded(true);
  }
  const baseId = useId();
  const titleId = `${baseId}-how-title`;
  const panelId = `${baseId}-how-panel`;

  return (
    <section id="how-it-works" aria-labelledby={titleId} className="min-w-0 scroll-mt-4 rounded-2xl border border-slate-200 bg-card p-4 shadow-sm sm:p-6">
      <h2 id={titleId} className="text-lg font-semibold text-slate-900">
        <button
          id="how-it-works-toggle"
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
                : "border-slate-300 bg-card text-slate-700"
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
            {HowItWorksContent()}
          </div>
        </div>
      </div>
    </section>
  );
}
