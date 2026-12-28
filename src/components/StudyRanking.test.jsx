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
    useEffect: () => {},
  };
});

import StudyRanking from "./StudyRanking.jsx";

function renderComponent(Component, props) {
  hookHarness.cursor = 0;
  return Component(props);
}

// Los helpers expanden componentes de función (RankingRow/ImpactBar) para
// inspeccionar el árbol sin necesidad de testing-library.
function elementsIn(node) {
  if (Array.isArray(node)) return node.flatMap(elementsIn);
  if (!node || typeof node !== "object" || !node.props) return [];
  if (typeof node.type === "function") return elementsIn(node.type(node.props));
  return [node, ...elementsIn(node.props.children)];
}

function textIn(node) {
  if (Array.isArray(node)) return node.map(textIn).join("");
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (!node || typeof node !== "object") return "";
  if (typeof node.type === "function") return textIn(node.type(node.props));
  return textIn(node.props?.children);
}

const entry = (id, impact) => ({ id, name: `Curso ${id}`, impact });

beforeEach(() => {
  hookHarness.states = [];
  hookHarness.cursor = 0;
});

describe("StudyRanking — top 3, barras y empates", () => {
  it("muestra el estado vacío con una lista sin cursos", () => {
    const tree = renderComponent(StudyRanking, { entries: [] });
    expect(textIn(tree)).toContain("Aún no hay cursos con impacto disponible.");
    expect(elementsIn(tree).filter(element => element.props.role === "img")).toHaveLength(0);
  });

  it("con menos de 3 cursos muestra todos y no ofrece el botón de ocultar", () => {
    const entries = [entry("a", 0.2), entry("b", 0.1)];
    const tree = renderComponent(StudyRanking, { entries });

    const lists = elementsIn(tree).filter(element => element.type === "ol");
    expect(lists).toHaveLength(1);
    expect(lists[0].props.children).toHaveLength(2);
    const expandButton = elementsIn(tree).find(element =>
      element.type === "button" && textIn(element).includes("Ver los demás cursos")
    );
    expect(expandButton).toBeUndefined();
  });

  it("muestra por defecto el top 3 y deja el resto detrás del botón existente", () => {
    const entries = [entry("a", 0.5), entry("b", 0.4), entry("c", 0.3), entry("d", 0.2), entry("e", 0.1)];
    const tree = renderComponent(StudyRanking, { entries });

    const lists = elementsIn(tree).filter(element => element.type === "ol");
    expect(lists).toHaveLength(2);
    expect(lists[0].props.children).toHaveLength(3);
    expect(lists[1].props.children).toHaveLength(2);

    const expandButton = elementsIn(tree).find(element =>
      element.type === "button" && typeof element.props["aria-expanded"] === "boolean"
    );
    expect(textIn(expandButton)).toContain("Ver los demás cursos (2)");
    expect(expandButton.props["aria-expanded"]).toBe(false);
  });

  it("incluye a todos los empatados en el #1 y resume el empate cuando son más de dos", () => {
    const entries = [
      entry("a", 0.12), entry("b", 0.12), entry("c", 0.12),
      entry("d", 0.06), entry("e", 0.05),
    ];
    const tree = renderComponent(StudyRanking, { entries });

    expect(textIn(tree)).toContain("3 cursos empatan en impacto");
    expect(textIn(tree)).toContain("Prioridad #1 · empate · Mayor impacto");
    const lists = elementsIn(tree).filter(element => element.type === "ol");
    expect(lists[0].props.children).toHaveLength(3);
    expect(lists[1].props.children).toHaveLength(2);
  });

  it("con exactamente dos empatados en el #1 lista sus nombres", () => {
    const entries = [
      entry("a", 0.12), entry("b", 0.12), entry("c", 0.05), entry("d", 0.04),
    ];
    const tree = renderComponent(StudyRanking, { entries });
    expect(textIn(tree)).toContain("Tu mayor palanca: Curso a, Curso b (empate)");
    const lists = elementsIn(tree).filter(element => element.type === "ol");
    expect(lists[0].props.children).toHaveLength(3);
    expect(lists[1].props.children).toHaveLength(1);
  });

  it("calcula ancho y aria-label de las barras con el mismo porcentaje real y anula impactos <= 0", () => {
    const entries = [entry("a", 0.24), entry("b", 0.12), entry("c", 0)];
    const tree = renderComponent(StudyRanking, { entries });

    const bars = elementsIn(tree).filter(element => element.props.role === "img");
    expect(bars.map(bar => bar.props["aria-label"])).toEqual([
      "Impacto relativo: 100% del mayor impacto",
      "Impacto relativo: 50% del mayor impacto",
      "Impacto relativo: 0% del mayor impacto",
    ]);
    expect(bars[0].props.children.props.style.width).toBe("100%");
    expect(bars[1].props.children.props.style.width).toBe("50%");
    expect(bars[2].props.children).toBeFalsy();

    expect(textIn(tree)).toContain("pts CRAEST");
    expect(textIn(tree)).toContain("Tu mayor palanca:");
  });
});
