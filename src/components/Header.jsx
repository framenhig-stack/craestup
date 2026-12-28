import BrandLogo from "./BrandLogo.jsx";

const iconButton =
  "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-card text-sm font-semibold text-indigo-700 transition-colors duration-150 motion-reduce:transition-none hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2";

export default function Header({
  onOpenHelp = () => {},
  theme = "light",
  onToggleTheme = () => {},
}) {
  const isDark = theme === "dark";
  const themeActionLabel = isDark ? "Cambiar a tema claro" : "Cambiar a tema oscuro";

  return (
    <header className="border-b border-slate-200 bg-card shadow-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-4 sm:gap-3 sm:px-6 sm:py-5 lg:px-8">
        <div className="min-w-0">
          <h1 className="font-sans text-2xl font-bold tracking-tight text-slate-900">
            <BrandLogo showWordmark={true} />
          </h1>
          <p className="mt-1 text-sm text-slate-600 sm:text-base">
            Planifica tus notas. Mejora tu CRAEST.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={themeActionLabel}
            title={themeActionLabel}
            className={iconButton}
          >
            {isDark ? (
              <svg
                aria-hidden="true"
                focusable="false"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                focusable="false"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" />
              </svg>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenHelp}
            aria-label="Cómo usar CraestUp"
            title="Cómo usar CraestUp"
            className={`${iconButton} px-3`}
          >
            <span aria-hidden="true" className="text-base font-bold leading-none">?</span>
            <span className="hidden sm:inline">Ayuda</span>
          </button>
        </div>
      </div>
    </header>
  );
}
