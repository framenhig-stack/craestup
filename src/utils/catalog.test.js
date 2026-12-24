import { describe, expect, it } from "vitest";
import pucpCatalog from "../data/pucpCatalog.json";
import { ALL_CURRICULA, ALL_CYCLES, CATALOG_CYCLES, filterCatalog, normalizeCatalogText } from "./catalog.js";

const sample = [
  { code: "1MAT04", name: "Álgebra matricial y geometría analítica", credits: 4.5, cycle: 1, curriculum: "antigua" },
  { code: "1FIS02", name: "Física 1", credits: 4.5, cycle: 2, curriculum: "ambas" },
  { code: "1HUM02", name: "Ética y ciudadanía", credits: 2, cycle: 2, curriculum: "nueva" },
  { code: "1IEE36", name: "Diseño Digital", credits: 4, cycle: 4, curriculum: "nueva" },
  { code: "1FIS01", name: "Fundamentos de física", credits: 3.5, cycle: 1, curriculum: "antigua" },
];

const VALID_CURRICULA = ["nueva", "antigua", "ambas"];
const codesOf = courses => courses.map(course => course.code);

describe("catálogo de cursos", () => {
  it("normaliza tildes, mayúsculas, eñes y espacios exteriores", () => {
    expect(normalizeCatalogText("  ÁLGEBRA  ")).toBe("algebra");
    expect(normalizeCatalogText("Ética")).toBe("etica");
    expect(normalizeCatalogText("Diseño")).toBe("diseno");
    expect(normalizeCatalogText(null)).toBe("");
  });

  it("filtra por ciclo y devuelve todos con el ciclo 'all'", () => {
    expect(codesOf(filterCatalog(sample, { cycle: 2 }))).toEqual(["1FIS02", "1HUM02"]);
    expect(filterCatalog(sample, { cycle: 3 })).toEqual([]);
    expect(filterCatalog(sample, { cycle: ALL_CYCLES })).toHaveLength(sample.length);
  });

  it("filtra por malla nueva, antigua y todas", () => {
    expect(codesOf(filterCatalog(sample, { curriculum: "nueva" }))).toEqual(["1FIS02", "1HUM02", "1IEE36"]);
    expect(codesOf(filterCatalog(sample, { curriculum: "antigua" }))).toEqual(["1MAT04", "1FIS02", "1FIS01"]);
    expect(filterCatalog(sample, { curriculum: ALL_CURRICULA })).toHaveLength(sample.length);
  });

  it("incluye los cursos 'ambas' en nueva y antigua, pero no los duplica", () => {
    for (const curriculum of ["nueva", "antigua", ALL_CURRICULA]) {
      const result = filterCatalog(sample, { curriculum });
      expect(result.filter(course => course.code === "1FIS02")).toHaveLength(1);
    }
    expect(filterCatalog(sample, { curriculum: "nueva" })).toContainEqual(sample[1]);
    expect(filterCatalog(sample, { curriculum: "antigua" })).toContainEqual(sample[1]);
  });

  it("combina malla, ciclo y búsqueda sin tildes ni mayúsculas", () => {
    expect(codesOf(filterCatalog(sample, { curriculum: "nueva", cycle: 2, query: "ETICA" }))).toEqual(["1HUM02"]);
    expect(codesOf(filterCatalog(sample, { curriculum: "nueva", cycle: 2, query: "fisica" }))).toEqual(["1FIS02"]);
    expect(codesOf(filterCatalog(sample, { curriculum: "antigua", cycle: 1, query: "ALGEBRA" }))).toEqual(["1MAT04"]);
    expect(filterCatalog(sample, { curriculum: "nueva", cycle: 4, query: "fisica" })).toEqual([]);
    expect(filterCatalog(sample, { curriculum: "antigua", cycle: 2, query: "etica" })).toEqual([]);
    expect(codesOf(filterCatalog(sample, { curriculum: ALL_CURRICULA, cycle: 2, query: "FISICA" }))).toEqual(["1FIS02"]);
  });

  it("busca por nombre ignorando tildes y mayúsculas", () => {
    expect(codesOf(filterCatalog(sample, { query: "ALGEBRA" }))).toEqual(["1MAT04"]);
    expect(codesOf(filterCatalog(sample, { query: "etica" }))).toEqual(["1HUM02"]);
    expect(codesOf(filterCatalog(sample, { query: "diseno" }))).toEqual(["1IEE36"]);
  });

  it("busca por código sin distinguir mayúsculas", () => {
    expect(codesOf(filterCatalog(sample, { query: "1fis02" }))).toEqual(["1FIS02"]);
    expect(codesOf(filterCatalog(sample, { query: "IEE36" }))).toEqual(["1IEE36"]);
  });

  it("combina ciclo y búsqueda, y devuelve [] si no hay coincidencias", () => {
    expect(codesOf(filterCatalog(sample, { cycle: 2, query: "fisica" }))).toEqual(["1FIS02"]);
    expect(filterCatalog(sample, { cycle: 1, query: "etica" })).toEqual([]);
    expect(filterCatalog(sample, { cycle: 2, query: "   " })).toHaveLength(2);
  });

  it("no modifica el catálogo original", () => {
    const snapshot = [...sample];
    const result = filterCatalog(sample, { curriculum: "antigua", cycle: 1 });

    expect(result).not.toBe(sample);
    expect(sample).toEqual(snapshot);
  });

  it("todo el catálogo real conserva sus campos y tiene un curriculum válido", () => {
    const expectedKeys = ["code", "credits", "curriculum", "cycle", "name"];

    expect(pucpCatalog).toHaveLength(86);
    for (const course of pucpCatalog) {
      expect(Object.keys(course).sort()).toEqual(expectedKeys);
      expect(typeof course.code).toBe("string");
      expect(course.code.trim()).not.toBe("");
      expect(typeof course.name).toBe("string");
      expect(course.name.trim()).not.toBe("");
      expect(Number.isFinite(course.credits)).toBe(true);
      expect(CATALOG_CYCLES).toContain(course.cycle);
      expect(VALID_CURRICULA).toContain(course.curriculum);
    }
  });

  it("el catálogo real solo contiene los ciclos 1 a 4", () => {
    const cycleCounts = Object.fromEntries(
      CATALOG_CYCLES.map(cycle => [cycle, filterCatalog(pucpCatalog, { cycle }).length]),
    );

    expect(cycleCounts).toEqual({ 1: 14, 2: 21, 3: 25, 4: 26 });
    expect(codesOf(filterCatalog(pucpCatalog, { query: "etica y ciudadania" }))).toEqual(["1HUM02"]);
  });

  it("el catálogo real respeta el reparto de mallas y no duplica cursos en 'todas'", () => {
    const all = filterCatalog(pucpCatalog, { curriculum: ALL_CURRICULA });
    const nueva = filterCatalog(pucpCatalog, { curriculum: "nueva" });
    const antigua = filterCatalog(pucpCatalog, { curriculum: "antigua" });

    expect(codesOf(all)).toHaveLength(86);
    expect(new Set(codesOf(all)).size).toBe(86);
    expect(codesOf(nueva)).toHaveLength(48);
    expect(codesOf(antigua)).toHaveLength(38);
    expect(codesOf(nueva).filter(code => codesOf(antigua).includes(code))).toEqual([]);
  });

  it("clasifica los cursos reales según su plan y la corrección documentada AUD-01", () => {
    const curriculumOf = code => pucpCatalog.find(course => course.code === code)?.curriculum;

    expect(curriculumOf("1EST24")).toBe("nueva");
    expect(curriculumOf("1EST23")).toBe("nueva");
    expect(curriculumOf("1MAT05")).toBe("antigua");
    expect(curriculumOf("1MAT56")).toBe("nueva");
    expect(curriculumOf("1FIL01")).toBe("antigua");
    expect(curriculumOf("1FIL03")).toBe("nueva");
    expect(pucpCatalog.some(course => course.curriculum === "ambas")).toBe(false);
  });
});