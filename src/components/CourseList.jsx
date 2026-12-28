import { useEffect, useRef, useState } from "react";
import CourseCard from "./CourseCard.jsx";
import CourseCatalogPicker from "./CourseCatalogPicker.jsx";
import { findCourseStats } from "../utils/courseStats.js";
import { track } from "../utils/analytics.js";
import StepBadge from "./StepBadge.jsx";

const primaryButton = "min-h-11 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-md focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:transform-none";
const outlineButton = "min-h-11 rounded-lg border border-slate-200 px-4 py-2 font-medium text-slate-700 transition-colors duration-150 motion-reduce:transition-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2";

export default function CourseList({ courses, onAdd, onChange, onRemove, onLoadExample }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  // Un Set permite tener varias tarjetas abiertas. Vacío = todas contraídas al cargar.
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const addButtonRef = useRef(null);
  const pendingFocusRef = useRef(null);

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

      {courses.length === 0 ? (
        <>
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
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
            {courses.map((course, index) => (
              <CourseCard
                key={course.id}
                course={course}
                index={index}
                isExpanded={expandedIds.has(course.id)}
                onToggle={handleToggle}
                onChange={onChange}
                onRemove={handleRemove}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
