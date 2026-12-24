import { describe, expect, it } from "vitest";
import { APP_VIEWS, navigateFromFooter, nextAppView } from "./navigation.js";

describe("navegación entre vistas", () => {
  it("alterna de calculadora a comentarios y de regreso", () => {
    expect(nextAppView(APP_VIEWS.calculator)).toBe(APP_VIEWS.feedback);
    expect(nextAppView(nextAppView(APP_VIEWS.calculator))).toBe(APP_VIEWS.calculator);
  });

  it("vuelve a la calculadora desde la vista de comentarios", () => {
    expect(nextAppView(APP_VIEWS.feedback)).toBe(APP_VIEWS.calculator);
  });

  it("navega desde el footer a Privacidad y regresa a la calculadora", () => {
    let currentView = APP_VIEWS.calculator;
    const onNavigate = destination => { currentView = destination; };

    navigateFromFooter(onNavigate, APP_VIEWS.privacy);
    expect(currentView).toBe(APP_VIEWS.privacy);

    navigateFromFooter(onNavigate, APP_VIEWS.calculator);
    expect(currentView).toBe(APP_VIEWS.calculator);
  });
});
