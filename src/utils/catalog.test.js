import { describe, expect, it } from "vitest";
import pucpCatalog from "../data/pucpCatalog.json";
import { ALL_ELECTIVE_GROUPS, ELECTIVE_GROUPS, electiveGroupOf } from "../data/electiveGroups.js";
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

    expect(pucpCatalog).toHaveLength(129);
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

    expect(cycleCounts).toEqual({ 1: 16, 2: 30, 3: 42, 4: 41 });
    expect(codesOf(filterCatalog(pucpCatalog, { query: "etica y ciudadania" }))).toEqual(["1HUM02"]);
  });

  it("el catálogo real respeta el reparto de mallas y no duplica cursos en 'todas'", () => {
    const all = filterCatalog(pucpCatalog, { curriculum: ALL_CURRICULA });
    const nueva = filterCatalog(pucpCatalog, { curriculum: "nueva" });
    const antigua = filterCatalog(pucpCatalog, { curriculum: "antigua" });

    expect(codesOf(all)).toHaveLength(129);
    expect(new Set(codesOf(all)).size).toBe(129);
    expect(codesOf(nueva)).toHaveLength(48);
    expect(codesOf(antigua)).toHaveLength(81);
    expect(codesOf(nueva).filter(code => codesOf(antigua).includes(code))).toEqual([]);
  });

  it("incluye los electivos de religión verificados de la malla antigua sin duplicar los existentes", () => {
    const electives = [
      { code: "1CDR01", name: "Cultura y cristianismo" },
      { code: "CDR121", name: "Ciencia, ética y cristianismo" },
      { code: "1TEO01", name: "Ser humano y cristianismo en el siglo XXI" },
      { code: "1TEO02", name: "Fe en diálogo con el mundo contemporáneo" },
      { code: "1TEO03", name: "Revelación de Dios en la historia" },
      { code: "1TEO04", name: "Electivo de teología y religión" },
      { code: "CDR123", name: "Pensamiento cristiano y realidad social" },
      { code: "TEO111", name: "Teología 1" },
    ];

    const codes = codesOf(pucpCatalog);
    for (const { code, name } of electives) {
      const matches = pucpCatalog.filter(course => course.code === code);
      expect(matches).toHaveLength(1);
      expect(matches[0]).toMatchObject({
        name,
        credits: 3.5,
        cycle: 4,
        curriculum: "antigua",
      });
    }
    expect(new Set(codes).size).toBe(129);
  });

  it("incluye los electivos de humanidades 1 y 2 de la malla antigua sin duplicar los existentes", () => {
    const eh1 = [
      { code: "1EGC01", name: "Curso de tema libre 1" },
      { code: "1EGC02", name: "Curso de tema libre 2" },
      { code: "1HIS02", name: "Historia de la ciencia" },
      { code: "1HIS03", name: "Historia contemporánea" },
      { code: "1HUM02", name: "Ética y ciudadanía" },
      { code: "1PSI02", name: "Motivación y liderazgo" },
      { code: "1PSI03", name: "Desarrollo de habilidades personales" },
      { code: "1HUM03", name: "Electivo de humanidades 1" },
    ];
    const eh2 = [
      { code: "1EGC03", name: "Curso de tema libre 3" },
      { code: "1EGC04", name: "Curso de tema libre 4" },
      { code: "1ANT01", name: "Antropología urbana" },
      { code: "1ARQ11", name: "Tecnología prehispánica" },
      { code: "1LIT16", name: "Literatura" },
      { code: "1PSI04", name: "Psicología" },
      { code: "1SOC01", name: "Sociología" },
      { code: "CCO103", name: "Taller de teatro" },
      { code: "1HUM04", name: "Electivo de humanidades 2" },
    ];

    for (const [group, cycle, credits] of [[eh1, 2, 2], [eh2, 3, 3]]) {
      for (const { code, name } of group) {
        const matches = pucpCatalog.filter(course => course.code === code);
        expect(matches).toHaveLength(1);
        expect(matches[0]).toMatchObject({ name, credits, cycle, curriculum: "antigua" });
      }
    }
  });

  it("filtra por grupo de electivos EH1, EH2 y religión sin duplicar cursos", () => {
    const expected = {
      eh1: ["1EGC01", "1EGC02", "1HIS02", "1HIS03", "1HUM02", "1PSI02", "1PSI03", "1HUM03"],
      eh2: ["1EGC03", "1EGC04", "1ANT01", "1ARQ11", "1LIT16", "1PSI04", "1SOC01", "CCO103", "1HUM04"],
      religion: ["1CDR01", "CDR121", "1TEO04", "1TEO02", "CDR123", "1TEO03", "1TEO01", "TEO111"],
    };

    expect(ELECTIVE_GROUPS.map(option => option.value)).toEqual([
      ALL_ELECTIVE_GROUPS, "eh1", "eh2", "religion",
    ]);

    for (const [group, codes] of Object.entries(expected)) {
      const result = filterCatalog(pucpCatalog, { group });
      expect(codesOf(result)).toHaveLength(codes.length);
      expect(new Set(codesOf(result)).size).toBe(codes.length);
      expect(new Set(codesOf(result))).toEqual(new Set(codes));
      expect(result.every(course => course.curriculum === "antigua")).toBe(true);
    }

    expect(codesOf(filterCatalog(pucpCatalog, { group: ALL_ELECTIVE_GROUPS }))).toHaveLength(129);
    expect(electiveGroupOf("1MAT04")).toBeNull();
    expect(electiveGroupOf("1HUM02")).toBe("eh1");
    expect(electiveGroupOf("CDR121")).toBe("religion");
  });

  it("combina grupo, malla, ciclo y búsqueda sin tildes", () => {
    expect(codesOf(filterCatalog(pucpCatalog, { group: "eh1", curriculum: "antigua", cycle: 2, query: "HISTORIA" })))
      .toEqual(["1HIS02", "1HIS03"]);
    expect(codesOf(filterCatalog(pucpCatalog, { group: "eh2", cycle: 3, query: "sociologia" })))
      .toEqual(["1SOC01"]);
    expect(new Set(codesOf(filterCatalog(pucpCatalog, { group: "religion", query: "Cristianismo" }))))
      .toEqual(new Set(["1CDR01", "CDR121", "1TEO01"]));
    expect(filterCatalog(pucpCatalog, { group: "eh1", curriculum: "nueva" })).toEqual([]);
    expect(filterCatalog(pucpCatalog, { group: "religion", cycle: 2 })).toEqual([]);
    expect(filterCatalog(pucpCatalog, { group: "eh2", query: "algebra" })).toEqual([]);
  });

  it("incluye los 24 cursos EEGGCC recuperados de las estadísticas 2026-2 en la malla antigua", () => {
    const recovered = [
      "1QUI06", "1QUI09", "1QUI08", "1QUI50", "IEE148", "1IEE08", "1IAS04", "1IAS03",
      "1MAT10", "1ECH42", "MEC146", "1IND63", "1IND64", "1IEE05", "1MIN02", "1TEL01",
      "1ING03", "1QUI13", "1QUI39", "1IAS02", "1ING16", "1IAS01", "1QUI03", "1QUI04",
    ];
    const byCode = code => pucpCatalog.find(course => course.code === code);

    for (const code of recovered) {
      const matches = pucpCatalog.filter(course => course.code === code);
      expect(matches).toHaveLength(1);
      expect(matches[0].curriculum).toBe("antigua");
    }

    // Créditos confirmados por el equipo del proyecto: ambos son 3.
    expect(byCode("1IND63")).toMatchObject({ name: "Seguridad y ergonomía", credits: 3, cycle: 3, curriculum: "antigua" });
    expect(byCode("1IND64")).toMatchObject({ name: "Mecánica para ingenieros", credits: 3, cycle: 3, curriculum: "antigua" });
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