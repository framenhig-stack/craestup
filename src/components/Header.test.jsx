import { describe, expect, it } from "vitest";
import Header from "./Header.jsx";

function elementsIn(node) {
  if (Array.isArray(node)) return node.flatMap(elementsIn);
  if (!node || typeof node !== "object" || !node.props) return [];
  return [node, ...elementsIn(node.props.children)];
}

describe("Header — botón de ayuda", () => {
  it("muestra el botón de ayuda accesible y dispara onOpenHelp", () => {
    const calls = [];
    const tree = Header({ onOpenHelp: () => calls.push("open") });
    const button = elementsIn(tree).find(element =>
      element.type === "button" && element.props["aria-label"] === "Cómo usar CraestUp"
    );

    expect(button).toBeDefined();
    expect(button.props.type).toBe("button");
    expect(button.props["aria-expanded"]).toBeUndefined();
    expect(button.props.className).toContain("min-h-11");
    expect(button.props.className).toContain("min-w-11");

    button.props.onClick();
    expect(calls).toEqual(["open"]);
  });

  it("no falla si se pulsa sin callback", () => {
    const tree = Header({});
    const button = elementsIn(tree).find(element =>
      element.type === "button" && element.props["aria-label"] === "Cómo usar CraestUp"
    );
    expect(() => button.props.onClick()).not.toThrow();
  });
});
