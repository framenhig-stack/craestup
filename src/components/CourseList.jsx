import { useEffect, useRef, useState } from "react";
import CourseCard from "./CourseCard.jsx";
import CourseCatalogPicker from "./CourseCatalogPicker.jsx";
import { findCourseStats } from "../utils/courseStats.js";
import { track } from "../utils/analytics.js";
import StepBadge from "./StepBadge.jsx";

const primaryButton = "min-h-11 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-hover hover:shadow-md focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:transform-none";
const outlineButton = "min-h-11 rounded-lg border border-slate-200 px-4 py-2 font-medium text-slate-700 transition-colors duration-150 motion-reduce:transition-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2";
const impactFormat = new Intl.NumberFormat("es-PE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "always",
});

export default function CourseList({
  courses,
  ranking = { entries: [], excluded: [], incomplete: false },
  onAdd,
  onChange,
  onRemove,
  onLoadExample,
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  // Un Set permite tener varias tarjetas abiertas. Vacío = todas contraídas al cargar.
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const addButtonRef = useRef(null);
  const pendingFocusRef = useRef(null);

  const { entries = [], excluded = [], incomplete = false } = ranking ?? {};
  const impactById = new Map();
  entries.forEach(entry => {
    if (entry && entry.id !== undefined && entry.id !== null) impactById.set(entry.id, entry.impact);
  });
  const excludedById = new Map();
  excluded.forEach(course => {
    if (course && course.id !== undefined && course.id !== null) excludedById.set(course.id, course.reason);
  });
  let maxImpact = null;
  entries.forEach(entry => {
    const value = entry?.impact;
    if (!Number.isFinite(value)) return;
    if (maxImpact === null || value > maxImpact) maxImpact = value;
  });
  const topEntries = maxImpact === null
    ? []
    : entries.filter(entry => Number.isFinite(entry?.impact) && Math.abs(entry.impact - maxImpact) < 1e-9);
  const isTop = impact => Number.isFinite(impact) && maxImpact !== null && Math.abs(impact - maxImpact) < 1e-9;
  const showImpactSummary = courses.length > 0 && !incomplete && entries.length > 0 && maxImpact !== null;

  useEffect(() => {
    const target = pendingFocusRef.current;
    if (!target) return;
    pendingFocusRef.current = null;

    if (target.type === "trigger") {
      addButtonRef.current?.focus();
      return;
    }

    const element = document.getElementById(target.id);
    if (!element) {
      addButtonRef.current?.focus();
      return;
    }

    if (target.scroll) {
      element.focus({ preventScroll: true });
      const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
      element.scrollIntoView?.({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    } else {
      element.focus();
    }
  }, [courses, pickerOpen, expandedIds]);

  function handleRemove(id, index) {
    const remaining = courses.filter(course => course.id !== id);
    if (remaining.length === 0) {
      pendingFocusRef.current = { type: "trigger" };
    } else {
      const neighbor = remaining[Math.min(index, remaining.length - 1)];
      pendingFocusRef.current = { type: "dom", id: `${neighbor.id}-toggle` };
    }

    setExpandedIds(previous => {
      if (!previous.has(id)) return previous;
      const next = new Set(previous);
      next.delete(id);
      return next;
    });
    onRemove(id);
  }

  // Añade un curso vacío o con el snapshot del catálogo, lo expande y enfoca su nombre.
  function handleAdd(initialValues) {
    const id = onAdd(initialValues);
    if (id) {
      setExpandedIds(previous => new Set(previous).add(id));
      pendingFocusRef.current = { type: "dom", id: `${id}-name`, scroll: true };
    }
    setPickerOpen(false);
  }

  function handleCatalogSelect(course) {
    // Copiamos nombre y créditos como snapshot. Si hay estadística referencial
    // para el código, se precarga μ y σ; el curso no queda vinculado al catálogo.
    const stats = findCourseStats(course.code);
    handleAdd({ name: course.name, credits: course.credits, stats });
    track("course_added", { source: "catalog" });
  }

  function handleManual() {
    handleAdd();
    track("course_added", { source: "manual" });
  }

  function handleToggle(id) {
    setExpandedIds(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function togglePicker() {
    const next = !pickerOpen;
    setPickerOpen(next);
    if (next) track("catalog_opened");
  }

  function closePicker() {
    pendingFocusRef.current = { type: "trigger" };
    setPickerOpen(false);
  }

  const picker = pickerOpen ? (
    <CourseCatalogPicker onSelect={handleCatalogSelect} onManual={handleManual} onClose={closePicker} />
  ) : null;

  return (
    <section className="min-w-0" aria-labelledby="courses-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="courses-title" className="flex flex-wrap items-center gap-2 text-xl font-semibold">
          <StepBadge step={2} />
          <span>Mis cursos ({courses.length})</span>
        </h2>
        {courses.length > 0 && (
          <button
            ref={addButtonRef}
            type="button"
            className={primaryButton}
            onClick={togglePicker}
            aria-expanded={pickerOpen}
            aria-controls={pickerOpen ? "course-catalog-panel" : undefined}
          >
            + Agregar curso
          </button>
        )}
      </div>

      {showImpactSummary && (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <p className="font-medium">
            {topEntries.length === 1 && (
              <>
                Mayor impacto: <span className="wrap-anywhere font-semibold">{topEntries[0].name}</span>
                {" · "}
                <span className="tabular-nums">{impactFormat.format(maxImpact)} pts CRAEST</span> al subir 1 punto su nota.
              </>
            )}
            {topEntries.length === 2 && (
              <>
                Mayor impacto: <span className="wrap-anywhere font-semibold">{topEntries[0].name}</span> y{" "}
                <span className="wrap-anywhere font-semibold">{topEntries[1].name}</span>
                {" · "}
                <span className="tabular-nums">{impactFormat.format(maxImpact)} pts CRAEST</span>.
              </>
            )}
            {topEntries.length > 2 && (
              <>
                <span className="tabular-nums">{topEntries.length}</span> cursos empatan en impacto
                {" · "}
                <span className="tabular-nums">{impactFormat.format(maxImpact)} pts CRAEST</span>.
              </>
            )}
          </p>
          <p className="mt-1 text-xs text-amber-900/80">
            El impacto indica cuánto sube tu CRAEST si subes 1 punto (de 0 a 20) la nota de un curso.
          </p>
        </div>
      )}
      {incomplete && (
        <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
          Completa los datos de tus cursos para ver qué curso tiene mayor impacto.
        </p>
      )}

      {courses.length === 0 ? (
        <>
          <div className="mt-4 rounded-xl border border-slate-200 bg-card p-6 text-center shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900">Empieza a planificar tus notas</h3>
            <p className="mt-2 text-sm text-slate-600">
              Añade tus cursos o explora cómo funciona CraestUp con datos ficticios.
            </p>
            <div className="mt-5 flex flex-col gap-3">
              <button
                ref={addButtonRef}
                type="button"
                className={primaryButton}
                onClick={togglePicker}
                aria-expanded={pickerOpen}
                aria-controls={pickerOpen ? "course-catalog-panel" : undefined}
              >
                + Agregar curso
              </button>
              <button type="button" className={outlineButton} onClick={handleManual}>
                Otro curso (ingreso manual)
              </button>
              <button type="button" className={outlineButton} onClick={onLoadExample}>
                Probar con ciclo de ejemplo
              </button>
            </div>
          </div>
          {picker && <div className="mt-4">{picker}</div>}
        </>
      ) : (
        <>
          {picker && <div className="mt-4">{picker}</div>}
          <div className="mt-4 space-y-3 sm:space-y-4">
            {courses.map((course, index) => {
              const impact = impactById.has(course.id) ? impactById.get(course.id) : null;
              return (
                <CourseCard
                  key={course.id}
                  course={course}
                  index={index}
                  isExpanded={expandedIds.has(course.id)}
                  onToggle={handleToggle}
                  onChange={onChange}
                  onRemove={handleRemove}
                  impact={Number.isFinite(impact) ? impact : null}
                  isTopImpact={isTop(impact)}
                  excludedReason={excludedById.get(course.id) ?? null}
                />
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
