export default function Header() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <h1 className="flex items-center gap-1.5 font-sans text-2xl font-bold tracking-tight text-slate-900">
          <span>Craest<span className="text-emerald-700">Up</span></span>
          <span className="text-emerald-700" aria-hidden="true">↗</span>
        </h1>
        <p className="mt-1 text-sm text-slate-600 sm:text-base">
          Planifica tus notas. Mejora tu CRAEST.
        </p>
      </div>
    </header>
  );
}
