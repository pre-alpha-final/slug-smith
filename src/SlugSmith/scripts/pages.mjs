import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export function configure(api) {
  const repo = api("repos/pre-alpha-final/slug-smith");
  const path = "repos/pre-alpha-final/slug-smith/pages";
  if (!repo.has_pages) api(path, "POST");
  else if (api(path).build_type !== "workflow") api(path, "PUT");
  if (api(path).build_type !== "workflow")
    throw Error("Pages did not confirm workflow publishing.");
}
function github(path, method = "GET") {
  const args = ["api", path, "--method", method];
  if (method !== "GET") args.push("-f", "build_type=workflow");
  const result = execFileSync("gh", args, { encoding: "utf8" });
  return result.trim() ? JSON.parse(result) : null;
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  try {
    configure(github);
    console.log("GitHub Pages is configured for workflow publishing.");
  } catch (err) {
    console.error(
      err.code === "ENOENT"
        ? "Install the GitHub CLI and sign in with gh auth login."
        : err.message,
    );
    process.exitCode = 1;
  }
}
