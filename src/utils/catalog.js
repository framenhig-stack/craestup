import { ALL_ELECTIVE_GROUPS, electiveGroupOf } from "../data/electiveGroups.js";

export const ALL_CYCLES = "all";
export const ALL_CURRICULA = "todas";
export const CATALOG_CYCLES = [1, 2, 3, 4];

/**
 * Unifica texto para buscar sin distinguir tildes, mayúsculas ni espacios exteriores.
 * La normalización NFD separa tildes y diéresis de su letra base (también la ñ).
 */
export function normalizeCatalogText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

/**
 * Filtra por malla curricular, grupo de electivos, ciclo y texto (nombre o código).
 * Los cursos "ambas" pertenecen a nueva y antigua, pero nunca se duplican.
 * No modifica el catálogo original.
 */
export function filterCatalog(
  catalog,
  { curriculum = ALL_CURRICULA, group = ALL_ELECTIVE_GROUPS, cycle = ALL_CYCLES, query = "" } = {},
) {
  const needle = normalizeCatalogText(query);
  const courses = Array.isArray(catalog) ? catalog : [];

  return courses.filter(course => {
    const matchesCurriculum = curriculum === ALL_CURRICULA
      || course.curriculum === curriculum
      || course.curriculum === "ambas";
    if (!matchesCurriculum) return false;
    if (group !== ALL_ELECTIVE_GROUPS && electiveGroupOf(course.code) !== group) return false;
    if (cycle !== ALL_CYCLES && course.cycle !== cycle) return false;
    if (needle === "") return true;

    return normalizeCatalogText(course.name).includes(needle)
      || normalizeCatalogText(course.code).includes(needle);
  });
}