import { useEffect, useId, useRef, useState } from "react";
import pucpCatalog from "../data/pucpCatalog.json";
import { ALL_ELECTIVE_GROUPS, ELECTIVE_GROUPS, electiveGroupOf } from "../data/electiveGroups.js";
import { ALL_CURRICULA, ALL_CYCLES, CATALOG_CYCLES, filterCatalog } from "../utils/catalog.js";

const creditsFormat = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 });

const focusStyle = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2";
const secondaryButton = `min-h-11 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors duration-150 motion-reduce:transition-none hover:bg-slate-100 ${focusStyle}`;
const optionStyle = `flex min-h-14 w-full items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left transition-colors duration-150 motion-reduce:transition-none hover:border-indigo-300 hover:bg-indigo-50 ${focusStyle}`;
const pillStyle = `min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-150 motion-reduce:transition-none ${focusStyle}`;

const curriculumBadges = {
  nueva: {
    label: "Nueva",
    ariaLabel: "malla nueva",
    style: "border-indigo-200 bg-indigo-50 text-indigo-700",
  },
  antigua: {
    label: "Antigua",
    ariaLabel: "malla antigua",
    style: "border-amber-200 bg-amber-50 text-amber-900",
  },
  ambas: {
    label: "Ambas",
    ariaLabel: "ambas mallas",
    style: "border-sky-200 bg-sky-50 text-sky-900",
  },
};

const unknownCurriculum = {
  label: "Sin dato",
  ariaLabel: "malla sin dato",
  style: "border-slate-200 bg-slate-50 text-slate-700",
};

const electiveGroupBadges = {
  eh1: {
    label: "EH1",
    ariaLabel: "electivo de humanidades 1",
    style: "border-violet-200 bg-violet-50 text-violet-900",
  },
  eh2: {
    label: "EH2",
    ariaLabel: "electivo de humanidades 2",
    style: "border-fuchsia-200 bg-fuchsia-50 text-fuchsia-900",
  },
  religion: {
    label: "Religión",
    ariaLabel: "electivo de religión",
    style: "border-orange-200 bg-orange-50 text-orange-900",
  },
};

const curriculumOptions = [
  { value: ALL_CURRICULA, label: "Todas" },
  { value: "nueva", label: "Nueva malla" },
  { value: "antigua", label: "Antigua malla" },
];

const cycleOptions = [
  { value: ALL_CYCLES, label: "Todos" },
  ...CATALOG_CYCLES.map(cycle => ({ value: cycle, label: `Ciclo ${cycle}` })),
];

function FilterPills({ legend, options, value, onChange, controls }) {
  return (
    <fieldset className="mt-4 min-w-0">
      <legend className="text-sm font-medium text-slate-700">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map(option => {
          const active = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              aria-controls={controls}
              onClick={() => onChange(option.value)}
              className={`${pillStyle} ${
                active
                  ? "border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function CourseCatalogPicker({ onSelect, onManual, onClose }) {
  const [curriculum, setCurriculum] = useState(ALL_CURRICULA);
  const [group, setGroup] = useState(ALL_ELECTIVE_GROUPS);
  const [cycle, setCycle] = useState(ALL_CYCLES);
  const [query, setQuery] = useState("");
  const searchRef = useRef(null);
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const searchId = `${baseId}-search`;
  const resultsId = `${baseId}-results`;

  // Al abrir el panel, el buscador recibe el foco para empezar a escribir de inmediato.
  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  const results = filterCatalog(pucpCatalog, { curriculum, group, cycle, query });
  const hasQuery = query.trim() !== "";
  const curriculumScope = curriculum === "nueva"
    ? " de la nueva malla"
    : curriculum === "antigua" ? " de la antigua malla" : "";
  const groupLabel = ELECTIVE_GROUPS.find(option => option.value === group)?.fullLabel;
  const countLabel = `${results.length} ${results.length === 1 ? "curso" : "cursos"}`
    + curriculumScope
    + (groupLabel ? ` de ${groupLabel}` : "")
    + (cycle === ALL_CYCLES ? "" : ` en el ciclo ${cycle}`)
    + (hasQuery ? " para tu búsqueda" : "");

  function handleEscape(event) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    onClose();
  }

  function clearFilters() {
    setCurriculum(ALL_CURRICULA);
    setGroup(ALL_ELECTIVE_GROUPS);
    setCycle(ALL_CYCLES);
    setQuery("");
    searchRef.current?.focus();
  }

  return (
    <section
      id="course-catalog-panel"
      aria-labelledby={titleId}
      onKeyDown={handleEscape}
      className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={titleId} className="text-lg font-semibold text-slate-900">Elegir curso del catálogo</h3>
          <p className="mt-1 text-sm text-slate-600">
            Cursos de EEGGCC por ciclo. Nueva malla: Plan 2027; antigua malla: Plan 2026.
          </p>
        </div>
        <button type="button" onClick={onClose} className={`${secondaryButton} shrink-0`}>
          Cerrar
        </button>
      </div>

      <FilterPills
        legend="Filtrar por malla curricular"
        options={curriculumOptions}
        value={curriculum}
        onChange={setCurriculum}
        controls={resultsId}
      />

      <FilterPills
        legend="Grupo de electivos"
        options={ELECTIVE_GROUPS}
        value={group}
        onChange={setGroup}
        controls={resultsId}
      />
      <p className="mt-1.5 text-xs text-slate-600">
        EH1 y EH2 son los electivos de humanidades 1 y 2; «Religión» reúne los electivos de teología y religión.
      </p>

      <FilterPills
        legend="Filtrar por ciclo"
        options={cycleOptions}
        value={cycle}
        onChange={setCycle}
        controls={resultsId}
      />

      <div className="mt-4">
        <label htmlFor={searchId} className="block text-sm font-medium text-slate-700">
          Buscar por nombre o código
        </label>
        <input
          ref={searchRef}
          id={searchId}
          type="search"
          value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={handleEscape}
          placeholder="Ej. Física 1 o 1FIS02"
          autoComplete="off"
          spellCheck="false"
          enterKeyHint="search"
          aria-controls={resultsId}
          className="mt-1 min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base text-slate-900 placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:outline-none"
        />
      </div>

      <p role="status" className="mt-3 text-sm text-slate-600">
        {results.length === 0 ? "No se encontraron cursos con estos filtros." : `${countLabel}.`}
      </p>

      {results.length > 0 ? (
        <ul
          id={resultsId}
          aria-label="Cursos encontrados"
          className="mt-2 max-h-80 space-y-2 overflow-y-auto overscroll-contain pr-1 sm:max-h-96"
        >
          {results.map(course => {
            const creditsLabel = `${creditsFormat.format(course.credits)} créditos`;
            const badge = curriculumBadges[course.curriculum] ?? unknownCurriculum;
            const electiveGroup = electiveGroupOf(course.code);
            const groupBadge = electiveGroupBadges[electiveGroup];
            return (
              <li key={course.code}>
                <button
                  type="button"
                  onClick={() => onSelect(course)}
                  aria-label={`Añadir ${course.name}, código ${course.code}, ciclo ${course.cycle}, ${badge.ariaLabel}${groupBadge ? `, ${groupBadge.ariaLabel}` : ""}, ${creditsLabel}`}
                  className={optionStyle}
                >
                  <span className="min-w-0">
                    <span className="block wrap-anywhere text-sm font-medium text-slate-900">{course.name}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-slate-600">
                      <span className="font-medium">{course.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>Ciclo {course.cycle}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-xs font-semibold ${badge.style}`}>
                        {badge.label}
                      </span>
                      {groupBadge && (
                        <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-xs font-semibold ${groupBadge.style}`}>
                          {groupBadge.label}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-right text-sm font-semibold tabular-nums text-slate-800">
                    {creditsFormat.format(course.credits)}{" "}
                    <span className="text-xs font-normal text-slate-600">créd.</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div id={resultsId} className="mt-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
          <p className="text-sm font-medium text-slate-900">No encontramos cursos con esos filtros.</p>
          <p className="mt-1 text-sm text-slate-600">
            Prueba con otra malla, grupo de electivos, ciclo o término de búsqueda, o añádelo manualmente.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button type="button" onClick={clearFilters} className={secondaryButton}>Limpiar filtros</button>
            <button type="button" onClick={onManual} className={secondaryButton}>Añadir curso manualmente</button>
          </div>
        </div>
      )}

      <div className="mt-4 border-t border-slate-200 pt-4">
        <button
          type="button"
          onClick={onManual}
          className={`${optionStyle} border-dashed border-slate-400 bg-slate-50 hover:border-indigo-400`}
        >
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-slate-900">Otro curso (ingreso manual)</span>
            <span className="mt-0.5 block text-xs text-slate-600">
              Para facultades, Letras o cursos que no estén en EEGGCC.
            </span>
          </span>
          <span aria-hidden="true" className="shrink-0 text-lg font-medium text-slate-600">+</span>
        </button>
      </div>
    </section>
  );
}
