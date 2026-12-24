// Cada objeto representa un intento de curso que el usuario puede simular.
// Los valores iniciales se copian por valor: el curso no queda vinculado al catálogo.
export function createCourse(initialValues = {}) {
  const { name = "", credits = null } = initialValues ?? {};
  const validCredits = typeof credits === "number" && Number.isFinite(credits) && credits >= 0;

  return {
    id: crypto.randomUUID(),
    name: typeof name === "string" ? name : "",
    credits: validCredits ? credits : null,
    grade: null,
    mean: null,
    sd: null,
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
