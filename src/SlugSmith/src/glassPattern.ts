import type { Glass } from "./model";

// v1 pane addresses stay fixed as the window rotates. Slot 480 is the center.
export const slots = 30,
  center = 16 * slots;
export type Pane = { path: string; color: number };
export function panes(style: Glass["style"], sectors: number): Pane[] {
  const pieces: Pane[] = [];
  const a = Math.PI / sectors;
  const pt = (r: number, x: number) =>
    [r * Math.sin(a * x), -r * Math.cos(a * x)].join(" ");
  const add = (color: number, path: string) =>
    pieces.push({ color, path: path + "Z" });
  const ring = (
    color: number,
    inner: number,
    outer: number,
    left = -1,
    right = 1,
  ) =>
    add(
      color,
      `M${pt(inner, left)}L${pt(outer, left)}A${outer} ${outer} 0 0 1 ${pt(outer, right)}L${pt(inner, right)}A${inner} ${inner} 0 0 0 ${pt(inner, left)}`,
    );
  const polygon = (color: number, ...points: string[]) =>
    add(color, "M" + points.join("L"));
  const gem = (color: number, r: number, x: number, size: number) =>
    add(
      color,
      `M${r * Math.sin(a * x) - size} ${-r * Math.cos(a * x)}a${size} ${size} 0 1 0 ${2 * size} 0a${size} ${size} 0 1 0 ${-2 * size} 0`,
    );
  // A pointed lens between two radii. Its edges bow around a shared axis.
  const lens = (
    color: number,
    lo: number,
    hi: number,
    width: number,
    x = 0,
  ) => {
    const mid = (lo + hi) / 2;
    add(
      color,
      `M${pt(lo, x)}Q${pt(mid, x - width)} ${pt(hi, x)}Q${pt(mid, x + width)} ${pt(lo, x)}`,
    );
  };
  ring(5, 30, 412);
  if (style === "cathedral") {
    ring(0, 177, 408);
    for (const s of [-1, 1]) {
      const p = (r: number, x: number) => pt(r, x * s);
      add(
        1,
        `M${p(191, 1)}Q${p(246, 0.2)} ${p(338, 1)}Q${p(250, 0.75)} ${p(191, 1)}`,
      );
      add(3, `M${p(303, 1)}Q${p(353, 0.81)} ${p(400, 0.32)}L${p(410, 1)}`);
    }
    add(
      4,
      `M0 -140 C${pt(218, -1.19)} ${pt(338, -1.18)} 0 -407 C${pt(338, 1.18)} ${pt(218, 1.19)} 0 -140`,
    );
    add(
      5,
      `M0 -179 C${pt(229, -1.08)} ${pt(326, -0.98)} 0 -390 C${pt(326, 0.98)} ${pt(229, 1.08)} 0 -179`,
    );
    lens(2, 188, 371, 1.09);
    lens(3, 217, 344, 0.57);
    gem(4, 279, 0, 13);
    for (const s of [-1, 1]) {
      gem(2, 373, 0.807 * s, Math.min(18, 290 * a * 0.22));
      gem(4, 373, 0.807 * s, 7);
    }
    ring(3, 147, 178);
    ring(2, 130, 154);
    gem(4, 162, 0, 14);
    lens(1, 36, 148, 1.57);
    lens(0, 44, 124, 0.95);
  } else if (style === "deco") {
    for (const [r, c] of [
      [411, 3],
      [380, 0],
      [344, 1],
      [310, 5],
      [272, 4],
      [242, 2],
    ]) {
      polygon(c, pt(52, 0), pt(r - 82, -1), pt(r, 0), pt(r - 82, 1));
    }
    for (const s of [-1, 1]) {
      polygon(3, pt(70, 0), pt(314, s), pt(260, s));
      polygon(0, pt(54, 0), pt(205, s), pt(173, s));
      polygon(1, pt(338, s), pt(405, s * 0.4), pt(410, s));
    }
    polygon(5, pt(35, 0), pt(128, -0.58), pt(208, 0), pt(128, 0.58));
    polygon(3, pt(37, 0), pt(124, -0.3), pt(170, 0), pt(124, 0.3));
  } else {
    const levels = [32, 106, 210, 312, 412];
    for (let j = 1; j < levels.length; j++) {
      const lo = levels[j - 1],
        hi = levels[j];
      const m = pt(lo + 0.48 * (hi - lo), j % 2 ? 0.33 : -0.33);
      const corners = [pt(lo, -1), pt(hi, -1), pt(hi, 1), pt(lo, 1)];
      for (let i = 0; i < 4; i++)
        polygon(
          [0, 2, 4, 1, 3, 5][(i + j * 2) % 6],
          corners[i],
          corners[(i + 1) % 4],
          m,
        );
    }
  }
  ring(4, 408, 421);
  ring(5, 421, 464);
  for (const s of [-1, 1]) {
    polygon(1, pt(423, 0), pt(443, 0.66 * s), pt(462, 0), pt(443, 0.18 * s));
    gem(3, 443, 0.81 * s, Math.min(12, a * 52));
  }
  polygon(2, pt(420, 0), pt(443, 0.29), pt(465, 0), pt(443, -0.29));
  ring(3, 464, 475);
  return pieces;
}

export function paintPane(
  data: Glass,
  index: number,
  color: number | undefined,
  repeat: boolean,
) {
  const paint = data.paint.padEnd(center + 1, ".").split("");
  const value = color === undefined ? "." : String(color);
  if (index === center || !repeat) paint[index] = value;
  else
    for (let i = 0; i < data.sectors; i++)
      paint[i * slots + (index % slots)] = value;
  return paint.join("").replace(/\.+$/, "");
}
export function pigment(data: Glass, index: number, base: number) {
  const override = data.paint[index];
  return data.colors[
    override && override !== "." ? Number(override) : (base + data.phase) % 6
  ];
}
