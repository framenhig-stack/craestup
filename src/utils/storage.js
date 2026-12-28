const STORAGE_KEY = "craestup.courses.v1";
const CURRENT_VERSION = 2;

export function createDefaultHistory() {
  return {
    enabled: false,
    craest: null,
    credits: null,
  };
}

function nullableNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function normalizeHistory(item) {
  if (!item || typeof item !== "object") {
    return createDefaultHistory();
  }
  return {
    enabled: Boolean(item.enabled),
    craest: nullableNumber(item.craest),
    credits: nullableNumber(item.credits),
  };
}

function normalizeCourse(item) {
  if (!item || typeof item !== "object" || typeof item.id !== "string" || !item.id) {
    return null;
  }
  const course = {
    id: item.id,
    name: typeof item.name === "string" ? item.name : "",
    credits: nullableNumber(item.credits),
    grade: nullableNumber(item.grade),
    mean: nullableNumber(item.mean),
    sd: nullableNumber(item.sd),
    status: typeof item.status === "string" && item.status ? item.status : "projected",
  };
  // Solo se conserva si existe, para no alterar cursos guardados antes de esta función.
  if (typeof item.statsTerm === "string" && item.statsTerm.trim()) {
    course.statsTerm = item.statsTerm.trim();
  }
  return course;
}

function normalizeUniqueCourses(items) {
  const seenIds = new Set();
  const result = [];
  for (const item of items) {
    const course = normalizeCourse(item);
    if (!course || seenIds.has(course.id)) continue;
    seenIds.add(course.id);
    result.push(course);
  }
  return result;
}

/**
 * Lee el escenario completo (cursos + historial previo) desde localStorage.
 * Migra automáticamente los escenarios v1 (solo cursos) conservando los cursos existentes.
 */
export function loadScenario(storage) {
  const empty = { courses: [], history: createDefaultHistory() };
  try {
    const browserStorage = storage === undefined ? globalThis.localStorage : storage;
    const raw = browserStorage?.getItem(STORAGE_KEY);
    if (!raw) return empty;

    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.courses)) {
      return empty;
    }

    if (parsed.version === 1) {
      return {
        courses: normalizeUniqueCourses(parsed.courses),
        history: createDefaultHistory(),
      };
    }

    if (parsed.version !== CURRENT_VERSION) {
      return empty;
    }

    return {
      courses: normalizeUniqueCourses(parsed.courses),
      history: normalizeHistory(parsed.history),
    };
  } catch {
    return empty;
  }
}

/**
 * Guarda cursos e historial como un escenario coherente en localStorage.
 * Devuelve true si se guardó y false si el almacenamiento no está disponible.
 */
export function saveScenario(scenario, storage) {
    try {
    const browserStorage = storage === undefined ? globalThis.localStorage : storage;
    if (!browserStorage) return false;

    const payload = JSON.stringify({
      version: CURRENT_VERSION,
      courses: scenario?.courses ?? [],
      history: normalizeHistory(scenario?.history),
    });
    browserStorage.setItem(STORAGE_KEY, payload);
    return true;
  } catch {
    return false;
  }
}

export function loadCourses(storage) {
  return loadScenario(storage).courses;
}

export function saveCourses(courses, storage) {
  return saveScenario({ courses, history: createDefaultHistory() }, storage);
}
