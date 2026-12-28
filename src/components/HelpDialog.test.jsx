import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hookHarness = vi.hoisted(() => ({ cleanups: [], listeners: {} }));

vi.mock("react", async importOriginal => {
  const actual = await importOriginal();
  return {
    ...actual,
    useId: () => "test-id",
    useRef(initialValue) {
      return { current: initialValue };
    },
    useEffect(fn) {
      const cleanup = fn();
      if (typeof cleanup === "function") hookHarness.cleanups.push(cleanup);
    },
  };
});

import HelpDialog from "./HelpDialog.jsx";
import StepBadge from "./StepBadge.jsx";

const originalDocument = globalThis.document;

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

let fakeDocument;

beforeEach(() => {
  hookHarness.cleanups = [];
  hookHarness.listeners = {};
  fakeDocument = {
    activeElement: { focus: vi.fn() },
    body: { style: { overflow: "scroll" } },
    addEventListener: (type, handler) => { hookHarness.listeners[type] = handler; },
    removeEventListener: (type, handler) => {
      if (hookHarness.listeners[type] === handler) delete hookHarness.listeners[type];
    },
  };
  globalThis.document = fakeDocument;
});

afterEach(() => {
  if (originalDocument === undefined) delete globalThis.document;
  else globalThis.document = originalDocument;
});

describe("HelpDialog — modal accesible de ayuda", () => {
  it("no renderiza nada cuando open=false y no bloquea el scroll", () => {
    const tree = HelpDialog({ open: false, onClose: vi.fn() });
    expect(tree).toBeNull();
    expect(fakeDocument.body.style.overflow).toBe("scroll");
    expect(hookHarness.listeners.keydown).toBeUndefined();
  });

  it("muestra dialog accesible, los 4 pasos compartidos y los botones de cierre", () => {
    const tree = HelpDialog({ open: true, onClose: vi.fn() });
    const dialog = elementsIn(tree).find(element => element.props.role === "dialog");

    expect(dialog).toBeDefined();
    expect(dialog.props["aria-modal"]).toBe("true");
    const titleId = dialog.props["aria-labelledby"];
    const title = elementsIn(tree).find(element => element.props.id === titleId);
    expect(title.type).toBe("h2");
    expect(textIn(title)).toBe("Cómo usar CraestUp");

    const badges = elementsIn(tree).filter(element => element.type === StepBadge);
    expect(badges.map(badge => badge.props.step)).toEqual([1, 2, 3, 4]);

    const text = textIn(tree);
    expect(text).toContain("Define tu punto de partida");
    expect(text).toContain("Agrega tus cursos");
    expect(text).toContain("Simula tu meta");
    expect(text).toContain("Prioriza tu estudio");
    expect(text).toContain("Tu CRAEST aproximado aparece arriba y se actualiza automáticamente con cada cambio.");

    const buttons = elementsIn(tree).filter(element => element.type === "button");
    expect(buttons.some(button => textIn(button) === "Cerrar")).toBe(true);
    expect(buttons.some(button => button.props["aria-label"] === "Cerrar ayuda")).toBe(true);
  });

  it("llama a onClose al pulsar el botón Cerrar y la X", () => {
    const onClose = vi.fn();
    const tree = HelpDialog({ open: true, onClose });
    const buttons = elementsIn(tree).filter(element => element.type === "button");
    const textClose = buttons.find(button => textIn(button) === "Cerrar");
    const iconClose = buttons.find(button => button.props["aria-label"] === "Cerrar ayuda");

    textClose.props.onClick();
    iconClose.props.onClick();
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("cierra con clic directo en el backdrop pero no con clics dentro del panel", () => {
    const onClose = vi.fn();
    const backdrop = HelpDialog({ open: true, onClose });
    expect(backdrop.props.className).toContain("fixed inset-0 z-50");

    const inside = { tag: "panel" };
    backdrop.props.onClick({ target: inside, currentTarget: backdrop });
    expect(onClose).not.toHaveBeenCalled();

    backdrop.props.onClick({ target: backdrop, currentTarget: backdrop });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("cierra con Escape, bloquea el scroll y lo restaura al limpiar el efecto", () => {
    const onClose = vi.fn();
    HelpDialog({ open: true, onClose });

    expect(fakeDocument.body.style.overflow).toBe("hidden");
    expect(hookHarness.listeners.keydown).toBeTypeOf("function");

    const preventDefault = vi.fn();
    hookHarness.listeners.keydown({ key: "Escape", preventDefault });
    expect(preventDefault).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);

    hookHarness.cleanups.forEach(cleanup => cleanup());
    expect(fakeDocument.body.style.overflow).toBe("scroll");
    expect(hookHarness.listeners.keydown).toBeUndefined();
    expect(fakeDocument.activeElement.focus).toHaveBeenCalled();
  });
});
