import { APP_VIEWS, navigateFromFooter } from "../utils/navigation.js";
import BrandLogo from "./BrandLogo.jsx";

const footerLinks = [
  { view: APP_VIEWS.feedback, label: "Comentarios y sugerencias" },
  { view: APP_VIEWS.changelog, label: "Novedades" },
  { view: APP_VIEWS.privacy, label: "Privacidad" },
  { view: APP_VIEWS.about, label: "Acerca de nosotros" },
];

export default function Footer({ currentView = APP_VIEWS.calculator, onNavigate = () => {} }) {
  return (
    <footer className="mx-auto mt-8 max-w-6xl border-t border-slate-200 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-3 text-center">
        <BrandLogo size={28} showWordmark={true} className="text-sm font-semibold" />
        <p className="text-xs leading-5 text-slate-600 sm:text-sm">
          Herramienta estudiantil no oficial de la PUCP. Tus notas se calculan y guardan solo en tu navegador; solo medimos uso anónimo de la app (sin notas ni datos personales).
        </p>
        <nav aria-label="Información de CraestUp" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          {footerLinks.map(({ view, label }) => {
            const active = currentView === view;
            return (
              <button
                key={view}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => navigateFromFooter(onNavigate, view)}
                className={`min-h-11 rounded px-2 text-xs underline decoration-indigo-300 underline-offset-2 transition-colors duration-150 motion-reduce:transition-none hover:text-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 sm:text-sm ${
                  active ? "font-semibold text-indigo-800" : "font-medium text-indigo-700"
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>
      </div>
    </footer>
  );
}
