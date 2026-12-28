import { describe, expect, it } from "vitest";
import { createDefaultHistory, loadCourses, loadScenario, saveCourses, saveScenario } from "./storage.js";

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, String(value)),
  };
}

describe("storage", () => {
  it("guarda y recupera cursos con versión 1", () => {
    const memory = createMemoryStorage();
    const courses = [
      { id: "c1", name: "Cálculo 1", credits: 4, grade: 15, mean: 12, sd: 2, status: "projected" },
      { id: "c2", name: "", credits: 0, grade: null, mean: null, sd: null, status: "projected" },
    ];

    expect(saveCourses(courses, memory)).toBe(true);
    expect(loadCourses(memory)).toEqual(courses);
  });

  it("devuelve [] si el JSON está corrupto", () => {
    const memory = createMemoryStorage({ "craestup.courses.v1": "{no-es-json" });
    expect(loadCourses(memory)).toEqual([]);
  });

  it("devuelve [] si la versión no coincide o falta el arreglo", () => {
    const oldVersion = createMemoryStorage({
      "craestup.courses.v1": JSON.stringify({ version: 99, courses: [] }),
    });
    expect(loadCourses(oldVersion)).toEqual([]);
  });

  it("filtra elementos inválidos y normaliza campos faltantes", () => {
    const memory = createMemoryStorage({
      "craestup.courses.v1": JSON.stringify({
        version: 1,
        courses: [
          null,
          { name: "Sin ID" },
          { id: "ok-1", credits: "texto", grade: 0 },
        ],
      }),
    });

    expect(loadCourses(memory)).toEqual([
      { id: "ok-1", name: "", credits: null, grade: 0, mean: null, sd: null, status: "projected" },
    ]);
  });

  it("no lanza error si storage falla al leer o escribir", () => {
    const broken = {
      getItem: () => { throw new Error("blocked"); },
      setItem: () => { throw new Error("quota"); },
    };
    expect(loadCourses(broken)).toEqual([]);
    expect(saveCourses([], broken)).toBe(false);
  });

  // Regresión de la auditoría del Paso 12, con asistencia de OpenAI Codex.
  it("se recupera si el navegador lanza al acceder a localStorage", () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("Acceso bloqueado", "SecurityError");
      },
    });

    try {
      expect(loadCourses()).toEqual([]);
      expect(saveCourses([])).toBe(false);
    } finally {
      if (original) Object.defineProperty(globalThis, "localStorage", original);
      else delete globalThis.localStorage;
    }
  });

  it("guarda y recupera escenario completo con historial previo (incluido CRAEst 0)", () => {
    const memory = createMemoryStorage();
    const scenario = {
      courses: [{ id: "c1", name: "Cálculo 1", credits: 4, grade: 14, mean: 12, sd: 4, status: "projected" }],
      history: { enabled: true, craest: 0, credits: 90 },
    };

    expect(saveScenario(scenario, memory)).toBe(true);
    expect(loadScenario(memory)).toEqual(scenario);
  });

  it("migra escenarios v1 conservando los cursos existentes", () => {
    const legacy = [
      { id: "old-1", name: "Física 1", credits: 3, grade: 14, mean: 12, sd: 2, status: "projected" },
    ];
    const memory = createMemoryStorage({
      "craestup.courses.v1": JSON.stringify({ version: 1, courses: legacy }),
    });

    expect(loadScenario(memory)).toEqual({
      courses: legacy,
      history: createDefaultHistory(),
    });
  });

  it("conserva la marca de estadísticas referenciales al guardar y cargar", () => {
    const memory = createMemoryStorage();
    const courses = [
      { id: "c1", name: "Física 1", credits: 4.5, grade: null, mean: 11.2498, sd: 3.889, statsTerm: "2026-2", status: "projected" },
    ];

    expect(saveCourses(courses, memory)).toBe(true);
    expect(loadCourses(memory)).toEqual(courses);
  });

  it("no agrega statsTerm a cursos guardados que no lo tenían", () => {
    const memory = createMemoryStorage({
      "craestup.courses.v1": JSON.stringify({
        version: 2,
        courses: [{ id: "c1", name: "Cálculo 1", credits: 4, grade: 15, mean: 12, sd: 2, status: "projected" }],
        history: createDefaultHistory(),
      }),
    });

    expect(loadCourses(memory)[0]).not.toHaveProperty("statsTerm");
  });

  it("elimina IDs duplicados si un JSON guardado fue alterado manualmente", () => {
    const memory = createMemoryStorage({
      "craestup.courses.v1": JSON.stringify({
        version: 2,
        courses: [
          { id: "dup", name: "Primero", credits: 3, grade: 14, mean: 12, sd: 2, status: "projected" },
          { id: "dup", name: "Duplicado", credits: 4, grade: 16, mean: 12, sd: 2, status: "projected" },
          { id: "unico", name: "Segundo", credits: 2, grade: 15, mean: 12, sd: 2, status: "projected" },
        ],
        history: createDefaultHistory(),
      }),
    });

    expect(loadScenario(memory).courses.map(course => course.name)).toEqual(["Primero", "Segundo"]);
  });
});
