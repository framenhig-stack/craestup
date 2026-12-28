import { beforeEach, describe, expect, it, vi } from "vitest";

const hookHarness = vi.hoisted(() => ({ states: [], cursor: 0 }));

vi.mock("react", async importOriginal => {
  const actual = await importOriginal();
  return {
    ...actual,
    useState(initialValue) {
      const index = hookHarness.cursor++;
      if (index >= hookHarness.states.length) {
        hookHarness.states[index] = typeof initialValue === "function" ? initialValue() : initialValue;
      }
      const setState = nextValue => {
        const currentValue = hookHarness.states[index];
        hookHarness.states[index] = typeof nextValue === "function" ? nextValue(currentValue) : nextValue;
      };
      return [hookHarness.states[index], setState];
    },
    useId: () => "test-id",
  };
});

import HowItWorks from "./HowItWorks.jsx";

function renderComponent(Component, props) {
  hookHarness.cursor = 0;
  return Component(props);
}

function elementsIn(node) {
  if (Array.isArray(node)) return node.flatMap(elementsIn);
  if (!node || typeof node !== "object" || !node.props) return [];
  return [node, ...elementsIn(node.props.children)];
}

const PANEL_ID = "test-id-how-panel";

beforeEach(() => {
  hookHarness.states = [];
  hookHarness.cursor = 0;
});

describe("HowItWorks — apertura desde el header", () => {
  it("expone id estable para desplazar y enfocar la sección", () => {
    const tree = renderComponent(HowItWorks, { hasCourses: true, openSignal: 0 });
    const section = elementsIn(tree).find(element => element.type === "section");
    const toggle = elementsIn(tree).find(element => element.props.id === "how-it-works-toggle");
    expect(section.props.id).toBe("how-it-works");
    expect(toggle).toBeDefined();
  });

  it("se abre al cambiar openSignal estando colapsado", () => {
    const props = { hasCourses: true };
    let tree = renderComponent(HowItWorks, { ...props, openSignal: 0 });
    let toggle = elementsIn(tree).find(element => element.props.id === "how-it-works-toggle");
    expect(toggle.props["aria-expanded"]).toBe(false);
    expect(elementsIn(tree).find(element => element.props.id === PANEL_ID).props["aria-hidden"]).toBe(true);

    tree = renderComponent(HowItWorks, { ...props, openSignal: 1 });
    tree = renderComponent(HowItWorks, { ...props, openSignal: 1 });
    toggle = elementsIn(tree).find(element => element.props.id === "how-it-works-toggle");
    expect(toggle.props["aria-expanded"]).toBe(true);
    expect(elementsIn(tree).find(element => element.props.id === PANEL_ID).props["aria-hidden"]).toBe(false);
  });

  it("no vuelve a abrirse si el usuario la colapsa y openSignal no cambia", () => {
    const props = { hasCourses: true };
    let tree = renderComponent(HowItWorks, { ...props, openSignal: 0 });
    tree = renderComponent(HowItWorks, { ...props, openSignal: 1 });
    tree = renderComponent(HowItWorks, { ...props, openSignal: 1 });
    let toggle = elementsIn(tree).find(element => element.props.id === "how-it-works-toggle");
    expect(toggle.props["aria-expanded"]).toBe(true);

    toggle.props.onClick();
    tree = renderComponent(HowItWorks, { ...props, openSignal: 1 });
    toggle = elementsIn(tree).find(element => element.props.id === "how-it-works-toggle");
    expect(toggle.props["aria-expanded"]).toBe(false);
  });
});
