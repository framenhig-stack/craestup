import courseStats from "../data/courseStats.json";

// Estadísticas referenciales por código de curso. Se guardan aparte del catálogo
// porque la cobertura y el origen de los datos son distintos.
export const COURSE_STATS_TERM = courseStats.term;

function isValidMean(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 20;
}

function isValidSd(value) {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

const statsByCode = new Map();
for (const entry of Array.isArray(courseStats.courses) ? courseStats.courses : []) {
  const code = typeof entry?.code === "string" ? entry.code.trim() : "";
  if (!code || !isValidMean(entry.mean) || !isValidSd(entry.sd)) continue;
  statsByCode.set(code.toUpperCase(), {
    mean: entry.mean,
    sd: entry.sd,
    term: COURSE_STATS_TERM,
  });
}

/** Devuelve { mean, sd, term } para el código o null si no hay datos válidos. */
export function findCourseStats(code) {
  if (typeof code !== "string") return null;
  const found = statsByCode.get(code.trim().toUpperCase());
  return found ? { ...found } : null;
}
