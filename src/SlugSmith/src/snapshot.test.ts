import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";
import { brotliCompressSync } from "node:zlib";
import { encode, decode } from "./codec";
import {
  limit,
  parseHash,
  templates,
  serialize,
  ids,
  type Metro,
} from "./model";
import { routes } from "./routes";
const api = createRequire(import.meta.url)("brotli-wasm");
const pack = (s: string) => brotliCompressSync(s).toString("base64url");
describe("snapshot v1", () => {
  it("decodes the original independent fixture", () => {
    expect(
      decode(api, "CxOAeyJuYW1lIjoiQWRhIiwibGV2ZWwiOjQyLCJhY3RpdmUiOnRydWV9Aw"),
    ).toEqual({ name: "Ada", level: 42, active: true });
  });
  it.each(ids)("persists %s", (id) => {
    const t = templates[id],
      payload = encode(api, serialize(t.initial));
    expect(payload).toMatch(/^[a-zA-Z0-9_-]+$/);
    expect(t.schema.parse(decode(api, payload))).toEqual(t.initial);
  });
  it("rejects broken, truncated and trailing data", () => {
    const s = pack('{"text":"🐛"}');
    for (const payload of [
      s.slice(0, -3),
      s + "AAAA",
      s + "=",
      "!",
      pack("not JSON"),
    ])
      expect(() => decode(api, payload)).toThrow();
    for (const hash of [
      "#/metro/1/",
      "#/brand/2/x",
      "#/bad/1/x",
      "#/metro/1/a/b",
    ])
      expect(() => parseHash(hash)).toThrow();
    expect(
      templates.metro.schema.safeParse({
        stations: [],
        lines: [{ name: "a", path: [0], color: "#dddddd" }],
      }).success,
    ).toBe(false);
  });
  it("handles a large map through the exact byte ceiling", () => {
    const stations = Array.from({ length: 4000 }, (_, i) => [
      i,
      0,
      "駅🌲 " + i,
    ]);
    const map = {
      stations,
      lines: [{ name: "A", path: stations.map((_, i) => i), color: "#ff6545" }],
    };
    let gap = limit - Buffer.byteLength(serialize(map));
    for (const s of stations) {
      const n = Math.min(60, gap);
      s[2] += "x".repeat(n);
      gap -= n;
    }
    expect(gap).toBe(0);
    const json = serialize(map);
    expect(Buffer.byteLength(json)).toBe(limit);
    const payload = encode(api, json);
    expect(templates.metro.schema.parse(decode(api, payload))).toEqual(map);
    map.lines[0].name += "B";
    expect(() => serialize(map)).toThrow(/256/);
    expect(() => decode(api, pack(JSON.stringify(map)))).toThrow(/256/);
  });
});
it("finds different optima and collapses duplicates", () => {
  const m: Metro = {
    stations: Array.from({ length: 8 }, (_, i) => [i, 0, String(i)]),
    lines: [
      [0, 1, 2, 3, 4],
      [0, 5],
      [5, 4],
    ].map((path) => ({ path, color: "#fff", name: "" })),
  };
  expect(routes(m, 0, 4).map((r) => [r.stops, r.changes])).toEqual([
    [2, 1],
    [4, 0],
  ]);
  expect(routes(m, 2, 3)).toHaveLength(1);
  expect(routes(m, 0, 7)).toEqual([]);
});
