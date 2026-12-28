import { afterEach, describe, expect, it, vi } from "vitest";
import {
  initAnalytics,
  isAnalyticsConfigured,
  isAnalyticsEnabled,
  isAnalyticsOptOut,
  isDoNotTrackEnabled,
  sanitizeEvent,
  setAnalyticsOptOut,
  track,
  trackOnce,
} from "./analytics.js";

const OPT_OUT_KEY = "craestup.analytics.optout";
const baseEnv = { PROD: true, VITE_ANALYTICS_WEBSITE_ID: "  site-123  " };

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: key => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => { data.set(key, String(value)); },
    removeItem: key => { data.delete(key); },
  };
}

function blockedStorage() {
  const fail = () => { throw new Error("storage bloqueado"); };
  return { getItem: fail, setItem: fail, removeItem: fail };
}

function fakeWindow(overrides = {}) {
  return { navigator: { doNotTrack: null }, umami: null, ...overrides };
}

function createFakeDocument() {
  const scripts = [];
  return {
    scripts,
    head: {
      appendChild: vi.fn(node => {
        scripts.push(node);
        return node;
      }),
    },
    createElement: vi.fn(tag => ({
      tagName: tag.toUpperCase(),
      attrs: {},
      setAttribute(name, value) {
        this.attrs[name] = value;
      },
    })),
    querySelector: vi.fn(() => null),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
});

describe("sanitizeEvent", () => {
  it("conserva solo las props permitidas y descarta props sensibles o extra", () => {
    expect(sanitizeEvent("view_changed", {
      view: "privacy",
      grade: 18,
      mean: 12,
      sd: 2,
      credits: 4,
      name: "Cálculo",
      message: "texto",
      contact: "a@b.c",
      history: { craest: 55 },
    })).toEqual({ event: "view_changed", props: { view: "privacy" } });

    expect(sanitizeEvent("course_added", {
      source: "catalog",
      name: "Física 1",
      grade: 15,
    })).toEqual({ event: "course_added", props: { source: "catalog" } });

    expect(sanitizeEvent("goal_simulated", {
      result: "incomplete",
      sd: 2,
      extra: { nested: true },
    })).toEqual({ event: "goal_simulated", props: { result: "incomplete" } });

    expect(sanitizeEvent("feedback_submitted", {
      category: "app_error",
      message: "se rompió",
      contact: "x@y.z",
    })).toEqual({ event: "feedback_submitted", props: { category: "app_error" } });
  });

  it("acepta eventos sin props y descarta cualquier prop recibida", () => {
    expect(sanitizeEvent("example_loaded", {})).toEqual({ event: "example_loaded", props: {} });
    expect(sanitizeEvent("example_loaded", { grade: 20, name: "x" }))
      .toEqual({ event: "example_loaded", props: {} });
    expect(sanitizeEvent("catalog_opened")).toEqual({ event: "catalog_opened", props: {} });
  });

  it("rechaza eventos desconocidos y props requeridas ausentes o inválidas", () => {
    expect(sanitizeEvent("desconocido", {})).toBeNull();
    expect(sanitizeEvent("", {})).toBeNull();
    expect(sanitizeEvent(null, {})).toBeNull();

    expect(sanitizeEvent("view_changed", {})).toBeNull();
    expect(sanitizeEvent("view_changed", { view: "admin" })).toBeNull();
    expect(sanitizeEvent("course_added", { source: "manual" })).not.toBeNull();
    expect(sanitizeEvent("course_added", { source: "otro" })).toBeNull();
    expect(sanitizeEvent("course_added", {})).toBeNull();
    expect(sanitizeEvent("course_added", { source: { toString: () => "catalog" } })).toBeNull();
    expect(sanitizeEvent("goal_simulated", { result: "feasible" })).not.toBeNull();
    expect(sanitizeEvent("goal_simulated", { result: 1 })).toBeNull();
    expect(sanitizeEvent("feedback_submitted", { category: "missing_course" })).not.toBeNull();
    expect(sanitizeEvent("feedback_submitted", { category: "otra" })).toBeNull();
  });
});

describe("configuración de analítica", () => {
  it("isAnalyticsConfigured solo mira build de producción y website ID", () => {
    const storage = memoryStorage({ [OPT_OUT_KEY]: "1" });
    const dntWin = { navigator: { doNotTrack: "1" } };

    expect(isAnalyticsConfigured()).toBe(false);
    expect(isAnalyticsConfigured({ env: { PROD: true } })).toBe(false);
    expect(isAnalyticsConfigured({
      env: { PROD: true, VITE_ANALYTICS_WEBSITE_ID: "   " },
    })).toBe(false);
    expect(isAnalyticsConfigured({
      env: { PROD: false, VITE_ANALYTICS_WEBSITE_ID: "site-123" },
    })).toBe(false);
    expect(isAnalyticsConfigured({ env: baseEnv })).toBe(true);
    // No le afectan opt-out ni Do Not Track: eso lo decide isAnalyticsEnabled.
    expect(isAnalyticsConfigured({ env: baseEnv, storage, win: dntWin })).toBe(true);
  });

  it("queda desactivada sin website ID o fuera de producción", () => {
    expect(isAnalyticsEnabled()).toBe(false);

    const storage = memoryStorage();
    const win = fakeWindow();
    expect(isAnalyticsEnabled({ env: { PROD: true }, win, storage })).toBe(false);
    expect(isAnalyticsEnabled({
      env: { PROD: false, VITE_ANALYTICS_WEBSITE_ID: "site-123" },
      win,
      storage,
    })).toBe(false);
    expect(isAnalyticsEnabled({
      env: { PROD: true, VITE_ANALYTICS_WEBSITE_ID: "   " },
      win,
      storage,
    })).toBe(false);
  });

  it("se activa con ID, producción, sin opt-out y sin Do Not Track", () => {
    const storage = memoryStorage();
    const win = fakeWindow();
    expect(isAnalyticsEnabled({ env: baseEnv, win, storage })).toBe(true);
  });
});

describe("opt-out y Do Not Track", () => {
  it("guarda y elimina la clave de opt-out", () => {
    const storage = memoryStorage();
    expect(isAnalyticsOptOut(storage)).toBe(false);

    expect(setAnalyticsOptOut(true, { storage })).toBe(true);
    expect(storage.getItem(OPT_OUT_KEY)).toBe("1");
    expect(isAnalyticsOptOut(storage)).toBe(true);

    expect(setAnalyticsOptOut(false, { storage })).toBe(true);
    expect(storage.getItem(OPT_OUT_KEY)).toBeNull();
    expect(isAnalyticsOptOut(storage)).toBe(false);
  });

  it("con opt-out activo no envía eventos a window.umami.track", () => {
    const storage = memoryStorage({ [OPT_OUT_KEY]: "1" });
    const trackSpy = vi.fn();
    const win = fakeWindow({ umami: { track: trackSpy } });

    expect(isAnalyticsEnabled({ env: baseEnv, win, storage })).toBe(false);
    expect(track("example_loaded", {}, { env: baseEnv, win, storage })).toBe(false);
    expect(trackOnce("ranking_viewed", {}, { env: baseEnv, win, storage })).toBe(false);
    expect(trackSpy).not.toHaveBeenCalled();
  });

  it("trata el almacenamiento bloqueado o ausente como opt-out y no lanza", () => {
    const blocked = blockedStorage();
    expect(isAnalyticsOptOut(blocked)).toBe(true);
    expect(isAnalyticsOptOut(null)).toBe(true);

    expect(() => setAnalyticsOptOut(true, { storage: blocked })).not.toThrow();
    expect(() => setAnalyticsOptOut(false, { storage: blocked })).not.toThrow();
    expect(setAnalyticsOptOut(false, { storage: blocked })).toBe(false);

    expect(isAnalyticsEnabled({
      env: baseEnv,
      win: fakeWindow(),
      storage: blocked,
    })).toBe(false);
  });

  it("Do Not Track desactiva las métricas", () => {
    expect(isDoNotTrackEnabled({ navigator: { doNotTrack: "1" } })).toBe(true);
    expect(isDoNotTrackEnabled({ doNotTrack: "1", navigator: {} })).toBe(true);
    expect(isDoNotTrackEnabled({ navigator: { doNotTrack: "0" } })).toBe(false);
    expect(isDoNotTrackEnabled(fakeWindow())).toBe(false);

    expect(isAnalyticsEnabled({
      env: baseEnv,
      win: { navigator: { doNotTrack: "1" } },
      storage: memoryStorage(),
    })).toBe(false);
  });
});

describe("track", () => {
  it("no lanza en Node sin window, document ni localStorage", () => {
    expect(() => initAnalytics()).not.toThrow();
    expect(initAnalytics()).toBe(false);
    expect(() => track("example_loaded", {})).not.toThrow();
    expect(track("example_loaded", {})).toBe(false);
    expect(() => track("example_loaded", {}, { env: baseEnv, storage: memoryStorage(), win: null })).not.toThrow();
    expect(track("example_loaded", {}, { env: baseEnv, storage: memoryStorage(), win: null })).toBe(false);
    expect(() => trackOnce("ranking_viewed", {})).not.toThrow();
  });

  it("envía el nombre y el payload saneado a window.umami.track", () => {
    const storage = memoryStorage();
    const trackSpy = vi.fn();
    const win = fakeWindow({ umami: { track: trackSpy } });

    expect(track("goal_simulated", {
      result: "not_feasible",
      grade: 19,
      mean: 12,
      sd: 2,
      credits: 4,
      name: "Cálculo",
      message: "privado",
      contact: "a@b.c",
      history: [],
    }, { env: baseEnv, win, storage })).toBe(true);

    expect(trackSpy).toHaveBeenCalledTimes(1);
    expect(trackSpy).toHaveBeenCalledWith("goal_simulated", { result: "not_feasible" });
  });

  it("no envía eventos inválidos ni eventos desconocidos", () => {
    const storage = memoryStorage();
    const trackSpy = vi.fn();
    const win = fakeWindow({ umami: { track: trackSpy } });
    const options = { env: baseEnv, win, storage };

    expect(track("desconocido", {}, options)).toBe(false);
    expect(track("view_changed", { view: "no-existe" }, options)).toBe(false);
    expect(track("course_added", {}, options)).toBe(false);
    expect(track("feedback_submitted", { category: "missing_course", message: "hola" }, options)).toBe(true);

    expect(trackSpy).toHaveBeenCalledTimes(1);
    expect(trackSpy).toHaveBeenCalledWith("feedback_submitted", { category: "missing_course" });
  });
});

describe("trackOnce", () => {
  it("envía una sola vez por carga y no marca eventos inválidos o deshabilitados", async () => {
    vi.resetModules();
    const fresh = await import("./analytics.js");
    const trackSpy = vi.fn();
    const win = fakeWindow({ umami: { track: trackSpy } });
    const disabledStorage = memoryStorage({ [OPT_OUT_KEY]: "1" });
    const enabledStorage = memoryStorage();

    // Deshabilitado: no envía ni marca como visto.
    expect(fresh.trackOnce("ranking_viewed", {}, { env: baseEnv, win, storage: disabledStorage })).toBe(false);
    expect(trackSpy).not.toHaveBeenCalled();

    // Inválido: no envía ni marca.
    expect(fresh.trackOnce("view_changed", { view: "otra" }, { env: baseEnv, win, storage: enabledStorage })).toBe(false);

    expect(fresh.trackOnce("ranking_viewed", {}, { env: baseEnv, win, storage: enabledStorage })).toBe(true);
    expect(fresh.trackOnce("ranking_viewed", {}, { env: baseEnv, win, storage: enabledStorage })).toBe(false);
    expect(fresh.trackOnce("view_changed", { view: "about" }, { env: baseEnv, win, storage: enabledStorage })).toBe(true);

    expect(trackSpy).toHaveBeenCalledTimes(2);
    expect(trackSpy).toHaveBeenNthCalledWith(1, "ranking_viewed", {});
    expect(trackSpy).toHaveBeenNthCalledWith(2, "view_changed", { view: "about" });
  });
});

describe("initAnalytics", () => {
  it("no inyecta nada si la analítica está deshabilitada", async () => {
    vi.resetModules();
    const { initAnalytics: init } = await import("./analytics.js");
    const doc = createFakeDocument();

    expect(init({
      env: { PROD: true, VITE_ANALYTICS_WEBSITE_ID: "" },
      win: fakeWindow(),
      doc,
      storage: memoryStorage(),
    })).toBe(false);
    expect(doc.createElement).not.toHaveBeenCalled();
    expect(doc.scripts).toHaveLength(0);
  });

  it("inyecta el script una sola vez con los atributos esperados", async () => {
    vi.resetModules();
    const { initAnalytics: init } = await import("./analytics.js");
    const doc = createFakeDocument();
    const options = {
      env: baseEnv,
      win: fakeWindow(),
      doc,
      storage: memoryStorage(),
    };

    expect(init(options)).toBe(true);
    expect(doc.scripts).toHaveLength(1);
    const script = doc.scripts[0];
    expect(script.async).toBe(true);
    expect(script.src).toBe("https://cloud.umami.is/script.js");
    expect(script.attrs["data-website-id"]).toBe("site-123");
    expect(script.attrs["data-do-not-track"]).toBe("true");

    // Idempotente: una segunda llamada no duplica el script.
    expect(init(options)).toBe(true);
    expect(doc.scripts).toHaveLength(1);
  });

  it("encola eventos hasta onload y los envía cuando umami está disponible", async () => {
    vi.resetModules();
    const { initAnalytics: init, track: freshTrack } = await import("./analytics.js");
    const doc = createFakeDocument();
    const win = fakeWindow();
    const options = {
      env: baseEnv,
      win,
      doc,
      storage: memoryStorage(),
    };

    expect(init(options)).toBe(true);
    expect(freshTrack("goal_simulated", { result: "feasible", grade: 19 }, options)).toBe(true);
    expect(freshTrack("unknown_event", {}, options)).toBe(false);

    const trackSpy = vi.fn();
    win.umami = { track: trackSpy };
    expect(trackSpy).not.toHaveBeenCalled();

    doc.scripts[0].onload();
    expect(trackSpy).toHaveBeenCalledTimes(1);
    expect(trackSpy).toHaveBeenCalledWith("goal_simulated", { result: "feasible" });
  });

  it("limita la cola a 20 eventos y descarta la cola si el script falla", async () => {
    vi.resetModules();
    const { initAnalytics: init, track: freshTrack } = await import("./analytics.js");
    const doc = createFakeDocument();
    const win = fakeWindow();
    const options = {
      env: baseEnv,
      win,
      doc,
      storage: memoryStorage(),
    };

    expect(init(options)).toBe(true);
    for (let index = 0; index < 25; index++) {
      freshTrack("example_loaded", {}, options);
    }

    const trackSpy = vi.fn();
    win.umami = { track: trackSpy };
    doc.scripts[0].onerror();
    expect(trackSpy).not.toHaveBeenCalled();
    expect(init(options)).toBe(false);
    expect(doc.scripts).toHaveLength(1);
  });

  it("respeta el máximo de 20 en cola antes de onload", async () => {
    vi.resetModules();
    const { initAnalytics: init, track: freshTrack } = await import("./analytics.js");
    const doc = createFakeDocument();
    const win = fakeWindow();
    const options = {
      env: baseEnv,
      win,
      doc,
      storage: memoryStorage(),
    };

    init(options);
    for (let index = 0; index < 25; index++) {
      freshTrack("example_loaded", {}, options);
    }
    const trackSpy = vi.fn();
    win.umami = { track: trackSpy };
    doc.scripts[0].onload();
    expect(trackSpy).toHaveBeenCalledTimes(20);
  });

  it("no envía la cola si se activa el opt-out antes de onload", async () => {
    vi.resetModules();
    const { initAnalytics: init, setAnalyticsOptOut: setOptOut, track: freshTrack } = await import("./analytics.js");
    const doc = createFakeDocument();
    const win = fakeWindow();
    const storage = memoryStorage();
    const options = { env: baseEnv, win, doc, storage };

    expect(init(options)).toBe(true);
    expect(freshTrack("example_loaded", {}, options)).toBe(true);

    expect(setOptOut(true, { storage })).toBe(true);
    const trackSpy = vi.fn();
    win.umami = { track: trackSpy };
    doc.scripts[0].onload();

    expect(trackSpy).not.toHaveBeenCalled();
  });

  it("flushPending revalida la config al disparar onload y vacía la cola si hubo opt-out", async () => {
    vi.resetModules();
    const { initAnalytics: init, track: freshTrack } = await import("./analytics.js");
    const doc = createFakeDocument();
    const win = fakeWindow();
    const storage = memoryStorage();
    const options = { env: baseEnv, win, doc, storage };

    expect(init(options)).toBe(true);
    expect(freshTrack("example_loaded", {}, options)).toBe(true);

    // Opt-out simulado desde otra pestaña/escritura directa, sin pasar por setAnalyticsOptOut.
    storage.setItem(OPT_OUT_KEY, "1");
    const trackSpy = vi.fn();
    win.umami = { track: trackSpy };
    doc.scripts[0].onload();
    expect(trackSpy).not.toHaveBeenCalled();

    // La cola quedó vacía: aunque se reactive, no se envía el evento viejo.
    storage.removeItem(OPT_OUT_KEY);
    expect(init(options)).toBe(true);
    expect(trackSpy).not.toHaveBeenCalled();
  });

  it("reactivar el opt-out vuelve a inyectar el script si aún no estaba cargado", async () => {
    vi.resetModules();
    const { initAnalytics: init, setAnalyticsOptOut: setOptOut } = await import("./analytics.js");
    const doc = createFakeDocument();
    const win = fakeWindow();
    const storage = memoryStorage({ [OPT_OUT_KEY]: "1" });
    const options = { env: baseEnv, win, doc, storage };

    expect(init(options)).toBe(false);
    expect(doc.scripts).toHaveLength(0);

    expect(setOptOut(false, options)).toBe(true);
    expect(storage.getItem(OPT_OUT_KEY)).toBeNull();
    expect(doc.scripts).toHaveLength(1);
    expect(doc.scripts[0].src).toBe("https://cloud.umami.is/script.js");
  });

  it("si appendChild lanza no deja el estado atascado y permite reintentar", async () => {
    vi.resetModules();
    const { initAnalytics: init } = await import("./analytics.js");
    const doc = createFakeDocument();
    const appendChild = doc.head.appendChild;
    doc.head.appendChild = vi.fn(() => {
      throw new Error("DOM bloqueado");
    });
    const options = { env: baseEnv, win: fakeWindow(), doc, storage: memoryStorage() };

    expect(() => init(options)).not.toThrow();
    expect(init(options)).toBe(false);

    doc.head.appendChild = appendChild;
    expect(init(options)).toBe(true);
    expect(doc.scripts).toHaveLength(1);
  });

  it("si encuentra un script existente ya cargado con umami disponible libera la cola", async () => {
    vi.resetModules();
    const { initAnalytics: init, track: freshTrack } = await import("./analytics.js");
    const existing = {
      tagName: "SCRIPT",
      attrs: {},
      setAttribute(name, value) { this.attrs[name] = value; },
    };
    const doc = createFakeDocument();
    doc.querySelector = vi.fn(() => existing);
    const win = fakeWindow();
    const options = { env: baseEnv, win, doc, storage: memoryStorage() };

    // Script ya presente sin umami: queda cargando y los eventos se encolan.
    expect(init(options)).toBe(true);
    expect(doc.scripts).toHaveLength(0);
    expect(freshTrack("example_loaded", {}, options)).toBe(true);

    // Umami ya está disponible: la siguiente llamada marca cargado y libera la cola.
    const trackSpy = vi.fn();
    win.umami = { track: trackSpy };
    expect(init(options)).toBe(true);
    expect(trackSpy).toHaveBeenCalledTimes(1);
    expect(trackSpy).toHaveBeenCalledWith("example_loaded", {});
  });
});
