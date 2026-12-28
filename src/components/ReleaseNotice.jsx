export default function ReleaseNotice({ onDismiss, onOpenChangelog }) {
  return (
    <aside
      aria-label="Novedades de CraestUp v1.3.0"
      className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 lg:px-8"
    >
      <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                Nuevo · v1.3.0
              </span>
              <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                Novedades en CraestUp
              </h2>
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-5 text-slate-700">
              <li>
                <strong className="font-semibold text-slate-900">Media y desviación 2026-2 completadas</strong>{" "}
                y <strong className="font-semibold text-slate-900">nuevos cursos</strong> agregados al catálogo.
              </li>
              <li>
                <strong className="font-semibold text-slate-900">Modo oscuro y claro</strong>{" "}
                disponible en el botón sol/luna arriba a la derecha.
              </li>
              <li>
                Simulador <strong className="font-semibold text-slate-900">«¿Qué CRAEST quiero?»</strong>,
                ranking integrado en cada curso y guía accesible en el botón <strong className="font-semibold text-slate-900">«?»</strong>.
              </li>
            </ul>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
            <button
              type="button"
              onClick={onOpenChangelog}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-indigo-200 bg-card px-3.5 py-2 text-sm font-semibold text-indigo-700 transition-colors duration-150 motion-reduce:transition-none hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
            >
              Ver novedades
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-indigo-600 bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors duration-150 motion-reduce:transition-none hover:bg-indigo-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
            >
              Entendido
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
