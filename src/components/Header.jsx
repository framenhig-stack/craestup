import BrandLogo from "./BrandLogo.jsx";

export default function Header() {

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
      </div>
    </header>
  );
}
