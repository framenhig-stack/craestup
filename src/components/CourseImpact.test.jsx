import { beforeEach, describe, expect, it, vi } from "vitest";

const hookHarness = vi.hoisted(() => ({ states: [], refs: [], cursor: 0 }));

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
        const current = hookHarness.states[index];
        hookHarness.states[index] = typeof nextValue === "function" ? nextValue(current) : nextValue;
      };
      return [hookHarness.states[index], setState];
    },
    useRef(initialValue) {
      const index = hookHarness.cursor++;
      hookHarness.refs[index] = { current: initialValue };
      return hookHarness.refs[index];
    },
    useEffect() {
      hookHarness.cursor++;
    },
  };
});

import CourseList from "./CourseList.jsx";
import CourseCard from "./CourseCard.jsx";

const impactFormat = new Intl.NumberFormat("es-PE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "always",
});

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

const makeCourse = (id, name) => ({
  id,
  name,
  credits: 3,
  grade: 14,
  mean: 12,
  sd: 2,
  status: "projected",
});

const noopHandlers = {
  onToggle: vi.fn(),
  onChange: vi.fn(),
  onRemove: vi.fn(),
};

const listHandlers = {
  onAdd: vi.fn(),
  onChange: vi.fn(),
  onRemove: vi.fn(),
  onLoadExample: vi.fn(),
};

beforeEach(() => {
  hookHarness.states = [];
  hookHarness.refs = [];
  hookHarness.cursor = 0;
});

describe("CourseCard — impacto y exclusión", () => {
  it("muestra el chip de Mayor impacto en la fila resumen aunque esté contraída", () => {
    const tree = renderComponent(CourseCard, {
      course: makeCourse("c1", "Cálculo"),
      index: 0,
      isExpanded: false,
      ...noopHandlers,
      impact: 0.24,
      isTopImpact: true,
    });

    const text = textIn(tree);
    expect(text).toContain("Mayor impacto");
    expect(text).toContain(`${impactFormat.format(0.24)} pts CRAEST`);
    expect(text).not.toContain("Impacto por +1 punto en la nota:");

    const article = elementsIn(tree).find(element => element.type === "article");
    expect(article.props.className).toContain("border-amber-300");
    const star = elementsIn(tree).find(element => element.type === "svg");
    expect(star.props["aria-hidden"]).toBe("true");
  });

  it("en el panel expandido muestra impacto no top y el motivo de exclusión", () => {
    const nonTop = renderComponent(CourseCard, {
      course: makeCourse("c1", "Cálculo"),
      index: 0,
      isExpanded: true,
      ...noopHandlers,
      impact: 0.12,
      isTopImpact: false,
    });
    const nonTopText = textIn(nonTop);
    expect(nonTopText).toContain("Impacto por +1 punto en la nota:");
    expect(nonTopText).toContain(`${impactFormat.format(0.12)} pts CRAEST`);
    expect(nonTopText).not.toContain("Mayor impacto");

    hookHarness.states = [];
    hookHarness.refs = [];
    const excluded = renderComponent(CourseCard, {
      course: makeCourse("c2", "Física"),
      index: 1,
      isExpanded: true,
      ...noopHandlers,
      impact: null,
      isTopImpact: false,
      excludedReason: "Curso con estado fijo (no proyectado)",
    });
    expect(textIn(excluded)).toContain(
      "Este curso no participa en el ranking de impacto: Curso con estado fijo (no proyectado)."
    );
  });

  it("sigue funcionando sin las props nuevas", () => {
    const tree = renderComponent(CourseCard, {
      course: makeCourse("c1", "Cálculo"),
      index: 0,
      isExpanded: false,
      ...noopHandlers,
    });
    const text = textIn(tree);
    expect(text).toContain("Cálculo");
    expect(text).not.toContain("Mayor impacto");
    expect(text).not.toContain("no participa en el ranking");
  });
});

describe("CourseList — resumen de impacto en Mis cursos", () => {
  it("resalta el único top y muestra la línea resumen con unidad", () => {
    const courses = [makeCourse("c1", "Curso A"), makeCourse("c2", "Curso B")];
    const ranking = {
      entries: [
        { id: "c1", name: "Curso A", impact: 0.5 },
        { id: "c2", name: "Curso B", impact: 0.1 },
      ],
      excluded: [],
      incomplete: false,
    };
    const tree = renderComponent(CourseList, { courses, ranking, ...listHandlers });
    const text = textIn(tree);
    expect(text).toContain(
      `Mayor impacto: Curso A · ${impactFormat.format(0.5)} pts CRAEST al subir 1 punto su nota.`
    );
    expect(text).toContain("El impacto indica cuánto sube tu CRAEST si subes 1 punto (de 0 a 20) la nota de un curso.");

    const cards = elementsIn(tree).filter(element => element.type === CourseCard);
    expect(cards.find(card => card.props.course.id === "c1").props.isTopImpact).toBe(true);
    expect(cards.find(card => card.props.course.id === "c2").props.isTopImpact).toBe(false);
  });

  it("resalta a ambos cursos cuando hay empate en el máximo", () => {
    const courses = [makeCourse("c1", "Curso A"), makeCourse("c2", "Curso B"), makeCourse("c3", "Curso C")];
    const ranking = {
      entries: [
        { id: "c1", name: "Curso A", impact: 0.24 },
        { id: "c2", name: "Curso B", impact: 0.24 },
        { id: "c3", name: "Curso C", impact: 0.12 },
      ],
      excluded: [],
      incomplete: false,
    };
    const tree = renderComponent(CourseList, { courses, ranking, ...listHandlers });
    const text = textIn(tree);
    expect(text).toContain(
      `Mayor impacto: Curso A y Curso B · ${impactFormat.format(0.24)} pts CRAEST`
    );

    const cards = elementsIn(tree).filter(element => element.type === CourseCard);
    expect(cards.find(card => card.props.course.id === "c1").props.isTopImpact).toBe(true);
    expect(cards.find(card => card.props.course.id === "c2").props.isTopImpact).toBe(true);
    expect(cards.find(card => card.props.course.id === "c3").props.isTopImpact).toBe(false);
    expect(cards.find(card => card.props.course.id === "c3").props.impact).toBe(0.12);
  });

  it("resume en número cuando hay más de dos cursos empatados en el máximo", () => {
    const courses = [
      makeCourse("c1", "Curso A"),
      makeCourse("c2", "Curso B"),
      makeCourse("c3", "Curso C"),
      makeCourse("c4", "Curso D"),
    ];
    const ranking = {
      entries: [
        { id: "c1", name: "Curso A", impact: 0.3 },
        { id: "c2", name: "Curso B", impact: 0.3 },
        { id: "c3", name: "Curso C", impact: 0.3 },
        { id: "c4", name: "Curso D", impact: 0.1 },
      ],
      excluded: [],
      incomplete: false,
    };
    const tree = renderComponent(CourseList, { courses, ranking, ...listHandlers });
    expect(textIn(tree)).toContain(
      `3 cursos empatan en impacto · ${impactFormat.format(0.3)} pts CRAEST`
    );
    const cards = elementsIn(tree).filter(element => element.type === CourseCard);
    expect(cards.filter(card => card.props.isTopImpact)).toHaveLength(3);
  });

  it("muestra un aviso único con incomplete y no asigna impacto a las tarjetas", () => {
    const courses = [makeCourse("c1", "Curso A")];
    const ranking = { entries: [], excluded: [], incomplete: true };
    const tree = renderComponent(CourseList, { courses, ranking, ...listHandlers });
    const text = textIn(tree);
    expect(text).toContain("Completa los datos de tus cursos para ver qué curso tiene mayor impacto.");
    expect(text).not.toContain("Mayor impacto:");
    expect(text).not.toContain("El impacto indica cuánto sube");

    const cards = elementsIn(tree).filter(element => element.type === CourseCard);
    expect(cards[0].props.impact).toBeNull();
    expect(cards[0].props.isTopImpact).toBe(false);
    expect(cards[0].props.excludedReason).toBeNull();
  });

  it("pasa el motivo de exclusión por id a la tarjeta correspondiente", () => {
    const courses = [makeCourse("c1", "Curso A"), makeCourse("c2", "Curso B")];
    const ranking = {
      entries: [{ id: "c1", name: "Curso A", impact: 0.2 }],
      excluded: [{ id: "c2", name: "Curso B", reason: "Usa nota estandarizada fija" }],
      incomplete: false,
    };
    const tree = renderComponent(CourseList, { courses, ranking, ...listHandlers });
    const cards = elementsIn(tree).filter(element => element.type === CourseCard);
    expect(cards.find(card => card.props.course.id === "c2").props.excludedReason).toBe("Usa nota estandarizada fija");
  });

  it("sin la prop ranking no muestra nada nuevo ni falla", () => {
    const courses = [makeCourse("c1", "Curso A")];
    const tree = renderComponent(CourseList, { courses, ...listHandlers });
    const text = textIn(tree);
    expect(text).toContain("Mis cursos (1)");
    expect(text).not.toContain("Mayor impacto:");
    expect(text).not.toContain("Completa los datos de tus cursos para ver qué curso tiene mayor impacto.");
  });
});
