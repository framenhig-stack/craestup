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

import HistoryCard from "./HistoryCard.jsx";
import GoalSimulator from "./GoalSimulator.jsx";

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

beforeEach(() => {
  hookHarness.states = [];
  hookHarness.cursor = 0;
});

describe("tarjetas desplegables", () => {
  it("inicia el historial abierto en una sesión nueva y contraído si ya hay cursos guardados", () => {
    const props = {
      history: { enabled: false, craest: null, credits: null },
      hasCourses: false,
      onToggle: vi.fn(),
      onChange: vi.fn(),
    };
    let tree = renderComponent(HistoryCard, props);
    expect(disclosureButton(tree, "Historial previo").props["aria-expanded"]).toBe(true);

    hookHarness.states = [];
    props.hasCourses = true;
    tree = renderComponent(HistoryCard, props);
    expect(disclosureButton(tree, "Historial previo").props["aria-expanded"]).toBe(false);
    expect(textIn(tree)).toContain("Sin historial previo (partiendo desde cero)");
  });

  it("contrae y despliega Historial previo sin perder ni los valores ni el resumen", () => {
    const props = {
      history: { enabled: true, craest: 53.65, credits: 62.75 },
      hasCourses: true,
      onToggle: vi.fn(),
      onChange: vi.fn(),
    };

    let tree = renderComponent(HistoryCard, props);
    let toggle = disclosureButton(tree, "Historial previo");
    expect(toggle.props["aria-expanded"]).toBe(false);

    toggle.props.onClick();
    tree = renderComponent(HistoryCard, props);
    toggle = disclosureButton(tree, "Historial previo");
    expect(toggle.props["aria-expanded"]).toBe(true);

    const craestInput = elementById(tree, "history-craest");
    craestInput.props.onChange({ target: { value: "54.25" } });
    props.history = { ...props.history, craest: 54.25 };
    tree = renderComponent(HistoryCard, props);

    toggle = disclosureButton(tree, "Historial previo");
    toggle.props.onClick();
    tree = renderComponent(HistoryCard, props);
    toggle = disclosureButton(tree, "Historial previo");

    expect(toggle.props["aria-expanded"]).toBe(false);
    expect(textIn(tree)).toContain("CRAEst: 54.25 · 62.75 créditos");
    expect(elementById(tree, "history-craest").props.value).toBe("54.25");

    toggle.props.onClick();
    tree = renderComponent(HistoryCard, props);
    expect(disclosureButton(tree, "Historial previo").props["aria-expanded"]).toBe(true);
  });

  it("mantiene visible el resultado de la meta al contraer la tarjeta", () => {
    const props = {
      courses: [{ id: "course-1", name: "Cálculo", credits: 3, grade: 14, mean: 12, sd: 2, status: "projected" }],
      history: null,
    };
    let tree = renderComponent(GoalSimulator, props);
    let toggle = disclosureButton(tree, "¿Qué nota necesito?");
    expect(toggle.props["aria-expanded"]).toBe(false);

    toggle.props.onClick();
    tree = renderComponent(GoalSimulator, props);
    elementById(tree, "goal-target").props.onChange({ target: { value: "55" } });
    tree = renderComponent(GoalSimulator, props);
    elementsIn(tree).find(element => element.type === "form").props.onSubmit({ preventDefault: vi.fn() });
    tree = renderComponent(GoalSimulator, props);
    toggle = disclosureButton(tree, "¿Qué nota necesito?");
    toggle.props.onClick();
    tree = renderComponent(GoalSimulator, props);

    expect(disclosureButton(tree, "¿Qué nota necesito?").props["aria-expanded"]).toBe(false);
    expect(textIn(tree)).toContain("Con las notas ingresadas alcanzas tu objetivo.");
  });

  it("contrae y despliega ¿Qué nota necesito? conservando la meta ingresada", () => {
    const props = { courses: [], history: null };
    let tree = renderComponent(GoalSimulator, props);
    let toggle = disclosureButton(tree, "¿Qué nota necesito?");
    expect(toggle.props["aria-expanded"]).toBe(true);

    toggle.props.onClick();
    tree = renderComponent(GoalSimulator, props);
    toggle = disclosureButton(tree, "¿Qué nota necesito?");
    expect(toggle.props["aria-expanded"]).toBe(false);
    expect(textIn(tree)).toContain("Simula la nota mínima para alcanzar tu meta");

    toggle.props.onClick();
    tree = renderComponent(GoalSimulator, props);
    const targetInput = elementById(tree, "goal-target");
    targetInput.props.onChange({ target: { value: "61" } });
    tree = renderComponent(GoalSimulator, props);
    toggle = disclosureButton(tree, "¿Qué nota necesito?");
    toggle.props.onClick();
    tree = renderComponent(GoalSimulator, props);

    toggle = disclosureButton(tree, "¿Qué nota necesito?");
    expect(toggle.props["aria-expanded"]).toBe(false);
    expect(textIn(tree)).toContain("Meta actual: 61");
    expect(elementById(tree, "goal-target").props.value).toBe("61");

    toggle.props.onClick();
    tree = renderComponent(GoalSimulator, props);
    expect(disclosureButton(tree, "¿Qué nota necesito?").props["aria-expanded"]).toBe(true);
  });
});
