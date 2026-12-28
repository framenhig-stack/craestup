import { describe, expect, it } from "vitest";
import courseStats from "../data/courseStats.json";
import { COURSE_STATS_TERM, findCourseStats } from "./courseStats.js";

describe("estadísticas referenciales de cursos", () => {
  it("declara el ciclo 2026-2 y contiene 70 cursos con códigos únicos y valores válidos", () => {
    expect(COURSE_STATS_TERM).toBe("2026-2");
    expect(courseStats.courses).toHaveLength(70);

    const codes = courseStats.courses.map(course => course.code);
    expect(new Set(codes).size).toBe(codes.length);

    for (const course of courseStats.courses) {
      expect(course.mean).toBeGreaterThanOrEqual(0);
      expect(course.mean).toBeLessThanOrEqual(20);
      expect(course.sd).toBeGreaterThan(0);
    }
  });

  it("encuentra las estadísticas por código sin distinguir mayúsculas ni espacios", () => {
    expect(findCourseStats("1FIS01")).toEqual({ mean: 11.9846, sd: 4.0162, term: "2026-2" });
    expect(findCourseStats(" 1fis01 ")).toEqual({ mean: 11.9846, sd: 4.0162, term: "2026-2" });
  });

  it("devuelve null para códigos desconocidos o entradas no textuales", () => {
    expect(findCourseStats("NO-EXISTE")).toBeNull();
    expect(findCourseStats("")).toBeNull();
    expect(findCourseStats(null)).toBeNull();
    expect(findCourseStats(undefined)).toBeNull();
  });

  it("devuelve una copia y no expone el objeto interno", () => {
    const first = findCourseStats("1FIS01");
    first.mean = 99;
    expect(findCourseStats("1FIS01").mean).toBe(11.9846);
  });
});
