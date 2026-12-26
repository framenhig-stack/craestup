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
import StepBadge from "./StepBadge.jsx";

function renderComponent(Component, props) {
  hookHarness.cursor = 0;
  return Component(props);
}

function elementsIn(node) {
  if (Array.isArray(node)) return node.flatMap(elementsIn);
  if (!node || typeof node !== "object" || !node.props) return [];
  return [node, ...elementsIn(node.props.children)];
}

function textIn(node) {
  if (Array.isArray(node)) return node.map(textIn).join("");
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (!node || typeof node !== "object") return "";
  return textIn(node.props?.children);
}

function disclosureButton(tree, title) {
  return elementsIn(tree).find(element =>
    element.type === "button"
    && typeof element.props["aria-expanded"] === "boolean"
    && textIn(element).includes(title)
  );
}

function elementById(tree, id) {
  return elementsIn(tree).find(element => element.props.id === id);
}

const PANEL_ID = "test-id-how-panel";
const TITLE_ID = "test-id-how-title";

beforeEach(() => {
  hookHarness.states = [];
  hookHarness.cursor = 0;
});

describe("guía Cómo usar CraestUp", () => {
  it("inicia abierta en la primera visita (sin cursos) y contraída si ya hay cursos", () => {
    let tree = renderComponent(HowItWorks, { hasCourses: false });

    const toggleOpen = disclosureButton(tree, "Cómo usar CraestUp");
    expect(toggleOpen.props["aria-expanded"]).toBe(true);
    expect(toggleOpen.props["aria-controls"]).toBe(PANEL_ID);
    const section = elementsIn(tree).find(element => element.type === "section");
    expect(section.props["aria-labelledby"]).toBe(TITLE_ID);
    expect(elementById(tree, TITLE_ID).props.id).toBe(TITLE_ID);
    expect(elementById(tree, PANEL_ID).props["aria-hidden"]).toBe(false);
    expect(elementById(tree, PANEL_ID).props.inert).toBe(false);

    hookHarness.states = [];
    tree = renderComponent(HowItWorks, { hasCourses: true });

    const toggleClosed = disclosureButton(tree, "Cómo usar CraestUp");
    expect(toggleClosed.props["aria-expanded"]).toBe(false);
    expect(elementById(tree, PANEL_ID).props["aria-hidden"]).toBe(true);
    expect(elementById(tree, PANEL_ID).props.inert).toBe(true);
  });

  it("contrae y despliega el panel al pulsar el botón", () => {
    let tree = renderComponent(HowItWorks, { hasCourses: true });

    let toggle = disclosureButton(tree, "Cómo usar CraestUp");
    expect(toggle.props["aria-expanded"]).toBe(false);
    expect(elementById(tree, PANEL_ID).props["aria-hidden"]).toBe(true);
    expect(elementById(tree, PANEL_ID).props.inert).toBe(true);

    toggle.props.onClick();
    tree = renderComponent(HowItWorks, { hasCourses: true });
    toggle = disclosureButton(tree, "Cómo usar CraestUp");
    expect(toggle.props["aria-expanded"]).toBe(true);
    expect(elementById(tree, PANEL_ID).props["aria-hidden"]).toBe(false);
    expect(elementById(tree, PANEL_ID).props.inert).toBe(false);

    toggle.props.onClick();
    tree = renderComponent(HowItWorks, { hasCourses: true });
    toggle = disclosureButton(tree, "Cómo usar CraestUp");
    expect(toggle.props["aria-expanded"]).toBe(false);
    expect(elementById(tree, PANEL_ID).props["aria-hidden"]).toBe(true);
    expect(elementById(tree, PANEL_ID).props.inert).toBe(true);
  });

  it("muestra los 4 pasos en orden con sus títulos y la nota final", () => {
    const tree = renderComponent(HowItWorks, { hasCourses: false });
    const text = textIn(tree);

    expect(text).toContain("Cómo usar CraestUp");
    expect(text).toContain("Sigue estos pasos en orden.");

    const titles = [
      "Define tu punto de partida",
      "Agrega tus cursos",
      "Simula tu meta",
      "Prioriza tu estudio",
    ];
    const positions = titles.map(title => text.indexOf(title));
    positions.forEach(position => expect(position).toBeGreaterThan(-1));
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);

    const badges = elementsIn(tree).filter(element => element.type === StepBadge);
    expect(badges.map(badge => badge.props.step)).toEqual([1, 2, 3, 4]);
    expect(badges.map(badge => textIn(badge.type(badge.props)))).toEqual(["Paso 1", "Paso 2", "Paso 3", "Paso 4"]);
    expect(text).toContain("Usa el catálogo, el ingreso manual o «Probar con ciclo de ejemplo» si solo quieres ver cómo funciona.");
    expect(text).toContain("Revisa el ranking para ver en qué curso te conviene más subir un punto.");
    expect(text).toContain("Tu CRAEST aproximado aparece arriba y se actualiza automáticamente con cada cambio.");

    const list = elementsIn(tree).find(element => element.type === "ol");
    const items = elementsIn(list.props.children).filter(element => element.type === "li");
    expect(items).toHaveLength(4);
  });
});
