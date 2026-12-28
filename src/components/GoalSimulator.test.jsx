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

function elementById(tree, id) {
  return elementsIn(tree).find(element => element.props.id === id);
}

function chipButtons(tree) {
  return elementsIn(tree).filter(element =>
    element.type === "button" && typeof element.props["aria-pressed"] === "boolean"
  );
}

const projectedCourse = { id: "course-1", name: "Cálculo", credits: 3, grade: 14, mean: 12, sd: 2, status: "projected" };

beforeEach(() => {
  hookHarness.states = [];
  hookHarness.cursor = 0;
});

describe("GoalSimulator — claridad y simulación automática", () => {
  it("calcula el resultado automáticamente al escribir una meta válida, sin enviar el formulario", () => {
    const props = { courses: [projectedCourse], history: null };
    let tree = renderComponent(GoalSimulator, props);
    elementById(tree, "goal-target").props.onChange({ target: { value: "55" } });
    tree = renderComponent(GoalSimulator, props);

    expect(textIn(tree)).toContain("Meta cumplida");
    expect(textIn(tree)).toContain("Con las notas ingresadas alcanzas tu objetivo.");
    expect(textIn(tree)).toContain("Meta 55 · ya la cumples");
  });

  it("muestra un aviso explícito cuando hay meta válida pero no hay cursos ni historial activo", () => {
    const props = { courses: [], history: null };
    let tree = renderComponent(GoalSimulator, props);
    elementById(tree, "goal-target").props.onChange({ target: { value: "61" } });
    tree = renderComponent(GoalSimulator, props);

    expect(textIn(tree)).toContain("Agrega al menos un curso o activa tu historial para simular");
  });

  it("propone chips de meta rápida sin duplicados y marca el chip activo con aria-pressed", () => {
    // (14.9 - 12) / 2 * 10 + 50 = 64.5 -> +0.5 = 65 y la meta redonda 65 se deduplican.
    const course = { id: "course-1", name: "Álgebra", credits: 3, grade: 14.9, mean: 12, sd: 2, status: "final" };
    const props = { courses: [course], history: null };
    let tree = renderComponent(GoalSimulator, props);

    let chips = chipButtons(tree);
    expect(chips.map(chip => textIn(chip))).toEqual(["+0.5", "+1.0"]);
    expect(chips.every(chip => chip.props["aria-pressed"] === false)).toBe(true);

    chips[0].props.onClick();
    tree = renderComponent(GoalSimulator, props);
    expect(elementById(tree, "goal-target").props.value).toBe("65");

    chips = chipButtons(tree);
    expect(chips[0].props["aria-pressed"]).toBe(true);
    expect(chips[1].props["aria-pressed"]).toBe(false);
  });

  it("usa summary como prop y descarta metas rápidas mayores que 100", () => {
    const props = { courses: [], history: null, summary: { value: 99.8 } };
    const tree = renderComponent(GoalSimulator, props);
    const chips = chipButtons(tree);
    expect(chips.map(chip => textIn(chip))).toEqual(["Meta 100"]);
  });

  it("oculta los chips cuando summary no tiene un CRAEST calculable", () => {
    const props = { courses: [], history: null, summary: { value: null } };
    const tree = renderComponent(GoalSimulator, props);
    expect(chipButtons(tree)).toHaveLength(0);
  });

  it("explica el criterio de la etiqueta Exigente cuando la nota mínima es 15 o más", () => {
    // Nota 16: (16 - 12) / 2 * 10 + 50 = 70; meta 65 exige 16.
    const course = { id: "course-1", name: "Física", credits: 3, grade: 16, mean: 12, sd: 2, status: "projected" };
    const props = { courses: [course], history: null };
    let tree = renderComponent(GoalSimulator, props);
    // Seleccionar el curso lo convierte en "libre" para simular su nota mínima.
    elementsIn(tree).find(element => element.type === "input" && element.props.type === "checkbox").props.onChange();
    tree = renderComponent(GoalSimulator, props);
    elementById(tree, "goal-target").props.onChange({ target: { value: "70" } });
    tree = renderComponent(GoalSimulator, props);

    expect(textIn(tree)).toContain("Exigente");
    expect(textIn(tree)).toContain("Se marca como «Exigente» si necesitas 15 o más");
  });
});
