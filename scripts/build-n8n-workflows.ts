import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "../workflows/github-podcast/workflow.ts";

const path = new URL("../generated/github-podcast.json", import.meta.url);
const content = JSON.stringify(build(), null, 2) + "\n";
if (process.argv.includes("--check")) {
  if (readFileSync(path, "utf8") !== content)
    throw Error("Regenerate github-podcast.json");
} else {
  mkdirSync(new URL(".", path), { recursive: true });
  writeFileSync(path, content);
}
