import { useId, useState } from "react";
import {
  isAnalyticsConfigured,
  isAnalyticsEnabled,
  isAnalyticsOptOut,
  isDoNotTrackEnabled,
  setAnalyticsOptOut,
} from "../utils/analytics.js";

const buttonStyle = "inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-400 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors duration-150 motion-reduce:transition-none hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:bg-white";

export default function AnalyticsOptOut() {
  const [optOut, setOptOut] = useState(() => isAnalyticsOptOut());
  const [saveError, setSaveError] = useState(false);
  const statusId = useId();
  const enabled = isAnalyticsEnabled();
  const doNotTrack = isDoNotTrackEnabled();
  const configured = isAnalyticsConfigured();
  const blocked = doNotTrack || !configured;

  function handleToggle() {
    if (blocked) return;
    const next = !optOut;
    const saved = setAnalyticsOptOut(next);
    // Si el almacenamiento está bloqueado la preferencia no cambia: refrescamos desde la fuente real.
    setOptOut(isAnalyticsOptOut());
    setSaveError(!saved);
  }

  const label = doNotTrack
    ? "Métricas desactivadas por Do Not Track"
    : !configured
      ? "Métricas no configuradas en este entorno"
      : optOut
        ? "Activar métricas en este navegador"
        : "Desactivar métricas en este navegador";

  const detail = doNotTrack
    ? "Tu navegador envía la señal Do Not Track; las métricas permanecen desactivadas por esa señal."
    : !configured
      ? "Las métricas no están configuradas en este entorno."
      : optOut
        ? "La preferencia de desactivación está activa en este navegador."
        : "Solo se envían contadores anónimos de uso, sin notas ni datos académicos.";

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p id={statusId} role="status" aria-live="polite" className="text-sm font-medium text-slate-900">
        Métricas anónimas en este navegador: {enabled ? "activadas" : "desactivadas"}.
      </p>
      <p className="mt-1 text-sm leading-6 text-slate-600">{detail}</p>
      <button
        type="button"
        onClick={handleToggle}
        disabled={blocked}
        aria-describedby={statusId}
        className={`mt-3 ${buttonStyle}`}
      >
        {label}
      </button>
      {saveError && (
        <p role="alert" className="mt-2 text-sm text-rose-800">
          No se pudo guardar la preferencia en este navegador.
        </p>
      )}
    </div>
  );
}
