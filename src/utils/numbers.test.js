import { describe, expect, it } from "vitest";
import { parseDecimal } from "./numbers.js";

describe("parseDecimal", () => {
  it("acepta punto y coma decimal", () => {
    expect(parseDecimal("14.5")).toEqual({ validText: true, number: 14.5 });
    expect(parseDecimal("14,5")).toEqual({ validText: true, number: 14.5 });
    expect(parseDecimal("0")).toEqual({ validText: true, number: 0 });
  });

  it("trata texto vacío como ausencia válida", () => {
    expect(parseDecimal("")).toEqual({ validText: true, number: null });
    expect(parseDecimal("   ")).toEqual({ validText: true, number: null });
  });

  it("rechaza texto no numérico", () => {
    expect(parseDecimal("abc")).toEqual({ validText: false, number: null });
    expect(parseDecimal("12..3")).toEqual({ validText: false, number: null });
  });
});
