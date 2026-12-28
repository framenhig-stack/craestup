// Gestión del tema claro/oscuro de CraestUp.
// La clave y los colores deben coincidir con el script inline de index.html (evita FOUC).

export const THEME_STORAGE_KEY = "craestup.theme";

export const THEME_COLORS = {
  light: "#F4F5FA",
  dark: "#0B1020",
};

function normalizeTheme(value) {
  return value === "dark" || value === "light" ? value : null;
}

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function resolveStorage(storage) {
  return storage === undefined ? defaultStorage() : storage;
}

function resolveDocument(doc) {
  return doc === undefined ? globalThis.document : doc;
}

/** Devuelve "light" | "dark" guardado, o null si no hay preferencia válida. */
export function getStoredTheme(storage) {
  try {
    const store = resolveStorage(storage);
    if (!store) return null;
    return normalizeTheme(store.getItem(THEME_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Guarda la preferencia. Devuelve false si localStorage no está disponible. */
export function saveTheme(theme, storage) {
  try {
    const value = normalizeTheme(theme);
    if (!value) return false;
    const store = resolveStorage(storage);
    if (!store) return false;
    store.setItem(THEME_STORAGE_KEY, value);
    return true;
  } catch {
    return false;
  }
}

function getSystemTheme(win) {
  try {
    const target = win === undefined ? globalThis.window : win;
    if (!target?.matchMedia) return "light";
    return target.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

/** Preferencia guardada o, en primera visita, la del sistema operativo. */
export function getInitialTheme({ storage, win } = {}) {
  return getStoredTheme(storage) ?? getSystemTheme(win);
}

export function getNextTheme(theme) {
  return normalizeTheme(theme) === "dark" ? "light" : "dark";
}

/**
 * Aplica el tema al documento: clase `dark` en <html>, `color-scheme` para
 * controles nativos y <meta name="theme-color">. Tolera documentos incompletos.
 */
export function applyTheme(theme, doc) {
  const value = normalizeTheme(theme) ?? "light";
  try {
    const target = resolveDocument(doc);
    if (!target) return value;
    const root = target.documentElement;
    root?.classList?.toggle("dark", value === "dark");
    if (root?.style) root.style.colorScheme = value;

    const meta = target.querySelector?.('meta[name="theme-color"]');
    if (meta?.setAttribute) {
      meta.setAttribute("content", THEME_COLORS[value]);
    } else if (target.createElement && target.head?.appendChild) {
      const created = target.createElement("meta");
      created.setAttribute("name", "theme-color");
      created.setAttribute("content", THEME_COLORS[value]);
      target.head.appendChild(created);
    }
  } catch {
    // Sin DOM (tests Node) o con APIs bloqueadas: el tema en React sigue funcionando.
  }
  return value;
}
