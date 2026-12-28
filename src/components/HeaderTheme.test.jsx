import { describe, expect, it, vi } from "vitest";
import Header from "./Header.jsx";

function elementsIn(node) {
  if (Array.isArray(node)) return node.flatMap(elementsIn);
  if (!node || typeof node !== "object" || !node.props) return [];
  return [node, ...elementsIn(node.props.children)];
}

function findButton(tree, label) {
  return elementsIn(tree).find(element =>
    element.type === "button" && element.props["aria-label"] === label
  );
}

describe("Header — botón de tema claro/oscuro", () => {
  it("en tema claro describe la acción de cambiar a oscuro y llama onToggleTheme", () => {
    const onToggleTheme = vi.fn();
    const tree = Header({ theme: "light", onToggleTheme });
    const button = findButton(tree, "Cambiar a tema oscuro");

    expect(button).toBeDefined();
    expect(button.props.type).toBe("button");
    expect(button.props.title).toBe("Cambiar a tema oscuro");
    expect(button.props["aria-expanded"]).toBeUndefined();
    expect(button.props.className).toContain("min-h-11");
    expect(button.props.className).toContain("min-w-11");
    expect(button.props.className).toContain("focus-visible:ring-2");

    button.props.onClick();
    expect(onToggleTheme).toHaveBeenCalledTimes(1);
  });

  it("en tema oscuro describe la acción de cambiar a claro", () => {
    const tree = Header({ theme: "dark", onToggleTheme: () => {} });
    expect(findButton(tree, "Cambiar a tema claro")).toBeDefined();
    expect(findButton(tree, "Cambiar a tema oscuro")).toBeUndefined();
  });

  it("el icono SVG está oculto para lectores de pantalla", () => {
    const tree = Header({ theme: "light" });
    const themeButton = findButton(tree, "Cambiar a tema oscuro");
    const svg = elementsIn(themeButton).find(element => element.type === "svg");
    expect(svg).toBeDefined();
    expect(svg.props["aria-hidden"]).toBe("true");
    expect(svg.props.focusable).toBe("false");
  });

  it("con props por defecto usa tema claro y no falla al pulsar", () => {
    const tree = Header({});
    const button = findButton(tree, "Cambiar a tema oscuro");
    expect(() => button.props.onClick()).not.toThrow();
    expect(findButton(tree, "Cómo usar CraestUp")).toBeDefined();
  });
});
