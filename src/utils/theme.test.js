import { describe, expect, it, vi } from "vitest";
import {
  THEME_COLORS,
  THEME_STORAGE_KEY,
  applyTheme,
  getInitialTheme,
  getNextTheme,
  getStoredTheme,
  saveTheme,
} from "./theme.js";

function makeStorage(initialValue = null) {
  const data = new Map();
  if (initialValue !== null) data.set(THEME_STORAGE_KEY, initialValue);
  return {
    getItem: vi.fn(key => (data.has(key) ? data.get(key) : null)),
    setItem: vi.fn((key, value) => data.set(key, value)),
  };
}

function makeDocument({ existingMeta = true } = {}) {
  const classes = new Set();
  const attributes = {};
  const created = [];
  const meta = existingMeta
    ? { setAttribute: (name, value) => { attributes[name] = value; } }
    : null;
  const doc = {
    documentElement: {
      classList: {
        toggle: (name, force) => {
          if (force) classes.add(name);
          else classes.delete(name);
          return classes.has(name);
        },
        contains: name => classes.has(name),
      },
      style: {},
    },
    querySelector: vi.fn(() => meta),
    createElement: vi.fn(tag => ({
      tag,
      setAttribute: (name, value) => { attributes[name] = value; },
    })),
    head: { appendChild: vi.fn(element => created.push(element)) },
  };
  return { doc, classes, attributes, created };
}

describe("theme — persistencia y preferencia", () => {
  it("usa la clave craestup.theme sin tocar el escenario", () => {
    expect(THEME_STORAGE_KEY).toBe("craestup.theme");
    const storage = makeStorage();
    expect(saveTheme("dark", storage)).toBe(true);
    expect(storage.setItem).toHaveBeenCalledWith("craestup.theme", "dark");
  });

  it("lee solo valores válidos y tolera storage que lanza error", () => {
    expect(getStoredTheme(makeStorage("dark"))).toBe("dark");
    expect(getStoredTheme(makeStorage("light"))).toBe("light");
    expect(getStoredTheme(makeStorage("sepia"))).toBeNull();

    const broken = {
      getItem: vi.fn(() => { throw new Error("blocked"); }),
      setItem: vi.fn(() => { throw new Error("blocked"); }),
    };
    expect(getStoredTheme(broken)).toBeNull();
    expect(saveTheme("dark", broken)).toBe(false);
    expect(() => saveTheme("dark", null)).not.toThrow();
  });

  it("prioriza la preferencia guardada sobre prefers-color-scheme", () => {
    const win = { matchMedia: () => ({ matches: true }) };
    expect(getInitialTheme({ storage: makeStorage("light"), win })).toBe("light");
    expect(getInitialTheme({ storage: makeStorage("dark"), win: { matchMedia: () => ({ matches: false }) } })).toBe("dark");
  });

  it("en primera visita usa prefers-color-scheme y cae a light si no existe", () => {
    const darkWin = { matchMedia: vi.fn(() => ({ matches: true })) };
    const lightWin = { matchMedia: vi.fn(() => ({ matches: false })) };
    expect(getInitialTheme({ storage: makeStorage(), win: darkWin })).toBe("dark");
    expect(getInitialTheme({ storage: makeStorage(), win: lightWin })).toBe("light");
    expect(darkWin.matchMedia).toHaveBeenCalledWith("(prefers-color-scheme: dark)");

    expect(getInitialTheme({ storage: makeStorage(), win: {} })).toBe("light");
    expect(getInitialTheme({
      storage: makeStorage(),
      win: { matchMedia: () => { throw new Error("no media"); } },
    })).toBe("light");
  });

  it("alterna entre light y dark", () => {
    expect(getNextTheme("light")).toBe("dark");
    expect(getNextTheme("dark")).toBe("light");
    expect(getNextTheme(undefined)).toBe("dark");
  });
});

describe("theme — aplicación al documento", () => {
  it("aplica clase dark, color-scheme y actualiza el meta theme-color existente", () => {
    const { doc, classes, attributes } = makeDocument();
    expect(applyTheme("dark", doc)).toBe("dark");

    expect(classes.has("dark")).toBe(true);
    expect(doc.documentElement.style.colorScheme).toBe("dark");
    expect(attributes.content).toBe(THEME_COLORS.dark);
    expect(doc.createElement).not.toHaveBeenCalled();

    applyTheme("light", doc);
    expect(classes.has("dark")).toBe(false);
    expect(doc.documentElement.style.colorScheme).toBe("light");
    expect(attributes.content).toBe(THEME_COLORS.light);
  });

  it("crea el meta theme-color si no existe", () => {
    const { doc, created } = makeDocument({ existingMeta: false });
    applyTheme("dark", doc);
    expect(doc.createElement).toHaveBeenCalledWith("meta");
    expect(doc.head.appendChild).toHaveBeenCalledTimes(1);
    expect(created).toHaveLength(1);
  });

  it("no falla si no hay documento", () => {
    expect(() => applyTheme("dark", null)).not.toThrow();
    expect(applyTheme("dark", null)).toBe("dark");
    expect(applyTheme("raro", null)).toBe("light");
  });
});
