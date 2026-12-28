import { describe, expect, it } from "vitest";
import { createCourse } from "./courses.js";

describe("createCourse", () => {
  it("crea un curso vacío con estadísticas sin dato", () => {
    const course = createCourse();

    expect(course.id).toEqual(expect.any(String));
    expect(course).toMatchObject({
      name: "",
      credits: null,
      grade: null,
      mean: null,
      sd: null,
      status: "projected",
    });
  });

  it("copia nombre y créditos como snapshot y descarta datos del catálogo", () => {
    const source = { name: "Física 1", credits: 4.5, code: "1FIS02", grade: 20, mean: 15, sd: 2 };
    const course = createCourse(source);

    expect(course).toMatchObject({
      name: "Física 1",
      credits: 4.5,
      grade: null,
      mean: null,
      sd: null,
      status: "projected",
    });
    expect(course).not.toHaveProperty("code");

    source.credits = 99;
    expect(course.credits).toBe(4.5);
  });

  it("precarga μ y σ referenciales desde un objeto stats válido", () => {
    const course = createCourse({
      name: "Fundamentos de física",
      credits: 3.5,
      stats: { mean: 11.9846, sd: 4.0162, term: "2026-2" },
    });

    expect(course).toMatchObject({
      name: "Fundamentos de física",
      credits: 3.5,
      grade: null,
      mean: 11.9846,
      sd: 4.0162,
      statsTerm: "2026-2",
      status: "projected",
    });
  });

  it("ignora estadísticas referenciales inválidas y no las comparte por referencia", () => {
    const stats = { mean: 12, sd: 2, term: "2026-2" };
    const course = createCourse({ stats });

    expect(createCourse({ stats: { mean: 21, sd: 2, term: "2026-2" } })).toMatchObject({ mean: null, sd: null });
    expect(createCourse({ stats: { mean: 12, sd: 0, term: "2026-2" } })).toMatchObject({ mean: null, sd: null });
    expect(createCourse({ stats: { mean: 12, sd: 2, term: "" } })).toMatchObject({ mean: null, sd: null });
    expect(course).not.toHaveProperty("stats");

    stats.mean = 20;
    expect(course.mean).toBe(12);
  });

  it("ignora créditos inválidos y genera IDs únicos", () => {
    expect(createCourse({ credits: Number.NaN }).credits).toBeNull();
    expect(createCourse({ credits: -1 }).credits).toBeNull();
    expect(createCourse().id).not.toBe(createCourse().id);
  });
});
