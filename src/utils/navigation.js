export const APP_VIEWS = {
  calculator: "calculator",
  feedback: "feedback",
  changelog: "changelog",
  privacy: "privacy",
  about: "about",
};

export function nextAppView(currentView) {
  return currentView === APP_VIEWS.feedback
    ? APP_VIEWS.calculator
    : APP_VIEWS.feedback;
}

// El Footer usa este pequeño adaptador para que sus destinos sean fáciles de probar.
export function navigateFromFooter(onNavigate, view) {
  onNavigate(view);
}
