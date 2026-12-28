// Controla que el anuncio de novedades de cada versión se muestre una sola vez.
export const RELEASE_NOTICE_KEY = "craestup.whatsNew.v1.3.0";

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

/** Devuelve true si el usuario ya cerró o vio el anuncio de esta versión. */
export function hasSeenReleaseNotice(storage) {
  try {
    const store = resolveStorage(storage);
    if (!store) return true;
    return store.getItem(RELEASE_NOTICE_KEY) === "1";
  } catch {
    return true;
  }
}

/** Marca el anuncio como visto para que no vuelva a mostrarse. */
export function markReleaseNoticeSeen(storage) {
  try {
    const store = resolveStorage(storage);
    if (!store) return false;
    store.setItem(RELEASE_NOTICE_KEY, "1");
    return true;
  } catch {
    return false;
  }
}
