import { it, expect } from "vitest";
import { configure } from "../scripts/pages.mjs";
it.each([
  [null, "POST"],
  ["legacy", "PUT"],
  ["workflow", null],
])("configures Pages once from %s", (initial, expected) => {
  let state = initial;
  const writes = [];
  function api(path, method) {
    if (!path.endsWith("/pages")) return { has_pages: !!state };
    if (method) {
      writes.push(method);
      state = "workflow";
    }
    return { build_type: state };
  }
  configure(api);
  configure(api);
  expect(writes).toEqual(expected ? [expected] : []);
});
