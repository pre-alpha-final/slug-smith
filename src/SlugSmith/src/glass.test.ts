import { expect, it } from "vitest";
import { createRequire } from "node:module";
import { center, paintPane, panes, pigment, slots } from "./glassPattern";
import { templates, serialize, parseHash, type Glass } from "./model";
import { decode, encode } from "./codec";
const api = createRequire(import.meta.url)("brotli-wasm");
const defaults = templates.glass.initial;
it("keeps all patterns within the v1 pane address space", () => {
  for (const style of ["cathedral", "deco", "mosaic"] as const) {
    for (let sectors = 6; sectors <= 16; sectors++) {
      const p = panes(style, sectors);
      expect(p.length).toBeGreaterThan(10);
      expect(p.length).toBeLessThanOrEqual(slots);
      expect(
        p.every(
          (piece) =>
            !/(NaN|Infinity|undefined)/.test(piece.path) &&
            piece.path.endsWith("Z"),
        ),
      ).toBe(true);
    }
  }
});
it("paints repeated panes, erases just one and keeps the original unchanged", () => {
  const paint = paintPane(defaults, slots + 4, 2, true);
  const edited = { ...defaults, paint };
  for (let i = 0; i < defaults.sectors; i++)
    expect(pigment(edited, i * slots + 4, 0)).toBe(defaults.colors[2]);
  const one = { ...edited, paint: paintPane(edited, 4, undefined, false) };
  expect(pigment(one, 4, 0)).toBe(defaults.colors[0]);
  expect(pigment(one, slots + 4, 0)).toBe(defaults.colors[2]);
  expect(paintPane(one, 4, undefined, true)).toBe("");
  expect(defaults.paint).toBe("");
  expect(paintPane(defaults, center, 3, true).replaceAll(".", "")).toBe("3");
});
it("round trips a custom painted window within the sharing budget", () => {
  const d: Glass = {
    ...defaults,
    style: "deco",
    rotation: 23,
    sectors: 16,
    phase: 2,
    colors: ["#aabbcc", "#ddff33", "#000000", "#a13f6c", "#004466", "#226699"],
  };
  d.paint = paintPane(d, 12, 0, true);
  d.paint = paintPane(d, center, 4, false);
  const hash = "#/glass/1/" + encode(api, serialize(d));
  expect(
    ("https://pre-alpha-final.github.io/slug-smith/" + hash).length,
  ).toBeLessThan(2000);
  const { id, payload } = parseHash(hash);
  expect(templates[id].schema.parse(decode(api, payload))).toEqual(d);
  expect(pigment(d, 12, 1)).toBe("#aabbcc");
  expect(pigment(d, 11, 1)).toBe("#a13f6c");
});
it("rejects invalid colors, pane slots and excessive rendering parameters", () => {
  for (const change of [
    { style: "other" },
    { colors: ["url(x)", ...defaults.colors.slice(1)] },
    { paint: "6" },
    { paint: ".".repeat(center + 2) },
    { sectors: 17 },
    { sectors: 0 },
    { lead: -1 },
    { texture: 101 },
    { phase: 6 },
  ]) {
    expect(
      templates.glass.schema.safeParse({ ...defaults, ...change }).success,
    ).toBe(false);
  }
});
