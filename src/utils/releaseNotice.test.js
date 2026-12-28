import { describe, expect, it } from "vitest";
import {
  RELEASE_NOTICE_KEY,
  hasSeenReleaseNotice,
  markReleaseNoticeSeen,
} from "./releaseNotice.js";

function createMemoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
  };
}

describe("releaseNotice", () => {
  it("muestra el anuncio la primera vez cuando la clave no existe", () => {
    const storage = createMemoryStorage();
    expect(hasSeenReleaseNotice(storage)).toBe(false);
  });

  it("lo oculta después de marcarlo como visto", () => {
    const storage = createMemoryStorage();
    expect(markReleaseNoticeSeen(storage)).toBe(true);
    expect(storage.getItem(RELEASE_NOTICE_KEY)).toBe("1");
    expect(hasSeenReleaseNotice(storage)).toBe(true);
  });

  it("tolera errores de localStorage sin lanzar excepciones", () => {
    const brokenStorage = {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("blocked");
      },
    };
    expect(hasSeenReleaseNotice(brokenStorage)).toBe(true);
    expect(markReleaseNoticeSeen(brokenStorage)).toBe(false);
  });
});
