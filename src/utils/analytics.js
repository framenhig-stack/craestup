// Analítica anónima opcional con Umami Cloud.
// Solo se activa en producción con un website ID configurado y sin opt-out ni Do Not Track.
// Todo acceso a window/document/localStorage está protegido para poder ejecutarse en tests Node.

const SCRIPT_URL = "https://cloud.umami.is/script.js";
const OPT_OUT_KEY = "craestup.analytics.optout";
const MAX_PENDING_EVENTS = 20;

// Allowlist estricta: cada evento solo admite las props declaradas aquí.
// Cualquier otra prop (notas, promedios, nombres, mensajes, historial, etc.) se descarta.
const EVENT_SCHEMAS = {
  view_changed: { view: ["calculator", "feedback", "changelog", "privacy", "about"] },
  example_loaded: {},
  catalog_opened: {},
  course_added: { source: ["catalog", "manual"] },
  history_enabled: {},
  course_completed: {},
  scenario_calculable: {},
  goal_simulated: { result: ["feasible", "not_feasible", "incomplete"] },
  ranking_viewed: {},
  feedback_opened: {},
  feedback_submitted: { category: ["missing_course", "app_error", "improvement"] },
};

// Estado por carga de página.
let scriptState = "idle"; // "idle" | "loading" | "loaded" | "failed"
let pendingEvents = [];
const onceEvents = new Set();

function resolveWindow(win) {
  if (win !== undefined) return win;
  try {
    return typeof window !== "undefined" ? window : null;
  } catch {
    return null;
  }
}

function resolveDocument(doc) {
  if (doc !== undefined) return doc;
  try {
    return typeof document !== "undefined" ? document : null;
  } catch {
    return null;
  }
}

function resolveStorage(storage) {
  if (storage !== undefined) return storage;
  try {
    return typeof globalThis !== "undefined" && "localStorage" in globalThis
      ? globalThis.localStorage
      : null;
  } catch {
    return null;
  }
}

function readEnv(env) {
  let source;
  try {
    source = env === undefined ? import.meta.env : env;
  } catch {
    source = null;
  }
  const rawId = source?.VITE_ANALYTICS_WEBSITE_ID;
  const websiteId = typeof rawId === "string" ? rawId.trim() : "";
  return { websiteId, isProd: Boolean(source?.PROD) };
}

/** Indica si el navegador envía la señal Do Not Track. */
export function isDoNotTrackEnabled(win) {
  try {
    const target = win === undefined ? resolveWindow() : win;
    if (!target) return false;
    return target.navigator?.doNotTrack === "1" || target.doNotTrack === "1";
  } catch {
    return false;
  }
}

/**
 * Devuelve true si el usuario pidió opt-out o si el almacenamiento está bloqueado/ausente.
 * Se trata el almacenamiento no disponible como opt-out por privacidad.
 */
export function isAnalyticsOptOut(storage) {
  try {
    const store = resolveStorage(storage);
    if (!store) return true;
    return store.getItem(OPT_OUT_KEY) === "1";
  } catch {
    return true;
  }
}

/** Valida y limpia un evento según la allowlist. Devuelve null si no es válido. */
export function sanitizeEvent(event, props) {
  if (typeof event !== "string" || !Object.prototype.hasOwnProperty.call(EVENT_SCHEMAS, event)) {
    return null;
  }
  const schema = EVENT_SCHEMAS[event];
  const sanitized = {};
  const hasProps = props !== null && typeof props === "object";

  for (const [prop, allowedValues] of Object.entries(schema)) {
    const value = hasProps ? props[prop] : undefined;
    if (!allowedValues.includes(value)) return null;
    sanitized[prop] = value;
  }

  // Solo se copian las props declaradas en el esquema; el resto se descarta.
  return { event, props: sanitized };
}

/** True solo si hay build de producción y website ID; no mira opt-out ni DNT. */
export function isAnalyticsConfigured(options = {}) {
  try {
    const { websiteId, isProd } = readEnv(options?.env);
    return isProd && websiteId !== "";
  } catch {
    return false;
  }
}

/** Indica si hay analítica activa en este entorno y navegador. */
export function isAnalyticsEnabled(options = {}) {
  try {
    if (!isAnalyticsConfigured(options)) return false;
    if (isDoNotTrackEnabled(options?.win)) return false;
    if (isAnalyticsOptOut(options?.storage)) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Guarda o elimina la preferencia de opt-out. Al reactivar intenta cargar el script.
 * Nunca lanza si el almacenamiento falla.
 */
export function setAnalyticsOptOut(optOut, options = {}) {
  if (optOut) pendingEvents = [];
  const store = resolveStorage(options?.storage);
  try {
    if (!store) return false;
    if (optOut) store.setItem(OPT_OUT_KEY, "1");
    else store.removeItem(OPT_OUT_KEY);
  } catch {
    return false;
  }
  if (!optOut) initAnalytics(options);
  return true;
}

function flushPending(win, options) {
  if (pendingEvents.length === 0) return;
  // Revalidamos antes de enviar: el opt-out o DNT pueden haber cambiado mientras cargaba el script.
  if (!isAnalyticsEnabled(options)) {
    pendingEvents = [];
    return;
  }
  const umami = win?.umami;
  if (!umami || typeof umami.track !== "function") return;
  const queued = pendingEvents;
  pendingEvents = [];
  for (const item of queued) {
    try {
      umami.track(item.event, item.props);
    } catch {
      // Un fallo del script externo nunca debe romper la app.
    }
  }
}

function attachScriptHandlers(script, win, options) {
  script.onload = () => {
    scriptState = "loaded";
    flushPending(win, options);
  };
  script.onerror = () => {
    scriptState = "failed";
    pendingEvents = [];
  };
}

/**
 * Inyecta el script de Umami si la analítica está habilitada. Idempotente.
 * Devuelve true si el script está cargado o en carga, false en caso contrario.
 */
export function initAnalytics(options = {}) {
  try {
    if (!isAnalyticsEnabled(options)) return false;
    const doc = resolveDocument(options?.doc);
    const win = resolveWindow(options?.win);
    if (!doc || !win) return false;

    if (scriptState === "loaded") {
      flushPending(win, options);
      return true;
    }

    const existing = typeof doc.querySelector === "function"
      ? doc.querySelector(`script[src="${SCRIPT_URL}"]`)
      : null;

    // Si el script ya estaba en el DOM y Umami ya expone track, se considera cargado y se libera la cola.
    if (existing && win.umami && typeof win.umami.track === "function") {
      scriptState = "loaded";
      flushPending(win, options);
      return true;
    }

    if (scriptState === "loading") return true;
    if (scriptState === "failed") return false;

    const { websiteId } = readEnv(options?.env);

    if (existing) {
      scriptState = "loading";
      attachScriptHandlers(existing, win, options);
      return true;
    }

    if (!doc.head || typeof doc.createElement !== "function") return false;

    const script = doc.createElement("script");
    script.async = true;
    script.src = SCRIPT_URL;
    if (typeof script.setAttribute === "function") {
      script.setAttribute("data-website-id", websiteId);
      script.setAttribute("data-do-not-track", "true");
    }

    scriptState = "loading";
    attachScriptHandlers(script, win, options);
    try {
      doc.head.appendChild(script);
    } catch {
      // Si la inserción falla, permitimos reintentar en una próxima llamada.
      if (scriptState === "loading") scriptState = "idle";
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Envía un evento permitido. Si el script aún carga, lo deja en una cola corta (máx. 20).
 * No lanza nunca: devuelve true si se envió o quedó en cola.
 */
export function track(event, props, options = {}) {
  try {
    const sanitized = sanitizeEvent(event, props);
    if (!sanitized) return false;
    if (!isAnalyticsEnabled(options)) return false;

    const win = resolveWindow(options?.win);
    if (!win) return false;

    const umami = win.umami;
    if (umami && typeof umami.track === "function") {
      umami.track(sanitized.event, sanitized.props);
      return true;
    }

    if (scriptState === "failed" || scriptState === "loaded") return false;

    if (!initAnalytics(options)) return false;
    if (pendingEvents.length >= MAX_PENDING_EVENTS) return false;
    pendingEvents.push(sanitized);
    return true;
  } catch {
    return false;
  }
}

/** Envía un evento una sola vez por carga de página. */
export function trackOnce(event, props, options = {}) {
  try {
    const sanitized = sanitizeEvent(event, props);
    if (!sanitized) return false;
    if (!isAnalyticsEnabled(options)) return false;
    if (onceEvents.has(sanitized.event)) return false;
    if (!track(sanitized.event, sanitized.props, options)) return false;
    onceEvents.add(sanitized.event);
    return true;
  } catch {
    return false;
  }
}
