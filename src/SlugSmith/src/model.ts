import { z } from "zod";
const integer = (n: number, m = 0) => z.number().int().min(m).max(n);
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const pct = integer(100);
export const fonts = [
  "Space Grotesk Variable",
  "Lora",
  "Bebas Neue",
  "IBM Plex Mono",
  "Inter Variable",
];
const brand = z.strictObject({
  name: z.string().max(48),
  tag: z.string().max(90),
  font: integer(fonts.length - 1),
  ink: color,
  paper: color,
  accent: color,
  blend: z.boolean(),
  shape: integer(3),
  count: integer(32, 2),
  angle: integer(360),
  bend: pct,
  space: pct,
  mirror: z.boolean(),
});
const point = integer(10000, -10000);
const station = z.tuple([point, point, z.string().max(80)]);
const line = z.strictObject({
  name: z.string().max(40),
  color,
  path: z.array(integer(9999)).max(10000),
});
const metro = z
  .strictObject({
    stations: z.array(station).max(10000),
    lines: z.array(line).min(1).max(100),
  })
  .refine(
    (m) =>
      m.lines.every((l) => l.path.every((i) => i < m.stations.length)) &&
      new Set(m.stations.map(([x, y]) => x + "," + y)).size ===
        m.stations.length,
  );
const bonsai = z.strictObject({
  seed: integer(99999, 1),
  age: pct,
  curve: pct,
  branches: integer(14, 3),
  leaves: pct,
  season: integer(3),
  pot: color,
  wind: pct,
});
const glass = z.strictObject({
  style: z.enum(["cathedral", "deco", "mosaic"]),
  sectors: integer(16, 6),
  rotation: integer(359),
  lead: integer(10, 2),
  texture: pct,
  colors: z.tuple([color, color, color, color, color, color]),
  phase: integer(5),
  paint: z
    .string()
    .max(481)
    .regex(/^[0-5.]*$/),
});
export type Glass = z.infer<typeof glass>;
export type Brand = z.infer<typeof brand>;
export type Metro = z.infer<typeof metro>;
export type Bonsai = z.infer<typeof bonsai>;
export type Data = Brand | Metro | Bonsai | Glass;
export type Props<T> = { data: T; edit: boolean; update: (d: T) => boolean };
export const templates = {
  brand: {
    title: "Brand Kit",
    schema: brand,
    initial: {
      name: "",
      tag: "",
      font: 0,
      ink: "#192024",
      paper: "#f4f1e9",
      accent: "#ff6039",
      blend: false,
      shape: 0,
      count: 12,
      angle: 0,
      bend: 70,
      space: 20,
      mirror: false,
    },
  },
  metro: {
    title: "Metro Designer",
    schema: metro,
    initial: {
      stations: [],
      lines: [{ name: "Line 1", color: "#ff6545", path: [] }],
    },
  },
  bonsai: {
    title: "Generative Bonsai",
    schema: bonsai,
    initial: {
      seed: 37,
      age: 32,
      curve: 48,
      branches: 7,
      leaves: 66,
      season: 1,
      pot: "#365461",
      wind: 35,
    },
  },
  glass: {
    title: "Stained Glass",
    schema: glass,
    initial: {
      style: "cathedral",
      sectors: 12,
      rotation: 0,
      lead: 5,
      texture: 76,
      colors: [
        "#203fbb",
        "#34bdec",
        "#ed3154",
        "#ffae25",
        "#fff2bc",
        "#393085",
      ] as Glass["colors"],
      phase: 0,
      paint: "",
    },
  },
} satisfies Record<string, { title: string; schema: z.ZodType; initial: Data }>;
export type Id = keyof typeof templates;
export const ids = Object.keys(templates) as Id[];
export const limit = 256 * 1024;
export const tooLarge =
  "This snapshot exceeds 256 KiB. Reduce the amount of data.";
export function serialize(data: unknown) {
  const json = JSON.stringify(data);
  if (new TextEncoder().encode(json).length > limit) throw Error(tooLarge);
  return json;
}
export function parseHash(hash: string) {
  const parts = hash.split("/");
  if (parts.length !== 4 || parts[0] !== "#" || !parts[3])
    throw Error("Incomplete snapshot link.");
  const [, key, version, payload] = parts;
  const id = ids.find((i) => i === key);
  if (!id) throw Error("Unknown template.");
  if (version !== "1") throw Error("Unsupported template version.");
  return { id, payload };
}
