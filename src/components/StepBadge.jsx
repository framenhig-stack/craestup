export default function StepBadge({ step, className = "" }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-800 ${className}`}>
      Paso {step}
    </span>
  );
}
