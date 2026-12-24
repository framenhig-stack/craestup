import { APP_VIEWS, nextAppView } from "../utils/navigation.js";
import BrandLogo from "./BrandLogo.jsx";

const navButtonStyle = "inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-indigo-600 px-3 py-2 text-sm font-semibold text-indigo-800 transition-colors duration-150 motion-reduce:transition-none hover:bg-indigo-50 hover:border-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 sm:px-4";

export default function Header({ currentView = APP_VIEWS.calculator, onNavigate = () => {} }) {
  const isFeedbackView = currentView === APP_VIEWS.feedback;

  return (
    <header className="border-b border-slate-200 bg-card shadow-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
        <div className="min-w-0">
          <h1 className="font-sans text-2xl font-bold tracking-tight text-slate-900">
            <BrandLogo showWordmark={true} />
          </h1>
          <p className="mt-1 text-sm text-slate-600 sm:text-base">
            Planifica tus notas. Mejora tu CRAEST.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate(nextAppView(currentView))}
          aria-current={isFeedbackView ? "page" : undefined}
          aria-label={isFeedbackView ? "Volver a la calculadora" : "Abrir comentarios y sugerencias"}
          className={navButtonStyle}
        >
          {isFeedbackView ? (
            "Volver"
          ) : (
            <>
              <span className="sm:hidden">Sugerencias</span>
              <span className="hidden sm:inline">Comentarios y sugerencias</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
