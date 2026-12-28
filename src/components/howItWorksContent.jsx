import StepBadge from "./StepBadge.jsx";

export const howItWorksSteps = [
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
    detail: "En «¿Qué CRAEST quiero?» ingresa el CRAEST que quieres alcanzar y elige los cursos que deseas proyectar.",
  },
  {
    title: "Prioriza tu estudio",
    detail: "Revisa el ranking para ver en qué curso te conviene más subir un punto. Ahora el curso con «Mayor impacto» se resalta directamente en «Mis cursos».",
  },
];

// Contenido compartido por la sección inline (HowItWorks) y el modal (HelpDialog).
export function HowItWorksContent() {
  return (
    <>
      <p className="text-sm text-slate-600">Sigue estos pasos en orden.</p>
      <ol className="mt-4 space-y-3">
        {howItWorksSteps.map((step, index) => (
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
    </>
  );
}
