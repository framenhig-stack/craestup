// Casos sintéticos de T2 adaptados con asistencia de OpenAI Codex.
import { describe, expect, it } from "vitest";
import { craest, impactPerPoint, minimumGrade, rankByImpact, standardizedGrade } from "./calculations.js";

describe("standardizedGrade", () => {
  it("una desviación por encima de la media equivale a 60", () => {
    const course = { grade: 15, mean: 13, sd: 2 };
    const score = standardizedGrade(course);
    expect(score).toBe(60);
  });

  it("distingue una nota cero de una ausente", () => {
    expect(standardizedGrade({ grade: 0, mean: 12, sd: 2 })).toBe(-10);
    expect(standardizedGrade({ grade: null, mean: 12, sd: 2 })).toBeNull();
  });

  it.each([0, -1, null, NaN, Infinity])("evita dividir cuando sd es %s", (sd) => {
    expect(standardizedGrade({ grade: 15, mean: 13, sd })).toBeNull();
  });

  it.each([-1, 21, "15", NaN])("rechaza la nota inválida %s", (grade) => {
    expect(standardizedGrade({ grade, mean: 13, sd: 2 })).toBeNull();
  });

  it("acepta un cero documentado e ignora un valor sin fuente", () => {
    const course = { grade: 12, mean: 14, sd: 2, standardized: 0 };
    expect(standardizedGrade({ ...course, source: "historial" })).toBe(0);
    expect(standardizedGrade({ ...course, source: " " })).toBe(40);
  });
});

// Cada fila es una matrícula. Los totales esperados vienen del oráculo T2.
function attempt(credits, grade, mean, sd, extra = {}) {
  return { credits, grade, mean, sd, ...extra };
}

function expectCraest(courses, subtotal, credits, status = "calculable") {
  const result = craest(courses);
  expect(result.status).toBe(status);
  expect(result.subtotal).toBeCloseTo(subtotal, 10);
  expect(result.knownCredits).toBeCloseTo(credits, 10);
  if (status === "incompleto" || status === "sin_notas") {
    expect(result.value).toBeNull();
  } else {
    expect(result.value).toBeCloseTo(subtotal / credits, 10);
  }
}

describe("craest", () => {
  it("C01 pondera créditos fraccionarios sin redondear cada aporte", () => {
    expectCraest([attempt(3.5, 16, 13, 7), attempt(0.75, 12, 14, 3)], 222.5, 4.25);
  });

  // Contar todas las matrículas es el supuesto de T2. Regla oficial PENDIENTE_VERIFICAR.
  it("C02 conserva ambas matrículas de un mismo curso", () => {
    expectCraest([
      attempt(4.5, 8, 12, 2, { course_code: "X", period: "2025-1" }),
      attempt(3, 13, 13, 2),
      attempt(2, 17, 13, 2),
      attempt(4.5, 15, 13, 2, { course_code: "X", period: "2026-2" }),
    ], 695, 14);
  });

  it("C03 usa los estadísticos propios de cada intento", () => {
    expectCraest([
      attempt(4.5, 7, 13, 3, { course_code: "X", period: "2025-2" }),
      attempt(4.5, 9, 13, 2, { course_code: "X", period: "2026-1" }),
      attempt(4.5, 15, 12, 3, { course_code: "X", period: "2026-2" }),
      attempt(0.5, 18, 14, 2),
    ], 575, 14);
  });

  const history = [
    attempt(3, 17, 13, 2, { period: "2025-2" }),
    attempt(1.5, 15, 13, 2, { period: "2026-0" }),
    attempt(4.5, 12, 14, 2, { period: "2026-1" }),
    attempt(3, 16, 14, 4, { period: "2026-2" }),
    attempt(2, 18, 12, 2, { period: "2027-0" }),
  ];

  it("C04 incluye los dos veranos cerrados en el acumulado", () => {
    expectCraest(history, 805, 14);
  });

  it("C05 conserva los veranos al agregar otro semestre regular", () => {
    expectCraest([...history, attempt(4, 15, 14, 2, { period: "2027-1" })], 1025, 18);
  });

  it("C06 excluye el curso retirado y conserva los demás", () => {
    expectCraest([
      attempt(3, 12, 12, 2), { credits: 4.5, status: "withdrawn" },
      attempt(1.5, 10, 12, 2), attempt(2, 16, 12, 2),
    ], 350, 6.5);
  });

  it("C07 excluye aprobaciones cualitativas y reconocimientos sin nota", () => {
    expectCraest([
      attempt(4, 14, 12, 2), { credits: 2, status: "qualitative" },
      attempt(2, 14, 14, 2), attempt(3, 11, 13, 2),
      { status: "recognized", recognized_credits: 3.5 },
    ], 460, 9);
  });

  it("C08 conserva los créditos históricos al proyectar en otro plan", () => {
    expectCraest([
      attempt(4.5, 15, 13, 2, { study_plan: "2026", recognized_credits: 3.5 }),
      attempt(2, 10, 12, 2, { study_plan: "2026" }),
      attempt(3.5, 12, 12, 2, { study_plan: "2027", status: "projected" }),
    ], 525, 10, "estimado");
  });

  const zeroDeviation = attempt(2, 13, 13, 0);
  const otherCourses = [attempt(3, 14, 12, 2), attempt(1, 12, 12, 2)];

  it("C09 con desviación cero conserva el peso y deja el resultado incompleto", () => {
    expectCraest([...otherCourses, zeroDeviation], 230, 6, "incompleto");
  });

  it("C10 con desviación cero usa la nota estandarizada documentada", () => {
    const documented = { ...zeroDeviation, standardized: 53.125, source: "registro sintético" };
    expectCraest([...otherCourses, documented], 336.25, 6);
  });

  it("C11 admite 0 y 20 sin recortar las notas estandarizadas", () => {
    expectCraest([attempt(1.5, 0, 12, 2), attempt(4.5, 20, 8, 2), attempt(1, 12, 12, 2)], 530, 7);
  });

  it("C12 informa que el historial vacío carece de notas", () => {
    expectCraest([], 0, 0, "sin_notas");
  });

  it("C13 admite semestres separados por una pausa", () => {
    expectCraest([
      attempt(2.25, 16, 14, 4, { period: "2025-2" }),
      attempt(0.75, 13, 12, 3, { period: "2026-0" }),
      attempt(4, 14, 14, 2, { period: "2026-2" }),
    ], 363.75, 7);
  });

  it("C14 conserva los créditos de una nota pendiente", () => {
    expectCraest([
      attempt(3, 16, 12, 2), attempt(1, 12, 12, 2),
      attempt(4, null, 13, 2, { status: "pending" }),
    ], 260, 8, "incompleto");
  });

  it("C15 un semestre con retiro total no aporta créditos", () => {
    expectCraest([
      attempt(3, 16, 12, 2), attempt(4, 12, 14, 2),
      { credits: 4, status: "withdrawn", period: "2026-1" },
      { credits: 2, status: "withdrawn", period: "2026-1" },
      attempt(2, 15, 13, 2),
    ], 490, 9);
  });

  it("C16 identifica una proyección con estadísticas referenciales", () => {
    expectCraest([
      attempt(4, 13, 12, 2), attempt(1, 12, 14, 2),
      attempt(2.5, 15, 12, 4, { status: "projected", reference: true }),
    ], 403.75, 7.5, "estimado");
  });

  it("C17 evita suplir un crédito histórico ausente con el reconocido", () => {
    expectCraest([
      attempt(3, 14, 12, 2), attempt(null, 16, 12, 2, { recognized_credits: 3.5 }),
      attempt(2, 12, 12, 2),
    ], 280, 5, "incompleto");
  });

  it("distingue cero créditos de un crédito desconocido", () => {
    expectCraest([attempt(0, 14, 12, 2)], 0, 0, "sin_notas");
    expectCraest([attempt(null, 14, 12, 2)], 0, 0, "incompleto");
  });
});

function project(courses, grade) {
  return courses.map(course =>
    course.status === "free" ? { ...course, status: "projected", grade } : course
  );
}

describe("minimumGrade", () => {
  it("C18 requiere 14 para llegar a 55 con un curso libre", () => {
    const courses = [
      attempt(3, 13, 13, 2), attempt(2, 15, 13, 2),
      attempt(1, 13, 12, 2, { status: "projected" }),
      attempt(4, null, 12, 2, { status: "free" }),
    ];
    expect(minimumGrade(55, courses)).toEqual({
      status: "alcanzable", threshold: 13.25, grade: 14,
    });
    expectCraest(project(courses, 13), 545, 10, "estimado");
    expectCraest(project(courses, 14), 565, 10, "estimado");
  });

  it("C19 aplica una misma nota a los dos cursos libres", () => {
    // T2 ya seleccionó estos cursos para PE3. Aquí solo probamos el despeje.
    const selected = [
      attempt(3, 14, 12, 2), attempt(2, 10, 12, 2), attempt(1.5, 15, 13, 2),
      attempt(2, null, 12, 2, { status: "free" }),
      attempt(3, null, 10, 3, { status: "free" }),
    ];
    expect(minimumGrade(55, selected)).toEqual({
      status: "alcanzable", threshold: 12.625, grade: 13,
    });
    expectCraest(project(selected, 12), 620, 11.5, "estimado");
    expectCraest(project(selected, 13), 640, 11.5, "estimado");
    const fullHistory = [attempt(3, 16, 12, 2), ...selected];
    expectCraest(project(fullHistory, 12), 830, 14.5, "estimado");
    expectCraest(project(fullHistory, 13), 850, 14.5, "estimado");
  });

  it("C20 detecta que incluso con 20 solo se llega a 48", () => {
    const courses = [
      attempt(4, 10, 14, 2), attempt(3, 10, 12, 2),
      attempt(3, null, 14, 2, { status: "free" }),
    ];
    expect(minimumGrade(60, courses)).toEqual({
      status: "inalcanzable", threshold: 28, grade: null,
    });
    expect(craest(project(courses, 20)).value).toBe(48);
  });

  it("AUD-03 distingue la igualdad exacta de una meta apenas superior", () => {
    const courses = [attempt(3.5, null, 8.05, 3.5, { status: "free" })];
    expect(minimumGrade(27, courses).grade).toBe(0);
    expect(minimumGrade(27.000000000000004, courses).grade).toBe(1);
  });

  it.each([[0, 0], [100, 20]])("la meta %i admite la nota límite %i", (target, grade) => {
    const course = attempt(3, null, 10, 2, { status: "free" });
    expect(minimumGrade(target, [course])).toEqual({ status: "alcanzable", threshold: grade, grade });
  });

  it("compara el promedio fijo con la meta cuando no hay cursos libres", () => {
    const courses = [attempt(3, 14, 12, 2)];
    expect(minimumGrade(60, courses)).toEqual({ status: "cumplida", grade: null, threshold: null });
    expect(minimumGrade(61, courses).status).toBe("inalcanzable");
  });

  it("deja la meta sin resolver cuando falta la desviación", () => {
    const course = attempt(3, null, 10, null, { status: "free" });
    expect(minimumGrade(55, [course])).toEqual({ status: "incompleto", grade: null, threshold: null });
  });
});

describe("impactPerPoint", () => {
  const projected = { status: "projected" };
  const courses = [
    attempt(4, 14, 12, 4, projected),
    attempt(3, 14, 12, 1.5, projected),
    attempt(3, 14, 12, 2, projected),
  ];

  it.each([[0, 1], [1, 2], [2, 1.5]])("el curso de índice %i aporta +%s al CRAEst", (index, gain) => {
    const before = craest(courses);
    const improved = courses.map((course, i) =>
      i === index ? { ...course, grade: course.grade + 1 } : course
    );
    expect(impactPerPoint(courses[index], before.knownCredits)).toBe(gain);
    expect(craest(improved).value - before.value).toBeCloseTo(gain, 10);
  });

  it("con los mismos créditos, reducir la desviación a la mitad duplica el impacto", () => {
    expect(impactPerPoint(attempt(4, 14, 12, 4, projected), 20)).toBe(0.5);
    expect(impactPerPoint(attempt(4, 14, 12, 2, projected), 20)).toBe(1);
  });

  it("permite subir de 19 a 20 y descarta notas sin margen para un punto", () => {
    expect(impactPerPoint({ ...courses[0], grade: 19 }, 10)).toBe(1);
    expect(impactPerPoint({ ...courses[0], grade: 19.5 }, 10)).toBeNull();
    expect(impactPerPoint({ ...courses[0], grade: 20 }, 10)).toBeNull();
  });

  it("excluye notas fijas, estadísticas inválidas y totales imposibles", () => {
    expect(impactPerPoint({ ...courses[0], status: "final" }, 10)).toBeNull();
    expect(impactPerPoint({ ...courses[0], standardized: 55, source: "historial" }, 10)).toBeNull();
    expect(impactPerPoint({ ...courses[0], sd: 0 }, 10)).toBeNull();
    expect(impactPerPoint(courses[0], 3)).toBeNull();
  });
});

describe("rankByImpact", () => {
  const projected = { status: "projected" };

  it("ordena de mayor a menor impacto y usa nombres por defecto si faltan", () => {
    const result = rankByImpact([
      attempt(4, 14, 12, 4, { ...projected, id: "a", name: "Cálculo 1" }),
      attempt(3, 14, 12, 1.5, { ...projected, id: "b", name: "Estadística" }),
      attempt(3, 14, 12, 2, { ...projected, id: "c", name: "" }),
    ]);
    expect(result.incomplete).toBe(false);
    expect(result.excluded).toEqual([]);
    expect(result.entries).toEqual([
      { id: "b", name: "Estadística", impact: 2 },
      { id: "c", name: "Curso 3", impact: 1.5 },
      { id: "a", name: "Cálculo 1", impact: 1 },
    ]);
  });

  it("excluye cursos con nota 20, créditos 0 o estado fijo con su motivo", () => {
    const result = rankByImpact([
      attempt(4, 14, 12, 2, { ...projected, id: "a", name: "Física" }),
      attempt(3, 20, 12, 2, { ...projected, id: "b", name: "Química" }),
      attempt(0, 15, 12, 2, { ...projected, id: "c", name: "Taller" }),
      attempt(3, 16, 12, 2, { status: "final", id: "d", name: "Lenguaje" }),
    ]);
    expect(result.entries).toEqual([{ id: "a", name: "Física", impact: 2 }]);
    expect(result.excluded).toEqual([
      { id: "b", name: "Química", reason: "Nota mayor a 19 (sin margen para +1 punto)" },
      { id: "c", name: "Taller", reason: "Sin créditos válidos (> 0)" },
      { id: "d", name: "Lenguaje", reason: "Curso con estado fijo (no proyectado)" },
    ]);
  });

  it("marca incomplete cuando falta información para el CRAEST total", () => {
    const result = rankByImpact([
      attempt(4, 14, 12, 2, { ...projected, id: "a" }),
      attempt(3, 14, 12, 0, { ...projected, id: "b" }),
    ]);
    expect(result).toEqual({ entries: [], excluded: [], incomplete: true });
  });
});

describe("integración con historial previo", () => {
  const history = { enabled: true, craest: 55, credits: 90 };
  const cycle = [
    attempt(4, 14, 12, 4, { id: "c1", name: "Cálculo 1", status: "projected" }),
    attempt(3, 14, 12, 1.5, { id: "c2", name: "Estadística", status: "projected" }),
    attempt(3, 14, 12, 2, { id: "c3", name: "Física 1", status: "projected" }),
  ];

  it("calcula 59 sin historial y 55,40 con CRAEst previo 55 y 90 créditos", () => {
    expect(craest(cycle).value).toBeCloseTo(59, 10);

    const projectedResult = craest(cycle, history);
    expect(projectedResult.status).toBe("estimado");
    expect(projectedResult.knownCredits).toBe(100);
    expect(projectedResult.value).toBeCloseTo(55.4, 10);
  });

  it("subir Estadística de 14 a 15 lleva la proyección a 55,60 con impacto 0,20", () => {
    const improved = cycle.map(course =>
      course.id === "c2" ? { ...course, grade: 15 } : course
    );
    expect(craest(improved, history).value).toBeCloseTo(55.6, 10);

    const ranking = rankByImpact(cycle, history);
    expect(ranking.incomplete).toBe(false);
    expect(ranking.entries[0]).toEqual({ id: "c2", name: "Estadística", impact: 0.2 });
  });

  it("pide 15 para meta 61 sin historial y es inalcanzable con historial (máximo 56,60)", () => {
    const withFreeStat = cycle.map(course =>
      course.id === "c2" ? { ...course, status: "free" } : course
    );
    expect(minimumGrade(61, withFreeStat)).toMatchObject({ status: "alcanzable", grade: 15 });

    const withHistory = minimumGrade(61, withFreeStat, history);
    expect(withHistory.status).toBe("inalcanzable");
    expect(withHistory.grade).toBeNull();

    const maxStat = cycle.map(course =>
      course.id === "c2" ? { ...course, grade: 20 } : course
    );
    expect(craest(maxStat, history).value).toBeCloseTo(56.6, 10);
  });

  it("conserva el promedio previo con cero cursos nuevos y permite comprobar la meta", () => {
    const result = craest([], history);
    expect(result).toEqual({
      subtotal: 4950,
      knownCredits: 90,
      status: "estimado",
      value: 55,
    });
    expect(minimumGrade(55, [], history)).toEqual({ status: "cumplida", threshold: null, grade: null });
    expect(minimumGrade(56, [], history)).toEqual({ status: "inalcanzable", threshold: null, grade: null });
  });

  it("mantiene Sin notas sin historial ni cursos y da 50 si todas las notas igualan a su media", () => {
    expect(craest([], { enabled: false, craest: null, credits: null }).status).toBe("sin_notas");

    const atMean = [
      attempt(4, 12, 12, 4, { status: "projected" }),
      attempt(3, 14, 14, 2, { status: "projected" }),
    ];
    expect(craest(atMean).value).toBe(50);
  });

  it("acepta CRAEst previo igual a 0 y marca incompleto si el historial está incompleto o inválido", () => {
    const zeroHistory = { enabled: true, craest: 0, credits: 10 };
    expect(craest([], zeroHistory)).toEqual({
      subtotal: 0,
      knownCredits: 10,
      status: "estimado",
      value: 0,
    });

    for (const bad of [
      { enabled: true, craest: null, credits: 90 },
      { enabled: true, craest: 55, credits: null },
      { enabled: true, craest: 55, credits: 0 },
      { enabled: true, craest: 55, credits: -10 },
    ]) {
      expect(craest(cycle, bad).status).toBe("incompleto");
      expect(rankByImpact(cycle, bad).incomplete).toBe(true);
      expect(minimumGrade(56, cycle, bad).status).toBe("incompleto");
    }
  });
});
