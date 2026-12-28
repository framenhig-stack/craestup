import AnalyticsOptOut from "./AnalyticsOptOut.jsx";

const sectionContent = {
  changelog: {
    title: "Novedades",
    content: (
      <div className="space-y-5">
        <article className="rounded-xl border border-slate-200 bg-card p-4 shadow-sm">
          <h3 className="font-semibold text-slate-900">v1.3.0 <span className="text-sm font-medium text-indigo-700">(actual)</span></h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
            <li>Media (μ) y desviación estándar (σ) del ciclo 2026-2 completadas.</li>
            <li>Nuevos cursos agregados al catálogo de EEGGCC.</li>
            <li>Modo oscuro y claro con persistencia en el navegador y soporte para la preferencia del sistema.</li>
            <li>Simulador renovado «¿Qué CRAEST quiero?» y ranking de impacto integrado en cada tarjeta de curso.</li>
            <li>Modal accesible «Cómo usar CraestUp» disponible en el botón «?».</li>
          </ul>
        </article>
        <article className="rounded-xl border border-slate-200 bg-card p-4 shadow-sm">
          <h3 className="font-semibold text-slate-900">v1.2.0</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
            <li>Métricas anónimas de uso con Umami Cloud, sin notas ni datos académicos.</li>
            <li>Opción para desactivar las métricas en este navegador desde Privacidad, respetando Do Not Track.</li>
          </ul>
        </article>
        <article className="rounded-xl border border-slate-200 bg-card p-4 shadow-sm">
          <h3 className="font-semibold text-slate-900">v1.1.0</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
            <li>Interfaz simplificada con secciones desplegables para metas y ranking.</li>
            <li>Catálogo de EEGGCC ampliado, incluyendo electivos de la malla Plan 2026.</li>
            <li>Sección para enviar comentarios y sugerencias.</li>
            <li>Footer con avisos de privacidad e información del proyecto.</li>
          </ul>
        </article>
        <article className="rounded-xl border border-slate-200 bg-card p-4 shadow-sm">
          <h3 className="font-semibold text-slate-900">v1.0.0</h3>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            Versión inicial de CraestUp: simulador de CRAEST, cálculo exacto con fracciones y almacenamiento local en el navegador.
          </p>
        </article>
      </div>
    ),
  },
  privacy: {
    title: "Privacidad",
    content: (
      <div className="space-y-4">
        <ul className="list-disc space-y-4 pl-5 text-sm leading-6 text-slate-700">
          <li>
            <strong className="text-slate-900">Tus notas no salen de tu navegador.</strong>{" "}
            El cálculo y el guardado del escenario ocurren localmente en <code className="rounded bg-slate-100 px-1">localStorage</code>.
          </li>
          <li>
            <strong className="text-slate-900">Sin cuentas ni login.</strong>{" "}
            No pedimos correo, código PUCP ni contraseñas para usar la calculadora.
          </li>
          <li>
            <strong className="text-slate-900">Métricas anónimas con Umami.</strong>{" "}
            Usamos Umami Cloud para contar visitas y acciones anónimas (por ejemplo, agregar un curso o usar el simulador), sin cookies y sin enviar notas, nombres de cursos, historial ni contacto. Umami Cloud registra además métricas técnicas agregadas (página y referrer, navegador, dispositivo y país aproximado); consulta su{" "}
            <a
              href="https://umami.is/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-indigo-700 underline decoration-indigo-300 underline-offset-2 hover:text-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              política de privacidad
            </a>. El script solo se carga en el sitio publicado y respeta la señal Do Not Track de tu navegador.
          </li>
          <li>
            <strong className="text-slate-900">Comentarios voluntarios.</strong>{" "}
            Si decides enviar un comentario, solo se remiten la categoría y el mensaje que escribas, el contacto opcional y el nombre de la app; nunca se adjuntan cursos, notas ni historial.
          </li>
        </ul>
        <AnalyticsOptOut />
      </div>
    ),
  },
  about: {
    title: "Acerca de nosotros",
    content: (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <img
            src="/creator.jpg"
            alt="Franco Mendoza"
            width="56"
            height="56"
            loading="lazy"
            onError={(event) => {
              if (!event.currentTarget.src.includes("github.com/framenhig-stack.png")) {
                event.currentTarget.src = "https://github.com/framenhig-stack.png";
              }
            }}
            className="h-14 w-14 shrink-0 rounded-full border border-slate-200 object-cover"
          />
          <div className="min-w-0">
            <p className="font-semibold text-slate-900">Franco Mendoza</p>
            <p className="text-xs leading-5 text-slate-500">
              Estudiante de Ingeniería · PUCP · Proyecto iniciado en CS50x
            </p>
          </div>
        </div>

        <p className="text-sm leading-6 text-slate-700">
          CraestUp es una herramienta estudiantil independiente y no oficial de la PUCP que nació como proyecto final de CS50x y luego evolucionó para el uso real de estudiantes. Ayuda a planificar cursos y simular el CRAEST de forma clara y rápida; los resultados son estimaciones para explorar escenarios y no reemplazan la información ni las reglas oficiales de la Universidad.
        </p>

        <div className="flex flex-wrap gap-2">
          <a
            href="https://github.com/framenhig-stack"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-card px-3 py-2 text-sm font-medium text-slate-700 transition-colors duration-150 motion-reduce:transition-none hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.09 3.29 9.4 7.86 10.93.58.11.79-.25.79-.56v-2c-3.2.7-3.87-1.36-3.87-1.36-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
            </svg>
            <span>GitHub</span>
          </a>
          <a
            href="https://www.linkedin.com/in/franco-shigueo-mendoza-higa-49014842a"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-card px-3 py-2 text-sm font-medium text-slate-700 transition-colors duration-150 motion-reduce:transition-none hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
              <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12Zm1.78 13.02H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0Z" />
            </svg>
            <span>LinkedIn</span>
          </a>
        </div>
      </div>
    ),
  },
};

const buttonStyle = "inline-flex min-h-11 items-center justify-center rounded-lg border px-4 py-2 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2";

export default function InfoView({ section, onBack, onOpenFeedback }) {
  const page = sectionContent[section] ?? sectionContent.changelog;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <section aria-labelledby="info-view-title" className="rounded-xl border border-slate-200 bg-card p-4 shadow-sm sm:p-6">
        <h2 id="info-view-title" className="text-xl font-semibold text-slate-900">{page.title}</h2>
        <div className="mt-4">{page.content}</div>

        {section === "about" && onOpenFeedback && (
          <button
            type="button"
            onClick={onOpenFeedback}
            className={`mt-5 ${buttonStyle} border-indigo-600 bg-indigo-600 text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-hover hover:shadow-md motion-reduce:transform-none`}
          >
            Comentarios y sugerencias
          </button>
        )}

        <div className="mt-6 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onBack}
            className={`${buttonStyle} border-slate-400 bg-card text-slate-700 hover:bg-slate-50`}
          >
            ← Volver a la calculadora
          </button>
        </div>
      </section>
    </main>
  );
}
