// Las estadísticas referenciales se aceptan solo dentro de `stats` (objeto anidado).
// Un `mean`/`sd` suelto en `initialValues` se ignora para no mezclar datos del catálogo.
function validReferenceStats(stats) {
  if (!stats || typeof stats !== "object") return null;
  const { mean, sd, term } = stats;
  const validMean = typeof mean === "number" && Number.isFinite(mean) && mean >= 0 && mean <= 20;
  const validSd = typeof sd === "number" && Number.isFinite(sd) && sd > 0;
  const validTerm = typeof term === "string" && term.trim().length > 0;
  if (!validMean || !validSd || !validTerm) return null;
  return { mean, sd, term: term.trim() };
}

// Cada objeto representa un intento de curso que el usuario puede simular.
// Los valores iniciales se copian por valor: el curso no queda vinculado al catálogo.
export function createCourse(initialValues = {}) {
  const { name = "", credits = null, stats = null } = initialValues ?? {};
  const validCredits = typeof credits === "number" && Number.isFinite(credits) && credits >= 0;
  const referenceStats = validReferenceStats(stats);

  return {
    id: crypto.randomUUID(),
    name: typeof name === "string" ? name : "",
    credits: validCredits ? credits : null,
    grade: null,
    mean: referenceStats?.mean ?? null,
    sd: referenceStats?.sd ?? null,
    ...(referenceStats ? { statsTerm: referenceStats.term } : {}),
    status: "projected",
  };
}

// Datos ficticios para explorar el simulador. Cada carga genera nuevos IDs.
export function createExampleCourses() {
  return [
    { ...createCourse(), name: "Cálculo 1 (ejemplo)", credits: 4, grade: 14, mean: 12, sd: 4 },
    { ...createCourse(), name: "Estadística (ejemplo)", credits: 3, grade: 14, mean: 12, sd: 1.5 },
    { ...createCourse(), name: "Física 1 (ejemplo)", credits: 3, grade: 14, mean: 12, sd: 2 },
  ];
}
